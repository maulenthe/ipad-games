// Enemies walking the path, towers shooting with ammo from their input store.
import { CONFIG } from '../config.js';
import { getMap, pointOnPath, routeLen, exitRoute } from './map.js';
import { getNetwork, def, centerOf } from './network.js';
import { capOf, ammoUse } from './tech.js';
import { towerStats, towerRange, armsMul, statsFor } from './towers.js';
import { rateFactor, ammoFactor } from './service.js';
import { recordKill, recordEarn, recordLeak, recordAir, recordArmor, recordDealt, recordFire, recordBroodBurn } from './stats.js';
import { bossFp } from './milestones.js';
import { talentMul } from './talents.js';
import { modMul } from './modifiers.js';
import { recordGateLeak } from './challenge.js';
import { vetMul, checkRankUp } from './veterans.js';
import { bondMul } from './bonds.js';
import { convoyEscaped, convoyCaught } from './convoy.js';
import { applyCorrosion, stepCorrosion, etchPierce, recordEtch, etchMul } from './corrosion.js';

const tmp = { x: 0, y: 0 };
const NET_FIRST = 1e6; // score bonus of a net enemy in target mode 'net' (more than any route length)

/** Spawns an enemy at distance pos along a route (route index into map.routes). */
export function spawnEnemy(state, type, hpMul, pos = 0, route = 0) {
  if (state.enemies.length >= CONFIG.combat.maxEnemies) return;
  const e = CONFIG.enemies[type];
  const hp = Math.round(e.hp * hpMul * (e.boss ? modMul(state, 'bossHp') : 1));
  const map = getMap(state.mapId);
  pointOnPath(map, pos, tmp, route);
  const enemy = { id: state.nextId++, type, hp, maxHp: hp, pos, route, x: tmp.x, y: tmp.y };
  if (e.shield) {
    enemy.shield = Math.round(e.shield * (1 + (hpMul - 1) * CONFIG.combat.shieldScale));
    enemy.maxShield = enemy.shield;
  }
  state.enemies.push(enemy);
  recordAir(state, enemy, false);
  return enemy;
}

/** Whether a ground-only weapon can hit this enemy. */
export function isAir(e) {
  return !!CONFIG.enemies[e.type].air;
}

/** Burning (VISION §6 Flammenwerfer): damage in ticks, armour applies per tick unless pierced. */
function stepBurn(state, e, dt) {
  e.burnT -= dt;
  e.burnAcc = (e.burnAcc ?? 0) + dt;
  const tick = CONFIG.combat.burnTick;
  while (e.burnAcc >= tick - 1e-9 && e.hp > 0) {
    e.burnAcc -= tick;
    const src = state.buildings.find((b) => b.id === e.burnSrc) ?? null;
    damageEnemy(state, e, e.burnDps * tick, src, e.burnPierce ?? 0);
  }
  if (e.burnT <= 0) { e.burnT = 0; e.burnAcc = 0; }
}

/** Sets an enemy on fire (refreshes the time, keeps the stronger fire). */
export function ignite(e, src, t) {
  if (isAir(e)) return;
  if (!(e.burnT > 0) || t.burnDps >= (e.burnDps ?? 0)) { e.burnDps = t.burnDps; e.burnSrc = src.id; e.burnPierce = t.pierce; }
  e.burnT = Math.max(e.burnT ?? 0, t.burnTime);
}

/** Healers (VISION §7): every healTick they restore a share of max HP to enemies nearby. */
function stepHealers(state, dt) {
  const tick = CONFIG.combat.healTick;
  for (const h of state.enemies) {
    const d = CONFIG.enemies[h.type];
    if (!d.heal || h.hp <= 0) continue;
    h.healAcc = (h.healAcc ?? 0) + dt;
    if (h.healAcc < tick - 1e-9) continue;
    h.healAcc -= tick;
    const r2 = d.healRange * d.healRange;
    let healed = false;
    for (const e of state.enemies) {
      if (e === h || e.hp <= 0 || e.hp >= e.maxHp) continue;
      if ((e.x - h.x) ** 2 + (e.y - h.y) ** 2 > r2) continue;
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * d.heal * tick);
      healed = true;
    }
    if (healed) pushFx(state, { kind: 'heal', x: h.x, y: h.y, r: d.healRange, ttl: 0.5, max: 0.5 });
  }
}

export function stepEnemies(state, dt) {
  stepHealers(state, dt);
  recordFire(state); // QA-Spaß 13.12.: most enemies burning at once per tower
  const map = getMap(state.mapId);
  const list = state.enemies;
  const speedMul = modMul(state, 'enemySpeed');
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const d = CONFIG.enemies[e.type];
    if (e.hp <= 0) continue; // killed this tick (reward already paid)
    if (e.burnT > 0) { stepBurn(state, e, dt); if (e.hp <= 0) continue; }
    if (e.corrosion) {
      const old = e.corrosion;
      const pulse = CONFIG.logistics.acidPulseSeconds;
      const next = stepCorrosion(old, dt, pulse);
      e.corrosion = next.effect;
      const src = state.buildings.find((b) => b.id === e.corrosionSrc) ?? null;
      for (let n = 0; n < next.pulses && e.hp > 0; n++) damageEnemy(state, e, old.damagePerSecond * pulse, src);
      if (e.hp <= 0) continue;
    }
    let speed = d.speed * speedMul;
    if (e.stunT > 0) { e.stunT = Math.max(0, e.stunT - dt); speed = 0; }
    if (e.shakenT > 0) e.shakenT = Math.max(0, e.shakenT - dt); // Probe „Sperrfeuer“: the tumble after a flak hit
    if (e.sab) speed = 0; // SL-052: a saboteur stands still while it cuts a link (sim/sabotage.js)
    if (e.sap) speed = 0; // SL-052: a sapper stands still while it drills (sim/sapper.js)
    if (e.slowT > 0) { speed *= e.slowF; e.slowT = Math.max(0, e.slowT - dt); }
    e.pos += speed * dt;
    if (e.pos >= routeLen(map, e.route)) {
      if (d.convoy) { convoyEscaped(state, e, pushFx); continue; } // Probe Tross: no lives, the next wave gets stronger
      const before = state.lives;
      state.lives = Math.max(0, state.lives - d.leak);
      state.stats.leaked += 1;
      recordLeak(state, e.type, before - state.lives, e.brood);
      recordAir(state, e, true);
      recordGateLeak(state, exitRoute(map, e.route), before - state.lives);
      continue;
    }
    pointOnPath(map, e.pos, tmp, e.route);
    e.x = tmp.x;
    e.y = tmp.y;
    list[w++] = e;
  }
  list.length = w;
}

/** Net enemies (saboteur, sapper, jammer): they attack the supply network, not the gate. */
export function isNetFoe(type) {
  const d = CONFIG.enemies[type];
  return !!(d && (d.saboteur || d.sapper || d.jammer));
}

/**
 * Target selection within range. Modes: first (closest to the exit), last (furthest from it),
 * strong (most HP), near (closest to the tower), net (net enemies first, then like first).
 * With two routes "first" compares the distance left to the exit, not the distance walked.
 */
export function findTarget(state, x, y, range, mode = 'first', minRange = 0, groundOnly = false, airOnly = false) {
  const map = getMap(state.mapId);
  let best = null;
  let bestScore = -Infinity;
  const r2 = range * range;
  const min2 = minRange * minRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || (groundOnly && isAir(e)) || (airOnly && !isAir(e))) continue; // airOnly: flak (chain F)
    const dx = e.x - x;
    const dy = e.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > r2 || d2 < min2) continue;
    const ahead = e.pos - routeLen(map, e.route); // −(distance left): higher = closer to the exit
    let score;
    if (mode === 'last') score = -ahead;
    else if (mode === 'strong') score = e.hp + ahead * 1e-3; // tie-break: closer to the exit
    else if (mode === 'near') score = -d2;
    else if (mode === 'net') score = isNetFoe(e.type) ? ahead + NET_FIRST : ahead; // runners ahead go on
    else score = ahead;
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return best;
}

/** Damage after armour (VISION §7): armour is subtracted per hit, minDamage always gets through. */
export function hitDamage(type, amount, pierce = 0) {
  const armor = Math.max(0, (CONFIG.enemies[type].armor ?? 0) - pierce);
  return Math.max(CONFIG.combat.minDamage, amount - armor);
}

/**
 * QA-Spaß 09.12. (Probe „Meisterstufe im Finale“, „die Wahl ist ein Quiz“): damage per hit of a tower against the
 * armoured boss of this campaign map, before and after the next tier of a path. { type, armor, from, to } or null
 * (no armoured boss, a tower without hit damage, an air-only tower).
 */
export function bossHit(state, type, ups, path) {
  if (state.rules !== 'campaign') return null;
  let boss = null;
  for (const w of CONFIG.maps[state.mapId]?.campaign?.waves ?? []) {
    for (const [e] of w?.add ?? []) {
      const armor = CONFIG.enemies[e]?.boss ? CONFIG.enemies[e].armor ?? 0 : 0;
      if (armor > 0 && (!boss || armor > CONFIG.enemies[boss].armor)) boss = e;
    }
  }
  const now = statsFor(type, ups[0], ups[1]);
  // burn and acid hurt over time – their hit damage says nothing about the boss
  if (!boss || !(now.damage > 0) || (now.air && !now.ground) || now.burnDps > 0 || now.acidDps > 0) return null;
  // QA-Spaß 12.12. (Polarnacht, „die Zeile steht ab W14, der Boss kommt später“): the next wave that brings it, null when past
  const wave = CONFIG.maps[state.mapId].campaign.waves.find((w) => w?.wave > (state.wave ?? 0) && w.add?.some(([e]) => e === boss))?.wave ?? null;
  const next = statsFor(type, ups[0] + (path === 0 ? 1 : 0), ups[1] + (path === 1 ? 1 : 0));
  const per = (st) => { const d = hitDamage(boss, st.damage, st.pierce); return d >= 10 ? Math.round(d) : Math.round(d * 10) / 10; }; // like the card
  // QA 10.12. (Polarnacht W11): a faster tower hits the boss more often; more range or a slow keeps it longer in the
  // fire – so the line compares damage per minute and the time in the fire, not only the hit.
  const perMin = (st) => Math.round(hitDamage(boss, st.damage, st.pierce) * 60 / st.interval);
  const hold = (st) => { const f = st.slow ? Math.min(1, st.slowTime / st.interval) : 0; return (st.range - st.minRange) / (1 - f * (1 - st.slow)); };
  // QA 12.12. (Nordlager W22): a slower tower with more range does less per minute but more per pass – the pass
  // counts the boss on a straight path through the ring (2 × hold tiles at its speed), so the green number rises
  const pass = (st) => Math.round(hitDamage(boss, st.damage, st.pierce) / st.interval * 2 * hold(st) / CONFIG.enemies[boss].speed);
  return { type: boss, armor: CONFIG.enemies[boss].armor, hitFrom: per(now), hitTo: per(next), from: perMin(now), to: perMin(next), hold: hold(next) / hold(now), passFrom: pass(now), passTo: pass(next), mine: next.mine > now.mine, wave };
}

/**
 * ART T1 Treffer-Grad of a hit on armour: 0 = no armour, 1 = Abprall, 2 = Kratzer, 3 = Durchschlag.
 * r = share of the hit the armour eats (a rank or Zeughaus bonus multiplies both sides and cancels out).
 */
export const GRADE = { NONE: 0, BOUNCE: 1, SCRATCH: 2, PIERCE: 3 };
export function hitGrade(type, amount, pierce = 0) {
  if (!(CONFIG.enemies[type]?.armor > 0) || !(amount > 0)) return GRADE.NONE;
  const G = CONFIG.anim.fx.grade;
  const r = 1 - hitDamage(type, amount, pierce) / amount;
  return r >= G.bounce ? GRADE.BOUNCE : r >= G.scratch ? GRADE.SCRATCH : GRADE.PIERCE;
}

/**
 * Applies a hit; src (a tower, optional) gets the dealt damage credited for its info panel.
 * fx (optional, ART T1): the hit's effect entry gets `grade` (hitGrade) and `acid: true` if the acid turned a bounce.
 */
export function damageEnemy(state, e, amount, src = null, pierce = 0, shieldMul = 1, fx = null) {
  if (e.hp <= 0) return;
  if (src) amount *= talentMul(state, 'damage'); // Drill
  // SL-053 veteran rank: the bonus counts after armour (CEO 05.12. rollout), so „+10 % Schaden“ is +10 % on every
  // enemy. Before, +30 % on a crossbow bolt nearly doubled its damage against beetles (armour 4).
  const vm = src ? vetMul(state, src) * armsMul(state, src) : 1; // Probe „HQ mit Weiche“: Zeughaus
  if (e.shield > 0) {
    // The shield absorbs raw damage first (armour does not apply to it). Tesla hits it harder.
    const vsShield = amount * vm * shieldMul;
    const absorbed = Math.min(e.shield, vsShield);
    e.shield -= absorbed;
    if (src) { src.dealt = (src.dealt ?? 0) + absorbed; recordDealt(state, src, absorbed); }
    amount = (vsShield - absorbed) / (shieldMul * vm);
    if (amount <= 1e-9) return;
  }
  const etch = etchPierce(e); // acid eats armour
  if (fx) {
    fx.grade = hitGrade(e.type, amount, pierce + etch);
    if (etch > 0 && fx.grade > GRADE.BOUNCE && hitGrade(e.type, amount, pierce) === GRADE.BOUNCE) fx.acid = true;
  }
  const dmg = Math.min(e.hp, hitDamage(e.type, amount, pierce + etch) * vm * etchMul(state, e));
  if (etch > 0) recordEtch(state, e, dmg - Math.min(e.hp, hitDamage(e.type, amount, pierce) * vm), src);
  if (src && CONFIG.enemies[e.type].armor) recordArmor(state, src.type, Math.min(e.hp, amount * vm), dmg); // QA 08.12.: „Bolzen prallen ab“
  e.hp -= dmg;
  if (src) { src.dealt = (src.dealt ?? 0) + dmg; recordDealt(state, src, dmg); }
  if (e.hp <= 0) {
    const d = CONFIG.enemies[e.type];
    state.gold += d.gold;
    recordEarn(state, d.gold);
    if (d.boss) state.fp += bossFp(state); // SLC-019 Kopfgeld
    recordKill(state, src);
    if (e.etched) state.stats.etch.kills += 1; // probe „Säure frisst Panzer“: an opened armour fell
    if (src) { const sc = centerOf(src); checkRankUp(state, src, pushFx, sc.x, sc.y); } // SL-053
    // Probe „Feuer am Osttor“: a brood swarm the fire caught (set alight, whoever dealt the last hit) counts for its flamer
    if (e.brood && e.burnSrc != null) { const fl = state.buildings.find((b) => b.id === e.burnSrc); if (fl) broodBurnFx(state, fl, e); }
    const A = CONFIG.anim;
    pushFx(state, { kind: 'death', type: e.type, x: e.x, y: e.y, seed: e.id, ttl: A.deathTime, max: A.deathTime });
    pushFx(state, { kind: 'gold', x: e.x, y: e.y, text: `+${d.gold}`, ttl: 0.9, max: 0.9 });
    if (d.convoy) convoyCaught(state, e, pushFx); // Probe Tross: loot into the HQ, the next wave gets weaker
    // Bosses release their brood around the spot where they fell (slightly behind and ahead).
    for (const [type, count] of d.spawnOnDeath ?? []) {
      for (let i = 0; i < count; i++) {
        const b = spawnEnemy(state, type, state.waveHp, Math.max(0, e.pos - 0.6 + (1.2 * i) / count), e.route);
        if (b) b.brood = e.type; // QA 09.12. (Polarnacht W25): its lives count for the boss that fell too late
      }
    }
  }
}

/** Takes ammo for `units` shots-worth (fractional debt for "Sparmunition"). */
function consumeAmmo(state, b, good, units) {
  b.ammoDebt += ammoUse(state, units) * ammoFactor(state, b); // Sparbetrieb (SL-014)
  const take = Math.min(b.input[good], Math.floor(b.ammoDebt + 1e-9));
  b.ammoDebt = Math.max(0, b.ammoDebt - take);
  b.input[good] -= take;
  b.used[good] = (b.used[good] ?? 0) + take;
}

const hitList = []; // reused list of enemies hit by a multi-shot

export function stepTowers(state, dt) {
  const net = getNetwork(state);
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const ammo = b.input[t.ammo];
    if (!net.online(b)) b.status = 'offline';
    else if (ammo < t.ammoPerShot) b.status = 'noAmmo';
    else if (ammo < capOf(state, b, t.ammo) * CONFIG.logistics.lowAmmoAt) b.status = 'lowAmmo';
    else b.status = 'ok';
    trackRefill(state, b, dt);
    if (state.phase === 'wave') {
      // Supply rate for the end screen: seconds with ammo and network vs. all tower seconds.
      state.stats.towerTime += dt;
      if (b.status === 'ok' || b.status === 'lowAmmo') state.stats.readyTime += dt;
      else { const dry = (state.stats.waveDry ??= {}); dry[b.id] = (dry[b.id] ?? 0) + dt; }
    }
    b.cooldown = Math.max(0, b.cooldown - dt);
    if (b.cooldown > 0 || ammo < t.ammoPerShot) continue;
    const c = centerOf(b);
    const range = towerRange(state, b, t);
    const target = findTarget(state, c.x, c.y, range, b.target, t.minRange, t.ground, t.air);
    if (!target) { b.cooldown = CONFIG.combat.rescan; continue; } // look again a moment later
    if (t.splash && state.shells.length >= CONFIG.combat.maxShells) continue;
    b.cooldown = t.interval / (rateFactor(state, b) * bondMul(state, b)); // Schnellfeuer (SL-014), SL-053 Verbund
    b.shots += 1;
    state.stats.shots += 1;
    if (t.cone) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      fireCone(state, b, t, c, target);
      continue;
    }
    if (t.chain) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      fireChain(state, b, t, c, target);
      continue;
    }
    if (t.burst) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      fireBurst(state, b, t, c, target);
      continue;
    }
    if (t.line) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      fireLine(state, b, t, c, target, range);
      continue;
    }
    if (t.splash) {
      consumeAmmo(state, b, t.ammo, t.ammoPerShot);
      // Lob a shell to where the target will be when it lands.
      const e = CONFIG.enemies[target.type];
      const ahead = target.pos + e.speed * modMul(state, 'enemySpeed') * (target.slowT > 0 ? target.slowF : 1) * t.flight;
      pointOnPath(getMap(state.mapId), ahead, tmp, target.route);
      b.aim = Math.atan2(tmp.y - c.y, tmp.x - c.x);
      state.shells.push({ src: b.id, x0: c.x, y0: c.y, x: tmp.x, y: tmp.y, pos: ahead, t: 0, dur: t.flight });
      continue;
    }
    // Direct fire; "Bolzenhagel" hits several targets, 1 ammo unit per target.
    hitList.length = 0;
    hitList.push(target);
    for (let k = 1; k < t.multi && k <= Math.floor(b.input[t.ammo] / t.ammoPerShot) - 1; k++) {
      const extra = nextTarget(state, c.x, c.y, t.range, t.minRange, target);
      if (!extra) break;
      hitList.push(extra);
    }
    consumeAmmo(state, b, t.ammo, t.ammoPerShot * hitList.length);
    b.aim = Math.atan2(target.y - c.y, target.x - c.x);
    for (const e of hitList) {
      const fx = { kind: 'shot', id: e.id, src: b.id, x: c.x, y: c.y, x2: e.x, y2: e.y, ttl: 0.12, max: 0.12 };
      const how = boltOnFlyer(state, e, t);
      if (how === 'miss') fx.miss = true;
      pushFx(state, fx);
      if (how !== 'miss') damageEnemy(state, e, t.damage, b, t.pierce, 1, fx);
    }
  }
}

/** Whether flyers dodge bolts on this map (Probe „Sperrfeuer“, map flag `dodge`). */
export function dodgeOn(state) {
  return !!CONFIG.maps[state.mapId]?.dodge;
}

/**
 * Probe „Sperrfeuer“ (09.12., Frostsee): a bolt at a flyer. A steady flyer dodges every `dodge.every`-th bolt ('miss');
 * a tumbling one (flak hit) takes every bolt ('shaken', the flak that shook it counts the hit). Else null.
 */
function boltOnFlyer(state, e, t) {
  if (t.ammo !== 'bolts' || !CONFIG.enemies[e.type].dodge || !dodgeOn(state)) return null;
  const st = (state.stats.dodge ??= { miss: 0, shaken: 0 });
  if (e.shakenT > 0) {
    st.shaken += 1;
    const flak = state.buildings.find((x) => x.id === e.shakenBy);
    if (flak) flak.assist = (flak.assist ?? 0) + 1;
    return 'shaken';
  }
  e.dodgeN = ((e.dodgeN ?? 0) + 1) % CONFIG.combat.dodge.every;
  if (e.dodgeN !== 0) return null;
  st.miss += 1;
  return 'miss';
}

/**
 * Chain F flak: the shell bursts at the target in the air; every flyer within `burst` tiles takes the full damage
 * (armour counts per hit, `pierce` ignores some). Ground enemies are never hit.
 */
function fireBurst(state, b, t, c, target) {
  b.aim = Math.atan2(target.y - c.y, target.x - c.x);
  const r2 = t.burst * t.burst;
  const bx = target.x;
  const by = target.y;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !isAir(e)) continue;
    if ((e.x - bx) ** 2 + (e.y - by) ** 2 > r2) continue;
    if (CONFIG.enemies[e.type].dodge && dodgeOn(state)) { e.shakenT = CONFIG.combat.dodge.shaken; e.shakenBy = b.id; } // Sperrfeuer
    damageEnemy(state, e, t.damage, b, t.pierce);
  }
  pushFx(state, { kind: 'flak', x: c.x, y: c.y, x2: bx, y2: by, r: t.burst, ttl: 0.35, max: 0.35 });
}

/**
 * Chain G cannon: the ball flies straight from the tower through the target to the end of the range. Every ground
 * enemy within `line` tiles of that way takes the full damage (armour counts per hit, `pierce` ignores some).
 * Returns the number of enemies hit.
 */
export function fireLine(state, b, t, c, target, range) {
  const d = Math.hypot(target.x - c.x, target.y - c.y) || 1;
  const ux = (target.x - c.x) / d;
  const uy = (target.y - c.y) / d;
  b.aim = Math.atan2(uy, ux);
  hitList.length = 0;
  for (const e of state.enemies) {
    if (e.hp <= 0 || isAir(e)) continue;
    const along = (e.x - c.x) * ux + (e.y - c.y) * uy;
    if (along < 0 || along > range) continue;
    if (Math.abs((e.x - c.x) * uy - (e.y - c.y) * ux) <= t.line) hitList.push(e);
  }
  for (const e of hitList) damageEnemy(state, e, t.damage, b, t.pierce);
  pushFx(state, { kind: 'ball', x: c.x, y: c.y, x2: c.x + ux * range, y2: c.y + uy * range, ttl: 0.22, max: 0.22 });
  return hitList.length;
}

/** Tesla: lightning hits the target and jumps to the nearest unhit enemies (air included). */
function fireChain(state, b, t, c, target) {
  const C = CONFIG.combat;
  b.aim = Math.atan2(target.y - c.y, target.x - c.x);
  hitList.length = 0;
  hitList.push(target);
  const j2 = C.jumpRange * C.jumpRange;
  let cur = target;
  for (let k = 0; k < t.chain; k++) {
    let best = null;
    let bestD = Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0 || hitList.includes(e)) continue;
      const d2 = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2;
      if (d2 <= j2 && d2 < bestD) { bestD = d2; best = e; }
    }
    if (!best) break;
    hitList.push(best);
    cur = best;
  }
  const pts = [c.x, c.y];
  let dmg = t.damage;
  for (const e of hitList) {
    pts.push(e.x, e.y);
    damageEnemy(state, e, dmg, b, t.pierce, t.shieldMul);
    if (t.stun) e.stunT = Math.max(e.stunT ?? 0, t.stun);
    dmg *= C.jumpFalloff;
  }
  if (t.pulse) {
    const p2 = C.pulseRadius * C.pulseRadius;
    for (const e of state.enemies) {
      if (e.hp <= 0 || hitList.includes(e)) continue;
      if ((e.x - target.x) ** 2 + (e.y - target.y) ** 2 > p2) continue;
      damageEnemy(state, e, t.damage * C.pulseShare, b, t.pierce, t.shieldMul);
      if (t.stun) e.stunT = Math.max(e.stunT ?? 0, t.stun);
    }
    pushFx(state, { kind: 'pulse', x: target.x, y: target.y, r: C.pulseRadius, ttl: 0.3, max: 0.3 });
  }
  pushFx(state, { kind: 'bolt', pts, seed: state.tick, ttl: 0.16, max: 0.16 });
}

/** Flamethrower: hits every ground enemy in the cone towards the target and sets it on fire. */
function fireCone(state, b, t, c, target) {
  const aim = Math.atan2(target.y - c.y, target.x - c.x);
  b.aim = aim;
  const r2 = t.range * t.range;
  const half = t.cone / 2;
  for (const e of state.enemies) {
    if (e.hp <= 0 || isAir(e)) continue;
    const dx = e.x - c.x;
    const dy = e.y - c.y;
    if (dx * dx + dy * dy > r2) continue;
    let da = Math.atan2(dy, dx) - aim;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > half && e !== target) continue;
    damageEnemy(state, e, t.damage, b, t.pierce);
    if (t.acidDps) {
      if (!e.corrosion || t.acidDps >= e.corrosion.damagePerSecond) e.corrosionSrc = b.id;
      e.corrosion = applyCorrosion(e.corrosion, t.acidDps, t.acidTime);
    } else ignite(e, b, t);
  }
  pushFx(state, { kind: 'flame', x: c.x, y: c.y, a: aim, r: t.range, cone: t.cone, acid: t.acidDps ? 1 : 0, ttl: 0.18, max: 0.18 }); // acid: ART F2 mist
  if (t.puddle && state.time >= (b.puddleAt ?? 0)) {
    const C = CONFIG.combat;
    let own = 0;
    for (const p of state.puddles) if (p.src === b.id) own++;
    if (own < C.puddlesPerTower && state.puddles.length < C.maxPuddles) {
      state.puddles.push({ id: state.nextId++, src: b.id, x: target.x, y: target.y, ttl: C.puddleLife });
      b.puddleAt = state.time + C.puddleEvery;
    }
  }
}

/** Burning puddles: every ground enemy inside keeps burning. */
export function stepPuddles(state, dt) {
  const list = state.puddles;
  if (!list.length) return;
  const r = CONFIG.combat.puddleRadius;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    p.ttl -= dt;
    const src = state.buildings.find((b) => b.id === p.src);
    if (p.ttl <= 0 || !src) continue;
    const t = towerStats(src);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r * r) ignite(e, src, t);
    }
    list[w++] = p;
  }
  list.length = w;
}

/** Closest enemy to `from` in range that is not yet in hitList (for multi-shots). */
function nextTarget(state, x, y, range, minRange, from) {
  let best = null;
  let bestD = Infinity;
  const r2 = range * range;
  const min2 = minRange * minRange;
  for (const e of state.enemies) {
    if (e.hp <= 0 || hitList.includes(e)) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > r2 || d2 < min2) continue;
    const df = (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
    if (df < bestD) { bestD = df; best = e; }
  }
  return best;
}

/** Splash hit at (x, y): damage, slow and hit flash for every enemy within r. */
function explode(state, src, t, x, y, r, dmg) {
  const r2 = r * r;
  for (const e of state.enemies) {
    if (e.hp <= 0 || isAir(e)) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    if (dx * dx + dy * dy > r2) continue;
    const ttl = CONFIG.anim.hitFlashBoss; // ART T: long enough for the boss flash of a Durchschlag
    const fx = { kind: 'hit', id: e.id, src: src?.id, x, y, ttl, max: ttl }; // x, y: blast centre (ART T)
    damageEnemy(state, e, dmg, src, t.pierce, 1, fx);
    if (t.slow) { e.slowT = Math.max(e.slowT ?? 0, t.slowTime); e.slowF = t.slow; }
    pushFx(state, fx);
  }
  pushFx(state, { kind: 'blast', x, y, r, ttl: CONFIG.anim.blastTime, max: CONFIG.anim.blastTime });
}

/** Mortar shells in flight: on landing they hit every enemy within the splash radius. */
export function stepShells(state, dt) {
  const list = state.shells;
  const C = CONFIG.combat;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    k.t += dt;
    if (k.t < k.dur) { list[w++] = k; continue; }
    const src = state.buildings.find((b) => b.id === k.src);
    if (!src) continue; // tower demolished while the shell flew
    const t = towerStats(src);
    explode(state, src, t, k.x, k.y, t.splash, t.damage);
    if (t.mine) {
      let own = 0;
      for (const m of state.mines) if (m.src === src.id) own++;
      if (own < C.minesPerTower && state.mines.length < C.maxMines) {
        state.mines.push({ id: state.nextId++, src: src.id, x: k.x, y: k.y, ttl: C.mineLife, arm: C.mineArm });
      }
    }
  }
  list.length = w;
}

/** Sticky mines ("Haftminen"): explode when an enemy comes close, vanish after mineLife. */
export function stepMines(state, dt) {
  const list = state.mines;
  if (!list.length) return;
  const C = CONFIG.combat;
  const trig2 = C.mineTrigger * C.mineTrigger;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    m.ttl -= dt;
    const src = state.buildings.find((b) => b.id === m.src);
    if (m.ttl <= 0 || !src) continue;
    if (m.arm > 0) { m.arm -= dt; list[w++] = m; continue; }
    let fire = false;
    for (const e of state.enemies) {
      if (e.hp <= 0 || isAir(e)) continue;
      if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 <= trig2) { fire = true; break; }
    }
    if (fire) {
      const t = towerStats(src);
      explode(state, src, t, m.x, m.y, t.splash, t.damage * C.mineShare);
      continue;
    }
    list[w++] = m;
  }
  list.length = w;
}

/**
 * Spielgefühl 2026-12-01: count how long a tower cannot fire (no ammo or offline). When it can fire again
 * after at least `refill.minDry` seconds, a green ring says „bereit“ – the player sees the supply work.
 */
function trackRefill(state, b, dt) {
  const dry = b.status === 'noAmmo' || b.status === 'offline';
  if (dry) { b.dry += dt; return; }
  if (b.dry >= CONFIG.anim.refill.minDry) {
    const c = centerOf(b);
    const s = CONFIG.anim.refill.seconds;
    pushFx(state, { kind: 'refill', x: c.x, y: c.y, ttl: s, max: s });
  }
  b.dry = 0;
}

/** Probe „Feuer am Osttor“: one counter over the flamer – „🔥 7 Brut verbrannt“ grows with every burnt swarm. */
function broodBurnFx(state, src, e) {
  recordBroodBurn(state, src, e);
  const F = CONFIG.anim.broodBurn;
  const fx = state.fx.find((f) => f.kind === 'broodBurn' && f.id === src.id);
  if (fx) { fx.n = src.broodBurn; fx.ttl = F.ttl; return; }
  const c = centerOf(src);
  pushFx(state, { kind: 'broodBurn', id: src.id, n: src.broodBurn, x: c.x, y: c.y, ttl: F.ttl, max: F.ttl });
}

export function pushFx(state, fx) {
  if (state.fx.length >= CONFIG.sim.maxFx) state.fx.shift();
  state.fx.push(fx);
}

export function stepFx(state, dt) {
  const list = state.fx;
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    f.ttl -= dt;
    if (f.ttl > 0) list[w++] = f;
  }
  list.length = w;
}
