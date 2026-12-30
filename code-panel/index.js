/**
 * Host half of the code-panel bundle: file text read/write, git changes and history of one file,
 * and a workspace search (file names and file contents) for the Session's local roots.
 */
import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { appendFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'

/** Routes served inside Connection's authentication fence. */
const FILE_ROUTE = '/api/plugin-code-panel/file'
const GIT_ROUTE = '/api/plugin-code-panel/git'
const SEARCH_ROUTE = '/api/plugin-code-panel/search'
const LIST_ROUTE = '/api/plugin-code-panel/list'
const PTY_ROUTE = '/api/plugin-code-panel/pty'
const VENDOR_ROUTE = '/api/plugin-code-panel/vendor/'
/** Diagnostics sink: the client reports how far its registrations got. */
const LOG_ROUTE = '/api/plugin-code-panel/log'
/** Entries kept for one directory listing. */
const MAX_ENTRIES = 2000
/** Largest file the panel loads or edits. */
const MAX_BYTES = 2 * 1024 * 1024
/** Directories never descended into by the search. */
const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', '.venv', '__pycache__', '.idea', '.next', 'coverage'])
/** Search budgets: they bound one request instead of letting a huge tree stall it. */
const MAX_RESULTS = 200
const MAX_FILES_SCANNED = 6000
const MAX_FILE_BYTES = 512 * 1024
const SEARCH_BUDGET_MS = 15_000
/** Files read at once when searching contents. */
const SCAN_CONCURRENCY = 16
/** Extensions the content search reads; anything else is skipped as binary or irrelevant. */
const TEXT_EXT = new Set(['.php', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.md', '.txt', '.css', '.scss', '.html', '.htm', '.sql', '.yml', '.yaml', '.sh', '.py', '.go', '.java', '.c', '.h', '.cpp', '.cs', '.rb', '.vue', '.twig', '.xml', '.ini', '.conf', '.less'])
/** Output kept for one answer. */
const MAX_DIFF_BYTES = 400_000
const MAX_LOG = 50
const GIT_TIMEOUT_MS = 8_000

/** Required Host services: the route fence and the Session's authorized workspace roots. */
export const inject = ['connection', 'workspaceFiles']

/** Register the three routes. */
export function apply(ctx) {
  ctx.connection.fetch.register({
    path: FILE_ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: request => request.method === 'POST' ? save(ctx, request) : read(ctx, request),
  })
  ctx.connection.fetch.register({
    path: GIT_ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: request => gitAnswer(ctx, request),
  })
  ctx.connection.fetch.register({
    path: SEARCH_ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: request => search(ctx, request),
  })
  ctx.connection.fetch.register({
    path: LIST_ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: request => listing(ctx, request),
  })
  ctx.connection.fetch.register({
    path: PTY_ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: request => ptyAnswer(ctx, request),
  })
  for (const name of ['xterm.js', 'xterm.css', 'addon-fit.js']) {
    ctx.connection.fetch.register({
      path: VENDOR_ROUTE + name,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: request => vendorFile(request),
    })
  }
  ctx.effect(() => () => {
    for (const term of terminals.values()) {
      try {
        term.proc.kill()
      } catch (error) {
        // the process is already gone
      }
    }
    terminals.clear()
  }, 'code-panel: terminal cleanup')
  ctx.connection.fetch.register({
    path: FS_ROUTE,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: request => fileOperation(ctx, request),
  })
  ctx.connection.fetch.register({
    path: LOG_ROUTE,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: request => record(request),
  })
}

/** Shared checks: an absolute path inside the Session's workspace that is not inside `.git`. */
async function locate(ctx, request, sessionId, path, allowGit = false) {
  if (typeof sessionId !== 'string' || typeof path !== 'string' || !isAbsolute(path)) {
    return { error: json({ kind: 'error', message: 'sessionId and an absolute path are required' }, 400) }
  }
  const scope = await ctx.workspaceFiles.scopeOf(sessionId, request.signal)
  if (scope === undefined) return { error: json({ kind: 'no-session' }, 404) }
  const inside = scope.roots.some(root => root.host.kind === 'local' && contains(root.rootDir, path))
  if (!inside) return { error: json({ kind: 'out-of-scope' }, 403) }
  if (!allowGit && path.split(/[\\/]/u).includes('.git')) return { error: json({ kind: 'forbidden' }, 403) }
  return { path }
}

/** GET returns the decoded text; POST writes it back. */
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
  return json({ kind: 'text', text: decoded.text, bom: decoded.bom, eol: eolOf(decoded.text), mtimeMs: info.mtimeMs })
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
  const payload = eol === 'crlf' ? text.replace(/\r\n/gu, '\n').replace(/\n/gu, '\r\n') : text.replace(/\r\n/gu, '\n')
  try {
    await writeFile(target.path, (bom === true ? '\uFEFF' : '') + payload, 'utf8')
  } catch (error) {
    return json({ kind: 'error', message: error.message ?? 'write failed' }, 500)
  }
  const after = await stat(target.path)
  return json({ kind: 'saved', mtimeMs: after.mtimeMs })
}

/** Git answers for one file: uncommitted changes, recent commits, or one commit's diff. */
async function gitAnswer(ctx, request) {
  const query = new URL(request.url).searchParams
  const mode = query.get('mode') ?? 'changes'
  const target = await locate(ctx, request, query.get('sessionId'), query.get('path'))
  if (target.error !== undefined) return target.error
  const repoRoot = findRepository(dirname(target.path))
  if (repoRoot === undefined) return json({ kind: 'no-repo' })
  const repoPath = relative(repoRoot, target.path).split(sep).join('/')
  if (mode === 'log') return logged(repoRoot, repoPath)
  if (mode === 'show') return shown(repoRoot, repoPath, query.get('rev') ?? '')
  return changed(repoRoot, repoPath)
}

/** Uncommitted diff of one file against HEAD, untracked files shown as pure additions. */
async function changed(repoRoot, repoPath) {
  const tracked = await git(['ls-files', '--error-unmatch', '--', repoPath], repoRoot)
  const untracked = tracked.stdout.trim() === ''
  const diff = untracked
    ? await git(['diff', '--no-color', '--no-index', '--', '/dev/null', repoPath], repoRoot)
    : await diffAgainstHead(repoRoot, repoPath)
  const text = diff.stdout
  if (text.trim() === '') return json({ kind: 'clean', repoRoot, relPath: repoPath })
  const counts = await countChanges(repoRoot, repoPath, untracked)
  const truncated = text.length > MAX_DIFF_BYTES
  return json({
    kind: untracked ? 'untracked' : 'modified',
    repoRoot,
    relPath: repoPath,
    diff: truncated ? text.slice(0, MAX_DIFF_BYTES) : text,
    truncated,
    added: counts.added,
    deleted: counts.deleted,
  })
}

/** Recent commits touching one file. */
async function logged(repoRoot, repoPath) {
  const log = await git(['log', '--no-color', '--date=short', '--format=%H%x09%ad%x09%an%x09%s', '-n', String(MAX_LOG), '--', repoPath], repoRoot)
  const commits = log.stdout.split('\n').filter(Boolean).map((line) => {
    const [hash, date, author, subject] = line.split('\t')
    return { hash, date, author, subject }
  })
  return json({ kind: 'log', repoRoot, relPath: repoPath, commits })
}

/** One commit's diff for one file. */
async function shown(repoRoot, repoPath, rev) {
  if (!/^[0-9a-f]{7,40}$/iu.test(rev)) return json({ kind: 'error', message: 'invalid revision' }, 400)
  const show = await git(['show', '--no-color', '--format=%H%n%ad%n%an%n%s', '--date=short', rev, '--', repoPath], repoRoot)
  const text = show.stdout
  if (text.trim() === '') return json({ kind: 'clean', repoRoot, relPath: repoPath })
  const truncated = text.length > MAX_DIFF_BYTES
  return json({ kind: 'commit', repoRoot, relPath: repoPath, rev, diff: truncated ? text.slice(0, MAX_DIFF_BYTES) : text, truncated })
}

/** Diff one tracked file against HEAD, falling back to the index when the repository has no commit. */
async function diffAgainstHead(repoRoot, repoPath) {
  const head = await git(['rev-parse', '--verify', '--quiet', 'HEAD'], repoRoot)
  if (head.failed) return git(['diff', '--no-color', '--no-ext-diff', '-U3', '--', repoPath], repoRoot)
  return git(['diff', '--no-color', '--no-ext-diff', '-U3', 'HEAD', '--', repoPath], repoRoot)
}

/** Added and deleted line counts for the badge; unknown counts stay zero. */
async function countChanges(repoRoot, repoPath, untracked) {
  const stats = untracked
    ? await git(['diff', '--no-color', '--no-index', '--numstat', '--', '/dev/null', repoPath], repoRoot)
    : await git(['diff', '--numstat', 'HEAD', '--', repoPath], repoRoot)
  const [added, deleted] = stats.stdout.trim().split(/\s+/u)
  return { added: Number(added) || 0, deleted: Number(deleted) || 0 }
}

/** File-system operations the tree menu offers, all scoped to the Session workspace. */
const FS_ROUTE = '/api/plugin-code-panel/fs'

/** Create, rename, delete or reveal one path; every operation re-checks the workspace scope. */
async function fileOperation(ctx, request) {
  let body
  try {
    body = await request.json()
  } catch (error) {
    return json({ kind: 'error', message: 'malformed body' }, 400)
  }
  const { sessionId, op, path: target, name, kind } = body ?? {}
  const located = await locate(ctx, request, sessionId, target)
  if (located.error !== undefined) return located.error
  if (op === 'reveal') {
    try {
      execFile('explorer.exe', ['/select,' + located.path], { windowsHide: true }, () => undefined)
    } catch (error) {
      return json({ kind: 'error', message: String(error.message ?? error) }, 500)
    }
    return json({ kind: 'ok' })
  }
  if (op === 'create') {
    if (!isPlainName(name)) return json({ kind: 'invalid-name' }, 400)
    const created = join(located.path, name)
    try {
      if (kind === 'dir') await mkdir(created)
      else await writeFile(created, '', { flag: 'wx' })
    } catch (error) {
      if (error.code === 'EEXIST') return json({ kind: 'exists' }, 409)
      return json({ kind: 'error', message: String(error.message ?? error) }, 500)
    }
    return json({ kind: 'ok', path: created })
  }
  if (op === 'rename') {
    if (!isPlainName(name)) return json({ kind: 'invalid-name' }, 400)
    const renamed = join(dirname(located.path), name)
    if (renamed === located.path) return json({ kind: 'ok', path: renamed })
    try {
      await rename(located.path, renamed)
    } catch (error) {
      if (error.code === 'EEXIST') return json({ kind: 'exists' }, 409)
      return json({ kind: 'error', message: String(error.message ?? error) }, 500)
    }
    return json({ kind: 'ok', path: renamed })
  }
  if (op === 'delete') {
    try {
      await rm(located.path, { recursive: true, force: true })
    } catch (error) {
      return json({ kind: 'error', message: String(error.message ?? error) }, 500)
    }
    return json({ kind: 'ok' })
  }
  return json({ kind: 'error', message: 'unknown op' }, 400)
}

/** A single path segment: no separators, no traversal, not empty. */
function isPlainName(name) {
  return typeof name === 'string' && name !== '' && name !== '.' && name !== '..' && !/[\\/:*?"<>|]/u.test(name)
}

/** Real PTY terminals kept by this Host plugin, keyed by their random id. */
const terminals = new Map()
/** Bytes of output kept per terminal for pollers that are behind. */
const PTY_KEEP_CHARS = 4_000_000
/** Characters returned by one poll. */
const PTY_POLL_CHARS = 65_536
let ptyModule

/** Load the node-pty that ships beside the Host runtime; undefined when it is missing. */
function loadPty() {
  if (ptyModule !== undefined) return ptyModule
  try {
    const require = createRequire(import.meta.url)
    const resources = process.resourcesPath ?? join(dirname(process.execPath), 'resources')
    ptyModule = require(join(resources, 'app.asar', 'dsh', 'node_modules', 'node-pty'))
  } catch (error) {
    try {
      ptyModule = createRequire(import.meta.url)('node-pty')
    } catch (fallback) {
      ptyModule = null
    }
  }
  return ptyModule ?? undefined
}

/** Dispatch one terminal request: GET polls output, POST creates or controls a shell. */
async function ptyAnswer(ctx, request) {
  if (request.method === 'GET') {
    const query = new URL(request.url).searchParams
    return pollTerminal(query.get('id'), Number(query.get('since') ?? 0))
  }
  let body
  try {
    body = await request.json()
  } catch (error) {
    return json({ kind: 'error', message: 'malformed body' }, 400)
  }
  if (body.action === 'create') return createTerminal(ctx, request, body)
  const term = terminals.get(body.id)
  if (term === undefined) return json({ kind: 'gone' }, 404)
  if (term.sessionId !== body.sessionId) return json({ kind: 'out-of-scope' }, 403)
  if (body.action === 'input' && typeof body.data === 'string') {
    term.proc.write(body.data)
    return json({ kind: 'ok' })
  }
  if (body.action === 'resize') {
    try {
      term.proc.resize(clampInt(body.cols, 1, 500), clampInt(body.rows, 1, 200))
    } catch (error) {
      // a dying process cannot resize
    }
    return json({ kind: 'ok' })
  }
  if (body.action === 'dispose') {
    try {
      term.proc.kill()
    } catch (error) {
      // already gone
    }
    terminals.delete(body.id)
    return json({ kind: 'ok' })
  }
  return json({ kind: 'error', message: 'unknown action' }, 400)
}

/** Start a persistent shell in the workspace directory and remember its output stream. */
async function createTerminal(ctx, request, body) {
  const pty = loadPty()
  if (pty === undefined) return json({ kind: 'unavailable', message: 'node-pty is missing' }, 501)
  const located = await locate(ctx, request, body.sessionId, body.cwd)
  if (located.error !== undefined) return located.error
  const cols = clampInt(body.cols, 20, 500)
  const rows = clampInt(body.rows, 4, 200)
  const shell = process.platform === 'win32' ? 'powershell.exe' : (process.env.SHELL ?? '/bin/bash')
  const args = process.platform === 'win32' ? ['-NoLogo'] : ['-l']
  let proc
  try {
    proc = pty.spawn(shell, args, {
      name: 'xterm-256color',
      cols,
      rows,
      cwd: located.path,
      env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' },
    })
  } catch (error) {
    return json({ kind: 'error', message: String(error.message ?? error) }, 500)
  }
  const id = randomUUID()
  const term = { id, sessionId: body.sessionId, proc, chunks: [], size: 0, alive: true, exitCode: null }
  terminals.set(id, term)
  proc.onData(data => {
    term.chunks.push({ start: term.size, data })
    term.size += data.length
    trimChunks(term)
  })
  proc.onExit(event => {
    term.alive = false
    term.exitCode = event.exitCode
  })
  return json({ kind: 'ok', id, cwd: located.path, shell })
}

/** Drop the oldest output once one terminal holds more than the keep budget. */
function trimChunks(term) {
  while (term.chunks.length > 1 && term.size - term.chunks[0].start > PTY_KEEP_CHARS) term.chunks.shift()
}

/** Return output after `since`, plus the next offset and whether the shell is alive. */
function pollTerminal(id, since) {
  const term = terminals.get(id)
  if (term === undefined) return json({ kind: 'gone' }, 404)
  const base = term.chunks.length === 0 ? term.size : term.chunks[0].start
  const from = Number.isFinite(since) && since >= base ? since : base
  let text = ''
  for (const chunk of term.chunks) {
    if (chunk.start + chunk.data.length <= from) continue
    text += chunk.start >= from ? chunk.data : chunk.data.slice(from - chunk.start)
    if (text.length >= PTY_POLL_CHARS) break
  }
  if (text.length > PTY_POLL_CHARS) text = text.slice(0, PTY_POLL_CHARS)
  return json({ kind: 'ok', chunk: text, next: from + text.length, alive: term.alive, exitCode: term.exitCode })
}

/** Clamp one numeric field; non-numeric input falls back to the minimum. */
function clampInt(value, low, high) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(Math.max(Math.round(number), low), high) : low
}

/** Files the terminal renderer needs, served from this plugin's own vendor directory. */
async function vendorFile(request) {
  const name = decodeURIComponent(new URL(request.url).pathname.slice(VENDOR_ROUTE.length))
  if (!['xterm.js', 'xterm.css', 'addon-fit.js'].includes(name)) return json({ kind: 'not-found' }, 404)
  try {
    const text = await readFile(new URL('vendor/' + name, import.meta.url), 'utf8')
    const type = name.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8'
    return new Response(text, { status: 200, headers: { 'content-type': type, 'cache-control': 'no-cache' } })
  } catch (error) {
    return json({ kind: 'error', message: String(error.message ?? error) }, 500)
  }
}

/** Append one client diagnostic line so a failed registration can be read from disk. */
async function record(request) {
  try {
    const body = await request.json()
    await appendFile(tmpdir() + sep + 'code-panel.log', new Date().toISOString() + ' ' + String(body.text).slice(0, 4000) + '\n', 'utf8')
  } catch (error) {
    return json({ kind: 'error' }, 500)
  }
  return json({ kind: 'ok' })
}

/** One directory of the workspace, for the lazy tree: directories first, then names. */
async function listing(ctx, request) {
  const query = new URL(request.url).searchParams
  const scope = await ctx.workspaceFiles.scopeOf(query.get('sessionId'), request.signal)
  if (scope === undefined) return json({ kind: 'no-session' }, 404)
  const roots = scope.roots.filter(root => root.host.kind === 'local').map(root => root.rootDir)
  if (roots.length === 0) return json({ kind: 'no-roots' })
  const root = roots[0]
  const requested = query.get('path')
  const target = requested === null || requested === '' ? root : requested
  if (!isAbsolute(target)) return json({ kind: 'error', message: 'path must be absolute' }, 400)
  if (!contains(root, target)) return json({ kind: 'out-of-scope' }, 403)
  let entries
  try {
    entries = await readdir(target, { withFileTypes: true })
  } catch (error) {
    return json({ kind: 'failed', message: error.message ?? 'cannot list' }, 500)
  }
  const listing = entries
    .filter(entry => !entry.name.startsWith('.'))
    .map(entry => ({ name: entry.name, path: join(target, entry.name), dir: entry.isDirectory() }))
    .sort((left, right) => (left.dir === right.dir ? left.name.localeCompare(right.name) : left.dir ? -1 : 1))
    .slice(0, MAX_ENTRIES)
  return json({ kind: 'entries', root, path: target, entries: listing })
}

/** Locate ripgrep: PATH first, then the copy installed beside the DSH runtime. */
function ripgrep() {
  const candidates = [
    join(process.resourcesPath ?? '', 'app.asar.unpacked', 'dsh', 'node_modules', '@vscode', 'ripgrep-win32-x64', 'bin', 'rg.exe'),
    join(dirname(process.execPath), 'resources', 'app.asar.unpacked', 'dsh', 'node_modules', '@vscode', 'ripgrep-win32-x64', 'bin', 'rg.exe'),
  ]
  const found = candidates.find(candidate => existsSync(candidate))
  if (found !== undefined) return found
  try {
    execFileSync('rg', ['--version'], { stdio: 'ignore', timeout: 3000 })
    return 'rg'
  } catch (error) {
    return undefined
  }
}

/** Workspace globs that keep dependency and build trees out of every search. */
const SEARCH_GLOBS = ['!node_modules', '!.git', '!vendor', '!dist', '!build', '!.venv', '!__pycache__', '!coverage', '!.next']

/** Search file names or file contents under the Session's local workspace roots. */
async function search(ctx, request) {
  const query = new URL(request.url).searchParams
  const sessionId = query.get('sessionId')
  const term = (query.get('q') ?? '').trim()
  const mode = query.get('mode') === 'content' ? 'content' : 'name'
  if (term === '') return json({ kind: 'empty' })
  const scope = await ctx.workspaceFiles.scopeOf(sessionId, request.signal)
  if (scope === undefined) return json({ kind: 'no-session' }, 404)
  const roots = scope.roots.filter(root => root.host.kind === 'local').map(root => root.rootDir)
  if (roots.length === 0) return json({ kind: 'no-roots' })
  const engine = ripgrep()
  if (engine !== undefined) {
    const found = mode === 'content' ? await grepContents(engine, term, roots) : await grepNames(engine, term, roots)
    return json({ kind: 'results', mode, term, items: found.items, scanned: found.scanned, truncated: found.truncated })
  }
  return json({ kind: 'results', mode, term, ...(await scanFallback(term, mode, roots)) })
}

/** File names containing the term, through ripgrep's file walker. */
function grepNames(engine, term, roots) {
  const args = ['--files', '--hidden', ...SEARCH_GLOBS.flatMap(glob => ['--glob', glob]), ...roots]
  return runRipgrep(engine, args).then((result) => {
    const needle = term.toLowerCase()
    const all = result.stdout.split(/\r?\n/u).filter(Boolean)
    const items = all.filter(path => basename(path).toLowerCase().includes(needle)).slice(0, MAX_RESULTS)
    return { items: items.map(path => ({ path, name: basename(path) })), scanned: all.length, truncated: items.length >= MAX_RESULTS || result.truncated }
  })
}

/** Lines containing the term; ripgrep emits one JSON event per hit. */
function grepContents(engine, term, roots) {
  const args = [
    '--json', '--line-number', '--no-heading', '--smart-case', '--max-count', '5',
    '--max-filesize', '2M', '--hidden', ...SEARCH_GLOBS.flatMap(glob => ['--glob', glob]),
    '-e', term, ...roots,
  ]
  return runRipgrep(engine, args).then((result) => {
    const items = []
    let scanned = 0
    for (const line of result.stdout.split(/\r?\n/u)) {
      if (line === '') continue
      let event
      try {
        event = JSON.parse(line)
      } catch (error) {
        continue
      }
      if (event.type === 'begin') scanned += 1
      if (event.type !== 'match') continue
      const path = event.data && event.data.path ? event.data.path.text : undefined
      if (typeof path !== 'string') continue
      const text = event.data.lines && event.data.lines.text !== undefined ? String(event.data.lines.text).trimEnd() : ''
      items.push({ path, name: basename(path), line: event.data.line_number, text: text.slice(0, 300) })
      if (items.length >= MAX_RESULTS) break
    }
    return { items, scanned, truncated: items.length >= MAX_RESULTS || result.truncated }
  })
}

/** Run one ripgrep command; a timeout is reported as a truncated answer. */
function runRipgrep(engine, args) {
  return new Promise((resolve) => {
    execFile(engine, args, {
      timeout: SEARCH_BUDGET_MS,
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
      env: { ...process.env, RIPGREP_CONFIG_PATH: '' },
    }, (error, stdout) => {
      resolve({ stdout: stdout ?? '', truncated: error !== null && error.killed === true })
    })
  })
}

/** Dependency-free fallback when ripgrep is unavailable: walk, then scan a bounded set. */
async function scanFallback(term, mode, roots) {
  const needle = term.toLowerCase()
  const items = []
  const files = []
  let scanned = 0
  let truncated = false
  const deadline = Date.now() + SEARCH_BUDGET_MS
  const pending = roots.slice()
  while (pending.length > 0 && !truncated) {
    const dir = pending.shift()
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch (error) {
      continue
    }
    for (const entry of entries) {
      if (Date.now() > deadline || scanned > MAX_FILES_SCANNED) {
        truncated = true
        break
      }
      if (entry.name.startsWith('.')) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) pending.push(full)
        continue
      }
      if (!entry.isFile()) continue
      if (mode === 'name') {
        scanned += 1
        if (entry.name.toLowerCase().includes(needle)) {
          items.push({ path: full, name: entry.name })
          if (items.length >= MAX_RESULTS) {
            truncated = true
            break
          }
        }
        continue
      }
      if (!isTextName(entry.name)) continue
      scanned += 1
      files.push(full)
    }
  }
  if (mode === 'content') await scanContents(files, needle, deadline, items)
  return { items, scanned, truncated }
}

/** Read the collected files a few at a time; the deadline and the result cap stop the loop. */
async function scanContents(files, needle, deadline, items) {
  let index = 0
  let stop = false
  const worker = async () => {
    while (!stop) {
      if (Date.now() > deadline || items.length >= MAX_RESULTS) {
        stop = true
        return
      }
      const at = index
      index += 1
      if (at >= files.length) return
      for (const line of await contentHit(files[at], needle)) {
        items.push({ path: files[at], name: basename(files[at]), line: line.number, text: line.text })
        if (items.length >= MAX_RESULTS) {
          stop = true
          return
        }
      }
    }
  }
  await Promise.all(Array.from({ length: SCAN_CONCURRENCY }, worker))
}

/** Lines of one file that contain the needle, capped per file. */
async function contentHit(path, needle) {
  let info
  try {
    info = await stat(path)
  } catch (error) {
    return []
  }
  if (!info.isFile() || info.size > MAX_FILE_BYTES) return []
  let buffer
  try {
    buffer = await readFile(path)
  } catch (error) {
    return []
  }
  if (buffer.includes(0)) return []
  const decoded = decode(buffer)
  if (decoded === undefined) return []
  const lines = decoded.text.split(/\r?\n/u)
  const hits = []
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].toLowerCase().includes(needle)) {
      hits.push({ number: index + 1, text: lines[index].slice(0, 300) })
      if (hits.length >= 5) break
    }
  }
  return hits
}

/** Whether a file name carries one of the extensions the content search reads. */
function isTextName(name) {
  const at = name.lastIndexOf('.')
  return at > 0 && TEXT_EXT.has(name.slice(at).toLowerCase())
}

/** Run one git command without a shell; a nonzero exit is a result, not a throw. */
function git(args, cwd) {
  return new Promise((resolve) => {
    execFile('git', ['-c', 'core.quotepath=false', '-c', 'core.hooksPath=', ...args], {
      cwd,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' },
    }, (error, stdout, stderr) => {
      resolve({ stdout: stdout ?? '', stderr: stderr ?? '', failed: error !== null && (stdout ?? '') === '' })
    })
  })
}

/** Nearest directory at or above `start` that holds a `.git` entry. */
function findRepository(start) {
  let current = start
  for (;;) {
    if (existsSync(current + sep + '.git')) return current
    const parent = dirname(current)
    if (parent === current) return undefined
    current = parent
  }
}

/** Decode UTF-8, refusing binary content; the flag reports a byte-order mark. */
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

/** Whether `child` lives inside `root`, on normalized case-insensitive Windows paths. */
function contains(root, child) {
  const left = root.replace(/[\\/]+$/u, '').toLowerCase()
  const right = child.replace(/[\\/]+$/u, '').toLowerCase()
  return right === left || right.startsWith(left + sep) || right.startsWith(left + '/')
}

/** One JSON answer. */
function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
}