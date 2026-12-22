// The tree of a run: three branches of four nodes. Every level up gives one point; a point takes the next node of a branch.
import { CONFIG } from '../config.js';
import { recalc } from './mods.js';

const INDEX = new Map(); // id -> { node, branch, i }
for (const [branch, def] of Object.entries(CONFIG.tree)) def.nodes.forEach((node, i) => INDEX.set(node.id, { node, branch, i }));

export function nodeInfo(id) { return INDEX.get(id); }
export function hasNode(state, id) { return !!state.tree[id]; }

/** A node is open when it is the first of its branch or the one above it is taken. */
export function nodeOpen(state, id) {
  const info = INDEX.get(id);
  return !!info && (info.i === 0 || hasNode(state, CONFIG.tree[info.branch].nodes[info.i - 1].id));
}

export function canTake(state, id) { return state.points > 0 && nodeOpen(state, id) && !hasNode(state, id); }

export function take(state, id) {
  if (!canTake(state, id)) return false;
  state.points--;
  state.tree[id] = 1;
  recalc(state);
  return true;
}

/** Nodes the player can still take. */
export function nodesLeft(state) {
  let n = 0;
  for (const id of INDEX.keys()) if (!hasNode(state, id)) n++;
  return n;
}

/** Adds the effects of all taken nodes to the effect table. */
export function addTree(state, add) {
  for (const id of Object.keys(state.tree)) { const info = INDEX.get(id); if (info) add(info.node.fx); }
}
