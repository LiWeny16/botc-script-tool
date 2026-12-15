# Frequently asked questions

[BOTC Script Tool · Docs](https://botc.letshare.fun/docs/faq/)

Resolve unexpected characters, missing pictures, extra pages and lost layout settings.

## Why did a character change?

Check duplicate IDs, especially for renamed official characters. Disable official ID only parsing for custom abilities. [Check the JSON](https://botc.letshare.fun/docs/import-json/) before importing again. Switching languages does not translate custom text.

## Why did a page or image go missing?

Check the two-page and Storyteller switches independently. Reduce the A4 scale if the last line overflows. If an image link works in another tab but fails during export, upload a local file and retry. [Review print settings](https://botc.letshare.fun/docs/print-pdf/).

## How do I start over?

[Export Original JSON](https://botc.letshare.fun/docs/export-json/) and stop file sync first. Clear starts a fresh script. Reset All Settings also clears script data and custom resources. To recover, import your backup and check the fonts and backgrounds.

## Is this the official Blood on the Clocktower editor?

Onion maintains [BOTC Script Tool](https://botc.letshare.fun/?lang=en) as an independent community project. You can import JSON from the [official editor](https://script.bloodontheclocktower.com/) and customize your print layout here. [Compare the two tools](https://botc.letshare.fun/docs/choose-a-tool/).

## Why did only some of my characters change language?

Try the [Archivist practice file](https://botc.letshare.fun/examples/archivist.json). Switch to Simplified Chinese. The official ID chef becomes 厨师, while the custom Archivist keeps its English text. Edit its ability, reminder and jinx manually before [exporting the localized JSON](https://botc.letshare.fun/docs/export-json/).

[Compare the A4 sheets in three languages](https://botc.letshare.fun/docs/translate-script/).

## How do I keep night information off player copies?

Choose **Export PDF** and check the preview. In the browser print dialog, select only the player pages. In the [two-page example](https://botc.letshare.fun/examples/) that means page 1. Longer scripts may need a different range.

## Will my JSON look the same on a friend's computer?

Fonts, backgrounds and settings may differ. Send JSON for editing and include a [PDF or PNG](https://botc.letshare.fun/docs/print-pdf/) for the exact print layout.
