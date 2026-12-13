# 导入 JSON 与文件同步

[BOTC Script Tool · 使用文档](https://botc.letshare.fun/docs/zh-cn/import-json/)

选择粘贴、拖放、简单上传或双向文件同步，处理导入时的格式错误。

## 一次性导入

可以直接把 .json 文件拖到输入区域，也可点 **上传 JSON → 简单上传** 选择本地文件。复制文本时请从左方括号复制到右方括号，不要带聊天消息里的代码围栏。检查输入后点击 **生成剧本**。

[![简单上传和文件同步的选择窗口](https://botc.letshare.fun/manual/cn-upload.png)](https://botc.letshare.fun/manual/cn-upload.png)

## 持续编辑同一个文件

在支持的浏览器里，点 **上传 JSON → 文件同步**，选择一个副本并授予读写权限。看到同步横幅后，修改会写回本地文件，外部修改也能同步进来。用 Ctrl+S 保存，在横幅中停止同步后再换剧本。只想读文件时请选简单上传。

## 修复 JSON

根节点要是数组。用英文双引号包住文本，删除末项后的逗号。用 **格式化** 核对层级。收到重复或缺失 ID 的提示时，为自制角色逐个设置不同的 ID，再生成一次。[复制有效示例](https://botc.letshare.fun/docs/zh-cn/quick-start/)。
