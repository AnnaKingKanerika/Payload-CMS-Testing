// Quick unit check of src/lib/redirects/rules.ts:  npx tsx scripts/redirects/rules-check.ts
import { matchRedirect, type RedirectRuleSet } from '../../src/lib/redirects/rules'

const set: RedirectRuleSet = {
  exact: { '/old': { id: 3, pos: 0, code: 301, to: '/new/' } },
  regex: [
    { id: 1, pos: 0, code: 301, pattern: '^/zz/(.+)$', to: '/new/$1/' },
    { id: 2, pos: 1, code: 301, pattern: '^/ext/(.+)$', to: 'https://example.com/$1' },
  ],
  builtAt: '',
}
const cases: [string, string | undefined][] = [
  ['/zz/x/', '/new/x/'],
  ['/ext/a/b/', 'https://example.com/a/b/'],
  ['/OLD/', '/new/'],
  ['/new/', undefined],
]
let ok = true
for (const [path, want] of cases) {
  const got = matchRedirect(set, path)?.to
  if (got !== want) ok = false
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${path} → ${got ?? '(none)'}`)
}
process.exit(ok ? 0 : 1)
