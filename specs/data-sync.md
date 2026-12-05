# Spec · Data & Sync

## 1. Static content (in repo, `/content`)

All validated at build/test time with zod schemas from `/shared`.

| File                | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `map/campus.tmj`    | Tiled map. 16×16 tiles, start ~80×80. Layers below  |
| `zones.json`        | Zone id → name, type, info refs                     |
| `college-info.json` | Verified facts the guard may use                    |
| `npcs.json`         | NPC id, position, sprite, dialogue or agent binding |
| `captions.json`     | sound key → caption text                            |
| `copy.json`         | All user-facing microcopy (tone lives here)         |
| `ASSETS.md`         | Source URL, author, license per asset               |

**Tiled layers:** `ground` (visual) · `decor` (visual) · `collision` (tile property `solid=true`) · `zones` (rect objects with `zoneId`) · `interactables` (point objects: `guard`, `bigmap`, `cycle`, `stage`, `sign`, `egg`, `npc`) · `triggers` (rects: `block` for HBTU road, `exit` for south edge) · `spawn` (point).

**Zones (initial):** `spawn_south`, `canteen_south`, `ambedkar_hostel`, `gate_guard_post`, `cycle_stand`, `hostel_north`, `canteen_north`, `gaargi`, `biotech_chem`, `cse_new`, `admin_block`, `ground`, `stage`, `hbtu_road`, `officials_residence`.
Grey buildings are solid; zones inside them exist only as **doorstep** posting spots.

### college-info.json entry

```ts
{ id, kind: "person"|"office"|"place"|"faq", name, role?, zoneId?,
  summary,            // ≤ 400 chars, public-safe
  hours?, tags: string[],
  consent: boolean,   // required true for kind="person"
  source: string, verified: boolean, updatedAt: ISODate }
```

Rule: the guard may only use entries with `verified && (kind!="person" || consent)`.

## 2. Firestore collections (server access only)

```ts
users/{uid}:       { nickname, avatarId, createdAt, lastSeenAt, banned: boolean, postDay: "YYYY-MM-DD", postCountToday }
posts/{postId}:    { type: "event"|"tip"|"egg", title ≤60, body ≤280, zoneId, x, y,   // tile coords
                     authorUid, authorNick, createdAt, startsAt?, expiresAt,
                     status: "active"|"hidden"|"expired", reportCount, score }
reports/{id}:      { postId, reporterUid, reason, createdAt }     // unique per (postId, reporterUid)
suggestions/{id}:  { topic, zoneId?, text ≤300, uid, createdAt, status: "new"|"accepted"|"rejected" }
missions/{id}:     // PLACEHOLDER (v1 builds nothing; schema reserved)
```

**Expiry:** `expiresAt` defaults: event = `startsAt`+6h, tip = 30 days, egg = 90 days. Server sweep every 10 min sets `status="expired"`; Firestore TTL deletes later. Reads filter `status=="active"`.
**Limits:** 5 posts/user/day, 30 s cooldown, max 20 active posts per zone shown (sorted by `score` then recency).

## 3. REST API (JSON, `Authorization: Bearer <Firebase ID token>`)

| Method & path                 | Auth     | Purpose                                             |
| ----------------------------- | -------- | --------------------------------------------------- |
| `GET /health`                 | –        | liveness                                            |
| `GET /api/posts?zone=&since=` | optional | list active posts (guests allowed)                  |
| `POST /api/posts`             | required | create post (validate, filter, rate-limit)          |
| `POST /api/posts/:id/report`  | required | report; auto-hide at 3 distinct reports             |
| `POST /api/posts/:id/vote`    | required | upvote toggle (stretch)                             |
| `POST /api/guard/ask`         | required | `{message, ctx}` → `{reply, noData, suggestTopic?}` |
| `POST /api/suggestions`       | required | "Help us add it"                                    |
| `POST /api/me`                | required | create/update nickname + avatar                     |

Errors: `{ error: { code, message } }` with 400/401/403/429. All bodies validated by zod; unknown fields rejected.

## 4. WebSocket protocol (`/ws?room=auto`, first message must be `join`)

JSON, max 2 KB/message, versioned `v:1`.

**Client → Server**

- `join {token, nickname, avatarId}`
- `pos {seq, x, y, dir, anim, riding}`: sent at `POS_SEND_HZ` (default **5**, configurable 2–10) only while changed
- `emote {id}`: 1 per 2 s
- `ping {t}`

**Server → Client**

- `welcome {playerId, roomId, tickHz, players[]}`
- `state {t, players:[{id,x,y,dir,anim,riding}]}`: broadcast at `STATE_HZ` (default 5), deltas only
- `player_join {...}` · `player_leave {id}` · `emote {id, emoteId}`
- `post_new {post}` · `post_removed {postId}`
- `error {code}` · `pong {t}`

**Rooms:** cap 30 players; `join` auto-assigns the fullest non-full room, otherwise creates one. Room state is in memory (presence is ephemeral). Guests never connect.

**Server validation (source of truth):** position inside map bounds; tile not solid (shared collision grid); speed ≤ `MAX_SPEED × (riding ? 1.6 : 1) × 1.25` tolerance, otherwise snap back to the last valid position; ignore `pos` faster than 12 Hz; drop sockets that break limits twice.
**No player↔player collision.**

**Client smoothing:** keep ~200 ms interpolation buffer; lerp remote players between snapshots; local player is predicted (moves instantly) and reconciled only on server snap.

## 5. Offline / reconnect

- Boot never blocks on network. If WS or REST fails → single-player, with the "reconnecting…" badge.
- Reconnect with exponential backoff (1 s → 30 s max, jitter). Re-`join` and re-fetch posts since last timestamp.
- Last 50 fetched posts are cached in `localStorage` (read-only fallback).

## 6. Security rules for data

- Firestore rules: `allow read, write: if false` (Admin SDK bypasses).
- Server verifies the ID token on every protected REST call and on WS `join`.
- Text is stored raw and rendered with `textContent` only; never `innerHTML`.
- Secrets only via env: `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`, `ADMIN_UIDS`, `ALLOWED_ORIGINS`. `.env.example` committed; `.env` ignored.
