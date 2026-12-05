// QA-Spaß 05.12. (Zielwahl „Netz“, 7/10): after the panel closes the map shows which tower hunts net enemies.
// A tower on target mode 'net' carries a small violet antenna (mast, head, two radio arcs) at its lower right corner –
// the colour of the net enemies (ART.md E1). The veteran chevrons sit on the left side, so both marks never overlap.
// Pure view: reads b.target, changes nothing.
import { def, centerOf } from './sim/network.js';
import { NET_FOE } from './netfoe-theme.js';

/** Antenna geometry in tiles (offset from the tower centre, mast height), minPx = mast height at least in screen px. */
export const NET_AIM = { dx: 0.34, dy: 0.36, h: 0.3, arc: 0.11, minPx: 12 };

/** Towers that show the antenna: [building]. */
export function netAimTowers(state) {
  return state.buildings.filter((b) => b.target === 'net' && def(b.type).tower);
}

/** ctx carries the camera transform (render.js layer 7), T = tile px, zoom = camera zoom. */
export function drawNetAims(ctx, state, T, zoom) {
  const list = netAimTowers(state);
  if (!list.length) return;
  const px = 1 / zoom;
  const h = Math.max(NET_AIM.h * T, NET_AIM.minPx * px);
  const k = h / (NET_AIM.h * T);
  const arc = NET_AIM.arc * T * k;
  ctx.save();
  ctx.lineCap = 'round';
  for (const b of list) {
    const c = centerOf(b);
    const x = (c.x + NET_AIM.dx) * T;
    const y = (c.y + NET_AIM.dy) * T;
    const top = y - h;
    // Dark outline first (readable on snow and on dark ground), then the violet mast and arcs.
    for (const [color, w] of [[NET_FOE.outline, 4.5], [NET_FOE.body, 2.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w * px;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, top);
      ctx.stroke();
      for (const r of [arc, arc * 1.8]) {
        ctx.beginPath();
        ctx.arc(x, top, r, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = NET_FOE.core;
    ctx.beginPath();
    ctx.arc(x, top, Math.max(0.05 * T, 2.5 * px), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
