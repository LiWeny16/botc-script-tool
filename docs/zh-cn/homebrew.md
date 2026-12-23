# 自制角色怎么换图标、写相克和调首夜顺序？

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/homebrew/)

用聪花血染剧本工具上传角色图标、编写相克、调整首夜顺序，全程无需手写 JSON。下面用自创角色「档案员」和一条测试规则练习。

## 新建档案员

用 [Ravenswood](https://botc.letshare.fun/examples/zh-cn/) 的副本练习。在[角色库](https://botc.letshare.fun/docs/zh-cn/characters/)新建一名镇民，取名「档案员」，ID 填 my_archivist。能力写成「你会在首个夜晚得知场上有多少名镇民」。可上传一张不超过 2 MB 的自制图标。

## 用自己的图标替换占位图

也可以直接[下载英文练习文件](https://botc.letshare.fun/examples/archivist.json)，在编辑器里上传并生成。找到 Archivist，双击卡片，拖入自己的 PNG。示例借用图书管理员图标占位。若无法编辑，先关闭 **只以官方ID解析**。这份文件只用于练习排版和相克。

[在线预览档案员与厨师的相克](https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Farchivist.json)

## 让档案员与厨师产生相克

从空白角色开始时，点 **添加特殊规则 → 添加自定义相克关系**，选档案员与厨师，写入「如果两个角色都在场，档案员改为得知场上的外来者数量」。练习文件已包含这条相克，直接在角色编辑窗口修改英文说明即可。[检查相克](https://botc.letshare.fun/docs/zh-cn/custom-jinx/)，看看两张卡片上是否重复显示说明。

## 核对首夜提醒

给档案员的首夜顺序填一个正数，其他夜晚填 0。首夜提醒写「先确认厨师是否在场，再展示数字」。打开[说书人表](https://botc.letshare.fun/docs/zh-cn/night-order/)，档案员应该只出现在首夜一栏。

## 档案员首夜该看到几？

假设练习文件里的八个角色都在场，档案员清醒健康。厨师在场，按这条自制相克，档案员得知外来者数量。只有管家一个外来者，所以展示 **1**。第二轮把厨师换成士兵，五个镇民都在场，档案员按原能力得知 **5**。编辑器负责打印提醒，数字由说书人根据实际在场角色判断。

[导出原始 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)，重新打开副本，核对自制 ID 和相克说明。先试印一份玩家页，确认长句没有被裁掉，再印全桌的份数。
