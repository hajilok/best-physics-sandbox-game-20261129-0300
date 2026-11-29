// Part builders: every thing the player can place, built from physics points
// and links. Parts are the game's vocabulary; levels compose them into goals.
import { makePoint, makeLink } from './physics.js';
import { MATERIALS } from './config.js';

// Find an existing point near (x,y) or create a fresh anchor point.
export function anchor(world, x, y, kind = 'wood') {
  const near = world.nearestPoint(x, y, 18);
  if (near) return near;
  const p = makePoint(x, y, { r: 6, mass: 1, kind });
  world.addPoint(p);
  return p;
}

export function addBeam(world, x1, y1, x2, y2, kind = 'wood') {
  const a = anchor(world, x1, y1, kind);
  const b = anchor(world, x2, y2, kind);
  if (a === b) return null;
  for (const l of world.links) {
    if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) return null;
  }
  const link = makeLink(a, b, kind);
  world.addLink(link);
  return link;
}

export function addBlock(world, cx, cy, size = 44) {
  const h = size / 2;
  const pts = [
    makePoint(cx - h, cy - h, { r: 7, mass: 2.2, kind: 'stone' }),
    makePoint(cx + h, cy - h, { r: 7, mass: 2.2, kind: 'stone' }),
    makePoint(cx + h, cy + h, { r: 7, mass: 2.2, kind: 'stone' }),
    makePoint(cx - h, cy + h, { r: 7, mass: 2.2, kind: 'stone' }),
  ];
  for (const p of pts) world.addPoint(p);
  const kinds = ['stone', 'stone', 'stone', 'stone', 'stone', 'stone'];
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  pairs.forEach(([i, j], k) => world.addLink(makeLink(pts[i], pts[j], kinds[k])));
  return pts;
}

export function addWheel(world, x, y, r = 16) {
  const p = makePoint(x, y, { r, mass: 1.6, kind: 'wheel', wheel: true });
  world.addPoint(p);
  return p;
}

export function addBall(world, x, y, r = 14) {
  const p = makePoint(x, y, { r, mass: 2.5, kind: 'ball' });
  world.addPoint(p);
  return p;
}

// A balloon tied to the nearest point: lifts whatever it is attached to.
export function addBalloon(world, x, y) {
  const target = world.nearestPoint(x, y, 60);
  if (!target) {
    const p = makePoint(x, y, { r: 22, mass: 1.0, kind: 'balloon', balloon: true });
    world.addPoint(p);
    return p;
  }
  const b = makePoint(target.x, target.y - 30, { r: 20, mass: 1.0, kind: 'balloon', balloon: true });
  world.addPoint(b);
  world.addLink(makeLink(b, target, 'rope'));
  return b;
}

// The bridge cart: two motor wheels + a body point, driven by the player (or auto).
export function addCart(world, x, y, dir = 1) {
  const w1 = makePoint(x - 22, y, { r: 15, mass: 1.8, kind: 'wheel', wheel: true, motor: true });
  const w2 = makePoint(x + 22, y, { r: 15, mass: 1.8, kind: 'wheel', wheel: true, motor: true });
  const body = makePoint(x, y - 24, { r: 10, mass: 1.2, kind: 'wood' });
  w1.motorDir = dir; w2.motorDir = dir;
  world.addPoint(w1); world.addPoint(w2); world.addPoint(body);
  // Wood links: the cart rolls over jointed decks, and steel's 0.10
  // break strain snaps under the shove of every road joint it crosses.
  world.addLink(makeLink(w1, w2, 'wood'));
  world.addLink(makeLink(w1, body, 'wood'));
  world.addLink(makeLink(w2, body, 'wood'));
  return { w1, w2, body, dir };
}

export function materialCost(kind) { return (MATERIALS[kind] || MATERIALS.wood).cost; }
