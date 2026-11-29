// Mouse + keyboard input: tool selection, drag-to-build beams/ropes, click to
// place parts, toolbar buttons, and the Run/Stop/Clear controls.
import { WORLD, TOOLS, LEVELS } from './config.js';
import { addBeam, addBlock, addWheel, addBalloon, addBall } from './parts.js';

export function createInput(canvas, game) {
  const input = { mouse: { x: 0, y: 0, down: false }, dragStart: null };

  function pos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (WORLD.w / rect.width),
      y: (e.clientY - rect.top) * (WORLD.h / rect.height),
    };
  }
  // The renderer lifts the world 46px so ground structures clear the toolbar;
  // mouse positions for building must be shifted back down into world space.
  function worldPos(e) {
    const p = pos(e);
    return { x: p.x, y: p.y + 46 };
  }

  function toolbarHit(x, y) {
    const ty = WORLD.h - 66;
    if (y < ty + 8 || y > ty + 46) return null;
    let tx = 24;
    for (const t of TOOLS) {
      if (x >= tx && x <= tx + 92) return { type: 'tool', id: t.id };
      tx += 100;
    }
    const bx = WORLD.w - 300;
    if (x >= bx && x <= bx + 84) return { type: 'run' };
    if (x >= bx + 94 && x <= bx + 178) return { type: 'clear' };
    return null;
  }

  canvas.addEventListener('mousedown', (e) => {
    const sp = pos(e);
    const p = worldPos(e);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.down = true;
    const hit = toolbarHit(sp.x, sp.y);
    if (hit) {
      if (hit.type === 'tool') game.setTool(hit.id);
      if (hit.type === 'run') game.toggleRun();
      if (hit.type === 'clear') game.clearBuild();
      return;
    }
    const tool = game.ui.tool;
    if (tool === 'beam' || tool === 'steel' || tool === 'rope') {
      input.dragStart = { x: p.x, y: p.y };
      game.ui.ghost = { kind: 'beam', from: { x: p.x, y: p.y }, x: p.x, y: p.y };
    } else if (tool === 'block') addBlock(game.world, p.x, p.y);
    else if (tool === 'wheel') addWheel(game.world, p.x, p.y);
    else if (tool === 'balloon') addBalloon(game.world, p.x, p.y);
    else if (tool === 'ball') addBall(game.world, p.x, p.y);
    else if (tool === 'erase') game.world.eraseAt(p.x, p.y);
    game.noteBuild();
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = worldPos(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
    if (input.dragStart) {
      game.ui.ghost = { kind: 'beam', from: input.dragStart, x: p.x, y: p.y };
    } else {
      const t = game.ui.tool;
      game.ui.ghost = (t === 'block' || t === 'wheel' || t === 'balloon' || t === 'ball')
        ? { kind: t, x: p.x, y: p.y, r: t === 'block' ? 22 : 16 } : null;
    }
  });

  canvas.addEventListener('mouseup', (e) => {
    const p = worldPos(e);
    input.mouse.down = false;
    if (input.dragStart) {
      const tool = game.ui.tool;
      const kind = tool === 'steel' ? 'steel' : tool === 'rope' ? 'rope' : 'wood';
      if (Math.hypot(p.x - input.dragStart.x, p.y - input.dragStart.y) > 18) {
        addBeam(game.world, input.dragStart.x, input.dragStart.y, p.x, p.y, kind);
        game.noteBuild();
      }
      input.dragStart = null;
      game.ui.ghost = null;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); game.toggleRun(); }
    else if (e.key === 'r' || e.key === 'R') game.clearBuild();
    else if (e.key === 'q' || e.key === 'Q') game.setLevel('bridge');
    else if (e.key === 'w' || e.key === 'W') game.setLevel('tower');
    else if (e.key === 'e' || e.key === 'E') game.setLevel('ferry');
    else if (e.key === 'f' || e.key === 'F') game.setLevel('free');
    else {
      const t = TOOLS.find((tool) => tool.key === e.key);
      if (t) game.setTool(t.id);
    }
  });

  return input;
}
