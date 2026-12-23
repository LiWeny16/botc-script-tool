# Make a BOTC homebrew script with custom icons and jinxes

[BOTC Script Tool · Docs](https://botc.letshare.fun/docs/homebrew/)

In BOTC Script Tool by Onion, you can upload a character icon, add or edit custom jinxes and set first-night order in the editor without writing JSON. Try all three with the Archivist, a fictional character created for this playtest.

## Add the Archivist

Start with a copy of [Ravenswood](https://botc.letshare.fun/examples/). In the [character library](https://botc.letshare.fun/docs/characters/), add a Townsfolk character called Archivist with the unique ID my_archivist. Try this ability “You start knowing how many Townsfolk are in play.” Upload your own icon up to 2 MB.

## Try the finished example

[Download the Archivist practice JSON](https://botc.letshare.fun/examples/archivist.json) and import it. The Archivist borrows the Librarian icon as a placeholder. Open the character and drop in your own PNG. If editing is disabled, turn off official ID only parsing. This file already includes the jinx below, so edit it instead of adding a duplicate.

[Preview the Archivist–Chef jinx](https://botc.letshare.fun/?lang=en#/repo/preview?json=%2Fexamples%2Farchivist.json)

## Test a custom jinx

The sample already includes the Chef. Choose **Add Special Rule → Add Custom Jinx**, select Archivist and Chef, and enter “If both are in play, the Archivist learns the number of Outsiders instead.” Label it as a playtest rule. [Review the pair](https://botc.letshare.fun/docs/custom-jinx/) and check whether the text appears twice on the sheet.

## Run a first-night check

Set a positive first night position for the Archivist and set other nights to 0. Write a reminder to check whether the Chef is in play before showing a number. In the [night sheet](https://botc.letshare.fun/docs/night-order/), check that the Archivist appears only on the first night.

## What number should the Storyteller show?

In the eight-character practice file, the Butler is the only Outsider. Assume all eight characters are in play and the Archivist is sober and healthy. The Chef triggers the custom jinx, so the Archivist learns **1**. For a second test, replace the Chef with the Soldier. With five Townsfolk and no Chef, the Archivist learns **5**. The Storyteller checks who is in play. The editor prints the reminder and does not calculate the number.

[Export Original JSON](https://botc.letshare.fun/docs/export-json/) and reopen the copy to check the custom ID and jinx before sharing. Print one player copy and look for clipped text before printing a full set.
