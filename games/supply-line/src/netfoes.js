// SL-052 Netz-Gegner (probe): view layer for saboteurs and cut links, drawn on top of the map after render.js
// (render.js and theme.js are in Codex' work list, CODEX.md – this layer moves into render.js once they are free).
// ART.md E1: violet attacks the network; every net enemy shows its target before it gets there.
// ART.md C1 „Gekappt“: dashed red line with a gap in the middle and sparks.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { NET_FOE } from './netfoe-theme.js';
import { t } from './i18n.js';
import { getNetwork, centerOf, linkMid } from './sim/network.js';
import { sabotageTarget, segDist } from './sim/sabotage.js';

const TAU = Math.PI * 2;


/** Nearest point of segment a–b to (px, py). */
function nearOn(px, py, a, b, out) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const k = len2 > 0 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2)) : 0;
  out.x = a.x + k * dx;
  out.y = a.y + k * dy;
  return out;
}

const pt = { x: 0, y: 0 };
// Target per saboteur (view memory): id -> { rev, target }. The scan along the path runs again only when the
// network changed or the saboteur passed the place it aimed at.
const aims = new Map();
function targetOf(state, e) {
  const c = aims.get(e.id);
  if (c && c.rev === state.netRev && c.sab === !!e.sab && (!c.target || c.target.pos >= e.pos)) return c.target;
  const target = sabotageTarget(state, e);
  aims.set(e.id, { rev: state.netRev, sab: !!e.sab, target });
  if (aims.size > 64) aims.delete(aims.keys().next().value);
  return target;
}

/**
 * Draws cut links and saboteur marks. ctx carries the camera transform of the frame (render.js draw), T = tile px,
 * zoom = camera zoom (screen-size lines), now = wall clock seconds (animation only).
 */
export function drawNetFoes(ctx, state, T, zoom, now, aimKey = null) {
  const cuts = state.cuts;
  let any = false;
  for (const k in cuts) { any = true; break; }
  let foes = false;
  for (const e of state.enemies) if (e.hp > 0 && CONFIG.enemies[e.type]?.saboteur) { foes = true; break; }
  if (!any && !foes && !aimKey) return;
  const px = 1 / zoom;
  const net = getNetwork(state);
  ctx.save();
  // QA-Spaß 04.12.: in the build phase the next saboteurs' target link gets the violet ring already (ART.md E1).
  if (aimKey) { const l = net.links.find((x) => x.key === aimKey); if (l) drawAim(ctx, linkMid(l), T, px, now); }
  if (any) for (const l of net.links) if (l.cut) drawCut(ctx, state, l, T, px, now);
  if (foes) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !CONFIG.enemies[e.type]?.saboteur) continue;
      drawSaboteur(ctx, state, e, T, px, now);
    }
  }
  ctx.restore();
}

/** Pulsing violet ring at a link before the wave: at least 18 screen px, so it reads at zoom 0.6. */
function drawAim(ctx, m, T, px, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 5);
  ctx.strokeStyle = NET_FOE.aim;
  ctx.lineWidth = 2.5 * px;
  ctx.globalAlpha = 0.55 + 0.35 * pulse;
  ctx.beginPath();
  ctx.arc(m.x * T, m.y * T, Math.max(0.4 * T, 18 * px), 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawCut(ctx, state, l, T, px, now) {
  const a = centerOf(l.a);
  const b = centerOf(l.b);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const gap = 0.2 / len; // half of the 0.4-tile gap, as a share of the line
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  ctx.strokeStyle = THEME.danger;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 3 * px;
  ctx.setLineDash([4 * px, 4 * px]);
  ctx.beginPath();
  ctx.moveTo(a.x * T, a.y * T); ctx.lineTo((m.x - (b.x - a.x) * gap) * T, (m.y - (b.y - a.y) * gap) * T);
  ctx.moveTo((m.x + (b.x - a.x) * gap) * T, (m.y + (b.y - a.y) * gap) * T); ctx.lineTo(b.x * T, b.y * T);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  // Sparks in the gap: 0.4 s every 2 s.
  if (now % 2 < 0.4) {
    ctx.fillStyle = NET_FOE.spark;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * TAU + now * 9;
      ctx.beginPath(); ctx.arc((m.x + Math.cos(ang) * 0.14) * T, (m.y + Math.sin(ang) * 0.14) * T, 2.2 * px, 0, TAU); ctx.fill();
    }
  }
  // Chip with the seconds until the link works again (the counter: the player knows when goods flow again).
  const s = linkMid(l);
  const text = t('gekappt · {n} s', { n: Math.ceil(state.cuts[l.key] ?? 0) });
  ctx.font = `700 ${Math.round(12 * px)}px ${THEME.font}`;
  const w = ctx.measureText(text).width + 14 * px;
  const y = s.y * T - 18 * px;
  ctx.fillStyle = THEME.panelSolid;
  ctx.strokeStyle = THEME.danger;
  ctx.lineWidth = 1.5 * px;
  ctx.beginPath(); ctx.roundRect(s.x * T - w / 2, y - 10 * px, w, 20 * px, 10 * px); ctx.fill(); ctx.stroke();
  ctx.fillStyle = THEME.danger;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, s.x * T, y + 0.5 * px);
}

function drawSaboteur(ctx, state, e, T, px, now) {
  const S = CONFIG.enemies[e.type].saboteur;
  const r = CONFIG.enemies[e.type].radius * T;
  const x = e.x * T;
  const y = e.y * T;
  const target = e.sabDone ? null : targetOf(state, e);
  if (target) {
    const a = centerOf(target.link.a);
    const b = centerOf(target.link.b);
    nearOn(e.x, e.y, a, b, pt);
    const close = segDist(e.x, e.y, a, b) <= S.reach + 0.05;
    // The target: a pulsing violet ring on the link (where it will be cut), dotted line once it is close.
    const tx = close ? pt.x : linkMid(target.link).x;
    const ty = close ? pt.y : linkMid(target.link).y;
    const pulse = 0.5 + 0.5 * Math.sin(now * 5);
    ctx.strokeStyle = NET_FOE.aim;
    ctx.lineWidth = 2 * px;
    ctx.globalAlpha = 0.55 + 0.35 * pulse;
    ctx.setLineDash([5 * px, 4 * px]);
    ctx.beginPath(); ctx.arc(tx * T, ty * T, (9 + 3 * pulse) * px, 0, TAU); ctx.stroke();
    if (close) {
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([2 * px, 4 * px]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx * T, ty * T); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  // Pincer: two hooks in front (towards the target or up), closing 4× per second while it works.
  const dir = target ? Math.atan2(pt.y * T - y, pt.x * T - x) : -Math.PI / 2;
  const open = e.sab ? 0.25 + 0.25 * Math.abs(Math.sin(now * Math.PI * 4)) : 0.45;
  ctx.strokeStyle = NET_FOE.core;
  ctx.lineWidth = 2 * px;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ang = dir + side * open;
    const bx = x + Math.cos(dir) * r * 0.7;
    const by = y + Math.sin(dir) * r * 0.7;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + Math.cos(ang) * r * 0.7, by + Math.sin(ang) * r * 0.7, bx + Math.cos(dir) * r * 0.8, by + Math.sin(dir) * r * 0.8);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  if (e.sab) {
    // Work progress: violet arc around it, sparks at the pincer.
    const k = Math.min(1, e.sab.t / S.work);
    ctx.strokeStyle = NET_FOE.aim;
    ctx.lineWidth = 3 * px;
    ctx.beginPath(); ctx.arc(x, y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
    if (now % 0.5 < 0.2) {
      ctx.fillStyle = NET_FOE.spark;
      const sx = x + Math.cos(dir) * r * 1.4;
      const sy = y + Math.sin(dir) * r * 1.4;
      ctx.beginPath(); ctx.arc(sx, sy, 2.5 * px, 0, TAU); ctx.fill();
    }
  }
}
