/**
 * Host half of the git-diff bundle: one authenticated route that reports the uncommitted
 * changes of the file the reader is looking at in the Sidebar preview.
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, isAbsolute, relative, sep } from 'node:path'

/** Page route served inside Connection's authentication fence. */
const ROUTE = '/api/plugin-git-diff'
/** Output kept for one answer; longer diffs are reported as truncated. */
const MAX_DIFF_BYTES = 400_000
/** Per-command budget; a hanging git never holds the request open. */
const GIT_TIMEOUT_MS = 8_000

/** Required Host services: the route fence and the Session's authorized workspace roots. */
export const inject = ['connection', 'workspaceFiles']

/**
 * Register the route.
 * @param ctx - Host context carrying the connection fence and workspace file scopes.
 */
export function apply(ctx) {
  ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: request => answer(ctx, request),
  })
}

/** Answer one diff request: locate the file's repository, then diff that file only. */
async function answer(ctx, request) {
  const query = new URL(request.url).searchParams
  const sessionId = query.get('sessionId')
  const path = query.get('path')
  if (sessionId === null || path === null || !isAbsolute(path)) {
    return json({ kind: 'error', message: 'sessionId and an absolute path are required' }, 400)
  }
  const scope = await ctx.workspaceFiles.scopeOf(sessionId, request.signal)
  if (scope === undefined) return json({ kind: 'no-session' }, 404)
  const inside = scope.roots.some(root => root.host.kind === 'local' && contains(root.rootDir, path))
  if (!inside) return json({ kind: 'out-of-scope' }, 403)
  const repoRoot = findRepository(dirname(path))
  if (repoRoot === undefined) return json({ kind: 'no-repo', path })
  const relPath = relative(repoRoot, path).split(sep).join('/')
  const tracked = await git(['ls-files', '--error-unmatch', '--', relPath], repoRoot)
  const untracked = tracked.stdout.trim() === ''
  const diff = untracked
    ? await git(['diff', '--no-color', '--no-index', '--', '/dev/null', relPath], repoRoot)
    : await diffAgainstHead(repoRoot, relPath)
  const text = diff.stdout
  if (text.trim() === '') {
    return json({ kind: 'clean', repoRoot, relPath })
  }
  const counts = await countChanges(repoRoot, relPath, untracked)
  const truncated = text.length > MAX_DIFF_BYTES
  return json({
    kind: untracked ? 'untracked' : 'modified',
    repoRoot,
    relPath,
    diff: truncated ? text.slice(0, MAX_DIFF_BYTES) : text,
    truncated,
    added: counts.added,
    deleted: counts.deleted,
  })
}

/** Diff one tracked file against HEAD, falling back to the index when the repository has no commit. */
async function diffAgainstHead(repoRoot, relPath) {
  const head = await git(['rev-parse', '--verify', '--quiet', 'HEAD'], repoRoot)
  if (head.failed) return git(['diff', '--no-color', '--no-ext-diff', '-U3', '--', relPath], repoRoot)
  return git(['diff', '--no-color', '--no-ext-diff', '-U3', 'HEAD', '--', relPath], repoRoot)
}

/** Added and deleted line counts for the badge; unknown counts stay zero. */
async function countChanges(repoRoot, relPath, untracked) {
  const stat = untracked
    ? await git(['diff', '--no-color', '--no-index', '--numstat', '--', '/dev/null', relPath], repoRoot)
    : await git(['diff', '--numstat', 'HEAD', '--', relPath], repoRoot)
  const [added, deleted] = stat.stdout.trim().split(/\s+/u)
  return { added: Number(added) || 0, deleted: Number(deleted) || 0 }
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
    if (existsSync(`${current}${sep}.git`)) return current
    const parent = dirname(current)
    if (parent === current) return undefined
    current = parent
  }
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
