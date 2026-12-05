# AGENTS.md: Rules for every coding session

## Start of session

1. Read `state.md`. Pick the first ticket in `plan.md` whose prerequisites are DONE.
2. Read **only** the spec files listed under that ticket in `plan.md`.
3. Set the ticket to `IN_PROGRESS` in `state.md`.

## While building

- **One ticket per session.** Do not start a ticket whose prerequisites are not DONE.
- **Vertical slices only:** build UI/endpoint → business logic → data access for the feature, end to end. Never build "all schemas" or "all components" first.
- Meet every acceptance criterion in the ticket. Do not add features beyond it.
- **TypeScript strict.** Shared types and protocol live in `/shared`; no duplicated types across client/server.
- Small modules, clear names, no dead code, no giant files. Lint + format must pass.
- UI strings only via `content/copy.json`. Game content only via `/content` data.
- Commit small and often, to the single branch `main`. Push regularly.

## Security rules (non-negotiable)

- Never commit secrets, keys, tokens or `.env`. Env var names only in docs.
- Validate all input with zod at every boundary (REST, WS, content files).
- Render user text with `textContent`; never `innerHTML`.
- The browser never calls Gemini or Firestore directly.

## Repo rules (hackathon)

- Public repo, **one branch**, total size < 10 MB (`npm run check:size`).
- No large binaries, no `node_modules`, no audio files. Every asset has a license entry in `content/ASSETS.md`.

## Quality assurance step (after each ticket)

After implementing the ticket, spawn **fresh, unbiased sub-agents** to create comprehensive test cases. Challenge the code against the ticket's acceptance criteria and verify that all design principles in `specs/` are strictly followed. Run the **full test suite** and report any errors for troubleshooting. Fix, re-run, and repeat until green.
QA sub-agents get: the ticket text, the relevant specs, and the code, but **not** the implementer's reasoning.

## End of session

1. Tick the acceptance criteria in `plan.md`.
2. Update `state.md`: ticket status (`QA` → `DONE` only after green tests), session log row, any new decisions/open questions.
3. If a spec changed, update that spec file too.
4. Leave the repo in a runnable state: `npm i && npm run dev` and `npm test` work.
