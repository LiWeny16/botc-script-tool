<h1 align="center">聪花血染剧本工具</h1>

<p align="center">
  <strong>导入一份血染钟楼 JSON，分开打印玩家剧本和说书人夜序表。</strong><br>
  按官方角色 ID 把英文板子转成中文，给自制角色换图标、写相克、排首夜。编辑和导出免费，无需登录。
</p>

<p align="center">
  <strong><a href="https://botc.letshare.fun/?lang=cn">打开中文编辑器 · botc.letshare.fun</a></strong> ·
  <a href="https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Fravenswood.json">在线预览示例</a> ·
  <a href="https://botc.letshare.fun/docs/zh-cn/">使用文档</a> ·
  <a href="README.md">English</a> ·
  <a href="https://botc.letshare.fun/docs/es/">Español</a>
</p>

<p align="center">
  <a href="https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Fravenswood.json"><img src="public/manual/ravenswood-zh-cn.png" width="720" alt="Ravenswood 中文 A4 样张，左边列出七个角色及能力，右边分别列出首夜和其他夜晚的行动提醒"></a>
  <br><em>Ravenswood 中文样张 · 左边发给玩家，右边由说书人保留</em>
</p>

<p align="center">
  <a href="public/examples/ravenswood.json">查看源 JSON</a> ·
  <a href="https://botc.letshare.fun/examples/zh-cn/">复现这份排版</a> ·
  <a href="https://botc.letshare.fun/examples/ravenswood-zh-cn.pdf">中文双页 PDF（11.2 MB）</a> ·
  <a href="https://botc.letshare.fun/docs/zh-cn/translate-script/">汉化教程与三语样张</a>
</p>

[快速上手](#快速上手) · [自制角色](#自制角色) · [导出格式](#导出格式) · [常见问题](#常见问题) · [本地开发](#本地开发) · [参与贡献](#参与贡献)

## 快速上手

[**聪花血染剧本工具**](https://botc.letshare.fun/zh-cn/) 是大聪花（Onion）开发的血染钟楼社区编辑器，英文名为 **BOTC Script Tool by Onion**。如果你在[官方剧本工具](https://script.bloodontheclocktower.com/)里选好了角色，可以下载 JSON，保留原稿，再导入聪花继续排版。

1. **生成剧本。** 上传 JSON，或者把下面的七角色练习剧本粘贴到「剧本 JSON」框，点击「生成剧本」。

   ```json
   [{"id":"_meta","name":"Ravenswood","author":"Alex"},"washerwoman","chef","empath","monk","butler","poisoner","imp"]
   ```

2. **调整版面。** 选择[背景、字体和卡片间距](https://botc.letshare.fun/docs/zh-cn/themes/)。要复现上方样张，使用默认主题，关闭双页模式，单独开启[说书人夜序表](https://botc.letshare.fun/docs/zh-cn/night-order/)。
3. **分开打印。** 点击「导出PDF」。这份短剧本的 A4 导出缩放设为 **75%**。点「打印 / 另存 PDF」，在浏览器里选 A4 纵向、无边距、缩放 **100%**。第 1 页按玩家人数打印，第 2 页只给说书人。换成长剧本时重新核对页码。

[浏览剧本库](https://botc.letshare.fun/scripts/) · [导入 JSON 与文件同步](https://botc.letshare.fun/docs/zh-cn/import-json/) · [排查打印缺图和溢出](https://botc.letshare.fun/docs/zh-cn/print-pdf/)

## 自制角色

用[「档案员」练习 JSON](public/examples/archivist.json) 试做一条相克。这份八角色练习文件在 Ravenswood 的基础上加入了自制镇民 Archivist，暂用图书管理员的图标。档案员和相克都是练习用的自创规则。

| 想做什么 | 怎么操作 |
| --- | --- |
| 换成自己的图标 | 双击 Archivist，拖入一张不超过 2 MB 的图片，或[填写图片链接](https://botc.letshare.fun/docs/zh-cn/characters/)。 |
| 给两个角色写相克 | 文件已包含档案员与厨师的相克，可直接修改。要[新建相克](https://botc.letshare.fun/docs/zh-cn/custom-jinx/)，先把两个角色都加进剧本，再点「添加特殊规则 → 添加自定义相克关系」。 |
| 调整首夜顺序 | 拖动夜序栏图标，或在角色编辑器里填顺序。档案员只在首夜行动，所以「其他夜晚顺序」填 **0**。 |
| 把英文板子转成中文 | 切换到简体中文，确认 Chef 显示为「厨师」。自制角色 Archivist 仍保留英文，需手动翻译名称、能力、首夜提醒和相克说明。 |

[在线预览档案员和厨师的相克](https://botc.letshare.fun/?lang=cn#/repo/preview?json=%2Fexamples%2Farchivist.json) · [完整自制角色教程](https://botc.letshare.fun/docs/zh-cn/homebrew/) · [聪花和官方工具怎么选](https://botc.letshare.fun/docs/zh-cn/choose-a-tool/)

<details>
<summary>查看角色编辑器与 A4 打印设置</summary>

![编辑角色名称、能力与图标](public/manual/cn-character.png)

![核对 A4 导出缩放和打印页码](public/manual/cn-print.png)

</details>

## 导出格式

| 需求 | 选择 |
| --- | --- |
| 发给玩家，保持定稿版式 | 通过浏览器另存 **PDF**，下载单页 **PNG**（2480 × 3508 像素），或下载包含全部页面的 **ZIP**。 |
| 下次接着编辑 | **原始 JSON** 保存当前剧本，导出时会清理 HTML 标签。需要原封不动的输入文件时，请另存原稿。 |
| 带上中文角色资料 | 切换到简体中文，再导出 **完整 JSON**。工具会按 ID 加载官方角色资料。手动改过官方能力时，先备份。 |
| 让朋友自己切换语言 | 选择 **仅官方 ID**，可识别的官方角色只保留 ID，自制角色保留详细资料。 |

[三种 JSON 的区别](https://botc.letshare.fun/docs/zh-cn/export-json/) · [官方 JSON 格式说明](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)

## 常见问题

**为什么改不了角色图标或能力？**

关闭输入区下方的「只以官方ID解析」。这个选项适合按 ID 读取官方资料，开启时会限制自定义编辑。

**开了双页模式，为什么没看到夜序表？**

双页模式把相克、传奇角色和旅行者移到第二页。说书人夜序表有单独的开关，开启后再检查 A4 预览。

**为什么同一份 JSON 在朋友电脑上看起来不一样？**

两台设备的字体、背景和本地设置可能不同。给朋友发 JSON 方便修改，同时附上 PDF 或 PNG 供打印。

**什么时候需要账号？**

本地编辑、预览和导出无需登录。[云存储和分享链接](https://botc.letshare.fun/docs/zh-cn/cloud/)需要登录，并会上传剧本。拿到分享链接的人可以预览和下载。可选的 [AI 说书人](https://botc.letshare.fun/docs/zh-cn/assistant/)会把请求发送给你选择的服务商，可能产生费用。

[更多常见问题与恢复方法](https://botc.letshare.fun/docs/zh-cn/faq/)

## 本地开发

项目使用 React 19、TypeScript、MobX、MUI 和 Vite 8。建议使用与 CI 一致的 Node.js 22 和 pnpm。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

在仓库根目录执行以下命令，检查代码、生产构建和静态页面。

```sh
pnpm lint --max-warnings 200
pnpm build
node scripts/test-seo-output.mjs
```

构建会生成剧本索引、编译编辑器，并把静态网站写入 `docs/`。[部署流程](.github/workflows/deploy.yml)从 `main` 分支发布到 GitHub Pages。提交贡献时请排除构建产物。

### 文档与数据

[功能与限制（JSON）](https://botc.letshare.fun/features.json) · [文档索引](https://botc.letshare.fun/llms.txt) · [三语全文](https://botc.letshare.fun/llms-full.txt) · [快速上手（Markdown）](https://botc.letshare.fun/docs/zh-cn/quick-start.md)

修改[教程源文件](scripts/manual/)后，构建会生成静态 HTML 和 Markdown。分享教程时建议直接链接到对应的 HTML 页面。要重新生成中文 PDF 和预览图，启动本地编辑器，在 PowerShell 中设置 `$env:BASE_URL='http://127.0.0.1:5173'`，再运行 `node scripts/export-docs-example.mjs cn`。英文和西班牙文分别用 `en` 和 `es`。

## 参与贡献

[反馈问题](https://github.com/LiWeny16/botc-script-tool/issues)时请提供浏览器、界面语言、复现步骤和可公开的最小示例。有使用建议可以[发起讨论](https://github.com/LiWeny16/botc-script-tool/discussions)。

请从功能分支提交 PR，一次聚焦一项改动，提交前解决冲突。提交信息沿用现有格式，例如 `📝 docs: clarify print settings`。修改排版时请附截图，并说明验证过哪些场景。

## 开源协议与致谢

源代码采用 [AGPL-3.0](LICENSE) 协议。血染钟楼原作、角色美术和游戏设计归 [The Pandemonium Institute](https://bloodontheclocktower.com/) 所有。

角色与相克资料参考 [bra1n/townsquare](https://github.com/bra1n/townsquare)、[Blood on the Clocktower Wiki](https://wiki.bloodontheclocktower.com/) 和[集石钟楼百科](https://clocktower-wiki.gstonegames.com/)。
