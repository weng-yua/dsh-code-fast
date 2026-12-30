/**
 * Client half of the code-panel bundle: one tab per file with view/edit/git-changes/git-log modes,
 * plus a search tab for file names and file contents.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-code-panel',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Diagnostics: report how far this bundle got, so a failed load can be read from disk. */
    const report = text => {
      try {
        fetch('/api/plugin-code-panel/log', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text }),
        }).catch(() => undefined)
      } catch (error) {
        // diagnostics must never break the panel
      }
    }
    report('factory: evaluated')
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('error', event => { report('window error: ' + String(event && event.message !== undefined ? event.message : event)) })
      window.addEventListener('unhandledrejection', event => { report('unhandled rejection: ' + String(event && event.reason !== undefined ? event.reason : event)) })
    }

    const NS = 'codePanel'
    const ID = '@local/dsh-code-panel'
    const FILE_KIND = 'code-file'
    const SEARCH_KIND = 'code-search'
    const FILE_ROUTE = '/api/plugin-code-panel/file'
    const GIT_ROUTE = '/api/plugin-code-panel/git'
    const SEARCH_ROUTE = '/api/plugin-code-panel/search'
    const LIST_ROUTE = '/api/plugin-code-panel/list'
    const FS_ROUTE = '/api/plugin-code-panel/fs'
    const PTY_ROUTE = '/api/plugin-code-panel/pty'
    const VENDOR_ROUTE = '/api/plugin-code-panel/vendor/'

    const zh = {
      open: '代码', openHint: '在侧栏用代码面板打开这个文件', search: '搜索', searchHint: '在侧栏搜索文件名或内容',
      view: '查看', edit: '编辑', changes: '变更', log: '记录', title: '代码',
      save: '保存', saving: '保存中…', saved: '已保存', reload: '刷新', loading: '读取中…', dirty: '有未保存的修改',
      failed: '失败：{message}', stale: '文件在磁盘上已被改动，刷新后再改', binary: '不是 UTF-8 文本，不能编辑',
      tooLarge: '文件超过 2 MB', notFile: '不是普通文件', forbidden: '.git 目录里的文件不可写入',
      noSession: '找不到对应的会话', outOfScope: '不在会话的工作区里', missing: '这个标签没有记住文件路径',
      clean: '没有未提交的改动', noRepo: '这个文件不在 git 仓库里', untracked: '未跟踪文件',
      commits: '提交记录', back: '返回变更', noCommits: '这个文件没有提交记录',
      quote: '加入对话', quoteHint: '选中内容后引用选中部分，没选中则引用文件路径', quoted: '已加入对话',
      queryHint: '输入关键字，回车搜索', byName: '文件名', byContent: '内容', searching: '搜索中…',
      noResults: '没有找到结果', truncated: '只显示前 200 条，共扫描 {scanned} 个文件', empty: '先输入关键字',
      results: '{count} 条结果',
      filesTitle: '工作区文件', filesGuide: '浏览工作区文件，可按文件名或内容搜索',
      copyPath: '复制路径', copyRelative: '复制相对路径', reveal: '在资源管理器中打开',
      rename: '重命名', delete: '删除', newFile: '新建文件', newDir: '新建文件夹',
      terminal: '终端', clear: '清空', runHint: '输入命令，回车执行', running: '运行中…',
      restart: '重启', close: '关闭', terminalUnavailable: '当前环境缺少终端组件（node-pty）',
      confirm: '确定', cancel: '取消', exists: '同名文件或文件夹已存在', 'invalid-name': '名称不能包含 \\ / : * ? " < > |',
    }
    const en = {
      open: 'Code', openHint: 'Open this file in the Sidebar code panel', search: 'Search', searchHint: 'Search file names or contents in the Sidebar',
      view: 'View', edit: 'Edit', changes: 'Changes', log: 'History', title: 'Code',
      save: 'Save', saving: 'Saving…', saved: 'Saved', reload: 'Refresh', loading: 'Loading…', dirty: 'Unsaved changes',
      failed: 'Failed: {message}', stale: 'The file changed on disk; refresh before editing', binary: 'Not UTF-8 text; editing is not supported',
      tooLarge: 'This file is over 2 MB', notFile: 'Not a regular file', forbidden: 'Files inside .git cannot be written',
      noSession: 'The Session no longer exists', outOfScope: 'Outside the Session workspace', missing: 'This tab lost track of its file path',
      clean: 'No uncommitted changes', noRepo: 'This file is not inside a git repository', untracked: 'Untracked file',
      commits: 'Commits', back: 'Back to changes', noCommits: 'No commits touch this file',
      quote: 'Add to chat', quoteHint: 'Quote the selection, or the file path when nothing is selected', quoted: 'Added to chat',
      queryHint: 'Type a keyword and press Enter', byName: 'Name', byContent: 'Content', searching: 'Searching…',
      noResults: 'No results', truncated: 'Showing the first 200 of {scanned} scanned files', empty: 'Type a keyword first',
      results: '{count} results',
      filesTitle: 'Workspace files', filesGuide: 'Browse the workspace and search file names or contents',
      copyPath: 'Copy path', copyRelative: 'Copy relative path', reveal: 'Reveal in Explorer',
      rename: 'Rename', delete: 'Delete', newFile: 'New file', newDir: 'New folder',
      terminal: 'Terminal', clear: 'Clear', runHint: 'Type a command and press Enter', running: 'Running…',
      restart: 'Restart', close: 'Close', terminalUnavailable: 'The terminal runtime (node-pty) is missing in this environment',
      confirm: 'OK', cancel: 'Cancel', exists: 'A file or folder with that name already exists', 'invalid-name': 'Names cannot contain \\ / : * ? " < > |',
    }

    const css = `
.dsh-cp-action { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: 4px; height: 24px; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-cp-action:hover, .dsh-cp-action:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-cp-body { display: flex; flex-direction: column; box-sizing: border-box; height: 100%; min-height: 0; }
.dsh-cp-head { display: flex; flex: none; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 34px; padding: 5px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-cp-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--dsw-font-family); font-size: 12px; color: var(--dsw-alias-label-primary); }
.dsh-cp-meta { flex: none; color: var(--dsw-alias-label-tertiary); font-family: var(--dsw-font-family); font-size: 11px; }
.dsh-cp-warn { color: var(--dsw-alias-label-primary-bluish); }
.dsh-cp-spacer { flex: 1; }
.dsh-cp-tabs { display: inline-flex; flex: none; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); overflow: hidden; }
.dsh-cp-tab { height: 22px; padding: 0 8px; border: 0; background: none; color: var(--dsw-alias-label-secondary); font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-cp-tab + .dsh-cp-tab { border-left: 0.5px solid var(--dsw-alias-border-l4); }
.dsh-cp-tab[data-active="true"] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-cp-tab:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-cp-button { flex: none; height: 24px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-cp-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-cp-button:disabled { opacity: 0.5; cursor: default; }
.dsh-cp-content { display: flex; flex: 1; min-height: 0; overflow: auto; }
.dsh-cp-note { display: flex; align-items: center; justify-content: center; width: 100%; padding: 24px; color: var(--dsw-alias-label-secondary); font-family: var(--dsw-font-family); font-size: 13px; text-align: center; }
.dsh-cp-pre { margin: 0; padding: 12px 14px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; white-space: pre; }
.dsh-cp-editor { display: flex; flex: 1; min-width: 0; min-height: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px; }
.dsh-cp-gutter { flex: none; box-sizing: border-box; width: 48px; padding: 12px 8px 12px 0; overflow: hidden; color: var(--dsw-alias-label-tertiary); text-align: right; white-space: pre; user-select: none; }
.dsh-cp-stack { position: relative; flex: 1; min-width: 0; overflow: hidden; }
.dsh-cp-layer { position: absolute; inset: 0; box-sizing: border-box; margin: 0; padding: 12px 14px; border: 0; font: inherit; white-space: pre; tab-size: 4; overflow: auto; }
.dsh-cp-highlight { pointer-events: none; color: var(--dsw-alias-label-primary); }
.dsh-cp-hl-k { color: #569cd6; }
.dsh-cp-hl-s { color: #ce9178; }
.dsh-cp-hl-c { color: #6a9955; }
.dsh-cp-hl-n { color: #b5cea8; }
.dsh-cp-over { background: transparent; color: transparent; caret-color: var(--dsw-alias-label-primary); resize: none; outline: none; }
.dsh-cp-input { flex: 1; box-sizing: border-box; width: 100%; min-height: 0; margin: 0; padding: 12px 14px; border: 0; background: none; color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; tab-size: 4; resize: none; outline: none; }
.dsh-cp-query { display: flex; flex: none; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-cp-field { flex: 1; min-width: 0; height: 26px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 12px; outline: none; }
.dsh-cp-list { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: auto; }
.dsh-cp-vstack { display: flex; flex: 1; min-height: 0; flex-direction: column; }
.dsh-cp-divider { flex: none; height: 6px; cursor: row-resize; }
.dsh-cp-divider:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-cp-term { display: flex; flex: none; flex-direction: column; min-height: 60px; border-top: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-cp-termOut { flex: 1; min-height: 0; margin: 0; padding: 8px 12px; overflow: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.45; }
.dsh-cp-termLine { margin: 0; white-space: pre-wrap; word-break: break-all; }
.dsh-cp-termCmd { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dsh-cp-termFail { color: #e06c75; }
.dsh-cp-termBar { display: flex; flex: none; align-items: center; gap: 6px; padding: 5px 10px; border-top: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-cp-termPrompt { flex: none; color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.dsh-cp-termField { flex: 1; min-width: 0; border: 0; background: none; outline: none; color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.dsh-cp-menu { position: fixed; z-index: 60; min-width: 168px; padding: 4px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-elevated, #fff); box-shadow: 0 6px 20px rgba(0,0,0,0.16); }
.dsh-cp-menuItem { display: block; width: 100%; padding: 5px 8px; border: 0; border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 12px; text-align: left; cursor: pointer; }
.dsh-cp-menuItem:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-cp-mask { position: fixed; inset: 0; z-index: 70; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.18); }
.dsh-cp-dialog { display: flex; flex-direction: column; gap: 10px; width: 300px; padding: 14px; border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-elevated, #fff); box-shadow: 0 12px 32px rgba(0,0,0,0.2); }
.dsh-cp-dialogTitle { font-family: var(--dsw-font-family); font-size: 13px; color: var(--dsw-alias-label-primary); }
.dsh-cp-dialogRow { display: flex; justify-content: flex-end; gap: 8px; }
.dsh-cp-item { display: flex; flex-direction: column; gap: 2px; padding: 6px 10px; border: 0; border-bottom: 0.5px solid var(--dsw-alias-border-l3); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 12px; text-align: left; cursor: pointer; }
.dsh-cp-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-cp-itemName { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-cp-itemPath { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-cp-itemLine { overflow: hidden; text-overflow: ellipsis; white-space: pre; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.dsh-cp-foot { flex: none; padding: 4px 10px; border-top: 0.5px solid var(--dsw-alias-border-l3); color: var(--dsw-alias-label-tertiary); font-family: var(--dsw-font-family); font-size: 11px; }

.dsh-cp-term { display: flex; flex: none; flex-direction: column; min-height: 80px; border-top: 0.5px solid var(--dsw-alias-border-l3); background: #1e1e1e; color: #d4d4d4; }
.dsh-cp-termHead { display: flex; flex: none; align-items: center; gap: 6px; padding: 2px 8px; background: #252526; border-bottom: 0.5px solid #333; font-family: var(--dsw-font-family); font-size: 11px; color: #9da5b4; }
.dsh-cp-termPath { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-cp-termBtn { flex: none; height: 20px; padding: 0 6px; border: 0; border-radius: 3px; background: none; color: #c5c5c5; font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-cp-termBtn:hover { background: #37373d; }
.dsh-cp-termBox { flex: 1; min-height: 0; padding: 4px 8px; overflow: hidden; }
.dsh-cp-termBox .xterm { height: 100%; }
.dsh-cp-termError { padding: 6px 10px; color: #e06c75; font-family: var(--dsw-font-family); font-size: 12px; }
`

    /** Last path segment, for titles and labels. */
    function fileNameOf(path) {
      const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
      return index < 0 ? path : path.slice(index + 1)
    }

    /** Keywords per language family for the lightweight highlighter. */
    const KEYWORDS = {
      php: 'abstract|and|array|as|break|callable|case|catch|class|clone|const|continue|declare|default|do|echo|else|elseif|empty|enddeclare|endfor|endforeach|endif|endswitch|endwhile|enum|extends|final|finally|fn|for|foreach|function|global|goto|if|implements|include|include_once|instanceof|insteadof|interface|isset|list|match|namespace|new|or|print|private|protected|public|readonly|require|require_once|return|static|switch|throw|trait|try|unset|use|var|while|xor|yield|true|false|null|int|string|bool|float|void|self|parent',
      js: 'async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|from|function|get|if|import|in|instanceof|let|new|of|return|set|static|super|switch|this|throw|try|typeof|var|void|while|with|yield|true|false|null|undefined|interface|type|enum|implements|public|private|protected|readonly',
      py: 'and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield',
      sql: 'select|from|where|insert|into|values|update|set|delete|create|table|alter|drop|index|join|left|right|inner|outer|on|group|by|order|having|limit|offset|union|all|as|and|or|not|null|is|in|exists|between|like|case|when|then|else|end|distinct|count|sum|avg|min|max|primary|key|foreign|references|default',
      sh: 'if|then|else|elif|fi|for|while|do|done|case|esac|function|return|local|export|source|echo|exit|set|unset|read|shift|test|true|false',
    }

    /** Escape text so it can sit inside the highlight layer. */
    function escapeHtml(text) {
      return text.replace(/[&<>]/gu, character => character === '&' ? '&amp;' : character === '<' ? '&lt;' : '&gt;')
    }

    /** Small regex highlighter: comments, strings, numbers and keywords, enough to keep code legible. */
    function highlight(text, language) {
      const keywords = KEYWORDS[language] ?? KEYWORDS.js
      const pattern = new RegExp('(\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|(\'(?:[^\'\\\\]|\\\\.)*\'|"(?:[^"\\\\]|\\\\.)*"|\x60(?:[^\x60\\\\]|\\\\.)*\x60)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(' + keywords + ')\\b', 'gu')
      let html = ''
      let last = 0
      for (const match of text.matchAll(pattern)) {
        html += escapeHtml(text.slice(last, match.index))
        const kind = match[1] !== undefined ? 'c' : match[2] !== undefined ? 's' : match[3] !== undefined ? 'n' : 'k'
        html += '<span class="dsh-cp-hl-' + kind + '">' + escapeHtml(match[0]) + '</span>'
        last = match.index + match[0].length
      }
      return html + escapeHtml(text.slice(last))
    }

    /** Language family from a file name, for the highlighter. */
    function languageOf(path) {
      const at = path.lastIndexOf('.')
      const extension = at < 0 ? '' : path.slice(at + 1).toLowerCase()
      if (extension === 'php') return 'php'
      if (['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'json', 'vue', 'go', 'java', 'cs', 'c', 'h', 'cpp'].includes(extension)) return 'js'
      if (['py', 'rb'].includes(extension)) return 'py'
      if (['sql'].includes(extension)) return 'sql'
      if (['sh', 'ps1', 'bat', 'cmd'].includes(extension)) return 'sh'
      return 'js'
    }

    /** One JSON answer from the Host, with the status code kept for the caller. */
    function fetchJson(url, init) {
      return fetch(url, init).then(response => response.json()
        .catch(() => ({ kind: 'error', message: 'HTTP ' + response.status }))
        .then(data => ({ ok: response.ok, data })))
    }

    /** Load xterm.js and its fit addon once, from the files this plugin serves. */
    let xtermLoader
    function loadXterm() {
      if (xtermLoader !== undefined) return xtermLoader
      xtermLoader = new Promise((resolve, reject) => {
        if (document.querySelector('link[data-dsh-cp-xterm]') === null) {
          const link = document.createElement('link')
          link.rel = 'stylesheet'
          link.href = VENDOR_ROUTE + 'xterm.css'
          link.setAttribute('data-dsh-cp-xterm', '')
          document.head.appendChild(link)
        }
        const loadScript = (name, present) => new Promise((done, fail) => {
          if (present()) { done(); return }
          const script = document.createElement('script')
          script.src = VENDOR_ROUTE + name
          script.async = true
          script.onload = () => done()
          script.onerror = () => fail(new Error('cannot load ' + name))
          document.head.appendChild(script)
        })
        loadScript('xterm.js', () => typeof window.Terminal === 'function')
          .then(() => loadScript('addon-fit.js', () => window.FitAddon !== undefined && window.FitAddon.FitAddon !== undefined))
          .then(() => resolve())
          .catch(reject)
      })
      return xtermLoader
    }

    /** Human-readable reason for one Host answer. */
    function reasonOf(translate, data) {
      if (data === null || data === undefined) return translate('failed', { message: 'unknown' })
      if (data.kind === 'binary') return translate('binary')
      if (data.kind === 'too-large') return translate('tooLarge')
      if (data.kind === 'not-file') return translate('notFile')
      if (data.kind === 'forbidden') return translate('forbidden')
      if (data.kind === 'no-session') return translate('noSession')
      if (data.kind === 'out-of-scope') return translate('outOfScope')
      if (data.kind === 'missing') return translate('failed', { message: 'missing' })
      if (data.kind === 'stale') return translate('stale')
      return translate('failed', { message: String(data.message !== undefined ? data.message : data.kind) })
    }

    /** Workspace root seen by the newest listing, used for relative paths. */
    let knownRoot = undefined

    /** Write one string to the clipboard, ignoring an unavailable API. */
    function copyText(text) {
      try {
        if (navigator.clipboard !== undefined) {
          navigator.clipboard.writeText(text).catch(() => undefined)
          return
        }
      } catch (error) {
        // fall back to the legacy path
      }
      const area = document.createElement('textarea')
      area.value = text
      document.body.appendChild(area)
      area.select()
      try {
        document.execCommand('copy')
      } catch (error) {
        // nothing else to try
      }
      document.body.removeChild(area)
    }

    /** Path relative to the workspace root, with forward slashes. */
    function relativeOf(path) {
      if (knownRoot === undefined) return path
      const root = knownRoot.replace(/[\\/]+$/u, '')
      if (path.toLowerCase().startsWith(root.toLowerCase() + '\\')) return path.slice(root.length + 1).replace(/\\/gu, '/')
      return path
    }

    /** Floating menu drawn at the pointer. */
    function ContextMenu(props) {
      const { items, x, y, onClose } = props
      React.useEffect(() => {
        const close = () => { onClose() }
        window.addEventListener('pointerdown', close)
        window.addEventListener('blur', close)
        return () => {
          window.removeEventListener('pointerdown', close)
          window.removeEventListener('blur', close)
        }
      }, [onClose])
      return h('div', {
        className: 'dsh-cp-menu',
        style: { left: x, top: y },
        onPointerDown: event => { event.stopPropagation() },
        onContextMenu: event => { event.preventDefault() },
      }, items.map(item => h('button', {
        key: item.key,
        type: 'button',
        className: 'dsh-cp-menuItem',
        onClick: () => { onClose(); item.run() },
      }, item.label)))
    }

    /** One-field dialog used by create and rename. */
    function NameDialog(props) {
      const { title, initial, onDone, onCancel, t } = props
      const translate = typeof t === 'function' ? t : key => key
      const [value, setValue] = React.useState(initial === undefined ? '' : initial)
      return h('div', { className: 'dsh-cp-mask', onContextMenu: event => { event.preventDefault() } },
        h('div', { className: 'dsh-cp-dialog' },
          h('div', { className: 'dsh-cp-dialogTitle' }, title),
          h('input', {
            className: 'dsh-cp-field',
            value,
            autoFocus: true,
            onChange: event => { setValue(event.target.value) },
            onKeyDown: event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onDone(value)
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                onCancel()
              }
            },
          }),
          h('div', { className: 'dsh-cp-dialogRow' },
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: onCancel }, translate('cancel')),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: () => { onDone(value) } }, translate('confirm')))))
    }

    /** Preview-header action: open this file in the code panel tab. */
    function OpenButton(props) {
      const { t, openFile } = props
      const translate = typeof t === 'function' ? t : key => key
      const [busy, setBusy] = React.useState(false)
      const click = () => {
        if (busy) return
        setBusy(true)
        Promise.resolve(openFile(props.absolutePath))
          .catch(error => { console.warn('code-panel: open failed:', error) })
          .then(() => { setBusy(false) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button', className: 'dsh-cp-action', title: translate('openHint'), 'aria-label': translate('open'),
          onPointerDown: event => { event.preventDefault() },
          onClick: click,
        }, h('span', null, translate('open'))))
    }

    /** File tab header action: open the search tab. */
    function SearchButton(props) {
      const { t, openSearch } = props
      const translate = typeof t === 'function' ? t : key => key
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button', className: 'dsh-cp-action', title: translate('searchHint'), 'aria-label': translate('search'),
          onPointerDown: event => { event.preventDefault() },
          onClick: () => { Promise.resolve(openSearch()).catch(error => { console.warn('code-panel: search failed:', error) }) },
        }, h('span', null, translate('search'))))
    }

    /** Tab body: one file, switching between view, edit, uncommitted changes and history. */
    function FileBody(props) {
      const { sessionId, t, useTabInfo, renderFactorySlot, pathOf, inputActions } = props
      const translate = typeof t === 'function' ? t : key => key
      const { tab } = useTabInfo()
      const path = pathOf(tab.id)
      const [mode, setMode] = React.useState('editor')
      const [revision, setRevision] = React.useState(0)
      const [file, setFile] = React.useState({ phase: 'loading' })
      const [git, setGit] = React.useState({ phase: 'idle' })
      const [history, setHistory] = React.useState({ phase: 'idle' })
      const [shown, setShown] = React.useState(null)
      const [draft, setDraft] = React.useState(null)
      const [status, setStatus] = React.useState({ kind: 'idle' })
      const [menu, setMenu] = React.useState(null)
      const termBoxRef = React.useRef(null)
      const termInstanceRef = React.useRef(null)
      const termFitRef = React.useRef(null)
      const termResizeRef = React.useRef(null)
      const ptyIdRef = React.useRef(undefined)
      const ptyTimerRef = React.useRef(undefined)
      const ptySinceRef = React.useRef(0)
      const [term, setTerm] = React.useState({ open: false, height: 240, phase: 'idle', error: undefined })
      React.useEffect(() => { report('file tab props: ' + Object.keys(props).sort().join(',')) }, [])
      const bodyRef = React.useRef(null)
      const preRef = React.useRef(null)
      const gutterRef = React.useRef(null)
      const areaRef = React.useRef(null)
      React.useEffect(() => {
        if (path === undefined) return undefined
        const controller = new AbortController()
        setFile({ phase: 'loading' })
        setDraft(null)
        const query = 'sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path)
        fetchJson(FILE_ROUTE + '?' + query, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(result => {
            if (controller.signal.aborted) return
            if (result.data.kind === 'text') {
              setFile({ phase: 'ready', data: result.data })
              setDraft(result.data.text)
              return
            }
            setFile({ phase: 'problem', data: result.data })
          })
          .catch(error => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setFile({ phase: 'failed', message: String(error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [path, revision, sessionId])
      React.useEffect(() => {
        if (path === undefined || mode !== 'changes') return undefined
        const controller = new AbortController()
        setGit({ phase: 'loading' })
        setShown(null)
        const query = 'sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path) + '&mode=changes'
        fetchJson(GIT_ROUTE + '?' + query, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(result => { if (!controller.signal.aborted) setGit({ phase: 'ready', data: result.data }) })
          .catch(error => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setGit({ phase: 'failed', message: String(error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [path, mode, revision, sessionId])
      React.useEffect(() => {
        if (path === undefined || mode !== 'log') return undefined
        const controller = new AbortController()
        setHistory({ phase: 'loading' })
        const query = 'sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path) + '&mode=log'
        fetchJson(GIT_ROUTE + '?' + query, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(result => { if (!controller.signal.aborted) setHistory({ phase: 'ready', data: result.data }) })
          .catch(error => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setHistory({ phase: 'failed', message: String(error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [path, mode, revision, sessionId])
      const base = file.phase === 'ready' ? file.data : null
      const dirty = base !== null && draft !== null && draft !== base.text
      const save = () => {
        if (base === null || draft === null || !dirty || status.kind === 'saving') return
        setStatus({ kind: 'saving' })
        fetchJson(FILE_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ sessionId, path, text: draft, eol: base.eol, bom: base.bom, mtimeMs: base.mtimeMs }),
        })
          .then(result => {
            if (result.data.kind === 'saved') {
              setFile({ phase: 'ready', data: { ...base, text: draft, mtimeMs: result.data.mtimeMs } })
              setStatus({ kind: 'saved' })
              return
            }
            setStatus({ kind: 'failed', data: result.data })
          })
          .catch(error => { setStatus({ kind: 'failed', data: { kind: 'error', message: String(error.message !== undefined ? error.message : error) } }) })
      }
      /** Folder the terminal starts in: the open file's own directory. */
      const termCwd = path === undefined ? undefined : (() => {
        const at = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
        return at <= 0 ? path : path.slice(0, at)
      })()

      /** Stop the output poller. */
      const stopPolling = () => {
        if (ptyTimerRef.current !== undefined) {
          clearTimeout(ptyTimerRef.current)
          ptyTimerRef.current = undefined
        }
      }

      /** Close the shell of this tab and clear the terminal view. */
      const teardownTerminal = () => {
        stopPolling()
        const id = ptyIdRef.current
        ptyIdRef.current = undefined
        if (id !== undefined) {
          fetch(PTY_ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'dispose', sessionId, id }),
          }).catch(() => undefined)
        }
        if (termResizeRef.current !== null) {
          termResizeRef.current.disconnect()
          termResizeRef.current = null
        }
        if (termInstanceRef.current !== null) {
          termInstanceRef.current.dispose()
          termInstanceRef.current = null
        }
        termFitRef.current = null
        if (termBoxRef.current !== null) termBoxRef.current.innerHTML = ''
      }

      /** Refit the terminal to the box it currently occupies. */
      const fitTerminal = () => {
        const fit = termFitRef.current
        if (fit !== null && fit !== undefined) {
          try {
            fit.fit()
          } catch (error) {
            // a hidden or zero-sized box cannot be measured
          }
        }
      }

      /** Keep reading output until the shell exits. */
      const pollPty = id => {
        fetch(PTY_ROUTE + '?id=' + encodeURIComponent(id) + '&since=' + ptySinceRef.current, { headers: { accept: 'application/json' } })
          .then(response => response.json())
          .then(data => {
            if (ptyIdRef.current !== id) return
            const instance = termInstanceRef.current
            if (data.kind !== 'ok') {
              if (instance !== null) instance.write('\r\n[terminal closed]\r\n')
              return
            }
            if (typeof data.chunk === 'string' && data.chunk !== '') {
              ptySinceRef.current = data.next
              if (instance !== null) instance.write(data.chunk)
            }
            if (data.alive === false) {
              if (instance !== null) instance.write('\r\n[process exited]\r\n')
              ptyIdRef.current = undefined
              return
            }
            ptyTimerRef.current = setTimeout(() => { pollPty(id) }, 50)
          })
          .catch(() => {
            if (ptyIdRef.current === id) ptyTimerRef.current = setTimeout(() => { pollPty(id) }, 500)
          })
      }

      /** Create the xterm view and its shell on first open. */
      const startTerminal = () => {
        if (path === undefined || termCwd === undefined) return
        if (termInstanceRef.current !== null) {
          fitTerminal()
          termInstanceRef.current.focus()
          return
        }
        report('terminal: start for ' + termCwd)
        setTerm(state => ({ ...state, phase: 'starting', error: undefined }))
        loadXterm().then(() => {
          if (termBoxRef.current === null) return
          const box = termBoxRef.current
          box.innerHTML = ''
          const instance = new window.Terminal({
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: 12,
            cursorBlink: true,
            scrollback: 3000,
            theme: {
              background: '#1e1e1e', foreground: '#d4d4d4', cursor: '#ffffff', selectionBackground: '#264f78',
              black: '#000000', red: '#cd3131', green: '#0dbc79', yellow: '#e5e510', blue: '#2472c8', magenta: '#bc3fbc', cyan: '#11a8cd', white: '#e5e5e5',
              brightBlack: '#666666', brightRed: '#f14c4c', brightGreen: '#23d18b', brightYellow: '#f5f543', brightBlue: '#3b8eea', brightMagenta: '#d670d6', brightCyan: '#29b8db', brightWhite: '#ffffff',
            },
          })
          const fit = window.FitAddon !== undefined && window.FitAddon.FitAddon !== undefined ? new window.FitAddon.FitAddon() : undefined
          if (fit !== undefined) instance.loadAddon(fit)
          instance.open(box)
          termInstanceRef.current = instance
          termFitRef.current = fit
          if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(() => { fitTerminal() })
            observer.observe(box)
            termResizeRef.current = observer
          }
          fitTerminal()
          instance.attachCustomKeyEventHandler(event => {
            if (event.type !== 'keydown') return true
            if (event.ctrlKey && !event.shiftKey && (event.key === 'c' || event.key === 'C')) {
              if (instance.hasSelection()) {
                if (navigator.clipboard !== undefined) navigator.clipboard.writeText(instance.getSelection()).catch(() => undefined)
                return false
              }
              return true
            }
            if (event.ctrlKey && (event.key === 'v' || event.key === 'V')) {
              if (navigator.clipboard !== undefined) navigator.clipboard.readText().then(clipped => { if (clipped !== '') instance.paste(clipped) }).catch(() => undefined)
              return false
            }
            return true
          })
          fetchJson(PTY_ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ action: 'create', sessionId, cwd: termCwd, cols: instance.cols, rows: instance.rows }),
          })
            .then(result => {
              if (result.data.kind !== 'ok') {
                const message = result.data.kind === 'unavailable' ? translate('terminalUnavailable') : reasonOf(translate, result.data)
                setTerm(state => ({ ...state, phase: 'failed', error: message }))
                return
              }
              ptyIdRef.current = result.data.id
              ptySinceRef.current = 0
              setTerm(state => ({ ...state, phase: 'ready' }))
              instance.onData(data => {
                const id = ptyIdRef.current
                if (id === undefined) return
                fetch(PTY_ROUTE, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ action: 'input', sessionId, id, data }),
                }).catch(() => undefined)
              })
              instance.onResize(size => {
                const id = ptyIdRef.current
                if (id === undefined) return
                fetch(PTY_ROUTE, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ action: 'resize', sessionId, id, cols: size.cols, rows: size.rows }),
                }).catch(() => undefined)
              })
              instance.focus()
              pollPty(result.data.id)
            })
            .catch(error => {
              setTerm(state => ({ ...state, phase: 'failed', error: String(error.message === undefined ? error : error.message) }))
            })
        }).catch(error => {
          setTerm(state => ({ ...state, phase: 'failed', error: String(error.message === undefined ? error : error.message) }))
        })
      }

      /** Close the current shell and open a fresh one in the same directory. */
      const restartTerminal = () => {
        teardownTerminal()
        startTerminal()
      }

      /** Quote the selection inside this tab, or the file path when nothing is selected. */
      const quote = () => {
        report('quote: inputActions=' + String(inputActions !== undefined) + ' path=' + String(path))
        if (inputActions === undefined || path === undefined) return
        const area = areaRef.current
        if (area !== null && area.selectionStart !== area.selectionEnd) {
          const inside = draft.slice(area.selectionStart, area.selectionEnd).trim()
          if (inside !== '') {
            const head = 'File: ' + path
            const summary = { label: fileNameOf(path), title: path, body: inside.split('\n')[0] }
            const accepted = inputActions.insertQuote(head + '\n\n' + inside, summary)
            report('quote: accepted=' + String(accepted) + ' chars=' + inside.length)
            if (accepted) setStatus({ kind: 'quoted' })
            return
          }
        }
        const selected = (() => {
          const root = bodyRef.current
          const selection = typeof window.getSelection === 'function' ? window.getSelection() : null
          if (root === null || selection === null || selection.isCollapsed) return ''
          const anchor = selection.anchorNode
          if (anchor === null || !root.contains(anchor.nodeType === 3 ? anchor.parentNode : anchor)) return ''
          return String(selection.toString()).trim()
        })()
        const head = 'File: ' + path
        const text = selected === '' ? head : head + '\n\n' + selected
        const summary = { label: fileNameOf(path), title: path, body: selected === '' ? path : selected.split('\n')[0] }
        const accepted = inputActions.insertQuote(text, summary)
        report('quote: accepted=' + String(accepted) + ' chars=' + text.length)
        if (accepted) setStatus({ kind: 'quoted' })
      }
      const loadCommit = rev => {
        const controller = new AbortController()
        setShown({ phase: 'loading', rev })
        const query = 'sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path) + '&mode=show&rev=' + encodeURIComponent(rev)
        fetchJson(GIT_ROUTE + '?' + query, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(result => setShown({ phase: 'ready', rev, data: result.data }))
          .catch(error => setShown({ phase: 'failed', rev, message: String(error.message !== undefined ? error.message : error) }))
      }
      const viewer = (code, name, fallbackClass) => renderFactorySlot('code.viewer', {
        code,
        path: name,
        onLoadFailure: () => undefined,
      }, { fallback: h('pre', { className: fallbackClass }, code) })
      const modeTabs = [['editor', 'edit'], ['changes', 'changes'], ['log', 'log']].map(([key, label]) => h('button', {
        key,
        type: 'button',
        className: 'dsh-cp-tab',
        'data-active': mode === key ? 'true' : 'false',
        onClick: () => { setMode(key) },
      }, translate(label)))
      const note = (() => {
        if (path === undefined) return { text: translate('missing'), tone: 'warn' }
        if (file.phase === 'loading') return { text: translate('loading'), tone: 'quiet' }
        if (file.phase === 'problem') return { text: reasonOf(translate, file.data), tone: 'warn' }
        if (file.phase === 'failed') return { text: translate('failed', { message: file.message }), tone: 'warn' }
        if (status.kind === 'failed') return { text: reasonOf(translate, status.data), tone: 'warn' }
        if (status.kind === 'saving') return { text: translate('saving'), tone: 'quiet' }
        if (status.kind === 'saved') return { text: translate('saved'), tone: 'quiet' }
        if (status.kind === 'quoted') return { text: translate('quoted'), tone: 'quiet' }
        if (dirty) return { text: translate('dirty'), tone: 'warn' }
        return null
      })()
      const content = () => {
        if (path === undefined || file.phase === 'problem' || file.phase === 'failed') {
          return h('div', { className: 'dsh-cp-note' }, note === null ? translate('loading') : note.text)
        }
        if (file.phase === 'loading' || draft === null) return h('div', { className: 'dsh-cp-note' }, translate('loading'))
        if (mode === 'changes') {
          if (git.phase === 'failed') return h('div', { className: 'dsh-cp-note' }, translate('failed', { message: git.message }))
          if (git.phase !== 'ready') return h('div', { className: 'dsh-cp-note' }, translate('loading'))
          if (git.data.kind === 'no-repo') return h('div', { className: 'dsh-cp-note' }, translate('noRepo'))
          if (git.data.kind === 'clean') return h('div', { className: 'dsh-cp-note' }, translate('clean'))
          if (git.data.diff === undefined) return h('div', { className: 'dsh-cp-note' }, reasonOf(translate, git.data))
          return viewer(git.data.diff, fileNameOf(path) + '.diff', 'dsh-cp-pre')
        }
        if (mode === 'log') {
          if (shown !== null) {
            if (shown.phase === 'loading') return h('div', { className: 'dsh-cp-note' }, translate('loading'))
            if (shown.phase === 'failed') return h('div', { className: 'dsh-cp-note' }, translate('failed', { message: shown.message }))
            if (shown.data.diff === undefined) return h('div', { className: 'dsh-cp-note' }, translate('clean'))
            return h('div', { className: 'dsh-cp-list' }, viewer(shown.data.diff, shown.rev.slice(0, 8) + '.diff', 'dsh-cp-pre'))
          }
          if (history.phase === 'failed') return h('div', { className: 'dsh-cp-note' }, translate('failed', { message: history.message }))
          if (history.phase !== 'ready') return h('div', { className: 'dsh-cp-note' }, translate('loading'))
          if (history.data.kind === 'no-repo') return h('div', { className: 'dsh-cp-note' }, translate('noRepo'))
          const commits = history.data.commits || []
          if (commits.length === 0) return h('div', { className: 'dsh-cp-note' }, translate('noCommits'))
          return h('div', { className: 'dsh-cp-list' }, commits.map(commit => h('button', {
            key: commit.hash, type: 'button', className: 'dsh-cp-item dsh-cp-commit', onClick: () => { loadCommit(commit.hash) },
          },
          h('span', { className: 'dsh-cp-itemName' }, commit.subject === '' ? commit.hash.slice(0, 8) : commit.subject),
          h('span', { className: 'dsh-cp-itemPath' }, commit.hash.slice(0, 8) + ' · ' + commit.date + ' · ' + commit.author))))
        }
        const lineCount = draft.split('\n').length
        /** Big files skip highlighting and the line gutter: per-line nodes would freeze the page. */
        if (draft.length > 200000 || lineCount > 3000) {
          return h('textarea', {
            className: 'dsh-cp-input',
            value: draft,
            spellCheck: false,
            wrap: 'off',
            'aria-label': translate('edit'),
            onChange: event => { setDraft(event.target.value) },
            onKeyDown: event => {
              if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 's') {
                event.preventDefault()
                save()
              }
            },
          })
        }
        return h('div', { className: 'dsh-cp-editor' },
          h('div', { className: 'dsh-cp-gutter', ref: gutterRef },
            Array.from({ length: Math.min(lineCount, 3000) }, (unused, index) => h('div', { key: index }, index + 1))),
          h('div', { className: 'dsh-cp-stack' },
            h('pre', {
              className: 'dsh-cp-layer dsh-cp-highlight',
              ref: preRef,
              dangerouslySetInnerHTML: { __html: (() => {
                try {
                  return highlight(draft, languageOf(path))
                } catch (error) {
                  return escapeHtml(draft)
                }
              })() },
            }),
            h('textarea', {
              className: 'dsh-cp-layer dsh-cp-over',
              ref: areaRef,
              value: draft,
              spellCheck: false,
              wrap: 'off',
              'aria-label': translate('edit'),
              onChange: event => { setDraft(event.target.value) },
              onContextMenu: event => {
                event.preventDefault()
                const area = event.target
                const picked = area.selectionStart === area.selectionEnd ? '' : draft.slice(area.selectionStart, area.selectionEnd)
                const items = []
                if (inputActions !== undefined) {
                  items.push({
                    key: 'quote',
                    label: picked === '' ? translate('quote') : translate('quote') + ' (' + picked.split('\n').length + ' 行)',
                    run: () => { quote() },
                  })
                }
                items.push({ key: 'copyPath', label: translate('copyPath'), run: () => { copyText(path) } })
                items.push({ key: 'copyRelative', label: translate('copyRelative'), run: () => { copyText(relativeOf(path)) } })
                setMenu({ x: event.clientX, y: event.clientY, items })
              },
              onKeyDown: event => {
                if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 's') {
                  event.preventDefault()
                  save()
                }
              },
              onScroll: event => {
                const area = event.target
                if (preRef.current !== null) {
                  preRef.current.scrollTop = area.scrollTop
                  preRef.current.scrollLeft = area.scrollLeft
                }
                if (gutterRef.current !== null) gutterRef.current.scrollTop = area.scrollTop
              },
            })))
      }
      React.useEffect(() => {
        if (term.open) startTerminal()
      }, [term.open])

      React.useEffect(() => {
        if (!term.open) return undefined
        const frame = requestAnimationFrame(() => { fitTerminal() })
        return () => { cancelAnimationFrame(frame) }
      }, [term.height, term.open])

      React.useEffect(() => () => { teardownTerminal() }, [])

      /** The terminal strip under the editor. */
      const terminalView = () => h('div', { className: 'dsh-cp-term', style: { height: term.height } },
        h('div', { className: 'dsh-cp-termHead' },
          h('span', { className: 'dsh-cp-termPath' }, termCwd === undefined ? '' : termCwd),
          h('span', { className: 'dsh-cp-spacer' }),
          h('button', { type: 'button', className: 'dsh-cp-termBtn', onClick: () => { teardownTerminal(); setTerm(state => ({ ...state, open: false })) } }, translate('close')),
          h('button', { type: 'button', className: 'dsh-cp-termBtn', onClick: restartTerminal }, translate('restart'))),
        h('div', { className: 'dsh-cp-termBox', ref: termBoxRef }),
        term.phase === 'failed' ? h('div', { className: 'dsh-cp-termError' }, term.error) : null)

      const shownHead = mode === 'changes' && git.phase === 'ready' && git.data.kind === 'modified'
        ? h('span', { className: 'dsh-cp-meta' }, '+' + git.data.added + ' −' + git.data.deleted)
        : null
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', { className: 'dsh-cp-body', ref: bodyRef },
          h('div', { className: 'dsh-cp-head' },
            h('span', { className: 'dsh-cp-name' }, path === undefined ? translate('title') : fileNameOf(path)),
            shownHead,
            note === null ? null : h('span', { className: 'dsh-cp-meta' + (note.tone === 'warn' ? ' dsh-cp-warn' : '') }, note.text),
            shown !== null ? h('button', { type: 'button', className: 'dsh-cp-button', onClick: () => { setShown(null) } }, translate('back')) : null,
            h('span', { className: 'dsh-cp-spacer' }),
            h('div', { className: 'dsh-cp-tabs' }, modeTabs),
            h('button', {
              type: 'button',
              className: 'dsh-cp-button',
              'data-active': term.open ? 'true' : 'false',
              onClick: () => { setTerm(state => ({ ...state, open: !state.open })) },
            }, translate('terminal')),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: quote, title: translate('quoteHint') }, translate('quote')),
            h('button', { type: 'button', className: 'dsh-cp-button', disabled: !dirty || status.kind === 'saving', onClick: save }, translate('save')),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: () => { setRevision(value => value + 1) } }, translate('reload'))),
          h('div', { className: 'dsh-cp-vstack' },
            h('div', { className: 'dsh-cp-content', style: { flex: 1, minHeight: 0 } }, (() => {
              try {
                return content()
              } catch (error) {
                report('render failed: ' + String(error && error.stack !== undefined ? error.stack : error))
                return h('div', { className: 'dsh-cp-note' }, translate('failed', { message: String(error && error.message !== undefined ? error.message : error) }))
              }
            })()),
            term.open ? h('div', { className: 'dsh-cp-divider', onPointerDown: dragDivider, title: translate('terminal') }) : null,
            term.open ? terminalView() : null),
          menu === null ? null : h(ContextMenu, { items: menu.items, x: menu.x, y: menu.y, onClose: () => { setMenu(null) } })))
    }

    /** Search tab body: file names or file contents, clicking a hit opens it in a file tab. */
    function SearchBody(props) {
      const { sessionId, t, openFile } = props
      const translate = typeof t === 'function' ? t : key => key
      const [query, setQuery] = React.useState('')
      const [mode, setMode] = React.useState('name')
      const [state, setState] = React.useState({ phase: 'idle' })
      const run = () => {
        const term = query.trim()
        if (term === '') { setState({ phase: 'idle' }); return }
        const controller = new AbortController()
        setState({ phase: 'loading' })
        const search = 'sessionId=' + encodeURIComponent(sessionId) + '&mode=' + mode + '&q=' + encodeURIComponent(term)
        fetchJson(SEARCH_ROUTE + '?' + search, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(result => setState({ phase: 'ready', data: result.data }))
          .catch(error => setState({ phase: 'failed', message: String(error.message !== undefined ? error.message : error) }))
      }
      const list = () => {
        if (state.phase === 'idle') return h('div', { className: 'dsh-cp-note' }, translate('empty'))
        if (state.phase === 'loading') return h('div', { className: 'dsh-cp-note' }, translate('searching'))
        if (state.phase === 'failed') return h('div', { className: 'dsh-cp-note' }, translate('failed', { message: state.message }))
        const data = state.data
        if (data.kind === 'no-session') return h('div', { className: 'dsh-cp-note' }, translate('noSession'))
        if (data.kind === 'results' && (data.items || []).length === 0) return h('div', { className: 'dsh-cp-note' }, translate('noResults'))
        const items = (data.items || []).map((item, index) => h('button', {
          key: item.path + ':' + String(item.line === undefined ? '' : item.line) + ':' + index,
          type: 'button',
          className: 'dsh-cp-item',
          onClick: () => { Promise.resolve(openFile(item.path)).catch(error => { console.warn('code-panel: open failed:', error) }) },
        },
        h('span', { className: 'dsh-cp-itemName' }, item.name),
        item.line === undefined
          ? h('span', { className: 'dsh-cp-itemPath' }, item.path)
          : h('span', { className: 'dsh-cp-itemLine' }, item.line + ': ' + item.text),
        item.line === undefined ? null : h('span', { className: 'dsh-cp-itemPath' }, item.path)))
        return h('div', { className: 'dsh-cp-list' }, items)
      }
      const foot = state.phase === 'ready' && state.data.kind === 'results'
        ? h('div', { className: 'dsh-cp-foot' }, state.data.truncated === true
          ? translate('truncated', { scanned: state.data.scanned })
          : translate('results', { count: (state.data.items || []).length }))
        : null
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', { className: 'dsh-cp-body' },
          h('div', { className: 'dsh-cp-query' },
            h('input', {
              className: 'dsh-cp-field',
              value: query,
              placeholder: translate('queryHint'),
              'aria-label': translate('search'),
              onChange: event => { setQuery(event.target.value) },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); run() } },
            }),
            h('div', { className: 'dsh-cp-tabs' },
              h('button', { type: 'button', className: 'dsh-cp-tab', 'data-active': mode === 'name' ? 'true' : 'false', onClick: () => { setMode('name') } }, translate('byName')),
              h('button', { type: 'button', className: 'dsh-cp-tab', 'data-active': mode === 'content' ? 'true' : 'false', onClick: () => { setMode('content') } }, translate('byContent'))),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: run }, translate('search'))),
          h('div', { className: 'dsh-cp-content' }, list()),
          foot))
    }

    /** Files page body: a lazy workspace tree with a name/content search on top. */
    function FilePanel(props) {
      const { sessionId, t, openFile, inputActions } = props
      const translate = typeof t === 'function' ? t : key => key
      const [levels, setLevels] = React.useState({})
      const [opened, setOpened] = React.useState({})
      const [query, setQuery] = React.useState('')
      const [mode, setMode] = React.useState('name')
      const [results, setResults] = React.useState(undefined)
      const [note, setNote] = React.useState(undefined)
      const [menu, setMenu] = React.useState(null)
      const [dialog, setDialog] = React.useState(null)

      /** Ask the Host to change the file system, then refresh the folder that shows the result. */
      const change = (payload, refreshDir) => {
        fetchJson(FS_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ sessionId, ...payload }),
        })
          .then(result => {
            if (result.data.kind !== 'ok') {
              setNote(reasonOf(translate, result.data))
              return
            }
            setNote(undefined)
            if (refreshDir !== undefined) loadDir(refreshDir)
          })
          .catch(error => setNote(String(error.message === undefined ? error : error.message)))
      }

      /** Parent folder of one path. */
      const parentOf = path => {
        const at = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
        return at <= 0 ? path : path.slice(0, at)
      }

      /** Quote one file (or a folder) into the composer from the tree. */
      const quotePath = path => {
        if (inputActions === undefined) return
        inputActions.insertQuote('File: ' + path, { label: fileNameOf(path), title: path, body: path })
      }

      /** Menu of one tree row. */
      const openEntryMenu = (event, entry) => {
        event.preventDefault()
        event.stopPropagation()
        const items = []
        if (inputActions !== undefined) items.push({ key: 'quote', label: translate('quote'), run: () => { quotePath(entry.path) } })
        items.push({ key: 'copyAbs', label: translate('copyPath'), run: () => { copyText(entry.path) } })
        items.push({ key: 'copyRel', label: translate('copyRelative'), run: () => { copyText(relativeOf(entry.path)) } })
        items.push({ key: 'reveal', label: translate('reveal'), run: () => { change({ op: 'reveal', path: entry.path }) } })
        items.push({ key: 'rename', label: translate('rename'), run: () => { setDialog({ mode: 'rename', path: entry.path, title: translate('rename'), initial: entry.name }) } })
        items.push({ key: 'delete', label: translate('delete'), run: () => { change({ op: 'delete', path: entry.path }, parentOf(entry.path)) } })
        setMenu({ x: event.clientX, y: event.clientY, items })
      }

      /** Menu of the empty area under the tree. */
      const openBlankMenu = (event, dir) => {
        event.preventDefault()
        setMenu({
          x: event.clientX,
          y: event.clientY,
          items: [
            { key: 'newFile', label: translate('newFile'), run: () => { setDialog({ mode: 'create-file', path: dir, title: translate('newFile') }) } },
            { key: 'newDir', label: translate('newDir'), run: () => { setDialog({ mode: 'create-dir', path: dir, title: translate('newDir') }) } },
            { key: 'refresh', label: translate('reload'), run: () => { loadDir(dir) } },
          ],
        })
      }

      /** Run the name dialog's result. */
      const submitDialog = value => {
        if (dialog === null) return
        if (dialog.mode === 'rename') change({ op: 'rename', path: dialog.path, name: value }, parentOf(dialog.path))
        if (dialog.mode === 'create-file') change({ op: 'create', kind: 'file', path: dialog.path, name: value }, dialog.path)
        if (dialog.mode === 'create-dir') change({ op: 'create', kind: 'dir', path: dialog.path, name: value }, dialog.path)
        setDialog(null)
      }
      const loadDir = path => {
        const key = path === undefined ? '' : path
        const url = LIST_ROUTE + '?sessionId=' + encodeURIComponent(sessionId) + (path === undefined ? '' : '&path=' + encodeURIComponent(path))
        setLevels(state => ({ ...state, [key]: { phase: 'loading' } }))
        fetchJson(url, { headers: { accept: 'application/json' } })
          .then(result => {
            if (result.data.kind !== 'entries') {
              setNote(reasonOf(translate, result.data))
              setLevels(state => ({ ...state, [key]: { phase: 'failed' } }))
              return
            }
            setNote(undefined)
            if (path === undefined) knownRoot = result.data.root
            setLevels(state => ({ ...state, [key]: { phase: 'ready', entries: result.data.entries } }))
          })
          .catch(error => {
            setNote(String(error.message !== undefined ? error.message : error))
            setLevels(state => ({ ...state, [key]: { phase: 'failed' } }))
          })
      }
      React.useEffect(() => {
        setOpened({})
        setLevels({})
        loadDir(undefined)
      }, [sessionId])
      const toggle = entry => {
        if (!entry.dir) {
          Promise.resolve(openFile(entry.path)).catch(error => { console.warn('code-panel: open failed:', error) })
          return
        }
        setOpened(state => ({ ...state, [entry.path]: state[entry.path] !== true }))
        if (levels[entry.path] === undefined) loadDir(entry.path)
      }
      const run = () => {
        const term = query.trim()
        if (term === '') { setResults(undefined); return }
        setResults({ phase: 'loading' })
        const url = SEARCH_ROUTE + '?sessionId=' + encodeURIComponent(sessionId) + '&mode=' + mode + '&q=' + encodeURIComponent(term)
        fetchJson(url, { headers: { accept: 'application/json' } })
          .then(result => setResults({ phase: 'ready', data: result.data }))
          .catch(error => setResults({ phase: 'failed', message: String(error.message !== undefined ? error.message : error) }))
      }
      const treeRows = () => {
        const list = []
        const walk = (dir, depth) => {
          const level = levels[dir === undefined ? '' : dir]
          if (level === undefined || level.phase !== 'ready') return
          for (const entry of level.entries) {
            const isOpen = opened[entry.path] === true
            list.push(h('button', {
              key: entry.path,
              type: 'button',
              className: 'dsh-cp-item dsh-cp-row',
              style: { paddingLeft: 8 + depth * 14 },
              title: entry.path,
              onClick: () => { toggle(entry) },
              onContextMenu: event => { openEntryMenu(event, entry) },
            }, h('span', { className: 'dsh-cp-itemName' }, (entry.dir ? (isOpen ? '▾ ' : '▸ ') : '') + entry.name)))
            if (entry.dir && isOpen) walk(entry.path, depth + 1)
          }
        }
        walk(undefined, 0)
        if (note !== undefined) list.push(h('div', { key: 'note', className: 'dsh-cp-foot' }, note))
        return list
      }
      const resultRows = () => {
        if (results === undefined) return []
        if (results.phase === 'loading') return [h('div', { key: 'loading', className: 'dsh-cp-note' }, translate('searching'))]
        if (results.phase === 'failed') return [h('div', { key: 'failed', className: 'dsh-cp-note' }, translate('failed', { message: results.message }))]
        const data = results.data
        if (data.kind !== 'results') return [h('div', { key: 'other', className: 'dsh-cp-note' }, reasonOf(translate, data))]
        if ((data.items || []).length === 0) return [h('div', { key: 'empty', className: 'dsh-cp-note' }, translate('noResults'))]
        return (data.items || []).map((item, index) => h('button', {
          key: item.path + ':' + String(item.line === undefined ? '' : item.line) + ':' + index,
          type: 'button',
          className: 'dsh-cp-item',
          onClick: () => { Promise.resolve(openFile(item.path)).catch(error => { console.warn('code-panel: open failed:', error) }) },
        },
        h('span', { className: 'dsh-cp-itemName' }, item.name),
        item.line === undefined
          ? h('span', { className: 'dsh-cp-itemPath' }, item.path)
          : h('span', { className: 'dsh-cp-itemLine' }, item.line + ': ' + item.text)))
      }
      const searching = query.trim() !== ''
      const rootOfLevel = levels[''] !== undefined && levels[''].entries !== undefined && levels[''].entries.length > 0
        ? parentOf(levels[''].entries[0].path)
        : (knownRoot === undefined ? '' : knownRoot)
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', { className: 'dsh-cp-body' },
          h('div', { className: 'dsh-cp-query' },
            h('input', {
              className: 'dsh-cp-field',
              value: query,
              placeholder: translate('queryHint'),
              'aria-label': translate('search'),
              onChange: event => { setQuery(event.target.value) },
              onKeyDown: event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  run()
                }
                if (event.key === 'Escape') setQuery('')
              },
            }),
            h('div', { className: 'dsh-cp-tabs' },
              h('button', { type: 'button', className: 'dsh-cp-tab', 'data-active': mode === 'name' ? 'true' : 'false', onClick: () => { setMode('name') } }, translate('byName')),
              h('button', { type: 'button', className: 'dsh-cp-tab', 'data-active': mode === 'content' ? 'true' : 'false', onClick: () => { setMode('content') } }, translate('byContent'))),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: run }, translate('search')),
            h('button', { type: 'button', className: 'dsh-cp-button', onClick: () => { setLevels({}); loadDir(undefined) }, title: translate('reload') }, translate('reload')),
            typeof props.renderSlot === 'function' ? props.renderSlot('sidebar.right.tab.files.actions') : null),
          h('div', {
            className: 'dsh-cp-content',
            onContextMenu: event => { openBlankMenu(event, levels[''] === undefined ? undefined : rootOfLevel) },
          }, h('div', {
            className: 'dsh-cp-list',
            onContextMenu: event => { openBlankMenu(event, rootOfLevel) },
          }, searching ? resultRows() : treeRows())),
          menu === null ? null : h(ContextMenu, { items: menu.items, x: menu.x, y: menu.y, onClose: () => { setMenu(null) } }),
          dialog === null ? null : h(NameDialog, {
            title: dialog.title,
            initial: dialog.initial,
            t,
            onCancel: () => { setDialog(null) },
            onDone: submitDialog,
          })))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        report('apply: start')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'code-panel: dictionaries')
        /** Open the code tab of one file in the Session that owns the preview. */
        const openFile = (sessionId, path) => {
          if (ctx.sidebarRight.mounted.getSnapshot() === sessionId) {
            ctx.sidebarRight.openContent(FILE_KIND, { path }, { key: path })
            return
          }
          ctx.sidebarRight.openTabIn(sessionId, FILE_KIND, { params: { path } })
        }
        /** Open the search tab, reusing the single one this Session already has. */
        const openSearch = sessionId => {
          if (ctx.sidebarRight.mounted.getSnapshot() === sessionId) {
            ctx.sidebarRight.openContent(SEARCH_KIND, {}, { key: SEARCH_KIND })
            return
          }
          ctx.sidebarRight.openTabIn(sessionId, SEARCH_KIND)
        }
        /** Navigation parameters of one of our tabs, read through the tab domain. */
        const pathOf = (sessionId, tabId) => {
          const params = ctx.sidebarRight.tabDomain.occurrence(sessionId, { id: tabId }).navigation.getSnapshot().params
          return params !== undefined && typeof params.path === 'string' ? params.path : undefined
        }
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: FILE_KIND,
          multiple: true,
          title: address => {
            try {
              const decoded = decodeURIComponent(address)
              const at = Math.max(decoded.lastIndexOf('/'), decoded.lastIndexOf('\\'))
              const name = at < 0 ? decoded : decoded.slice(at + 1)
              return name.length < 120 && name.includes('.') ? name : t('title')
            } catch (error) {
              return t('title')
            }
          },
        }), 'code-panel: file tab type')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID + '/search',
          kind: SEARCH_KIND,
          multiple: false,
          title: () => t('search'),
        }), 'code-panel: search tab type')
        report('apply: files type')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID + '/files',
          kind: 'files',
          priority: 'extension',
          title: () => t('filesTitle'),
          guide: [{
            id: 'workspace',
            commandId: 'workspace.files',
            order: 10,
            title: () => t('filesTitle'),
            description: () => t('filesGuide'),
          }],
        }), 'code-panel: files tab type')
        report('apply: files body')
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID + '/files',
          locale: NS,
          inject: sessionId => ({ openFile: path => openFile(sessionId, path) }),
        }, FilePanel))
        report('apply: document actions')
        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'code-panel',
          order: 79,
          locale: NS,
          inject: sessionId => ({ openFile: path => openFile(sessionId, path) }),
        }, OpenButton))
        report('apply: files actions')
        ctx.slots.inject('sidebar.right.tab.files.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.files.actions',
          id: 'code-panel-search',
          order: 79,
          locale: NS,
          inject: sessionId => ({ openSearch: () => openSearch(sessionId) }),
        }, SearchButton))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID,
          locale: NS,
          inject: sessionId => ({ pathOf: tabId => pathOf(sessionId, tabId) }),
        }, FileBody))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID + '/search',
          locale: NS,
          inject: sessionId => ({ openFile: path => openFile(sessionId, path) }),
        }, SearchBody))
        report('apply: done')
      },
    }
  },
})
