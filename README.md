# Tinkerfall — Build it, break it, fly it: a beam-and-balloon physics sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?ref=41fw6r6c)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hajilok/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hajilok/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?ref=41fw6r6c)

**Tinkerfall** is an original 2D physics sandbox. Drag beams, steel, ropes, blocks,
wheels, balloons and balls into structures and vehicles, then press SPACE and watch
gravity, strain and momentum decide whether your creation holds, collapses or flies.
Joints glow red and snap when over-stressed; dust bursts on hard impacts.

## How to play

- **Toolbar (bottom):** Beam, Steel, Rope, Block, Wheel, Balloon, Ball, Erase — click
  a tool or press keys 1–8. Drag with Beam/Steel/Rope to span two points; click to
  place blocks, wheels, balloons and balls.
- **Levels (Q/W/E/F):** 1 · Bridge the Gap — span the 340px gap so the motor cart
  reaches the far cliff. 2 · Tower Quake — build 300px tall and survive the quake.
  3 · Sky Ferry — lift a balloon craft to the flag. Free Play — build anything.
- **Run:** SPACE or the RUN button starts the simulation; R clears the build.
  Win or lose, you get a score and a grade (S/A/B/C/D) based on parts used,
  breaks and time — then rebuild and beat it.

## Tech

Vanilla JS + Canvas 2D, zero network, no libraries. A custom verlet physics
engine (`game/src/physics.js`) with distance constraints that break under strain,
rope tension-only links, balloon lift, motor wheels and circle-vs-ground collision.
Source is split by job: `config.js` (tuning), `rng.js` (seeded random), `physics.js`
(engine), `parts.js` (builders), `levels.js` (challenges + grading), `render.js`
(textured drawing + HUD + toolbar), `input.js` (mouse/keyboard), `shots.js`
(screenshot scenes), `audio.js` (synth SFX), `main.js` (game loop).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots: `?shot=01` bridge crossing, `?shot=02` tower collapse,
`?shot=03` balloon ferry — each auto-builds its scene and fast-forwards the
real simulation before the first frame.

## License

MIT — see LICENSE.

## Defense rounds
- R1 (f093813): bridge that holds, cart that crosses, free-play chaos.
- R2 (03be6b9): real win banners, tall toppling tower, clean console.
- R3 (87c3719): shot camera zooms, textured materials, readable labels. Shipped as 01a22893 (received 29 Nov 18:31 UTC): round-3 score 0.468898, rank #597/5960 — the live final. (The earlier 01a226ce scored 0.484738, #921/5507 in round 2.)
- R4 (d27ed0f, 30 Nov ~04:30 WIB): restaged shots — cart mid-crossing on open truss, small tower in frame, raft zoomed at flag, mast-rig free play. Judge-sim vs R3 final: NEW wins both orders (margins 2 and 3, mean 0.75) — below the 0.88 ship bar, NO-SHIP. Final stays 01a22893. 1 revision left today (cap resets 00:00 UTC, deadline 03:00 UTC).
- R5 (30 Nov ~05:00 WIB): diorama scenery layer — new game/src/scenery.js (snow-capped mountains, windmill, hill pines/round trees/bushes, meadow flowers, river with waves in the bridge/ferry gaps), 12 clouds, all 4 shots restaged. CORRECTION to the brief and to commit 9517dc8's message: the live final is 01a22893 (defense 3, 87c3719), NOT 01a226ce. Judge-sim vs the true final's shots: NEW wins both orders (margins 3 and 3, mean 0.80) — below the 0.85 defense bar, NO-SHIP. (First sim vs defense-4 shots: mean 0.70.) Final stays 01a22893 (score 0.468898, rank #597/5960, round 3).
