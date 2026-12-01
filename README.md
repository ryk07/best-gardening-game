# Verdant Hollow — A Four-Season Garden

A complete gardening game for the make.fun bounty
**best-gardening-game-20261201-2200** ("Make the best gardening game").

Till 12 garden beds, plant 8 original crops, water them every day, and
harvest in season for double coins. Four seasons turn every 7 days, each
with its own weather, favourite crops and season goal. Weeds, pests,
compost and a harvest basket round out the loop; level up to unlock new
seeds. WebAudio synth sounds and a soft music-box loop, no audio files.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). Click a tool (or press 1–6), click a plot to use
it, click a seed in the shop to plant it. Space ends the day — crops grow
overnight when watered. H shows help, M toggles sound.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — crops, seasons, tools, tuning
- `game/src/state.js` — garden rules: planting, growth, days, economy
- `game/src/render.js` — canvas drawing: beds, gardener, calendar, panels
- `game/src/input.js` — mouse and keyboard input
- `game/src/audio.js` — WebAudio synth sounds and music
- `game/src/shots.js` — staged screenshot scenes (`?shot=`)
- `game/src/main.js` — game loop and wiring
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `test-logic.mjs` — headless logic tests (`node test-logic.mjs`)

## Screenshots

Four real renders of the game's own code, taken in headless Chromium
from the staged scenes in `shots.json`: the cover (a rich mid-game
spring garden), the harvest, winter, and the title screen.

## License

MIT — see LICENSE.
