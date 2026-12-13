// Marks after a tap on the preview's supply line (Code-Atlas Scheibe 29, from render.js): rings on the towers that
// stood empty and the free tile for the advised depot. Draws only, keeps no state.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { centerOf } from './sim/network.js';

/**
 * Spielgefühl (v0.65.0, QA 2026-12-01): after a tap on the supply line of the preview, every tower that stood
 * empty in the last wave gets a pulsing dashed ring and its empty time („14 s leer“). Longest first: red, else orange.
 */
export function drawDryMarks(ctx, state, dry, T, now) {
  if (!dry) return;
  const fade = Math.min(1, dry.left / 0.6);
  const pulse = 0.5 + 0.5 * Math.sin(now * 4);
  const top = dry.list[0]?.secs ?? 0;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(T * 0.28)}px ${THEME.font}`;
  for (const { id, secs } of dry.list) {
    const b = state.buildings.find((x) => x.id === id);
    if (!b) continue;
    const c = centerOf(b);
    const col = secs >= top ? THEME.danger : THEME.warn;
    const x = c.x * T;
    const y = c.y * T;
    ctx.globalAlpha = fade * (0.65 + 0.35 * pulse);
    ctx.strokeStyle = col;
    ctx.lineWidth = T * 0.09;
    ctx.setLineDash([T * 0.2, T * 0.14]);
    ctx.beginPath(); ctx.arc(x, y, T * (0.62 + 0.06 * pulse), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const text = t('{n} s leer', { n: secs });
    const w = ctx.measureText(text).width + T * 0.3;
    const ly = y - T * 1.05;
    ctx.globalAlpha = fade;
    ctx.fillStyle = THEME.panel;
    ctx.beginPath(); ctx.roundRect(x - w / 2, ly - T * 0.21, w, T * 0.42, T * 0.21); ctx.fill();
    ctx.fillStyle = col;
    ctx.fillText(text, x, ly + T * 0.01);
  }
  // QA 2026-12-02 (Rostfluss W5): the free tile for the advised depot – dashed square in the network colour, „+ Depot“.
  if (dry.spot) {
    const size = CONFIG.buildings.depot.size * T;
    const x = dry.spot.col * T;
    const y = dry.spot.row * T;
    ctx.globalAlpha = fade * (0.7 + 0.3 * pulse);
    ctx.fillStyle = THEME.ok;
    ctx.globalAlpha *= 0.18;
    ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = fade * (0.7 + 0.3 * pulse);
    ctx.strokeStyle = THEME.ok;
    ctx.lineWidth = T * 0.08;
    ctx.setLineDash([T * 0.18, T * 0.12]);
    ctx.strokeRect(x + T * 0.04, y + T * 0.04, size - T * 0.08, size - T * 0.08);
    ctx.setLineDash([]);
    const text = '+ Depot';
    const w = ctx.measureText(text).width + T * 0.3;
    const ly = y - T * 0.32;
    ctx.globalAlpha = fade;
    ctx.fillStyle = THEME.panel;
    ctx.beginPath(); ctx.roundRect(x + size / 2 - w / 2, ly - T * 0.21, w, T * 0.42, T * 0.21); ctx.fill();
    ctx.fillStyle = THEME.ok;
    ctx.fillText(text, x + size / 2, ly + T * 0.01);
  }
  ctx.restore();
}
