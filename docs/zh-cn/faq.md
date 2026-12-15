# 常见问题与恢复

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/faq/)

了解聪花与官方工具的区别，排查角色无法编辑、预览溢出、缺图和文件保存问题。

## 为什么生成后角色不对？

检查是否用了重复 ID，尤其是给官方角色改名后。需要自定义能力时关闭只以官方 ID 解析。重新导入前先[检查格式](https://botc.letshare.fun/docs/zh-cn/import-json/)，切换语言时留意自定义文本不会自动翻译。

## 为什么 PDF 多了一页或缺图？

先看双页和说书人表两个开关。若末行仍溢出，降低 A4 导出缩放。图片链接在别处能打开但导出失败时，改用本地图片上传，按缺图提示替换后重试。[查看打印步骤](https://botc.letshare.fun/docs/zh-cn/print-pdf/)。

## 如何安全地重新开始？

先[导出原始 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)，停止文件同步。清空用于重新开始剧本，重置所有设置还会清除剧本数据与自定义资源。要恢复作品，用备份文件重新导入，并检查字体和背景。

## 聪花血染剧本工具和 BOTC Script Tool 是同一个吗？

是。这里的 BOTC Script Tool 指大聪花（Onion）开发的[社区编辑器](https://botc.letshare.fun/?lang=cn)。它和[官方工具](https://script.bloodontheclocktower.com/)是两个独立项目。可以从官方工具下载 JSON，再到聪花里调整字体、背景、图标和夜序。[对比两种工具](https://botc.letshare.fun/docs/zh-cn/choose-a-tool/)。

## 英文板子切成中文后，为什么还夹着英文？

用[混合练习文件](https://botc.letshare.fun/examples/archivist.json)试一次。导入后切换到简体中文，官方 ID chef 会显示为「厨师」，自制角色 Archivist 仍是英文。双击角色，手动改成「档案员」，再翻译能力、首夜提醒和相克文字。[选择要保存的 JSON 格式](https://botc.letshare.fun/docs/zh-cn/export-json/)。

[对照中英西三种语言的 A4 样张](https://botc.letshare.fun/docs/zh-cn/translate-script/)。

## 如何只给玩家打印角色表？

点 **导出 PDF**，在预览里找出玩家页，再在浏览器打印窗口指定页码。[两页样张](https://botc.letshare.fun/examples/zh-cn/)只需印第 1 页给玩家。长剧本可能占多页，先看清说书人表从哪一页开始。

## 为什么发给朋友的 JSON 和我的版式不同？

字体、背景和本机设置可能不同。想让对方继续编辑，发送 JSON 并附上可分享的原始素材。需要完全相同的打印效果时，另附[定稿 PDF 或 PNG](https://botc.letshare.fun/docs/zh-cn/print-pdf/)。
