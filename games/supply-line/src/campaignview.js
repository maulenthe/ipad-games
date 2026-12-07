// SLC-022 Feldzug-Karte (CEO 05.12.) with Art Bible H2 (Art 05.12., 13:37): the campaign is a model railway board.
// Three chapter fields side by side (title picture, biome ground while it is missing), every map a brass ring
// (nodeview.js, the depot look). H2.3: a line between two won maps is a track (two brass rails on sleepers), a line
// with one won end a dashed path, a line with no won end a row of dots; a line over a chapter seam runs through a
// tunnel portal. The deliveries to the picked map show a band in their colour and an arrow; the chosen one runs as a
// small train. A new track grows once from the newly won ring. H2.4: won = lamp on in the chapter light with a soft
// glow, 3 stars = a second ring, the next map carries the HQ flag. H2.2: names and stars drawn with a dark outline;
// lines never cross a name (clipped around it). All values in THEME.campaignNet.
// Pure part (netPoint, netNodes, linkLooks, supplyColor, trainAt, seamPoint, nameBox, newTracks) is tested;
// drawCampaignNet draws into a canvas.
import { CONFIG } from './config.js';
import { THEME, biomeOf, hexAlpha } from './theme.js';
import { drawRingNode } from './nodeview.js';
import { chainsOf } from './hallview.js';

const V = () => THEME.campaignNet;
const TAU = Math.PI * 2;

/** Index of the chapter a map belongs to (CONFIG.campaign.chapters, by campaign order), -1 outside every chapter. */
export function chapterOf(mapId) {
  const order = CONFIG.campaign.order;
  const i = order.indexOf(mapId);
  let k = -1;
  CONFIG.campaign.chapters.forEach((c, j) => { if (c.first && order.indexOf(c.first) <= i) k = j; });
  return i < 0 ? -1 : k;
}

/** Pixel centre of a map in a net of w × h px (chapter fields side by side, CONFIG.campaignNet.pos inside a field). */
export function netPoint(mapId, w, h) {
  const k = chapterOf(mapId);
  const p = CONFIG.campaignNet.pos[mapId];
  if (k < 0 || !p) return null;
  const n = CONFIG.campaign.chapters.length;
  const fw = w / n;
  const { top, bottom } = V().pad;
  return { x: fw * k + p[0] * fw, y: top + p[1] * (h - top - bottom), chapter: k };
}

/** All maps with their centre: [{ id, x, y, chapter }] in campaign order (maps without a place left out). */
export function netNodes(w, h) {
  return CONFIG.campaign.order.map((id) => ({ id, ...netPoint(id, w, h) })).filter((n) => n.x !== undefined);
}

/**
 * Colour of the delivery of a map (H2.3, Bausätze v0.164.0): a building kit in the chain colour of the building,
 * research (a Weiche or FP) in THEME.research, anything else brass. null = the map delivers nothing.
 */
export function supplyColor(mapId) {
  const s = CONFIG.campaignNet.supply[mapId];
  if (!s) return null;
  const kits = Object.keys(s.kits ?? {});
  if (kits.includes('switch') || s.look === 'fp') return THEME.research;
  for (const k of kits) {
    const letter = CONFIG.buildings[k] ? chainsOf(null, k)[0] : null;
    if (letter && THEME.chain[letter]) return THEME.chain[letter];
  }
  return THEME.brass;
}

/** Key of a line, the same both ways. */
export const trackKey = (a, b) => (a < b ? `${a}~${b}` : `${b}~${a}`);

/**
 * How every line looks (pure). won = Set of map ids won on the shown difficulty, pick = the picked map, offers = the
 * deliveries to pick (from front.js), chosen = map id of the chosen delivery or null.
 * Returns [{ a, b, key, road, state: 'locked' | 'open' | 'won', seam, toPick: from-id | null, chosen }].
 */
export function linkLooks(won, pick, offers = [], chosen = null) {
  const offerFrom = new Set(offers.map((o) => o.from));
  const out = [];
  const add = (a, b, road) => {
    const n = (won.has(a) ? 1 : 0) + (won.has(b) ? 1 : 0);
    const from = road ? null : b === pick && offerFrom.has(a) ? a : a === pick && offerFrom.has(b) ? b : null;
    out.push({ a, b, key: trackKey(a, b), road, state: ['locked', 'open', 'won'][n], seam: chapterOf(a) !== chapterOf(b),
      toPick: from, chosen: !!from && from === chosen });
  };
  for (const [a, b] of CONFIG.campaignNet.links) add(a, b, false);
  for (const [a, b] of CONFIG.campaignNet.roads) add(a, b, true);
  return out;
}

/**
 * Tracks that are new since the last look (H2.3 „Gleis wächst“): Map key → id of the map it grows from (the later
 * one in campaign order – the map just won). seen = keys shown before; null = never looked, nothing grows.
 */
export function newTracks(looks, seen) {
  const out = new Map();
  if (!seen) return out;
  const order = CONFIG.campaign.order;
  for (const l of looks) {
    if (l.state !== 'won' || seen.has(l.key)) continue;
    out.set(l.key, order.indexOf(l.a) > order.indexOf(l.b) ? l.a : l.b);
  }
  return out;
}

/** The train of the chosen delivery at time t s (pure): f = share of the way, hold = it waits at the target ring. */
export function trainAt(t, still = false, delay = 0) {
  const T = V().train;
  if (still) return { f: T.still, hold: false };
  // Probe Sieg-Fahrt: while new tracks grow, the train waits in its ring (wait = not drawn), then it leaves.
  if (t < delay) return { f: 0, hold: false, wait: true };
  t -= delay;
  const c =((t % (T.run + T.hold)) + T.run + T.hold) % (T.run + T.hold);
  if (c >= T.run) return { f: 1, hold: true };
  const u = c / T.run;
  return { f: u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2, hold: false }; // ease-in-out
}

/** Where the line p → q crosses a chapter seam (net width w): { x, y } or null when both ends lie in one field. */
export function seamPoint(p, q, w) {
  const fw = w / CONFIG.campaign.chapters.length;
  const kp = Math.floor(p.x / fw);
  const kq = Math.floor(q.x / fw);
  if (kp === kq) return null;
  const x = fw * Math.max(kp, kq);
  const f = (x - p.x) / (q.x - p.x || 1);
  return { x, y: p.y + (q.y - p.y) * f };
}

/**
 * SL-070 (QA-Spaß 05.12.): where the kit sign of every delivery to pick stands (pure). Beside the middle of its line,
 * on the side with more room to the ring buttons (box of `.net-node`: THEME.campaignNet.tag.node) and to the signs
 * placed before. looks = linkLooks(...), at = { id: { x, y } }. Returns [{ from, x, y, chosen }].
 */
export function supplyTags(looks, at) {
  const T = V().tag;
  const out = [];
  const room = (x, y) => {
    let best = Infinity;
    for (const n of Object.values(at)) {
      // distance from (x, y) to the button box of the ring
      const dx = Math.max(n.x - T.node.w / 2 - x, 0, x - (n.x + T.node.w / 2));
      const dy = Math.max(n.y + T.node.top - y, 0, y - (n.y + T.node.bottom));
      best = Math.min(best, Math.hypot(dx, dy));
    }
    for (const o of out) best = Math.min(best, Math.hypot(o.x - x, o.y - y) - T.r);
    return best;
  };
  for (const l of looks) {
    if (!l.toPick) continue;
    const from = at[l.toPick];
    const to = at[l.toPick === l.a ? l.b : l.a];
    if (!from || !to) continue;
    const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const nx = -(to.y - from.y) / d;
    const ny = (to.x - from.x) / d;
    const mx = from.x + (to.x - from.x) * T.at;
    const my = from.y + (to.y - from.y) * T.at;
    const sides = [1, -1].map((k) => ({ x: mx + nx * T.off * k, y: my + ny * T.off * k }));
    const [a, b] = sides.map((p) => room(p.x, p.y));
    const p = b > a ? sides[1] : sides[0];
    out.push({ from: l.toPick, x: Math.round(p.x), y: Math.round(p.y), chosen: !!l.chosen });
  }
  return out;
}

/** Box of a map's name and stars under its ring (text width tw px): { x0, y0, x1, y1 }. */
export function nameBox(n, tw) {
  const N = V().name;
  return { x0: n.x - tw / 2 - 3, y0: n.y + N.dy - N.size + 1, x1: n.x + tw / 2 + 3, y1: n.y + N.starDy + 4 };
}

/**
 * POLISH 4 (QA 05.–06.12., Feldzug): distance from the target ring's centre to the arrow tip. A delivery that arrives
 * from below would put its head on the name under the ring (and the name clip hid it): the head moves back along its
 * line until head and base lie outside the name box. to = ring centre, (ux, uy) = direction of travel, gap = ring
 * edge, size = head length, box = nameBox(to, …) or null.
 */
export function arrowGap(to, ux, uy, gap, size, box) {
  if (!box) return gap;
  // the ray from the centre backwards (−u) against the box: entry and exit distance (slab method)
  let tIn = 0;
  let tOut = Infinity;
  for (const [o, d, lo, hi] of [[to.x, -ux, box.x0, box.x1], [to.y, -uy, box.y0, box.y1]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return gap; continue; }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    tIn = Math.max(tIn, Math.min(a, b));
    tOut = Math.min(tOut, Math.max(a, b));
  }
  if (tIn > tOut || tOut < gap) return gap; // the line misses the name
  if (gap + size < tIn) return gap; // the whole head stands before the name
  return Math.ceil(tOut) + 2;
}

/**
 * POLISH (QA 07.12., Sieg-Fahrt „Bras⊕oast“): where the train stops before its target ring (distance from the centre).
 * Arriving from below it stops before the name, like the arrow (arrowGap); the kit badge rides above the loco
 * (badge.dy), so going up it stops that much lower and stays off the name too.
 */
export function trainEnd(to, ux, uy, gap, box) {
  const T = V().train;
  const raw = arrowGap(to, ux, uy, gap, T.locoW + T.badge.r, box);
  return raw > gap && uy < 0 ? raw + (-uy) * (T.badge.r - T.badge.dy) : raw;
}

// ---------- drawing ----------

const pictures = new Map(); // src -> Image (loaded) | null (loading or missing)
function picture(src, redraw) {
  if (!src || typeof Image === 'undefined') return null;
  if (pictures.has(src)) return pictures.get(src);
  pictures.set(src, null);
  const img = new Image();
  img.onload = () => { pictures.set(src, img); redraw(); };
  img.src = src;
  return null;
}

/** Draws the chapter fields: picture as cover (dimmed, grey when locked), else the biome ground; vignette, seam. */
function drawFields(ctx, w, h, locked, redraw) {
  const v = V();
  const chapters = CONFIG.campaign.chapters;
  const fw = w / chapters.length;
  chapters.forEach((c, k) => {
    const x = fw * k;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, 0, fw, h); ctx.clip();
    ctx.fillStyle = biomeOf(c.biome).ground;
    ctx.fillRect(x, 0, fw, h);
    const img = picture(c.net ?? c.image, redraw);
    if (img) {
      const sc = Math.max(fw / img.width, h / img.height);
      const iw = img.width * sc;
      const ih = img.height * sc;
      ctx.globalAlpha = locked[k] ? v.picLocked : v.picA;
      if (locked[k] && 'filter' in ctx) ctx.filter = `grayscale(${v.picGrey})`;
      ctx.drawImage(img, x + (fw - iw) / 2, (h - ih) / 2, iw, ih);
      if ('filter' in ctx) ctx.filter = 'none';
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = v.shade;
    ctx.fillRect(x, 0, fw, h);
    // H2.2 vignette: dark edge, clear middle
    const g = ctx.createRadialGradient(x + fw / 2, h / 2, Math.min(fw, h) * 0.3, x + fw / 2, h / 2, Math.hypot(fw, h) / 2);
    g.addColorStop(0, hexAlpha(v.vignette, 0));
    g.addColorStop(1, hexAlpha(v.vignette, v.vignetteA));
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, fw, h);
    ctx.restore();
    if (k) {
      ctx.fillStyle = v.seam;
      ctx.fillRect(Math.round(x) - 1, 0, 2, h);
    }
  });
}

/** The parts of the line p → q (shortened by `gap` at both ends) that are drawn: around a seam portal it stays open. */
function pieces(p, q, gap, w) {
  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const ux = (q.x - p.x) / d;
  const uy = (q.y - p.y) / d;
  const at = (s) => ({ x: p.x + ux * s, y: p.y + uy * s });
  const s0 = gap;
  const s1 = d - gap;
  const seam = seamPoint(p, q, w);
  if (!seam) return { parts: s1 > s0 ? [[at(s0), at(s1)]] : [], ux, uy, seam: null };
  const sm = Math.hypot(seam.x - p.x, seam.y - p.y);
  const hole = V().portal.w / 2 + V().portal.gap;
  const parts = [];
  if (sm - hole > s0) parts.push([at(s0), at(sm - hole)]);
  if (s1 > sm + hole) parts.push([at(sm + hole), at(s1)]);
  return { parts, ux, uy, seam };
}

function stroke(ctx, a, b, color, width, alpha, dash = null, cap = 'butt') {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.setLineDash(dash ?? []);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;
}

/** A track from a to b (H2.3): sleepers across, two brass rails; band = delivery colour between the rails. */
function drawTrack(ctx, a, b, ux, uy, band = null, bandA = 1) {
  const v = V();
  const nx = -uy;
  const ny = ux;
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const S = v.sleeper;
  ctx.strokeStyle = S.color;
  ctx.lineWidth = S.w;
  ctx.beginPath();
  for (let s = S.step / 2; s < d; s += S.step) {
    const cx = a.x + ux * s;
    const cy = a.y + uy * s;
    ctx.moveTo(cx - nx * S.len / 2, cy - ny * S.len / 2);
    ctx.lineTo(cx + nx * S.len / 2, cy + ny * S.len / 2);
  }
  ctx.stroke();
  if (band) stroke(ctx, a, b, band, v.band.w, bandA);
  const g = v.rail.gauge / 2;
  for (const side of [-1, 1]) {
    stroke(ctx, { x: a.x + nx * g * side, y: a.y + ny * g * side }, { x: b.x + nx * g * side, y: b.y + ny * g * side },
      v.rail.color, v.rail.w, v.rail.a);
  }
}

/** Tunnel portal on a chapter seam: a half arch with a brass rim. */
function drawPortal(ctx, at) {
  const P = V().portal;
  ctx.beginPath();
  ctx.moveTo(at.x - P.w / 2, at.y + P.h / 2);
  ctx.lineTo(at.x - P.w / 2, at.y + P.h / 2 - P.h * 0.3);
  ctx.ellipse(at.x, at.y + P.h / 2 - P.h * 0.3, P.w / 2, P.h * 0.7, 0, Math.PI, 0);
  ctx.lineTo(at.x + P.w / 2, at.y + P.h / 2);
  ctx.closePath();
  ctx.fillStyle = P.fill; ctx.fill();
  ctx.lineWidth = P.rimW; ctx.strokeStyle = P.rim; ctx.stroke();
}

/** Arrow head at distance `gap` before `to`, coming along (ux, uy). */
function arrow(ctx, to, ux, uy, color, size, gap, alpha = 1) {
  const tx = to.x - ux * gap;
  const ty = to.y - uy * gap;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - ux * size - uy * size * 0.6, ty - uy * size + ux * size * 0.6);
  ctx.lineTo(tx - ux * size + uy * size * 0.6, ty - uy * size - ux * size * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
}

/** One line in its state; grow = share of a new track drawn from `growFrom` (1 = whole). */
function drawLine(ctx, l, p, q, w, gap, grow, growFrom, boxes) {
  const v = V();
  const color = l.toPick ? supplyColor(l.toPick) : null;
  const bandA = l.chosen ? v.band.a : v.band.offerA;
  const { parts, ux, uy, seam } = pieces(p, q, gap, w);
  for (const [a, b] of parts) {
    if (l.state === 'won') {
      if (grow < 1) {
        // the path stays under it, the track grows from the newly won ring
        stroke(ctx, a, b, v.path.color, v.path.w, v.path.a, v.path.dash);
      } else drawTrack(ctx, a, b, ux, uy, color, bandA);
    } else if (l.state === 'open') {
      stroke(ctx, a, b, v.path.color, v.path.w, v.path.a, v.path.dash);
      if (color) stroke(ctx, a, b, color, v.band.w, bandA);
    } else {
      stroke(ctx, a, b, v.dot.color, v.dot.w, v.dot.a, [0.01, v.dot.gap], 'round');
    }
  }
  if (l.state === 'won' && grow < 1) {
    // grow along the whole way from the won ring (ignores the portal gap while it grows – 0.8 s)
    const fromP = growFrom === l.b ? q : p;
    const toP = growFrom === l.b ? p : q;
    const d = Math.hypot(toP.x - fromP.x, toP.y - fromP.y) || 1;
    const gx = (toP.x - fromP.x) / d;
    const gy = (toP.y - fromP.y) / d;
    const a = { x: fromP.x + gx * gap, y: fromP.y + gy * gap };
    const len = Math.max(0, (d - 2 * gap) * grow);
    if (len > 0) drawTrack(ctx, a, { x: a.x + gx * len, y: a.y + gy * len }, gx, gy);
  }
  if (seam) drawPortal(ctx, seam);
  if (l.toPick) {
    const to = l.toPick === l.a ? q : p;
    const from = l.toPick === l.a ? p : q;
    const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const ux = (to.x - from.x) / d;
    const uy = (to.y - from.y) / d;
    const tip = arrowGap(to, ux, uy, gap - 1, v.arrow, boxes?.get(to.id) ?? null);
    arrow(ctx, to, ux, uy, color, v.arrow, tip, l.chosen ? 1 : v.band.offerA + 0.2);
  }
}

/** Glow of a lamp (radial, lighten: overlapping glows never add up). */
function glow(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexAlpha(color, a));
  g.addColorStop(1, hexAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

function drawRing(ctx, n, model) {
  const v = V();
  const state = model.states[n.id] ?? 'locked';
  const picked = n.id === model.pick;
  const s = v.node * (picked ? v.picked : 1);
  const lamp = v.lamps[n.chapter] ?? v.lamps[0];
  ctx.globalAlpha = state === 'locked' ? v.lockedA : 1;
  drawRingNode(ctx, 'depot', n.x - s / 2, n.y - s / 2, s, { on: state === 'won', glowA: 0, level: 1 }, lamp);
  if (state !== 'locked') {
    ctx.fillStyle = state === 'won' ? lamp : v.lampOff;
    ctx.beginPath(); ctx.arc(n.x, n.y, v.lampR * (picked ? v.picked : 1), 0, TAU); ctx.fill();
  }
  const marks = model.marks?.[n.id] ?? [];
  if (state === 'won' && marks.length === 3 && marks.every(Boolean)) {
    const R = v.ring3;
    ctx.globalAlpha = R.a;
    ctx.strokeStyle = R.color; ctx.lineWidth = R.w;
    ctx.beginPath(); ctx.arc(n.x, n.y, R.r * (picked ? v.picked : 1), 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (n.id === model.next && state === 'open') {
    const F = v.flag;
    const r = (THEME.role.node.r * s);
    const mx = n.x + r * 0.72;
    const my = n.y - r * 0.72;
    ctx.strokeStyle = F.mast; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my - F.mastH); ctx.stroke();
    ctx.fillStyle = F.color;
    ctx.beginPath(); ctx.moveTo(mx, my - F.mastH); ctx.lineTo(mx + F.w, my - F.mastH + F.h * 0.4);
    ctx.lineTo(mx, my - F.mastH + F.h); ctx.closePath(); ctx.fill();
  }
}

function font(px) { return `700 ${px}px ${THEME.font}`; }

function drawName(ctx, n, model) {
  const N = V().name;
  const state = model.states[n.id] ?? 'locked';
  const picked = n.id === model.pick;
  const name = model.names?.[n.id] ?? n.id;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.font = font(picked ? N.pickedSize : N.size);
  ctx.globalAlpha = state === 'locked' ? N.lockedA : 1;
  ctx.strokeStyle = hexAlpha(N.outline, N.outlineA);
  ctx.lineWidth = N.outlineW;
  ctx.strokeText(name, n.x, n.y + N.dy);
  ctx.fillStyle = picked ? N.picked : N.color;
  ctx.fillText(name, n.x, n.y + N.dy);
  if (state !== 'locked') {
    ctx.font = `400 ${N.starSize}px ${THEME.font}`;
    const marks = model.marks?.[n.id] ?? [];
    const step = N.starSize + 1;
    // QA 07.12. (Sieg-Fahrt): stars won on another level – faint, with the level's initial behind them.
    const tag = model.tags?.[n.id] ?? '';
    const base = ctx.globalAlpha;
    if (tag) ctx.globalAlpha = base * N.otherA;
    const x0 = n.x - (tag ? step / 2 : 0);
    marks.forEach((on, i) => {
      const x = x0 + (i - (marks.length - 1) / 2) * step;
      const ch = on ? '★' : '☆';
      ctx.strokeText(ch, x, n.y + N.starDy);
      ctx.fillStyle = on ? THEME.brass : N.starOff;
      ctx.fillText(ch, x, n.y + N.starDy);
    });
    if (tag) {
      const x = x0 + ((marks.length + 1) / 2) * step;
      ctx.font = font(N.starSize - 1);
      ctx.strokeText(tag, x, n.y + N.starDy);
      ctx.fillStyle = N.color;
      ctx.fillText(tag, x, n.y + N.starDy);
      ctx.globalAlpha = base;
    }
  }
  ctx.globalAlpha = 1;
}

/** Static board: fields, glows, lines (clipped around the names), rings, names. g = growth share of new tracks. */
function drawBoard(ctx, w, h, model, g, redraw) {
  const v = V();
  drawFields(ctx, w, h, model.lockedChapters ?? [], redraw);
  const nodes = netNodes(w, h);
  const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const won = new Set(Object.keys(model.states).filter((id) => model.states[id] === 'won'));
  const looks = linkLooks(won, model.pick, model.offers, model.chosen);
  const gap = THEME.role.node.r * v.node + 2; // lines end at the ring edge
  // lamp glows first (lighten: they never pile up)
  ctx.globalCompositeOperation = 'lighten';
  for (const n of nodes) if (model.states[n.id] === 'won') glow(ctx, n.x, n.y, v.glowR, v.lamps[n.chapter] ?? v.lamps[0], v.glowA);
  ctx.globalCompositeOperation = 'source-over';
  // lines, never over a name
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  const boxes = new Map();
  for (const n of nodes) {
    ctx.font = font(n.id === model.pick ? v.name.pickedSize : v.name.size);
    const b = nameBox(n, ctx.measureText(model.names?.[n.id] ?? n.id).width);
    boxes.set(n.id, b);
    ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  }
  ctx.clip('evenodd');
  const order = (l) => (l.toPick ? 2 : l.state === 'won' ? 1 : 0); // deliveries on top
  for (const l of [...looks].sort((x, y) => order(x) - order(y))) {
    const p = at[l.a];
    const q = at[l.b];
    if (!p || !q) continue;
    drawLine(ctx, l, p, q, w, gap, model.grow?.has(l.key) ? g : 1, model.grow?.get(l.key), boxes);
  }
  ctx.restore();
  for (const n of nodes) drawRing(ctx, n, model);
  for (const n of nodes) drawName(ctx, n, model);
  return { at, looks, gap, boxes };
}

/** The chosen delivery as a small train (H2.3) and the glow at its target ring while it holds there. */
function drawTrain(ctx, board, model, t, still, delay = 0) {
  const v = V();
  const T = v.train;
  const l = board.looks.find((x) => x.chosen);
  if (!l) return;
  const from = board.at[l.toPick];
  const to = board.at[l.toPick === l.a ? l.b : l.a];
  if (!from || !to) return;
  const color = supplyColor(l.toPick);
  const { f, hold, wait } = trainAt(t, still, delay);
  if (wait) return;
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const ux = (to.x - from.x) / d;
  const uy = (to.y - from.y) / d;
  const end = trainEnd(to, ux, uy, board.gap, board.boxes?.get(to.id) ?? null);
  const s = board.gap + (d - board.gap - end) * f;
  if (hold) {
    ctx.globalCompositeOperation = 'lighten';
    glow(ctx, to.x, to.y, v.glowR, v.lamps[to.chapter] ?? v.lamps[0], T.holdGlowA);
    ctx.globalCompositeOperation = 'source-over';
  }
  // the train comes out of the ring and goes into the next one: clipped at both rings
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const n of [from, to]) { ctx.moveTo(n.x + board.gap, n.y); ctx.arc(n.x, n.y, board.gap, 0, TAU); }
  ctx.clip('evenodd');
  ctx.translate(from.x + ux * s, from.y + uy * s);
  ctx.rotate(Math.atan2(uy, ux));
  const box = (x, len, hgt, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, -hgt / 2, len, hgt, T.radius); else ctx.rect(x, -hgt / 2, len, hgt);
    ctx.fill();
  };
  box(-T.locoW, T.locoW, T.locoH, T.loco);
  ctx.fillStyle = T.chimney;
  ctx.beginPath(); ctx.arc(-T.locoW + T.locoW * 0.72, 0, T.chimneyR, 0, TAU); ctx.fill();
  let x = -T.locoW - T.gap;
  for (let i = 0; i < 2; i++) {
    box(x - T.wagonW, T.wagonW, T.wagonH, color);
    x -= T.wagonW + T.gap;
  }
  ctx.restore();
  // SL-070: the kit rides on the loco as an icon (upright, above the train)
  const B = T.badge;
  if (!model.trainIcon) return;
  const bx = from.x + ux * (s - T.locoW / 2);
  const by = from.y + uy * (s - T.locoW / 2) + B.dy;
  ctx.fillStyle = B.fill;
  ctx.strokeStyle = color;
  ctx.lineWidth = B.rimW;
  ctx.beginPath(); ctx.arc(bx, by, B.r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.drawImage(model.trainIcon, bx - B.icon / 2, by - B.icon / 2, B.icon, B.icon);
}

/**
 * Draws the whole net into `canvas` (CSS size w × h, drawn at devicePixelRatio). model = { states: { id: 'won' | 'open'
 * | 'locked' }, marks: { id: [win, lives, challenge] }, names: { id: name }, pick, next, offers, chosen,
 * lockedChapters: [bool], grow: Map key → map id (new tracks), still: no motion, trainIcon: canvas of the kit or null }. t = seconds since the net opened
 * (train and growth). The board is kept in a layer; only the train is drawn again per frame.
 * Returns true while something still moves.
 */
export function drawCampaignNet(canvas, w, h, model, t = 0) {
  const v = V();
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  }
  const growing = !model.still && model.grow?.size > 0;
  const g = growing ? Math.min(1, t / v.grow) : 1;
  const c = canvas._board ?? (canvas._board = { layer: null, key: null, board: null, pics: 0 });
  const key = `${W}x${H}|${g}|${c.pics}`;
  if (c.model !== model || c.key !== key || !c.layer) {
    const layer = c.layer ?? (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : document.createElement('canvas'));
    if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
    const lc = layer.getContext('2d');
    lc.setTransform(dpr, 0, 0, dpr, 0, 0);
    lc.clearRect(0, 0, w, h);
    c.board = drawBoard(lc, w, h, model, g, () => { c.pics++; drawCampaignNet(canvas, w, h, model, t); });
    Object.assign(c, { layer, key, model });
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(c.layer, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTrain(ctx, c.board, model, t, model.still, growing ? v.grow : 0);
  return !model.still && (g < 1 || c.board.looks.some((l) => l.chosen));
}
