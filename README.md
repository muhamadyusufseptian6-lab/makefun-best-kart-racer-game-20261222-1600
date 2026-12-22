# 🏮 LANTERN GP — brake late, drift the lanterns awake

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/muhamadyusufseptian6-lab/makefun-best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/muhamadyusufseptian6-lab/makefun-best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**8 karts · 3 circuits · 3 laps · 6 items · 24 named corners · dirt shortcuts · 1 last-lap storm of light**

A complete kart racer that plays offline in a desktop browser from its own
static files. You start fourth on the grid under a chequered lantern arch,
brake late into corners with names — Paper Pier, Harbour Hairpin, Last
Lantern — and drift until the sparks turn orange, then let go for the
mini-turbo. Item boxes deal six items, kinder the further back you run:
chili rocket, bubble shield, spark magnet, thunder bell, oil slick, star
lantern. Lantern sparks raise your top speed, orange pads boost, dirt
shortcuts only pay when boosted, and on the final lap every lantern on the
harbour lights at once. Cross the arch first.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # then open http://localhost:8080
```

- **W / ↑** drive · **S / ↓** brake · **A D / ← →** steer (the mouse steers too)
- **SHIFT** hold through a bend to drift — blue spark, orange spark, release for the mini-turbo
- **SPACE / click** use your item · **ENTER** start · **R** rematch
- Pick Lantern Bay, Bamboo Hollow, or Volcano Market on the menu cards.

## How it is built

No libraries, no network, no build step: canvas 2D and WebAudio synthesis
only, fixed-step physics, deterministic seeds. The source is split by job:

- `game/src/config.js` — circuits, racers, items, tuning
- `game/src/track.js` — building a circuit and projecting the world
- `game/src/race.js` — karts, drift, items, rival brains, laps
- `game/src/render.js` — sky, road, lanterns, item boxes, the arch
- `game/src/render-karts.js` — drawing a kart from canvas shapes
- `game/src/hud.js` — lap, place, standings, minimap, menu, podium
- `game/src/input.js` · `game/src/audio.js` · `game/src/shots.js` · `game/src/main.js`

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory — `MAKEFUN_OUTPUT_DIR` outside the
grader — and writes `dossier.json` with the vendored kit library.

## License

MIT — see `LICENSE`.

---

Built for [make.fun](https://make.fun) · join with referral `515temp1`:
https://make.fun/?ref=515temp1
