# Notes for AI coding agents

Codex Magica is a Hungarian-language character sheet for the MAGUS tabletop RPG (React + TypeScript,
Vite, vitest, oxlint). User-facing text is Hungarian; code, comments and docs are English.

Checks before committing: `npm run typecheck`, `npm run lint`, `npm test`.

## Google Drive sync

Design, rules and setup: [docs/google-drive-sync.md](docs/google-drive-sync.md). In short:

- The hard requirement is that no edit is ever silently lost and a deleted character never silently comes
  back. Any change to `src/state/` sync or storage code must keep `driveSync.test.ts`,
  `syncRegressions.test.ts`, `syncConflicts.test.ts`, `syncConflictFuzz.test.ts`, `syncFuzz.test.ts` and
  `useDriveSync.test.ts` green; add a test for any new failure mode.
- The sync deliberately does **not** cover several edge cases (several tabs syncing at once, edits that
  can't be saved locally when storage is full, sign-in without the token service, live updates, merging
  parallel edits field by field, …). This is a choice, made to keep the code small enough to be correct.
  Read "Scope and deliberate limitations" in the doc before adding support for any of them.
- The token service (`worker/`) is a Cloudflare Worker; deploy it before an app change that depends on it.

## AI agent tools (Tabwire)

`src/ai/` lets the user's AI app use the open app through [Tabwire](https://marcigo36.github.io/tabwire-mcp/)
(`@tabwire/page`). The tools run the app's own code: records are checked with `repairRecord` and `derive()`
and saved through the roster store with the version the agent read, so a parallel edit becomes a conflict
for the player, never an overwrite. Keep `src/ai/tabwire.test.ts` green. Tool descriptions and results are
for the AI and stay in English; the connect dialog and the notices are Hungarian ("AI" and "agent" are
kept as loan words).
