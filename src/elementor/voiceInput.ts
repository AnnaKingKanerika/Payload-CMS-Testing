type Recognition = {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start: () => void
  stop: () => void
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}
const MIC = '<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>'

/**
 * The microphone button kanerika.com adds to form message fields (speech → text, the browser's own
 * speech recognition; styles in public/elementor/voice-input.css). Same behaviour as the site script.
 * Used on migrated Elementor forms (ElementorInteractions) and the site's own contact form.
 */
export function voiceInput(textarea: HTMLTextAreaElement) {
  if (textarea.closest('.voice-input-container') || textarea.offsetParent === null) return () => {}
  const wrapper = document.createElement('div')
  wrapper.className = 'voice-input-container'
  textarea.parentNode!.insertBefore(wrapper, textarea)
  wrapper.appendChild(textarea)
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'voice-input-btn'
  button.setAttribute('data-tooltip', 'Click to speak')
  button.setAttribute('aria-label', 'Voice input')
  button.innerHTML = `<svg class="mic-icon mic-default" viewBox="0 0 24 24">${MIC}</svg><svg class="mic-icon mic-listening" viewBox="0 0 24 24">${MIC}<path d="M19 10v4M22 9v6M16 11v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
  wrapper.appendChild(button)

  let listening = false
  let recognition: Recognition | null = null
  let silence: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    recognition?.stop()
    listening = false
    button.classList.remove('listening')
    button.setAttribute('data-tooltip', 'Click to speak')
    clearTimeout(silence)
  }
  const onClick = (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
    if (listening) return stop()
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SR) return void alert('Speech recognition not supported in this browser')
    recognition = new SR()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 1
    listening = true
    button.classList.add('listening')
    button.setAttribute('data-tooltip', 'Listening... Click to stop')
    const base = textarea.value
    let session = ''
    recognition.onresult = (event) => {
      clearTimeout(silence)
      let final = ''
      let interim = ''
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i]
        if (r.isFinal) final += r[0].transcript + ' '
        else interim += r[0].transcript
      }
      if (final) session += final
      let text = base
      if (session || interim) {
        if (text && !/[.!?]$/.test(text)) text += '. '
        else if (text) text += ' '
        text += session + interim
      }
      textarea.value = text.trim()
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
      silence = setTimeout(stop, 5000)
    }
    recognition.onend = () => {
      if (!listening) return
      try {
        recognition?.start()
      } catch {
        stop()
      }
    }
    recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        if (listening) {
          try {
            recognition?.start()
          } catch {
            stop()
          }
        }
      } else if (event.error !== 'aborted') {
        stop()
        if (event.error === 'not-allowed') alert('Microphone access denied')
      }
    }
    try {
      recognition.start()
    } catch {
      stop()
    }
  }
  button.addEventListener('click', onClick)
  return () => {
    stop()
    button.removeEventListener('click', onClick)
    // Unwrapped again, so a second mount (React StrictMode) adds a working button instead of
    // finding the old wrapper and stopping.
    button.remove()
    if (wrapper.isConnected) wrapper.replaceWith(textarea)
  }
}
