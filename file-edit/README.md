# 编辑文件（file-edit）

在右侧栏的文件预览里点标题栏的「**编辑**」，同一个格子里会新开一个可编辑标签页：等宽字体、无语法高亮、无行号，直接改，点「保存」或按 **Ctrl+S** 写回原文件。

## 行为

- 读取时记下文件的行尾风格（LF/CRLF）和是否有 BOM，保存时按原样写回，不会把整个文件的换行符换掉。
- 保存前会核对文件的修改时间：打开后被别处改过，就拒绝写入并提示「文件在磁盘上已被改动」，重新加载后再改。
- 只处理 **UTF-8 文本**，超过 **2 MB**、含 NUL 字节或不是合法 UTF-8 的文件会提示不支持，不会强写。
- 路径必须在当前会话的工作区根内；`.git` 目录里的文件禁止写入。
- 「重新加载」在存在未保存修改时是灰的，避免误丢改动。

## 限制

- 没有语法高亮和行号，也不能像编辑器那样折叠、跳转（宿主自带的 `code.viewer` 只读，插件无法复用它做编辑）。
- 没有撤销历史和多标签联动；标签页关掉即丢弃未保存内容。
- 保存后，原文件预览和「Git diff」标签页不会自动刷新，重新打开或刷新一下即可。

## 结构

```
file-edit/
  package.json        # 声明 dsh.bundle.patch、dsh.client.inject、engines.dsh
  cordis.patch.yml    # 把插件插进 profile 的 patch
  index.js            # Host 入口：注册 GET/POST /api/plugin-file-edit
  client.js           # 浏览器端：标题栏按钮 + 编辑标签页
  locale/*.json       # 插件页显示的标题/描述（8 种语言）
  icon.svg
```

Host 侧只用了 `connection.fetch` 与 `workspaceFiles.scopeOf()`：读写都先按会话核对路径是否在工作区内。
