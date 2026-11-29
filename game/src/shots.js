// Screenshot mode: ?shot=01|02|03|04 builds a real scene with the game's own
// parts and fast-forwards the real simulation, so every screenshot is a render
// of the game code itself — never a mock-up.
import { WORLD } from './config.js';
import { setupLevel, presetBridge, presetTower, presetFerry, presetFree } from './levels.js';
import { shotCamera } from './camera.js';

export function applyShot(game, shot) {
  const world = game.world;
  game.camera = shotCamera(shot);
  const runSteps = (n) => { for (let i = 0; i < n; i++) world.step(WORLD.dt); };

  if (shot === '01') {
    // Cover: tall-truss bridge, cart MID-CROSSING (not already won), cargo
    // stacked on the near cliff, toolbar on. No stray balloons: the sky
    // above the gap stays clean so the bridge and the cart carry the frame.
    game.setLevel('bridge');
    const built = presetBridge(world);
    game.world.cart = built.cart;
    game.ui.running = true;
    game.level.state = 'run';
    runSteps(50); // cart mid-span (x~736), bridge holding, 0 breaks — the
    // win check has not fired yet, so the banner stays "CART CROSSING".
    game.ui.score = 640; game.ui.grade = 'A';
    game.level.message = 'CART CROSSING the bridge — hold it together!';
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
    // underneath, scout craft trailing. No stray balloon ball: the sky holds
    // only the raft and its scout, both real flying machines.
    game.setLevel('ferry');
    presetFerry(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'SKY FERRY airborne — to the flag!';
    runSteps(40); // raft arrives at the flag and the level's real win check
    // fires on the render frame: "LANDED AT THE FLAG!" + grade S.
    // The staged score below is only the fallback if the check somehow misses.
    game.ui.score = 780; game.ui.grade = 'A';
  } else {
    // Free play: the mast rig mid-drive — chassis closing on the tower the
    // rig's ball already smashed, mast whipping forward, perched ball
    // bouncing ahead, tower links snapped. One machine, one story.
    game.setLevel('free');
    presetFree(world);
    game.ui.running = true;
    game.level.state = 'run';
    game.level.message = 'FREE PLAY — build it, break it, build it better!';
    runSteps(85); // mast leaning hard, tower rubble ahead, 7 breaks
    // Fresh dust where the tower came down and at the rig's front wheel,
    // so the render catches the impact mid-air.
    world.burst(660, WORLD.groundY - 60, 24, '#c9a06a', 170);
    world.burst(460, WORLD.groundY - 30, 16, '#b9a888', 140);
    // Breaks shown are the real count from the run; score/grade stay staged.
    game.ui.score = 720; game.ui.grade = 'B';
  }
  game.ui.tool = shot === '02' ? 'erase' : shot === '04' ? 'wheel' : 'beam';
  // One render pass happens in the main loop immediately after this returns.
}
