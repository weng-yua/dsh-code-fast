# Git diff

Shows the **uncommitted changes of the file you are previewing** in the right Sidebar, as a
unified `+`/`-` diff (vertically arranged, not side by side).

## Use

1. Open a file in the right Sidebar preview.
2. Press **Git diff** in the preview header.
3. A panel shows that file's diff against `HEAD`: the repository root, the file name, `+added −deleted`, and the unified diff with the code viewer's syntax coloring (`.diff` grammar).

**Refresh** re-reads the file; **Close** or **Esc** dismisses the panel.

## How it works

- **Host half** (`index.js`): one route, `GET /api/plugin-git-diff?sessionId=&path=`, registered
  through `ctx.connection.fetch.register` so it lives inside the app's authentication fence. It
  walks up from the file to the nearest `.git`, checks the path is inside the Session's authorized
  workspace roots, then runs read-only git commands (`rev-parse`, `ls-files`, `diff`, `diff --numstat`).
- **Client half** (`client.js`): a header action that opens the panel, and a `shell.overlay` entry
  that fetches the route and renders the diff with the built-in `code.viewer` factory.

## Limits

- Read-only: it never stages, commits, or touches the index; git runs with `core.hooksPath=` and
  `GIT_OPTIONAL_LOCKS=0`.
- One file per panel; the diff is capped at 400 KB and each git command at 8 s.
- An untracked file is shown with `git diff --no-index /dev/null <file>` so it reads as a pure addition.
- Files outside the Session's workspace, or not inside any git repository, are reported in the panel
  instead of being diffed.
- Requires `git` on the Host `PATH` (the app's own environment).
