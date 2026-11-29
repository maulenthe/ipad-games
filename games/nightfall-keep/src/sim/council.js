import { CONFIG } from '../config.js';

export function createCouncil(points = 0) {
  return { points, decrees: {}, mana: 0 };
}

export function hasDecree(state, id) {
  return state.council.decrees[id] === true;
}

export function councilReason(state, id) {
  if (!Object.hasOwn(CONFIG.council.nodes, id)) return 'Wähle einen Beschluss';
  const node = CONFIG.council.nodes[id];
  if (state.phase !== 'day') return 'Der Kronrat tagt nur am Tag';
  if (hasDecree(state, id)) return 'Bereits beschlossen';
  if (node.requires && !hasDecree(state, node.requires)) return 'Beschließe zuerst ' + CONFIG.council.nodes[node.requires].name;
  if (state.council.points < node.cost) return 'Nicht genug Kronpunkte';
  return null;
}
