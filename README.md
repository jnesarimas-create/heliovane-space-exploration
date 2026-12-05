# HELIOVANE — Celestial Astrolabe Space & Surface Core Expedition

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jnesarimas-create/heliovane-space-exploration/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jnesarimas-create/heliovane-space-exploration/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Fly the survey clipper **Vane-04** and drive the core-drill rover **Gimble-2** across a
three-ring astrolabe sector: **10 worlds, 5 biomes, 18 sites** to chart before the solar
flare clock runs out. Built for the [make.fun](https://make.fun) bounty
**best-space-exploration-game-20261204-1200** — "Make the best space exploration game".

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server).
No network, no build step, no assets — all art is procedural canvas, all sound is
synthesised Web Audio.

| Control | Action |
| --- | --- |
| WASD / arrows | Thrust (inertial, with gravity assist) |
| Mouse hold | Steer toward the cursor |
| Right-click | Fire a scan ring — discover worlds and anomaly sites |
| Tab / M | Astrolabe chart — pick the direct burn or the slipstream detour |
| E | Land at a nearby world / lift off from the surface |
| A / D | Drive the rover along the ridge |
| Space | Drill at a fork node |

## The loop

**Fly & slingshot** — inertial thrust, a live trajectory preview with fuel burn and
cycle ETA, and a gravity assist off the ringed ochre giant Auric. **Scan & unlock** —
each discovery changes the next move: the Cryo Plume grants Orbital Skim Refuel
(+35 FUEL), the Prism Monolith opens the Slipstream Corridor (−60% FUEL), the Mantle
Sample unlocks Core Drill Mk.II, and the Pulsar Cipher extends the scanner (+55%
radius). **Chart** — the three-ring astrolabe prices the direct vermilion burn
against the golden slipstream detour under the flare clock. **Land & drill** — the
surface is a 2.5D branching ridge diorama: the safe Shallow Shelf (−8 PWR) or the
high-yield Deep Fissure Vault (−20 PWR, needs Drill Mk.II). Bank DATA, chart all
10 worlds, and lock the Outer Core signal.

## Determinism

The whole simulation runs on a seeded Mulberry32 PRNG (seed 42) at a fixed
1/60s timestep — zero `Math.random()`, zero wall-clock reads in sim or render.
Screenshots are staged from the real game via `?shot=<name>&seed=42` and are
byte-identical across runs of `main.ts`.

## Layout

```
game/
  index.html            page (module script, no network refs)
  src/
    main.js             loop, mode transitions, ?shot= hook
    sector.js           seeded sector: 3 rings, 10 worlds, 5 biomes, 18 sites
    flight.js           inertial thrust, gravity assist, trajectory preview
    scanner.js          scan ring, discovery, tech unlocks
    surface.js          rover diorama: fork, drill, PWR / O2 budgets
    logbook.js          docked Discovery Log (game-clock timestamps)
    render-space.js     flight view: stars, worlds, Vane-04, scan ring
    render-chart.js     astrolabe chart with priced routes
    render-surface.js   2.5D ridge diorama: lander, rover, fork signs
    hud.js              identical instrument frame in every mode
    audio.js            procedural Web Audio, zero assets
    input.js            keyboard + mouse
    shots.js            deterministic shot staging (seed 42, fixed dt)
    config.js           palette + balance (imported last)
main.ts                 hand-in program: sorted copy + buildDossier
vendor/makefun-game.ts  kit library, byte-for-byte unchanged
screenshots/           4 real renders of the game's own code (1280×720)
```

## License

MIT — see [LICENSE](LICENSE).
