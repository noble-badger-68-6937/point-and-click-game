# Emberlight — The Keeper's Last Night

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/noble-badger-68-6937/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/noble-badger-68-6937/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

An original point-and-click adventure for make.fun's **"Make the best
point and click game"** bounty ($100 shared by the top 50). You are
**Wren**, apprentice keeper of the **Emberlight Lighthouse**, on the last
night before the lamp is automated. A storm has killed the great light
and the supply ship **Meridian** is due before dawn. Relight the lamp.

## How to play

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

- **Click a glowing gold marker** — Wren walks there, then the hotspot acts.
- **Tab / Shift+Tab** cycles hotspots (the focused one gets a blue outline
  and a label); **Enter / Space** activates it.
- **Click a pocket slot** (or press **1–6**) to select an item; using a
  hotspot works if the needed item is selected **or** just held.
- **Esc** advances dialogue, or steps back to the cottage from the lamp
  room or the cliff. **M** toggles sound. **R** plays again after winning.

## The night's work

1. Take the **brass key** from its hook by the stair door.
2. Take the **oil can** from the shelf and the **flint striker** from the
   desk drawer. Pip the cat will point you at all three, and the keeper's
   logbook spells out the job: oil, a spark, and a winding.
3. Unlock the stair door, climb to the lamp room, pour the oil into the
   reservoir, strike the flint, and wind the lens.
4. Step out to the cliff path any time to check on the Meridian through
   the old spyglass — but the light is the thing that saves her.

Win by lighting the lamp **and** winding the lens. The dawn countdown is
flavour only; it never fails you.

## Layout

- `game/index.html` — the page (1280×720 canvas, aria-live status line).
- `game/src/config.js` — palette, geometry, items, objectives.
- `game/src/random.js` — seeded RNG (mulberry32) for rain, embers, stars.
- `game/src/audio.js` — synthesised Web Audio: no audio files.
- `game/src/world.js` — rules, scenes, hotspots, dialogue, puzzle chain.
- `game/src/render.js` — canvas drawing: scenes, Wren, Pip, HUD, overlays.
- `game/src/input.js` — mouse + keyboard.
- `game/src/shots.js` — the four staged screenshot scenes.
- `game/src/main.js` — boot, the fixed-step loop, `?shot=` staging and
  the `?selftest=1` scripted playthrough.
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/`
  to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json`.
- `serve.ts` — tiny static server for local play.
- `shots.json` — the four screenshots and their staging queries.
- `screenshots/` — 1-start, 2-play, 3-cliff, 4-end (1280×720 JPEG).

All names, art, sounds and music are original; nothing is borrowed from
any commercial game. MIT licensed — see `LICENSE`.
