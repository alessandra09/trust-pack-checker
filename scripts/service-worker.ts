import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { precacheUrls, serviceWorkerSource } from '../src/core/offline/serviceWorker.ts'

// After the build and prerender: writes dist/sw.js with the list of every file to keep offline.
// The cache name is a hash of the files, so each deploy with changes gets a fresh copy.
const DIST = 'dist'
const base = process.env.BASE_PATH ?? '/'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  )
}

const files = walk(DIST)
  .map((f) => relative(DIST, f).split(sep).join('/'))
  .sort()
const urls = precacheUrls(files, base)
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync(join(DIST, f)))
const version = hash.digest('hex').slice(0, 12)
writeFileSync(join(DIST, 'sw.js'), serviceWorkerSource(version, base, urls))
const kept = urls.filter((u) => !u.endsWith('/'))
const bytes = kept.reduce((n, u) => n + readFileSync(join(DIST, u.slice(base.length))).length, 0)
console.log(
  `service worker: ${kept.length} files kept for offline use (${(bytes / 1e6).toFixed(1)} MB)`,
)
