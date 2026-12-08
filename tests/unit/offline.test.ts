import { describe, expect, it } from 'vitest'
import { precacheUrls, serviceWorkerSource } from '../../src/core/offline/serviceWorker.ts'

// 2026-12-08 tester bug: the tool must start and check documents offline after the first visit.
describe('offline copy', () => {
  const files = [
    'index.html',
    'about/index.html',
    'assets/ingest-abc.js',
    'assets/exceljs.min-def.js',
    'assets/batch.worker-ghi.js',
    'assets/pdf.worker.min-jkl.mjs',
    'assets/hero-loop-x.mp4',
    'assets/hero-loop-x.webm',
    'og.png',
    'robots.txt',
    'sitemap.xml',
    'fonts/OFL-Inter.txt',
    'sw.js',
  ]
  const urls = precacheUrls(files, '/trust-pack-checker/')

  it('keeps every script, worker and page under the base path', () => {
    for (const f of files.slice(0, 6)) expect(urls).toContain(`/trust-pack-checker/${f}`)
    expect(urls).toContain('/trust-pack-checker/')
    expect(urls).toContain('/trust-pack-checker/about/')
  })

  it('skips decoration, crawler files and itself', () => {
    expect(urls.join(' ')).not.toMatch(/\.mp4|\.webm|og\.png|robots|sitemap|OFL|sw\.js/)
  })

  it('only answers GET requests for this site and sends nothing of its own', () => {
    const src = serviceWorkerSource('v1', '/trust-pack-checker/', urls)
    expect(src).toContain("req.method !== 'GET'")
    expect(src).toContain('url.origin !== self.location.origin')
    expect(src).not.toMatch(/POST|sendBeacon|postMessage|importScripts|https?:\/\//)
  })
})
