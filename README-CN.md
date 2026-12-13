<!-- BOTC Script Tool — github.com/LiWeny16/botc-script-tool — botc.letshare.fun -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/imgs/images/sources/logo1.png">
    <img alt="BOTC 剧本工具 — 免费血染钟楼板子美化器" src="public/imgs/images/sources/logo1.png" height="80">
  </picture>
</p>

<h1 align="center">BOTC 剧本工具</h1>

<p align="center">
  <strong>免费血染钟楼（染·钟楼谜团）板子美化器 & 自定义剧本生成器</strong><br>
  Onion 开发的社区工具 · 自制角色与相克 · 编排夜序 · 打印 A4 彩色 PDF
</p>

<p align="center">
  <a href="https://botc.letshare.fun"><img src="https://img.shields.io/badge/🚀_在线使用-botc.letshare.fun-4c1?style=for-the-badge&logo=vercel" alt="在线使用"></a>
  <a href="https://github.com/LiWeny16/botc-script-tool/stargazers"><img src="https://img.shields.io/github/stars/LiWeny16/botc-script-tool?style=for-the-badge&logo=github" alt="GitHub 星标"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/开源协议-AGPL--3.0-blue?style=for-the-badge&logo=gnu" alt="AGPL-3.0"></a>
  <a href="https://botc.letshare.fun"><img src="https://img.shields.io/badge/价格-永久免费-success?style=for-the-badge&logo=handshake" alt="100% 免费"></a>
</p>

<p align="center">
  <a href="https://botc.letshare.fun/docs/zh-cn/">使用文档</a> ·
  <a href="README.md">English README</a> ·
  <a href="#-为什么做这个工具">为什么做</a> ·
  <a href="#-功能特性">功能</a> ·
  <a href="#-与官方工具对比">对比</a> ·
  <a href="#-常见问题">FAQ</a> ·
  <a href="#-技术栈">技术栈</a>
</p>

---

## 📸 界面预览

<p align="center">
  <img src="public/imgs/images/screenshots/promo.png" alt="BOTC 剧本工具主界面 — 双页排版、角色面板、夜间行动顺序、自定义背景" width="100%">
  <br><em>主编缉界面 — 双页排版：左侧城镇广场 + 右侧夜间行动顺序</em>
</p>

<details>
<summary>📸 更多截图</summary>
<br>
<p align="center">
  <img src="public/imgs/images/screenshots/promo2.png" alt="BOTC 剧本工具剧本仓库 — 按官方/官方混编/自定义分类浏览 21+ 个社区剧本" width="100%">
  <br><em>剧本仓库 — 收录 21+ 个社区剧本，按分类检索</em>
</p>
<br>
<p align="center">
  <img src="public/imgs/images/screenshots/promo3.png" alt="BOTC 剧本工具角色编辑对话框 — 支持上传自定义图标、编辑技能描述、管理相克关系" width="100%">
  <br><em>角色编辑器 — 上传自定义图标、编辑技能、管理相克关系</em>
</p>
</details>

---

## 💡 为什么做这个工具

可以直接从[练习剧本](https://botc.letshare.fun/docs/zh-cn/quick-start/)开始，也可以导入[官方工具](https://script.bloodontheclocktower.com/)生成的 JSON。编辑角色、编写相克和安排夜序后，给玩家打印剧本，给说书人单独准备夜间顺序表。

---

## ⚡ 功能特性

### 核心工作流

| 功能 | 说明 |
|:---|:---|
| **JSON 导入/导出** | 粘贴或上传兼容的剧本 JSON。可以导出原始 JSON、当前语言完整 JSON、仅官方 ID JSON |
| **角色管理** | 拖拽添加、删除、替换角色。浏览全版本角色库（官方三剧本 + 实验性 + 华灯 + 自制） |
| **自定义角色图标** | 输入图片链接，或上传不超过 2 MB 的本地图片 |
| **相克编辑器** | 添加、编辑、删除任意两角色间的相克关系。100+ 条官方相克预载 |
| **夜间顺序自定义** | 拖动图标调整夜间行动顺序，按需生成说书人表 |
| **特殊规则** | 添加中/英/西三语自定义规则，内置常见规则模板 |

### 排版美化

| 功能 | 说明 |
|:---|:---|
| **双页排版** | 相克、传奇角色和旅行者放在第二页，说书人夜间顺序表单独开启 |
| **自定义背景** | 上传背景图或选用内置纹样 |
| **字体选择** | 标题、角色名、正文分别可设字体 |
| **配色方案** | 自定义各阵营颜色（镇民蓝、外来者青、爪牙橙、恶魔红） |
| **标题图片** | 上传自定义标题图或使用文字标题（可调字号） |
| **装饰边框** | 开关卷轴边框和四角花纹 |

### 导出与分享

| 格式 | 用途 |
|:---|:---|
| **彩图 PDF** | A4 纵向，打印级品质，单页或双页 |
| **图片** | 直接下载单页 PNG 或包含所有页面的 ZIP |
| **原始 JSON** | 保留当前编辑数据，用于后续修改。导出会去除 HTML 标签 |
| **当前语言完整 JSON** | 保留自定义角色数据，支持中英西三语 |
| **仅官方 ID JSON** | 语言无关格式，适合多语言切换 |

### 使用体验

- **多语言界面** — 在编辑器中选择语言。使用文档提供简体中文、英文和西班牙语。
- **21+ 剧本仓库** — 官方、官方混编、社区自定义剧本，按分类检索
- **深色/浅色主题** — 一键切换，默认跟随系统
- **账号与数据** — 无需登录即可编辑、预览和导出。[云存储和分享](https://botc.letshare.fun/docs/zh-cn/cloud/)会上传剧本，使用 [AI 说书人](https://botc.letshare.fun/docs/zh-cn/assistant/)时，请求会发送给所选服务商。
- **移动端适配** — 响应式设计，手机和平板可用。触摸友好的拖拽操作
- **键盘快捷键** — Ctrl+S 保存，Ctrl+Z 撤销等

---

## 🆚 与官方工具对比

在[官方工具](https://script.bloodontheclocktower.com/)里挑选官方角色、复制剧本链接或下载 JSON。需要排版或测试自制规则时，把这份 JSON 导入 BOTC Script Tool。

| 需求 | 在 BOTC Script Tool 中操作 |
|:---|:---|
| 为玩家排版 | [对照真实的 JSON、PNG 和 PDF](https://botc.letshare.fun/examples/zh-cn/)，选择主题和字体。 |
| 测试自制角色 | [用档案员做一次练习](https://botc.letshare.fun/docs/zh-cn/homebrew/)，核对自定义相克与首夜提醒。 |
| 准备说书材料 | [安排夜序](https://botc.letshare.fun/docs/zh-cn/night-order/)，单独打印说书人表。 |
| 在不同工具间切换 | [选择合适的 JSON](https://botc.letshare.fun/docs/zh-cn/export-json/)，用 PDF 保留定稿版面。 |

[选工具指南](https://botc.letshare.fun/docs/zh-cn/choose-a-tool/) · [官方 JSON 格式说明](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)

---

## 📊 数据一览

| 指标 | 数值 |
|:---|:---|
| **社区剧本** 收录量 | 21+ |
| **使用文档语言** | 中文、英文、西班牙语 |
| **导出方式** | PDF、PNG、ZIP 和三种 JSON |
| **预载官方相克** | 100+ 条 |
| **安装要求** | 玩家用浏览器即可操作 |

---

## ❓ 常见问题

<details>
<summary><strong>如何排版并打印剧本？</strong></summary>

选择背景、字体和单页或双页模式，在 A4 预览里核对每一页，然后通过浏览器打印或保存 PDF。详见[打印教程](https://botc.letshare.fun/docs/zh-cn/print-pdf/)。
</details>

<details>
<summary><strong>能自定义夜间行动顺序吗？</strong></summary>
<br>
可以。拖动图标，或在角色编辑器里分别填写首夜与其他夜晚的顺序及提醒。[查看夜间顺序教程](https://botc.letshare.fun/docs/zh-cn/night-order/)
</details>

<details>
<summary><strong>能上传自定义角色图标吗？</strong></summary>
<br>
可以。在[角色编辑器](https://botc.letshare.fun/docs/zh-cn/characters/)里上传不超过 2 MB 的图片，也可粘贴图片链接。
</details>

<details>
<summary><strong>能自定义相克关系吗？</strong></summary>
<br>
可以。把两个角色加入剧本，再点添加特殊规则，选择[添加自定义相克关系](https://botc.letshare.fun/docs/zh-cn/custom-jinx/)。
</details>

<details>
<summary><strong>真的免费吗？需要注册账号吗？</strong></summary>
<br>
核心编辑和导出免费。云存储和分享链接需要登录。选用 AI 说书人时，模型服务商可能收取费用。
</details>

<details>
<summary><strong>血染钟楼自创板子怎么做？染·钟楼谜团 DIY 剧本从哪开始？</strong></summary>
<br>
在角色库选好角色，添加相克和特殊规则，检查夜间顺序后导出 JSON 和打印版。[从示例开始](https://botc.letshare.fun/docs/zh-cn/quick-start/)
</details>

---

## 🏗️ 技术栈

| 类别 | 技术 |
|:---|:---|
| 框架 | React 19 + TypeScript |
| 状态管理 | MobX 6 |
| UI 库 | MUI 7 + Emotion + framer-motion |
| 路由 | react-router-dom v7（Hash 模式，适配 GitHub Pages） |
| 拖拽 | @dnd-kit |
| 构建 | Vite 7 (rolldown) |
| 分析 | Google Analytics 4 + Web Vitals |
| 缓存 | Service Worker（图标、背景、vendor chunks） |
| SEO/GEO | 构建后静态生成、JSON-LD、llms.txt、多语言 hreflang |
| 部署 | GitHub Pages（自定义域名） |

---

## Agent 可读文档

[功能和限制（JSON）](https://botc.letshare.fun/features.json) · [文档索引](https://botc.letshare.fun/llms.txt) · [三语全文](https://botc.letshare.fun/llms-full.txt) · [快速上手（Markdown）](https://botc.letshare.fun/docs/zh-cn/quick-start.md)

每一篇文档都提供静态 HTML 和 Markdown。引用教程时可以直接链接到对应的 HTML 章节。

## 🚀 开发

```bash
# 安装依赖
yarn

# 启动开发服务器
yarn dev

# 构建生产版本（输出到 docs/）
yarn build
```

### 构建流程

```
prebuild (generate-manifest.mjs)
  → tsc -b
  → vite build
  → postbuild (generate-seo-html.mjs: 静态生成、sitemap、llms.txt)
```

---

## 📄 开源协议

[AGPL-3.0](LICENSE) — 自由开源。欢迎社区贡献。

---

<p align="center">
  <sub>官方 BOTC 角色的美术作品和设计属于 <a href="https://bloodontheclocktower.com/">The Pandemonium Institute</a>。</sub>
</p>
