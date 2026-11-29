// Tinkerfall main loop: owns the world, the level, the score and the frame.
// Build in BUILD state (sim frozen), press SPACE / RUN to simulate, win or
// lose by the level's check, then rebuild and try again.
import { WORLD, LEVELS } from './config.js';
import { PhysicsWorld } from './physics.js';
import { setupLevel, gradeRun } from './levels.js';
import { addCart } from './parts.js';
import { drawWorld } from './render.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD.w * dpr;
  canvas.height = WORLD.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

class Game {
  constructor() {
    this.world = new PhysicsWorld();
    this.level = setupLevel(this.world, 'bridge');
    this.ui = { tool: 'beam', running: false, breaks: 0, score: 0, grade: '—', ghost: null };
    this.camera = null; // shot-mode zoom (shots.js); null = whole world in play
    this.partsBuilt = 0;
    this.runStart = 0;
    this.world.onBreak = () => { this.ui.breaks++; sfx.snap(); };
  }

  setLevel(id) {
    this.level = setupLevel(this.world, id);
    this.world.cart = null;
    this.ui.running = false;
    this.ui.breaks = 0; this.ui.score = 0; this.ui.grade = '—';
    this.partsBuilt = 0;
    this.announce(`${this.level.name}. ${this.level.goal}`);
  }

  setTool(id) { this.ui.tool = id; }

  noteBuild() {
    this.partsBuilt++;
    this.ui.score = Math.max(0, 1000 - this.partsBuilt * 8);
    sfx.place();
  }

  clearBuild() {
    const id = this.level.id;
    this.setLevel(id);
  }

  toggleRun() {
    if (this.ui.running) { this.stopRun(); return; }
    this.ui.running = true;
    this.level.state = 'run';
    this.runStart = this.world.time;
    if (this.level.id === 'bridge' && !this.world.cart) {
      this.world.cart = addCart(this.world, this.level.cartStart.x, this.level.cartStart.y, 1);
    }
    if (this.level.id === 'tower') {
      this.level.quakeAt = this.world.time + 4;
    }
    this.announce('Simulation running.');
  }

  stopRun() {
    this.ui.running = false;
    this.level.state = 'build';
    this.level.message = '';
  }

  finish(result) {
    this.ui.running = false;
    this.level.state = result.win ? 'won' : 'lost';
    this.level.message = result.text;
    const timeSec = this.world.time - this.runStart;
    const graded = gradeRun(this.level, this.partsBuilt, this.ui.breaks, timeSec);
    this.ui.score = result.win ? graded.score : Math.max(50, graded.score - 300);
    this.ui.grade = graded.grade;
    if (result.win) sfx.win(); else sfx.lose();
    this.announce(`${result.text} Score ${this.ui.score}, grade ${this.ui.grade}.`);
  }

  announce(text) { if (statusEl) statusEl.textContent = text; }

  frame() {
    const w = this.world;
    if (this.ui.running) {
      if (this.level.id === 'tower' && w.time >= (this.level.quakeAt ?? Infinity) && w.time < (this.level.quakeAt ?? 0) + 5) {
        w.quake = 12;
      } else if (this.level.id !== 'tower') {
        w.quake = 0;
      }
      if (this.level.id === 'tower' && w.time >= (this.level.quakeAt ?? 0) + 5) w.quake = 0;
      w.step(WORLD.dt);
      const result = this.level.check(w);
      if (result) this.finish(result);
      // Safety: a run that drags on without a verdict ends after 40s.
      if (w.time - this.runStart > 40) {
        this.finish({ win: false, text: 'Time up — rebuild and try again.' });
      }
    }
    drawWorld(ctx, w, this.level, this.ui, this.camera);
  }
}

const game = new Game();
createInput(canvas, game);

// Screenshot mode: build the scene and fast-forward before the first frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  game.frame();
  document.title = `Tinkerfall — shot ${shot}`;
} else {
  const loop = () => { game.frame(); requestAnimationFrame(loop); };
  loop();
}
