# 代码面板（code-panel）

一个文件一个标签页：**编辑**（带行号与高亮的就地编辑）、**变更**（未提交 diff）、**记录**（提交历史与单次提交 diff）；标题栏还有 **终端**、**加入对话**、**保存**、**刷新**。

## 编辑

- 直接改，Ctrl+S 或「保存」写回；保留原文件的 CRLF/LF 与 BOM，写入前核对磁盘修改时间，被外部改过就拒绝覆盖。
- 超过 200 KB 或 3000 行的文件自动退回纯文本编辑（不画行号、不做高亮），避免卡顿。
- 右键：引用选中内容到对话、复制路径、复制相对路径。

## 变更 / 记录

- 变更：该文件相对 HEAD 的未提交 diff（未跟踪文件按纯新增显示）。
- 记录：该文件最近 50 条提交，点一条看那次提交对这个文件的 diff。

## 终端

标题栏点「**终端**」，文件下方出现一个真正的 PowerShell 会话（xterm.js 渲染）：

- Host 用 DSH 运行环境自带的 `node-pty` 起 PTY，所以提示符、颜色、`cd` 持久、历史、Ctrl+C、`vim`/`top` 等全屏程序都能用。
- 工作目录默认是当前文件所在目录；可拖动分隔条改高度，标题栏可重启或关闭。
- 终端是插件自己的 Host 路由 `/api/plugin-code-panel/pty`，不修改 DSH 本体；xterm.js 5.5.0 与 addon-fit 0.10.0 以 MIT 许可打包在 `vendor/` 下。

## 文件树与搜索

- 「工作区文件」页由本插件接管：顶部是搜索框（文件名 / 内容切换），下面是懒加载文件树。
- 搜索走 DSH 自带的 ripgrep（找不到时退回 JS 扫描），递归子目录、默认排除 `node_modules`、`.git`、`vendor`、`dist` 等。
- 右键文件/文件夹：加入对话、复制路径、复制相对路径、在资源管理器中打开、重命名、删除；空白处右键：新建文件、新建文件夹、刷新。

## 权限与安全

- 所有路由（文件、git、搜索、列举、文件操作、终端）都先经 `workspaceFiles.scopeOf()` 核对路径在该会话的工作区根内，越界返回 `out-of-scope`。
- 写入拒绝 `.git` 目录；`git show` 只接受十六进制 commit id；新建/重命名拒绝路径分隔符与 `..`。
- 只处理 UTF-8 文本；二进制、超过 2 MB 的文件拒绝编辑。

## 已知限制

- 编辑器是自研轻量高亮（关键字/字符串/注释/数字），没有折叠、跳转、多光标、括号配对。
- 保存后「变更」「记录」需要点一次刷新才更新。
- 目前只有中英文界面文案。

## 结构

```
code-panel/
  package.json        # dsh.bundle.patch + dsh.client.inject + engines.dsh
  cordis.patch.yml
  index.js            # Host：/api/plugin-code-panel/{file,git,search,list,fs,pty,vendor}
  client.js           # 浏览器端：文件面板、代码标签页、搜索标签页
  vendor/             # xterm.js / xterm.css / addon-fit.js（MIT）
  locale/*.json       # 插件页标题/描述
  icon.svg
```
