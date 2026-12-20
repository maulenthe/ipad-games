// Night planning: which roads are attacked by what, and when each enemy appears.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';

/** Waves definition of night n (1-based). Nights past the table reuse the last entry. */
export function waveDef(n, campaign) {
  const profile = CONFIG.campaigns[campaign];
  if (profile?.waves) return n > profile.waves.length && profile.siege ? siegeNight(profile, n) : profile.waves[Math.min(n, profile.waves.length) - 1];
  const list = CONFIG.nights.waves;
  const base = list[Math.min(n, list.length) - 1];
  const shield = CONFIG.nights.shieldbearers;
  if (n >= shield.firstNight && n <= shield.lastNight) {
    return { ...base, groups: [base.groups[0], { type: 'shieldbearer', count: shield.count }] };
  }
  if (campaign !== 'endless' || n <= list.length) return base;
  const { bossEvery, bosses } = CONFIG.nights.endless;
  const boss = n % bossEvery === 0 ? bosses[(n / bossEvery - 1) % bosses.length] : null;
  return { ...base, boss };
}

/**
 * Second act of a map (CONFIG siege): after the hand-made nights the last `cycle` nights come again,
 * every group grows by `ramp` per night, new enemy types join from their night and bosses come on their night.
 */
function siegeNight({ waves, siege }, n) {
  const late = n - waves.length;
  const base = waves[waves.length - siege.cycle + (late - 1) % siege.cycle];
  const grow = 1 + late * siege.ramp;
  const groups = base.groups.map(g => ({ ...g, count: Math.round(g.count * grow) }));
  for (const join of siege.joins) {
    if (n >= join.night) groups.push({ type: join.type, count: join.count + Math.floor((n - join.night) * join.grow), spacing: join.spacing });
  }
  return { dirs: Math.max(base.dirs, siege.dirs ?? 0), groups, boss: siege.bosses?.[n] };
}

/** Second act for the HUD: how much the siege has grown in night n and the next boss night; null before the siege. */
export function siegeInfo(campaign, n) {
  const map = CONFIG.campaigns[campaign];
  if (!map?.siege || n <= map.waves.length) return null;
  const boss = Object.keys(map.siege.bosses ?? {}).map(Number).find(night => night >= n) ?? null;
  const late = n - map.waves.length;
  return { grow: Math.round(100 * late * map.siege.ramp), hp: Math.round(100 * late * (map.siege.hp ?? 0)), boss };
}

/** HP factor of every enemy in night n: Endlos after `hpFromNight`, a map siege with `siege.hp` per siege night, else 1. */
export function enemyHpFactor(campaign, night) {
  const map = CONFIG.campaigns[campaign];
  if (map?.siege?.hp) return 1 + Math.max(0, night - map.waves.length) * map.siege.hp;
  if (campaign !== 'endless') return 1;
  const { hpFromNight, hpPerNight } = CONFIG.nights.endless;
  return 1 + Math.max(0, night - hpFromNight + 1) * hpPerNight;
}

/** Additional ordinary enemies per group in Endlos. */
export function endlessPressure(night) {
  const { firstRampNight, rampPerNight, maxPressure } = CONFIG.nights.endless;
  return Math.min(maxPressure, Math.max(0, night - firstRampNight + 1) * rampPerNight);
}

/** NK-097: night n is the first attack over this road (not night 1): only a vanguard comes, never a boss. */
export function isVanguard(state, pathId, n = state.night) {
  return n > 1 && state.firstAttack?.[pathId] === n;
}

/**
 * Plans night n. Called at the start of each day so the wave preview can show it.
 * Returns { night, attacks: [{ pathId, counts: {type: n} }], queue: [{ t, pathId, type }], next }.
 */
export function planNight(state, n) {
  const def = waveDef(n, state.campaign);
  const N = CONFIG.nights;
  // Pick `dirs` distinct roads (seeded shuffle).
  const ids = state.paths.filter((p) => p.opens <= n).map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random(state) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  // A road that opens tonight is always attacked: the card the day before promises it.
  ids.sort((a, b) => (state.paths[b].opens === n) - (state.paths[a].opens === n));
  const early = n < N.nextActNight;
  const endlessScale = state.campaign === 'endless' ? endlessPressure(n) : 0;
  // Gesellschafter 20.12. ("zu leicht"): every map has its own pressure on top of the difficulty (ordinary enemies per group).
  const difficulty = (CONFIG.difficulty[state.difficulty] ?? CONFIG.difficulty.normal).enemies * (CONFIG.campaigns[state.campaign]?.pressure ?? 1);
  const groupGap = early ? N.groupGap : N.laterGroupGap;
  const roads = ids.slice(0, Math.min(def.dirs, ids.length));
  // NK-097: the first attack over any road (after night 1) is a vanguard. Remember the night of each road's first attack.
  const first = state.firstAttack ??= state.paths.map(() => null);
  for (const id of roads) first[id] ??= n;
  // The boss never comes with a vanguard, unless every attacked road is new tonight.
  const bossRoad = roads.find(id => !isVanguard(state, id, n)) ?? roads[0];
  roads.sort((a, b) => a - b);

  const attacks = roads.map((pathId) => ({ pathId, counts: {} }));
  const queue = [];
  let carry = 0.5;
  function addGroup(attack, group, start) {
    // Round the extra enemies across the whole front instead of increasing every group at once.
    carry += group.count * endlessScale * difficulty;
    const extra = Math.floor(carry);
    carry -= extra;
    // A road on its first night sends a vanguard: a mistake there costs, but does not end the game (NK-095, NK-097).
    const share = isVanguard(state, attack.pathId, n) ? N.newRoadShare : 1;
    const count = Math.max(1, Math.round((Math.max(1, Math.round(group.count * difficulty)) + extra) * share));
    const spacing = group.spacing ?? N.spawnInterval;
    const { pathId, counts } = attack;
    counts[group.type] = (counts[group.type] ?? 0) + count;
    const late = share < 1 ? N.vanguardDelay : 0;
    for (let i = 0; i < count; i++) {
      queue.push({ t: start + late, pathId, type: group.type });
      start += spacing;
    }
    return start;
  }
  const schedule = N.campaignAssaults[state.campaign];
  const rounds = schedule?.rounds[n - 1] ?? 1;
  const interval = schedule?.intervals?.[n] ?? schedule?.interval;
  if (rounds > 1) {
    const formation = schedule.shieldFormation;
    for (let i = 0; i < rounds; i++) {
      // Rotate the front before switching troop types. Opening patrols stay small.
      const attack = attacks[i % attacks.length];
      const group = def.groups[Math.floor(i / attacks.length) % def.groups.length];
      // Reinforce the first shield attack, giving the player one road to prioritise.
      const reinforced = group.type === 'shieldbearer' && i === attacks.length && n >= formation?.firstNight;
      addGroup(attack, reinforced ? { type: group.type, count: formation.count, spacing: formation.spacing } : group, i * interval);
    }
  } else {
    for (const attack of attacks) {
      let t = 0;
      for (const group of def.groups) {
        t = addGroup(attack, group, t) + (groupGap - N.spawnInterval);
      }
    }
  }
  if (def.boss) {
    const attack = attacks.find(({ pathId }) => pathId === bossRoad);
    attack.counts[def.boss] = 1;
    const arrival = rounds > 1 ? (rounds - 1) * interval : N.bossDelay;
    queue.push({ t: arrival, pathId: bossRoad, type: def.boss });
  }
  queue.sort((a, b) => a.t - b.t || a.pathId - b.pathId);
  return { night: n, attacks: attacks.filter(({ counts }) => Object.keys(counts).length), queue, next: 0 };
}

export function waveTotal(wave) {
  return wave.queue.length;
}

/**
 * Day scout for the planned night: every enemy type with its count, whether it is new on this map
 * (not in an earlier night), its answer building and whether the village already has one standing.
 */
export function scoutNight(state) {
  const seen = new Set();
  for (let n = 1; n < state.night; n++) {
    const def = waveDef(n, state.campaign);
    for (const { type } of def.groups) seen.add(type);
    if (def.boss) seen.add(def.boss);
  }
  const totals = {};
  for (const { counts } of state.wave.attacks) for (const type in counts) totals[type] = (totals[type] ?? 0) + counts[type];
  return Object.entries(totals).map(([type, count]) => {
    const answer = CONFIG.enemies[type].answer ?? null;
    const ready = Boolean(answer) && state.slots.some(({ building }) => building?.type === answer.building && !building.ruined);
    return { type, count, fresh: state.night > 1 && !seen.has(type), answer, ready };
  });
}
