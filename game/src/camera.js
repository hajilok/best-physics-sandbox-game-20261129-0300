// Shot camera: frames each ?shot= scene so the structure fills the frame
// instead of sitting in the bottom third under a half-empty sky. One job:
// which rectangle of the 1280x720 world each screenshot shows, and how to
// apply that framing to the canvas. Normal play never uses a camera —
// the whole world is the view — so this module is only imported by the
// screenshot staging (shots.js) and the renderer.
export const SHOT_CAMERAS = {
  // The zoom is taken about (cx, cy) and then shifted by (dx, dy): the flag
  // sits at the far right edge of the world, and without the leftward shift
  // the zoom would push its pole, triangle and FLAG label off the frame.
  // Visible world x at the screen edges is cx-(cx+dx)/zoom ..
  // cx+(1280-cx-dx)/zoom — check it stays inside 0..1280 and keeps the
  // flag, the cart and the near-cliff cargo in frame.
  '01': { cx: 680, cy: 505, zoom: 1.35, dx: -120, dy: 0 },
  '02': { cx: 640, cy: 470, zoom: 1.35, dx: 0, dy: 0 },
  '03': { cx: 780, cy: 490, zoom: 1.3, dx: -40, dy: 0 },
  '04': { cx: 760, cy: 530, zoom: 1.35, dx: -100, dy: 0 },
};

export function shotCamera(shot) {
  return SHOT_CAMERAS[shot] || SHOT_CAMERAS['04'];
}

// Apply a shot camera to the canvas transform: zoom about the focus point,
// then shift the framed view. The HUD and toolbar are drawn after the
// world layer restores the transform, so they stay full-frame and unscaled.
export function applyCamera(ctx, camera) {
  if (!camera) return;
  ctx.translate(camera.cx + (camera.dx || 0), camera.cy + (camera.dy || 0));
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.cx, -camera.cy);
}
