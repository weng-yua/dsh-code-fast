/**
 * Client half of the terminal-window bundle: a Sidebar header action that opens a real
 * floating terminal window (the kit's own float layer, draggable and resizable).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-terminal-window',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'terminalWindow'
    const zh = {
      label: '终端',
      hint: '弹出一个终端窗口（可以拖动和调整大小）',
      failed: '终端没有打开（{message}）',
      unavailable: '当前没有打开的会话',
    }
    const en = {
      label: 'Terminal',
      hint: 'Pop up a terminal window you can drag and resize',
      failed: 'The terminal did not open ({message})',
      unavailable: 'No Session is open',
    }
    const ja = {
      label: 'ターミナル',
      hint: 'ドラッグとサイズ変更ができるターミナルウィンドウを開きます',
      failed: 'ターミナルを開けませんでした（{message}）',
      unavailable: '開いているセッションがありません',
    }
    const de = {
      label: 'Terminal',
      hint: 'Ein Terminalfenster zum Verschieben und Vergrößern öffnen',
      failed: 'Das Terminal wurde nicht geöffnet ({message})',
      unavailable: 'Keine Sitzung geöffnet',
    }
    const es = {
      label: 'Terminal',
      hint: 'Abrir una ventana de terminal que se puede mover y redimensionar',
      failed: 'El terminal no se abrió ({message})',
      unavailable: 'No hay ninguna sesión abierta',
    }
    const fr = {
      label: 'Terminal',
      hint: 'Ouvrir une fenêtre de terminal déplaçable et redimensionnable',
      failed: 'Le terminal ne s’est pas ouvert ({message})',
      unavailable: 'Aucune session n’est ouverte',
    }
    const pt = {
      label: 'Terminal',
      hint: 'Abrir uma janela de terminal que pode ser movida e redimensionada',
      failed: 'O terminal não abriu ({message})',
      unavailable: 'Nenhuma sessão aberta',
    }
    const ru = {
      label: 'Терминал',
      hint: 'Открыть окно терминала, которое можно перемещать и изменять в размере',
      failed: 'Терминал не открылся ({message})',
      unavailable: 'Нет открытой сессии',
    }

    const css = `
.dsh-terminal-window { display: inline-flex; flex: none; align-items: center; justify-content: center; box-sizing: border-box; gap: 4px; height: 24px; padding: 0 6px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 11px; line-height: 16px; white-space: nowrap; cursor: pointer; }
.dsh-terminal-window:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.dsh-terminal-window[data-busy='true'] { opacity: 0.6; cursor: progress; }
@media (hover: hover) { .dsh-terminal-window:hover:not([data-busy='true']) { background: var(--dsw-alias-interactive-bg-hover); } }
`

    /** Bottom-anchored default rectangle for the popped-up window, in viewport pixels. */
    function floatRect() {
      const width = Math.min(760, Math.max(360, Math.round(window.innerWidth * 0.6)))
      const height = Math.min(420, Math.max(240, Math.round(window.innerHeight * 0.45)))
      const x = Math.max(16, Math.round((window.innerWidth - width) / 2))
      const y = Math.max(16, window.innerHeight - height - 96)
      return { x, y, width, height }
    }

    function messageOf(error) {
      return error instanceof Error ? error.message : String(error)
    }

    /** Sidebar header action: open a terminal in a floating window. */
    function TerminalWindowButton(props) {
      const { t, open } = props
      const translate = typeof t === 'function' ? t : (key) => key
      const [busy, setBusy] = React.useState(false)
      const click = () => {
        if (busy) return
        setBusy(true)
        Promise.resolve(open()).catch((error) => { console.warn('terminal-window: open failed:', error) })
          .then(() => { setBusy(false) })
      }
      return h(React.Fragment, null,
        h('style', null, css),
        h('button', {
          type: 'button',
          className: 'dsh-terminal-window',
          'data-busy': busy ? 'true' : 'false',
          title: translate('hint'),
          'aria-label': translate('label'),
          onPointerDown: (event) => { event.preventDefault() },
          onClick: click,
        },
        h('svg', {
          width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 1.8, y: 2.8, width: 12.4, height: 10.4, rx: 2 }),
        h('path', { d: 'M4.6 6.4 6.6 8.2l-2 1.8' }),
        h('path', { d: 'M8.6 10.4h2.9' }),
        ),
        h('span', null, translate('label'))),
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'webTerminals', 'contextMenus'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }), 'terminal-window: dictionaries')
        /** Open one terminal in a floating panel of this Session, remembering the last shell. */
        const openTerminal = async (sessionId) => {
          if (sessionId === undefined) { ctx.contextMenus.notify(t('unavailable')); return }
          let shellPath
          try {
            const choices = await ctx.webTerminals.launchShells(sessionId, new AbortController().signal)
            shellPath = choices.selectedShell
          } catch (error) {
            // Discovery failing still opens the terminal guide, where the reader can retry.
            console.warn('terminal-window: shell discovery failed:', error)
          }
          const tabId = ctx.sidebarRight.openTabIn(sessionId, 'terminal',
            shellPath === undefined ? {} : { params: { shellPath } })
          if (tabId === undefined) { ctx.contextMenus.notify(t('failed', { message: t('unavailable') })); return }
          if (ctx.sidebarRight.mounted.getSnapshot() !== sessionId) return
          const rect = floatRect()
          ctx.sidebarRight.float(tabId, rect)
          // The store may publish the new tab after this task; a second call is a no-op once floating.
          setTimeout(() => { ctx.sidebarRight.float(tabId, rect) }, 0)
        }
        const inject = (sessionId) => ({ open: () => openTerminal(sessionId) })
        for (const name of ['sidebar.right.tab.document.actions', 'sidebar.right.tab.files.actions']) {
          ctx.slots.inject(name, () => ctx.slots.register({
            name,
            id: 'terminal-window',
            order: 90,
            locale: NS,
            inject,
          }, TerminalWindowButton))
        }
      },
    }
  },
})
