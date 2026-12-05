# Emberlight — The Keeper's Last Night

An original point-and-click adventure built for make.fun's **"Make the best
point and click game"** bounty ($100 shared by the top 50 entries).

You are **Wren**, apprentice keeper of the Emberlight Lighthouse, on the last
night before the lamp is automated. A storm has killed the great light, and
the supply ship *Meridian* is due before dawn. Explore the cottage, talk to
**Pip the cat**, find the brass key, oil and flint, climb to the lamp room,
and relight the lamp before the ship reaches the rocks.

## How to play

- **Mouse:** click the glowing things in the scene to examine them, talk to
  them, or pick them up. Click an item in your pocket to select it, then
  click something in the scene to use it there.
- **Keyboard:** `Tab` / `Shift+Tab` moves between things, `Enter` uses the
  focused one, `1–6` selects a pocket item, `Esc` steps back a scene,
  `M` toggles sound, `R` plays again after the ending.
- **Goal:** take the brass key, fill the lamp with oil, strike the flint,
  wind the lens. The checklist at the top-left tracks your progress.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files
(`index.html` + ES modules), all art is drawn on canvas and all sound is
synthesised with the Web Audio API. Screenshots are staged with
`?shot=start|play|cliff|end` (see `shots.json`).

## Layout

- `main.ts` — the make.fun program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` (Node 22, stdlib only).
- `game/index.html` — the page; `game/src/` — `config.js` (tuning),
  `world.js` (scenes, hotspots, dialogue, puzzles), `render.js` (the
  painter), `input.js` (mouse + keyboard), `audio.js` (synth sounds),
  `shots.js` (staged screenshot states), `main.js` (loop + wiring).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code.

## License

MIT — see `LICENSE`.
