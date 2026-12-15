# 血染钟楼英文板子怎么转成中文并打印？

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/translate-script/)

聪花血染剧本工具按角色 ID 读取中文名称和能力。导入英文剧本 JSON，切换到简体中文，核对自制文字，就可以分别打印玩家页和说书人夜序表。

## 同一份 JSON，三种语言的 A4 成品

[下载 Ravenswood 练习文件](https://botc.letshare.fun/examples/ravenswood.json)，或[直接预览中文版](https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Fravenswood.json)。这七个角色只用来演示排版。三份 PDF 都用同一份源文件生成，每份约 11 MB。

[中文 PDF](https://botc.letshare.fun/examples/ravenswood-zh-cn.pdf) · [英文 PDF](https://botc.letshare.fun/examples/ravenswood.pdf) · [西班牙文 PDF](https://botc.letshare.fun/examples/ravenswood-es.pdf)

[![左侧是中文版玩家剧本，右侧夜序表将首夜与其他夜晚分开](https://botc.letshare.fun/manual/ravenswood-zh-cn.png)](https://botc.letshare.fun/manual/ravenswood-zh-cn.png)

## 导入后先看这两处

1. 先备份正在编辑的剧本。打开[中文编辑器](https://botc.letshare.fun/?lang=cn)，选择 **上传 JSON → 简单上传**，载入练习文件并生成剧本。已有英文剧本时也可以直接切换语言。
2. 在玩家页找 washerwoman。英文是 Washerwoman，中文是洗衣妇，西班牙文是 Lavandera。切换语言后核对能力文字，剧本名 Ravenswood 保持原样。
3. 开启[说书人夜序表](https://botc.letshare.fun/docs/zh-cn/night-order/)，核对洗衣妇只在首夜出现，僧侣只在其他夜晚出现。双页排版是另一个开关，本例保持关闭。

## 为什么有些英文没变？

再导入[档案员练习文件](https://botc.letshare.fun/examples/archivist.json)。chef 会变成厨师，my_archivist 是自制 ID，仍显示 Archivist。双击角色，手动翻译能力、首夜提醒和[与厨师的相克](https://botc.letshare.fun/docs/zh-cn/homebrew/)。自己改过官方角色能力时，先对照原稿再决定是否使用官方资料。

## 给玩家发 PDF，给制板人发 JSON

这份七角色样张的 A4 导出缩放为 **75%**，浏览器打印缩放为 **100%**。在预览里核对最后一行，选择第 1 页印给玩家，第 2 页留给说书人。想让对方继续改中文资料，选[完整 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)。想让对方自己切换官方角色语言，选仅官方 ID。
