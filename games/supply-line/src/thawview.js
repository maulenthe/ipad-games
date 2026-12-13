// Map 12 „Eisgang“ (Kapitel III, winter rule): until the ice breaks, every link over the ice gets a pale dashed line
// and a crack mark at its middle – the player sees which ways the thaw will take. In the last build phases before
// the thaw (CONFIG.thaw.warn) the marks pulse. Drawn by render.js after the ways (camera transform of the frame).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { iceLinks, thawAhead } from './sim/thaw.js';
import { centerOf, linkMid } from './sim/network.js';

const TAU = Math.PI * 2;

export function drawIceLinks(ctx, state, T, zoom, now) {
  const at = thawAhead(state);
  if (at == null) return;
  const list = iceLinks(state);
  if (!list.length) return;
  const C = (CONFIG.dayPlate.includes(state.mapId) ? THEME.winterArtDay : THEME.winterArt).thaw; // ART Y step 4
  const px = 1 / zoom;
  const soon = state.wave >= at - CONFIG.thaw.warn;
  const pulse = soon ? 0.6 + 0.4 * Math.sin(now * TAU / 1.4) : 1;
  ctx.save();
  ctx.globalAlpha = C.alpha * pulse;
  ctx.strokeStyle = C.line;
  ctx.lineWidth = C.width * px;
  ctx.setLineDash([C.dash * px, C.dash * px]);
  ctx.beginPath();
  for (const l of list) {
    const a = centerOf(l.a);
    const b = centerOf(l.b);
    ctx.moveTo(a.x * T, a.y * T);
    ctx.lineTo(b.x * T, b.y * T);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Crack mark: a light disc with a dark zigzag across the link, screen size.
  ctx.globalAlpha = 1;
  const r = C.mark * px;
  for (const l of list) {
    const m = linkMid(l);
    const x = m.x * T;
    const y = m.y * T;
    ctx.fillStyle = C.disc ?? C.line;
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.crack;
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.15, y - r * 0.75);
    ctx.lineTo(x + r * 0.2, y - r * 0.2);
    ctx.lineTo(x - r * 0.2, y + r * 0.15);
    ctx.lineTo(x + r * 0.15, y + r * 0.75);
    ctx.stroke();
  }
  ctx.restore();
}
