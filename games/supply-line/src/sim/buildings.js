// Building creation and placement rules.
import { CONFIG } from '../config.js';
import { t, low, LOCALE } from '../i18n.js';
import { emptyFieldAt } from './reserves.js';
import { getMap, TERRAIN, TERRAIN_NAMES } from './map.js';
import { getNetwork, def, centerOf, netRadius } from './network.js';
import { hasTech, techAllowed, terrainUnused } from './tech.js';
import { learnBlock } from './learn.js';
import { isCoastal } from './corrosion.js';
import { onLandmark } from './landmark.js';

export function kindOf(type) {
  const d = def(type);
  if (type === 'hq') return 'hq';
  if (d.lab) return 'lab';
  if (d.support) return 'support';
  if (d.tower) return 'tower';
  if (d.depot) return 'depot';
  if (d.recipe && Object.keys(d.recipe.in).length === 0) return 'producer';
  return 'processor';
}

/**
 * Vorrang beim Nachschub: every tower; a factory (processor) only on maps with `factoryPrio` (Werk-Vorrang, CEO-Ja 07.12.,
 * Frostsee). A factory with Vorrang gets its goods before every other factory (CONFIG.priority.processorHigh).
 */
export function prioAllowed(state, b) {
  if (!b) return false;
  const kind = kindOf(b.type);
  if (kind === 'tower') return true;
  return kind === 'processor' && !!CONFIG.maps[state.mapId]?.factoryPrio;
}

export function makeBuilding(state, type, col, row) {
  const d = def(type);
  const b = {
    id: state.nextId++,
    type,
    col,
    row,
    input: {},
    incoming: {},
    req: {},
    output: {},
  };
  for (const g of Object.keys(d.inCap ?? {})) { b.input[g] = 0; b.incoming[g] = 0; b.req[g] = false; }
  b.used = {}; // cumulative consumption per good (for rates in the info panel)
  b.made = {}; // cumulative production per good
  if (d.recipe || d.lab) {
    for (const g of Object.keys(d.recipe?.out ?? {})) b.output[g] = 0;
    b.working = false;
    b.progress = 0;
  }
  if (d.lab) b.paused = false; // SL-018: a paused lab takes no goods and does not research
  if (d.service) { b.mode = d.service.order[0]; b.charge = 0; b.working = false; } // SL-014: Wartungshalle
  if (d.depot) { b.level = 1; b.tokens = d.depot.throughput; b.sent = 0; b.load = 0; b.blocked = 0; }
  b.invested = d.cost; // gold spent incl. upgrades (for the refund)
  if (d.tower) { b.cooldown = 0; b.aim = -Math.PI / 2; b.shots = 0; b.target = CONFIG.targetModes[0]; b.prio = false; b.ammoDebt = 0; b.ups = [0, 0]; b.dealt = 0; b.dry = 0; }
  if (type === 'depot') { b.store = {}; b.storeOn = false; } // depot store: ammo for the towers at it (logistics.js)
  if (type === 'hq') {
    b.store = {};
    for (const g of Object.keys(CONFIG.goods)) { b.store[g] = d.startStock?.[g] ?? 0; b.incoming[g] = 0; }
  }
  b.status = 'ok';
  return b;
}

/** Whether a building type is available (some need a research node first). */
/** Does this match offer the building at all? A campaign map hides buildings of its missing research. */
/** Bound to other maps? */
function offMap(state, type, d) {
  return d.maps && !d.maps.includes(state.mapId);
}

export function isAvailable(state, type) {
  const d = def(type);
  if (offMap(state, type, d)) return false;
  return !d.tech || techAllowed(state, d.tech) || hasTech(state, d.tech); // SL-032: or brought along (startTech)
}

export function isUnlocked(state, type) {
  const d = def(type);
  if (offMap(state, type, d)) return false;
  return !d.tech || hasTech(state, d.tech);
}

const hqGoodsCache = new WeakMap(); // state -> { n (researched nodes), ammo, raw }
/** Goods a tower fires (bolts, grenades, …). */
export const AMMO_GOODS = new Set(Object.values(CONFIG.buildings).map((d) => d.tower?.ammo).filter(Boolean));

/**
 * HQ-Lager im gleichen Bild (Gesellschafter 07.12., Paket C): the goods the HQ store shows – what the unlocked works make,
 * split into tower ammo and the rest, in the order of CONFIG.goods. Cached per match until the research changes.
 */
export function hqGoods(state) {
  let n = 0;
  for (const k in state.tech) if (state.tech[k]) n++;
  const c = hqGoodsCache.get(state);
  if (c?.n === n) return c;
  const made = new Set();
  for (const type in CONFIG.buildings) {
    const d = CONFIG.buildings[type];
    if (d.recipe && isUnlocked(state, type)) for (const g in d.recipe.out) made.add(g);
  }
  const goods = Object.keys(CONFIG.goods).filter((g) => made.has(g));
  const out = { n, ammo: goods.filter((g) => AMMO_GOODS.has(g)), raw: goods.filter((g) => !AMMO_GOODS.has(g)) };
  hqGoodsCache.set(state, out);
  return out;
}

export function buildingAt(state, col, row) {
  for (const b of state.buildings) {
    const s = def(b.type).size;
    if (col >= b.col && col < b.col + s && row >= b.row && row < b.row + s) return b;
  }
  return null;
}

/**
 * Placement check without gold (used for highlighting valid tiles).
 * Returns { ok: true } or { ok: false, reason }. net false: a tile outside the network counts as free (Kettenplan).
 */
export function checkPlacement(state, type, col, row, net = true) {
  const d = def(type);
  if (!d || d.fixed || offMap(state, type, d)) return { ok: false, reason: t('Unbekanntes Gebäude') };
  const stage = learnBlock(state, type);
  if (stage) return { ok: false, reason: stage.locked };
  if (!isUnlocked(state, type)) return { ok: false, reason: t('Erforsche zuerst „{name}“', { name: CONFIG.tech.nodes[d.tech].name }) };
  const map = getMap(state.mapId);
  const ter = map.terrainAt(col, row);
  if (ter < 0) return { ok: false, reason: t('Außerhalb der Karte') };
  if (ter === TERRAIN.path) return { ok: false, reason: t('Auf dem Pfad kannst du nicht bauen') };
  if (ter === TERRAIN.water) return { ok: false, reason: t('Im Wasser kannst du nicht bauen') };
  if (ter === TERRAIN.bridge) return { ok: false, reason: t('Auf der Brücke kannst du nicht bauen') };
  if (onLandmark(map, col, row)) return { ok: false, reason: t('Am Gipfel kannst du nicht bauen') };
  if (d.coastal && !isCoastal(map, col, row)) return { ok: false, reason: d.coastalText ?? t('Nur neben Wasser baubar') }; // chain F: „am Eis“
  if (buildingAt(state, col, row)) return { ok: false, reason: t('Das Feld ist belegt') };
  if (d.terrain) {
    if (ter !== TERRAIN[d.terrain]) return { ok: false, reason: t('{name} nur auf {terrain}', { name: d.name, terrain: terrainLabel(d.terrain) }) };
    const empty = emptyFieldAt(state, col, row); // QA 09.12.: no extractor on a worked-out field
    if (empty) return { ok: false, reason: t('Feld leer – 0 {good}', { good: low(CONFIG.goods[empty.good].name) }) };
  } else if (ter !== TERRAIN.ground && !terrainUnused(state, TERRAIN_NAMES[ter])) {
    return { ok: false, reason: t('Rohstofffeld ({terrain}). Baue hier nur das passende Rohstoffgebäude.', { terrain: terrainLabel(TERRAIN_NAMES[ter]) }) };
  }
  if (net && !getNetwork(state).covered(col, row)) return { ok: false, reason: outsideReason(state, type, col, row) };
  return { ok: true };
}

/**
 * QA 15.12. (Gletscher): a depot just out of reach names the gap – „3,2 Felder bis zum nächsten Depot, es reicht 3.“ –
 * so the player sees how far to move it. Farther away (or blocked by water) the old words stay.
 */
function outsideReason(state, type, col, row) {
  const near = type === 'depot' ? nearestNode(state, col + 0.5, row + 0.5) : null;
  if (!near || near.d <= near.r || near.d - near.r > CONFIG.netplan.gapNamed) return t('Außerhalb des Netzes. Baue zuerst ein Depot in der Nähe.');
  const dec = (n) => (Math.round(n * 10) / 10).toLocaleString(LOCALE);
  return t('Außerhalb des Netzes: {d} Felder bis zum nächsten Depot, es reicht {r}.', { d: dec(near.d), r: dec(near.r) });
}

/** The connected depot or HQ whose edge lies nearest the point: { d, r } in tiles, or null. */
function nearestNode(state, x, y) {
  let best = null;
  for (const b of getNetwork(state).depots) {
    const c = centerOf(b);
    const d = Math.hypot(c.x - x, c.y - y);
    const r = netRadius(state, b);
    if (!best || d - r < best.d - best.r) best = { d, r };
  }
  return best;
}

// English step 11: in the page language (fixed for the page view); English in lower case inside the sentence.
const TERRAIN_LABELS = {
  water: t('Wasser'), bridge: t('Brücke'), forest: t('Wald'), ore: t('Erzader'), coal: t('Kohleflöz'), oil: t('Ölquelle'),
  copper: t('Kupferader'), ground: t('Boden'),
};
export function terrainLabel(name) {
  return TERRAIN_LABELS[name] ?? name;
}
