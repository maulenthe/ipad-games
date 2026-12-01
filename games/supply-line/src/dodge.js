// Lesbarkeit (v0.45.4): a card on the map never covers the enemy path.
// Pure helpers (no DOM): main.js measures the candidate slots of a card on screen,
// asks how much path lies under each one and moves the card to the best slot.
import { TERRAIN } from './sim/map.js';

/**
 * Number of path tiles under a world rectangle { x, y, w, h } (world px, tile size T).
 * Tiles outside the map count as free.
 */
export function pathTilesUnder(map, rect, T) {
  const c0 = Math.max(0, Math.floor(rect.x / T));
  const r0 = Math.max(0, Math.floor(rect.y / T));
  const c1 = Math.min(map.cols - 1, Math.floor((rect.x + rect.w) / T));
  const r1 = Math.min(map.rows - 1, Math.floor((rect.y + rect.h) / T));
  let n = 0;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) if (map.terrain[r * map.cols + c] === TERRAIN.path) n++;
  }
  return n;
}

/**
 * Picks the slot for a card. slots: [{ id, cost }] in order of preference (cost = path tiles under it).
 * The card stays where it is while its slot is free or no other slot is better (no jumping back and forth).
 * Else it takes the first slot with the lowest cost. Returns the slot id, or null without slots.
 */
export function pickSlot(slots, current = null) {
  if (!slots.length) return null;
  let best = slots[0];
  for (const s of slots) if (s.cost < best.cost) best = s;
  const here = slots.find((s) => s.id === current);
  if (here && (here.cost === 0 || here.cost <= best.cost)) return here.id;
  return best.id;
}

/**
 * QA 2026-11-30: a toast never covers the ✓ button and its price.
 * toast, avoid: screen rectangles { x, y, w, h } (avoid may be null). gap = free space between them (px),
 * minTop / maxBottom = the screen band the toast may use. Returns the vertical shift in px
 * (0 = the toast stays, < 0 = up, > 0 = down). Up comes first; down only if up leaves the band.
 */
export function toastShift(toast, avoid, gap, minTop, maxBottom) {
  if (!avoid) return 0;
  const apart = toast.x + toast.w + gap <= avoid.x || avoid.x + avoid.w + gap <= toast.x
    || toast.y + toast.h + gap <= avoid.y || avoid.y + avoid.h + gap <= toast.y;
  if (apart) return 0;
  const up = avoid.y - gap - toast.h;
  if (up >= minTop) return up - toast.y;
  const down = avoid.y + avoid.h + gap;
  if (down + toast.h <= maxBottom) return down - toast.y;
  return Math.max(minTop, Math.min(up, maxBottom - toast.h)) - toast.y;
}

/**
 * QA 2026-12-01: an open window (research, campaign, report) is always free to read.
 * While a window is open the toast sits above it, in the free band at the top of the screen.
 * toastH = toast height (px), panelTop = top edge of the window (px), top / gap from CONFIG.toast.window.
 * Returns true when the toast fits above the window; else it waits until the window is closed.
 */
export function toastFitsAbove(toastH, panelTop, top, gap) {
  return top + toastH + gap <= panelTop;
}

/**
 * QA 2026-12-01: the wave preview (bottom right) never covers the build tabs, the build hint is never cut.
 * tabs = screen rectangle { x, y, w, h } of the tab row (centred), rightEdge = right edge of the preview (px),
 * gap = free space between preview and tabs. The build hint is centred like the tabs: as wide as the tabs at most,
 * it stays inside their span. Returns { preview, hint }: the largest widths in px.
 */
export function bottomRoom(tabs, rightEdge, gap) {
  return { preview: Math.max(0, Math.floor(rightEdge - (tabs.x + tabs.w) - gap)), hint: Math.floor(tabs.w) };
}
