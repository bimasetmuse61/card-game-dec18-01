# UNDERCURRENT

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/bimasetmuse61/card-game-dec18-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bimasetmuse61/card-game-dec18-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

**Every card you play floods back into the enemy's hand two turns later, +2
stronger — unless you anchor it with a combo.**

A complete original card game for desktop Chrome: static files under `game/`,
no build step, no network requests, keyboard + mouse.

## How to play

- Open `game/index.html` in Chrome (or serve the folder: `node serve.ts`).
- Click cards (or press 1–7) to play them for ink; Space/Enter ends the turn.
- **The undercurrent:** a lone card you play drifts for 2 turns, then returns
  as the foe's face-up intent at +2 value, marked YOUR CARD, RETURNED.
- **Anchor combos** sink their cards forever: SURGE (2 of a suit), TEMPEST
  (3 of a suit), CASCADE (3 in a run), ECHO (pair of equal values).
- The foe's intent is always visible; play the suit that beats it
  (Ember → Thorn → Star → Tide → Ember) to halve its strike.
- Ember burns, Tide shields, Thorn reflects, Star draws.
- Survive 9 rounds; bosses close rounds 3, 6 and 9. Draft a card after
  every win.

480 procedurally named cards (4 suits × 12 values × 10 epithets), 36 foes
(27 regular + 9 bosses), synthesised WebAudio sound and sea ambient,
canvas particles, no external assets.

## Layout

- `game/js/data-cards.js`, `data-foes.js` — suits, card pool, foes, bosses
- `game/js/deck.js`, `combos.js`, `ai.js` — deck/draft, anchor combos, foe intent
- `game/js/engine.js` — turn engine and the undercurrent rule
- `game/js/render.js`, `effects.js`, `audio.js`, `main.js` — table, particles, sound, input
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored kit library

MIT licensed. Original names, art (CSS/SVG) and sounds (WebAudio synthesis).
