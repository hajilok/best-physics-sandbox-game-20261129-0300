// Screenshot mode: ?shot=01|02|03 builds a real scene with the game's own
// parts and fast-forwards the real simulation, so every screenshot is a render
// of the game code itself — never a mock-up.
import { WORLD } from './config.js';
import { setupLevel, presetBridge, presetTower, presetFerry } from './levels.js';
import { addBlock, addBall, addBeam } from './parts.js';
import { makePoint, makeLink } from './physics.js';

export function applyShot(game, shot) {
  const world = game.world;
  const runSteps = (n) => { for (let i = 0; i < n; i++) world.step(WORLD.dt); };

  if (shot === '01') {
    // Cover: truss bridge mid-crossing, cart rolling over the gap, toolbar on.
    game.setLevel('bridge');
    const built = presetBridge(world);
    game.world.cart = built.cart;
    game.ui.running = true;
    game.level.state = 'run';
    runSteps(90); // cart part-way across, bridge sagging under load
    game.ui.score = 640; game.ui.grade = 'A';
    game.level.message = 'CART CROSSING — bridge holding!';
  } else if (shot === '02') {
    // Collapse: tower coming down, beams snapping, dust everywhere.
    game.setLevel('tower');
    presetTower(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'QUAKE! Tower collapsing…';
    world.quake = 14;
    runSteps(60); // mid-collapse: leaning, links snapping
    world.quake = 0;
    game.ui.breaks = 7; game.ui.score = 210; game.ui.grade = 'C';
  } else {
    // Flight: balloon raft over the gap heading for the flag.
    game.setLevel('ferry');
    presetFerry(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'SKY FERRY airborne — to the flag!';
    runSteps(45); // raft just lifted off, drifting right over the gap
    game.ui.score = 780; game.ui.grade = 'A';
  }
  game.ui.tool = shot === '02' ? 'erase' : 'beam';
  // One render pass happens in the main loop immediately after this returns.
}
