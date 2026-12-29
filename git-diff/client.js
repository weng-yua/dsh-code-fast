/**
 * Client half of the git-diff bundle: a preview-header action that opens one panel with the
 * uncommitted changes of the file being previewed, rendered as a unified +/- diff.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-git-diff',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'gitDiff'
    const ROUTE = '/api/plugin-git-diff'
    const zh = {
      label: 'Git diff', hint: '查看这个文件相对 HEAD 的未提交改动',
      refresh: '刷新', close: '关闭', loading: '读取中…',
      clean: '这个文件没有未提交的改动', noRepo: '这个文件不在 git 仓库里',
      noSession: '找不到对应的会话', outOfScope: '这个文件不在会话的工作区里',
      failed: '读取失败：{message}', truncated: 'diff 太大，只显示前 400 KB',
    }
    const en = {
      label: 'Git diff', hint: 'Uncommitted changes of this file against HEAD',
      refresh: 'Refresh', close: 'Close', loading: 'Loading…',
      clean: 'This file has no uncommitted changes', noRepo: 'This file is not inside a git repository',
      noSession: 'The Session no longer exists', outOfScope: 'This file is outside the Session workspace',
      failed: 'Could not read the diff: {message}', truncated: 'The diff is large; only the first 400 KB are shown',
    }
    const ja = {
      label: 'Git diff', hint: 'このファイルの HEAD に対する未コミットの変更',
      refresh: '更新', close: '閉じる', loading: '読み込み中…',
      clean: 'このファイルに未コミットの変更はありません', noRepo: 'このファイルは git リポジトリ内にありません',
      noSession: 'セッションが見つかりません', outOfScope: 'このファイルはセッションのワークスペース外です',
      failed: '読み込みに失敗しました：{message}', truncated: 'diff が大きいため先頭 400 KB のみ表示します',
    }
    const de = {
      label: 'Git diff', hint: 'Nicht übernommene Änderungen dieser Datei gegenüber HEAD',
      refresh: 'Aktualisieren', close: 'Schließen', loading: 'Wird geladen…',
      clean: 'Diese Datei hat keine nicht übernommenen Änderungen', noRepo: 'Diese Datei liegt in keinem git-Repository',
      noSession: 'Die Sitzung existiert nicht mehr', outOfScope: 'Diese Datei liegt außerhalb des Sitzungsarbeitsbereichs',
      failed: 'Diff konnte nicht gelesen werden: {message}', truncated: 'Der Diff ist groß; nur die ersten 400 KB werden gezeigt',
    }
    const es = {
      label: 'Git diff', hint: 'Cambios sin confirmar de este archivo respecto a HEAD',
      refresh: 'Actualizar', close: 'Cerrar', loading: 'Cargando…',
      clean: 'Este archivo no tiene cambios sin confirmar', noRepo: 'Este archivo no está en un repositorio git',
      noSession: 'La sesión ya no existe', outOfScope: 'Este archivo está fuera del espacio de trabajo de la sesión',
      failed: 'No se pudo leer el diff: {message}', truncated: 'El diff es grande; solo se muestran los primeros 400 KB',
    }
    const fr = {
      label: 'Git diff', hint: 'Modifications non validées de ce fichier par rapport à HEAD',
      refresh: 'Actualiser', close: 'Fermer', loading: 'Chargement…',
      clean: 'Ce fichier n’a pas de modifications non validées', noRepo: 'Ce fichier n’est pas dans un dépôt git',
      noSession: 'La session n’existe plus', outOfScope: 'Ce fichier est hors de l’espace de travail de la session',
      failed: 'Lecture du diff impossible : {message}', truncated: 'Le diff est volumineux ; seuls les 400 premiers Ko sont affichés',
    }
    const pt = {
      label: 'Git diff', hint: 'Alterações não confirmadas deste arquivo em relação ao HEAD',
      refresh: 'Atualizar', close: 'Fechar', loading: 'Carregando…',
      clean: 'Este arquivo não tem alterações não confirmadas', noRepo: 'Este arquivo não está em um repositório git',
      noSession: 'A sessão não existe mais', outOfScope: 'Este arquivo está fora do espaço de trabalho da sessão',
      failed: 'Não foi possível ler o diff: {message}', truncated: 'O diff é grande; apenas os primeiros 400 KB são exibidos',
    }
    const ru = {
      label: 'Git diff', hint: 'Незакоммиченные изменения этого файла относительно HEAD',
      refresh: 'Обновить', close: 'Закрыть', loading: 'Загрузка…',
      clean: 'В этом файле нет незакоммиченных изменений', noRepo: 'Этот файл не входит в git-репозиторий',
      noSession: 'Сессия больше не существует', outOfScope: 'Этот файл вне рабочей области сессии',
      failed: 'Не удалось прочитать diff: {message}', truncated: 'Diff большой; показаны только первые 400 КБ',
    }

    const css = `
.dsh-gd-backdrop { position: fixed; inset: 0; z-index: 60; pointer-events: auto; display: flex; align-items: center; justify-content: center; background: var(--dsw-alias-bg-mask-1); }
.dsh-gd-panel { display: flex; flex-direction: column; box-sizing: border-box; width: min(1100px, 88vw); height: min(84vh, 900px); overflow: hidden; background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); box-shadow: var(--dsw-elevation-panel); font-family: var(--dsw-font-family); color: var(--dsw-alias-label-primary); }
.dsh-gd-head { display: flex; flex: none; align-items: center; gap: 8px; height: 40px; padding: 0 10px 0 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-gd-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.dsh-gd-meta { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.dsh-gd-added { flex: none; color: var(--dsw-alias-label-primary-bluish); font-size: 11px; }
.dsh-gd-spacer { flex: 1; }
.dsh-gd-button { flex: none; height: 24px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-gd-button:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-gd-body { flex: 1; min-height: 0; overflow: auto; }
.dsh-gd-note { display: flex; align-items: center; justify-content: center; height: 100%; padding: 24px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }
.dsh-gd-pre { margin: 0; padding: 12px 14px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; white-space: pre; }
.dsh-gd-diff-button { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: 4px; height: 24px; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-gd-diff-button:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-gd-diff-button:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
`

    /** Open panel target shared by the header action (session scope) and the overlay (root scope). */
    const panel = { target: null, listeners: new Set() }
    function setPanel(target) {
      panel.target = target
      for (const listener of panel.listeners) listener()
    }
    function usePanel() {
      const [, bump] = React.useState(0)
      React.useEffect(() => {
        const listener = () => { bump(value => value + 1) }
        panel.listeners.add(listener)
        return () => { panel.listeners.delete(listener) }
      }, [])
      return panel.target
    }

    /** Last path segment, for the panel title and the viewer's language hint. */
    function fileNameOf(path) {
      const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
      return index < 0 ? path : path.slice(index + 1)
    }

    /** Preview-header action: open the panel for this file. */
    function DiffButton(props) {
      const { absolutePath, sessionId, t } = props
      const translate = typeof t === 'function' ? t : (key) => key
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button',
          className: 'dsh-gd-diff-button',
          title: translate('hint'),
          'aria-label': translate('label'),
          onPointerDown: (event) => { event.preventDefault() },
          onClick: () => { setPanel({ sessionId, path: absolutePath }) },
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

    /** Root overlay: fetch and render the uncommitted diff of the opened file. */
    function DiffOverlay(props) {
      const { t, renderFactorySlot } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const target = usePanel()
      const [revision, setRevision] = React.useState(0)
      const [state, setState] = React.useState({ phase: 'idle' })
      React.useEffect(() => {
        if (target === null) {
          setState({ phase: 'idle' })
          return undefined
        }
        const controller = new AbortController()
        setState({ phase: 'loading' })
        const query = `sessionId=${encodeURIComponent(target.sessionId)}&path=${encodeURIComponent(target.path)}`
        fetch(`${ROUTE}?${query}`, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(response => response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`)))
          .then(data => { if (!controller.signal.aborted) setState({ phase: 'ready', data }) })
          .catch((error) => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setState({ phase: 'failed', message: String(error && error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [target, revision])
      React.useEffect(() => {
        if (target === null) return undefined
        const escape = (event) => { if (event.key === 'Escape') setPanel(null) }
        window.addEventListener('keydown', escape, true)
        return () => { window.removeEventListener('keydown', escape, true) }
      }, [target])
      if (target === null) return null
      const data = state.phase === 'ready' ? state.data : null
      const message = (() => {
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
      const body = () => {
        if (message !== null) return h('div', { className: 'dsh-gd-note' }, message)
        return renderFactorySlot('code.viewer', {
          code: data.diff,
          path: `${fileNameOf(target.path)}.diff`,
          onLoadFailure: () => { setState({ phase: 'failed', message: 'code viewer' }) },
        }, { fallback: h('pre', { className: 'dsh-gd-pre' }, data.diff) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', {
          className: 'dsh-gd-backdrop',
          onPointerDown: (event) => { if (event.target === event.currentTarget) setPanel(null) },
        },
        h('div', { className: 'dsh-gd-panel', role: 'dialog', 'aria-label': translate('label') },
          h('div', { className: 'dsh-gd-head' },
            h('span', { className: 'dsh-gd-title' }, fileNameOf(target.path)),
            data !== null && data.repoRoot !== undefined ? h('span', { className: 'dsh-gd-meta' }, data.repoRoot) : null,
            data !== null && data.kind === 'modified' ? h('span', { className: 'dsh-gd-added' }, `+${data.added} −${data.deleted}`) : null,
            data !== null && data.truncated === true ? h('span', { className: 'dsh-gd-meta' }, translate('truncated')) : null,
            h('span', { className: 'dsh-gd-spacer' }),
            h('button', { type: 'button', className: 'dsh-gd-button', onClick: () => { setRevision(value => value + 1) } }, translate('refresh')),
            h('button', { type: 'button', className: 'dsh-gd-button', onClick: () => { setPanel(null) } }, translate('close')),
          ),
          h('div', { className: 'dsh-gd-body' }, body()),
        ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }), 'git-diff: dictionaries')
        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'git-diff',
          order: 80,
          locale: NS,
        }, DiffButton))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'git-diff',
          locale: NS,
        }, DiffOverlay))
      },
    }
  },
})
