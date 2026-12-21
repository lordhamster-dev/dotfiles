# Herdr

从仓库根目录运行 `./install.sh`，将模块和 Main Glass 布局链接到 `~/.config/herdr-app/`。可用 `HERDR_APP_HOME` 指定其他位置。首次安装会复制键位配置并在没有 `shared.json` 时默认启用 Main Glass。已有配置保留布局选择，使用 `jq` 合并全局 `Ctrl+S` 绑定。

`Ctrl+S Space` 在最近访问的两个标签页之间切换，允许跨空间。Main Glass 在底部留白中加载 `tab-history`，记录最近 32 个标签页。已关闭或收起的标签页会跳过，没有可返回的标签页时保持原位。其他布局要使用此功能，也需要挂载 `tab-history`。

已有安装可用以下命令切换布局。

```sh
herdr-app do layout.switch --name main-glass
```
