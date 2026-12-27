// Night planning: from which side the enemy comes, how strong and with whom. One plan for every map (CONFIG.nights).
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';

const N = CONFIG.nights;

export function lastNight(state) {
  return CONFIG.campaigns[state.campaign].nights ?? null; // null = Endlos
}

/** Night n of a map: { sides, special, boss, foe } – who joins the raiders. Every third night is special, the last one brings the boss. */
export function nightPlan(campaign, n) {
  const map = CONFIG.campaigns[campaign];
  const endless = !map.nights;
  const boss = endless ? (n % N.endlessBossEvery === 0 ? map.bosses[(n / N.endlessBossEvery - 1) % map.bosses.length] : null)
    : n === map.nights ? map.boss : null;
  const special = !boss && n % N.specialEvery === 0 ? map.specials[(n / N.specialEvery - 1) % map.specials.length] : null;
  return { sides: n < N.twoSidesFrom ? 1 : 2, special, boss, foe: n >= N.escortsFrom ? map.foes[n % map.foes.length] : null };
}

/** HP factor of the enemies in night n. A boss brings his own LP; in Endlos he grows after the first one. */
export function enemyHpFactor(night, boss = false) {
  if (boss) return Math.max(1, night / N.endlessBossEvery);
  return 1 + Math.max(0, night - N.hpFrom + 1) * N.hpPerNight + Math.max(0, night - N.endlessBossEvery) * N.endlessHp;
}

/** The first night from `from` on that brings the boss. */
export function bossNight(campaign, from) {
  const { nights } = CONFIG.campaigns[campaign];
  return nights ?? Math.ceil(from / N.endlessBossEvery) * N.endlessBossEvery;
}

/** The road the next boss will take: the main road of the first night (null before the first plan). */
export const bossRoad = (state) => state.wave?.first ?? null;

/** The roads of night n, main force first. Night 2 comes back over the road of night 1. Then the enemy looks for another way in:
 * never the same main road twice in a row, and until night `returnFrom` not the first one again (where the map has a third road).
 * A road that opens tonight is always attacked. The boss takes the road of night 1 (bossRoad). */
function pickRoads(state, n, sides, first) {
  const ids = state.paths.filter((p) => p.opens <= n).map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const last = state.wave?.attacks[0]?.pathId;
  const toBack = (id) => { const at = ids.indexOf(id); if (at >= 0) ids.push(...ids.splice(at, 1)); };
  const toFront = (id) => { const at = ids.indexOf(id); if (at >= 0) ids.unshift(...ids.splice(at, 1)); };
  // The boss comes over the road of the first night (bossRoad): the player can know his side nights ahead and pay for it in time.
  const boss = Boolean(nightPlan(state.campaign, n).boss);
  if (boss && first != null) toFront(first);
  else if (n === 2 && ids.includes(last)) toFront(last);
  else {
    // ... and the night before him the main force takes another road (never the same main road twice in a row).
    if ((n < N.returnFrom || nightPlan(state.campaign, n + 1).boss) && ids.length > 2) toBack(first);
    toBack(last);
  }
  const fresh = ids.findIndex(id => n > 1 && state.paths[id].opens === n);
  if (fresh > 0) ids.unshift(...ids.splice(fresh, 1));
  return ids.slice(0, sides);
}

/**
 * Plans night n at the start of the day, so the player knows the side, the strength and the kinds before he spends his gold.
 * Returns { night, special, boss, first: main road of night 1, attacks: [{ pathId, counts: {type: n} }] (main force first), queue: [{ t, pathId, type }], next }.
 */
export function planNight(state, n) {
  const plan = nightPlan(state.campaign, n);
  const map = CONFIG.campaigns[state.campaign];
  const difficulty = (CONFIG.difficulty[state.difficulty] ?? CONFIG.difficulty.normal).enemies;
  const steep = Math.min(n, N.endlessBossEvery) - 1; // the curve bends up to night 12, later nights (Endlos) add the same each time
  const budget = (N.base + N.grow * (n - 1) + N.accel * steep ** 2 + N.endlessGrow * (n - 1 - steep)) * difficulty * (map.pressure ?? 1);
  const roads = pickRoads(state, n, plan.sides, state.wave?.first);
  const rounds = Math.min(N.maxRounds, 1 + Math.floor(n / N.roundEvery));
  const queue = [];
  const attacks = roads.map((pathId, i) => {
    const share = budget * (roads.length > 1 ? N.sideShare[i] : 1);
    const counts = {};
    let t = 0;
    const add = (type, worth) => {
      const { weight } = CONFIG.enemies[type];
      const count = Math.max(1, Math.round(worth / weight));
      const spacing = Math.min(N.maxSpacing, N.spacing * Math.max(1, weight), N.groupSpan / count);
      counts[type] = (counts[type] ?? 0) + count;
      for (let k = 0; k < count; k++) { queue.push({ t, pathId, type }); t += spacing; }
    };
    const other = plan.special ?? plan.foe;
    const otherShare = plan.special ? N.specialShare : plan.foe ? N.escortShare : 0;
    // The enemy comes in rounds: between them there is time to send a squad to the other wall.
    for (let r = 0; r < rounds; r++) {
      if (other) add(other, share * otherShare / rounds);
      add('raider', share * (1 - otherShare) / rounds);
      t += N.roundGap;
    }
    if (plan.boss && i === 0) {
      counts[plan.boss] = 1;
      queue.push({ t: Math.max(0, t - N.roundGap), pathId, type: plan.boss }); // last of all
    }
    return { pathId, counts };
  });
  queue.sort((a, b) => a.t - b.t || a.pathId - b.pathId);
  return { night: n, special: plan.special, boss: plan.boss, attacks, queue, next: 0, first: state.wave?.first ?? roads[0] };
}
