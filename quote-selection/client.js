/**
 * Client half of the quote-selection bundle: quotes the text selected in the file
 * preview into the composer, from the document toolbar and from the context menu.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-quote-selection',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'quoteSelection'
    /** Context-menu target family contributed by this bundle. */
    const KIND = 'fileSelection'
    /** Preview content area shared by every text renderer (code viewer, plain text, Markdown). */
    const PREVIEW = '[data-textpreview-content]'
    const zh = {
      insert: '引用选中文字',
      label: '引用',
      hint: '把预览中选中的文字作为引用插入对话框',
      empty: '先在预览中选中文字，或右击某一行',
      menu: '引用到对话',
      failed: '对话框暂时无法插入引用',
      lines: '{count} 行',
      line: '第 {number} 行',
    }
    const en = {
      insert: 'Quote selection',
      label: 'Quote',
      hint: 'Insert the selected preview text into the composer as a quote',
      empty: 'Select text in the preview first, or right-click a line',
      menu: 'Quote in chat',
      failed: 'The composer cannot take a quote right now',
      lines: '{count} lines',
      line: 'line {number}',
    }
    const ja = {
      insert: '選択範囲を引用',
      label: '引用',
      hint: 'プレビューで選択したテキストを引用として入力欄に挿入します',
      empty: '先にプレビューでテキストを選択するか、行を右クリックしてください',
      menu: 'チャットで引用',
      failed: '入力欄は現在引用を受け付けられません',
      lines: '{count} 行',
      line: '{number} 行目',
    }
    const de = {
      insert: 'Auswahl zitieren',
      label: 'Zitat',
      hint: 'Den markierten Text der Vorschau als Zitat in das Eingabefeld einfügen',
      empty: 'Zuerst Text in der Vorschau markieren oder eine Zeile rechtsklicken',
      menu: 'Im Chat zitieren',
      failed: 'Das Eingabefeld kann gerade kein Zitat aufnehmen',
      lines: '{count} Zeilen',
      line: 'Zeile {number}',
    }
    const es = {
      insert: 'Citar la selección',
      label: 'Citar',
      hint: 'Insertar el texto seleccionado de la vista previa como cita en el cuadro de entrada',
      empty: 'Primero selecciona texto en la vista previa o haz clic derecho en una línea',
      menu: 'Citar en el chat',
      failed: 'El cuadro de entrada no admite una cita ahora',
      lines: '{count} líneas',
      line: 'línea {number}',
    }
    const fr = {
      insert: 'Citer la sélection',
      label: 'Citer',
      hint: 'Insérer le texte sélectionné de l’aperçu comme citation dans la zone de saisie',
      empty: 'Sélectionnez d’abord du texte dans l’aperçu ou faites un clic droit sur une ligne',
      menu: 'Citer dans le chat',
      failed: 'La zone de saisie ne peut pas recevoir de citation pour le moment',
      lines: '{count} lignes',
      line: 'ligne {number}',
    }
    const pt = {
      insert: 'Citar seleção',
      label: 'Citar',
      hint: 'Inserir o texto selecionado da pré-visualização como citação na caixa de entrada',
      empty: 'Primeiro selecione texto na pré-visualização ou clique com o botão direito em uma linha',
      menu: 'Citar no chat',
      failed: 'A caixa de entrada não aceita uma citação agora',
      lines: '{count} linhas',
      line: 'linha {number}',
    }
    const ru = {
      insert: 'Цитировать выделенное',
      label: 'Цитата',
      hint: 'Вставить выделенный текст из предпросмотра в поле ввода как цитату',
      empty: 'Сначала выделите текст в предпросмотре или щёлкните строку правой кнопкой',
      menu: 'Процитировать в чате',
      failed: 'Поле ввода сейчас не принимает цитату',
      lines: 'строк: {count}',
      line: 'строка {number}',
    }

    const css = `
.dsh-quote-selection { display: inline-flex; flex: none; align-items: center; justify-content: center; box-sizing: border-box; gap: 4px; min-width: 24px; height: 24px; padding: 0; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-quote-selection[data-ready='true'] { padding: 0 7px; border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-interactive-bg-hover); }
.dsh-quote-selection:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
@media (hover: hover) { .dsh-quote-selection:hover { background: var(--dsw-alias-interactive-bg-hover); } }
`

    /** Text the reader selected inside the preview, or null. Indentation is kept. */
    function selectedPreviewText() {
      const selection = window.getSelection()
      if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return null
      const anchor = selection.anchorNode
      if (anchor === null) return null
      const element = anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement
      if (element === null || element.closest(PREVIEW) === null) return null
      const text = selection.toString().replace(/\s+$/u, '')
      return text.trim() === '' ? null : text
    }

    /** Preview line under a pointer target, with its 1-based number when the renderer publishes one. */
    function lineAt(target) {
      if (target === null || target === undefined || target.closest === undefined) return null
      const row = target.closest('[data-textpreview-line]')
      const line = row !== null ? row : target.closest('.cm-line')
      if (line === null) return null
      const text = (line.textContent === null ? '' : line.textContent).replace(/\s+$/u, '')
      if (text.trim() === '') return null
      const number = row === null ? null : Number(row.getAttribute('data-textpreview-line'))
      return { text, line: Number.isFinite(number) ? number : null }
    }

    /** Nearest ancestor that also holds the preview content, or null before it mounts. */
    function containerOf(node) {
      let ancestor = node === null ? null : node.parentElement
      while (ancestor !== null) {
        if (ancestor.querySelector(PREVIEW) !== null) return ancestor
        ancestor = ancestor.parentElement
      }
      return null
    }

    /** File name shown on the quote chip. */
    function fileNameOf(path) {
      const index = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
      return index < 0 ? path : path.slice(index + 1)
    }

    /** One-line excerpt shown inline on the quote chip. */
    function excerptOf(text) {
      const first = text.split('\n')[0].trim()
      return first.length > 80 ? first.slice(0, 80) + '…' : first
    }

    /** Document-header action and right-click entry for quoting a preview selection. */
    function QuoteSelection(props) {
      const { absolutePath, sessionId, t, notify, openMenu, quoteInto } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const root = React.useRef(null)
      const [selection, setSelection] = React.useState(null)
      React.useEffect(() => {
        const sync = () => { setSelection(selectedPreviewText()) }
        document.addEventListener('selectionchange', sync)
        return () => { document.removeEventListener('selectionchange', sync) }
      }, [])
      React.useEffect(() => { setSelection(null) }, [absolutePath])
      React.useEffect(() => {
        const handle = (event) => {
          if (event.defaultPrevented) return
          if (!(event.target instanceof Element)) return
          const mine = containerOf(root.current)
          if (mine !== null && !mine.contains(event.target)) return
          if (event.target.closest(PREVIEW) === null) return
          const selected = selectedPreviewText()
          const row = selected === null ? lineAt(event.target) : null
          const text = selected !== null ? selected : (row === null ? null : row.text)
          if (text === null) return
          event.preventDefault()
          openMenu(sessionId, absolutePath, {
            text,
            line: row === null ? null : row.line,
            count: selected === null ? 1 : selected.split('\n').length,
          }, { x: event.clientX, y: event.clientY })
        }
        document.addEventListener('contextmenu', handle)
        return () => { document.removeEventListener('contextmenu', handle) }
      }, [absolutePath, openMenu, sessionId])
      const ready = selection !== null
      const insert = () => {
        const selected = selectedPreviewText()
        const text = selected !== null ? selected : selection
        if (text === null) { notify(translate('empty')); return }
        const detail = translate('lines', { count: text.split('\n').length })
        if (quoteInto(sessionId, absolutePath, text, detail)) setSelection(null)
        else notify(translate('failed'))
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          ref: root,
          type: 'button',
          className: 'dsh-quote-selection',
          'data-ready': ready ? 'true' : 'false',
          'aria-disabled': ready ? 'false' : 'true',
          title: ready ? translate('hint') : translate('empty'),
          'aria-label': translate('insert'),
          onPointerDown: (event) => { event.preventDefault() },
          onClick: insert,
        },
        h('svg', {
          width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M6.4 5.2H4.2v3h2.1c.1 1-.4 1.8-1.4 2.5' }),
        h('path', { d: 'M11.6 5.2H9.4v3h2.1c.1 1-.4 1.8-1.4 2.5' }),
        ),
        ready ? h('span', null, translate('label')) : null),
      )
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'conversation', 'contextMenus'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }), 'quote-selection: dictionaries')
        /** Insert one quote into the Session that owns the previewed file. */
        const quoteInto = (sessionId, path, text, detail) => {
          const actx = ctx.sessions.scope(sessionId)
          if (actx === undefined) return false
          const conversation = actx.get('conversation')
          if (conversation === undefined) return false
          try {
            return conversation.input.for(actx).insertQuote('File: ' + path + '\n\n' + text, {
              label: fileNameOf(path),
              title: path,
              detail,
              body: excerptOf(text),
            })
          } catch (error) {
            console.warn('quote-selection: could not insert the quote:', error)
            return false
          }
        }
        const openMenu = (sessionId, path, info, point) => {
          ctx.contextMenus.open({
            kind: KIND,
            value: { sessionId, path, text: info.text, line: info.line, count: info.count },
          }, point)
        }
        ctx.effect(() => ctx.contextMenus.register({
          id: 'quote-selection',
          target: KIND,
          order: 0,
          resolve: (value) => [{ id: 'quote', label: t('menu'), run: () => {
            const detail = value.line === null
              ? t('lines', { count: value.count })
              : t('line', { number: value.line })
            if (!quoteInto(value.sessionId, value.path, value.text, detail)) ctx.contextMenus.notify(t('failed'))
          } }],
        }), 'quote-selection: context menu')
        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'quote-selection',
          order: 100,
          locale: NS,
          inject: () => ({ notify: (text) => { ctx.contextMenus.notify(text) }, openMenu, quoteInto }),
        }, QuoteSelection))
      },
    }
  },
})
