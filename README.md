# AITD Diaries

A 2D, multiplayer, top-down pixel-art campus for **Dr. Ambedkar Institute of Technology for Divyangjan, Kanpur**.
Walk the campus, find the unofficial stuff (event info, tips, easter eggs, notes students left behind) pinned to real places, and ask the gate guard NPC about the college.

> **PromptWars vertical: Build for the Future.** Everything is data-driven and modular so the campus, content, NPCs and missions can grow without rewriting code.

**Status:** foundation (ticket T1) is in. See [`state.md`](state.md) for what is done and [`plan.md`](plan.md) for the roadmap.

## Approach & logic

- **Data over code.** The map (Tiled JSON), zones, NPCs, captions, UI copy and college facts are JSON files in [`content/`](content). Adding a building, NPC or mission is a content change.
- **One source of truth for rules.** Types, schemas, constants and collision logic live in [`shared/`](shared) and are used by both the browser and the server (the server will use the same collision grid to validate player movement).
- **Authoritative server.** A Node server will own multiplayer presence (WebSockets), posts (Firestore) and the AI guard (Gemini). The browser never sees API keys or touches the database.
- **Grounded AI.** The guard answers only from verified, consented college data. When there is no data, it says so and invites users to add it ("Oopsie, we got nothing here yet").
- **Accessible by default.** UI is DOM (not canvas) so it works with keyboard, touch and screen readers; sounds always have captions.

Full specs: [`specs/`](specs) (overview, data & sync, agents & tools, memory & context, UI design).

## How it works

```
Browser (Vite + TypeScript + Phaser)  --REST/WS-->  Node server (Fastify + ws)  -->  Firestore, Gemini
        ^                                                   ^
        └──────────── /shared types, schemas, collision ────┘        /content JSON (map, zones, npcs, copy)
```

What exists today (T1):

- `npm run dev` starts the server (port 3000) and the client (port 5173).
- `/assets.html` is the **map & collision preview**: green = walkable, red = solid, yellow = triggers, dots = interactables.
- The placeholder campus map (80 x 80 tiles) is generated from the owner's sketch by `tools/generate-placeholder-map.py`. Open it in Tiled to refine.
- Collision, map validation and content rules are covered by tests.

## Run it

```bash
npm install
npm run dev          # client on :5173, server on :3000
npm test             # unit + integration tests
npm run typecheck
npm run build        # client bundle -> client/dist
npm start            # server serves the built client
npm run check:size   # fails if the repo payload nears the 10 MB limit
```

Copy `.env.example` to `.env` for local settings. **Never commit real keys.** On a host, set them as environment variables.

## Assumptions

- Spawn is at the south canteen; the gate and guard are at the bottom-left; the far south edge asks "leave the game?".
- "Gaargi" is a building and the officials' residence is off-limits. Grey areas on the sketch are not enterable.
- The circle near the administration block is walkable ground.
- Players can pass through each other (no player collisions).
- The free hosting tier may cold-start the server; the first load can take up to a minute.
- The map is a rough placeholder from a hand sketch; proportions will be adjusted.

## Testing

Vitest covers shared logic (map validation, collision, content rules, asset license list) and the server (health, headers). End-to-end and accessibility checks are planned in T7/T8.

## Roadmap

- **T2** Join screen and walking (keyboard + touch joystick), cycles, HBTU guards, quit card, big map
- **T3** Google login and posts (events, tips, easter eggs) pinned on the map
- **T4** Moderation: filter, rate limits, reports, expiry
- **T5** Gate Guard AI with no-data flow and "Help us add it"
- **T6** Multiplayer presence and emotes
- **T7** Audio with captions, accessibility settings, list mode
- **T8** PWA, deploy, final audit
- **Future** Missions and tasks, more NPCs, in-game announcements, more campuses
