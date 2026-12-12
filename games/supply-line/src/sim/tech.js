import { endlessHqStage, endlessHqUnlock } from './endless.js';
// Technology tree (VISION §8) and every effect it has on the rules. Other modules ask here
// instead of reading raw config values, so research applies everywhere consistently.
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { def } from './network.js';
import { learnBlock } from './learn.js';
import { talentMul } from './talents.js';
import { modMul } from './modifiers.js';

const TECH = CONFIG.tech;

export function hasTech(state, id) {
  return !!state.tech?.[id];
}

/** SLC-018: level of a repeatable node in this match (0 = not yet researched). */
export function techLevel(state, id) {
  return state.techLevel?.[id] ?? 0;
}

function canUnlockResearch(state) {
  return modMul(state, 'research') !== 0;
}

/** Is node id part of this match? Campaign maps offer only their own nodes (SL-021). */
export function techAllowed(state, id) {
  if (!canUnlockResearch(state) && !hasTech(state, id)) return false;
  if (TECH.nodes[id]?.repeat) return !!state.endless; // SLC-018: repeatable research only in endless mode
  const list = state.rules === 'campaign' ? CONFIG.maps[state.mapId]?.campaign?.tech : null;
  // Forschung mit Weiche (`probe` nodes, src/switches.js): only where a campaign map lists them (maps 2–15), never in
  // free play or endless.
  if (TECH.nodes[id]?.probe) return !!list?.includes(id);
  return !list || list.includes(id);
}

/** Probe „Forschung mit Weiche“: the other node of the switch of `id` when that one is researched, else null. */
export function closedBy(state, id) {
  const other = TECH.nodes[id]?.pair;
  return other && hasTech(state, other) ? other : null;
}

/**
 * FP price of a node in this match. Probe „Forschung mit Weiche“ (QA-Spaß 04.12.: the choice came too late): a switch
 * node has no predecessor; the first switch costs CONFIG.tech.switchCosts[0], each further one the next price.
 */
export function techCost(state, id) {
  const n = TECH.nodes[id];
  if (n?.repeat) return Math.round(n.cost * TECH.repeatGrowth ** techLevel(state, id)); // SLC-018: each level costs more
  if (!n?.pair) return n?.cost ?? 0;
  const kits = hasTech(state, id) ? 0 : state.kits?.switch ?? 0;
  // SLC-022 Scheibe 3: Forschungsakte – a free Weiche. QA 05.12.: only where it can be researched now; a locked node
  // (second row) shows the price it has after the free ones are used, not „gratis“.
  const locked = kits > 0 && missingReqs(state, id).length > 0;
  if (kits > 0 && !locked) return 0;
  const C = TECH.switchCosts;
  let taken = locked ? kits : 0;
  for (const k of Object.keys(state.tech ?? {})) if (state.tech[k] && TECH.nodes[k]?.pair) taken++;
  if (hasTech(state, id)) taken--;
  return C[Math.min(Math.max(0, taken), C.length - 1)];
}

/**
 * QA-Spaß 05.12. (Forschung mit Weiche): the price ladder of the switches still open in this match – the next price and
 * the ones after it, at most `n` and never more than the switches left to choose. [] without switches on this map.
 */
export function switchLadder(state, n = 3) {
  const C = TECH.switchCosts;
  let taken = 0;
  let open = 0;
  for (const [id, node] of Object.entries(TECH.nodes)) {
    if (!node.pair || !techAllowed(state, id)) continue;
    if (hasTech(state, id)) taken++;
    else if (id < node.pair && !hasTech(state, node.pair) && techAllowed(state, node.pair)) open++; // count each pair once
  }
  // QA 05.12.: the Forschungsakte makes the next switch free – [0, 220, 400]; the free one still counts as taken.
  const kits = state.kits?.switch ?? 0;
  const out = [];
  for (let i = 0; i < Math.min(n, open); i++) out.push(i < kits ? 0 : C[Math.min(taken + i, C.length - 1)]);
  return out;
}

/** Research node an extractor of resource terrain `name` needs (null for forest and unknown names). */
let extractorTech = null;
function techOfTerrain(name) {
  if (!extractorTech) {
    extractorTech = {};
    for (const d of Object.values(CONFIG.buildings)) if (d.terrain && !(d.terrain in extractorTech)) extractorTech[d.terrain] = d.tech ?? null;
  }
  return extractorTech[name] ?? null;
}

/**
 * Lesbarkeit 2026-12-01 (own play test, first minute on Kohlental): resource terrain this match never uses – its
 * extractor needs research the campaign map does not offer. Such a field is plain ground: buildable and drawn as ground.
 */
export function terrainUnused(state, name) {
  const t = techOfTerrain(name);
  return !!t && !hasTech(state, t) && !techAllowed(state, t);
}

/**
 * Can the player use tower `type` on this map (QA 2026-12-01: defeat tips name only usable towers)?
 * 'have' = buildable now, 'research' = needs a node this match still offers, 'none' = not on this map.
 * A chain whose raw material (terrain of its producers) is missing on the map counts as 'none'.
 */
export function towerAccess(state, type) {
  const d = CONFIG.buildings[type];
  if (!d || (d.maps && !d.maps.includes(state.mapId))) return 'none';
  if (d.tech) {
    const res = CONFIG.maps[state.mapId]?.resources ?? {};
    for (const b of Object.values(CONFIG.buildings)) {
      if (b.tech === d.tech && b.terrain && !(res[b.terrain]?.length)) return 'none';
    }
  }
  if (!d.tech || hasTech(state, d.tech)) return 'have';
  return techAllowed(state, d.tech) ? 'research' : 'none';
}

/**
 * Prerequisites of node id still missing in this match ([] = none). Weiche II (05.12.): a node with `anyOf` needs only
 * one of its `requires` (either side of the first switch) – while none is researched, all of them are listed.
 */
export function missingReqs(state, id) {
  const n = TECH.nodes[id];
  const missing = n.requires.filter((r) => !hasTech(state, r));
  return n.anyOf && missing.length < n.requires.length ? [] : missing;
}

/** Names of missing prerequisites as one text: „A, B“, or „A oder B“ for an `anyOf` node. */
export function missingText(state, id, missing = missingReqs(state, id)) {
  const names = missing.map((r) => TECH.nodes[r].name);
  return TECH.nodes[id].anyOf ? names.join(` ${t('oder')} `) : names.join(', ');
}

/** Row of a node in the research tree (SL-027): 0 for roots, else one below its deepest predecessor. */
export function techDepth(id) {
  const req = TECH.nodes[id].requires;
  return req.length ? 1 + Math.max(...req.map((r) => techDepth(r))) : 0;
}

/** { ok } or { ok: false, reason } – whether node id can be researched right now (a closed switch side cannot). */
export function checkResearch(state, id) {
  const n = TECH.nodes[id];
  if (!n) return { ok: false, reason: t('Unbekannte Forschung') };
  if (hasTech(state, id)) return { ok: false, reason: t('Schon erforscht') };
  if (!canUnlockResearch(state)) return { ok: false, reason: CONFIG.modifiers.noResearch.disabled };
  if (!techAllowed(state, id)) return { ok: false, reason: t('Gibt es auf dieser Karte nicht') };
  const stage = learnBlock(state, 'research');
  if (stage) return { ok: false, reason: stage.locked };
  if (n.soon) return { ok: false, reason: t('Kommt mit {v}', { v: n.soon }) };
  const other = closedBy(state, id);
  if (other) return { ok: false, reason: t('Weiche: Du hast „{name}“ gewählt', { name: TECH.nodes[other].name }) };
  const missing = missingReqs(state, id);
  if (missing.length) return { ok: false, reason: t('Erforsche zuerst: {list}', { list: missingText(state, id, missing) }) };
  const cost = techCost(state, id);
  if (state.fp < cost) return { ok: false, reason: t('Nicht genug Forschungspunkte ({n} benötigt)', { n: cost }) };
  return { ok: true };
}

export function research(state, id) {
  const check = checkResearch(state, id);
  if (!check.ok) return check;
  const cost = techCost(state, id);
  state.fp -= cost;
  if (!cost && TECH.nodes[id].pair && state.kits?.switch > 0) { // SLC-022 Scheibe 3: the free Weiche is used up
    state.kits.switch -= 1;
    if (!state.kits.switch) delete state.kits.switch;
  }
  if (TECH.nodes[id].repeat) (state.techLevel ??= {})[id] = techLevel(state, id) + 1; // SLC-018
  else state.tech[id] = true;
  if (TECH.nodes[id].fx?.radius) state.netRev = (state.netRev ?? 0) + 1; // Fernversorgung: the network reach changed
  return { ok: true };
}

/** Seconds per production cycle, including "Doppelschicht". */
export function recipeTime(state, b) {
  const d = def(b.type);
  const t = (d.recipe ?? d.lab).time * (CONFIG.maps[state.mapId]?.slowRecipe?.[b.type] ?? 1); // Frostsee: Frost
  const tools = d.recipe ? talentMul(state, 'speed') : 1; // research (Fließband, Akkord): factories, not the lab
  const extraction = d.terrain ? modMul(state, 'extraction') : 1;
  return (hasTech(state, 'doubleShift') ? t / TECH.effects.doubleShiftSpeed : t) / tools / extraction / (factoryTier(b)?.speed ?? 1);
}

/**
 * Probe „Werk mit Weiche“: true if factory b can take a way on this map (CONFIG.factoryBranches) – a processing
 * factory only (a recipe with inputs; extractors and the lab stay plain).
 */
export function factoryBranching(state, b) {
  if (b.branch != null) return true;
  const r = def(b.type).recipe;
  const maps = CONFIG.factoryBranches;
  return !!r && Object.keys(r.in).length > 0 && (maps === 'all' || (Array.isArray(maps) && maps.includes(state?.mapId)));
}

/** The tier factory b stands on ({ speed } (Tempo) or { free } (Sparwerk)), or null at the base stage. */
export function factoryTier(b) {
  return b.branch == null || !def(b.type).recipe ? null : CONFIG.factoryWays[b.branch].tiers[(b.level ?? 1) - 2] ?? null;
}

/** Next stage of factory b on its way (or on `branch` before the choice): { level, branch, cost, speed | free } or null. */
export function nextFactoryStage(b, branch = 0) {
  const way = b.branch ?? branch;
  const tier = CONFIG.factoryWays[way]?.tiers[(b.level ?? 1) - 1];
  return tier ? { level: (b.level ?? 1) + 1, branch: way, ...tier } : null;
}

/** { ok } or { ok: false, reason } – whether factory b can take its next stage now (incl. gold). */
export function checkFactoryUpgrade(state, b, branch = 0) {
  if (!factoryBranching(state, b)) return { ok: false, reason: t('Auf dieser Karte nicht ausbaubar'), rule: 'max' };
  const next = nextFactoryStage(b, branch);
  if (!next) return { ok: false, reason: t('Höchste Stufe erreicht'), rule: 'max' };
  if (state.gold < next.cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: next.cost }) };
  return { ok: true };
}

/** Input capacity of building b for good g, including "Notreserve" for towers. */
export function capOf(state, b, g) {
  const d = def(b.type);
  const base = d.inCap?.[g] ?? 0;
  if (!d.tower) return base;
  const f = hasTech(state, 'reserve') ? TECH.effects.reserveFactor : 1;
  return f === 1 ? base : Math.round(base * f);
}

/** HQ storage capacity per good, including "Lagerhaus". */
export function hqCap(state, b = null) {
  const d = def('hq');
  if (b?.outpost) return d.outpost.storageCap; // SL-056: the Vorposten has a small store
  return hasTech(state, 'storage') ? d.storageCapTech : d.storageCap;
}

/** Ammo actually consumed for `base` units (fractional, see combat.js), incl. "Sparmunition". */
export function ammoUse(state, base) {
  const f = talentMul(state, 'ammo'); // Probe „Hartkern“: +20 % ammo per shot
  return (hasTech(state, 'ammoEff') ? base * (1 - TECH.effects.ammoSaving) : base) * f;
}

/**
 * Probe „Depot mit Weiche“ / „HQ mit Weiche“: true if this depot or HQ picks a way at its first upgrade
 * (CONFIG.depotBranches / CONFIG.hqBranches). A Vorposten grows like a plain depot.
 */
export function depotBranching(state, b) {
  if (b.branch != null) return true;
  // HQ rollout 12.12.: an HQ a running match already raised on the plain stages keeps them (saves from before the rollout)
  if (b.type === 'hq' && (b.level ?? 1) > 1) return false;
  const maps = b.type === 'depot' ? CONFIG.depotBranches : b.type === 'hq' && !b.outpost ? CONFIG.hqBranches : null;
  return maps === 'all' || (Array.isArray(maps) && maps.includes(state?.mapId));
}

/**
 * Next depot stage of b: { level, radius, throughput, cost, tech } or null at max level.
 * branch: the way a branching depot would take (its own once chosen, else this one, else 0).
 */
export function nextDepotStage(b, state = null, branch = 0) {
  if (depotBranching(state, b)) { // the ways replace the plain stages (an HQ way also replaces endless HQ IV/V)
    const way = b.branch ?? branch;
    const stage = def(b.type).branches[way]?.tiers[(b.level ?? 1) - 1];
    return stage ? { level: (b.level ?? 1) + 1, branch: way, ...stage } : null;
  }
  if (state?.endless && (b.level ?? 1) >= 3) return endlessHqStage(b);
  const ups = b.outpost ? def('depot').upgrades : def(b.type).upgrades; // SL-056: a Vorposten grows like a depot
  if (!ups) return null;
  const stage = ups[(b.level ?? 1) - 1];
  return stage ? { level: (b.level ?? 1) + 1, ...stage } : null;
}

/** { ok } or { ok: false, reason } – whether depot b can be upgraded now (incl. gold). */
export function checkDepotUpgrade(state, b, branch = 0) {
  const next = nextDepotStage(b, state, branch);
  if (!next) return { ok: false, reason: t('Höchste Stufe erreicht'), rule: 'max' };
  if (next.afterWave != null) {
    if (!endlessHqUnlock(state, next)) return { ok: false, reason: t('Ab Endlos-Welle {n}', { n: next.afterWave }), rule: 'wave' };
    if (state.gold < next.cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: next.cost }) };
    return { ok: true };
  }
  // In endless mode a map that never offered HQ III must still reach the new stages.
  if (state.endless && b.type === 'hq' && !b.outpost && next.level === 3 && !techAllowed(state, next.tech)) {
    if (state.gold < next.cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: next.cost }) };
    return { ok: true };
  }
  // Depot-Weiche Scheibe 2 (09.12.): a campaign map can stop the depot ways at a stage (campaign.depotTop).
  const top = state.rules === 'campaign' && b.type === 'depot' ? CONFIG.maps[state.mapId]?.campaign?.depotTop : null;
  if (top && next.branch != null && next.level > top) return { ok: false, reason: t('Höchste Stufe auf dieser Karte'), rule: 'max' };
  // Balance 2026-12-02: a campaign map without „Depot III“ stops depots at stage II.
  if (next.tech && !techAllowed(state, next.tech)) return { ok: false, reason: t('Höchste Stufe auf dieser Karte'), rule: 'max' };
  // rule 'tech' + tech (Erstspieler-Pass 2026-12-03): an advice „… ausbauen“ names the research it still needs.
  if (next.tech && !hasTech(state, next.tech)) return { ok: false, reason: t('Erforsche zuerst „{name}“', { name: TECH.nodes[next.tech].name }), rule: 'tech', tech: next.tech };
  if (state.gold < next.cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: next.cost }) };
  return { ok: true };
}
