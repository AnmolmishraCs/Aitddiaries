# 00 · Overview, Constraints & Architecture

> Working title: **AITD Diaries**. Base campus: Dr. Ambedkar Institute of Technology for Divyangjan, Kanpur.
> "Divyangjan" is part of the college name. The app is for **all students**, with solid accessibility as a quality bar.

## 1. Vision

A 2D top-down pixel-art campus you walk around with friends. Spots on the map hold the unofficial stuff nobody keeps in one place: event info, tips, hidden easter eggs, and student-left notes. A gate guard NPC (AI) answers questions about the college using only verified data. Where data is missing, the game says so playfully and invites users to add it.

## 2. Hackathon alignment (PromptWars)

Vertical: **Build for the Future**. The design must show it is built to grow.

| Evaluation parameter               | How we address it                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Problem Statement Alignment (high) | Data-driven content, scalable rooms, missions placeholder, README roadmap                                |
| Code Quality (high)                | Monorepo, TypeScript strict, shared types/protocol, small modules, lint + format                         |
| Security (medium)                  | No secrets in repo, server-side keys, token verification, input validation, rate limits, CSP, moderation |
| Efficiency (medium)                | Tiny assets (<3 MB), delta sync, response cache for the guard, lazy loading                              |
| Testing (low)                      | Vitest unit/integration, Playwright smoke, mocked Gemini, protocol tests                                 |
| Accessibility (low)                | DOM-based UI, keyboard + touch, captions, high contrast, list mode, reduced motion                       |

Rules: public repo · single branch (`main`) · repo < 10 MB · max 2 submission attempts · README with vertical, approach/logic, how it works, assumptions.

## 3. Scope

**v1 (in):** Google login; guest single-player; walking + collisions; cycles (speed boost); posts (event / tip / easter egg) pinned to the map; moderation; guard NPC; scripted HBTU-road guards; multiplayer presence + emotes; sfx + captions; big map; PWA fullscreen landscape.
**Later (out, but architected for):** missions/tasks, more NPCs, in-game chat, voice/switch control, custom art, admin dashboard, more campuses.
**Non-goals:** combat, free-text player chat, real names/emails shown to others, native apps.

## 4. Constraints

- Browser only, landscape. Desktop (keyboard) and touch (joystick + buttons).
- Repo < 10 MB: total shipped assets target < 3 MB; no audio files (sfx are synthesized); fonts self-hosted woff2 subsets.
- Free-tier friendly hosting; the server may cold-start (README must say so).
- No real-person data in the app without `consent: true`.
- Unreliable campus Wi-Fi: single-player must work offline after first load.

## 5. Architecture

```
 Browser (Vite + TypeScript)
 ├─ Phaser 3 canvas  → world, sprites, camera, collisions
 ├─ DOM overlay      → HUD, menus, convo box, captions, post cards (accessible)
 └─ Firebase Auth    → Google sign-in → ID token
        │ HTTPS (REST)          │ WebSocket
        ▼                       ▼
 Node server (TypeScript) — one deployable service
 ├─ REST: posts, reports, guard/ask, suggestions
 ├─ WS: rooms, presence, emotes, live post events (source of truth)
 ├─ Guard agent → Gemini (key in env only) + tools over /content
 └─ Firestore (Admin SDK only; client rules = deny all)

 /content (JSON in repo): map, zones, college-info, npc dialogue, captions, copy
```

### Stack

| Layer       | Choice                         | Why                                                 |
| ----------- | ------------------------------ | --------------------------------------------------- |
| Game engine | Phaser 3                       | Tilemaps, collisions, camera, input built in        |
| Language    | TypeScript (strict)            | Shared types between client and server              |
| Build       | Vite                           | Fast dev, small bundles                             |
| Map         | Tiled JSON (`.tmj`)            | Fixed campus drawn once in Tiled and loaded as data |
| Server      | Node + Fastify + `ws`          | Small, fast, WebSocket-ready                        |
| Auth        | Firebase Auth (Google)         | Server verifies ID tokens                           |
| DB          | Firestore (server-only access) | No DB hosting needed; TTL support                   |
| AI          | Gemini (model name in env)     | Function calling for tools                          |
| Tests       | Vitest + Playwright            | Unit/integration + e2e smoke                        |
| PWA         | Web manifest + service worker  | Fullscreen/landscape on iOS via Add to Home Screen  |

### Repo layout

```
/client    Vite app (game + DOM UI)
/server    Fastify + ws + agent
/shared    types, protocol, constants, collision grid, profanity list
/content   map/, zones.json, college-info.json, npcs.json, captions.json, copy.json, ASSETS.md
/specs     these files
AGENTS.md  plan.md  state.md  README.md
```

## 6. Key decisions

1. **Authoritative Node server over WebSockets** (not Firebase RTDB): one place to validate movement and enforce rooms, and the same service hosts the Gemini proxy so keys never reach the browser.
2. **Client never touches the DB.** All reads and writes go through the server, so Firestore rules are deny-all.
3. **Spritesheets, not skeletal rigs.** Pixel-art characters use 4-direction walk-cycle sheets. Skeletal rigging (Spine/DragonBones) is out of scope.
4. **DOM overlay for UI** rather than drawing UI in canvas, for accessibility and testability.
5. **Players pass through each other.** No player-player collisions, which simplifies state.
6. **Everything content-like is data** (JSON), so adding a building, NPC or mission needs no code change.

## 7. Assumptions to confirm (also tracked in state.md)

- Spawn is at the **south canteen** (by Ambedkar hostel); the campus gate and guard are bottom-left; the far south edge triggers the "quit?" card.
- "gaargi" is a building name (restricted from inside). "Resident of officials" is officials' housing, fully restricted.
- Two canteens: north and south. The circle near the admin block is walkable "ground".
- Right-side touch buttons: **A = Interact** (also mount/dismount cycle), **B = Menu**.
