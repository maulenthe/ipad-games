// Placement preview at the finger (Code-Atlas Scheibe 28, from render.js): building silhouette, range, minimum range,
// network radius, the tiles a depot adds and the gap to the network. Draws only, keeps no state.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { drawBuildingShape } from './buildingview.js';

const TAU = Math.PI * 2;

/** look = { zoom() → camera zoom of this frame, badge(x, y, color, glyph), signs – render.js's plate sign queue (ART Z) }. */
export function createGhostView(ctx, { zoom, badge, signs }) {
  /** Placement preview at the finger (SL-018): building silhouette, range, minimum range, network radius. */
  function drawGhost(g, T, time) {
    if (!g || g.off) return;
    const cx = g.cx * T;
    const cy = g.cy * T;
    const s = g.size * T;
    ctx.lineWidth = 2;
    if (g.range) {
      ctx.fillStyle = g.ok ? THEME.range : THEME.ghostBad;
      ctx.strokeStyle = g.ok ? THEME.rangeEdge : THEME.ghostBadEdge;
      ctx.beginPath(); ctx.arc(cx, cy, g.range * T, 0, TAU); ctx.fill(); ctx.stroke();
      if (g.minRange) {
        ctx.fillStyle = THEME.minRange;
        ctx.strokeStyle = THEME.minRangeEdge;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(cx, cy, g.minRange * T, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (g.gain) {
      // SL-023: tiles the depot adds (green), buildings that come online (green ring with a tick).
      ctx.fillStyle = THEME.netNew;
      for (const [c, r] of g.gain.tiles) ctx.fillRect(c * T + 2, r * T + 2, T - 4, T - 4);
      ctx.strokeStyle = THEME.ok;
      ctx.lineWidth = 2.5;
      for (const o of g.gain.online) {
        ctx.beginPath(); ctx.arc(o.x * T, o.y * T, T * 0.5, 0, TAU); ctx.stroke();
        badge(o.x * T + T * 0.38, o.y * T - T * 0.38, THEME.ok, 'tick');
      }
    }
    if (g.reach && g.reach.d > 0) {
      // Netz verständlich: the gap of an unlinked depot to the network, dashed red with a dot on the network edge.
      const G = CONFIG.netGap;
      ctx.strokeStyle = THEME.danger;
      ctx.lineWidth = Math.max(T * G.line, 2.5 / zoom());
      ctx.setLineDash([T * G.dash, T * G.gap]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(g.reach.x * T, g.reach.y * T); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = THEME.danger;
      ctx.beginPath(); ctx.arc(g.reach.x * T, g.reach.y * T, T * 0.1, 0, TAU); ctx.fill();
    }
    if (g.net) {
      ctx.strokeStyle = g.ok ? THEME.netRing : THEME.ghostBadEdge;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, g.net * T, 0, TAU); ctx.stroke();
    }
    if (g.serves) {
      // SL-014: towers a new Wartungshalle would reach get a ring.
      ctx.strokeStyle = g.ok ? THEME.service : THEME.ghostBadEdge;
      ctx.lineWidth = 2;
      for (const t of g.serves) { ctx.beginPath(); ctx.arc(t.x * T, t.y * T, T * 0.48, 0, TAU); ctx.stroke(); }
    }
    if (g.support) {
      ctx.strokeStyle = g.ok ? (g.service ? THEME.service : THEME.signal) : THEME.ghostBadEdge;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.arc(cx, cy, g.support * T, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    const x = g.col * T;
    const y = g.row * T;
    ctx.globalAlpha = g.ok ? 0.75 : 0.45;
    drawBuildingShape(ctx, g.type, x, y, s, null, time, null);
    ctx.globalAlpha = 1;
    // Frame: brass = you can build here, red with a cross = you cannot (not by colour alone).
    ctx.strokeStyle = g.ok ? THEME.gold : THEME.danger;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, THEME.radius); ctx.stroke();
    if (!g.ok) {
      ctx.beginPath();
      ctx.moveTo(x + s * 0.25, y + s * 0.25); ctx.lineTo(x + s * 0.75, y + s * 0.75);
      ctx.moveTo(x + s * 0.75, y + s * 0.25); ctx.lineTo(x + s * 0.25, y + s * 0.75);
      ctx.stroke();
    }
    // ART Z (Art 13.12.): the ghost's text is a plate sign – above the ghost (the finger is below), never a chip.
    if (g.label) {
      const good = !g.breaks && ((g.gain && g.gain.count) || g.air > 0 || g.airTwice || g.fronts?.length);
      signs.push({ text: `${good ? '✓' : '⚠'} ${g.label}`, mark: good ? '✓' : '⚠', kind: good ? 'good' : 'lack', x: cx, y: cy, r: s / 2, hold: true, up: true, key: 'ghost' });
    }
  }

  return drawGhost;
}
