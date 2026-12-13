# quick-start | Make your first script
Use seven sample characters to learn how to turn JSON into a printable script sheet.

## Copy the example
[Open the editor](/?lang=en). Export any work in progress first. Replace the contents of Script JSON with the example below. This small selection is for practicing layout.

~~~json
{{ravenswood}}
~~~

[Compare the input with the printable PDF and PNG](/examples/)

## Generate the sheet
Click **Generate Script**. Scroll down to Ravenswood and check for four Townsfolk, one Outsider, one Minion and one Demon. Double-click the title, enter your own name for the script and save.

[![The sample JSON and the Generate Script button](/manual/en-editor.png)](/manual/en-editor.png)

## Keep two files
Choose **Export JSON → Original JSON** for future edits. Then choose **Export PDF**, review the pages and save as PDF in the print dialog. For a group chat, [download images directly](../print-pdf/).

# import-json | Import JSON and sync files
Paste a script, drop a local file or keep edits in sync with a file on your computer.

## Import once
Drag a .json file over the input panel or use **Upload JSON → Simple Upload**. When pasting, include the outer square brackets but leave out any Markdown fences. Check the input and click **Generate Script**.

[![Simple Upload and File Sync options](/manual/en-upload.png)](/manual/en-upload.png)

## Edit a local file
In a supported browser, choose **Upload JSON → File Sync** and grant read and write access to a working copy. Check for the sync banner. Changes can write back to the file and outside edits can reach the editor. Press Ctrl+S to save. Stop syncing in the banner before switching scripts.

## Fix invalid input
The outer value must be an array. Use double quotes for strings and remove trailing commas. Click **Format** to check nesting. Give each homebrew character a distinct ID, then generate again. [Try the sample](../quick-start/).

# repository | Find and adapt a script
Browse the script repository, edit a copy or print a reference sheet of all characters.

## Search one category
Open the [script repository](/?lang=en#/repo). Choose an official, mixed or custom category. Search by Chinese or English name or author. Try Trouble Brewing in the official category. If a script is missing, change categories.

## Start from a preview
Open a card to preview the sheet. The top controls switch two-page mode, download JSON or print. To make changes, download the JSON, return to the editor and use **Upload JSON**. Give your copy a new title.

## Oops! All Amnesiacs
Open the [character reference](/?lang=en#/all-characters), expand the team summary and switch languages to compare names. The print icon prints the reference. To add a character to a script, use the library in the editor.

# characters | Characters and homebrew
Pick characters, upload custom icons and edit abilities, teams, IDs and reminders.

## Add or replace
Once a script is visible, open the character library with **+** at bottom right. Filter by team, search by name or ability and add your selection. Drag cards within a team to reorder. Open the card menu to replace or delete a character or copy its JSON.

## Create a character
Choose the custom character option in the library. Double-click the card to edit name, team and ability. Give it a unique ID such as my_archivist. Press Enter after each reminder token. Set the [night order](../night-order/), save and check the card.
Click a team heading, enter its display title and press Enter to save it for this script. In the character editor, format the ability with bold text, color or lists and check the preview.

[![Ability, ID, reminder and jinx tabs in the character editor](/manual/en-character.png)](/manual/en-character.png)

## Change an icon
Enter an image URL or click or drop an image up to 2 MB in the character editor. If editing is disabled, turn off the official ID only parsing switch below the input. That option is for looking up translated official characters.

# custom-jinx | Custom jinxes and rules
Describe a two-character interaction, add a global scroll or explain states in the footer.

## Add a jinx
Include both characters in the script. Choose **Add Special Rule → Add Custom Jinx** and confirm. Pick two different characters. Write the trigger, who is affected and the outcome in at least one language, then save.

[![Choose between a scroll, state rule and custom jinx](/manual/en-rules.png)](/manual/en-rules.png)

## Check existing interactions
Open a character to review its jinxes and edit or remove custom entries. Use the duplicate jinx switch to show each interaction on just one card. In two-page mode, also check the jinx section on page two.

## Add a scroll or explanation
Choose **Special Rule** for a global condition and fill in the title and text or start with a template. Choose **State Rule** to explain conditions such as poisoning. Double-click text on the sheet to revise it and drag its border to make space.

# night-order | Night order and reminders
Arrange the first night and other nights separately and print a Storyteller reference.

## Move an action
Drag a character icon within a night rail. For a precise position, double-click its card and change its first night or other night number. A value of 0 means no action on that track. Save and check the icons.

## Write reminders
For a first-night-only action, enter a positive position and a first night reminder and set other nights to 0. For recurring actions, fill in both tracks. All nights after the first share a track, so there is no separate night three setting.

## Add the Storyteller sheet
Enable the Storyteller night order sheet below the editor. Adjust its appearance in export settings and review both columns on the extra page. This switch works independently of two-page mode. Exclude it from player copies.

# layout | Arrange the canvas
Position titles, credits, scrolls and images and divide a long script across two pages.

## Move and resize
Double-click the title to change its text, subtitle, image or player count. Double-click the author line for credits. Drag content to move it or drag the dashed edges and corners to resize. Increase the header height if a scroll overlaps the first card.

## Add or restore objects
Use **+** at the top or bottom of the canvas for that area's images, rules and explanations. Right-click or open the more menu. Reset layout restores geometry. Delete removes eligible objects. Restore hidden credit portraits from the top add menu.

## Split a long script
Enable two-page mode to move jinxes, Fabled and Travelers to page two. Check its title, state explanation and footer artwork. Turn it off for a single player sheet and check the A4 preview again.

# themes | Themes, fonts and backgrounds
Change the paper, night rails, typefaces and card spacing without editing script JSON.

## Find a setting
Open **Adjust Export Settings**. Search for a control or pin the panel while editing. Choose a theme such as Sakura or Christmas under background settings. Check text contrast on both the paper and the night rails.

## Use your own artwork
Switch to custom upload to choose main and night backgrounds. Under font settings, manage custom fonts, enter a name and add a TTF, OTF, WOFF or WOFF2 file up to 15 MB. Select it and check line breaks.

## Fit a long ability
Adjust icon size, card spacing and text spacing before reducing the A4 scale. Keep your source images and fonts when changing devices. Back up the script before resetting all settings. Use the individual layout reset for a misplaced object.

# export-json | Which JSON should I export?
Choose a format for continued editing, localized character text or language switching.

## Preserve your edits
Use **Export JSON → Original JSON** or copy the original JSON to the clipboard. This uses the current editor data and strips HTML tags on export. Keep a separate copy of the initial file if you need the exact original.

[![The three script JSON export options](/manual/en-export.png)](/manual/en-export.png)

## Include translated descriptions
Switch to the target language and choose **Full JSON**. Recognized characters receive official data in that language. Unrecognized homebrew entries retain their data. Back up edited official abilities first.

## Let players switch languages
Choose the official IDs option. Recognized official characters become IDs and others keep detailed entries. Try importing in a different language. Include a [PDF or image](../print-pdf/) to share the exact appearance.

# print-pdf | Print A4, PDF and images
Check page breaks and scale, then save a PDF, a single PNG or a ZIP of all pages.

## Check the A4 preview
Review each page, especially the title, last character and footer. Reduce the export scale or activate two-page mode if content overflows. Replace any missing images when prompted and retry.
The magnifier only changes the preview. To resize the printed content, set **A4 export scale** between 25% and 85% (default 54%). Each output page is 2480 × 3508 pixels. Restricted public image URLs may be sent to an image proxy.

[![A4 page preview, export scale and print controls](/manual/en-print.png)](/manual/en-print.png)

## Print or save as PDF
1. Click **Export PDF**, check the preview and choose **Print / save PDF**. Allow the print window to open.
2. Choose a printer or Save as PDF. Select A4 portrait, no margins and 100% scale in the browser. This scale is separate from the editor setting.
3. Check the page range. Exclude the Storyteller reference from player copies.

## Download an image
Use **Export Image**. Select a page to download its PNG. For multiple pages, download all as ZIP and extract the numbered files before sharing.

# cloud | Cloud scripts and sharing
Save and reopen scripts across devices or create a link for someone to preview your work.

## Save and load
Editing and export are available without signing in. Sign in with GitHub and press Ctrl+S in the editor to save to the cloud. Open **Cloud**, search by title and back up current work before loading another script. Download a copy before deleting a saved entry.

## Send a link
Choose **Share Script**, sign in and create a link. Anyone with the link can preview, download JSON or print. Review names and custom text before sharing. Create a fresh link after making changes.

## Work locally
For a local workflow, sign out and use Simple Upload and Export JSON. File Sync writes to the selected local file. Cloud saves and sharing upload script data. AI requests send submitted content to your provider.

# assistant | AI Storyteller
Connect a model, ask about rules with screenshots and review proposed edits before applying them.

## Connect a model
Click the book at bottom left and open the API configuration. Choose the provider and model and enter its API key. Check the Base URL for a custom service. A connection test may cost money. Keys are saved in this browser by default. Uploading settings replaces the cloud backup.

## Ask about a rule
In Ask mode, name both characters or ask a specific question such as “Must the Drunk always get false information?” Follow the source links to check the answer. Paste or drop a screenshot with an image-capable model. Messages and images go to the selected provider. Keep keys out of screenshots.

## Review changes
Switch to Edit and try “List the jinxes on this script without making changes.” Request a specific edit next. Inspect the parameters, then approve or reject. You can stop generation, retry an answer or clear local chat history.

# faq | Troubleshooting
Resolve unexpected characters, missing pictures, extra pages and lost layout settings.

## Why did a character change?
Check duplicate IDs, especially for renamed official characters. Disable official ID only parsing for custom abilities. [Check the JSON](../import-json/) before importing again. Switching languages does not translate custom text.

## Why did a page or image go missing?
Check the two-page and Storyteller switches independently. Reduce the A4 scale if the last line overflows. If an image link works in another tab but fails during export, upload a local file and retry. [Review print settings](../print-pdf/).

## How do I start over?
[Export Original JSON](../export-json/) and stop file sync first. Clear starts a fresh script. Reset All Settings also clears script data and custom resources. To recover, import your backup and check the fonts and backgrounds.

# choose-a-tool | Which BOTC script maker should I use?
For a list of official characters, start with The Pandemonium Institute’s Script Tool. For custom art, editable jinxes or separate print layouts, try Onion’s independent BOTC Script Tool. You can move between them with JSON.

## Choose by task
| What you want to do | Where to start |
| --- | --- |
| Pick official characters and send the list | Use the [official Script Tool](https://script.bloodontheclocktower.com/) to choose characters, download JSON or copy a script link. |
| Give players a color A4 handout | Open the same JSON in [BOTC Script Tool](/?lang=en). Set the background, type and spacing. [Inspect the sample PDF](/examples/). |
| Test a homebrew interaction | Add both characters, [write their jinx](../custom-jinx/) and add a reminder for the Storyteller. |
| Print a private night sheet | [Set first night and other nights separately](../night-order/). Print just the reference page for the Storyteller. |

## Bring an official script into the editor
1. In the official tool, select **Download JSON**. Keep this copy as your starting point.
2. In BOTC Script Tool, use **Upload JSON → Simple Upload**. Select the file, then click **Generate Script**. Confirm the title and character count.
3. [Customize the layout](../themes/) and save a PDF for printing. For further edits, keep [Original JSON](../export-json/) and any custom fonts or images.

The [official JSON schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json) explains how character IDs work. A JSON file can describe a script without preserving your page design. If two editors display different text or art, compare the exported PDF with your working copy.

## What can I use without an account?
Editing, preview, PNG, JSON and printing are free without signing in. [Cloud saves and share links](../cloud/) require sign-in. The optional [AI Storyteller](../assistant/) sends requests to your chosen provider, which may charge for them.

# examples | From BOTC JSON to a printable A4 script
Ravenswood is a seven-character layout exercise. Compare the input with a player handout and a separate Storyteller night sheet exported from BOTC Script Tool. The sample files are in English.

## Get the example files
[Script JSON](/examples/ravenswood.json) · [Player PNG, 6.3 MB](/examples/ravenswood.png) · [Two-page PDF, 11.2 MB](/examples/ravenswood.pdf)

[![Ravenswood with four Townsfolk, one Outsider, one Minion and one Demon on the left and two night order columns on the right](/manual/ravenswood.png)](/manual/ravenswood.png)

The player PNG is 2480 × 3508 pixels. Page 1 of the PDF is for players. Page 2 lists first night and other nights for the Storyteller. For example, the Washerwoman appears only in the first column and the Monk only in the second.

## Reproduce the printout
1. [Preview Ravenswood](/?lang=en#/repo/preview?json=%2Fexamples%2Fravenswood.json) or paste the [sample JSON](/docs/quick-start/) in the English editor. Keep the default theme and check that all seven characters appear.
2. Keep two-page layout off, enable the [Storyteller sheet](/docs/night-order/) and set A4 export scale to **75%** for this short example. Leave the browser print scale at **100%**.
3. Open [Export PDF](/docs/print-pdf/) and check both pages. Select only page 1 when printing player copies. If you add roles, recheck the last line and reduce the editor scale if needed.

## What changes when I edit the JSON?
Change the name in the metadata and generate again. The title changes on the sheet. An official ID such as “chef” is resolved in the editor language. To keep your custom artwork and fonts looking the same for everyone, share the rendered PDF or PNG alongside the JSON.

# homebrew | Make a homebrew script for playtesting
Use BOTC Script Tool to add a character, describe an interaction and check what the Storyteller sees at night. This walkthrough uses a fictional test character and a house rule.

## Add the Archivist
Start with a copy of [Ravenswood](/examples/). In the [character library](../characters/), add a Townsfolk character called Archivist with the unique ID my_archivist. Try this ability “You start knowing how many Townsfolk are in play.” Upload your own icon up to 2 MB.

## Test a custom jinx
The sample already includes the Chef. Choose **Add Special Rule → Add Custom Jinx**, select Archivist and Chef, and enter “If both are in play, the Archivist learns the number of Outsiders instead.” Label it as a playtest rule. [Review the pair](../custom-jinx/) and check whether the text appears twice on the sheet.

## Run a first-night check
Set a positive first night position for the Archivist and set other nights to 0. Write a reminder to check whether the Chef is in play before showing a number. In the [night sheet](../night-order/), check that the Archivist appears only on the first night.

[Export Original JSON](../export-json/) and reopen the copy to check the custom ID and jinx before sharing. Print one player copy and look for clipped text before printing a full set.
