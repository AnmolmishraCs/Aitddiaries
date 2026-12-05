# Spec · UI Design

## 1. Design language

**"Pixel campus meets Reddit."** A cozy 16-bit top-down world, wrapped in dark, card-style UI with a Reddit-orange accent and Gen-Z microcopy.

- World: pixel art, integer scaling (`pixelArt: true`, no smoothing), base tile 16 px, camera zoom 2–3× (integer only).
- UI: dark rounded cards (radius 12 px), 2 px borders, flat shadows, chunky buttons. Posts look like mini Reddit posts: **flair chip** (type), title, body, score, zone.
- Tone: playful in flavor text, plain in controls (Login, Report, Settings). Slang never replaces important labels.

## 2. Color palette

| Token            | Hex       | Use                                                  |
| ---------------- | --------- | ---------------------------------------------------- |
| `--ink`          | `#14151F` | App background                                       |
| `--panel`        | `#1F2133` | Cards                                                |
| `--panel-raised` | `#2B2E47` | Hover/raised                                         |
| `--border`       | `#3C4066` | Borders                                              |
| `--text`         | `#F4F1E8` | Primary text                                         |
| `--muted`        | `#A9ADC6` | Secondary text                                       |
| `--accent`       | `#FF4500` | Primary buttons, focus accents (Reddit-style orange) |
| `--accent-press` | `#CC3700` | Pressed                                              |
| `--event`        | `#4FA3FF` | Event flair/pin                                      |
| `--tip`          | `#FFD23F` | Tip flair/pin                                        |
| `--egg`          | `#B07CFF` | Easter egg flair/pin                                 |
| `--ok`           | `#5BD96B` | Success                                              |
| `--danger`       | `#FF5C7A` | Errors, report                                       |
| `--restricted`   | `#6B6F85` | Restricted-area hints                                |

World hints (take from the asset pack): grass `#8ED45A / #5FB83F / #2F8F3A`, path sand `#D9C7A0`.
**High-contrast theme:** bg `#000`, text `#FFF`, accent/focus `#FFFF00`, borders `#FFF` 2 px, no translucency.
**Rules:** text contrast ≥ 4.5:1 (verify with a checker); **never use color alone**: pins and flairs also differ by shape + label (Event ◆, Tip ●, Egg ★).

## 3. Typography

- **Headings/labels (short only):** a pixel font (OFL-licensed, self-hosted woff2 subset, e.g. Pixelify Sans or Press Start 2P).
- **Body/dialogue/posts:** Atkinson Hyperlegible (OFL, self-hosted) with system-ui fallback.
- Base 16 px; text-size setting scales 100/125/150%. Line-height 1.5. Never set long text in the pixel font.

## 4. Screens & flow

```
Home → [Play] → Join (nickname + avatar) → Game
        ↘ [Fullscreen]   ↘ Guest (single-player, read-only)
        ↘ [Sign in with Google]
```

1. **Home:** title, Play, Sign in with Google, Continue as guest, **Fullscreen** button, short "how to play". iOS hint: "Add to Home Screen for fullscreen".
2. **Join:** flat screen with a nickname field (filtered), 4–6 avatar cards (selectable by keyboard/touch), Join button. Guests skip the nickname and get "Guest".
3. **Game:** canvas + DOM HUD.
4. **Rotate screen:** shown in portrait: "Turn your phone sideways to play."
5. **Quit card:** modal when the player reaches the south edge: "Leaving already?" **[Stay] [Quit]**.

## 5. HUD & controls

**Touch (landscape):** joystick bottom-left (default 120 px, size slider, left/right-handed swap); right side: **A = Interact** (large, ≥ 64 px) and **B = Menu**. All targets ≥ 48 px with ≥ 8 px gaps. Safe-area insets respected.
**Keyboard:** WASD/arrows move · **E / Enter** interact · **M** big map · **Esc** menu / close · **Tab** moves focus in DOM UI.
**Top bar:** nickname, zone name chip, connection badge ("reconnecting…"), menu button.
**Contextual prompt:** floating "A · Talk to Guard" when near an interactable.
**Menu:** Map · Posts (list mode) · Settings · Help us add info · Sign out/Leave.

## 6. Core components

- **Convo box:** NPC name + portrait, typewriter text (instant if reduced motion), input/choices, close with Esc/B. ARIA `role="dialog"`, live region for new lines, focus trapped.
- **Captions bar:** bottom-center, max 2 lines, 2 s debounce, only for meaningful sounds. Separate from the convo box.
- **Post card:** flair chip · title · body · zone · time · ▲ score · Report. Pin tap/interact opens it.
- **Post composer:** type picker, title, body (280 counter), date/time for events, Post button; disabled for guests with a "Sign in to post" prompt.
- **Oopsie card (no-data):** big headline, one line, **Help us add it** button.
- **Big map overlay:** full-screen map image with "you are here" dot, pins by type, close button.
- **Emote wheel:** 👋 😂 🔥 ❤️ (keyboard 1–4).
- **Toasts:** non-blocking, `aria-live="polite"`.

## 7. Microcopy (all strings live in `content/copy.json`)

| Where                                                                                                                               | Copy                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| No data (title)                                                                                                                     | "Oopsie, we got nothing here yet 🫠"                                                 |
| No data (body)                                                                                                                      | "Nobody's dropped info on this spot. Wanna be the main character and add it?"        |
| No-data button                                                                                                                      | "Help us add it"                                                                     |
| Guard doesn't know                                                                                                                  | "Bro, even I don't know that one. Try the admin block, or tell us so we can add it." |
| HBTU guards                                                                                                                         | "Oye! Not this way. Go touch grass. The campus kind."                                |
| Quit card                                                                                                                           | "Leaving already? The campus will miss you."                                         |
| Empty posts                                                                                                                         | "It's quiet… too quiet. Be the first to post."                                       |
| Post sent                                                                                                                           | "Posted. Touch grass while it goes viral."                                           |
| Connection lost                                                                                                                     | "Lost connection. Playing solo for now."                                             |
| Guidelines: light slang, no slurs/politics, emoji sparingly and decorative (with `aria-hidden` or text alternative), keep it short. |

## 8. Audio & captions

Synthesized WebAudio sfx only (step, UI click, bell, post pop, cycle ring). No voice. Master mute + volume. Every sfx key maps to a caption in `captions.json`. Audio starts only after a user gesture.

## 9. Accessibility checklist (acceptance baseline)

- All non-canvas UI is DOM with semantic roles, labels, visible focus rings (3 px accent).
- Everything usable by keyboard-only and touch-only.
- **List mode:** the map's posts and places as a plain text list (screen-reader friendly alternative to the canvas).
- Settings: high contrast, reduced motion (disables screen shake/typewriter/parallax), text size, captions on by default.
- `lang` attribute set; the guard's reply language noted for screen readers.
- Automated axe check in e2e; manual keyboard walkthrough in README.
