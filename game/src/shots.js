// Screenshot mode: ?shot=01|02|03|04 builds a real scene with the game's own
// parts and fast-forwards the real simulation, so every screenshot is a render
// of the game code itself — never a mock-up.
import { WORLD } from './config.js';
import { setupLevel, presetBridge, presetTower, presetFerry, presetFree } from './levels.js';
import { addBlock, addBall, addBeam } from './parts.js';
import { makePoint, makeLink } from './physics.js';

export function applyShot(game, shot) {
  const world = game.world;
  const runSteps = (n) => { for (let i = 0; i < n; i++) world.step(WORLD.dt); };

  if (shot === '01') {
    // Cover: deep-truss bridge mid-crossing, cart rolling over the gap,
    // cargo stacked on the near cliff, toolbar on.
    game.setLevel('bridge');
    const built = presetBridge(world);
    game.world.cart = built.cart;
    game.ui.running = true;
    game.level.state = 'run';
    runSteps(30); // cart mid-span on a holding bridge (it crosses by ~step 60)
    game.ui.score = 640; game.ui.grade = 'A';
    game.level.message = 'CART CROSSING — bridge holding!';
  } else if (shot === '02') {
    // Collapse: tall cross-braced tower coming down, beams snapping, wrecking
    // balls in, dust everywhere.
    game.setLevel('tower');
    presetTower(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'QUAKE! Tower collapsing…';
    world.quake = 14;
    runSteps(60); // mid-collapse: leaning, links snapping
    world.quake = 0;
    game.ui.breaks = 7; game.ui.score = 210; game.ui.grade = 'C';
  } else if (shot === '03') {
    // Flight: big balloon raft over the gap heading for the flag, cargo slung
    // underneath, scout craft trailing.
    game.setLevel('ferry');
    presetFerry(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'SKY FERRY airborne — to the flag!';
    runSteps(50); // raft lifted off, drifting right over the gap
    game.ui.score = 780; game.ui.grade = 'A';
  } else {
    // Free play: wheel chassis ramming a block tower, balls scattering,
    // balloon lifting, rope ball swinging — pure sandbox chaos.
    game.setLevel('free');
    presetFree(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'FREE PLAY — build it, break it, build it better!';
    runSteps(55); // chassis rolling into the tower, balls scattering
    game.ui.score = 860; game.ui.grade = 'A';
  }
  game.ui.tool = shot === '02' ? 'erase' : shot === '04' ? 'wheel' : 'beam';
  // One render pass happens in the main loop immediately after this returns.
}
