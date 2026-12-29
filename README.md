# DSH plugins

五个给 DeepSeek Harness（DSH）桌面版用的小插件，都不需要构建。前两个是纯前端；`git-diff` 和 `file-edit` 各多一条 Host 侧路由（一个读 git，一个读写文件）。

| 目录 | 做什么 |
| --- | --- |
| [`quote-selection/`](quote-selection/README.md) | 在右侧文件预览里选中文字（或右击某一行），一键把这段文字连同文件路径作为**引用**插进对话框，不用复制粘贴。 |
| [`terminal-window/`](terminal-window/README.md) | 在右侧栏的文件页 / 文件预览标题栏点「终端」，弹出一个**浮动的终端窗口**（用上次选过的 shell），可拖动、可改大小，也能停靠回侧栏。 |
| [`code-panel/`](code-panel/README.md) | **一个文件一个标签页**：查看 / 编辑 / 未提交变更 / 提交记录 在同一处切换，可把选中内容或文件路径加入对话；「文件」页标题栏的「搜索」可按文件名或内容检索工作区。取代下面的 `git-diff` 与 `file-edit`。 |
| [`git-diff/`](git-diff/README.md)（已由 code-panel 取代） | 在文件预览标题栏点「Git diff」，弹面板显示**这个文件所在仓库、相对 HEAD 的未提交改动**（上下排列的 +/- 统一 diff）。 |
| [`file-edit/`](file-edit/README.md)（已由 code-panel 取代） | 在文件预览标题栏点「编辑」，同一格里打开**可编辑副本**，点保存或按 Ctrl+S 写回原文件（UTF-8、≤ 2 MB，写入前核对磁盘改动）。 |

要求：DSH `0.4.0-rc.1` 及以上（各包 `engines.dsh` 已声明）。

## 安装

两种方式，任选其一：

1. **插件页添加本地目录**：DSH → 插件 → 添加插件 → 选到 `quote-selection`、`terminal-window`、`git-diff` 或 `file-edit` 目录（每个目录是一个独立 bundle，要分别添加）。
2. **让 Agent 装**：把目录绝对路径给 DSH 的 Agent，让它用 `plugin_manager` 的 `install_bundle` 安装。

安装后无需重启；如果界面没变化，刷新一次 DSH 窗口。卸载在插件页里移除对应 bundle 即可。

## 结构

每个目录都是一个独立的 DSH bundle：

```
<plugin>/
  package.json        # 声明 dsh.bundle.patch、dsh.client.inject、engines.dsh
  cordis.patch.yml    # 把插件插进 profile 的 patch
  index.js            # Host 入口（前两个是空 apply，git-diff 在这里注册 /api/plugin-git-diff 路由）
  client.js           # 浏览器端实现（slot 注册 + UI）
  locale/*.json       # 插件页显示的标题/描述（8 种语言）
  icon.svg
  README.md           # 用法与限制
```

## 说明

- 插件只用 DSH 公开的接口（slot 注册、`ctx.locale`、`ctx.sidebarRight`、`ctx.webTerminals`、`ctx.contextMenus`、`connection.fetch`、`workspaceFiles.scopeOf`），不读别的插件 DOM，不改 profile 文件。
- 不注册任何工具、不发起模型请求、不写会话数据；停用插件即恢复原状。