// Map signs by day: attack badges, new roads, ways around walls, the mage tower's weakest point.
// Every sign goes through drawBadge, which keeps signs from covering each other (freeRow). Draws only.
import { CONFIG } from './config.js';
import { THEME, alpha } from './theme.js';
import { attackEntrance, pointOnPath } from './sim/map.js';
import { detourCorner, walkersAround } from './sim/detour.js';
import { freeRow, belowCovers } from './attack-view.js';
import { isVanguard } from './sim/waves.js';
import { campThreat } from './sim/weak-point.js';
import { lootCap, plunderTargets } from './sim/plunder.js';
import { buildRadius, distToPolyline, freeHills, iceRoad, terrainOf } from './sim/terrain.js';
import { upgradePrice } from './sim/upgrade-tree.js';
import { spurSpot } from './sim/placement.js';
import { villageLanes } from './landscape.js';

// From east, clockwise on screen (y points down).
const COMPASS = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'];

const A = THEME.accent;
const TAU = Math.PI * 2;
const tmp = { x: 0, y: 0, ux: 0, uy: 0 };
const signs = []; // signs placed this frame
const plunderCache = { paths: null, wave: null, slots: [] };

/** QA 10.12.: the buildings tonight's vanguards can plunder. Recomputed when roads (every build) or the plan change. */
function plunderedTonight(state) {
  if (plunderCache.paths !== state.paths || plunderCache.wave !== state.wave) {
    plunderCache.paths = state.paths; plunderCache.wave = state.wave;
    plunderCache.slots = state.wave.attacks.flatMap(({ pathId }) => plunderTargets(state, pathId));
  }
  return plunderCache.slots;
}

export const isRoadBarrierSlot = (state, id) => {
  const b = state.slots[id]?.building;
  return !!b && !b.ruined && CONFIG.buildings[b.type].blocksRoad !== false;
};

export function createSignPainter(ctx) {
  let mainWave = null;
  let mainForce = null;
  let sheetEdge = Infinity;
  let screen = null;
  const covers = [];
  /** Call once per frame before the first sign; `edge` = world x where an open side panel starts (signs stay left of it);
   * `view` = { left, bottom } in world units: signs stay right of the left screen edge and above the bottom buttons;
   * `boxes` = HUD boxes over the map as { left, top, right, bottom } in world units (a sign moves below them). */
  function beginSigns(edge = Infinity, view = null, boxes = []) {
    signs.length = 0; sheetEdge = edge; screen = view;
    covers.length = 0;
    for (const b of boxes) covers.push(b.left, b.top, b.right, b.bottom);
  }

  /** The way enemies take around a wall: a dashed trail off the road. */
  function strokeDetour(detour, color, z) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 / Math.min(1, z);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    detour.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    const end = detour.pts[detour.pts.length - 1]; const before = detour.pts[detour.pts.length - 2];
    const len = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    drawArrow(end, (end.x - before.x) / len, (end.y - before.y) / len, 16);
  }

  /** By day: around which walls tonight's attackers will walk, and how far. */
  function drawDetours(state, z, gapSlots) {
    if (state.phase !== 'day') return;
    for (const { pathId } of state.wave.attacks) {
      for (const wall of state.paths[pathId].walls) {
        if (!wall.detour || !isRoadBarrierSlot(state, wall.slot) || !walkersAround(state, pathId, wall.detour).length) continue;
        strokeDetour(wall.detour, alpha(A.preview, 0.85), z);
        // The badge sits beyond the far corner of the way, away from the road.
        if (gapSlots.has(wall.slot)) continue; // the ring wall preview marks this corner with its own sign
        const slot = state.slots[wall.slot];
        const far = detourCorner(slot, wall.detour);
        const out = Math.hypot(far.x - slot.x, far.y - slot.y) || 1;
        const push = 34 / z;
        drawBadge(far.x + (far.x - slot.x) / out * push, far.y + (far.y - slot.y) / out * push, '↷ Umweg +' + wall.detour.extra, z, A.previewText, A.preview);
      }
    }
  }

  function drawPreviewBadges(state, z, hudEdge, attackEdges) {
    if (state.phase !== 'day') return;
    const R = THEME.attackBadge.reach;
    const plundered = plunderedTonight(state).filter(slot => slot.building && !slot.building.ruined);
    ctx.strokeStyle = alpha(A.preview, 0.9);
    ctx.lineWidth = 3 / Math.min(1, z);
    ctx.setLineDash([8, 6]);
    for (const slot of plundered) {
      ctx.beginPath(); ctx.arc(slot.x, slot.y, CONFIG.map.slotRadius * 1.5, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (mainWave !== state.wave) { mainWave = state.wave; mainForce = campThreat(state).find(t => t.main) ?? null; }
    for (const atk of state.wave.attacks) {
      if (attackEdges.some(edge => edge.pathId === atk.pathId)) continue;
      const path = state.paths[atk.pathId];
      let n = 0;
      let boss;
      for (const k in atk.counts) {
        n += atk.counts[k];
        if (CONFIG.enemies[k].boss) boss = k;
      }
      let at = Math.min(path.length - R * 0.45, path.entryD + R * 0.15);
      // The badge steps out of the way of a wall on the road, so the wall and its crossing stay visible.
      for (const wall of path.walls) if (Math.abs(wall.d - at) < R * THEME.attackBadge.wallGap) at = Math.max(R * 0.1, wall.d - R * THEME.attackBadge.wallGap);
      const badge = pointOnPath(path, at, tmp);
      if (badge.y < hudEdge - R * 0.5) continue;
      // NK-097: the first attack over a road is only its vanguard; the badge says so.
      // QA 13.12.: the road with the tallest camp smoke carries the main force.
      const label = boss ? CONFIG.enemies[boss].name
        : atk.pathId === mainForce?.pathId ? mainLabel(state, mainForce, n)
          : (isVanguard(state, atk.pathId) ? 'Vorhut · ' : '') + attackLabel(atk.counts, n);
      const fill = !boss && atk.counts.shieldbearer ? A.shieldPreview : A.preview;
      drawBadge(badge.x, badge.y, label, z, A.previewText, fill, badge, hudEdge);
    }
    // The vanguard plunders: each house, farm or mine it can reach shows the gold it may lose (badges after the attack badges).
    for (const slot of plundered) {
      drawBadge(slot.x, slot.y - CONFIG.map.slotRadius * 2.2, '💰 −' + lootCap(slot), z, A.previewText, A.preview);
    }
    // A road of the second act: quiet until its night, then the enemy comes this way too.
    for (const path of state.paths) {
      if (path.opens <= state.night) continue;
      const badge = pointOnPath(path, path.entryD + R * 0.15, tmp);
      if (badge.y >= hudEdge - R * 0.5) drawBadge(badge.x, badge.y, (iceRoad(terrainOf(state), path) ? 'Eis trägt ab Nacht ' : 'Neuer Weg ab Nacht ') + path.opens, z, A.previewText, A.ruin, badge, hudEdge);
    }
  }

  /** QA 15.12.: "▲ 🪙 price" beside each building whose next stage fits the gold – away from its lane, outside the red
   * plunder ring, after the warnings so it yields to them. A tag the HUD would cover is left out.
   * NK-183: of the buildings of one kind at one price only the one nearest the keep names the price.
   * NK-192: the others carry no tag – their gold ring mark (drawReadyMark) is enough; the small "▲" pips cluttered the village. */
  function drawReadyTags(state, z) {
    if (state.phase !== 'day') return;
    const T = THEME.readyTag;
    const fs = Math.min(Math.max(T.font, T.minScreen / z), T.maxScreen / z);
    const h = fs * 1.6;
    const out = CONFIG.map.slotRadius * T.ring;
    const ready = [];
    const leads = new Map();
    for (const s of state.slots) {
      const price = s.building ? upgradePrice(state, s) : null;
      if (price === null || state.gold < price) continue;
      ready.push([s, price]);
      const key = s.building.type + '|' + price;
      const lead = leads.get(key);
      if (!lead || Math.hypot(s.x, s.y) < Math.hypot(lead.x, lead.y)) leads.set(key, s);
    }
    if (!ready.length) return;
    const lanes = villageLanes(state);
    ctx.font = `700 ${fs}px ${THEME.font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [s, price] of ready) {
      if (leads.get(s.building.type + '|' + price) !== s) continue;
      const lane = lanes.find(l => l.seed === s.id);
      const side = lane && lane.cx > s.x ? -1 : 1;
      const text = '▲ 🪙 ' + price;
      const w = ctx.measureText(text).width + fs * 0.9;
      const x = s.x + side * (out + T.gap + w / 2);
      if (belowCovers(covers, x, s.y, w, h, T.gap) !== s.y) continue;
      const y = freeRow(signs, x, s.y, w, h, T.gap);
      ctx.fillStyle = T.edge;
      ctx.beginPath(); ctx.roundRect(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, h / 2 + 1.5); ctx.fill();
      ctx.fillStyle = T.gold;
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
      ctx.fillStyle = T.ink;
      ctx.fillText(text, x, y + fs * 0.05);
    }
  }

  /** NK-141: by day a quiet sign on each free hill in reach – a tower there shoots further (after all other signs, so it yields). */
  function drawHillSigns(state, z) {
    if (state.phase !== 'day') return;
    const { hillRange, river } = terrainOf(state);
    const hills = freeHills(state);
    // NK-143: many free hills (Rabenhöhe: five) – only the one nearest tonight's attack says the word, the rest stay short.
    const gates = state.wave.attacks.map(({ pathId }) => attackEntrance(state.paths[pathId]));
    const gap = ([x, y]) => Math.min(...gates.map((g) => Math.hypot(g.x - x, g.y - y)));
    const lead = hills.reduce((best, h) => (!best || gap(h) < gap(best) ? h : best), null);
    // NK-142: a hill at the sea's edge names the cliff, so the coast reads as a place to build.
    const cliff = (x, y, r) => river.sea && distToPolyline(river.pts, x, y) - r < river.width / 2 + THEME.signs.cliffGap;
    const T = THEME.signs.spur;
    for (const h of hills) {
      const [x, y, r] = h;
      const label = cliff(x, y, r) ? '▲ Klippe: Reichweite +' : h === lead ? '▲ Reichweite +' : '▲ +';
      // QA 16.12.: the sign stands at the tip of the spur by the road – the best tower spot – with a pin on the spot.
      const spot = spurAt(state, h);
      if (!spot) {
        drawBadge(x, y - r * THEME.signs.hillLift, label + hillRange, z, THEME.ui.text, alpha(THEME.ui.panel, THEME.signs.hillAlpha));
        continue;
      }
      const lift = T.lift / z;
      ctx.strokeStyle = alpha(THEME.ui.panel, THEME.signs.hillAlpha); ctx.lineWidth = T.line / z;
      ctx.beginPath(); ctx.moveTo(spot.x, spot.y); ctx.lineTo(spot.x, spot.y - lift); ctx.stroke();
      ctx.fillStyle = T.pin; ctx.strokeStyle = THEME.ui.panel; ctx.lineWidth = T.line / z;
      ctx.beginPath(); ctx.arc(spot.x, spot.y, T.pinR / z, 0, TAU); ctx.fill(); ctx.stroke();
      drawBadge(spot.x, spot.y - lift, label + hillRange, z, THEME.ui.text, alpha(THEME.ui.panel, THEME.signs.hillAlpha));
    }
  }

  /** spurSpot per hill, kept until a building changes (signs draw every frame). */
  const spurs = new WeakMap();
  function spurAt(state, h) {
    let key = buildRadius(state);
    for (const s of state.slots) if (s.building) key += s.x * 31 + s.y * 17 + s.id * 7;
    const hit = spurs.get(h);
    if (hit && hit.key === key) return hit.spot;
    const spot = spurSpot(state, h);
    spurs.set(h, { key, spot });
    return spot;
  }

  /** QA 14.12.: "Hauptmacht · 3× so stark wie Westen · 18 Gegner" – the smoke height as a number, against the next camp. */
  function mainLabel(state, { ratio, than }, n) {
    return `Hauptmacht · ${String(ratio).replace('.', ',')}× so stark wie ${compass(state.paths[than])} · ${n} Gegner`;
  }

  /** The side a road comes from, seen from the keep: "Westen", "Nordosten" … (the signs stand on the screen there). */
  function compass(path) {
    const { x, y } = path.pts[0];
    return COMPASS[(Math.round(Math.atan2(y, x) / (TAU / 8)) + 8) % 8];
  }

  /** "10 Plünderer" for one kind, else "14 Gegner · 4 Wölfe" naming the toughest other kind. */
  function attackLabel(counts, n) {
    let other = null;
    for (const k in counts) {
      if (counts[k] === n) return enemyCount(n, k);
      if (k !== 'raider' && (!other || CONFIG.enemies[k].hp > CONFIG.enemies[other].hp)) other = k;
    }
    return other ? n + ' Gegner · ' + enemyCount(counts[other], other) : n + ' Gegner';
  }

  /** "1 Schamane", "3 Schamanen". */
  function enemyCount(n, k) {
    return n + ' ' + (n === 1 ? CONFIG.enemies[k].name : CONFIG.enemies[k].plural);
  }

  /** The mage tower's sight (or a road the warning shows): a slowly turning ring on the road, with a label. */
  function drawWeakPoint(weak, now, z, label = null, color = THEME.weakPoint.color, above = false) {
    const { ink, radius } = THEME.weakPoint;
    ctx.save();
    ctx.translate(weak.x, weak.y);
    ctx.rotate(now * 0.4);
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.fillStyle = alpha(color, 0.12 + 0.06 * Math.sin(now * 3));
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    const text = label ?? '✦ Schwächste Stelle · ' + weak.threat + ' LP gegen ' + weak.dps + ' Schaden/s';
    drawBadge(weak.x, weak.y + (above ? -1 : 1) * (radius + 16 / z), text, z, ink, color);
  }

  function drawArrow(pos, ux, uy, size) {
    const px = -uy; const py = ux;
    ctx.fillStyle = A.preview;
    ctx.beginPath();
    ctx.moveTo(pos.x + ux * size, pos.y + uy * size);
    ctx.lineTo(pos.x - ux * size * 0.4 + px * size * 0.7, pos.y - uy * size * 0.4 + py * size * 0.7);
    ctx.lineTo(pos.x - ux * size * 0.4 - px * size * 0.7, pos.y - uy * size * 0.4 - py * size * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  function drawBadge(x, y, text, z, ink, fill, road = null, hudEdge = -Infinity) {
    const fs = 17 / z;
    ctx.font = `700 ${fs}px ${THEME.font}`;
    const w = ctx.measureText(text).width + fs * 1.2;
    const h = fs * 1.8;
    const rx = x, ry = y;
    if (road) {
      // The two roads entering from the north tilt towards each other. Place their badges outside the pair.
      const enteringFromNorth = road.uy > 0.5;
      const side = (road.ux > 0) === enteringFromNorth ? 1 : -1;
      const nx = -road.uy * side;
      const ny = road.ux * side;
      const gap = 23 / z;
      const offset = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + gap;
      x += nx * offset;
      y = Math.max(y + ny * offset, hudEdge + h / 2);
    }
    // QA 14.12.: a sign never hides under an open side panel – it moves to the free edge of the map (the leader line shows where it belongs).
    x = Math.min(x, sheetEdge - w / 2 - THEME.signs.gap / z);
    // QA-like check 14.12.: a hill sign at the screen corner hid half under the build button.
    if (screen) {
      // QA-like check 14.12. (Frostmark): the weak-point sign ran off the right edge of the screen.
      if (screen.right != null) x = Math.min(x, screen.right - w / 2 - THEME.signs.gap / z);
      x = Math.max(x, screen.left + w / 2 + THEME.signs.gap / z);
      y = Math.min(y, screen.bottom - h / 2);
    }
    const covered = belowCovers(covers, x, y, w, h, THEME.signs.gap / z);
    const moved = covered !== y;
    y = freeRow(signs, x, covered, w, h, THEME.signs.gap / z, moved ? covered - h / 2 : road ? hudEdge : -Infinity);
    if (road || moved) {
      ctx.strokeStyle = alpha(fill, 0.85);
      ctx.lineWidth = 2 / z;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(x, y); ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + fs * 0.05);
  }

  return { beginSigns, strokeDetour, drawDetours, drawPreviewBadges, drawReadyTags, drawHillSigns, drawWeakPoint, drawArrow, drawBadge };
}
