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

export function clampCamera(cam, loose = false) {
  if (!cam.bounds) return;
  const { minX, minY, maxX, maxY } = cam.bounds;
  if (cam.edge == null || loose) { // loose: only the centre stays on the board (main-menu drift)
    cam.x = Math.max(minX, Math.min(maxX, cam.x));
    cam.y = Math.max(minY, Math.min(maxY, cam.y));
    return;
  }
  // POLISH 2 „Kamera zeigt Schwarz“ (Art B5.4): at most cam.edge world px of table beside the board.
  const r = panRange(cam, cam.zoom, maxX - minX, maxY - minY, cam.edge, cam.top ?? 0, cam.bottom ?? cam.viewH);
  cam.x = minX + Math.max(r.x0, Math.min(r.x1, cam.x - minX));
  cam.y = minY + Math.max(r.y0, Math.min(r.y1, cam.y - minY));
}

/**
 * POLISH 2 „Kamera zeigt Schwarz“ (QA 04.–05.12., Art B5.4): camera centres { x0, x1, y0, y1 } at `zoom` for a
 * board of w × h world px that show at most `edge` world px of table beside it. Above the map the table counts from
 * the top bar (screen y `top`), below it from the build bar (screen y `bottom`): the HUD covers the rest. A board
 * narrower (or lower) than that space stays centred in it.
 */
export function panRange(cam, zoom, w, h, edge, top = 0, bottom = cam.viewH) {
  const halfW = cam.viewW / 2 / zoom;
  let x0 = halfW - edge;
  let x1 = w - halfW + edge;
  if (x0 > x1) x0 = x1 = w / 2;
  let y0 = (cam.viewH / 2 - top) / zoom - edge; // the map top at most `edge` below the top bar
  let y1 = h - (bottom - cam.viewH / 2) / zoom + edge; // the map bottom at most `edge` above the build bar
  if (y0 > y1) y0 = y1 = (y0 + y1) / 2;
  return { x0, x1, y0, y1 };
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

/**
 * Art 2026-12-01: camera x that moves the world span [x0, x1] (world px) left of a panel on the right
 * (screen x `panelLeft`, `margin` px gap). Returns cam.x unchanged if the span is already clear of the panel.
 * The span never moves past the left screen edge (`margin`): a span too wide for the free area keeps its left edge.
 */
export function revealLeftOf(cam, x0, x1, panelLeft, margin = 0) {
  const right = (x1 - cam.x) * cam.zoom + cam.viewW / 2;
  if (right <= panelLeft - margin) return cam.x;
  const left = (x0 - cam.x) * cam.zoom + cam.viewW / 2;
  const shift = Math.min(right - (panelLeft - margin), Math.max(0, left - margin)); // screen px to the left
  return cam.x + shift / cam.zoom;
}

/**
 * Clean-Pass 2026-12-03 (CEO, Eisenkessel W9): a start view never puts map rows under the top bar. The world top
 * edge lies at or below screen y `top` (bottom edge of the top bar). Returns the view with y moved if needed.
 */
export function belowBar(view, viewH, top) {
  const maxY = (viewH / 2 - top) / view.zoom; // cam.y at which world y 0 meets screen y `top`
  return view.y > maxY ? { ...view, y: maxY } : view;
}

/**
 * Clean-Pass 2026-12-03 (CEO, Eisenkessel W9): rows [first, last] the start view fits between the top bar and the
 * build bar, or null for the plain view. v = map camera { col, row, rows? }; underBar: the plain view puts the map
 * top under the top bar; total: map rows; C = CONFIG.camera ({ topSnap, focusBelow }).
 * Named rows near the map top start at row 0; a plain view under the bar shows row 0 to focusBelow rows below the focus.
 */
export function startRows(v, underBar, total, C) {
  if (v.rows) return [v.rows[0] <= C.topSnap ? 0 : v.rows[0], v.rows[1]];
  if (!underBar) return null;
  return [0, Math.min(total - 1, v.row + C.focusBelow)];
}

/** Clean-Pass 2026-12-03: a band that starts within `snap` world px of the map top starts at the map top. */
export function snapTop(y0, snap) {
  return y0 <= snap ? 0 : y0;
}

/**
 * Art 2026-12-01 („Netz-Ansicht“): view { x, y, zoom } that fits the world box { x0, y0, x1, y1 } into the
 * free screen rectangle { left, top, right, bottom }. Zoom never above `maxZoom`, never below cam.minZoom.
 */
export function fitBoxView(cam, box, free, maxZoom) {
  const w = Math.max(1, free.right - free.left);
  const h = Math.max(1, free.bottom - free.top);
  const zoom = Math.max(cam.minZoom, Math.min(maxZoom, w / Math.max(1, box.x1 - box.x0), h / Math.max(1, box.y1 - box.y0)));
  const ox = (free.left + free.right) / 2 - cam.viewW / 2; // screen px from the screen centre to the free-area centre
  const oy = (free.top + free.bottom) / 2 - cam.viewH / 2;
  return { x: (box.x0 + box.x1) / 2 - ox / zoom, y: (box.y0 + box.y1) / 2 - oy / zoom, zoom };
}

/** U9: is the screen point p inside one of the rects { left, top, right, bottom }? */
function under(p, rects) {
  for (const r of rects) if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) return true;
  return false;
}

/** U9: does the screen box from a to b (top left, bottom right) meet one of the rects { left, top, right, bottom }? */
function meets(a, b, rects) {
  for (const r of rects) if (a.x < r.right && b.x > r.left && a.y < r.bottom && b.y > r.top) return true;
  return false;
}

/**
 * U9 „Karte frei“ (POLISH 2): zooms to try for a clear start view – the view's own zoom first, then one step out,
 * one step in, two out, two in … (factor `step`), all within [lo, hi].
 */
export function zoomTries(zoom, lo, hi, step) {
  const out = [zoom];
  for (let k = 1; k < 40; k++) {
    const down = zoom * step ** k;
    const up = zoom / step ** k;
    if (down < lo - 1e-6 && up > hi + 1e-6) break;
    if (down >= lo - 1e-6) out.push(down);
    if (up <= hi + 1e-6) out.push(up);
  }
  return out;
}

/**
 * U9 „Karte frei“ (POLISH 2, CEO/Gesellschafter 03.12.): a start view that puts no path tile under the HUD.
 * pts = path tile centres (world px), hq = world box { x0, y0, x1, y1 } of the HQ that lies on screen, not under the HUD,
 * covers = screen rects of the HUD, map = { w, h } (world px), o = { T, zooms, reach, step, top, edge, bottom }. For each
 * zoom in `zooms` (in order) the view moves at most `reach` tiles (in `step` tiles) inside viewRange (the map top
 * below the top bar, at most `edge` world px of table beside the board). A path tile off screen
 * is fine – the player pans there. Returns the first clear view with the shortest move, else the view with the
 * fewest covered tiles ({ x, y, zoom, hidden }).
 */
export function clearView(cam, view, pts, hq, covers, map, o) {
  let best = null;
  for (const zoom of o.zooms) {
    let here = null;
    const r = viewRange(cam, zoom, map.w, map.h, o.top, o.edge, o.bottom);
    for (let dy = -o.reach; dy <= o.reach; dy += o.step) {
      for (let dx = -o.reach; dx <= o.reach; dx += o.step) {
        const x = Math.max(r.x0, Math.min(r.x1, view.x + dx * o.T));
        const y = Math.max(r.y0, Math.min(r.y1, view.y + dy * o.T));
        const at = { ...cam, x, y, zoom };
        const a = worldToScreen(at, hq.x0, hq.y0);
        const b = worldToScreen(at, hq.x1, hq.y1);
        if (a.x < 0 || a.y < 0 || b.x > cam.viewW || b.y > cam.viewH || meets(a, b, covers)) continue;
        let hidden = 0;
        for (const [px, py] of pts) {
          const p = worldToScreen(at, px, py);
          if (p.x < 0 || p.y < 0 || p.x > cam.viewW || p.y > cam.viewH) continue;
          if (under(p, covers) && ++hidden > (here?.hidden ?? Infinity)) break; // already worse than the best here
        }
        const move = Math.hypot(x - view.x, y - view.y) / o.T;
        if (!here || hidden < here.hidden || (hidden === here.hidden && move < here.move)) here = { x, y, zoom, hidden, move };
      }
    }
    if (here && (!best || here.hidden < best.hidden)) best = here;
    if (best?.hidden === 0) break;
  }
  return best ? { x: best.x, y: best.y, zoom: best.zoom, hidden: best.hidden } : { ...view, hidden: -1 };
}

/**
 * U9 „Karte frei“ + „Kamera zeigt Schwarz“ (POLISH 2, Art B5.4): camera centres { x0, x1, y0, y1 } at `zoom` that
 * show at most `edge` world px of table beside the board (map w × h world px). The map top never lies under the top
 * bar (screen y `top`, as belowBar); below the map, table may also fill the band under the build bar (screen y
 * `bottom` and down). A map narrower (or lower) than the screen stays centred (or under the bar).
 */
export function viewRange(cam, zoom, w, h, top, edge, bottom = cam.viewH) {
  const r = panRange(cam, zoom, w, h, edge, top, bottom);
  const yTop = (cam.viewH / 2 - top) / zoom; // cam.y at which the map top meets the top bar
  const y1 = Math.min(yTop, r.y1);
  return { ...r, y0: Math.min(r.y0, y1), y1 };
}
