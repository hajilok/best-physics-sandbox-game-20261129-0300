// Scenery: the diorama layer — mountains, hill trees, a windmill, flowers,
// rocks and the river in the cliff gaps. One job: make the world read as a
// built place rather than structures floating on smooth hills. Everything
// here is deterministic (a hashed pseudo-random from x, no Math.random),
// drawn in world coordinates before the structures, so screenshots stay
// reproducible and normal play is untouched.
import { WORLD } from './config.js';

// Deterministic 0..1 hash of an integer, for scattering without Math.random.
function hash(n) {
  let h = (Math.floor(n) * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = (h * 1274126177) >>> 0;
  h ^= h >>> 16;
  return ((h >>> 0) % 1000) / 1000; // >>> 0 again: ^= above leaves a
  // signed int32, and a negative h would make hash() negative.
}

function backHillY(x) { return 540 + Math.sin(x * 0.008) * 34; }
function frontHillY(x) { return 585 + Math.sin(x * 0.011 + 2) * 22; }

function drawPine(ctx, x, y, s) {
  ctx.fillStyle = '#5b4630';
  ctx.fillRect(x - 2, y - 10 * s, 4, 10 * s);
  ctx.fillStyle = '#2e6b34';
  for (let i = 0; i < 3; i++) {
    const w = (16 - i * 4) * s, ty = y - (10 + i * 12) * s;
    ctx.beginPath();
    ctx.moveTo(x - w, ty + 12 * s); ctx.lineTo(x, ty); ctx.lineTo(x + w, ty + 12 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3a7d44';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y - 22 * s); ctx.lineTo(x, y - 34 * s); ctx.lineTo(x + 6 * s, y - 22 * s);
  ctx.closePath(); ctx.fill();
}

function drawRoundTree(ctx, x, y, s) {
  ctx.fillStyle = '#5b4630';
  ctx.fillRect(x - 2, y - 14 * s, 4, 14 * s);
  ctx.fillStyle = '#4c8a3f';
  ctx.beginPath(); ctx.arc(x, y - 20 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5da24e';
  ctx.beginPath(); ctx.arc(x - 6 * s, y - 24 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 6 * s, y - 26 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
}

function drawWindmill(ctx, time) {
  const x = 1020, y = backHillY(x);
  // Stone tower on the back hill, blades turning with the world clock.
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath();
  ctx.moveTo(x - 14, y); ctx.lineTo(x - 9, y - 64); ctx.lineTo(x + 9, y - 64); ctx.lineTo(x + 14, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a34d3a';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 64); ctx.lineTo(x, y - 82); ctx.lineTo(x + 11, y - 64);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5b4630';
  ctx.fillRect(x - 3, y - 34, 6, 10);
  const a = time * 0.9;
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * Math.PI) / 2;
    const ex = x + Math.cos(ang) * 30, ey = y - 58 + Math.sin(ang) * 30;
    ctx.beginPath(); ctx.moveTo(x, y - 58); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#f2ead6';
    ctx.beginPath();
    ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5b4630';
  ctx.beginPath(); ctx.arc(x, y - 58, 4, 0, Math.PI * 2); ctx.fill();
}

function drawRiver(ctx, world) {
  // Water in every gap between flat ground segments at ground level:
  // the bridge gap and the ferry gap become a river instead of a void.
  const g = WORLD.groundY;
  const flats = world.segments
    .filter((s) => s.y1 === g && s.y2 === g)
    .map((s) => [Math.min(s.x1, s.x2), Math.max(s.x1, s.x2)])
    .sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < flats.length - 1; i++) {
    const x1 = flats[i][1], x2 = flats[i + 1][0];
    if (x2 - x1 < 40) continue;
    const grad = ctx.createLinearGradient(0, g, 0, WORLD.h);
    grad.addColorStop(0, '#4aa3d8');
    grad.addColorStop(1, '#2a6ea6');
    ctx.fillStyle = grad;
    ctx.fillRect(x1, g, x2 - x1, WORLD.h - g);
    // Rocky banks at the waterline so the gap reads as a riverbed.
    ctx.fillStyle = '#8d8578';
    for (let x = x1 + 6; x < x2; x += 34) {
      const r = 4 + hash(x) * 5;
      ctx.beginPath(); ctx.ellipse(x, g + 2, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Wave lines + sparkles on the water.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let y = g + 18; y < WORLD.h - 10; y += 22) {
      for (let x = x1 + 14; x < x2 - 10; x += 52) {
        const w = 12 + hash(x + y) * 14;
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let x = x1 + 22; x < x2; x += 64) {
      ctx.fillRect(x, g + 34 + (hash(x * 3) * 40), 6, 2);
    }
  }
}

function drawMeadow(ctx, world) {
  // Flowers, pebbles and grass tufts on the flat ground, so the turf is
  // not a bare green strip under the structures.
  const g = WORLD.groundY;
  const colors = ['#ff8ab0', '#ffd94d', '#ffffff', '#c9a0ff'];
  for (const s of world.segments) {
    if (s.y1 !== s.y2 || s.y1 !== g) continue;
    const x1 = Math.min(s.x1, s.x2), x2 = Math.max(s.x1, s.x2);
    for (let x = x1 + 18; x < x2 - 10; x += 26) {
      const h = hash(x * 7 + 5);
      if (h < 0.30) {
        // Flower: stem + coloured head.
        ctx.strokeStyle = '#3f7031'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, g - 1); ctx.lineTo(x, g - 9); ctx.stroke();
        ctx.fillStyle = colors[Math.floor(h * 40) % colors.length];
        ctx.beginPath(); ctx.arc(x, g - 11, 3, 0, Math.PI * 2); ctx.fill();
      } else if (h < 0.45) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(x, g + 4, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

export function drawScenery(ctx, world, level) {
  drawWindmill(ctx, world.time);
  // Trees along the front hill: pines and round trees, deterministic
  // spacing so the ridge reads as a wooded hillside, not a smooth curve.
  for (let x = -40; x <= WORLD.w + 80; x += 64) {
    const h = hash(x);
    if (h < 0.42) drawPine(ctx, x, frontHillY(x) + 4, 0.7 + h);
    else if (h < 0.62) drawRoundTree(ctx, x, frontHillY(x) + 4, 0.8 + h * 0.5);
    else if (h < 0.72) {
      // Bush: low green mound on the ridge.
      ctx.fillStyle = '#4c8a3f';
      ctx.beginPath(); ctx.arc(x, frontHillY(x) + 2, 12, Math.PI, 0); ctx.fill();
    }
  }
  drawRiver(ctx, world);
  drawMeadow(ctx, world);
}

export function drawMountains(ctx) {
  // Pale distant ridge with snow caps, behind the green hills: gives the
  // sky a horizon instead of a flat gradient.
  ctx.fillStyle = '#a9c6d8';
  ctx.beginPath();
  ctx.moveTo(-600, 560);
  const peaks = [[-300, 380], [0, 330], [320, 400], [620, 340], [950, 410], [1250, 350], [1600, 400], [1900, 360]];
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.lineTo(WORLD.w + 600, 560);
  ctx.lineTo(WORLD.w + 600, WORLD.h); ctx.lineTo(-600, WORLD.h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [px, py] of peaks) {
    // Plain triangle flush on the peak: the zigzag version read as a
    // floating white shard where the ridge slope is steep.
    ctx.beginPath();
    ctx.moveTo(px - 26, py + 34); ctx.lineTo(px, py); ctx.lineTo(px + 26, py + 34);
    ctx.closePath(); ctx.fill();
  }
}
