/**
 * Client half of the git-diff bundle: a preview-header action that opens a Sidebar tab showing
 * the uncommitted changes of that file against HEAD, as a unified +/- diff.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-git-diff',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'gitDiff'
    /** Tab kind opened by the header action; the implementation id keys its body seat. */
    const KIND = 'git-diff'
    const ID = '@local/dsh-git-diff'
    const ROUTE = '/api/plugin-git-diff'
    const zh = {
      label: 'Git diff', hint: '在侧栏打开这个文件相对 HEAD 的未提交改动',
      title: 'Git diff', refresh: '刷新', loading: '读取中…',
      clean: '这个文件没有未提交的改动', noRepo: '这个文件不在 git 仓库里',
      noSession: '找不到对应的会话', outOfScope: '这个文件不在会话的工作区里',
      failed: '读取失败：{message}', truncated: 'diff 太大，只显示前 400 KB', missing: '这个标签没有记住文件路径',
    }
    const en = {
      label: 'Git diff', hint: 'Open this file’s uncommitted changes against HEAD in the Sidebar',
      title: 'Git diff', refresh: 'Refresh', loading: 'Loading…',
      clean: 'This file has no uncommitted changes', noRepo: 'This file is not inside a git repository',
      noSession: 'The Session no longer exists', outOfScope: 'This file is outside the Session workspace',
      failed: 'Could not read the diff: {message}', truncated: 'The diff is large; only the first 400 KB are shown', missing: 'This tab lost track of its file path',
    }
    const ja = {
      label: 'Git diff', hint: 'このファイルの HEAD に対する未コミットの変更をサイドバーで開きます',
      title: 'Git diff', refresh: '更新', loading: '読み込み中…',
      clean: 'このファイルに未コミットの変更はありません', noRepo: 'このファイルは git リポジトリ内にありません',
      noSession: 'セッションが見つかりません', outOfScope: 'このファイルはセッションのワークスペース外です',
      failed: '読み込みに失敗しました：{message}', truncated: 'diff が大きいため先頭 400 KB のみ表示します', missing: 'このタブはファイルパスを失いました',
    }
    const de = {
      label: 'Git diff', hint: 'Nicht übernommene Änderungen dieser Datei gegenüber HEAD in der Seitenleiste öffnen',
      title: 'Git diff', refresh: 'Aktualisieren', loading: 'Wird geladen…',
      clean: 'Diese Datei hat keine nicht übernommenen Änderungen', noRepo: 'Diese Datei liegt in keinem git-Repository',
      noSession: 'Die Sitzung existiert nicht mehr', outOfScope: 'Diese Datei liegt außerhalb des Sitzungsarbeitsbereichs',
      failed: 'Diff konnte nicht gelesen werden: {message}', truncated: 'Der Diff ist groß; nur die ersten 400 KB werden gezeigt', missing: 'Dieser Tab kennt seinen Dateipfad nicht mehr',
    }
    const es = {
      label: 'Git diff', hint: 'Abrir en la barra lateral los cambios sin confirmar de este archivo frente a HEAD',
      title: 'Git diff', refresh: 'Actualizar', loading: 'Cargando…',
      clean: 'Este archivo no tiene cambios sin confirmar', noRepo: 'Este archivo no está en un repositorio git',
      noSession: 'La sesión ya no existe', outOfScope: 'Este archivo está fuera del espacio de trabajo de la sesión',
      failed: 'No se pudo leer el diff: {message}', truncated: 'El diff es grande; solo se muestran los primeros 400 KB', missing: 'Esta pestaña perdió la ruta del archivo',
    }
    const fr = {
      label: 'Git diff', hint: 'Ouvrir dans la barre latérale les modifications non validées de ce fichier par rapport à HEAD',
      title: 'Git diff', refresh: 'Actualiser', loading: 'Chargement…',
      clean: 'Ce fichier n’a pas de modifications non validées', noRepo: 'Ce fichier n’est pas dans un dépôt git',
      noSession: 'La session n’existe plus', outOfScope: 'Ce fichier est hors de l’espace de travail de la session',
      failed: 'Lecture du diff impossible : {message}', truncated: 'Le diff est volumineux ; seuls les 400 premiers Ko sont affichés', missing: 'Cet onglet a perdu le chemin du fichier',
    }
    const pt = {
      label: 'Git diff', hint: 'Abrir na barra lateral as alterações não confirmadas deste arquivo em relação ao HEAD',
      title: 'Git diff', refresh: 'Atualizar', loading: 'Carregando…',
      clean: 'Este arquivo não tem alterações não confirmadas', noRepo: 'Este arquivo não está em um repositório git',
      noSession: 'A sessão não existe mais', outOfScope: 'Este arquivo está fora do espaço de trabalho da sessão',
      failed: 'Não foi possível ler o diff: {message}', truncated: 'O diff é grande; apenas os primeiros 400 KB são exibidos', missing: 'Esta aba perdeu o caminho do arquivo',
    }
    const ru = {
      label: 'Git diff', hint: 'Открыть в боковой панели незакоммиченные изменения этого файла относительно HEAD',
      title: 'Git diff', refresh: 'Обновить', loading: 'Загрузка…',
      clean: 'В этом файле нет незакоммиченных изменений', noRepo: 'Этот файл не входит в git-репозиторий',
      noSession: 'Сессия больше не существует', outOfScope: 'Этот файл вне рабочей области сессии',
      failed: 'Не удалось прочитать diff: {message}', truncated: 'Diff большой; показаны только первые 400 КБ', missing: 'Эта вкладка потеряла путь к файлу',
    }

    const css = `
.dsh-gd-action { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: 4px; height: 24px; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-gd-action:hover, .dsh-gd-action:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-gd-body { display: flex; flex-direction: column; box-sizing: border-box; height: 100%; min-height: 0; }
.dsh-gd-head { display: flex; flex: none; align-items: center; gap: 8px; min-height: 34px; padding: 5px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-gd-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--dsw-font-family); font-size: 12px; color: var(--dsw-alias-label-primary); }
.dsh-gd-meta { flex: none; color: var(--dsw-alias-label-tertiary); font-family: var(--dsw-font-family); font-size: 11px; }
.dsh-gd-added { flex: none; color: var(--dsw-alias-label-primary-bluish); font-family: var(--dsw-font-family); font-size: 11px; }
.dsh-gd-spacer { flex: 1; }
.dsh-gd-button { flex: none; height: 24px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-gd-button:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-gd-content { flex: 1; min-height: 0; overflow: auto; }
.dsh-gd-note { display: flex; align-items: center; justify-content: center; height: 100%; padding: 24px; color: var(--dsw-alias-label-secondary); font-family: var(--dsw-font-family); font-size: 13px; text-align: center; }
.dsh-gd-pre { margin: 0; padding: 12px 14px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; white-space: pre; }
`

    /** Last path segment, for titles and the viewer's language hint. */
    function fileNameOf(path) {
      const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
      return index < 0 ? path : path.slice(index + 1)
    }

    /** Preview-header action: open (or reveal) the diff tab of this file. */
    function DiffButton(props) {
      const { absolutePath, t, openDiff } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const [busy, setBusy] = React.useState(false)
      const click = () => {
        if (busy) return
        setBusy(true)
        Promise.resolve(openDiff(absolutePath))
          .catch((error) => { console.warn('git-diff: open failed:', error) })
          .then(() => { setBusy(false) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button',
          className: 'dsh-gd-action',
          'data-busy': busy ? 'true' : 'false',
          title: translate('hint'),
          'aria-label': translate('label'),
          onPointerDown: (event) => { event.preventDefault() },
          onClick: click,
        },
        h('svg', {
          width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4.2 3v10' }),
        h('path', { d: 'M11.8 3v10' }),
        h('path', { d: 'M6 8h4' }),
        ),
        h('span', null, translate('label'))),
      )
    }

    /** Tab body: fetch and render the uncommitted diff of the file this tab was opened for. */
    function DiffBody(props) {
      const { sessionId, t, useTabInfo, renderFactorySlot, pathOf } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const { tab } = useTabInfo()
      const path = pathOf(tab.id)
      const [revision, setRevision] = React.useState(0)
      const [state, setState] = React.useState({ phase: 'loading' })
      React.useEffect(() => {
        if (path === undefined) return undefined
        const controller = new AbortController()
        setState({ phase: 'loading' })
        const query = `sessionId=${encodeURIComponent(sessionId)}&path=${encodeURIComponent(path)}`
        fetch(`${ROUTE}?${query}`, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(response => response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`)))
          .then(data => { if (!controller.signal.aborted) setState({ phase: 'ready', data }) })
          .catch((error) => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setState({ phase: 'failed', message: String(error && error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [path, revision, sessionId])
      const data = state.phase === 'ready' ? state.data : null
      const message = (() => {
        if (path === undefined) return translate('missing')
        if (state.phase === 'loading') return translate('loading')
        if (state.phase === 'failed') return translate('failed', { message: state.message })
        if (data === null) return translate('loading')
        if (data.kind === 'clean') return translate('clean')
        if (data.kind === 'no-repo') return translate('noRepo')
        if (data.kind === 'no-session') return translate('noSession')
        if (data.kind === 'out-of-scope') return translate('outOfScope')
        if (data.kind === 'error') return translate('failed', { message: data.message })
        return null
      })()
      const content = () => {
        if (message !== null) return h('div', { className: 'dsh-gd-note' }, message)
        return renderFactorySlot('code.viewer', {
          code: data.diff,
          path: `${fileNameOf(path)}.diff`,
          onLoadFailure: () => { setState({ phase: 'failed', message: 'code viewer' }) },
        }, { fallback: h('pre', { className: 'dsh-gd-pre' }, data.diff) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', { className: 'dsh-gd-body' },
          h('div', { className: 'dsh-gd-head' },
            h('span', { className: 'dsh-gd-title' }, path === undefined ? translate('title') : fileNameOf(path)),
            data !== null && data.repoRoot !== undefined ? h('span', { className: 'dsh-gd-meta' }, data.repoRoot) : null,
            data !== null && data.kind === 'modified' ? h('span', { className: 'dsh-gd-added' }, `+${data.added} −${data.deleted}`) : null,
            data !== null && data.truncated === true ? h('span', { className: 'dsh-gd-meta' }, translate('truncated')) : null,
            h('span', { className: 'dsh-gd-spacer' }),
            h('button', { type: 'button', className: 'dsh-gd-button', onClick: () => { setRevision(value => value + 1) } }, translate('refresh')),
          ),
          h('div', { className: 'dsh-gd-content' }, content()),
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }), 'git-diff: dictionaries')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          multiple: true,
          title: (address) => {
            const at = address.lastIndexOf('/')
            try {
              const decoded = decodeURIComponent(at < 0 ? address : address.slice(at + 1))
              return decoded.length < 120 && decoded.includes('.') ? `${decoded} · ${t('title')}` : t('title')
            } catch (error) {
              return t('title')
            }
          },
        }), 'git-diff: tab type')
        /** Open the diff tab of one file in the Session that owns the preview. */
        const openDiff = (sessionId, path) => {
          if (ctx.sidebarRight.mounted.getSnapshot() === sessionId) {
            ctx.sidebarRight.openContent(KIND, { path }, { key: path })
            return
          }
          ctx.sidebarRight.openTabIn(sessionId, KIND, { params: { path } })
        }
        /** Navigation parameters of one of our tabs, read through the tab domain. */
        const pathOf = (sessionId, tabId) => {
          const params = ctx.sidebarRight.tabDomain.occurrence(sessionId, { id: tabId }).navigation.getSnapshot().params
          return params !== undefined && typeof params.path === 'string' ? params.path : undefined
        }
        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'git-diff',
          order: 80,
          locale: NS,
          inject: sessionId => ({ openDiff: path => openDiff(sessionId, path) }),
        }, DiffButton))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID,
          locale: NS,
          inject: sessionId => ({ pathOf: tabId => pathOf(sessionId, tabId) }),
        }, DiffBody))
      },
    }
  },
})
