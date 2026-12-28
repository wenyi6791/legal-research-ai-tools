/**
 * PDF.js static assets: `GET /dsh-claim-defense-matrix/static/*`.
 * Only serves the bundled, whitelisted PDF.js engine and its support files.
 * No general static server and no path traversal.
 */
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const STATIC_ROUTE = '/dsh-claim-defense-matrix/static'
export const STATIC_ROUTE_PREFIX = STATIC_ROUTE + '/'
/** `lib/static.js` → package root `vendor/pdfjs/`. */
const ASSET_ROOT = fileURLToPath(new URL('../vendor/pdfjs/', import.meta.url))
const ALLOWED_DIRECTORIES = ['cmaps/', 'standard_fonts/', 'wasm/', 'iccs/']
const ALLOWED_FILES = new Set(['pdf.min.mjs', 'pdf.worker.min.mjs'])
const MIME = {
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/x-font-type1',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttc': 'font/collection',
  '.icc': 'application/vnd.iccprofile',
}

function isLoopbackHost(hostHeader) {
  if (!hostHeader) return false
  const host = hostHeader.replace(/:\d+$/u, '').toLowerCase()
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
}

function isTrusted(req) {
  const site = req.headers['sec-fetch-site']
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false
  return isLoopbackHost(req.headers.host)
}

function fail(res, status, message) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
  res.end(message)
}

function relativePath(pathname) {
  if (!pathname.startsWith(STATIC_ROUTE_PREFIX)) return null
  let relative
  try {
    relative = decodeURIComponent(pathname.slice(STATIC_ROUTE_PREFIX.length))
  } catch {
    return null
  }
  if (relative === '' || relative.includes('\\') || relative.includes('\0')) return null
  const segments = relative.split('/')
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) return null
  if (!ALLOWED_FILES.has(relative) && !ALLOWED_DIRECTORIES.some((prefix) => relative.startsWith(prefix))) return null
  return relative
}

export function createPdfStaticHandler() {
  return async (req, res) => {
    if (req.method !== 'GET') {
      fail(res, 405, '仅支持 GET')
      return
    }
    if (!isTrusted(req)) {
      fail(res, 403, '拒绝非回环来源的请求')
      return
    }
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
    const relative = relativePath(url.pathname)
    if (relative === null) {
      fail(res, 404, '未知静态资源')
      return
    }
    const full = resolve(ASSET_ROOT, relative)
    if (!full.startsWith(ASSET_ROOT.endsWith(sep) ? ASSET_ROOT : ASSET_ROOT + sep)) {
      fail(res, 404, '未知静态资源')
      return
    }
    let stats
    try {
      stats = await stat(full)
    } catch {
      fail(res, 404, '静态资源不存在')
      return
    }
    if (!stats.isFile()) {
      fail(res, 404, '静态资源不存在')
      return
    }
    res.writeHead(200, {
      'content-type': MIME[extname(full).toLowerCase()] ?? 'application/octet-stream',
      'content-length': stats.size,
      'cache-control': 'public, max-age=86400',
      'x-content-type-options': 'nosniff',
    })
    const stream = createReadStream(full)
    stream.on('error', () => res.destroy())
    stream.pipe(res)
  }
}
