// Renderer: sky, hills, textured ground and materials, particles, HUD and
// toolbar — all drawn on one canvas so screenshots show the real game.
import { WORLD, MATERIALS, TOOLS, LEVELS } from './config.js';
import { applyCamera } from './camera.js';
import { drawScenery, drawMountains } from './scenery.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  sky.addColorStop(0, '#7ec3e8');
  sky.addColorStop(0.55, '#bfe3f2');
  sky.addColorStop(1, '#f6e3b4');
  ctx.fillStyle = sky;
  // Oversized fill: the shot camera zooms the world layer, so the sky must
  // cover world coordinates outside the 1280x720 frame too.
  ctx.fillRect(-600, -600, WORLD.w + 1200, WORLD.h + 1200);
  // Sun with glow.
  const sx = 1120, sy = 90;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
  glow.addColorStop(0, 'rgba(255,236,160,0.95)');
  glow.addColorStop(1, 'rgba(255,236,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 12; i++) {
    const cx = ((i * 150 + time * 12) % 1500) - 110;
    const cy = 40 + (i % 5) * 44;
    const s = 0.7 + (i % 3) * 0.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 8, 44 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds crossing the sky.
  ctx.strokeStyle = 'rgba(40,70,100,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 340 + time * 26 + 120) % 1400) - 60;
    const by = 130 + i * 46;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by);
    ctx.quadraticCurveTo(bx - 3, by - 7, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 7, bx + 9, by);
    ctx.stroke();
  }
  // Distant mountains with snow caps, then the green hills: the sky gets
  // a horizon instead of a flat gradient.
  drawMountains(ctx);
  ctx.fillStyle = '#8fb573';
  ctx.beginPath();
  ctx.moveTo(-600, 560);
  for (let x = -600; x <= WORLD.w + 600; x += 80) ctx.lineTo(x, 540 + Math.sin(x * 0.008) * 34);
  ctx.lineTo(WORLD.w + 600, WORLD.h); ctx.lineTo(-600, WORLD.h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6f9e5e';
  ctx.beginPath();
  ctx.moveTo(-600, 600);
  for (let x = -600; x <= WORLD.w + 600; x += 80) ctx.lineTo(x, 585 + Math.sin(x * 0.011 + 2) * 22);
  ctx.lineTo(WORLD.w + 600, WORLD.h); ctx.lineTo(-600, WORLD.h); ctx.closePath(); ctx.fill();
}

export function drawGround(ctx, world) {
  for (const s of world.segments) {
    if (s.y1 !== s.y2) continue; // only flat ground gets the textured slab
    const x1 = Math.min(s.x1, s.x2), x2 = Math.max(s.x1, s.x2);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(x1, s.y1, x2 - x1, WORLD.h - s.y1);
    ctx.fillStyle = '#5d9b4a';
    ctx.fillRect(x1, s.y1, x2 - x1, 14);
    ctx.fillStyle = '#4c7f3c';
    for (let x = x1 + 12; x < x2; x += 34) {
      ctx.fillRect(x, s.y1 + 2, 5, 9);
      ctx.fillRect(x + 16, s.y1 + 6, 4, 7);
    }
    // Grass tufts poking above the turf line + pebbles in the dirt, so the
    // ground reads as terrain rather than a flat brown slab.
    ctx.fillStyle = '#3f7031';
    for (let x = x1 + 20; x < x2; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, s.y1 + 1); ctx.lineTo(x + 3, s.y1 - 8); ctx.lineTo(x + 6, s.y1 + 1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = x1 + 30; x < x2; x += 74) ctx.fillRect(x, s.y1 + 48 + ((x * 11) % 30), 5, 3);
    // Dirt speckles.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = x1 + 8; x < x2; x += 26) ctx.fillRect(x, s.y1 + 26 + ((x * 7) % 40), 6, 4);
  }
}

function drawBeam(ctx, a, b, kind) {
  const mat = MATERIALS[kind] || MATERIALS.wood;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const w = kind === 'steel' ? 5 : kind === 'rope' ? 2.5 : 9;
  const strain = Math.min(1, (a.strain ?? 0) * 3);
  ctx.strokeStyle = mat.color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  if (kind === 'rope') {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + nx * 6, (a.y + b.y) / 2 + 8, b.x, b.y);
    ctx.stroke();
    return;
  }
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  // Grain / rivets along the beam: two grain lines so wood reads as planks
  // with texture, a knot on long beams, a bright edge on steel.
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * 2, a.y + ny * 2);
  ctx.lineTo(b.x + nx * 2, b.y + ny * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(a.x - nx * 2, a.y - ny * 2);
  ctx.lineTo(b.x - nx * 2, b.y - ny * 2);
  ctx.stroke();
  if (kind === 'wood' && len > 60) {
    ctx.fillStyle = mat.dark;
    ctx.beginPath();
    ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, 4, 2.4, Math.atan2(dy, dx), 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === 'steel') {
    ctx.strokeStyle = mat.light;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x - nx * 1.5, a.y - ny * 1.5);
    ctx.lineTo(b.x - nx * 1.5, b.y - ny * 1.5);
    ctx.stroke();
  }
  if (kind === 'steel') {
    ctx.fillStyle = mat.light;
    for (let t = 0.25; t < 1; t += 0.25) {
      ctx.beginPath(); ctx.arc(a.x + dx * t, a.y + dy * t, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Strain glow: beams about to snap flush red.
  if (strain > 0.45) {
    ctx.strokeStyle = `rgba(255,60,30,${(strain - 0.45) * 1.6})`;
    ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

function drawPoint(ctx, p) {
  if (p.balloon) {
    // Balloon envelope + string already drawn as rope link; envelope here.
    ctx.fillStyle = MATERIALS.balloon.color;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, p.r, p.r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(p.x - 7, p.y - 14, 6, 9, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = MATERIALS.balloon.dark;
    ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 16); ctx.lineTo(p.x + 5, p.y + 16); ctx.lineTo(p.x, p.y + 24); ctx.closePath(); ctx.fill();
    return;
  }
  if (p.wheel) {
    ctx.fillStyle = MATERIALS.wheel.dark;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a8378';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a2723';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + (p.x * 0.01);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * p.r * 0.9, p.y + Math.sin(a) * p.r * 0.9);
      ctx.stroke();
    }
    if (p.motor) {
      ctx.fillStyle = '#e2543e';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (p.kind === 'ball') {
    ctx.fillStyle = MATERIALS.ball.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(p.x - 4, p.y - 5, p.r * 0.3, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Joint bolt.
  ctx.fillStyle = '#5b4630';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a55e';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
}

export function drawWorld(ctx, world, level, ui, camera) {
  // Lift the whole scene 46px so structures sitting on the ground clear the
  // bottom toolbar instead of hiding behind it.
  ctx.save();
  ctx.translate(0, -46);
  // Shot camera: a zoom around a focus point, applied to the world layer
  // only — the HUD and toolbar below stay full-frame and unscaled. In
  // normal play camera is null and the view is the whole 1280x720 world.
  applyCamera(ctx, camera);
  drawSky(ctx, world.time);
  drawGround(ctx, world);
  drawScenery(ctx, world, level);
  // Flag on the target cliff.
  if (level.flag) {
    const fx = level.flag.x, fy = level.flag.y;
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 110); ctx.stroke();
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.moveTo(fx, fy - 110); ctx.lineTo(fx + 52, fy - 96); ctx.lineTo(fx, fy - 82); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('FLAG', fx + 6, fy - 118);
  }
  if (level.id === 'tower') {
    // Dashed build line only here; the label pill is drawn after the
    // points below so a wrecking ball can never cover its text.
    ctx.strokeStyle = 'rgba(226,84,62,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(420, WORLD.groundY - 300); ctx.lineTo(860, WORLD.groundY - 300); ctx.stroke();
    ctx.setLineDash([]);
  }
  // (The gap label used to sit on the ground line here and print over the
  // bridge deck and cart; the HUD goal already names the gap, so no label.)
  // Links under points.
  for (const l of world.links) if (!l.dead) drawBeam(ctx, l.a, l.b, l.kind);
  for (const p of world.points) if (!p.dead) drawPoint(ctx, p);
  // Cart body: little cabin on the body point.
  if (world.cart) {
    const c = world.cart.body;
    ctx.fillStyle = '#2f6db3';
    roundRect(ctx, c.x - 20, c.y - 14, 40, 26, 6); ctx.fill();
    ctx.fillStyle = '#bfe3f2';
    roundRect(ctx, c.x - 12, c.y - 10, 24, 12, 3); ctx.fill();
  }
  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Build-line label, drawn last so it is always on top: on a dark pill
  // above the line's right end, clear of the tower top (which has fallen
  // to just below the pill) and of the wrecking ball flying in from the
  // left (which crossed the old left-end label).
  if (level.id === 'tower') {
    ctx.fillStyle = 'rgba(16,32,54,0.78)';
    roundRect(ctx, 700, WORLD.groundY - 346, 212, 26, 7); ctx.fill();
    ctx.fillStyle = '#ffb3a0'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('BUILD ABOVE THIS LINE', 710, WORLD.groundY - 328);
  }
  ctx.restore();
  drawHud(ctx, world, level, ui);
  drawToolbar(ctx, ui);
  if (ui.ghost) drawGhost(ctx, ui);
}

function drawHud(ctx, world, level, ui) {
  ctx.fillStyle = 'rgba(16,32,54,0.88)';
  roundRect(ctx, 12, 10, 640, 64, 12); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('⚙ TINKERFALL', 26, 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(level.name, 26, 62);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '15px sans-serif';
  ctx.fillText(level.goal, 250, 40);
  ctx.fillStyle = level.state === 'won' ? '#7be07b' : level.state === 'lost' ? '#ff8a70' : '#ffd94d';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(level.state === 'build' ? 'BUILD — press SPACE to run' : level.message || level.state.toUpperCase(), 250, 62);
  // Score panel top-right.
  ctx.fillStyle = 'rgba(16,32,54,0.88)';
  roundRect(ctx, WORLD.w - 268, 10, 256, 84, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`Parts: ${world.alivePoints.length}   Links: ${world.aliveLinks.length}`, WORLD.w - 252, 32);
  ctx.fillText(`Broken: ${ui.breaks}   Score: ${ui.score}`, WORLD.w - 252, 54);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Grade: ${ui.grade}   ${ui.running ? '▶ RUNNING' : '❚❚ PAUSED'}`, WORLD.w - 252, 76);
}

function drawToolbar(ctx, ui) {
  const y = WORLD.h - 66;
  ctx.fillStyle = 'rgba(16,32,54,0.92)';
  roundRect(ctx, 12, y, WORLD.w - 24, 54, 12); ctx.fill();
  let x = 24;
  for (const t of TOOLS) {
    const active = ui.tool === t.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y + 8, 92, 38, 8); ctx.fill();
    ctx.fillStyle = active ? '#1a2b45' : '#fff';
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t.label, x + 46, y + 25);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#1a2b45' : '#bcd6e8';
    ctx.fillText(`[${t.key}]`, x + 46, y + 39);
    x += 100;
  }
  // Run / level buttons at the right.
  const bx = WORLD.w - 300;
  ctx.fillStyle = ui.running ? '#e2543e' : '#58b368';
  roundRect(ctx, bx, y + 8, 84, 38, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(ui.running ? '■ STOP' : '▶ RUN', bx + 42, y + 32);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, bx + 94, y + 8, 84, 38, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('↺ CLEAR', bx + 136, y + 32);
  // Control hint on a dark pill: the old bare 12px grey text on grass was
  // nearly invisible at contact-sheet scale.
  const hint = 'Levels: Q/W/E free · drag to build · SPACE run · R reset';
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  const hw = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(16,32,54,0.72)';
  roundRect(ctx, 16, y - 26, hw + 16, 20, 7); ctx.fill();
  ctx.fillStyle = '#e8f2fa';
  ctx.fillText(hint, 24, y - 12);
}

function drawGhost(ctx, ui) {
  const g = ui.ghost;
  ctx.strokeStyle = 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  if (g.kind === 'beam' && g.from) {
    ctx.beginPath(); ctx.moveTo(g.from.x, g.from.y); ctx.lineTo(g.x, g.y); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r || 16, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
}
