// Link check (SPRINT3 task 4). Default: every internal link and asset in the built site (dist/) points
// to a file that exists; run after the build, blocks CI. With --external: also requests each external
// URL found in dist/ and in src/data/*.json sources; used only by the weekly job and never blocks a merge.
// Usage: tsx scripts/check-links.ts [--external]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = 'dist'
const BASE = process.env.BASE_PATH ?? '/'
const external = process.argv.includes('--external')

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return htmlFiles(p)
    return p.endsWith('.html') ? [p] : []
  })
}

/** Where a same-site URL lives in dist/, or null for links the site does not serve (mailto:, #, data:). */
export function localTarget(url: string, fromFile: string): string | null {
  if (/^(mailto:|tel:|data:|blob:|javascript:|#)/i.test(url) || /^https?:\/\//i.test(url))
    return null
  const path = url.split('#')[0]?.split('?')[0] ?? ''
  if (path === '') return null
  const rel = path.startsWith('/')
    ? join(DIST, path.startsWith(BASE) ? path.slice(BASE.length) : path)
    : join(fromFile, '..', path)
  return path.endsWith('/') ? join(rel, 'index.html') : rel
}

const problems: string[] = []
const urls = new Set<string>()
if (!existsSync(DIST)) throw new Error('dist/ is missing: run the build first')
for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8')
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = (m[1] ?? '').replace(/&amp;/g, '&')
    if (/^https?:\/\//i.test(url)) urls.add(url)
    const target = localTarget(url, file)
    if (target && !existsSync(target)) problems.push(`${file}: ${url} -> ${target} does not exist`)
  }
}

if (external) {
  for (const f of readdirSync('src/data').filter((n) => n.endsWith('.json')))
    for (const m of readFileSync(join('src/data', f), 'utf8').matchAll(/"(https?:\/\/[^"]+)"/g))
      if (m[1]) urls.add(m[1])
  for (const url of [...urls].sort()) {
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'follow' })
      // Some sites refuse automated requests (LinkedIn answers 999); that is not a broken link.
      if (res.status >= 400 && ![403, 429, 999].includes(res.status))
        problems.push(`${url}: HTTP ${res.status}`)
    } catch (e) {
      problems.push(`${url}: ${e instanceof Error ? e.message : 'request failed'}`)
    }
  }
}

if (problems.length) {
  process.stderr.write(`${problems.join('\n')}\n`)
  process.exit(1)
}
process.stdout.write(`links ok (${external ? `${urls.size} external checked` : 'internal'})\n`)
