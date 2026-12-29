# Git diff

Opens a **Sidebar tab** with the uncommitted changes of the file you are previewing, as a
unified `+`/`-` diff (vertically arranged, not side by side).

## Use

1. Open a file in the right Sidebar preview.
2. Press **Git diff** in the preview header.
3. A new Sidebar tab shows that file's diff against `HEAD`: repository path, `+added −deleted`, and the unified diff with the code viewer's `.diff` coloring. Pressing Git diff again on the same file reveals the same tab instead of opening a second one.

**Refresh** re-reads the file. The tab lives in the pane like any other tab, so it splits, floats
and closes with the rest of the Sidebar.

## How it works

- **Host half** (`index.js`): one route, `GET /api/plugin-git-diff?sessionId=&path=`, registered
  through `ctx.connection.fetch.register` so it lives inside the app's authentication fence. It
  walks up from the file to the nearest `.git`, checks the path is inside the Session's authorized
  workspace roots, then runs read-only git commands (`rev-parse`, `ls-files`, `diff`, `diff --numstat`).
- **Client half** (`client.js`): a preview-header action that opens a tab of the registered kind
  `git-diff`, and the tab body that fetches the route and renders the diff with the built-in
  `code.viewer` factory.

## Limits

- **Read-only.** The preview stays read-only: this plugin only shows changes, it cannot edit the
  file (the viewer has no editing surface).
- One file per tab; the diff is capped at 400 KB and each git command at 8 s.
- An untracked file is shown with `git diff --no-index /dev/null <file>`, so it reads as a pure addition.
- Files outside the Session's workspace, or not inside any git repository, say so inside the tab.
- Requires `git` on the Host `PATH` (the app's own environment).
