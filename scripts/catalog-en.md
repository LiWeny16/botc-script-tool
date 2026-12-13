# English community-script source index

Checked 2026-12-13. `catalog-en-links.json` is an index of source pages and
download locations. It does not contain the third-party script files, character
lists, descriptive copy, images, or a grant to redistribute those works.

## Selection and provenance

- The [publisher's current recommendations](https://bloodontheclocktower.com/pages/custom-scripts)
  and the [independent index of publisher-featured scripts](https://sites.google.com/view/bakerybytheclocktower/scripts/tpi-full-scripts)
  provide a starting point for notable scripts. Other entries appear in the
  [community-ranked Token Mapper shelf](https://botctokenmapper.com/).
- Each index entry links to a specific version on BotC Scripts. Its title and
  author were checked against that version's JSON metadata; versions are pinned,
  so the result can differ from the latest version of a similarly named script.
- The counts are the number of character entries in the linked JSON, including
  any travellers or fabled; they are not player counts.
- `featuredIds` contains three manually selected characters from that exact
  version: a townsfolk, a minion, and a demon. These are for thumbnails and
  search, not a replacement for the complete source script.
- Script IDs were checked against the publisher's
  [released role list](https://release.botc.app/resources/data/roles.json) and
  resolved using this project's English character dictionary. Entries with
  unknown or homebrew roles were excluded. Existing names in this repository,
  including Harold Holt's Revenge, were excluded.

## Access and rights

All 16 versioned BotC Scripts JSON URLs returned HTTP 200 and were readable by
an isolated Chromium page at `http://127.0.0.1:5199` using cross-origin `fetch`
with omitted credentials. This is a point-in-time check, not a guarantee of
future availability. If a fetch fails, open the corresponding source page.

The [Ravenswood Archive's license clarification](https://github.com/Dan-314/ravenswood-archive-stacks#license)
explicitly excludes third-party script authors' rights from its CC0 dedication.
The BotC Scripts website's source-code license similarly does not establish a
license from each script author. Public download or publisher recommendation
alone is not treated as permission to mirror a script. This index therefore
links to the source rather than embedding script data; any further redistribution
requires its own rights review. Publisher role names and other game material
remain subject to the publisher's applicable terms.
