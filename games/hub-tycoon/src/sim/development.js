import { CONFIG } from '../config.js';

const D = CONFIG.development;

export function createDevelopment(delivered = 0) {
  const milestones = D.passengers.filter((threshold) => delivered >= threshold).length;
  return { points: milestones, milestones, yearProfit: 0, upgrades: {} };
}

export function recordPassengers(state) {
  const dev = state.development;
  const before = dev.milestones;
  while (dev.milestones < D.passengers.length && state.stats.delivered >= D.passengers[dev.milestones]) dev.milestones++;
  const earned = dev.milestones - before;
  dev.points += earned;
  return earned;
}

export function recordProfit(state, profit, week) {
  const dev = state.development;
  dev.yearProfit += profit;
  if (week % CONFIG.time.weeksPerYear !== 0) return 0;
  const earned = dev.yearProfit >= D.profitTarget ? D.profitPoints : 0;
  dev.points += earned;
  dev.yearProfit = 0;
  return earned;
}

export function hasDevelopment(state, id) {
  return state.development.upgrades[id] === true;
}

export function developmentReason(state, id) {
  if (!Object.hasOwn(D.nodes, id)) return 'Unbekannte Entwicklung';
  const node = D.nodes[id];
  if (hasDevelopment(state, id)) return 'Bereits entwickelt';
  if (node.requires && !hasDevelopment(state, node.requires)) return 'Entwickle zuerst ' + D.nodes[node.requires].name;
  return state.development.points < node.cost ? 'Zu wenige Entwicklungspunkte' : null;
}
