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
    addBlock(world, 900, g - 22, 44);
    addBlock(world, 900, g - 66, 44);
    addBall(world, 300, g - 14, 16);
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
  // A truss bridge across the gap: deck chord + lower chord + apex truss,
  // cart already rolling on it.
  const pts = [];
  const low = [];
  for (let i = 0; i <= 8; i++) {
    const x = 460 + i * 44;
    const p = makePoint(x, WORLD.groundY, { r: 6, mass: 1, kind: 'wood' });
    world.addPoint(p); pts.push(p);
    const q = makePoint(x, WORLD.groundY + 26, { r: 6, mass: 1, kind: 'wood' });
    world.addPoint(q); low.push(q);
    world.addLink(makeLink(p, q, 'wood'));
  }
  for (let i = 0; i < 8; i++) {
    world.addLink(makeLink(pts[i], pts[i + 1], 'wood'));
    world.addLink(makeLink(low[i], low[i + 1], 'wood'));
    world.addLink(makeLink(pts[i], low[i + 1], 'wood'));
  }
  for (let i = 0; i < 7; i++) {
    const apex = makePoint(482 + i * 44, WORLD.groundY - 52, { r: 6, mass: 1, kind: 'wood' });
    world.addPoint(apex);
    world.addLink(makeLink(pts[i], apex, 'wood'));
    world.addLink(makeLink(pts[i + 1], apex, 'wood'));
  }
  // Anchor ends to the cliffs.
  const a1 = makePoint(470, WORLD.groundY, { r: 6, fixed: true, kind: 'wood' });
  const a2 = makePoint(810, WORLD.groundY, { r: 6, fixed: true, kind: 'wood' });
  world.addPoint(a1); world.addPoint(a2);
  world.addLink(makeLink(a1, pts[0], 'steel'));
  world.addLink(makeLink(a2, pts[8], 'steel'));
  const cart = addCart(world, 560, WORLD.groundY - 16, 1);
  return { cart };
}

export function presetTower(world) {
  // A tall block-and-beam tower mid-collapse: top leaning, one beam snapped.
  const g = WORLD.groundY;
  const base = [];
  for (let row = 0; row < 5; row++) {
    const y = g - 22 - row * 44;
    const rowPts = [];
    for (let col = 0; col < 3; col++) {
      const p = makePoint(560 + col * 44, y, { r: 7, mass: 2.2, kind: 'stone' });
      world.addPoint(p); rowPts.push(p);
    }
    for (let i = 0; i < 2; i++) world.addLink(makeLink(rowPts[i], rowPts[i + 1], 'stone'));
    if (row > 0) {
      for (let i = 0; i < 3; i++) world.addLink(makeLink(base[row - 1][i], rowPts[i], 'wood'));
    }
    base.push(rowPts);
  }
  // Leaning top beam + a loose ball smashing in.
  const top = makePoint(648, g - 260, { r: 6, mass: 1, kind: 'wood' });
  world.addPoint(top);
  world.addLink(makeLink(base[4][2], top, 'wood'));
  addBall(world, 760, g - 320, 18);
  addWheel(world, 420, g - 16, 16);
  return {};
}

export function presetFerry(world) {
  // Balloon raft mid-flight over the gap, flag ahead on the far cliff.
  const g = WORLD.groundY;
  const raft = [];
  for (let i = 0; i < 3; i++) {
    const p = makePoint(430 + i * 46, g - 190, { r: 7, mass: 1, kind: 'wood' });
    world.addPoint(p); raft.push(p);
  }
  world.addLink(makeLink(raft[0], raft[1], 'wood'));
  world.addLink(makeLink(raft[1], raft[2], 'wood'));
  addBalloon(world, raft[0].x, raft[0].y);
  addBalloon(world, raft[2].x, raft[2].y);
  addBall(world, raft[1].x, raft[1].y - 30, 12);
  addWheel(world, 240, g - 16, 16);
  return {};
}
