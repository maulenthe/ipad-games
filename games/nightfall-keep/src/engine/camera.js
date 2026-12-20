// 2D camera: (x, y) is the world point at the centre of the screen.

export function createCamera({ x = 0, y = 0, zoom = 1, minZoom = 0.5, maxZoom = 2.5, bounds = null } = {}) {
  return { x, y, zoom, minZoom, maxZoom, bounds, viewW: 1, viewH: 1 };
}

export function setViewport(cam, w, h) {
  cam.viewW = w;
  cam.viewH = h;
  clampCamera(cam);
}

/** Frame world bounds in the part of the viewport left free by the HUD. */
export function fitBounds(cam, bounds, margin, top, bottom) {
  const width = (bounds.maxX - bounds.minX) * margin;
  const height = (bounds.maxY - bounds.minY) * margin;
  const availableHeight = Math.max(1, cam.viewH - top - bottom);
  cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.viewW / width, availableHeight / height));
  cam.x = (bounds.minX + bounds.maxX) / 2;
  cam.y = (bounds.minY + bounds.maxY) / 2 - (top - bottom) / (2 * cam.zoom);
}

export function screenToWorld(cam, sx, sy) {
  return {
    x: (sx - cam.viewW / 2) / cam.zoom + cam.x,
    y: (sy - cam.viewH / 2) / cam.zoom + cam.y,
  };
}

export function worldToScreen(cam, wx, wy) {
  return {
    x: (wx - cam.x) * cam.zoom + cam.viewW / 2,
    y: (wy - cam.y) * cam.zoom + cam.viewH / 2,
  };
}

export function panBy(cam, dxScreen, dyScreen) {
  cam.x -= dxScreen / cam.zoom;
  cam.y -= dyScreen / cam.zoom;
  clampCamera(cam);
}

/** Finger pan: inside the bounds 1:1; past them the view follows only `rubber` of the way, at most `give` screen px (then it stops). */
export function dragBy(cam, dxScreen, dyScreen, rubber, give) {
  if (!cam.bounds) { panBy(cam, dxScreen, dyScreen); return; }
  const { minX, minY, maxX, maxY } = cam.bounds;
  const pull = (v, d, min, max) => {
    let n = v + d;
    if (n > max) n = Math.max(v, max) + (n - Math.max(v, max)) * rubber;
    else if (n < min) n = Math.min(v, min) + (n - Math.min(v, min)) * rubber;
    return Math.max(min - give / cam.zoom, Math.min(max + give / cam.zoom, n));
  };
  cam.x = pull(cam.x, -dxScreen / cam.zoom, minX, maxX);
  cam.y = pull(cam.y, -dyScreen / cam.zoom, minY, maxY);
}

/** After the finger lifts: a view pulled past its bounds comes back, fast and without a jump. Returns true while it moves. */
export function settleCamera(cam, dt, rate) {
  if (!cam.bounds) return false;
  const { minX, minY, maxX, maxY } = cam.bounds;
  const tx = Math.max(minX, Math.min(maxX, cam.x)); const ty = Math.max(minY, Math.min(maxY, cam.y));
  if (tx === cam.x && ty === cam.y) return false;
  const k = Math.min(1, dt * rate);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  if (Math.abs(tx - cam.x) < 0.5 && Math.abs(ty - cam.y) < 0.5) { cam.x = tx; cam.y = ty; }
  return true;
}

/** Zoom by factor while keeping the world point under (sx, sy) fixed. */
export function zoomAt(cam, sx, sy, factor) {
  const before = screenToWorld(cam, sx, sy);
  cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom * factor));
  const after = screenToWorld(cam, sx, sy);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  clampCamera(cam);
}

/** Pan the least amount so the world point lands inside a screen rectangle { left, top, right, bottom }. */
export function panToShow(cam, wx, wy, rect) {
  const s = worldToScreen(cam, wx, wy);
  const dx = s.x < rect.left ? s.x - rect.left : s.x > rect.right ? s.x - rect.right : 0;
  const dy = s.y < rect.top ? s.y - rect.top : s.y > rect.bottom ? s.y - rect.bottom : 0;
  if (dx || dy) panBy(cam, -dx, -dy);
}

export function clampCamera(cam) {
  if (!cam.bounds) return;
  const { minX, minY, maxX, maxY } = cam.bounds;
  cam.x = Math.max(minX, Math.min(maxX, cam.x));
  cam.y = Math.max(minY, Math.min(maxY, cam.y));
}

/** Apply the camera transform to a 2D context (call after resetting the transform). */
export function applyCamera(ctx, cam, dpr) {
  ctx.setTransform(
    cam.zoom * dpr, 0, 0, cam.zoom * dpr,
    (cam.viewW / 2 - cam.x * cam.zoom) * dpr,
    (cam.viewH / 2 - cam.y * cam.zoom) * dpr,
  );
}
