// SLC-022 Feldzug-Karte, Scheibe 2 (CEO 05.12., Art-Vorschlag 05.12. 07:40 in CO_CEO.md): the campaign as a net.
// Three chapter fields side by side (title picture, biome ground while it is missing), every map a brass ring
// (nodeview.js, the depot look): won = lamp on in the chapter's net light, open = lamp off, locked = dim. Lines:
// Lieferwege (CONFIG.campaignNet.links) solid, the half at a won map in the colour of its delivery (chain colour of the
// good, gold, research); roads without a delivery (CONFIG.campaignNet.roads) dashed. The deliveries to the picked map
// are drawn strong with an arrow, the chosen one with cargo dots. Art Bible H2 may change the values in
// THEME.campaignNet only.
// Pure part (netPoint, netNodes, linkLooks, supplyColor) is tested; drawCampaignNet draws into a canvas.
import { CONFIG } from './config.js';
import { THEME, biomeOf } from './theme.js';
import { drawRingNode } from './nodeview.js';
import { chainsOf } from './hallview.js';

const V = () => THEME.campaignNet;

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

/** Colour of the delivery of a map (supply entry): the chain colour of its good, gold or research. null = none. */
export function supplyColor(mapId) {
  const s = CONFIG.campaignNet.supply[mapId];
  if (!s) return null;
  if (s.look === 'gold') return THEME.gold;
  if (s.look === 'fp') return THEME.research;
  const maker = Object.keys(CONFIG.buildings).find((k) => CONFIG.buildings[k].recipe?.out?.[s.look] !== undefined);
  const letter = maker ? chainsOf(null, maker)[0] : null;
  return THEME.chain[letter] ?? THEME.brass;
}

/**
 * How every line looks (pure). won = Set of map ids won on any difficulty, pick = the picked map, offers = the
 * deliveries to pick (from front.js), chosen = map id of the chosen delivery or null.
 * Returns [{ a, b, road, halves: [colour at a | null, colour at b | null], toPick: from-id | null, chosen }].
 */
export function linkLooks(won, pick, offers = [], chosen = null) {
  const offerFrom = new Set(offers.map((o) => o.from));
  const out = [];
  for (const [a, b] of CONFIG.campaignNet.links) {
    const half = (id) => (won.has(id) ? supplyColor(id) : null);
    const from = b === pick && offerFrom.has(a) ? a : a === pick && offerFrom.has(b) ? b : null;
    out.push({ a, b, road: false, halves: [half(a), half(b)], toPick: from, chosen: !!from && from === chosen });
  }
  for (const [a, b] of CONFIG.campaignNet.roads) out.push({ a, b, road: true, halves: [null, null], toPick: null, chosen: false });
  return out;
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

/** Draws the chapter fields: picture as cover (dimmed, darker when locked), else the biome ground. */
function drawFields(ctx, w, h, locked, redraw) {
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
      ctx.globalAlpha = locked[k] ? V().picLocked : V().picA;
      ctx.drawImage(img, x + (fw - iw) / 2, (h - ih) / 2, iw, ih);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = V().shade;
    ctx.fillRect(x, 0, fw, h);
    ctx.restore();
    if (k) {
      ctx.fillStyle = V().seam;
      ctx.fillRect(Math.round(x) - 1, 0, 2, h);
    }
  });
}

function line(ctx, p, q, color, width, alpha, dash = null) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash ?? []);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/** Arrow head at the ring edge of `to`, coming from `from`. */
function arrow(ctx, from, to, color, size, gap) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const tx = to.x - ux * gap;
  const ty = to.y - uy * gap;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - ux * size - uy * size * 0.6, ty - uy * size + ux * size * 0.6);
  ctx.lineTo(tx - ux * size + uy * size * 0.6, ty - uy * size - ux * size * 0.6);
  ctx.closePath(); ctx.fill();
}

/**
 * Draws the whole net into `canvas` (CSS size w × h, drawn at devicePixelRatio). model = { states: { id: 'won' | 'open'
 * | 'locked' }, pick, offers, chosen, lockedChapters: [bool] }. Images load once and redraw the net.
 */
export function drawCampaignNet(canvas, w, h, model) {
  const v = V();
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const redraw = () => drawCampaignNet(canvas, w, h, model);
  drawFields(ctx, w, h, model.lockedChapters ?? [], redraw);
  const at = Object.fromEntries(netNodes(w, h).map((n) => [n.id, n]));
  const won = new Set(Object.keys(model.states).filter((id) => model.states[id] === 'won'));
  const looks = linkLooks(won, model.pick, model.offers, model.chosen);
  const ringR = THEME.role.node.r * v.node;
  // 1) every line as a base: Lieferweg solid brass, road dashed
  for (const l of looks) {
    const p = at[l.a];
    const q = at[l.b];
    if (!p || !q) continue;
    if (l.road) line(ctx, p, q, v.road, v.roadW, v.roadA, v.dash);
    else line(ctx, p, q, THEME.role.node.ring, v.wayW, v.wayA);
  }
  // 2) the half at a won map in the colour of its delivery (the net is alive)
  for (const l of looks) {
    const p = at[l.a];
    const q = at[l.b];
    if (!p || !q || l.road || l.toPick) continue;
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    if (l.halves[0]) line(ctx, p, mid, l.halves[0], v.wayW, v.liveA);
    if (l.halves[1]) line(ctx, mid, q, l.halves[1], v.wayW, v.liveA);
  }
  // 3) deliveries to the picked map: the whole line strong, arrow at the picked ring, cargo dots on the chosen one
  for (const l of looks) {
    if (!l.toPick) continue;
    const from = at[l.toPick];
    const to = at[l.toPick === l.a ? l.b : l.a];
    if (!from || !to) continue;
    const color = supplyColor(l.toPick);
    line(ctx, from, to, color, l.chosen ? v.chosenW : v.offerW, l.chosen ? 1 : v.offerA);
    arrow(ctx, from, to, color, l.chosen ? v.arrow * 1.25 : v.arrow, ringR + 3);
    if (l.chosen) {
      ctx.fillStyle = color;
      for (const f of v.cargo) {
        ctx.beginPath();
        ctx.arc(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, v.cargoR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = THEME.role.node.fill; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }
  // 4) the rings: won = lamp on in the chapter's net light, open = lamp off, locked = dim
  for (const n of Object.values(at)) {
    const state = model.states[n.id] ?? 'locked';
    const lamp = biomeOf(CONFIG.campaign.chapters[n.chapter]?.biome).light.glow;
    ctx.globalAlpha = state === 'locked' ? v.lockedA : 1;
    const s = v.node;
    drawRingNode(ctx, 'depot', n.x - s / 2, n.y - s / 2, s,
      { on: state === 'won', glowA: state === 'won' ? v.glowA : 0, level: 1 }, lamp);
    ctx.globalAlpha = 1;
  }
}
