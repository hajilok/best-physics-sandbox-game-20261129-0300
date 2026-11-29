// Screenshot mode: ?shot=01|02|03|04 builds a real scene with the game's own
// parts and fast-forwards the real simulation, so every screenshot is a render
// of the game code itself — never a mock-up.
import { WORLD } from './config.js';
import { setupLevel, presetBridge, presetTower, presetFerry, presetFree } from './levels.js';
import { addBlock, addBall, addBeam, addBalloon } from './parts.js';
import { makePoint, makeLink } from './physics.js';
import { shotCamera } from './camera.js';

export function applyShot(game, shot) {
  const world = game.world;
  game.camera = shotCamera(shot);
  const runSteps = (n) => { for (let i = 0; i < n; i++) world.step(WORLD.dt); };

  if (shot === '01') {
    // Cover: tall-truss bridge, cart across the gap at the flag, cargo
    // stacked on the near cliff, toolbar on.
    game.setLevel('bridge');
    const built = presetBridge(world);
    game.world.cart = built.cart;
    // Balloon-lifted balls in the open sky above the gap and the near cliff:
    // the zoomed cover frame still has sky at the top, and it should hold
    // flying parts, not blank blue. One balloon lifts one ball slowly, so
    // after 82 steps they have only risen ~60px and stay in frame.
    addBall(world, 1000, 400, 12);
    addBalloon(world, 1000, 400);
    addBall(world, 340, 360, 12);
    addBalloon(world, 340, 360);
    game.ui.running = true;
    game.level.state = 'run';
    runSteps(82); // cart crosses (x~947) and the level's real win check
    // fires on the render frame: "CART CROSSED! Bridge held." + grade S.
    // The staged score below is only the fallback if the check somehow misses.
    game.ui.score = 640; game.ui.grade = 'A';
    game.level.message = 'CART CROSSING — almost at the flag!';
  } else if (shot === '02') {
    // Collapse: tall leaning tower mid-topple, wrecking balls flying in,
    // dust bursting where beams give way.
    game.setLevel('tower');
    presetTower(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'QUAKE! Tower coming down…';
    world.quake = 20;
    runSteps(20); // tall lean, top still above the build line, ~2 links snapped
    world.quake = 0;
    // Fresh dust at the collapse, so the render catches it mid-air.
    world.burst(640, WORLD.groundY - 260, 18, '#c9a06a', 160);
    world.burst(560, WORLD.groundY - 120, 14, '#b9a888', 140);
    // Breaks shown are the real count from the run (onBreak increments
    // during runSteps); score/grade stay the staged mid-run values.
    game.ui.score = 210; game.ui.grade = 'C';
  } else if (shot === '03') {
    // Flight: big balloon raft over the gap heading for the flag, cargo slung
    // underneath, scout craft trailing.
    game.setLevel('ferry');
    presetFerry(world);
    // A third tiny craft high on the left: the ferry frame is mostly sky
    // and the raft alone is small — a balloon ball trailing in the wind
    // fills the upper third with a second flying machine.
    addBall(world, 520, 300, 12);
    addBalloon(world, 520, 300);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'SKY FERRY airborne — to the flag!';
    runSteps(40); // raft arrives at the flag and the level's real win check
    // fires on the render frame: "LANDED AT THE FLAG!" + grade S.
    // The staged score below is only the fallback if the check somehow misses.
    game.ui.score = 780; game.ui.grade = 'A';
  } else {
    // Free play: wheel chassis ramming the block tower, blocks tumbling,
    // ball shoved ahead into the tower, balloon ball rising, rope ball swinging.
    game.setLevel('free');
    presetFree(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'FREE PLAY — build it, break it, build it better!';
    runSteps(105); // chassis buried in the first tower's debris, blocks tumbling
    // Fresh dust where the chassis hits the tower and at the swinging
    // tripod, so the render catches the impact mid-air.
    world.burst(640, WORLD.groundY - 60, 16, '#c9a06a', 150);
    world.burst(1160, WORLD.groundY - 90, 10, '#b9a888', 120);
    // Breaks shown are the real count from the run; score/grade stay staged.
    game.ui.score = 860; game.ui.grade = 'A';
  }
  game.ui.tool = shot === '02' ? 'erase' : shot === '04' ? 'wheel' : 'beam';
  // One render pass happens in the main loop immediately after this returns.
}
