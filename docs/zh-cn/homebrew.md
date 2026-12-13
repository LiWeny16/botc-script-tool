# 怎么做一份能测试的自制剧本？

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/homebrew/)

用 BOTC Script Tool 添加自制角色、编写相克，再核对说书人的夜间提醒。这里的「档案员」和相克都是测试用的自创规则。

## 新建档案员

用 [Ravenswood](https://botc.letshare.fun/examples/zh-cn/) 的副本练习。在[角色库](https://botc.letshare.fun/docs/zh-cn/characters/)新建一名镇民，取名「档案员」，ID 填 my_archivist。能力写成「你会在首个夜晚得知场上有多少名镇民」。可上传一张不超过 2 MB 的自制图标。

## 让档案员与厨师产生相克

示例中已经有厨师。点 **添加特殊规则 → 添加自定义相克关系**，选档案员与厨师，写入「如果两个角色都在场，档案员改为得知场上的外来者数量」。注明这是测试规则。[检查相克](https://botc.letshare.fun/docs/zh-cn/custom-jinx/)，看看两张卡片上是否重复显示说明。

## 核对首夜提醒

给档案员的首夜顺序填一个正数，其他夜晚填 0。首夜提醒写「先确认厨师是否在场，再展示数字」。打开[说书人表](https://botc.letshare.fun/docs/zh-cn/night-order/)，档案员应该只出现在首夜一栏。

[导出原始 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)，重新打开副本，核对自制 ID 和相克说明。先试印一份玩家页，确认长句没有被裁掉，再印全桌的份数。
