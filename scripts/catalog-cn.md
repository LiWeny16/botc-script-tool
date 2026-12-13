# 中文剧本外链来源记录

原有 22 个本地剧本的出处也已核对。三个基础剧本使用官方 Wiki，《窃窃私语》和《无上愉悦》的英文名与作者依据[发行方剧本页](https://bloodontheclocktower.com/pages/custom-scripts)。其余 17 个剧本依据[博物馆目录](https://github.com/Roushelfy/botc-script-museum/blob/main/docs/catalog.json)逐个对照标题、角色和 B 站原帖编号，参考页面与署名记录在 `catalog-local-sources.json`。本地版本与参考页可能有差异。尤其是《上帝缺席》《大师之夜》等署名不一致的条目，详情和预览分别保留两处署名。

核查日期：2026-12-13。`catalog-cn-links.json` 只保存标题、作者、链接、角色总数和三个用于检索的官方角色 ID，不保存剧本角色表、规则正文或美术素材。

条目来自用户指定的 [剧本合集](https://antiphoton.github.io/botc/zh-cn/collection#book=%2Fscripts-of-botc%2Fbook.capnp&book=%2Fscripts-of-botc%2Flei.capnp&book=https%3A%2F%2Fhiggsino.xyz%2Fs%2Fbotc%2F0) 的“博物馆网盘／快速上手”分类；本地 `scripts-of-botc-main/src/scripts/lei/quick_intro.ts` 和 `quick_intro_2.ts` 可交叉核对。馆方每个详情页提供原作者、分类和 JSON 链接，链接经页面中转指向 [Roushelfy 的个人镜像](https://github.com/Roushelfy/botc-script-museum/blob/main/README.md)。

镜像说明剧本、图片和 JSON 版权归原作者及钟楼剧本博物馆所有，并禁止商业用途。因此这里只发布可回到来源的索引，不复制或再次发布 JSON；是否能在产品中使用相关内容，应遵循来源的条件。浏览器按需请求公开 JSON，无法访问时应保留原始来源页链接。

标题与作者取原始 JSON 的 `_meta`，再与来源页核对；静候佳音等页面截短的作者名以原始 JSON 的完整署名为准。`roleCount` 是原 JSON 中的角色条目数，包含传奇和旅行者，但不含元信息、相克及特殊规则项。`featuredIds` 通过角色中文名与本项目官方角色数据交叉核对，供缩略图和搜索使用，不改变源 JSON。

本次使用隔离 Chromium 从本地页面逐一跨域请求，12 个 JSON 均返回 HTTP 200 和 `Access-Control-Allow-Origin: *`；使用编辑器生成器核对了 JSON 能解析及角色总数。镜像地址使用 `@main`，后续内容、可用性或 CORS 可能变化。部分源文件保留自定义角色 ID、规则和远程图片，不能把它们全部当作官方 ID 自动改写；导入应保留原文并按既有自定义角色逻辑处理。
