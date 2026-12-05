# Implementation Plan

Rules: each ticket is a **vertical slice** (UI/endpoint → logic → data) that can be demoed on its own. Do not start a ticket before its prerequisites are **DONE** in `state.md`. Read **only** the listed specs, plus `AGENTS.md` and `state.md`.

```
T1 → T2 → T3 → T4
          ↘ T5
     T2+T3 → T6 → T7 → T8
```

Priority: **Must** = T1, T2, T3, T5, T6, T8 · **Should** = T4, T7 (cut scope, not quality, if time runs out).

---

## T1 · Walking skeleton + asset & collision preview

**Prereqs:** none
**Read:** `00-overview`, `data-sync` §1, `ui-design` §1–3
**Build:** monorepo (client/server/shared), format (Prettier), typecheck and test scripts (ESLint deferred), Fastify serving the built client + `GET /health`; free-license pixel assets (top-down environment + avatar walk sheets) with `content/ASSETS.md`; placeholder campus map from the sketch (`campus.tmj`); **`/assets.html`** preview page showing avatar animations, tiles, and the map with a **collision overlay toggle** (red = solid, yellow = trigger, green = walkable).
**Acceptance criteria**

- [ ] Fresh clone → `npm i && npm run dev` opens the preview page; `npm test` passes.
- [ ] Every file in `client/public/assets` has a license entry in `ASSETS.md` (test enforces).
- [ ] Map passes schema validation (unique zone ids, spawn exists, collision layer exists).
- [ ] The preview page clearly shows which parts are collidable vs walkable.
- [ ] `npm run check:size` fails if the repo > 8 MB; current assets < 3 MB.
- [ ] `.env.example` exists; `.env` ignored; one branch (`main`).

## T2 · Join + walk (single-player)

**Prereqs:** T1
**Read:** `00-overview`, `ui-design` (all), `data-sync` §1, `agents-tools` §1 and §7
**Build:** Home (Play, Fullscreen, guest), PWA manifest + rotate screen, Join screen (nickname + avatar), Phaser game scene, keyboard + touch controls (joystick, A, B), collision via `shared/collision`, camera follow with bounds, cycle mount/dismount (×1.6 speed), scripted HBTU guards (block trigger + rotating lines), south-edge quit card, big map overlay with "you are here".
**Acceptance criteria**

- [ ] Spawn at south canteen; cannot enter grey/solid areas or tree borders (unit tests on collision grid).
- [ ] Keyboard-only and touch-only both complete: join → walk to gate → open big map.
- [ ] Portrait shows the rotate screen; fullscreen button works on supported browsers.
- [ ] HBTU road trigger shows a guard line and pushes the player back.
- [ ] South edge shows the Stay/Quit card; Stay resumes, Quit returns to Home.
- [ ] Cycle toggles speed and sprite state; speed constant covered by test.
- [ ] Runs ≥ 50 fps on a mid-range phone (manual note in `state.md`).

## T3 · Login + posts, end to end

**Prereqs:** T2
**Read:** `data-sync` §2, §3, §6 · `ui-design` §5–7 · `memory-context` A1, A5
**Build:** Google sign-in (Firebase Auth) → ID token; server token verification; `POST /api/me`; `GET/POST /api/posts` on Firestore; pins on the map; post card; composer; list view; oopsie card when a zone has no posts; guests read-only.
**Acceptance criteria**

- [ ] Sign-in works; nickname + avatar saved; guest can read but sees "Sign in to post".
- [ ] Creating an event/tip/egg shows a pin at the right tile for the author and after refresh for others.
- [ ] Validation: title ≤ 60, body ≤ 280, valid zone/tile, valid dates; invalid → 400 (tests).
- [ ] Unauthenticated `POST` → 401. Posts never expose `authorUid`.
- [ ] Rendering uses `textContent` only (XSS test with `<img onerror>` payload).
- [ ] Empty zone shows the **oopsie** card.

## T4 · Moderation & safety

**Prereqs:** T3
**Read:** `data-sync` §2–3, §6 · `ui-design` §7 · `memory-context` A2
**Build:** shared profanity filter (nickname + posts, enforced server-side); rate limits (5 posts/day, 30 s cooldown, per-IP burst); report endpoint + UI; auto-hide at 3 distinct reports; expiry sweep; `ADMIN_UIDS` hide endpoint; security headers + CSP + CORS allowlist; (stretch) upvotes.
**Acceptance criteria**

- [ ] Filtered words are rejected with a friendly message; filter is tested with edge cases (spacing, leetspeak basics).
- [ ] 6th post of the day → 429; cooldown → 429.
- [ ] 3 distinct reports hide a post; duplicate report by the same user is ignored.
- [ ] Expired posts disappear from `GET` (time-mocked test).
- [ ] Response headers include CSP and no secret/stack leaks in errors.

## T5 · Gate Guard (AI) + no-data flow

**Prereqs:** T2, T3 (auth + posts for `get_active_events`)
**Read:** `agents-tools` (all) · `memory-context` A3–A5 · `data-sync` §1 · `ui-design` §6–8
**Build:** convo box UI; `POST /api/guard/ask`; Gemini client with function calling; the 5 tools; context builder; LRU cache; post-checks; `POST /api/suggestions` + "Help us add it"; `college-info.json` starting empty or with a few verified entries supplied by the owner.
**Acceptance criteria**

- [ ] With an empty `college-info.json`, any college question returns `noData: true` and the oopsie card with the button (tested).
- [ ] With a consented/verified entry, the guard answers from it; unverified or non-consented entries are never returned (tests).
- [ ] Injection attempts and out-of-scope questions don't leak the prompt or invent facts (mocked-Gemini tests).
- [ ] Rate limit (10/min) → 429 with a friendly UI message; Gemini failure → fallback line.
- [ ] No API key in repo or client bundle (CI grep test).
- [ ] Convo box is keyboard operable, focus-trapped, and announces new lines.

## T6 · Multiplayer presence

**Prereqs:** T3
**Read:** `data-sync` §4–5 · `memory-context` A1–A2 · `ui-design` §5–6
**Build:** WS server with rooms (cap 30), `join` with token, `pos`/`state` at 5 Hz, server validation, client interpolation, emotes, `post_new` / `post_removed` live events, reconnect/backoff, "reconnecting…" badge. Guests stay single-player.
**Acceptance criteria**

- [ ] Two or more clients see each other move smoothly (lerp) and pass through each other.
- [ ] Server rejects moves into solid tiles or above the speed cap (snap back; tested).
- [ ] The 31st player lands in a new room (test with simulated clients).
- [ ] A new post appears for other players in the room within 1 s.
- [ ] Killing the server → client shows the badge, continues solo, and recovers on restart.
- [ ] Oversized/malformed WS messages are dropped; protocol schema tests pass.

## T7 · Accessibility, audio & settings

**Prereqs:** T2, T5 (convo box), T6 (emotes)
**Read:** `ui-design` §2–3, §5, §8–9 · `memory-context` A1
**Build:** synthesized sfx + captions bar; settings panel (mute/volume, captions, high contrast, reduced motion, text size, joystick size/side); list mode; focus management; ARIA pass; axe in e2e.
**Acceptance criteria**

- [ ] Each sfx has a caption key (test fails if one is missing).
- [ ] Settings persist across reloads; corrupt storage falls back to defaults.
- [ ] Keyboard-only run through every screen with visible focus; no keyboard traps.
- [ ] Axe reports no critical/serious issues on Home, Join, Game overlays.
- [ ] High-contrast and reduced-motion visibly change the UI (e2e screenshot assert).
- [ ] List mode shows the same posts and places as the map.

## T8 · Ship: README, PWA, deploy, final audit

**Prereqs:** T1–T7 (T4/T7 optional)
**Read:** `00-overview` (all), `AGENTS.md`
**Build:** README (vertical = Build for the Future, approach/logic, how it works, assumptions, setup, env vars, testing, roadmap, cold-start note); PWA shell caching; deploy config; `content/missions.json` stub + roadmap doc; final security/size/branch audit; submission checklist.
**Acceptance criteria**

- [ ] README contains the four required sections plus a roadmap and architecture diagram.
- [ ] Deployed URL works end to end: login, post, guard, two-browser multiplayer.
- [ ] `npm test` and e2e green; secret scan clean; repo < 10 MB; single public branch.
- [ ] A "2 attempts" checklist is in `state.md`; submit only after all boxes are ticked.
