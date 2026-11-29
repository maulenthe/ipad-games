// Passenger milestones follow actual arrivals. Only fully tracked financial years earn a point.
import { CONFIG } from '../config.js';

const D = CONFIG.development;

export function newDevelopment(trackYear = true) {
  return { owned: [], profitableYears: 0, yearProfit: 0, trackYear };
}

export function pointsLeft(state) {
  const d = state.development;
  const earned = D.milestones.filter(n => state.stats.delivered >= n).length + d.profitableYears;
  return earned - d.owned.reduce((sum, id) => sum + D.nodes[id].cost, 0);
}

export function factor(state, id) {
  return state.development.owned.includes(id) ? D.nodes[id].factor : 1;
}

export function canDevelop(state, id) {
  if (!Object.hasOwn(D.nodes, id)) return 'Unbekannte Entwicklung.';
  const node = D.nodes[id];
  if (state.development.owned.includes(id)) return 'Bereits entwickelt.';
  const daysPerYear = CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear;
  if (id === 'widebody' && state.day >= (CONFIG.planes.widebody.unlockYear - 1) * daysPerYear) return 'Der Widebody ist bereits verfügbar.';
  if (node.after && !state.development.owned.includes(node.after)) return 'Wähle zuerst ' + D.nodes[node.after].name + '.';
  return pointsLeft(state) < node.cost ? 'Zu wenige Entwicklungspunkte.' : null;
}

export function develop(state, {id}) {
  const reason = canDevelop(state, id);
  if (reason) return { ok: false, reason };
  state.development.owned.push(id);
  return { ok: true };
}

export function recordProfit(state, week, profit) {
  const d = state.development;
  d.yearProfit += profit;
  if (week % CONFIG.time.weeksPerYear !== 0) return;
  if (d.trackYear && d.yearProfit > 0) d.profitableYears++;
  d.yearProfit = 0;
  d.trackYear = true;
}
