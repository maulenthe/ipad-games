// Kommandant mit Talentbaum (v1.1, VISION §0.3). Stars give talent points (TP); the player spends them on
// a tree with 3 branches. A match copies the chosen talents at its start into state.talents ({ id: true });
// the simulation reads only state.talents (deterministic, testable). No DOM.
import { CONFIG } from '../config.js';
import { modMul } from './modifiers.js';

const C = CONFIG.commander;

/** Whether the running match has talent id. */
export function hasTalent(state, id) {
  return !!state.talents?.[id];
}

const TN = CONFIG.tech.nodes;

/**
 * Product of `key` over the match's talents (1 without any). Probe „Forschung mit Weiche“ (04.12.): research nodes
 * with `fx` use the same keys, so their effect reaches every rule that already asks for a talent.
 */
export function talentMul(state, key) {
  let f = 1;
  const t = state.talents;
  if (t) for (const id in t) if (t[id] && C.nodes[id]?.[key] !== undefined) f *= C.nodes[id][key];
  const r = state.tech;
  if (r) for (const id in r) if (r[id] && TN[id]?.fx?.[key] !== undefined) f *= TN[id].fx[key];
  // SLC-018 Wiederholbare Forschung: a repeatable node applies its factor once per level
  const l = state.techLevel;
  if (l) for (const id in l) if (l[id] > 0 && TN[id]?.fx?.[key] !== undefined) f *= TN[id].fx[key] ** l[id];
  return f;
}

/** Sum of `key` over the match's talents and research `fx` (0 without any). */
export function talentAdd(state, key) {
  let n = 0;
  const t = state.talents;
  if (t) for (const id in t) if (t[id] && typeof C.nodes[id]?.[key] === 'number') n += C.nodes[id][key];
  const r = state.tech;
  if (r) for (const id in r) if (r[id] && typeof TN[id]?.fx?.[key] === 'number') n += TN[id].fx[key];
  return n;
}

/** Gold price of a building type in this match (talents may change it). */
export function buildCost(state, type) {
  if (state.kits?.[type] > 0) return 0; // SLC-022 Scheibe 3: a kit from the start delivery builds for free
  const base = CONFIG.buildings[type].cost;
  const t = state.talents;
  let f = type === 'depot' ? modMul(state, 'depotCost') : 1;
  for (const id in t) {
    const n = C.nodes[id];
    if (t[id] && n?.costMul && n.costTypes.includes(type)) f *= n.costMul;
  }
  return f === 1 ? base : Math.round(base * f);
}

/** Gold price of a tower upgrade tier with base price `cost` in this match. */
export function upgradeCost(state, cost) {
  const f = talentMul(state, 'upgradeMul');
  return f === 1 ? cost : Math.round(cost * f);
}

/** Demolish refund rate (share of the invested gold). */
export function refundRate(state) {
  return hasTalent(state, 'fullRefund') ? C.nodes.fullRefund.refund : CONFIG.economy.refundRate;
}

// --- Meta: points and the tree --------------------------------------------------------------------

/** Talent points earned: 1 per star on every campaign map and difficulty (meta.stars). */
export function talentPoints(stars) {
  let n = 0;
  for (const mapId of CONFIG.campaign.order) {
    for (const m of Object.values(stars?.[mapId] ?? {})) if (m) n += (m.win ? 1 : 0) + (m.lives ? 1 : 0) + (m.challenge ? 1 : 0);
  }
  return n;
}

/** Branch, position (0–4) and TP cost of node id, or null. */
export function nodeInfo(id) {
  for (const br of C.branches) {
    const i = br.nodes.indexOf(id);
    if (i >= 0) return { branch: br, index: i, cost: C.costs[i] };
  }
  return null;
}

/** TP spent by a talent set. */
export function spentPoints(sel) {
  let n = 0;
  for (const id in sel ?? {}) if (sel[id]) n += nodeInfo(id)?.cost ?? 0;
  return n;
}

/**
 * Cleans a talent set: unknown ids out, a node without the node above it out, and nodes from the bottom up
 * out while the set costs more than `points`. Returns a new { id: true } object.
 */
export function validTalents(sel, points) {
  const out = {};
  for (const br of C.branches) {
    for (const id of br.nodes) {
      if (!sel?.[id]) break; // a gap ends the branch
      out[id] = true;
    }
  }
  while (spentPoints(out) > points) {
    // drop the most expensive last node of any branch
    let drop = null;
    for (const br of C.branches) {
      const last = br.nodes.filter((id) => out[id]).at(-1);
      if (last && (!drop || nodeInfo(last).cost > nodeInfo(drop).cost)) drop = last;
    }
    delete out[drop];
  }
  return out;
}

/**
 * State of node id for the tree: 'on' (taken), 'open' (can be taken now), 'poor' (next in line, too few TP)
 * or 'locked' (the node above is missing).
 */
export function nodeState(sel, points, id) {
  if (sel?.[id]) return 'on';
  const info = nodeInfo(id);
  const above = info.index > 0 ? info.branch.nodes[info.index - 1] : null;
  if (above && !sel?.[above]) return 'locked';
  return spentPoints(sel) + info.cost <= points ? 'open' : 'poor';
}

/** Takes node id (if open) or gives it back with every node under it. Returns a new set. */
export function toggleTalent(sel, points, id) {
  const st = nodeState(sel, points, id);
  const out = { ...sel };
  if (st === 'on') {
    const { branch, index } = nodeInfo(id);
    for (const n of branch.nodes.slice(index)) delete out[n];
    return out;
  }
  if (st === 'open') out[id] = true;
  return out;
}
