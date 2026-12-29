/**
 * Client half of the file-edit bundle: a preview-header action that opens a Sidebar tab holding
 * an editable copy of that file, written back through the Host route.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-file-edit',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'fileEdit'
    /** Tab kind opened by the header action; the implementation id keys its body seat. */
    const KIND = 'file-edit'
    const ID = '@local/dsh-file-edit'
    const ROUTE = '/api/plugin-file-edit'
    const zh = {
      label: '编辑', hint: '在侧栏打开这个文件的可编辑副本', title: '编辑',
      save: '保存', saving: '保存中…', saved: '已保存', reload: '重新加载', loading: '读取中…',
      dirty: '有未保存的修改', failed: '操作失败：{message}', stale: '文件在磁盘上已被改动，重新加载后再改',
      binary: '这个文件不是 UTF-8 文本，不能编辑', tooLarge: '文件超过 2 MB，暂不支持编辑',
      notFile: '这个路径不是普通文件', forbidden: '不能编辑 .git 目录里的文件',
      noSession: '找不到对应的会话', outOfScope: '这个文件不在会话的工作区里', missing: '这个标签没有记住文件路径',
    }
    const en = {
      label: 'Edit', hint: 'Open an editable copy of this file in the Sidebar', title: 'Edit',
      save: 'Save', saving: 'Saving…', saved: 'Saved', reload: 'Reload', loading: 'Loading…',
      dirty: 'Unsaved changes', failed: 'Action failed: {message}', stale: 'The file changed on disk; reload before editing',
      binary: 'This file is not UTF-8 text and cannot be edited', tooLarge: 'This file is over 2 MB; editing is not supported',
      notFile: 'This path is not a regular file', forbidden: 'Files inside .git cannot be edited',
      noSession: 'The Session no longer exists', outOfScope: 'This file is outside the Session workspace', missing: 'This tab lost track of its file path',
    }
    const ja = {
      label: '編集', hint: 'このファイルの編集可能なコピーをサイドバーで開きます', title: '編集',
      save: '保存', saving: '保存中…', saved: '保存しました', reload: '再読み込み', loading: '読み込み中…',
      dirty: '保存されていない変更があります', failed: '操作に失敗しました：{message}', stale: 'ファイルがディスク上で変更されました。再読み込みしてから編集してください',
      binary: 'このファイルは UTF-8 テキストではないため編集できません', tooLarge: 'ファイルが 2 MB を超えるため編集できません',
      notFile: 'このパスは通常のファイルではありません', forbidden: '.git ディレクトリ内のファイルは編集できません',
      noSession: 'セッションが見つかりません', outOfScope: 'このファイルはセッションのワークスペース外です', missing: 'このタブはファイルパスを失いました',
    }
    const de = {
      label: 'Bearbeiten', hint: 'Eine bearbeitbare Kopie dieser Datei in der Seitenleiste öffnen', title: 'Bearbeiten',
      save: 'Speichern', saving: 'Wird gespeichert…', saved: 'Gespeichert', reload: 'Neu laden', loading: 'Wird geladen…',
      dirty: 'Nicht gespeicherte Änderungen', failed: 'Aktion fehlgeschlagen: {message}', stale: 'Die Datei wurde auf der Platte geändert; vor dem Bearbeiten neu laden',
      binary: 'Diese Datei ist kein UTF-8-Text und kann nicht bearbeitet werden', tooLarge: 'Diese Datei ist über 2 MB groß; Bearbeiten wird nicht unterstützt',
      notFile: 'Dieser Pfad ist keine reguläre Datei', forbidden: 'Dateien in .git können nicht bearbeitet werden',
      noSession: 'Die Sitzung existiert nicht mehr', outOfScope: 'Diese Datei liegt außerhalb des Sitzungsarbeitsbereichs', missing: 'Dieser Tab kennt seinen Dateipfad nicht mehr',
    }
    const es = {
      label: 'Editar', hint: 'Abrir en la barra lateral una copia editable de este archivo', title: 'Editar',
      save: 'Guardar', saving: 'Guardando…', saved: 'Guardado', reload: 'Recargar', loading: 'Cargando…',
      dirty: 'Cambios sin guardar', failed: 'La acción falló: {message}', stale: 'El archivo cambió en el disco; recarga antes de editarlo',
      binary: 'Este archivo no es texto UTF-8 y no se puede editar', tooLarge: 'Este archivo supera los 2 MB; no se admite editarlo',
      notFile: 'Esta ruta no es un archivo normal', forbidden: 'No se pueden editar archivos dentro de .git',
      noSession: 'La sesión ya no existe', outOfScope: 'Este archivo está fuera del espacio de trabajo de la sesión', missing: 'Esta pestaña perdió la ruta del archivo',
    }
    const fr = {
      label: 'Modifier', hint: 'Ouvrir dans la barre latérale une copie modifiable de ce fichier', title: 'Modifier',
      save: 'Enregistrer', saving: 'Enregistrement…', saved: 'Enregistré', reload: 'Recharger', loading: 'Chargement…',
      dirty: 'Modifications non enregistrées', failed: 'Action impossible : {message}', stale: 'Le fichier a changé sur le disque ; rechargez avant de le modifier',
      binary: "Ce fichier n'est pas du texte UTF-8 et ne peut pas être modifié", tooLarge: 'Ce fichier dépasse 2 Mo ; la modification n’est pas prise en charge',
      notFile: "Ce chemin n'est pas un fichier ordinaire", forbidden: 'Les fichiers dans .git ne peuvent pas être modifiés',
      noSession: 'La session n’existe plus', outOfScope: 'Ce fichier est hors de l’espace de travail de la session', missing: 'Cet onglet a perdu le chemin du fichier',
    }
    const pt = {
      label: 'Editar', hint: 'Abrir na barra lateral uma cópia editável deste arquivo', title: 'Editar',
      save: 'Salvar', saving: 'Salvando…', saved: 'Salvo', reload: 'Recarregar', loading: 'Carregando…',
      dirty: 'Alterações não salvas', failed: 'A ação falhou: {message}', stale: 'O arquivo mudou no disco; recarregue antes de editar',
      binary: 'Este arquivo não é texto UTF-8 e não pode ser editado', tooLarge: 'Este arquivo tem mais de 2 MB; edição não suportada',
      notFile: 'Este caminho não é um arquivo comum', forbidden: 'Arquivos dentro de .git não podem ser editados',
      noSession: 'A sessão não existe mais', outOfScope: 'Este arquivo está fora do espaço de trabalho da sessão', missing: 'Esta aba perdeu o caminho do arquivo',
    }
    const ru = {
      label: 'Изменить', hint: 'Открыть в боковой панели редактируемую копию этого файла', title: 'Изменить',
      save: 'Сохранить', saving: 'Сохранение…', saved: 'Сохранено', reload: 'Перезагрузить', loading: 'Загрузка…',
      dirty: 'Есть несохранённые изменения', failed: 'Не удалось выполнить: {message}', stale: 'Файл изменился на диске; перезагрузите перед правкой',
      binary: 'Этот файл не является текстом UTF-8 и не может быть изменён', tooLarge: 'Файл больше 2 МБ; изменение не поддерживается',
      notFile: 'Этот путь не является обычным файлом', forbidden: 'Файлы внутри .git изменять нельзя',
      noSession: 'Сессия больше не существует', outOfScope: 'Этот файл вне рабочей области сессии', missing: 'Эта вкладка потеряла путь к файлу',
    }

    const css = `
.dsh-fe-action { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: 4px; height: 24px; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-fe-action:hover, .dsh-fe-action:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-fe-body { display: flex; flex-direction: column; box-sizing: border-box; height: 100%; min-height: 0; }
.dsh-fe-head { display: flex; flex: none; align-items: center; gap: 8px; min-height: 34px; padding: 5px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.dsh-fe-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--dsw-font-family); font-size: 12px; color: var(--dsw-alias-label-primary); }
.dsh-fe-note { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-family: var(--dsw-font-family); font-size: 11px; }
.dsh-fe-note[data-tone="warn"] { color: var(--dsw-alias-label-primary-bluish); }
.dsh-fe-spacer { flex: 1; }
.dsh-fe-button { flex: none; height: 24px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; cursor: pointer; }
.dsh-fe-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-fe-button:disabled { opacity: 0.5; cursor: default; }
.dsh-fe-content { display: flex; flex: 1; min-height: 0; }
.dsh-fe-input { flex: 1; box-sizing: border-box; width: 100%; min-height: 0; margin: 0; padding: 12px 14px; border: 0; background: none; color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; tab-size: 4; resize: none; outline: none; }
.dsh-fe-note-page { display: flex; align-items: center; justify-content: center; height: 100%; padding: 24px; color: var(--dsw-alias-label-secondary); font-family: var(--dsw-font-family); font-size: 13px; text-align: center; }
`

    /** Last path segment, for titles. */
    function fileNameOf(path) {
      const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
      return index < 0 ? path : path.slice(index + 1)
    }

    /** Preview-header action: open (or reveal) the edit tab of this file. */
    function EditButton(props) {
      const { absolutePath, t, openEdit } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const [busy, setBusy] = React.useState(false)
      const click = () => {
        if (busy) return
        setBusy(true)
        Promise.resolve(openEdit(absolutePath))
          .catch((error) => { console.warn('file-edit: open failed:', error) })
          .then(() => { setBusy(false) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button',
          className: 'dsh-fe-action',
          'data-busy': busy ? 'true' : 'false',
          title: translate('hint'),
          'aria-label': translate('label'),
          onPointerDown: (event) => { event.preventDefault() },
          onClick: click,
        },
        h('svg', {
          width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M11.2 2.6l2.2 2.2-7.6 7.6-2.9.7.7-2.9z' }),
        ),
        h('span', null, translate('label'))),
      )
    }

    /** Tab body: load the file text, edit it, and write it back through the Host route. */
    function EditBody(props) {
      const { sessionId, t, useTabInfo, pathOf } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const { tab } = useTabInfo()
      const path = pathOf(tab.id)
      const [revision, setRevision] = React.useState(0)
      const [state, setState] = React.useState({ phase: 'loading' })
      const [draft, setDraft] = React.useState('')
      const [base, setBase] = React.useState(null)
      const [status, setStatus] = React.useState({ kind: 'idle' })
      React.useEffect(() => {
        if (path === undefined) return undefined
        const controller = new AbortController()
        setState({ phase: 'loading' })
        setStatus({ kind: 'idle' })
        setBase(null)
        const query = 'sessionId=' + encodeURIComponent(sessionId) + '&path=' + encodeURIComponent(path)
        fetch(ROUTE + '?' + query, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(response => response.json()
            .catch(() => ({ kind: 'error', message: 'HTTP ' + response.status }))
            .then(data => data))
          .then((data) => {
            if (controller.signal.aborted) return
            if (data.kind === 'text') {
              setDraft(data.text)
              setBase({ text: data.text, eol: data.eol, bom: data.bom, mtimeMs: data.mtimeMs })
              setState({ phase: 'ready' })
              return
            }
            setState({ phase: 'problem', data })
          })
          .catch((error) => {
            if (controller.signal.aborted || error.name === 'AbortError') return
            setState({ phase: 'failed', message: String(error && error.message !== undefined ? error.message : error) })
          })
        return () => { controller.abort() }
      }, [path, revision, sessionId])
      const dirty = base !== null && draft !== base.text
      const save = () => {
        if (base === null || !dirty || status.kind === 'saving') return
        setStatus({ kind: 'saving' })
        fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ sessionId, path, text: draft, eol: base.eol, bom: base.bom, mtimeMs: base.mtimeMs }),
        })
          .then(response => response.json().catch(() => ({ kind: 'error', message: 'HTTP ' + response.status })))
          .then((data) => {
            if (data.kind === 'saved') {
              setBase({ ...base, text: draft, mtimeMs: data.mtimeMs })
              setStatus({ kind: 'saved' })
              return
            }
            if (data.kind === 'stale') {
              setStatus({ kind: 'stale' })
              return
            }
            setStatus({ kind: 'failed', data })
          })
          .catch((error) => {
            setStatus({ kind: 'failed', data: { kind: 'error', message: String(error && error.message !== undefined ? error.message : error) } })
          })
      }
      const reasonOf = (data) => {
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
      const note = (() => {
        if (path === undefined) return { text: translate('missing'), tone: 'warn' }
        if (state.phase === 'loading') return { text: translate('loading'), tone: 'quiet' }
        if (state.phase === 'problem') return { text: reasonOf(state.data), tone: 'warn' }
        if (state.phase === 'failed') return { text: translate('failed', { message: state.message }), tone: 'warn' }
        if (status.kind === 'stale') return { text: translate('stale'), tone: 'warn' }
        if (status.kind === 'failed') return { text: reasonOf(status.data), tone: 'warn' }
        if (status.kind === 'saving') return { text: translate('saving'), tone: 'quiet' }
        if (dirty) return { text: translate('dirty'), tone: 'warn' }
        if (status.kind === 'saved') return { text: translate('saved'), tone: 'quiet' }
        return null
      })()
      const content = () => {
        if (path === undefined || state.phase === 'problem' || state.phase === 'failed') {
          return h('div', { className: 'dsh-fe-note-page' }, note === null ? translate('loading') : note.text)
        }
        if (state.phase === 'loading') return h('div', { className: 'dsh-fe-note-page' }, translate('loading'))
        return h('textarea', {
          className: 'dsh-fe-input',
          value: draft,
          spellCheck: false,
          wrap: 'off',
          'aria-label': translate('label'),
          onChange: (event) => { setDraft(event.target.value) },
          onKeyDown: (event) => {
            if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 's') {
              event.preventDefault()
              save()
            }
          },
        })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('div', { className: 'dsh-fe-body' },
          h('div', { className: 'dsh-fe-head' },
            h('span', { className: 'dsh-fe-title' }, path === undefined ? translate('title') : fileNameOf(path)),
            note === null ? null : h('span', { className: 'dsh-fe-note', 'data-tone': note.tone }, note.text),
            h('span', { className: 'dsh-fe-spacer' }),
            h('button', {
              type: 'button',
              className: 'dsh-fe-button',
              disabled: !dirty || status.kind === 'saving',
              onClick: save,
            }, translate('save')),
            h('button', {
              type: 'button',
              className: 'dsh-fe-button',
              disabled: dirty,
              title: dirty ? translate('dirty') : translate('reload'),
              onClick: () => { setRevision(value => value + 1) },
            }, translate('reload')),
          ),
          h('div', { className: 'dsh-fe-content' }, content()),
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }), 'file-edit: dictionaries')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          multiple: true,
          title: (address) => {
            const at = address.lastIndexOf('/')
            try {
              const decoded = decodeURIComponent(at < 0 ? address : address.slice(at + 1))
              return decoded.length < 120 && decoded.includes('.') ? decoded + ' · ' + t('title') : t('title')
            } catch (error) {
              return t('title')
            }
          },
        }), 'file-edit: tab type')
        /** Open the edit tab of one file in the Session that owns the preview. */
        const openEdit = (sessionId, path) => {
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
          id: 'file-edit',
          order: 81,
          locale: NS,
          inject: sessionId => ({ openEdit: path => openEdit(sessionId, path) }),
        }, EditButton))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID,
          locale: NS,
          inject: sessionId => ({ pathOf: tabId => pathOf(sessionId, tabId) }),
        }, EditBody))
      },
    }
  },
})
