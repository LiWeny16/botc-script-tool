# Language data

Chinese (`cn`, HTML `zh-CN`) and English (`en`) are independent authoring languages.
Their role dictionaries, UI modules and jinxes stay separate. The default is still English.
The other nine languages share one contract and load on demand. A language change commits
only after both the UI and game packs are ready.

## Inputs

- The registry in `src/utils/languages.ts` defines the supported languages.
- The two base dictionaries provide role IDs, teams, images, setup and night order.
  `localization/source.mjs` reads the complete dictionaries including project extras.
  It pairs both source texts for change detection. The English runtime shape determines
  which fields are rendered. For Chinese-origin content also check the authored Chinese rule.
- `localization/sources.lock.json` pins the [TPI translation repository](https://github.com/ThePandemoniumInstitute/botc-translations)
  and contains source fingerprints, explicit Loric IDs and independent baseline hashes.
  `localization/upstream/*.json` are build-time snapshots of game/{language}.json,
  limited to roles without flavor, reminders and jinxes. These are translation references,
  not an assertion that the community translations are correct.
- `localization/project/{language}.json` holds the project-specific text and translations
  which cannot be sourced directly from that snapshot. Unverified historical provenance
  is deliberately classified as project text. `localization/assisted.json` records this
  migration's AI-assisted German and Spanish night text for native review.
- `src/data/locales/game-fixes.json` holds explicit decisions with review notes.
  For Chinese originals, `sourceLanguage` identifies the rule used to resolve
  conflicts. `translator` records a model draft and `reviewer` records a model
  check of the candidate. Both can be edited during final acceptance. Use the
  provenance report to filter assisted text for native review. For example,
  the second Nailong token is an emphatic claim in Chinese and a denial in
  English. The nine additional languages follow the Chinese token.
  A correction supersedes upstream and must not duplicate an entry in project text.
  Move the key out of project text when adding a correction. Prioritize timing,
  participants, counts, first-night restrictions, setup signs and victory conditions.
- `game-aliases.json` contains historical names for discovery. Never use an alias as
  the authority for replacing an ID in a user's script.
- UI text lives in `src/utils/i18n/locales/{language}.json` for all nine languages.
  The UI, editor, print controls, state explanations, templates and AI search terms
  use the same sections. Website additions live in `site-{language}.json` for all 11.

## Maintenance

See [the review protocol](../../../localization/REVIEW.md) for the parallel Pi review,
retries, coverage accounting, and examples of contextual translation errors.

1. Run `pnpm locales:upstream` to compare current TPI main with the pinned files. This
   read-only check needs curl and returns a nonzero status on a difference. Use
   `node localization/check-upstream.mjs` to verify the pinned revision alone.
2. Review the diff. Names can be aligned by mapped ID. Other upstream fields require
   matching English content. Token labels use the English meaning, not positional
   alignment with external arrays. A current jinx never overwrites a separate legacy
   translation. Resolve changed or misleading terms with an explicit local decision.
3. For an approved upstream revision, replace the ten filtered inputs together and
   record the revision, date and JSON hashes in the lock. If either base changes,
   review each reported key before updating its fingerprint. Use the exported
   `extract()` and `hash()` helpers. Review independent base hashes separately.
   Do not regenerate the lock just to make a failing check pass.
4. Run `pnpm locales:build` from the repository root. This writes the nine runtime
   bundles, the synchronous name index and the script catalog. Do not edit generated
   bundles by hand. No private model output, Git history or external download is
   needed to rebuild. The game-only command is `node src/data/locales/generate-game.mjs`.
5. Run `pnpm locales:check` and `pnpm locales:report`. The report in
   `node_modules/.tmp/locale-provenance.json` gives the selected source, review
   information and hashes for each key. This temporary file is never a build input.
6. With Vite on port 5318, run `node scripts/test-locales.mjs`,
   `node scripts/test-agent-locales.mjs` and `node scripts/test-locale-surfaces.mjs`.
   Set BASE_URL for another port. Use `node scripts/test-language-progress.mjs` against
   a fresh production build. Test switching, disambiguation, custom text, print, and
   export as well as vocabulary. Passing structural checks does not certify fluency.
