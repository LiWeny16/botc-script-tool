# Game locale data

`game-names.json` contains a small, eagerly loaded name index for cross-language
lookup. Each `game-<language>.json` is loaded on demand and contains only text
overrides for the English character and jinx data. Missing text falls back to
English. Role identifiers, teams, images, setup and night order come from the
English dictionary. Modern and legacy jinx text are kept separate.

The upstream translations are from [The Pandemonium Institute's translation
repository](https://github.com/ThePandemoniumInstitute/botc-translations). Local
or machine translations are not official translations. Review against the
project's English rules before treating any translation as authoritative.

## Rebuilding

From the project root, run:

```powershell
node src/data/locales/generate-game.mjs
```

The generator reads a prepared input snapshot from `node_modules/.tmp/lang/` by
default. Set `GAME_LOCALE_INPUT` to use another staging directory. The inputs are:

- `initial.json`: `{ chars: [[englishCharacter, chineseCharacter], ...] }`, a
  snapshot of the current full English character dictionary and corresponding
  Chinese characters. Character IDs must match the current application data.
- `src.json`: the source strings by stable key, with `en`, `cn` and `group`
  properties. Role keys are `role.<id>.<field>` and
  `role.<id>.<reminderField>.<index>`; jinx keys are
  `jinx.<id>.<id>.reason` or `.reasonLegacy`.
- `official.json`: translations indexed by language and source key, extracted
  from the upstream game data against that source snapshot.
- `game-en.json` and `game-<language>.json`: upstream game exports. These also
  recover official names by stable role ID when an ability has changed.
- `serial/<language>.json`: optional reviewed or machine candidates indexed by
  source key, each with a `final` string. The generator tolerates a missing
  file and retries a file that is being written.

Refresh the English snapshot and source-key mapping when project roles or
jinxes change. When refreshing upstream data, rebuild `official.json` against
the same English source snapshot: an ID match is sufficient for a name, but
ability, night reminder and jinx text must also match the applicable English
rule. `source-alignment.mjs` enforces this at generation time, including token
matching by English content; unresolved upstream placeholders are rejected.
The upstream language translation itself may also lag behind its English
source, so matching English alone does not establish semantic correctness.

The generator selects reviewed `game-fixes.json` entries first, then staged
upstream text, then `serial` candidates, then English. An identical English
token or rule uses the same selected translation wherever it occurs. Fixes are
keyed by language and source key, with `text` and a short `note`; they survive
regeneration. Incorrect placeholders and obvious mixed-script machine outputs
are rejected, but these checks do not establish that a rule is correct.

The generator writes the bundles and two files in the staging directory:
`game-report.json` records source counts, missing keys, rejected candidates and
ambiguous names; `game-check.json` contains the actual selected text, including
English fallbacks, for independent review. It does not modify either source
snapshot or `official.json`. Keep the prepared snapshot if regeneration is
needed after cleaning `node_modules`.

To update the existing Spanish and German dictionaries, run these separately:

```powershell
node src/data/locales/collect-legacy-game.mjs
node src/data/locales/generate-legacy-game.mjs
```

The collector uses the original, unsupplemented Spanish and German dictionaries
plus matching upstream exports. It writes `game-legacy.json`,
`game-legacy-origins.json`, and `game-legacy-unsafe.json` in the staging
directory. The second command also reads optional `serial/de.json` and
`serial/es.json`; it writes the fallback-only supplement to this directory and
the review input `game-legacy-check.json` plus `game-legacy-report.json` to the
staging directory. Existing non-English text is retained unless the exact prior
value was recorded as invalid (unresolved placeholders, mixed-language text,
or an upstream night reminder with mismatched English) or a reviewed correction
specifies `forceIf`. A `forceIf` correction applies only while the old value
still matches, so future independent edits are not overwritten.

Run `node scripts/test-locale-data.mjs` for offline acceptance checks across the
seven new locales and Spanish/German. The test checks character identity and
non-text data, reminder lengths, modern and legacy jinxes, placeholders,
writing systems, setup markers, name collisions and preservation of existing
translations. It fails while English rule fallbacks remain. During an ongoing
translation run, `--allow-english-fallback` reports those fallbacks but still
fails on other errors. Known intentional differences are documented in
`game-test-exceptions.json`; the test verifies the conditions for each one.
Use `--languages=ja,fr,ko,ru,pl,th,vi` to check the new languages independently
while the Spanish and German supplements are still being prepared.

## Initial review notes

- The Korean Alchemist–Spy upstream text reflected an older rule and omitted
  the requirement that the guessed player be alive; the reviewed override
  follows the project's current English rule.
- The Thai Alchemist–Spy upstream text said the Demon must attack the Spy,
  where the English rule says choose. The Thai Al-Hadikhia–Mastermind text
  omitted that the three selected players must be good. Both are corrected in
  `game-fixes.json`.
- The Thai Lord of Typhon and Hermit upstream setup counts were also corrected
  to the project's `+?` and `-1` respectively. French Village Idiot spells out
  `+1` within the English `+0 to +2` range; the test documents that equivalent
  range without treating it as an error.
- The local model introduced mixed writing systems in Thai Geisha and Sniper,
  confused Pagan with Buddhist, and produced an unrelated Russian name for
  Ventriloquist. These samples and several name collisions were corrected;
  unreviewed candidates still need independent language review.
- Some roles already share an identical English name and have different IDs.
  Their identical translations remain ambiguous in name-only searches; the
  generator reports these collisions rather than inventing distinctions.
- The two Spanish names previously both rendered as `Mendigo` are now
  distinguished as `Mendigo` and `Indigente`; their original IDs are unchanged.
