// SL-052 Netz-Gegner (probe): view layer for saboteurs and cut links, drawn on top of the map after render.js
// (render.js and theme.js are in Codex' work list, CODEX.md – this layer moves into render.js once they are free).
// ART.md E1: violet attacks the network; every net enemy shows its target before it gets there.
// ART.md C1 „Gekappt“: dashed red line with a gap in the middle and sparks.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { NET_FOE } from './netfoe-theme.js';
import { t } from './i18n.js';
import { getNetwork, centerOf, linkMid } from './sim/network.js';
import { wayShape } from './wayview.js';
import { pathAt, tracePath } from './waypath.js';
import { sabotageTarget, segDist } from './sim/sabotage.js';
import { sapTarget, jamLeft } from './sim/sapper.js';
import { getMap, pointOnPath, routeLen } from './sim/map.js';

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
export function drawNetFoes(ctx, state, T, zoom, now, aimKey = null, aimDepot = null, zone = null) {
  const cuts = state.cuts;
  let any = false;
  for (const k in cuts) { any = true; break; }
  let foes = false;
  let sappers = false;
  let jammers = false;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = CONFIG.enemies[e.type];
    if (d?.saboteur) foes = true;
    else if (d?.sapper) sappers = true;
    else if (d?.jammer) jammers = true;
  }
  let jams = false;
  for (const b of state.buildings) if (b.jam > 0) { jams = true; break; }
  if (!any && !foes && !aimKey && !sappers && !jams && !jammers && aimDepot == null && !zone) return;
  const px = 1 / zoom;
  const net = getNetwork(state);
  ctx.save();
  // QA-Spaß 04.12. (Probe Störsender): before the wave the radio-hole strip along the path and the ways inside it.
  if (zone) drawJamZone(ctx, state, net, zone, T, px, now);
  // QA-Spaß 04.12.: in the build phase the next saboteurs' target link gets the violet ring already (ART.md E1).
  if (aimKey) { const l = net.links.find((x) => x.key === aimKey); if (l) drawAim(ctx, drawnMid(state, l), T, px, now); }
  if (any) for (const l of net.links) if (l.cut) drawCut(ctx, state, l, T, px, now);
  if (foes) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !CONFIG.enemies[e.type]?.saboteur) continue;
      drawSaboteur(ctx, state, e, T, px, now);
    }
  }
  // SL-052 Sappeur: jammed depots (grey veil, chip with seconds), the next wave's target, sappers and their targets.
  if (jams) for (const b of state.buildings) if (b.jam > 0) drawJam(ctx, b, T, px, now);
  if (aimDepot != null) {
    const b = state.buildings.find((x) => x.id === aimDepot);
    if (b) drawDepotRing(ctx, centerOf(b), T, px, now);
  }
  if (sappers) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !CONFIG.enemies[e.type]?.sapper) continue;
      drawSapper(ctx, state, e, T, px, now);
    }
  }
  if (jammers) drawJammerRings(ctx, state, T, px, now);
  ctx.restore();
}

// SL-052 Störsender (ART E1): one ring per jammer, 0 → range in `pulse` s, alpha 0.30 → 0. More than `maxRings`
// jammers: only the ones nearest to the HQ send visible rings (fixed buffer, no allocation per frame).
const ringPick = [];
function drawJammerRings(ctx, state, T, px, now) {
  const J = CONFIG.enemies.jammer.jammer;
  const hq = state.buildings.find((b) => b.type === 'hq');
  const h = hq ? centerOf(hq) : { x: 0, y: 0 };
  ringPick.length = 0;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !CONFIG.enemies[e.type]?.jammer) continue;
    ringPick.push(e);
  }
  if (ringPick.length > J.maxRings) {
    ringPick.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    ringPick.length = J.maxRings;
  }
  const Z = NET_FOE.zone;
  ctx.strokeStyle = NET_FOE.aim;
  ctx.fillStyle = NET_FOE.aim;
  ctx.lineWidth = 2.5 * px;
  for (const e of ringPick) {
    const k = ((now + e.id * 0.37) % J.pulse) / J.pulse;
    // QA-Spaß 04.12.: the hole is an area (pale fill), its edge reads at zoom 1.
    ctx.globalAlpha = Z.holeFill;
    ctx.beginPath(); ctx.arc(e.x * T, e.y * T, J.range * T, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.3 * (1 - k);
    ctx.beginPath(); ctx.arc(e.x * T, e.y * T, Math.max(1, k * J.range * T), 0, TAU); ctx.stroke();
    // The reach itself: a dashed edge, so the player sees which ways it covers.
    ctx.globalAlpha = Z.edge;
    ctx.setLineDash([3 * px, 6 * px]);
    ctx.beginPath(); ctx.arc(e.x * T, e.y * T, J.range * T, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  // QA-Spaß 04.12. (in the column it was hidden): a beacon above every jammer, drawn over the other enemies –
  // a pulsing violet dot of screen size at the antenna ball, with a dark rim.
  const r = CONFIG.enemies.jammer.radius;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !CONFIG.enemies[e.type]?.jammer) continue;
    const bx = e.x * T;
    const by = (e.y - r * 1.3) * T;
    const pulse = 0.5 + 0.5 * Math.sin((now + e.id * 0.37) * TAU / J.pulse);
    ctx.globalAlpha = 0.35 * pulse;
    ctx.beginPath(); ctx.arc(bx, by, (Z.beacon + 4 * pulse) * px, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = NET_FOE.outline;
    ctx.beginPath(); ctx.arc(bx, by, (Z.beacon + 1.5) * px, 0, TAU); ctx.fill();
    ctx.fillStyle = NET_FOE.core;
    ctx.beginPath(); ctx.arc(bx, by, Z.beacon * px, 0, TAU); ctx.fill();
    ctx.fillStyle = NET_FOE.aim;
  }
  ctx.globalAlpha = 1;
  ringPick.length = 0;
}

// Path of the jammers' routes as one polyline set per map (view cache: mapId|routes → [[x, y, …], …] in tiles).
let zoneCache = { key: '', lines: [] };
const zp = { x: 0, y: 0 };
function zoneLines(state, routes) {
  const key = `${state.mapId}|${routes.join(',')}`;
  if (zoneCache.key === key) return zoneCache.lines;
  const map = getMap(state.mapId);
  const step = CONFIG.enemies.jammer.jammer.scanStep;
  const lines = routes.map((r) => {
    const pts = [];
    const end = routeLen(map, r);
    for (let d = 0; d < end + step; d += step) { pointOnPath(map, Math.min(d, end), zp, r); pts.push(zp.x, zp.y); }
    return pts;
  });
  zoneCache = { key, lines };
  return lines;
}

/**
 * Build phase before a wave with jammers (ART E1, violet = attacks the network): a wide pale strip of 2 × range
 * along the path = where carriers will stand still; the ways inside it are marked violet with a running dash.
 */
function drawJamZone(ctx, state, net, zone, T, px, now) {
  const J = CONFIG.enemies.jammer.jammer;
  const Z = NET_FOE.zone;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = NET_FOE.aim;
  ctx.globalAlpha = Z.strip;
  ctx.lineWidth = 2 * J.range * T;
  for (const pts of zoneLines(state, zone.routes)) {
    ctx.beginPath();
    ctx.moveTo(pts[0] * T, pts[1] * T);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] * T, pts[i + 1] * T);
    ctx.stroke();
  }
  if (zone.links.length) {
    ctx.globalAlpha = Z.way;
    ctx.lineWidth = Z.wayWidth * px;
    ctx.setLineDash([Z.dash * px, Z.dash * px]);
    ctx.lineDashOffset = -((now * Z.dashSpeed) % (2 * Z.dash)) * px;
    for (const l of net.links) {
      if (!zone.links.includes(l.key)) continue;
      const a = centerOf(l.a);
      const b = centerOf(l.b);
      ctx.beginPath(); ctx.moveTo(a.x * T, a.y * T); ctx.lineTo(b.x * T, b.y * T); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;
}

// Target per sapper (view memory), like `aims` for saboteurs: id -> { rev, sap, target }.
const sapAims = new Map();
function sapTargetOf(state, e) {
  const c = sapAims.get(e.id);
  if (c && c.rev === state.netRev && c.sap === !!e.sap && (!c.target || c.target.pos >= e.pos)) return c.target;
  const target = sapTarget(state, e);
  sapAims.set(e.id, { rev: state.netRev, sap: !!e.sap, target });
  if (sapAims.size > 64) sapAims.delete(sapAims.keys().next().value);
  return target;
}

/** ART E1: dashed violet ring around the depot a sapper aims at (at least 22 screen px). */
function drawDepotRing(ctx, c, T, px, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 5);
  ctx.strokeStyle = NET_FOE.aim;
  ctx.lineWidth = 2.5 * px;
  ctx.globalAlpha = 0.55 + 0.35 * pulse;
  ctx.setLineDash([6 * px, 4 * px]);
  ctx.lineDashOffset = -now * 12 * px;
  ctx.beginPath(); ctx.arc(c.x * T, c.y * T, Math.max(0.75 * T, 22 * px), 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.globalAlpha = 1;
}

/** A jammed depot: grey veil over it, violet cracks, chip „lahm · 23 s“ (the counter: the player knows when it works). */
function drawJam(ctx, b, T, px, now) {
  const c = centerOf(b);
  const x = c.x * T;
  const y = c.y * T;
  ctx.fillStyle = NET_FOE.outline;
  ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.arc(x, y, 0.55 * T, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = NET_FOE.aim;
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    ctx.moveTo(x + Math.cos(a) * 0.12 * T, y + Math.sin(a) * 0.12 * T);
    ctx.lineTo(x + Math.cos(a + 0.25) * 0.3 * T, y + Math.sin(a + 0.25) * 0.3 * T);
    ctx.lineTo(x + Math.cos(a - 0.1) * 0.46 * T, y + Math.sin(a - 0.1) * 0.46 * T);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  const text = t('lahm · {n} s', { n: Math.ceil(jamLeft(b)) });
  ctx.font = `700 ${Math.round(12 * px)}px ${THEME.font}`;
  const w = ctx.measureText(text).width + 14 * px;
  const cy = y - 0.5 * T - 14 * px;
  ctx.fillStyle = THEME.panelSolid;
  ctx.strokeStyle = NET_FOE.aim;
  ctx.lineWidth = 1.5 * px;
  ctx.beginPath(); ctx.roundRect(x - w / 2, cy - 10 * px, w, 20 * px, 10 * px); ctx.fill(); ctx.stroke();
  ctx.fillStyle = NET_FOE.core;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, cy + 0.5 * px);
}

function drawSapper(ctx, state, e, T, px, now) {
  const S = CONFIG.enemies[e.type].sapper;
  const r = CONFIG.enemies[e.type].radius * T;
  const x = e.x * T;
  const y = e.y * T;
  const target = e.sapDone ? null : sapTargetOf(state, e);
  if (!target) return;
  const c = centerOf(target.depot);
  drawDepotRing(ctx, c, T, px, now);
  const close = Math.hypot(c.x - e.x, c.y - e.y) <= S.reach + 0.05;
  if (!close) return;
  // Tunnel: dotted line from the sapper to the depot, the drilled part solid (the counter: stop it before it is through).
  const k = e.sap ? Math.min(1, e.sap.t / S.work) : 0;
  const tx = c.x * T;
  const ty = c.y * T;
  ctx.strokeStyle = NET_FOE.aim;
  ctx.lineWidth = 2 * px;
  ctx.globalAlpha = 0.5;
  ctx.setLineDash([2 * px, 4 * px]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  if (k > 0) {
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 4 * px;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (tx - x) * k, y + (ty - y) * k); ctx.stroke();
    // Work progress: arc around the sapper, sparks at the tunnel head.
    ctx.lineWidth = 3 * px;
    ctx.beginPath(); ctx.arc(x, y, r * 1.5, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
    if (now % 0.5 < 0.2) {
      ctx.fillStyle = NET_FOE.spark;
      ctx.beginPath(); ctx.arc(x + (tx - x) * k, y + (ty - y) * k, 2.5 * px, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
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

/** ART AI: the middle of a link as drawn – on the bent line of its way when the map has living ways. */
function drawnMid(state, l) {
  const w = wayShape(state, l.a.id, l.b.id);
  return w ? pathAt(w.pts, w.L, w.len / 2, { x: 0, y: 0, ux: 1, uy: 0 }) : linkMid(l);
}

function drawCut(ctx, state, l, T, px, now) {
  const a = centerOf(l.a);
  const b = centerOf(l.b);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const gap = 0.2 / len; // half of the 0.4-tile gap, as a share of the line
  const m = drawnMid(state, l);
  const way = wayShape(state, l.a.id, l.b.id);
  ctx.strokeStyle = THEME.danger;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 3 * px;
  ctx.setLineDash([4 * px, 4 * px]);
  ctx.beginPath();
  if (way) {
    // ART AI: the red dashes follow the bent way, with the 0.4-tile gap in its middle
    tracePath(ctx, way.pts, way.L, 0, way.len / 2 - 0.2, T);
    tracePath(ctx, way.pts, way.L, way.len / 2 + 0.2, way.len, T);
  } else {
    ctx.moveTo(a.x * T, a.y * T); ctx.lineTo((m.x - (b.x - a.x) * gap) * T, (m.y - (b.y - a.y) * gap) * T);
    ctx.moveTo((m.x + (b.x - a.x) * gap) * T, (m.y + (b.y - a.y) * gap) * T); ctx.lineTo(b.x * T, b.y * T);
  }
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
  const s = m;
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
