<h1 align="center">BOTC Script Tool by Onion</h1>

<p align="center">
  Turn a <strong>Blood on the Clocktower</strong> script into a printable player handout and a separate Storyteller night sheet.<br>
  Import JSON, switch languages for official characters and edit homebrew icons, jinxes and night order. Editing and export are free without an account.
</p>

<p align="center">
  <strong><a href="https://botc.letshare.fun/?lang=en">Open the editor · botc.letshare.fun</a></strong> ·
  <a href="https://botc.letshare.fun/?lang=en#/repo/preview?json=%2Fexamples%2Fravenswood.json">Preview a script</a> ·
  <a href="https://botc.letshare.fun/docs/">User guide</a> ·
  <a href="README-CN.md">简体中文</a> ·
  <a href="https://botc.letshare.fun/docs/es/">Español</a>
</p>

<p align="center">
  <a href="https://botc.letshare.fun/examples/"><img src="public/manual/ravenswood.png" width="720" alt="Ravenswood printed on two A4 sheets. The left page lists the seven characters and their abilities. The right page shows first-night and other-night reminders."></a>
  <br><em>Ravenswood · Player handout on the left, Storyteller reference on the right</em>
</p>

<p align="center">
  <a href="public/examples/ravenswood.json">Source JSON</a> ·
  <a href="https://botc.letshare.fun/examples/ravenswood.pdf">Two-page PDF (11.2 MB)</a> ·
  <a href="https://botc.letshare.fun/examples/ravenswood.png">Player PNG (6.3 MB)</a> ·
  <a href="https://botc.letshare.fun/docs/translate-script/">Compare English, Chinese and Spanish sheets</a>
</p>

[Quick start](#quick-start) · [Homebrew](#homebrew) · [Export formats](#export-formats) · [FAQ](#faq) · [Development](#development) · [Contributing](#contributing)

## Quick start

[**BOTC Script Tool**](https://botc.letshare.fun/) is an independent community editor by Onion, also called **聪花血染剧本工具** in Chinese. If you already have a script in the [official Script Tool](https://script.bloodontheclocktower.com/), download its JSON and keep a copy before editing.

1. **Load a script.** Upload the JSON or paste it into **Script JSON** and click **Generate Script**. For a seven-character practice sheet, paste this array.

   ```json
   [{"id":"_meta","name":"Ravenswood","author":"Alex"},"washerwoman","chef","empath","monk","butler","poisoner","imp"]
   ```

2. **Set up the pages.** Pick a [background and fonts](https://botc.letshare.fun/docs/themes/), then adjust card spacing. To match the sample, use the default theme, leave two-page layout off and enable the [Storyteller sheet](https://botc.letshare.fun/docs/night-order/).
3. **Print separate copies.** Choose **Export PDF**. For this short example, set the editor's A4 scale to **75%**. Choose **Print / save PDF** and use A4 portrait, no margins and **100%** browser scale. Print page 1 for players and keep page 2 for the Storyteller. Check page ranges again for longer scripts.

[Browse scripts](https://botc.letshare.fun/scripts/) · [Import and sync JSON](https://botc.letshare.fun/docs/import-json/) · [Troubleshoot printing](https://botc.letshare.fun/docs/print-pdf/)

## Homebrew

Try the [Archivist practice JSON](public/examples/archivist.json) to see how a custom character interacts with the Chef. This eight-character exercise includes a test rule and uses the Librarian icon as a placeholder.

| What to try | Where to edit |
| --- | --- |
| Replace the icon | Double-click the Archivist and [drop in an image](https://botc.letshare.fun/docs/characters/) up to 2 MB, or paste an image URL. |
| Change the jinx | Edit the existing Chef interaction. To [create a new jinx](https://botc.letshare.fun/docs/custom-jinx/), add both characters first and choose **Add Special Rule → Add Custom Jinx**. |
| Check night order | Drag icons to reorder actions or set positions in the character editor. The Archivist should wake on the first night only. A position of **0** skips that night. |
| Prepare another language | Switch languages to load official character text by ID. The Archivist keeps its custom text. Translate the ability, reminder and jinx yourself. |

[Preview the Archivist–Chef jinx](https://botc.letshare.fun/?lang=en#/repo/preview?json=%2Fexamples%2Farchivist.json) · [Follow the full playtest](https://botc.letshare.fun/docs/homebrew/) · [Compare editors](https://botc.letshare.fun/docs/choose-a-tool/)

<details>
<summary>See the character editor and A4 print controls</summary>

![Editing a character's name, ability and icon](public/manual/en-character.png)

![A4 preview with export scale and page controls](public/manual/en-print.png)

</details>

## Export formats

| Goal | Choose |
| --- | --- |
| Print or share the exact layout | **PDF** through the browser print dialog, **PNG** for one page (2480 × 3508 px), or **ZIP** for all PNGs. |
| Keep editing | **Original JSON** contains the current script with HTML tags stripped. Keep the imported file for an untouched backup. |
| Include translated official text | **Full JSON** uses the selected language for recognized official roles. Back up edited official abilities first. |
| Let other players switch languages | **Official IDs** stores recognized roles as IDs and retains detailed entries for custom characters. |

[Choosing a JSON format](https://botc.letshare.fun/docs/export-json/) · [Official script schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)

## FAQ

**Why can't I edit an icon or ability?**

Turn off official ID only parsing below the input. That mode looks up official data and limits custom editing.

**Does two-page layout add the night sheet?**

The settings are separate. Two-page layout moves jinxes, Fabled and Travelers to a second page. Enable the Storyteller sheet to print night actions.

**Why does my friend's copy look different?**

Fonts, backgrounds and local settings can differ. Send the JSON for editing and include a PDF or PNG to show the intended layout.

**When do I need an account?**

Local editing, preview and export work without signing in. [Cloud saves and share links](https://botc.letshare.fun/docs/cloud/) require sign-in and upload script data. Anyone with a share link can preview and download the script. The optional [AI Storyteller](https://botc.letshare.fun/docs/assistant/) sends requests to your chosen provider, which may charge you.

[More questions and recovery tips](https://botc.letshare.fun/docs/faq/)

## Development

Use Node.js 22 and pnpm to match CI. The editor uses React 19, TypeScript, MobX, MUI and Vite 8.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

To check a production build, run these commands from the repository root.

```sh
pnpm lint --max-warnings 200
pnpm build
node scripts/test-seo-output.mjs
```

The build generates the script catalog, compiles the editor and writes the site to `docs/`. The [deployment workflow](.github/workflows/deploy.yml) publishes the output to GitHub Pages from `main`. Leave generated files out of pull requests.

### Documentation for agents

[Feature limits and URLs](https://botc.letshare.fun/features.json) · [Documentation index](https://botc.letshare.fun/llms.txt) · [Full text](https://botc.letshare.fun/llms-full.txt) · [Quick start in Markdown](https://botc.letshare.fun/docs/quick-start.md)

Edit the [guide sources](scripts/manual/) to update the static HTML and Markdown chapters. Link to the HTML pages when sharing a guide. To regenerate the sample PDF and preview, start the local editor and run `BASE_URL=http://127.0.0.1:5173 node scripts/export-docs-example.mjs en` in a POSIX shell. Use `cn` or `es` for Chinese or Spanish.

## Contributing

[Report a bug](https://github.com/LiWeny16/botc-script-tool/issues) with the browser, language, steps to reproduce and a minimal example you can share. [Start a discussion](https://github.com/LiWeny16/botc-script-tool/discussions) for ideas or questions.

Use a feature branch, keep each pull request focused on one change and resolve conflicts before submitting. Follow the existing commit style, for example `📝 docs: clarify print settings`. Include screenshots for layout changes and describe what you tested.

## License and credits

The source code is licensed under [AGPL-3.0](LICENSE). Blood on the Clocktower, its artwork and original game design belong to [The Pandemonium Institute](https://bloodontheclocktower.com/).

Character and jinx references include [bra1n/townsquare](https://github.com/bra1n/townsquare), the [Blood on the Clocktower Wiki](https://wiki.bloodontheclocktower.com/) and [集石钟楼百科](https://clocktower-wiki.gstonegames.com/).
