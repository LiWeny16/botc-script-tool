# 常见问题与恢复

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/faq/)

排查角色无法编辑、预览溢出、缺图以及文件保存问题。

## 为什么生成后角色不对？

检查是否用了重复 ID，尤其是给官方角色改名后。需要自定义能力时关闭只以官方 ID 解析。重新导入前先[检查格式](https://botc.letshare.fun/docs/zh-cn/import-json/)，切换语言时留意自定义文本不会自动翻译。

## 为什么 PDF 多了一页或缺图？

先看双页和说书人表两个开关。若末行仍溢出，降低 A4 导出缩放。图片链接在别处能打开但导出失败时，改用本地图片上传，按缺图提示替换后重试。[查看打印步骤](https://botc.letshare.fun/docs/zh-cn/print-pdf/)。

## 如何安全地重新开始？

先[导出原始 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)，停止文件同步。清空用于重新开始剧本，重置所有设置还会清除剧本数据与自定义资源。要恢复作品，用备份文件重新导入，并检查字体和背景。
