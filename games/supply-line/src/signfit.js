// POLISH 2 „Schilder auf Gegnern und Gebäuden“ (QA 04.–06.12., Art 05.12.): map signs never lie under a card or the
// HUD, and an edge sign over live enemies turns see-through. Pure screen maths, no DOM; rects { left, top, right, bottom }.
import { CONFIG } from './config.js';

const hit = (r, a) => !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom);
const moved = (r, dx, dy) => ({ left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy });
const inView = (r, v) => r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom;

/**
 * Smallest move { dx, dy } that takes rect r off every rect in `avoid` and keeps it inside `view`: { dx: 0, dy: 0 }
 * when r is free, null when no place next to the covering cards is free (the caller leaves the sign out).
 * Moves into the view first, then tries above, below, left and right of each covering rect, and once more from each
 * of these places.
 */
export function fitRect(r, avoid, view, gap = CONFIG.signFit.gap) {
  const free = (q) => inView(q, view) && !avoid.some((a) => a && hit(q, a));
  // First into the view (a label cut by the screen edge), then off the cards.
  const cx = Math.max(view.left - r.left, Math.min(0, view.right - r.right));
  const cy = Math.max(view.top - r.top, Math.min(0, view.bottom - r.bottom));
  if (free(moved(r, cx, cy))) return { dx: cx, dy: cy };
  let best = null;
  const tryFrom = (dx0, dy0, depth) => {
    const q = moved(r, dx0, dy0);
    for (const a of avoid) {
      if (!a || !hit(q, a)) continue;
      for (const [dx, dy] of [[0, a.top - gap - q.bottom], [0, a.bottom + gap - q.top], [a.left - gap - q.right, 0], [a.right + gap - q.left, 0]]) {
        const mx = dx0 + dx;
        const my = dy0 + dy;
        const cost = Math.abs(mx) + Math.abs(my);
        if (best && cost >= best.cost) continue;
        if (free(moved(r, mx, my))) best = { dx: mx, dy: my, cost };
        else if (depth > 0) tryFrom(mx, my, depth - 1);
      }
    }
  };
  tryFrom(cx, cy, 1);
  if (!best || best.cost > CONFIG.signFit.maxMove) return null;
  return { dx: best.dx, dy: best.dy };
}

/** Number of screen points `foes` ([[x, y]]) inside rect r grown by `pad` px. */
export function foesUnder(r, foes, pad = CONFIG.signFit.foePad) {
  let n = 0;
  for (const [x, y] of foes) if (x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad) n++;
  return n;
}
