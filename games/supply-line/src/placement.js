// Placement preview at the finger (SL-018): what a building would cover on a tile, before it is built.
// Pure view data (no DOM): main.js feeds it to render.js while the player drags a building over the map.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { checkPlacement, buildingAt } from './sim/buildings.js';
import { def, centerOf, getNetwork, netRadius } from './sim/network.js';
import { talentAdd } from './sim/talents.js';
import { statsFor } from './sim/towers.js';
import { depotGain, gainLabel } from './netplan.js';
import { wouldBreak, buildRoom } from './sim/challenge.js';
import { netReach } from './netgap.js';
import { getMap, TERRAIN, airOf } from './sim/map.js';
import { airGain, airSamples, airTower } from './airview.js';

/**
 * QA-Spaß 08.12. (Eisenkessel, „Nord + Süd“): indices of the ground routes a tower at (cx, cy) reaches, i.e. some
 * point of the route lies between minRange and range. Per segment the distance is continuous, so the segment is
 * hit when its nearest point is within range and its far end is beyond minRange.
 */
export function routesHit(map, cx, cy, range, minRange = 0) {
  const out = [];
  map.routes.forEach((r, i) => {
    const pts = r.pts;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1];
      const [bx, by] = pts[k];
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const u = l2 > 0 ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / l2)) : 0;
      const near = Math.hypot(ax + dx * u - cx, ay + dy * u - cy);
      const far = Math.max(Math.hypot(ax - cx, ay - cy), Math.hypot(bx - cx, by - cy));
      if (near <= range + 1e-9 && far >= minRange - 1e-9) { out.push(i); return; }
    }
  });
  return out;
}

/** Label for the routes a tower hits: „Trifft Nord + Süd“, „Trifft nur Nord“; one route: only „Trifft keinen Weg“. */
export function frontLabel(hit, piers, routes) {
  if (!hit.length) return t('Trifft keinen Weg');
  if (routes < 2 || !piers) return null;
  const names = hit.map((i) => piers[i]?.short ?? String(i + 1)).join(' + ');
  return hit.length === routes ? t('Trifft {names}', { names }) : t('Trifft nur {names}', { names });
}

/** Would a tower at the tile centre (cx, cy) get the signal bonus? (Same rule as signalFactor.) */
function signalAt(state, cx, cy) {
  const net = getNetwork(state);
  for (const s of state.buildings) {
    const sup = def(s.type).support;
    if (!sup?.rangeBonus || !net.online(s)) continue;
    const c = centerOf(s);
    if (Math.hypot(c.x - cx, c.y - cy) <= sup.radius + 1e-9) return true;
  }
  return false;
}

/**
 * Preview of building `type` at (col, row):
 * { type, col, row, size, cx, cy, ok, reason, range, minRange, airRange, air, net, support, signal, service, serves, gain, label, fronts, breaks }
 * (radii in tiles, 0 = none; fronts: ground route indices a tower reaches).
 * range already includes the signal bonus (towers are built at tier 0).
 */
export function placementPreview(state, type, col, row) {
  const d = def(type);
  const check = checkPlacement(state, type, col, row);
  const size = d?.size ?? 1;
  const p = {
    type, col, row, size, cx: col + size / 2, cy: row + size / 2,
    ok: check.ok, reason: check.ok ? null : check.reason,
    range: 0, minRange: 0, airRange: 0, air: 0, airTwice: false, net: 0, reach: null, support: 0, signal: false, service: false, serves: null, gain: null, label: null, fronts: null,
    breaks: check.ok && wouldBreak(state, { type: 'build', building: type }), // map challenge (third star)
  };
  if (!d) return p;
  if (d.tower) {
    const ts = statsFor(type, 0, 0);
    p.signal = signalAt(state, p.cx, p.cy);
    p.range = ts.range * (p.signal ? 1 + CONFIG.buildings.signal.support.rangeBonus : 1) + talentAdd(state, 'range');
    p.minRange = ts.minRange ?? 0;
    // Luftweg-Abdeckung (QA-Spaß 05.12.): a flak names the stretch of air route it adds; render lights that stretch.
    // Kohlental (QA-Spaß 16.12.): a crossbow names the air route it adds, too – but a lane beats it in the label.
    const map = airTower(state, d) ? getMap(state.mapId) : null;
    if (map && airOf(state, map)) {
      p.airRange = p.range;
      p.air = airGain(state, map, p.cx, p.cy, p.range);
      // QA-Spaß 15.12. (Gletscher W20, the flak „Flak ›“ pins beside the works): every flyer passes every flak, so a
      // second flak on a covered stretch is no mistake – „Luftweg doppelt gedeckt“ with ✓, not „⚠ Trifft keinen …“.
      p.airTwice = !p.air && airReach(map, p.cx, p.cy, p.range) > 0;
      if (check.ok) p.label = p.air > 1 ? t('Luftweg +{n} Felder', { n: p.air }) : p.air === 1 ? t('Luftweg +1 Feld')
        : p.airTwice ? t('Luftweg doppelt gedeckt') : t('Trifft keinen neuen Luftweg');
    }
    if (!d.tower.air && check.ok) {
      const gm = getMap(state.mapId);
      p.fronts = routesHit(gm, p.cx, p.cy, p.range, p.minRange);
      const air = p.air > 0 ? p.label : null;
      const lane = frontLabel(p.fronts, CONFIG.maps[state.mapId]?.piers, gm.routes.length);
      p.label = !air ? lane : p.fronts.length && lane ? `${lane} · ${air}` : air;
    }
  }
  if (d.depot) {
    p.net = netRadius(state, { type: 'depot' });
    // SL-023: new tiles and buildings that come online, plus a short label at the finger.
    if (check.ok) { p.gain = depotGain(state, type, col, row); p.label = gainLabel(p.gain); }
    // Netz verständlich: an unlinked depot shows the gap to the network (dashed line) and how far it is.
    if (p.gain && !p.gain.connected) {
      p.reach = netReach(state, p.cx, p.cy, p.net);
      const n = p.reach ? Math.ceil(p.reach.d) : 0;
      if (n > 0) p.label = n === 1 ? t('Kein Weg zum HQ · 1 Feld zu weit') : t('Kein Weg zum HQ · {n} Felder zu weit', { n });
    }
  }
  if (d.support) p.support = d.support.radius;
  if (d.service) {
    // SL-014: towers in reach of the new hall (centres in tiles). They switch to it if it is their nearest hall.
    p.service = true;
    p.serves = [];
    for (const t of state.buildings) {
      if (!def(t.type).tower) continue;
      const c = centerOf(t);
      if (Math.hypot(c.x - p.cx, c.y - p.cy) <= d.support.radius + 1e-9) p.serves.push(c);
    }
  }
  if (p.breaks) p.label = `${p.label ? `${p.label} · ` : ''}${t('⚠ verfehlt die Herausforderung')}`;
  return p;
}

/** Samples of the air route within r of (cx, cy) – how long a flyer stays in reach. */
function airReach(map, cx, cy, r) {
  const s = airSamples(map);
  const r2 = r * r + 1e-9;
  let n = 0;
  for (let i = 0; s && i < s.length; i += 2) if ((s[i] - cx) ** 2 + (s[i + 1] - cy) ** 2 <= r2) n++;
  return n;
}

/**
 * QA-Spaß 15.12. (Gletscher W20, „Zeigen ›“ at „baue Flak“ only moved the map): the free ground tile in the network
 * for one more air tower `type`. Every flyer passes every flak, so overlap costs nothing: the tile with the longest air
 * route in reach wins, then the one nearest the works of its ammo (it is fed first; measured: three flak beside the
 * Gletscher flak works hold W20 without loss, spread over the open stretches −7 ♥). { col, row }, or null (no air
 * route, no room, no tile in reach).
 */
export function airSpot(state, type) {
  const map = getMap(state.mapId);
  if (!airOf(state, map) || !airTower(state, def(type)) || buildRoom(state, type) <= 0) return null;
  const ammo = def(type).tower.ammo;
  const works = state.buildings.filter((b) => def(b.type).recipe?.out?.[ammo]);
  const range = statsFor(type, 0, 0).range;
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (map.terrainAt(col, row) !== TERRAIN.ground) continue;
      const all = airReach(map, col + 0.5, row + 0.5, range);
      if (!all || (best && all < best.all)) continue;
      const d = works.length ? Math.min(...works.map((b) => Math.hypot(b.col - col, b.row - row))) : 0;
      if (best && all === best.all && d >= best.d) continue;
      if (checkPlacement(state, type, col, row).ok) best = { col, row, all, d };
    }
  }
  return best && { col: best.col, row: best.row };
}

/**
 * Kohlental (QA-Spaß 16.12.): no tile in the network reaches the air route yet – the point of the route nearest to an HQ
 * or depot ({ x, y } in tiles), where the next depot goes. null without an air route.
 */
export function airNear(state) {
  const map = getMap(state.mapId);
  if (!airOf(state, map)) return null;
  const s = airSamples(map);
  const hubs = state.buildings.filter((b) => def(b.type).depot).map(centerOf);
  let best = null;
  for (let i = 0; i < s.length; i += 2) {
    for (const h of hubs) {
      const d = Math.hypot(s[i] - h.x, s[i + 1] - h.y);
      if (!best || d < best.d) best = { x: s[i], y: s[i + 1], d };
    }
  }
  return best && { x: best.x, y: best.y };
}

/**
 * QA-SOFORT 17.12. (Kohlental W11 without a depot at the line: „Luftschutz 0“ without a goal): the free depot tile whose
 * centre lies nearest to airNear – where „Armbrust ›“ pins the depot, and where src/airneed.js puts it on its copies.
 * Ties: upper row, left column. { col, row } or null.
 */
export function airDepotSpot(state) {
  const near = airNear(state);
  if (!near) return null;
  const map = getMap(state.mapId);
  const half = def('depot').size / 2;
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const d = Math.hypot(col + half - near.x, row + half - near.y);
      if ((!best || d < best.d - 1e-9) && checkPlacement(state, 'depot', col, row).ok) best = { col, row, d };
    }
  }
  return best && { col: best.col, row: best.row };
}

/**
 * SL-030: screen spot of the ✓ button for a pinned preview whose tile rectangle spans a..b (screen px).
 * Prefers the right side of the building, then the left, then above; always inside the free screen area.
 * Returns { x, y, w, h, ok, cost, breaks } (x, y = top-left corner; breaks: QA 2026-12-01, the button warns
 * in red „★ verlieren“ when this build breaks the map challenge).
 * QA 2026-12-02: with `covers(x, y, w, h)` (true = the rect lies over a tile where the chosen building may stand)
 * the button tries right, below, above, left and takes the first side that covers no such tile, then the same
 * sides one tile (`tile` px) further away. A tap on a free building tile then always moves the preview.
 */
export function confirmPlace(a, b, viewW, viewH, ok, cost, breaks = false, covers = null, tile = 0, bond = 0) {
  // SL-053 Verbund (ART.md D5): the button names the bonus of the new tower („Verbund +16 %“) – wide like the warning.
  const C = { ...CONFIG.buildConfirm, w: breaks || bond ? CONFIG.buildConfirm.wWarn : CONFIG.buildConfirm.w };
  const out = (x, y) => ({ x: Math.round(x), y: Math.round(y), w: C.w, h: C.h, ok, cost, breaks: !!breaks, bond: breaks ? 0 : bond });
  const clampX = (x) => Math.max(C.margin, Math.min(viewW - C.margin - C.w, x));
  const clampY = (y) => Math.max(C.top, Math.min(viewH - C.bottom - C.h, y));
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  if (covers) {
    for (const extra of tile > 0 ? [0, tile] : [0]) {
      const sides = [
        [b.x + C.gap + extra, midY - C.h / 2], // right
        [midX - C.w / 2, b.y + C.gap + extra], // below
        [midX - C.w / 2, a.y - C.gap - extra - C.h], // above
        [a.x - C.gap - extra - C.w, midY - C.h / 2], // left
      ];
      for (const [sx, sy] of sides) {
        const x = clampX(sx);
        const y = clampY(sy);
        if (x < b.x && x + C.w > a.x && y < b.y && y + C.h > a.y) continue; // pushed onto the building
        if (!covers(x, y, C.w, C.h)) return out(x, y);
      }
    }
  }
  let x = b.x + C.gap;
  let y = midY - C.h / 2;
  if (x + C.w > viewW - C.margin) x = a.x - C.gap - C.w; // no room on the right: left side
  if (x < C.margin) { x = midX - C.w / 2; y = a.y - C.gap - C.h; } // no room on either side: above
  return out(clampX(x), clampY(y));
}

/**
 * QA 2026-12-02: does the screen rect (x, y, w, h) lie over a tile where the chosen building may stand?
 * `toTile(sx, sy)` maps screen px to tile coordinates (fractions allowed), `canBuild(col, row)` is the placement check.
 * Tiles of the pinned preview itself (`pin` = { col, row, size }) do not count.
 */
export function coversBuildable(x, y, w, h, toTile, canBuild, pin = null) {
  const p = toTile(x, y);
  const q = toTile(x + w, y + h);
  const c0 = Math.floor(p.col);
  const r0 = Math.floor(p.row);
  const c1 = Math.ceil(q.col) - 1;
  const r1 = Math.ceil(q.row) - 1;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (pin && c >= pin.col && c < pin.col + pin.size && r >= pin.row && r < pin.row + pin.size) continue;
      if (canBuild(c, r)) return true;
    }
  }
  return false;
}

/**
 * QA 2026-11-30: what a tap in build mode means. A tap on an own building shows that building
 * (build mode ends, its panel opens); a tap on a free tile pins the preview.
 * Returns { select: building } or { pin: true }.
 */
export function buildTap(state, col, row) {
  const b = buildingAt(state, col, row);
  return b ? { select: b } : { pin: true };
}
