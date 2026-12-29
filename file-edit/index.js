/**
 * Host half of the file-edit bundle: read the text of one previewed file and write it back.
 */
import { readFile, stat, writeFile } from 'node:fs/promises'
import { isAbsolute, sep } from 'node:path'

/** Page route served inside Connection's authentication fence. */
const ROUTE = '/api/plugin-file-edit'
/** Largest file the editor loads; larger files are refused instead of stalled. */
const MAX_BYTES = 2 * 1024 * 1024

/** Required Host services: the route fence and the Session's authorized workspace roots. */
export const inject = ['connection', 'workspaceFiles']

/** Register the route: GET returns the file text, POST writes it back. */
export function apply(ctx) {
  ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: request => request.method === 'POST' ? save(ctx, request) : read(ctx, request),
  })
}

/** Answer one read request with the decoded text and the facts a save has to restore. */
async function read(ctx, request) {
  const query = new URL(request.url).searchParams
  const target = await locate(ctx, request, query.get('sessionId'), query.get('path'))
  if (target.error !== undefined) return target.error
  let info
  try {
    info = await stat(target.path)
  } catch (error) {
    return json({ kind: 'missing' }, 404)
  }
  if (!info.isFile()) return json({ kind: 'not-file' }, 400)
  if (info.size > MAX_BYTES) return json({ kind: 'too-large', size: info.size }, 413)
  let buffer
  try {
    buffer = await readFile(target.path)
  } catch (error) {
    return json({ kind: 'error', message: error.message ?? 'read failed' }, 500)
  }
  const decoded = decode(buffer)
  if (decoded === undefined) return json({ kind: 'binary' }, 415)
  return json({
    kind: 'text',
    text: decoded.text,
    bom: decoded.bom,
    eol: eolOf(decoded.text),
    mtimeMs: info.mtimeMs,
  })
}

/** Write one file back, refusing when it changed on disk since it was read. */
async function save(ctx, request) {
  let body
  try {
    body = await request.json()
  } catch (error) {
    return json({ kind: 'error', message: 'malformed body' }, 400)
  }
  const { sessionId, path, text, eol, bom, mtimeMs } = body ?? {}
  if (typeof text !== 'string') return json({ kind: 'error', message: 'text is required' }, 400)
  const target = await locate(ctx, request, sessionId, path)
  if (target.error !== undefined) return target.error
  let info
  try {
    info = await stat(target.path)
  } catch (error) {
    return json({ kind: 'missing' }, 404)
  }
  if (!info.isFile()) return json({ kind: 'not-file' }, 400)
  if (Number(mtimeMs) !== info.mtimeMs) return json({ kind: 'stale', mtimeMs: info.mtimeMs }, 409)
  const payload = (eol === 'crlf' ? text.replace(/\r\n/gu, '\n').replace(/\n/gu, '\r\n') : text.replace(/\r\n/gu, '\n'))
  try {
    await writeFile(target.path, (bom === true ? '\uFEFF' : '') + payload, 'utf8')
  } catch (error) {
    return json({ kind: 'error', message: error.message ?? 'write failed' }, 500)
  }
  const after = await stat(target.path)
  return json({ kind: 'saved', mtimeMs: after.mtimeMs })
}

/** Shared checks: an absolute path inside the Session's workspace that is not inside `.git`. */
async function locate(ctx, request, sessionId, path) {
  if (typeof sessionId !== 'string' || typeof path !== 'string' || !isAbsolute(path)) {
    return { error: json({ kind: 'error', message: 'sessionId and an absolute path are required' }, 400) }
  }
  const scope = await ctx.workspaceFiles.scopeOf(sessionId, request.signal)
  if (scope === undefined) return { error: json({ kind: 'no-session' }, 404) }
  const inside = scope.roots.some(root => root.host.kind === 'local' && contains(root.rootDir, path))
  if (!inside) return { error: json({ kind: 'out-of-scope' }, 403) }
  if (path.split(/[\\/]/u).includes('.git')) return { error: json({ kind: 'forbidden' }, 403) }
  return { path }
}

/** Decode UTF-8, refusing binary content; the returned flag reports a byte-order mark. */
function decode(buffer) {
  const bom = buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF
  const body = bom ? buffer.subarray(3) : buffer
  if (body.includes(0)) return undefined
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(body), bom }
  } catch (error) {
    return undefined
  }
}

/** Dominant line ending, so a save can write the file back the way it arrived. */
function eolOf(text) {
  const crlf = (text.match(/\r\n/gu) ?? []).length
  const lf = (text.match(/\n/gu) ?? []).length - crlf
  return crlf > lf ? 'crlf' : 'lf'
}

/** Whether `child` lives inside `root`, compared on normalized case-insensitive Windows paths. */
function contains(root, child) {
  const left = root.replace(/[\\/]+$/u, '').toLowerCase()
  const right = child.replace(/[\\/]+$/u, '').toLowerCase()
  return right === left || right.startsWith(`${left}${sep}`) || right.startsWith(`${left}/`)
}

/** One JSON answer. */
function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
}
