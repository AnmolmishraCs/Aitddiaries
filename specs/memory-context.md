# Spec · Memory & Context

Covers (A) what the app and the guard agent remember at runtime, and (B) how coding agents keep context across sessions.

## A. Runtime memory

### A1. Client state (in memory unless noted)

| State                                                                                          | Lifetime    | Storage                               |
| ---------------------------------------------------------------------------------------------- | ----------- | ------------------------------------- |
| Session: uid, nickname, avatarId, token                                                        | tab session | memory (token never persisted)        |
| Player: x, y, dir, riding, zoneId                                                              | live        | memory; last position saved on exit   |
| Settings: mute, volume, captions, high contrast, reduced motion, text size, joystick size/side | persistent  | `localStorage` key `aitd.settings.v1` |
| Seen-state: visited zones, found easter eggs (local)                                           | persistent  | `localStorage` key `aitd.progress.v1` |
| Posts cache (last 50)                                                                          | persistent  | `localStorage`, read-only fallback    |
| Remote players                                                                                 | live        | memory (interpolation buffer)         |

Every `localStorage` read is wrapped in try/catch and schema-validated. On failure, fall back to defaults. Versioned keys allow migration.
**Never stored client-side:** tokens, other users' info beyond the current room.

### A2. Server state

- **Rooms/presence:** in memory only, rebuilt on restart.
- **Rate-limit counters:** in memory (per uid + IP) with sliding windows.
- **Guard cache:** in-memory LRU (200 entries, 10 min TTL).
- **Persistent:** only Firestore collections in `data-sync.md`.

### A3. Guard agent memory

- **Short-term (per conversation):** last **6 turns** (user + guard), sent by the client in `ctx.history` and re-validated by the server (length caps, roles whitelisted). The server does not store chat logs.
- **Long-term:** **none in v1.** The guard does not remember users across sessions (privacy and simplicity). Future: opt-in "regular visitor" greetings.
- **Knowledge:** not memory but grounded retrieval, via the tools in `agents-tools.md`.

### A4. Context assembly for each guard call (token budget ≈ 2.5k in)

Order and caps:

1. **System prompt** (persona, grounding rule, safety): fixed, ~400 tokens.
2. **Player context** (server-built from validated ctx): `zoneId/name`, local time of day (server clock, Asia/Kolkata), is-weekend, number of active events in this zone, login state, preferred language guess.
3. **Tool definitions.**
4. **History:** last 6 turns, each ≤ 300 chars.
5. **Current message.**
   Tool results are injected as function responses (≤5 entries, summaries ≤ 400 chars each).
   If over budget: drop oldest history first, never the system prompt.

### A5. Privacy rules

- Show only nickname + avatar to others. No emails/real names ever leave the server.
- Posts store `authorUid` for moderation, but the public API returns only `authorNick`.
- People in `college-info` require `consent: true`; entries can be removed by deleting the JSON entry.
- Users can delete their own posts (stretch).

## B. Development memory (for coding agents)

- `state.md` is the single ledger: ticket status, decisions, open questions, session log.
- `AGENTS.md` defines how a session starts and ends.
- `plan.md` lists, per ticket, the exact spec files to read. Agents should not read more than needed.
- Decisions that change a spec update **that spec file** and add a line in `state.md → Decisions`.
