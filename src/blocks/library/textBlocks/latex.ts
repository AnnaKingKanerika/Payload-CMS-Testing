/**
 * A small LaTeX → MathML converter for the Math block (no extra library: browsers draw MathML).
 * Covers the usual formula syntax: numbers, letters, operators, ^ and _, \frac, \sqrt (and
 * \sqrt[n]), \left( \right), Greek letters, common symbols, \text{…}, \mathrm/\mathbf, \sum /
 * \prod / \int with limits, matrices are not supported. Unknown commands are shown as their name.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const GREEK: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ',
  iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ', rho: 'ρ', sigma: 'σ', tau: 'τ',
  upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
}

const OPS: Record<string, string> = {
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈',
  equiv: '≡', sim: '∼', propto: '∝', infty: '∞', partial: '∂', nabla: '∇', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆',
  supset: '⊃', cup: '∪', cap: '∩', forall: '∀', exists: '∃', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒',
  Leftarrow: '⇐', leftrightarrow: '↔', iff: '⇔', cdots: '⋯', ldots: '…', dots: '…', circ: '∘', ast: '∗', star: '⋆',
  neg: '¬', land: '∧', lor: '∨', mid: '∣', angle: '∠', perp: '⊥', parallel: '∥', degree: '°',
  ',': ' ', ';': ' ', quad: ' ', qquad: '  ', '!': '', '{': '{', '}': '}', '%': '%', '$': '$', '#': '#', '&': '&', _: '_',
}

const BIG: Record<string, string> = { sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮', bigcup: '⋃', bigcap: '⋂', lim: 'lim', max: 'max', min: 'min' }
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln', 'exp', 'det', 'arg', 'deg', 'gcd', 'sinh', 'cosh', 'tanh', 'arcsin', 'arccos', 'arctan'])
const OPERATOR_CHARS = '+-=<>/*!,;:|()[]'

class Parser {
  private i = 0
  constructor(private s: string) {}

  private peek() {
    return this.s[this.i]
  }

  private skipSpace() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++
  }

  /** A sequence of atoms until `}` or the end (or \right). */
  parseList(stop?: string): string {
    const out: string[] = []
    for (;;) {
      this.skipSpace()
      if (this.i >= this.s.length) break
      if (stop && this.s.startsWith(stop, this.i)) break
      if (this.peek() === '}') break
      out.push(this.parseScripts())
    }
    return out.join('')
  }

  /** An atom with optional ^ / _ after it. */
  private parseScripts(): string {
    let base = this.parseAtom()
    let sub = ''
    let sup = ''
    for (;;) {
      this.skipSpace()
      const c = this.peek()
      if (c === '^' && !sup) {
        this.i++
        sup = this.parseArg()
      } else if (c === '_' && !sub) {
        this.i++
        sub = this.parseArg()
      } else break
    }
    const isBig = base.includes('data-big')
    if (isBig) base = base.replace(' data-big', '')
    if (sub && sup) return isBig ? `<munderover>${base}${sub}${sup}</munderover>` : `<msubsup>${base}${sub}${sup}</msubsup>`
    if (sup) return isBig ? `<mover>${base}${sup}</mover>` : `<msup>${base}${sup}</msup>`
    if (sub) return isBig ? `<munder>${base}${sub}</munder>` : `<msub>${base}${sub}</msub>`
    return base
  }

  /** One argument: {group} or a single atom. */
  private parseArg(): string {
    this.skipSpace()
    if (this.peek() === '{') {
      this.i++
      const inner = this.parseList()
      if (this.peek() === '}') this.i++
      return `<mrow>${inner}</mrow>`
    }
    return this.parseAtom()
  }

  /** Raw text of a {group} (for \text). */
  private parseRawGroup(): string {
    this.skipSpace()
    if (this.peek() !== '{') return ''
    let depth = 0
    const start = ++this.i
    while (this.i < this.s.length) {
      const c = this.s[this.i]
      if (c === '{') depth++
      else if (c === '}') {
        if (depth === 0) break
        depth--
      }
      this.i++
    }
    const text = this.s.slice(start, this.i)
    this.i++
    return text
  }

  private parseAtom(): string {
    this.skipSpace()
    const c = this.peek()
    if (c === undefined) return ''
    if (c === '{') {
      this.i++
      const inner = this.parseList()
      if (this.peek() === '}') this.i++
      return `<mrow>${inner}</mrow>`
    }
    if (c === '\\') return this.parseCommand()
    if (/[0-9.]/.test(c)) {
      let n = ''
      while (this.i < this.s.length && /[0-9.]/.test(this.s[this.i])) n += this.s[this.i++]
      return `<mn>${n}</mn>`
    }
    this.i++
    if (/[a-zA-Z]/.test(c)) return `<mi>${c}</mi>`
    if (OPERATOR_CHARS.includes(c)) return `<mo>${esc(c === '*' ? '∗' : c === '-' ? '−' : c)}</mo>`
    if (c === "'") return '<mo>′</mo>'
    return `<mo>${esc(c)}</mo>`
  }

  private parseCommand(): string {
    this.i++ // backslash
    let name = ''
    if (/[a-zA-Z]/.test(this.peek() ?? '')) {
      while (this.i < this.s.length && /[a-zA-Z]/.test(this.s[this.i])) name += this.s[this.i++]
    } else name = this.s[this.i++] ?? ''

    switch (name) {
      case 'frac':
      case 'dfrac':
      case 'tfrac': {
        const a = this.parseArg()
        const b = this.parseArg()
        return `<mfrac>${a}${b}</mfrac>`
      }
      case 'sqrt': {
        this.skipSpace()
        if (this.peek() === '[') {
          const end = this.s.indexOf(']', this.i)
          const index = new Parser(this.s.slice(this.i + 1, end < 0 ? undefined : end)).parseList()
          this.i = end < 0 ? this.s.length : end + 1
          return `<mroot>${this.parseArg()}<mrow>${index}</mrow></mroot>`
        }
        return `<msqrt>${this.parseArg()}</msqrt>`
      }
      case 'text':
      case 'textrm':
      case 'mbox':
        return `<mtext>${esc(this.parseRawGroup())}</mtext>`
      case 'mathrm':
        return `<mrow><mstyle mathvariant="normal">${this.parseArg()}</mstyle></mrow>`
      case 'mathbf':
      case 'textbf':
        return `<mstyle mathvariant="bold">${this.parseArg()}</mstyle>`
      case 'mathit':
        return `<mstyle mathvariant="italic">${this.parseArg()}</mstyle>`
      case 'overline':
      case 'bar':
        return `<mover>${this.parseArg()}<mo>¯</mo></mover>`
      case 'hat':
        return `<mover>${this.parseArg()}<mo>^</mo></mover>`
      case 'vec':
        return `<mover>${this.parseArg()}<mo>→</mo></mover>`
      case 'left':
      case 'right':
      case 'big':
      case 'Big':
      case 'bigl':
      case 'bigr': {
        this.skipSpace()
        let d = this.s[this.i++] ?? ''
        if (d === '\\') {
          let n = ''
          while (this.i < this.s.length && /[a-zA-Z{}|]/.test(this.s[this.i]) && n.length < 6) {
            n += this.s[this.i++]
            if (!/[a-zA-Z]/.test(n)) break
          }
          d = n === '{' ? '{' : n === '}' ? '}' : n === '|' ? '‖' : n === 'langle' ? '⟨' : n === 'rangle' ? '⟩' : n
        }
        return d === '.' ? '' : `<mo stretchy="true">${esc(d)}</mo>`
      }
    }
    if (GREEK[name]) return `<mi>${GREEK[name]}</mi>`
    if (BIG[name]) return name.length > 3 || ['lim', 'max', 'min'].includes(name) ? `<mo data-big movablelimits="true">${BIG[name]}</mo>` : `<mo data-big largeop="true">${BIG[name]}</mo>`
    if (FUNCS.has(name)) return `<mi>${name}</mi><mo>&#x2061;</mo>`
    if (name in OPS) return OPS[name] ? `<mo>${esc(OPS[name])}</mo>` : ''
    return `<mtext>\\${esc(name)}</mtext>`
  }
}

/** LaTeX → a MathML <math> element (display = its own centred line). */
export function latexToMathML(latex: string, display = true): string {
  const src = latex.trim().replace(/^\$\$?|\$\$?$/g, '').replace(/^\\\[|\\\]$/g, '')
  let body: string
  try {
    body = new Parser(src).parseList()
  } catch {
    body = `<mtext>${esc(src)}</mtext>`
  }
  return `<math xmlns="http://www.w3.org/1998/Math/MathML"${display ? ' display="block"' : ''}><semantics><mrow>${body}</mrow><annotation encoding="application/x-tex">${esc(src)}</annotation></semantics></math>`
}
