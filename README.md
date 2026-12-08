# ☄ EMBERKICK: Comet Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/imammustofahh-source/emberkick-comet-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/imammustofahh-source/emberkick-comet-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Every pass charges the Ember Meter — a full meter turns your next shot into a flaming Comet Shot.**

An original browser soccer game built for the make.fun "Make the best soccer game" bounty
(`best-soccer-game-20261207-1600`). Static files, no network, keyboard + mouse.

## Spec

- 16 original clubs × 16 named players with roles and ratings = **256 players**
- 12 original stadiums × 3 kickoff conditions = **36 match settings** (8 weathers: clear night,
  golden dusk, rain, storm, snow, ember ash, harbor fog, heatwave)
- **10 formations**, 6 tactic presets, 4 difficulties, 3 match lengths
- **6 modes**: Quick Match, 16-club Comet Cup bracket, 15-round Season (120 matches, full table),
  Penalty Shootout, 12 Training Drills, Golden Goal
- **60 tracked challenges/medals** with a persistent medal wall
- Live match engine: passing chains, pressing AI, stamina, fouls, yellow/red cards, offside-lite,
  substitutions, corners/throws/goal kicks, keeper saves, post deflections, commentary feed,
  match stats, highlights, replay ghosts, crowd that erupts on goals, synthesized sound

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome.

Controls: **WASD/arrows** move · **X** or click a teammate pass · **C** through ball ·
**SPACE** or click the goal shoot (Comet Shot at 100% meter) · **SHIFT** sprint ·
**E** tackle/press · **Q** switch player · **T** tactic · **B** substitution ·
**R** replay · **P** pause · **M** mute · **ESC** menu.
Penalty shootout: mouse/arrows aim, click/SPACE shoot, arrows dive.

Screenshot presets (deterministic): `game/index.html?shot=cover|attack|goal|result&seed=7`

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).

## Layout

- `game/index.html` + `game/style.css` — stage
- `game/src/clubs-and-squads-data.js` — 16 clubs, 256 players
- `game/src/stadiums-weather-formations-data.js` — 12 stadiums, 8 weathers, 10 formations, modes
- `game/src/challenges-medals-drills-data.js` — 60 medals, 12 drills, profile
- `game/src/commentary-lines.js` — live commentary pools
- `game/src/sound-synth.js` — original WebAudio sound, no audio files
- `game/src/match-engine.js` — players, ball, Ember Meter, AI, penalties, cup/season
- `game/src/pitch-and-crowd-render.js` — pitch, crowd, weather, figures, ball
- `game/src/hud-scoreboard-render.js` — scoreboard, clock, meter, stats, commentary, radar
- `game/src/screens-menu-tactics-bracket.js` — menu, clubs, tactics, bracket, table, drills
- `game/src/main-game-loop-input.js` — loop, input, progression, screenshot presets

## License

MIT — see `LICENSE`. All clubs, players, stadiums, art and sounds are original.
