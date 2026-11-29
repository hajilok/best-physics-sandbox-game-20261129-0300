// Verlet point-and-link physics: gravity, distance constraints that snap under
// strain, circle collision against static ground segments, dust on hard hits.
import { WORLD, MATERIALS } from './config.js';

let nextPointId = 1;
let nextLinkId = 1;

export function makePoint(x, y, opts = {}) {
  return {
    id: nextPointId++, x, y, px: x, py: y,
    r: opts.r ?? 6, mass: opts.mass ?? 1, fixed: !!opts.fixed,
    balloon: !!opts.balloon, wheel: !!opts.wheel, motor: !!opts.motor,
    kind: opts.kind ?? 'wood', dead: false,
  };
}

export function makeLink(a, b, kind) {
  const rest = Math.hypot(a.x - b.x, a.y - b.y);
  return { id: nextLinkId++, a, b, rest, kind, strain: 0, dead: false };
}

export class PhysicsWorld {
  constructor() {
    this.points = [];
    this.links = [];
    this.segments = []; // static ground: {x1,y1,x2,y2}
    this.particles = []; // dust / debris sparks
    this.wind = 0;       // horizontal wind accel
    this.quake = 0;      // quake shake amplitude (px)
    this.time = 0;
    this.brokenThisStep = 0;
    this.onBreak = null; // (link, strain) => void
  }

  addPoint(p) { this.points.push(p); return p; }
  addLink(l) { this.links.push(l); return l; }
  addSegment(x1, y1, x2, y2) { this.segments.push({ x1, y1, x2, y2 }); return this.segments[this.segments.length - 1]; }

  burst(x, y, n, color, speed = 120) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5 + Math.random() * 0.5, max: 1, color, r: 2 + Math.random() * 3 });
    }
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  step(dt) {
    this.time += dt;
    this.brokenThisStep = 0;
    const g = WORLD.gravity;
    const shake = this.quake > 0 ? Math.sin(this.time * 31) * this.quake : 0;

    for (const p of this.points) {
      if (p.dead || p.fixed) continue;
      const vx = (p.x - p.px) * 0.995;
      const vy = (p.y - p.py) * 0.995;
      p.px = p.x; p.py = p.y;
      let ax = this.wind + shake * 60;
      let ay = g;
      if (p.balloon) ay -= 5500;              // balloons lift (strong enough to carry a load)
      if (p.motor) ax += p.motorDir * 900;    // cart wheels drive
      p.x += vx + ax * dt * dt;
      p.y += vy + ay * dt * dt;
    }

    for (let iter = 0; iter < WORLD.iterations; iter++) {
      for (const l of this.links) {
        if (l.dead) continue;
        const a = l.a, b = l.b;
        if (a.dead || b.dead) { l.dead = true; continue; }
        let dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const mat = MATERIALS[l.kind] || MATERIALS.wood;
        const strain = Math.abs(dist - l.rest) / l.rest;
        l.strain = strain;
        if (strain > mat.breakStrain) {
          l.dead = true; this.brokenThisStep++;
          this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, 6, '#c9a06a', 160);
          if (this.onBreak) this.onBreak(l, strain);
          continue;
        }
        // Ropes only pull, never push.
        if (l.kind === 'rope' && dist < l.rest) continue;
        const diff = (dist - l.rest) / dist;
        const wa = a.fixed ? 0 : 1 / a.mass, wb = b.fixed ? 0 : 1 / b.mass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const ox = dx * diff, oy = dy * diff;
        a.x += ox * (wa / sum); a.y += oy * (wa / sum);
        b.x -= ox * (wb / sum); b.y -= oy * (wb / sum);
      }
      this.collideSegments();
      this.collidePoints();
    }

    // Particles drift and fade.
    for (const pt of this.particles) {
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt;
      if (pt.y > WORLD.groundY) { pt.y = WORLD.groundY; pt.vy *= -0.3; pt.vx *= 0.7; }
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    this.links = this.links.filter((l) => !l.dead);
    this.points = this.points.filter((p) => !p.dead);
  }

  collideSegments() {
    for (const p of this.points) {
      if (p.dead || p.fixed) continue;
      for (const s of this.segments) {
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
        let nx = p.x - cx, ny = p.y - cy;
        const d = Math.hypot(nx, ny);
        if (d < p.r && d > 0.0001) {
          nx /= d; ny /= d;
          const impact = Math.abs((p.x - p.px) * nx + (p.y - p.py) * ny);
          p.x = cx + nx * p.r; p.y = cy + ny * p.r;
          // Kill velocity into the surface (friction + a little bounce).
          const vx = p.x - p.px, vy = p.y - p.py;
          const vn = vx * nx + vy * ny;
          if (vn < 0) {
            p.px = p.x - (vx - vn * nx * 1.4) * 0.82;
            p.py = p.y - (vy - vn * ny * 1.4) * 0.82;
          }
          if (impact > 90 && Math.random() < 0.4) this.burst(p.x, p.y - p.r, 3, '#b9a888', 70);
        } else if (d < p.r) {
          p.y = cy - p.r; p.py = p.y;
        }
      }
      // World walls and floor safety net.
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > WORLD.w - p.r) { p.x = WORLD.w - p.r; }
      if (p.y > WORLD.h - p.r) { p.y = WORLD.h - p.r; p.py = p.y; }
    }
  }

  collidePoints() {
    const pts = this.points;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      if (a.dead) continue;
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        if (b.dead) continue;
        // Skip pairs already joined by a link (their constraint handles it).
        let linked = false;
        for (const l of this.links) {
          if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) { linked = true; break; }
        }
        if (linked) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (min - d) / d * 0.5;
          let wa = a.fixed ? 0 : 1, wb = b.fixed ? 0 : 1;
          // A wheel rolling over jointed parts must mostly climb, not shove
          // the joint down: otherwise the road sags into a pocket under the
          // wheel and a cart jams on any point-built deck. The joint still
          // takes a quarter of the push, so a heavy cart still loads the deck.
          if (a.wheel !== b.wheel) {
            if (a.wheel) { wa = 1; wb = b.fixed ? 0 : 0.25; }
            else { wa = a.fixed ? 0 : 0.25; wb = 1; }
          }
          const s = wa + wb || 1;
          a.x -= dx * push * (wa / s) * 2; a.y -= dy * push * (wa / s) * 2;
          b.x += dx * push * (wb / s) * 2; b.y += dy * push * (wb / s) * 2;
        }
      }
    }
  }

  // Remove a point and every link touching it.
  eraseAt(x, y, radius = 26) {
    let best = null, bestD = radius;
    for (const p of this.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { best = p; bestD = d; }
    }
    if (!best) return false;
    best.dead = true;
    for (const l of this.links) if (l.a === best || l.b === best) l.dead = true;
    this.burst(best.x, best.y, 8, '#9a8f7a', 120);
    return true;
  }

  nearestPoint(x, y, radius = 30) {
    let best = null, bestD = radius;
    for (const p of this.points) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  get aliveLinks() { return this.links.filter((l) => !l.dead); }
  get alivePoints() { return this.points.filter((p) => !p.dead); }
}
