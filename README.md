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
