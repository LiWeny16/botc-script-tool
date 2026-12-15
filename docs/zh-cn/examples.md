# 从剧本 JSON 到 A4 彩色打印稿

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/examples/zh-cn/)

用七个角色的 Ravenswood 练习剧本，对照原始 JSON、玩家剧本和说书人夜序表。样张由 BOTC Script Tool 英文版导出，适合练习排版。

## 下载示例文件

想直接打印中文板子？[看中文成品和三语 PDF 对照](https://botc.letshare.fun/docs/zh-cn/translate-script/)。

[剧本 JSON](https://botc.letshare.fun/examples/ravenswood.json) · [玩家版 PNG，6.3 MB](https://botc.letshare.fun/examples/ravenswood.png) · [两页 PDF，11.2 MB](https://botc.letshare.fun/examples/ravenswood.pdf)

[![左边的 Ravenswood 玩家页有四名镇民、一名外来者、一名爪牙和一名恶魔，右边是说书人夜序表](https://botc.letshare.fun/manual/ravenswood.png)](https://botc.letshare.fun/manual/ravenswood.png)

玩家版 PNG 为 2480 × 3508 像素。PDF 第一页发给玩家，第二页留给说书人。观察第二页的两栏，洗衣妇只出现在首夜，僧侣只出现在其他夜晚。

## 怎么得到同样的两页？

1. [在线预览中文版](https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Fravenswood.json)，或把[示例 JSON](https://botc.letshare.fun/docs/zh-cn/quick-start/) 粘贴到编辑器。要复现英文样张，选择 English，保留默认主题，检查七个角色是否齐全。
2. 关闭双页模式，开启[说书人夜序表](https://botc.letshare.fun/docs/zh-cn/night-order/)。这份短剧本的 **A4 导出缩放** 用 75%，浏览器的打印比例保持 100%。
3. 点[导出 PDF](https://botc.letshare.fun/docs/zh-cn/print-pdf/)，核对两页内容。印给玩家时只选第 1 页。添加角色后若末行被裁掉，调低编辑器里的缩放。

## 修改 JSON 后会发生什么？

改一下元数据中的剧本名，再生成一次，查看页眉的变化。像「chef」这样的官方 ID 会按编辑器语言显示为对应角色名。要保留字体和插画效果，可以把定稿 PDF 或 PNG 和 JSON 一起发给朋友。
