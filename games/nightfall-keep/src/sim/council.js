// Council decisions last for one campaign. The client names a decree so a repeated tap is harmless.
import { CONFIG } from '../config.js';

const C = CONFIG.council;

export function nightReward(night) {
  return C.bossNights.includes(night) ? C.bossPoints : C.nightPoints;
}

export function newCouncil(completedNights = 0) {
  const bossCount = C.bossNights.filter(n => n <= completedNights).length;
  return { points: completedNights * C.nightPoints + bossCount * (C.bossPoints - C.nightPoints),
    ranks: { economy: 0, military: 0, magic: 0 }, specialty: null };
}

export function decreeReason(state, branch, id) {
  if (state.phase !== 'day') return 'Der Kronrat tagt am Tag.';
  if (!Object.hasOwn(C.branches, branch)) return 'Unbekannter Ast.';
  const council = state.council;
  const rank = council.ranks[branch];
  const next = C.branches[branch].nodes[rank];
  if (!next || next.id !== id) return 'Wähle den nächsten Beschluss in diesem Ast.';
  if (rank >= C.openRanks && council.specialty && council.specialty !== branch) return 'Du hast eine andere Spezialisierung gewählt.';
  if (council.points < next.cost) return 'Zu wenige Kronpunkte.';
  return null;
}

export function enact(state, branch, id) {
  const reason = decreeReason(state, branch, id);
  if (reason) return { ok: false, reason };
  const c = state.council;
  c.points -= C.branches[branch].nodes[c.ranks[branch]].cost;
  c.ranks[branch]++;
  if (c.ranks[branch] > C.openRanks) c.specialty = branch;
  return { ok: true };
}

export function rainCooldown(state) {
  const bonus = state.council.ranks.magic >= 1 ? C.effects.cooldownReduction : 0;
  return CONFIG.abilities.fireRain.cooldown - bonus;
}

export function rainRadius(state) {
  const bonus = state.council.ranks.magic >= 2 ? C.effects.extraRadius : 0;
  return CONFIG.abilities.fireRain.radius + bonus;
}
