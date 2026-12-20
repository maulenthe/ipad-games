// The skill tree of a run: three branches, a node opens when its parent has one level.
import { CONFIG } from '../config.js';
import { recalc } from './mods.js';

const T = CONFIG.tree;
const INDEX = new Map(); // id -> { node, branch, i }
for (const [branch, def] of Object.entries(T.branches)) def.nodes.forEach((node, i) => INDEX.set(node.id, { node, branch, i }));

export function nodeInfo(id) { return INDEX.get(id); }
export function nodeMax(node) { return node.max || 3; }
export function nodeLevel(state, id) { return state.tree[id] || 0; }

/** Price of the next level of a node, or -1 when it is complete. */
export function nodeCost(state, id) {
  const { node, i } = INDEX.get(id), level = nodeLevel(state, id);
  if (level >= nodeMax(node)) return -1;
  // A node with one level only costs like a third level.
  return T.costs[T.rows[i]][nodeMax(node) === 1 ? 2 : level];
}

/** The parent that must have a level first, or null. */
export function nodeParent(id) {
  const { branch, i } = INDEX.get(id);
  return T.parent[i] < 0 ? null : T.branches[branch].nodes[T.parent[i]];
}

export function nodeOpen(state, id) {
  const parent = nodeParent(id);
  return !parent || nodeLevel(state, parent.id) > 0;
}

export function canUpgrade(state, id) {
  if (!INDEX.has(id) || !nodeOpen(state, id)) return false;
  const cost = nodeCost(state, id);
  return cost >= 0 && state.light >= cost;
}

export function upgrade(state, id) {
  if (!canUpgrade(state, id)) return false;
  state.light -= nodeCost(state, id);
  state.tree[id] = nodeLevel(state, id) + 1;
  recalc(state);
  return true;
}

/** Adds the effects of all bought levels to the effect table. */
export function addTree(state, add) {
  for (const id of Object.keys(state.tree)) {
    const info = INDEX.get(id);
    if (info) add({ [info.node.fx]: info.node.step }, state.tree[id]);
  }
}
