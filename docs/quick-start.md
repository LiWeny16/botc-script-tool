# Make a Blood on the Clocktower script from JSON

[BOTC Script Tool · Docs](https://botc.letshare.fun/docs/quick-start/)

Use BOTC Script Tool by Onion to turn seven character IDs into an A4 player handout and a separate night sheet. You can edit and print both without signing in.

## Copy the example

[Open the editor](https://botc.letshare.fun/?lang=en). Export any work in progress first. Replace the contents of Script JSON with the example below. This small selection is for practicing layout.

~~~json
[
  { "id": "_meta", "name": "Ravenswood", "author": "Alex" },
  "washerwoman", "chef", "empath", "monk",
  "butler", "poisoner", "imp"
]
~~~

[Compare the input with the printable PDF and PNG](https://botc.letshare.fun/examples/)

## Generate the sheet

Click **Generate Script**. Scroll down to Ravenswood and check for four Townsfolk, one Outsider, one Minion and one Demon. Double-click the title, enter your own name for the script and save.

[![The sample JSON and the Generate Script button](https://botc.letshare.fun/manual/en-editor.png)](https://botc.letshare.fun/manual/en-editor.png)

## Check the player and Storyteller copies

With this example, leave the two-page layout off, enable the [Storyteller sheet](https://botc.letshare.fun/docs/night-order/) and choose **75%** A4 export scale. Open **Export PDF** with browser print scale at **100%**. Compare your preview with the [two-page PDF](https://botc.letshare.fun/examples/ravenswood.pdf). The Washerwoman acts on the first night and the Monk on other nights. If those reminders are missing, check the Storyteller sheet switch before adjusting the scale.

To try a custom character, [open the Archivist exercise](https://botc.letshare.fun/docs/homebrew/). It adds a character with its own icon, night reminder and a jinx with the Chef.

## Keep two files

Choose **Export JSON → Original JSON** for future edits. Then choose **Export PDF**, review the pages and save as PDF in the print dialog. For a group chat, [download images directly](https://botc.letshare.fun/docs/print-pdf/).
