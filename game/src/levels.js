// Levels: terrain, goal checks and preset starter builds for each challenge.
// A level owns its ground segments, its win condition and its grading.
import { WORLD, LEVELS } from './config.js';
import { addBeam, addBlock, addWheel, addBalloon, addBall, addCart } from './parts.js';
import { makePoint, makeLink } from './physics.js';

export function setupLevel(world, levelId) {
  world.points = []; world.links = []; world.segments = []; world.particles = [];
  world.wind = 0; world.quake = 0; world.time = 0;
  const g = WORLD.groundY;
  const def = LEVELS.find((l) => l.id === levelId) || LEVELS[3];
  const level = { id: levelId, name: def.name, goal: def.goal, state: 'build', message: '', score: 0, grade: '—', timer: 0 };

  if (levelId === 'bridge') {
    // Two cliffs with a 340px gap; cart must cross left to right.
    world.addSegment(0, g, 470, g);
    world.addSegment(810, g, WORLD.w, g);
    world.addSegment(0, g, 0, WORLD.h);
    world.addSegment(WORLD.w, g, WORLD.w, WORLD.h);
    level.flag = { x: 1150, y: g };
    level.cartStart = { x: 380, y: g - 16 };
    level.check = (w) => {
      const cart = w.cart;
      if (!cart) return null;
      if (cart.body.x > 900 && cart.body.y < g + 40) return { win: true, text: 'CART CROSSED! Bridge held.' };
      if (cart.body.y > g + 120) return { win: false, text: 'The cart fell into the gap.' };
      return null;
    };
  } else if (levelId === 'tower') {
    world.addSegment(0, g, WORLD.w, g);
    level.pad = { x: 640, y: g };
    level.quakeAt = 4; // seconds after Run
    level.check = (w) => {
      const top = Math.min(...w.alivePoints.map((p) => p.y));
      const tall = top < g - 300;
      if (w.time > 14) return tall ? { win: true, text: 'TOWER STOOD through the quake!' } : { win: false, text: 'Tower too short — build 300px tall.' };
      return null;
    };
  } else if (levelId === 'ferry') {
    world.addSegment(0, g, 300, g);
    world.addSegment(980, g, WORLD.w, g);
    world.addSegment(0, g, 0, WORLD.h);
    world.addSegment(WORLD.w, g, WORLD.w, WORLD.h);
    world.wind = 60;
    level.flag = { x: 1120, y: g };
    level.check = (w) => {
      const pts = w.alivePoints;
      if (!pts.length) return null;
      const nearFlag = pts.some((p) => Math.hypot(p.x - 1120, p.y - (g - 120)) < 90);
      if (nearFlag) return { win: true, text: 'LANDED AT THE FLAG! Sky ferry delivered.' };
      if (pts.every((p) => p.y > g + 60)) return { win: false, text: 'Everything crashed. Add more balloons!' };
      return null;
    };
  } else {
    // Free play: flat ground, a few toys to knock over.
    world.addSegment(0, g, WORLD.w, g);
    addBlock(world, 1150, g - 29, 44);
    addBlock(world, 1150, g - 87, 44); // aligned above: corners rest on the block below
    addBall(world, 150, g - 14, 16); // clear of the free-play chassis at x=300
    level.check = () => null;
  }
  return level;
}

// Grade a finished run: fewer parts + no breaks = higher grade.
export function gradeRun(level, partsUsed, breaks, timeSec) {
  let score = 1000;
  score -= partsUsed * 8;
  score -= breaks * 40;
  score -= Math.max(0, timeSec - 20) * 5;
  score = Math.max(50, Math.round(score));
  const grade = score >= 900 ? 'S' : score >= 750 ? 'A' : score >= 550 ? 'B' : score >= 350 ? 'C' : 'D';
  return { score, grade };
}

// Preset builds used by ?shot= scenes (real game code, real physics).
export function presetBridge(world) {
  // A deep double-chord truss bridge across the gap: deck chord + lower chord
  // + a tall apex truss with verticals, cart already rolling on it, cargo
  // stacked on the near cliff so the scene reads built, not bare.
  // Deck road: joints every 11px so the cart wheels roll on a smooth road
  // instead of nesting between 44px truss joints and jamming.
  const deck = [];
  for (let x = 460; x <= 812; x += 11) {
    // r=4: road points sit 11px apart, so r=6 would overlap its neighbour
    // (contact 12 > 11) and shove the chain apart until its links snap.
    const p = makePoint(x, WORLD.groundY, { r: 4, mass: 1, kind: 'wood' });
    world.addPoint(p); deck.push(p);
  }
  for (let i = 0; i < deck.length - 1; i++) world.addLink(makeLink(deck[i], deck[i + 1], 'wood'));
  const pts = []; // truss joints: every 4th road point (44px spacing)
  const low = [];
  const top = [];
  for (let i = 0; i <= 8; i++) {
    const p = deck[i * 4]; pts.push(p);
    const q = makePoint(460 + i * 44, WORLD.groundY + 26, { r: 6, mass: 1, kind: 'wood' });
    world.addPoint(q); low.push(q);
    world.addLink(makeLink(p, q, 'wood'));
  }
  for (let i = 0; i < 8; i++) {
    world.addLink(makeLink(low[i], low[i + 1], 'wood'));
    world.addLink(makeLink(pts[i], low[i + 1], 'wood'));
  }
  // Tall top chord + verticals: the truss reads as a real structure, with
  // sky visible through the open panels instead of a solid lattice wall.
  // (An earlier apex truss filled the same band with crossing diagonals
  // and made the bridge read as a solid brown wall — removed.)
  for (let i = 0; i <= 8; i++) {
    const x = 460 + i * 44;
    const t = makePoint(x, WORLD.groundY - 150, { r: 6, mass: 1, kind: 'wood' });
    world.addPoint(t); top.push(t);
    world.addLink(makeLink(pts[i], t, 'wood'));
  }
  for (let i = 0; i < 8; i++) {
    world.addLink(makeLink(top[i], top[i + 1], 'wood'));
    world.addLink(makeLink(top[i], pts[i + 1], 'wood'));
  }
  // Hang every fourth road point from the top chord: hangers on every point
  // turn the truss into a solid brown wall; every fourth point still holds
  // the road (verified: 0 breaks, cart mid-span by step 50) and the deck
  // sags a few px under the cart, which reads as weight.
  for (let i = 0; i < deck.length; i += 4) {
    const d = deck[i];
    let best = top[0], bd = Infinity;
    for (const t of top) { const dd = Math.abs(t.x - d.x); if (dd < bd) { bd = dd; best = t; } }
    world.addLink(makeLink(d, best, 'wood'));
  }
  // Anchor the deck ends to the cliffs by fixing the end joints themselves
  // (a separate anchor point 2px away makes a near-zero link that snaps).
  pts[0].fixed = true; pts[8].fixed = true;
  // The first road point past the left cliff edge sits 1px beyond the ground
  // segment's end, and the segment-end collision shoves it 3px sideways on
  // step 0 — enough to snap the 11px road links. Pin it like the joint.
  deck[1].fixed = true;
  // Cargo waiting on the near cliff + a ball ready to roll.
  addBlock(world, 380, WORLD.groundY - 29, 44);
  addBlock(world, 320, WORLD.groundY - 29, 44);
  addBlock(world, 380, WORLD.groundY - 87, 44); // aligned above: corners rest on the block below
  addBall(world, 250, WORLD.groundY - 14, 16);
  const cart = addCart(world, 560, WORLD.groundY - 16, 1);
  return { cart };
}

export function presetTower(world) {
  // A tall block-and-beam tower MID-TOPPLE: every row leans 14px further
  // right, the top rows are only loosely braced, and two wrecking balls
  // fly in with real sideways velocity — fast-forwarded, the tower rotates
  // down as one leaning mass and its steel row-links snap (verified in the
  // headless sim: 3 breaks by step 30, 8 by step 40; fully down by step 50).
  const g = WORLD.groundY;
  const base = [];
  for (let row = 0; row < 7; row++) {
    const lean = row * 14;
    const y = g - 22 - row * 44;
    const rowPts = [];
    for (let col = 0; col < 4; col++) {
      const p = makePoint(520 + lean + col * 44, y, { r: 7, mass: 2.2, kind: 'stone' });
      world.addPoint(p); rowPts.push(p);
    }
    for (let i = 0; i < 3; i++) world.addLink(makeLink(rowPts[i], rowPts[i + 1], 'stone'));
    if (row > 0) {
      // Steel between rows: breakStrain 0.10 snaps as the leaning tower
      // topples (wood's 0.22 never breaks — verified: 0 breaks in 120 steps),
      // so the collapse genuinely breaks links (5 by step 70).
      for (let i = 0; i < 4; i++) world.addLink(makeLink(base[row - 1][i], rowPts[i], 'steel'));
      // Cross-bracing only on the lower rows: the top is weak by design.
      if (row <= 3) {
        for (let i = 0; i < 3; i++) world.addLink(makeLink(base[row - 1][i], rowPts[i + 1], 'wood'));
      }
    }
    base.push(rowPts);
  }
  // Loose beams on the leaning top, already coming off.
  const top = makePoint(640 + 60, g - 330, { r: 6, mass: 1, kind: 'wood' });
  world.addPoint(top);
  world.addLink(makeLink(base[6][3], top, 'wood'));
  const top2 = makePoint(600 + 60, g - 352, { r: 6, mass: 1, kind: 'wood' });
  world.addPoint(top2);
  world.addLink(makeLink(base[6][2], top2, 'wood'));
  world.addLink(makeLink(top, top2, 'wood'));
  // Wrecking balls with sideways velocity (px offset = -vx * dt): one
  // smashing in from the right, one from the left.
  const wb = addBall(world, 900, g - 300, 20);
  wb.px = wb.x + 14; // ~840 px/s to the left
  const wb2 = addBall(world, 300, g - 420, 16);
  wb2.px = wb2.x - 10; // ~600 px/s to the right
  // Second small tower to the right, already shedding blocks. It stands
  // clear of the main tower's landing zone (x ~800-900): at 880 the falling
  // tower lands on it and the soft landing snaps nothing. Kept at x ~900 so
  // the whole structure stays inside the shot-02 frame (at 1010 its right
  // column was cut off by the frame edge).
  const small = [];
  for (let row = 0; row < 3; row++) {
    const y = g - 22 - row * 44;
    const rowPts = [];
    for (let col = 0; col < 2; col++) {
      const p = makePoint(900 + col * 44, y, { r: 7, mass: 2.2, kind: 'stone' });
      world.addPoint(p); rowPts.push(p);
    }
    world.addLink(makeLink(rowPts[0], rowPts[1], 'stone'));
    if (row > 0) {
      world.addLink(makeLink(small[row - 1][0], rowPts[0], 'wood'));
      world.addLink(makeLink(small[row - 1][1], rowPts[1], 'wood'));
    }
    small.push(rowPts);
  }
  addWheel(world, 420, g - 16, 16);
  addBall(world, 340, g - 14, 14);
  return {};
}

export function presetFerry(world) {
  // A big balloon raft mid-flight over the gap, flag ahead on the far cliff:
  // five-point gondola with a keel triangle underneath (the plain row folded
  // into a vertical clump — verified in the headless sim the keel keeps the
  // 184px span), four balloons, a stone cargo block slung underneath, and a
  // small two-balloon scout craft trailing behind. Starts close to the
  // flag so the wind carries it in by step 40 and the level's real win
  // check fires (verified: a raft point lands 30px from the flag).
  const g = WORLD.groundY;
  const raft = [];
  for (let i = 0; i < 5; i++) {
    const p = makePoint(950 + i * 46, g - 100, { r: 7, mass: 0.8, kind: 'wood' });
    world.addPoint(p); raft.push(p);
  }
  for (let i = 0; i < 4; i++) world.addLink(makeLink(raft[i], raft[i + 1], 'wood'));
  world.addLink(makeLink(raft[0], raft[2], 'wood'));
  world.addLink(makeLink(raft[2], raft[4], 'wood'));
  // Keel triangle under the middle: stops the row concertina-folding.
  const keel = makePoint(raft[2].x, g - 60, { r: 7, mass: 0.8, kind: 'wood' });
  world.addPoint(keel);
  world.addLink(makeLink(keel, raft[0], 'wood'));
  world.addLink(makeLink(keel, raft[2], 'wood'));
  world.addLink(makeLink(keel, raft[4], 'wood'));
  addBalloon(world, raft[0].x, raft[0].y);
  addBalloon(world, raft[1].x, raft[1].y);
  addBalloon(world, raft[3].x, raft[3].y);
  addBalloon(world, raft[4].x, raft[4].y);
  addBall(world, raft[2].x, raft[2].y - 30, 12);
  // Cargo block slung under the gondola from the keel.
  const cargo = makePoint(raft[2].x, g - 10, { r: 7, mass: 2.2, kind: 'stone' });
  world.addPoint(cargo);
  world.addLink(makeLink(cargo, keel, 'rope'));
  // Trailing scout craft: two balloons, two beams, one ball.
  const s1 = makePoint(700, g - 60, { r: 7, mass: 1, kind: 'wood' });
  const s2 = makePoint(746, g - 60, { r: 7, mass: 1, kind: 'wood' });
  world.addPoint(s1); world.addPoint(s2);
  world.addLink(makeLink(s1, s2, 'wood'));
  addBalloon(world, s1.x, s1.y);
  addBalloon(world, s2.x, s2.y);
  // Ball slung under the scout on a rope, so it flies with the craft
  // instead of dropping to the ground behind the toolbar.
  const scoutBall = makePoint(723, g - 40, { r: 10, mass: 2.5, kind: 'ball' });
  world.addPoint(scoutBall);
  world.addLink(makeLink(scoutBall, s1, 'rope'));
  addWheel(world, 240, g - 16, 16);
  addBall(world, 160, g - 14, 14);
  return {};
}

// Free-play mast rig: ONE machine, not a junkyard — a motor-wheel chassis
// with a tall mast, a ball perched on the masthead crossbar and a rope-slung
// ball swinging from the mast, mid-drive into a block tower. The chassis
// stops at the tower, the mast whips forward, the perched ball bounces off
// and a steel masthead link snaps — one coherent build, mid-action.
export function presetFree(world) {
  const g = WORLD.groundY;
  const w1 = makePoint(300, g - 16, { r: 16, mass: 1.6, kind: 'wheel', wheel: true, motor: true });
  const w2 = makePoint(380, g - 16, { r: 16, mass: 1.6, kind: 'wheel', wheel: true, motor: true });
  w1.motorDir = 1; w2.motorDir = 1;
  const b1 = makePoint(300, g - 60, { r: 6, mass: 1, kind: 'wood' });
  const b2 = makePoint(380, g - 60, { r: 6, mass: 1, kind: 'wood' });
  for (const p of [w1, w2, b1, b2]) world.addPoint(p);
  world.addLink(makeLink(w1, w2, 'wood'));
  world.addLink(makeLink(w1, b1, 'wood'));
  world.addLink(makeLink(w2, b2, 'wood'));
  world.addLink(makeLink(b1, b2, 'wood'));
  world.addLink(makeLink(w1, b2, 'wood'));
  // Tall mast: spine above the chassis middle, A-frame legs to the frame.
  const m1 = makePoint(340, g - 110, { r: 6, mass: 1, kind: 'wood' });
  const m2 = makePoint(340, g - 160, { r: 6, mass: 1, kind: 'wood' });
  const m3 = makePoint(340, g - 210, { r: 6, mass: 1, kind: 'wood' });
  const c1 = makePoint(300, g - 210, { r: 6, mass: 1, kind: 'wood' });
  const c2 = makePoint(380, g - 210, { r: 6, mass: 1, kind: 'wood' });
  for (const p of [m1, m2, m3, c1, c2]) world.addPoint(p);
  world.addLink(makeLink(b1, m1, 'wood'));
  world.addLink(makeLink(b2, m1, 'wood'));
  world.addLink(makeLink(m1, m2, 'wood'));
  world.addLink(makeLink(m2, m3, 'wood'));
  world.addLink(makeLink(b1, c1, 'wood'));
  world.addLink(makeLink(b2, c2, 'wood'));
  // Masthead crossbar on STEEL links: the whip when the chassis stops snaps
  // one of them (verified in the headless sim: breaks start at the impact).
  world.addLink(makeLink(m3, c1, 'steel'));
  world.addLink(makeLink(m3, c2, 'steel'));
  world.addLink(makeLink(c1, c2, 'wood'));
  // Ball perched on the crossbar: bounces off forward when the mast whips.
  addBall(world, 340, g - 238, 14);
  // Rope-slung ball swinging from the mast, part of the same machine.
  const swing = makePoint(410, g - 120, { r: 12, mass: 2.5, kind: 'ball' });
  world.addPoint(swing);
  world.addLink(makeLink(m2, swing, 'rope'));
  // One block tower in the rig's path, three rows high, 80px column gap
  // so no corners coincide, rows 58px apart so each upper corner rests
  // on the one below.
  addBlock(world, 620, g - 29, 44);
  addBlock(world, 700, g - 29, 44);
  addBlock(world, 620, g - 87, 44);
  addBlock(world, 700, g - 87, 44);
  addBlock(world, 620, g - 145, 44);
  addBlock(world, 700, g - 145, 44);
  // One ball in the rig's path: it gets shoved into the tower ahead.
  addBall(world, 540, g - 14, 16);
  return {};
}
