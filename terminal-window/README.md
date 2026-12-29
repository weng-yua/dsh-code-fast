# Terminal window

Pops up a floating terminal window from the right Sidebar, instead of docking a terminal tab
beside the file you are reading.

## Use

1. Expand the right Sidebar and open the files page or any file preview.
2. Press **终端 / Terminal** in that header.
3. A floating terminal panel appears near the bottom of the window, already running the shell you
   used last (the one the terminal guide remembers). Drag its title bar to move it, drag its corner
   to resize it, and close the panel to end that shell.

Every press opens one more terminal; the plugin never reuses or repositions a panel you moved.

## Notes

- It uses the Sidebar's own floating-panel layer, so the window stays inside the app window and can
  be dragged or resized like any other floating panel.
- When no shell has been chosen yet, or shell discovery fails, the panel opens on the terminal start
  page, where **新建终端 / New terminal** retries and offers the shell list.
- The plugin adds no tools, requests, or stored data. Disable it in **Plugins** to remove both
  buttons; terminals opened this way are ordinary Sidebar tabs and remain closable as usual.
