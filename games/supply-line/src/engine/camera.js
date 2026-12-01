// 2D camera: (x, y) is the world point at the centre of the screen.

export function createCamera({ x = 0, y = 0, zoom = 1, minZoom = 0.5, maxZoom = 2.5, bounds = null } = {}) {
  return { x, y, zoom, minZoom, maxZoom, bounds, viewW: 1, viewH: 1 };
}

export function setViewport(cam, w, h) {
  cam.viewW = w;
  cam.viewH = h;
  clampCamera(cam);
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

/** Zoom by factor while keeping the world point under (sx, sy) fixed. */
export function zoomAt(cam, sx, sy, factor) {
  const before = screenToWorld(cam, sx, sy);
  cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom * factor));
  const after = screenToWorld(cam, sx, sy);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  clampCamera(cam);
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

/**
 * Start view that keeps a band of world rows [y0, y1] (world px) inside the free screen area between
 * the top bar (bottom edge `top`) and the build bar (top edge `bottom`) – QA 2026-12-01, Eisenkessel.
 * Returns { y, zoom }: zoom never above `maxZoom`, never below cam.minZoom; y centres the band in the free area.
 */
export function fitRowsView(cam, y0, y1, top, bottom, maxZoom, width = 0) {
  const free = Math.max(1, bottom - top);
  // width (QA 2026-12-01, Messingküste): world px that must also fit across the screen (both piers).
  const across = width > 0 ? cam.viewW / width : Infinity;
  const zoom = Math.max(cam.minZoom, Math.min(maxZoom, free / Math.max(1, y1 - y0), across));
  const offset = (top + bottom) / 2 - cam.viewH / 2; // screen px from the screen centre to the free-area centre
  return { y: (y0 + y1) / 2 - offset / zoom, zoom };
}
