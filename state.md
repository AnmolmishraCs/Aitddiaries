# state.md: Project Ledger

> Read this first in every session. Update it last. Keep it short.

## Status

| Ticket | Title                                        | Status      | Owner/Session    | Notes                                                                                                                            |
| ------ | -------------------------------------------- | ----------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| T1     | Walking skeleton + asset & collision preview | IN_PROGRESS | scaffold session | Code, map, tests written. Verify with the Codespaces script. Still open: real art assets (needs internet) + avatar sheet preview |
| T2     | Join + walk (single-player)                  | TODO        |                  |                                                                                                                                  |
| T3     | Login + posts, end to end                    | TODO        |                  |                                                                                                                                  |
| T4     | Moderation & safety                          | TODO        |                  |                                                                                                                                  |
| T5     | Gate Guard (AI) + no-data flow               | TODO        |                  |                                                                                                                                  |
| T6     | Multiplayer presence                         | TODO        |                  |                                                                                                                                  |
| T7     | Accessibility, audio & settings              | TODO        |                  |                                                                                                                                  |
| T8     | Ship: README, PWA, deploy, audit             | TODO        |                  |                                                                                                                                  |

Status values: `TODO` · `IN_PROGRESS` · `QA` · `DONE` · `BLOCKED`
A ticket is **DONE** only when all acceptance criteria are ticked in `plan.md`, QA sub-agents have run, and the full test suite is green.

## Decisions (append only)

1. Browser game, landscape, Phaser 3 + TypeScript + Vite, top-down 16-bit pixel art.
2. Authoritative Node server with WebSockets for presence; REST for posts/guard; Firestore (server-only access).
3. Google login via Firebase Auth. Guests: single-player, read-only.
4. Guard NPC uses Gemini via server-side proxy; answers only from verified, consented data; otherwise shows the "oopsie, no data" card + "Help us add it".
5. Spritesheets instead of skeletal rigs. Players pass through each other.
6. Position sync default 5 Hz (configurable down to the 2 Hz originally suggested) with client interpolation.
7. Sound = synthesized sfx only; every sound has a caption. Convo box and captions are separate components.
8. Hackathon vertical: **Build for the Future**.

## Assumptions (confirm with owner)

- [ ] Spawn at the **south canteen**; gate + guard bottom-left; south edge = quit card.
- [ ] "gaargi" = building (restricted). "Resident of officials" = officials' housing (restricted).
- [ ] Two canteens (north, south). Circle near the admin block = walkable ground.
- [ ] Touch buttons: A = Interact, B = Menu.
- [ ] Guard language: English with light Hinglish; replies in the user's language.
- [ ] Map starts ~80×80 tiles at 16 px; proportions adjusted after the owner shares a proper map.

## Open questions

- The thick black scribble in the middle of the sketch: left walkable for now. What is it?
- ESLint is deferred (Prettier + TypeScript strict only for now).
- Owner to supply: real map/character references, `college-info` entries (with consent), officials/people list.
- Hosting target (Render / Fly / Cloud Run) and domain.
- Gemini API key + Firebase project: owner creates them; keys go only into host env vars, never git.
- Exact wording of the "Build for the Future" challenge description (to mirror in README).

## Environment (names only, never values)

`GEMINI_API_KEY`, `GEMINI_MODEL`, `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_WEB_CONFIG` (public), `ADMIN_UIDS`, `ALLOWED_ORIGINS`, `POS_SEND_HZ`, `STATE_HZ`

## Submission checklist (2 attempts max)

- [ ] Public repo · single branch `main` · size < 10 MB (`npm run check:size`)
- [ ] No secrets in history (`git log -p | grep` scan or a secret scanner)
- [ ] README: vertical, approach/logic, how it works, assumptions
- [ ] Tests + e2e green · deployed URL verified with two browsers
- [ ] Attempt 1 submitted: ____ · Attempt 2 (only if needed): ____

## Session log (newest first)

| Date | Ticket | What was done                                                                                                                                                            | Tests                                                                            | Next step                                                                  |
| ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
|      | T1     | Scaffolded monorepo: shared (map, collision, content schemas), server (/health), client (home + map/collision preview), CI, tests. Placeholder map generated from sketch | Not run yet (no internet in generator). Collision logic sanity-checked with Node | Run Codespaces script, fix any failures, then add art assets and finish T1 |
|      |        | Specs and plan written                                                                                                                                                   | n/a                                                                              |                                                                            |
