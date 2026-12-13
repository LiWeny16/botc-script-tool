# 制作第一份剧本

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/quick-start/)

用七个角色试做一张练习页，学会从粘贴 JSON 到导出 PDF 的完整流程。

## 复制练习剧本

打开[剧本编辑器](https://botc.letshare.fun/?lang=cn)。如果里面已有作品，先导出一份 JSON 备份，再把下方示例粘贴到「剧本 JSON」框，替换原内容。练习用的这七个角色只用来演示排版。

~~~json
[
  { "id": "_meta", "name": "Ravenswood", "author": "Alex" },
  "washerwoman", "chef", "empath", "monk",
  "butler", "poisoner", "imp"
]
~~~

[对照 JSON、PDF 和 PNG 样张](https://botc.letshare.fun/examples/zh-cn/)

## 生成并检查

点击 **生成剧本**，往下找到标题为 Ravenswood 的版面。你应该看到四名镇民、一名外来者、一名爪牙和一名恶魔。双击标题，把它改成自己的剧本名并保存。

[![粘贴示例后，生成剧本按钮位于输入框下方](https://botc.letshare.fun/manual/cn-editor.png)](https://botc.letshare.fun/manual/cn-editor.png)

## 留下两份文件

先点 **导出 JSON**，选择原始 JSON，保留可继续编辑的剧本。再点 **导出PDF**，检查每一页，选择打印并在系统窗口中另存为 PDF。若只想发到群聊，可以[直接下载图片](https://botc.letshare.fun/docs/zh-cn/print-pdf/)。
