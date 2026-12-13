# Import JSON and sync files

[BOTC Script Tool · Docs](https://botc.letshare.fun/docs/import-json/)

Paste a script, drop a local file or keep edits in sync with a file on your computer.

## Import once

Drag a .json file over the input panel or use **Upload JSON → Simple Upload**. When pasting, include the outer square brackets but leave out any Markdown fences. Check the input and click **Generate Script**.

[![Simple Upload and File Sync options](https://botc.letshare.fun/manual/en-upload.png)](https://botc.letshare.fun/manual/en-upload.png)

## Edit a local file

In a supported browser, choose **Upload JSON → File Sync** and grant read and write access to a working copy. Check for the sync banner. Changes can write back to the file and outside edits can reach the editor. Press Ctrl+S to save. Stop syncing in the banner before switching scripts.

## Fix invalid input

The outer value must be an array. Use double quotes for strings and remove trailing commas. Click **Format** to check nesting. Give each homebrew character a distinct ID, then generate again. [Try the sample](https://botc.letshare.fun/docs/quick-start/).
