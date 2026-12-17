// Info panel models (Code-Atlas, Scheibe 4a, 09.12.): what the panel of the selected building shows – status, values,
// upgrade cards of towers (paths), depots and the HQ (ways), bonds and veteran ranks. Moved out of main.js, same
// behaviour. Pure view data: reads the state, changes nothing (only „deselect“ when the building is gone).
// host = { now() → { state, selectedId, tool }, deselect(), flow, forecastNeeds, nextForecast, soonOf, netHint,
// steerModel, showsCause } – the parts that live in main.js.
import { CONFIG } from './config.js';
import { t, low, LOCALE } from './i18n.js';

/**
 * QA SOFORT 12.12. (Probe „Säure zersetzt“): the rule stands where the player decides – on the research card of
 * chain E and on the build hint of the acid sprayer. '' on maps without `acidVuln`.
 */
export function acidVulnNote(mapId) {
  return CONFIG.maps[mapId]?.acidVuln
    ? t('Geätzte Gegner nehmen +{n} % Schaden von allen Türmen – stelle die Säure vor deine Linie.', { n: Math.round(CONFIG.combat.acidVuln * 100) }) : '';
}

/** The map rule a build tool names first: „Säure zersetzt“ for the sprayer, frozen oil for the pump (sim/coldoil.js). */
export function toolNote(mapId, tool, state = null) {
  if (tool === 'acidSprayer') return acidVulnNote(mapId);
  const n = CONFIG.maps[mapId]?.coldOil;
  if (tool !== 'pump' || !n) return '';
  // QA 13.12. (SOFORT, Polarnacht nach W23): a pump built now would thaw only after the last wave – say so before the build
  if (thawsTooLate(state, wavesDone(state ?? { wave: 0 }) + n)) return t('⚠ Zu spät: Die Pumpe taut erst nach dem Finale.');
  return t('Das Öl ist gefroren: Die Pumpe läuft erst {n} Wellen nach dem Bau.', { n });
}

/** A pump that runs after wave thawAt never runs in this match (campaign or classic, not endless). */
function thawsTooLate(state, thawAt) {
  return !!state && !state.endless && thawAt >= waveCount(state);
}
import { def, netRadius, radiusAdd, depotStats, getNetwork } from './sim/network.js';
import { wayGain, storeFillText } from './netplan.js';
import { storeTrialStart, storeTrialStep, storeTrialResult } from './sim/storetrial.js';
import { depotBranching, nextDepotStage, techAllowed, hasTech, hqCap, capOf, recipeTime, ammoUse, factoryBranching } from './sim/tech.js';
import { waveCount, planHasNetFoes } from './sim/waves.js';
import { depotView } from './depotview.js';
import { kindOf, hqGoods, AMMO_GOODS } from './sim/buildings.js';
import { depotLoadLevel, depotCap, depotGoods } from './sim/logistics.js';
import { talentMul } from './sim/talents.js';
import { tiersOf, topTier, tier3NeedsTech, nextTier, checkTowerUpgrade, sameStage, upgradeDelta, signalFactor, towerStats, armsMul, towerRange } from './sim/towers.js';
import { level } from './sim/difficulty.js';
import { lockPrice, learnBlock } from './sim/learn.js';
import { wouldBreak, challengeText, challengeOf } from './sim/challenge.js';
import { upgradeBalance, fixPart, fixFor, madeOf } from './sim/supply.js';
import { storeTrend } from './storewatch.js';
import { bondCount, bondBonus, bondLoad, bondOn, bondMul } from './sim/bonds.js';
import { fmt } from './ui.js';
import { rankName, rankInfo } from './sim/veterans.js';
import { feedCause, makerOf } from './feedcause.js';
import { modeOf, servedCount, rateFactor, ammoFactor, hallOf } from './sim/service.js';
import { hitGrade, GRADE, bossHit, dodgeOn } from './sim/combat.js';
import { upgradeWavePower, compareWaves } from './sim/wavepower.js';
import { wavesDone } from './sim/coldoil.js';
import { armorWord } from './sim/breach.js';
import { reserveInfo, reserveText, finiteGood } from './sim/reserves.js';
import { ammoComing } from './marks.js';
import { dealtPerGold } from './sim/stats.js';

/**
 * QA-Spaß 13.12. (Vorposten, „Zeig, was der Brand tut“): what tower b did in the last finished wave, as lines under
 * „Details“ (the head keeps ammo and Engpass, HUD-Entwurf): „Welle 20“ – its damage; „Brand“ – for the fire tower of the
 * wave the most enemies burning at once; „Je Gold“ – damage per gold of its type, with a second type the best other one.
 * Short labels: the label column holds about 11 characters at 1180 × 820. [] before the first wave or for a tower
 * built after it.
 */
export function waveGainLines(state, b) {
  const s = state.stats;
  if (!(b.id in (s?.lastDealt ?? {}))) return [];
  const out = [];
  const per = dealtPerGold(state);
  const other = Object.keys(per).filter((k) => k !== b.type).sort((x, y) => per[y] - per[x])[0];
  const fire = s.history.at(-1)?.fire;
  const dmg = t('{n} Schaden', { n: fmtNum(s.lastDealt[b.id]) });
  out.push([t('Welle {n}', { n: s.history.at(-1).wave }), dmg, ['damage']]);
  if (fire?.id === b.id) out.push([t('Brand'), t('{n} Gegner zugleich', { n: fire.foes }), ['burn']]);
  if (b.type in per) {
    // POLISH (QA 13.12.): with a second type the row names both („Flammenwerfer 10,7 · Armbrust 4,4“), so it does not read
    // as the value of this one tower
    const own = other ? `${def(b.type).name} ${fmtNum(per[b.type])}` : t('{n} Schaden', { n: fmtNum(per[b.type]) });
    out.push([t('Je Gold'), other ? `${own} · ${def(other).name} ${fmtNum(per[other])}` : own, ['damage']]);
  }
  return out;
}
import { coneEffect } from './sim/corrosion.js';
import { factoryView, factoryWayView } from './factoryview.js';
import { steerOf } from './sim/steer.js';
import { gapText, gapFor, gapCostsStar } from './netgap.js';
import { abandonOffer, refundFor } from './sim/actions.js';
import { chainsOf } from './hallview.js';

// Netz verständlich (Gesellschafter 03.12.): one word for every building without a route to the HQ.
const OFF_NET = t('Kein Weg zum HQ');
const STATUS_TEXT = {
  // QA 2026-12-02 (panel height): tower states fit in one line next to „Vorrang“, „Abriss“ and ✕ (113 px at 1180×820).
  // The ammo name stands one row below („Munition 3 / 20 Bolzen“), the step in the rows „Engpass“ and ⚠.
  tower: { ok: [t('Feuerbereit'), 'good'], lowAmmo: [t('Munition knapp'), 'warn'], noAmmo: [t('Keine Munition'), 'bad'], coming: [t('Munition kommt'), 'calm'], offline: [t('Kein Weg zum HQ'), 'bad'] },
  producer: { working: [t('Produziert'), 'good'], outputFull: [t('Lager voll – wartet auf Abholung'), 'warn'], offline: [OFF_NET, 'bad'],
    depleted: [t('Feld leer – reiß das Werk ab'), 'warn'] }, // SL-055 map 8: amber – no life is lost yet
  lab: { working: [t('Forscht'), 'good'], noInput: [t('Wartet auf Nachschub (Türme haben Vorrang)'), 'warn'], paused: [t('Pausiert: nimmt keine Güter'), 'warn'], offline: [OFF_NET, 'bad'] },
  hall: { working: [t('In Betrieb'), 'good'], noInput: [t('Wartet auf Eisen. Ohne Eisen wirkt die Wartung nicht.'), 'warn'], idle: [t('Kein Turm im Umkreis'), 'warn'], offline: [OFF_NET, 'bad'] },
  processor: { working: [t('Produziert'), 'good'], outputFull: [t('Lager voll – wartet auf Abholung'), 'warn'], noInput: [t('Wartet auf Nachschub'), 'warn'], offline: [OFF_NET, 'bad'] },
};

export function goodName(g) { return CONFIG.goods[g].name; }

/**
 * QA SOFORT 09.12. (Kupferschlucht W12): the first good of depot b whose store will not be full when the wave comes
 * (storewatch.js), with the works that make the missing surplus: { good, gain, fix: '+1 Wickelei' } or null.
 */
export function slowStore(state, b) {
  for (const g of depotGoods(state, b)) {
    const tr = storeTrend(state, b, g);
    if (!tr.slow) continue;
    // the cheapest works that add any surplus at all (a lone sawmill behind a workshop: „+1 Sägewerk“; a chain
    // without spare copper and coal: „+1 Kupfermine +1 Zeche +1 Wickelei“) – one honest step, not the whole gap
    const fix = fixFor(state, g, [], madeOf(state, g), 1);
    return { good: g, gain: Math.floor(tr.gain), fix: fix ? fix.types.map((x, i) => fixPart(x, fix.counts[i])).join(' ') : fixPart(makerOf(g), 1) };
  }
  return null;
}

/** HUD-Entwurf (CEO 09.12.): the ammo of a tower as one word and a tone – leer (0), knapp (below CONFIG.panel.ammoTight), reicht. */
// QA 14.12. (Eisgang W26: „Keine Munition“ over „1 / 30 leer in W27“): below one shot (perShot) the tower is empty, as its head says.
export function ammoWord(have, cap, dryWave = null, perShot = 1) {
  if (have <= 0 || have < perShot) return { word: t('leer'), tone: 'bad' };
  // QA 14.12. (Salzküste W22: „30/30 reicht“, the preview says „Bolzen fehlen“): in the build phase the word follows the
  // forecast of the next wave – a tower it sees empty says when
  if (dryWave) return { word: t('leer in W{n}', { n: dryWave }), tone: 'warn' };
  if (have < cap * CONFIG.panel.ammoTight) return { word: t('knapp'), tone: 'warn' };
  return { word: t('reicht'), tone: 'good' };
}

/** Decimal number in German format with up to 2 decimals (3,2). */
export function fmtNum(n) {
  return (+n.toFixed(2)).toLocaleString(LOCALE);
}

/** { text, up } for the upgrade card from bossHit (sim/combat.js), or null: damage per minute, hit and time in the fire. */
export function bossLine(h) {
  if (!h) return null;
  const G = CONFIG.panel.bossHitGain;
  const v = { name: low(CONFIG.enemies[h.type].name), a: h.armor, from: fmtNum(h.from), to: fmtNum(h.to), hf: fmtNum(h.hitFrom), ht: fmtNum(h.hitTo), h: fmtNum(Math.round(h.hold * 10) / 10) };
  const moved = (x) => x > G || x < 1 / G;
  const rate = moved(h.to / h.from);
  // Haftminen: the hit stays, the mines on the path are extra – no „bleibt gleich“, no promise
  if (!rate && !moved(h.hold)) return { up: false, text: h.mine ? `${t('Gegen {name} (Panzerung {a}): {from} Schaden/min', v)} · ${t('dazu Minen auf dem Pfad')}` : t('Gegen {name} (Panzerung {a}): {from} Schaden/min – bleibt gleich', v) };
  // QA 12.12.: when the time in the fire changes, the line shows the damage per pass – one number that rises when green
  const hold = moved(h.hold);
  let text = hold ? t('Gegen {name} (Panzerung {a}): ≈ {pf} → {pt} Schaden je Durchgang', { ...v, pf: fmtNum(h.passFrom), pt: fmtNum(h.passTo) })
    : rate ? t('Gegen {name} (Panzerung {a}): {from} → {to} Schaden/min', v) : t('Gegen {name} (Panzerung {a}): {from} Schaden/min', v);
  if (moved(h.hitTo / h.hitFrom)) text += ' ' + t('(je Treffer {hf} → {ht})', v);
  if (hold) text += ' · ' + t('{h}× so lange im Feuer', v);
  return { up: (hold ? h.passTo / h.passFrom : h.to / h.from) > G, text, gain: h.passTo / h.passFrom, mine: !!h.mine, type: h.type, wave: h.wave }; // up = the number shown rises
}

/**
 * QA-Spaß 10.12. (Polarnacht, 6/10: „zwei grüne Absätze, ich kaufe beide“): one table above both upgrade cards – the
 * gain of each path against the boss per pass (damage per minute × time in the fire), the better one marked.
 * QA-Spaß 12.12. (6/10: „zwei Prozentzahlen für dieselbe Wahl“): a second row names the Wirkung now (same number as
 * the card), the boss row names its wave – when the two rows lead on different paths, that is the choice.
 * QA-Spaß 12.12. („ich tippe immer auf Grün“): the now row counts against the next wave (sim/wavepower.js); maps
 * without a boss row compare with the finale (p.end), so the table stands on every map.
 * waves: { now, end } from compareWaves(). { name, label, nowLabel, items: [{ name, pct, best, now, nowBest }] } or
 * null (fewer than two open paths, no boss line and no finale row).
 */
export function bossCompare(paths, waves = {}) {
  const open = paths?.filter((p) => p.next) ?? [];
  if (open.length !== 2) return null;
  const G = CONFIG.panel.bossHitGain;
  const lead = ([a, b]) => (a > b * G ? 0 : b > a * G ? 1 : -1);
  const pct = (g) => { const n = Math.round((g - 1) * 100); return `${n < 0 ? '−' : '+'}${fmtNum(Math.abs(n))} %`; };
  const gainOf = (pw) => (pw?.[0] > 0 ? pw[1] / pw[0] : null);
  let gains;
  let name = null;
  let label;
  if (open.every((p) => p.boss?.gain && !p.boss.mine)) {
    gains = open.map((p) => p.boss.gain);
    const { type, wave } = open[0].boss;
    name = CONFIG.enemies[type].name;
    label = wave ? t('{name} (W{n})', { name, n: wave }) : name;
  } else {
    // QA-Spaß 12.12. (Armbrust: „ich tippe immer auf Grün“): maps without a boss row compare with the last wave
    gains = open.map((p) => gainOf(p.end));
    if (!waves.end || !gains.every(Boolean)) return null;
    label = t('Finale (W{n})', { n: waves.end });
  }
  const best = lead(gains);
  const nows = open.map((p) => gainOf(p.delta?.power));
  const nowBest = nows.every((g) => g) ? lead(nows) : -1;
  return { name: name && low(name), label, nowLabel: waves.now ? t('Jetzt (W{n})', { n: waves.now }) : t('Wirkung jetzt'),
    items: open.map((p, i) => ({ name: p.name, pct: pct(gains[i]), best: i === best, now: nows[i] ? pct(nows[i]) : '–', nowBest: i === nowBest })) };
}

export function createInfoModel(host) {
  const { flow, forecastNeeds, nextForecast, soonOf, netHint, steerModel, showsCause, finaleFor } = host;
  let state;
  let selectedId;
  let tool;
  const sync = () => ({ state, selectedId, tool } = host.now());

  /** Measured rate per minute; while the first seconds are measured, the nominal rate (≈). */
  function rate(b, which, g, nominal) {
    const r = flow.perMinute(state, b, which, g);
    return r === null ? `≈ ${fmtNum(Math.round(nominal))}/min` : `${fmtNum(Math.round(r))}/min`;
  }

  /**
   * QA-Spaß 09.12. (Probe „HQ mit Weiche“): what each way of the selected depot/HQ brings (netplan.js wayGain), once per
   * network change. view = the map overlay while both ways stand open: new land green, Zeughaus towers in a gold ring.
   */
  const wayCache = { key: '', ways: null, view: null, trial: null };
  const madeCache = { key: '', made: null, status: '' }; // Probe „Werk mit Weiche“ (factoryWayView)
  function wayGains(b) {
    const key = `${b.id}|${b.level ?? 1}|${state.netRev}|${state.buildings.length}|${state.phase}`;
    if (wayCache.key !== key) {
      const ways = def(b.type).branches.map((_, i) => wayGain(state, b, i));
      const i = ways.findIndex((w) => w.trial);
      const job = i < 0 ? null : storeTrialStart(state, b.id, i);
      if (i >= 0 && !job) Object.assign(ways[i], { kind: null, text: '' });
      Object.assign(wayCache, { key, ways, trial: job && { i, job }, view: { tiles: ways.flatMap((w) => w.tiles), online: ways.flatMap((w) => w.online), arms: ways.flatMap((w) => w.arms), spots: ways.flatMap((w) => w.spots ?? []), rings: ways.map((w) => w.ring).filter(Boolean) } });
    }
    // QA-Spaß 09.12.: the Arsenal trial runs in slices like the forecast (one build phase, a few frames)
    const tr = wayCache.trial;
    if (tr) {
      const F = CONFIG.forecast;
      const t0 = performance.now();
      let done = false;
      while (!(done = storeTrialStep(tr.job, F.sliceTicks)) && performance.now() - t0 < F.frameMs);
      if (done) {
        wayCache.ways[tr.i].text = storeFillText(storeTrialResult(tr.job));
        wayCache.trial = null;
      }
    }
    return wayCache.ways;
  }
  function wayView() {
    const b = selectedId === null || tool ? null : state.buildings.find((x) => x.id === selectedId);
    if (!b || b.branch != null || !depotBranching(state, b) || !nextDepotStage(b, state)) return null;
    wayGains(b);
    return wayCache.view;
  }

  /** Clean-Pass 2026-12-03 (Art): depot and HQ panel – load bar and one upgrade card like a tower path (depotview.js). */
  function depotModel(b, online) {
    const pct = (share) => Math.round((share ?? 0) * 100); // Probe „HQ mit Weiche“: Zeughaus bonus in percent
    const ups = def(b.type).upgrades ?? [];
    // Balance 2026-12-02: stages that need research the map does not offer are not shown (campaign without „Depot III“).
    let stages = 1;
    while (stages <= ups.length && techAllowed(state, ups[stages - 1].tech)) stages++;
    if (state.endless && b.type === 'hq' && !b.outpost) stages = 5;
    // Probe „Depot/HQ mit Weiche“: two ways from stage II on the maps in CONFIG.depotBranches / hqBranches (one card each until chosen).
    const branching = depotBranching(state, b);
    const ways = branching ? def(b.type).branches : null;
    if (branching) stages = techAllowed(state, 'depot2') ? 1 + ways[b.branch ?? 0].tiers.length : 1;
    const next = nextDepotStage(b, state);
    const freeEndlessHq = state.endless && b.type === 'hq' && !b.outpost && next?.level === 3 && !techAllowed(state, next.tech);
    const offered = next && (next.afterWave != null || freeEndlessHq || !next.tech || techAllowed(state, next.tech));
    const endlessLocked = next?.afterWave != null && state.wave - waveCount(state) < next.afterWave;
    return depotView({
      kind: b.outpost ? 'outpost' : kindOf(b.type) === 'hq' ? 'hq' : 'depot', // SL-056: own tip for the Vorposten
      level: b.level ?? 1,
      stages,
      load: online ? b.load : null,
      loadLevel: depotLoadLevel(b),
      jam: b.jam ?? 0, // SL-052 Sappeur
      now: { radius: netRadius(state, b), throughput: depotStats(b).throughput * talentMul(state, 'throughput'), store: depotCap(b), arms: pct(depotStats(b).arms), reach: depotStats(b).reach ?? 0 },
      // Depot store: what the depot keeps for the towers at it, in numbers
      store: kindOf(b.type) === 'hq' ? hqStore(b) : depotCap(b) ? { cap: depotCap(b), on: !!b.storeOn, goods: [...new Set([...depotGoods(state, b), ...Object.keys(b.store).filter((g) => b.store[g] >= 1)])].map((g) => [g, b.store[g] ?? 0]), slow: b.storeOn ? slowStore(state, b) : null } : null,
      next: offered ? stageModel(next) : null,
      // the way this depot took (its name heads the card) or, before the first upgrade, both ways side by side
      branch: b.branch != null ? ways[b.branch] : null,
      ways: branching && b.branch == null && offered ? ways.map((w, i) => ({ name: w.name, icon: w.icon, desc: w.desc, gain: wayGains(b)[i], next: stageModel(nextDepotStage(b, state, i)) })) : null,
      gold: state.gold,
    });
    function stageModel(st) {
      return {
        level: st.level, cost: st.cost, store: b.type === 'depot' ? st.store : 0, arms: pct(st.arms), reach: st.reach ?? 0,
        radius: st.radius + radiusAdd(state, b), throughput: st.throughput * (st.starts ?? 1) * talentMul(state, 'throughput'),
        tech: st.afterWave != null ? (endlessLocked ? t('Ab Endlos-Welle {n}', { n: st.afterWave }) : null) : freeEndlessHq || !st.tech || hasTech(state, st.tech) ? null : CONFIG.tech.nodes[st.tech].name,
        effect: st.level === 4 && st.afterWave != null ? t('Notreserve: leere Türme erhalten bis zu {n} Munition aus dem HQ.', { n: CONFIG.endlessHQ.reserveUnits }) : st.level === 5 && st.afterWave != null ? t('Zweiter Ausgang: doppelte Abfahrten am HQ.') : null,
      };
    }
  }

  /** Upgrade paths of a tower for the info panel (VISION §6). */
  function pathModel(b) {
    const d = def(b.type);
    if (!d.paths) return null;
    const ups = tiersOf(b);
    const U = CONFIG.upgrades;
    return d.paths.map((p, i) => {
      const level = ups[i];
      const otherHigh = ups[1 - i] > U.otherMax;
      const top = topTier(state); // Balance 2026-12-01: the campaign stops at tier 2 – its tree shows 2 nodes
      const cap = otherHigh ? U.otherMax : top;
      // Tree nodes (Design-Grundsatz 9): done, next, or locked (by the other path or by research).
      const nodes = p.tiers.slice(0, top).map((t, k) => ({
        name: t.name, cost: t.cost,
        state: k < level ? 'done' : k >= cap ? 'locked' : k === level ? 'next' : 'later',
        tech: k === U.maxTier - 1 && tier3NeedsTech(state), master: !!t.master, // SLC-017: the Meisterstück node is a star
      }));
      const next = nextTier(b, i);
      if (!next || next.tier > top) return { name: p.name, level, cap, nodes, next: null, state: 'max', note: t('{name} ✓ · höchste Stufe', { name: p.tiers[level - 1]?.name ?? p.name }) }; // POLISH (QA 09.12.)
      if (next.tier > cap) return { name: p.name, level, cap, nodes, next: null, state: 'other', note: t('Gesperrt: Nur eine Ausbaulinie darf auf Stufe 3.') };
      const check = checkTowerUpgrade(state, b, i);
      const st = check.ok ? 'ok' : check.rule;
      // QA 2026-11-30: the lock reason stands on the button itself (instead of the price), the tech name below it.
      const note = st === 'tech' ? t('Erforsche zuerst „{name}“.', { name: CONFIG.tech.nodes[U.tier3Tech].name }) : st === 'wave' ? check.reason : '';
      // Art 2026-12-02: the lock and the price, so the player can plan the upgrade („🔒 Welle 4 · 25 Gold“).
      const lock = st === 'learn' ? lockPrice(learnBlock(state, 'upgrade'), fmtNum(next.cost)) : st === 'tech' ? lockPrice(CONFIG.tech.nodes[U.tier3Tech].name, fmtNum(next.cost)) // POLISH (QA 09.12.): which research
        : st === 'wave' ? lockPrice(t('Endlos-Welle {n}', { n: U.master.afterWave }), fmtNum(next.cost))
        : st === 'gold' ? t('fehlen {n} Gold', { n: fmtNum(next.cost - state.gold) }) : '';
      const delta = upgradeDelta(b.type, ups, i);
      // QA-Spaß 12.12. („ich tippe immer auf Grün“): the card counts against the next wave (armour, overkill), the table
      // below compares it with the finale – a faster crossbow wins early swarms, a harder one the late waves.
      const vs = upgradeWavePower(b.type, ups, i, state);
      if (delta && vs.now) delta.power = vs.now;
      const warn = wouldBreak(state, { type: 'upgradeTower', tier: next.tier }) ? t('⚠ Damit verfehlst du die Herausforderung „{name}“.', { name: challengeText(challengeOf(state)) }) : '';
      // QA 2026-12-02: the upgrade card shows the chain balance like the build hint (made vs. need with the upgrade).
      const chain = upgradeBalance(state, b, i, forecastNeeds());
      // QA 2026-12-03: the warning box follows the forecast of the next wave like the build hint (balanceLevel).
      const f = nextForecast();
      if (chain && f) chain.next = f.ok ? 'ok' : 'short';
      // QA-Spaß 09.12. (Probe Meisterstufe, „die Wahl ist ein Quiz“): the cards count against the armoured boss – every tier
      // where the match offers tier 3 (QA-Spaß 09.12., 6/10: Durchschlag II is the biggest step, 5,5 → 14, and showed nothing).
      const boss = top === U.maxTier || next.tier === U.maxTier ? bossLine(bossHit(state, b.type, ups, i)) : null;
      // SLC-017: the Meisterstück card always names its price in ammo (the trade-off), also in the short view.
      // QA-Spaß 13.12. (Klickorgie): the same upgrade for every tower of this type at this stage, one tap.
      const same = st === 'ok' || st === 'gold' ? sameStage(state, b, i) : null;
      return { name: p.name, level, cap, nodes, next: { name: next.name, cost: next.cost, desc: next.desc, effect: next.effect }, lock, delta, chain, state: st, boss, end: vs.end,
        note: note || warn || (next.master ? next.desc : ''), all: same?.ids.length >= CONFIG.panel.allFrom ? { n: same.ids.length, k: same.k, cost: same.k ? same.k * same.per : same.cost, short: !same.k, finale: finaleFor?.(i, b.type) ?? null } : null };
    });
  }

  /**
   * HQ-Lager im gleichen Bild (Gesellschafter 07.12., Paket C): the HQ store as the depot store – ammo with bar and
   * „23 / 200“, raw goods as numbers. Goods of the unlocked chains, plus any good that lies in the store.
   */
  function hqStore(b) {
    const { ammo, raw } = hqGoods(state);
    const extra = Object.keys(b.store).filter((g) => b.store[g] >= 1 && !ammo.includes(g) && !raw.includes(g)); // e.g. from a convoy
    const row = (g) => [g, b.store[g] ?? 0];
    return { cap: hqCap(state, b), on: true, hq: true, slow: null,
      goods: [...ammo, ...extra.filter((g) => AMMO_GOODS.has(g))].map(row), raw: [...raw, ...extra.filter((g) => !AMMO_GOODS.has(g))].map(row) };
  }


  /** SL-053 probe Verbund: panel text in one row („+16 % Feuerrate“; without partner what one would give). The map shows the brackets. */
  function bondLine(state, b) {
    const n = bondCount(state, b);
    if (!n) return t('je Nachbar +{p} % Feuerrate', { p: Math.round(bondBonus(1) * 100) });
    // QA-Spaß 04.12.: the shared magazine – one carrier brings `load` units to the whole bond.
    return t('+{n} % Feuerrate · {m} je Fahrt', { n: Math.round(bondBonus(n) * 100), m: bondLoad(state, b) });
  }

  /** SL-053: panel text of a veteran rank („II · +20 % Schaden · 34 / 60“). */
  function rankLine(v) {
    if (!v.rank) return t('{k} / {n} Gegner bis Rang {next}', { k: fmt(v.kills), n: fmt(v.next), next: rankName(1) });
    const head = t('{r} · +{p} % Schaden', { r: rankName(v.rank), p: Math.round(v.bonus * 100) });
    return v.next === null ? t('{head} · höchster Rang', { head }) : `${head} · ${fmt(v.kills)} / ${fmt(v.next)}`;
  }

  function infoModel() {
    if (selectedId === null) return null;
    const b = state.buildings.find((x) => x.id === selectedId);
    if (!b) { host.deselect(); return null; }
    const d = def(b.type);
    const kind = kindOf(b.type);
    const online = getNetwork(state).online(b);
    // Netz verständlich Teil 2: one cause and one step for every building that takes goods (null for the others).
    const feed = feedCause(state, b);
    let status = ['', 'good'];
    const lines = [];
    let tower = null;
    let upgrade = null;
    let paths = null;
    let bossCmp = null;
    let lab = null;
    let hall = null;
    let factory = null;
    let steer = null;
    if (kind === 'hq') {
      status = b.outpost ? [t('Zweites Lager, eigenes Netz'), 'good'] : [t('Lager und Mitte des Netzes'), 'good'];
      // HQ-Lager im gleichen Bild (Gesellschafter 07.12., Paket C): the store block of the depot (depotModel) shows the goods.
      upgrade = depotModel(b, true);
    } else if (d.service) {
      // SL-014: Wartungshalle – mode, served towers, iron stock and how long the loaded iron lasts.
      status = STATUS_TEXT.hall[b.status] ?? ['', 'good'];
      const m = modeOf(b);
      const S = d.service;
      lines.push([t('Wirkung'), m.rate ? t('+{n} % Feuerrate', { n: Math.round((m.rate - 1) * 100) }) : t('−{n} % Munition', { n: Math.round((1 - m.ammo) * 100) })]);
      lines.push([t('Gewartete Türme'), t('{n} · Umkreis {r} Felder', { n: servedCount(state, b), r: fmtNum(d.support.radius) })]);
      lines.push([goodName('iron'), t('{have} / {cap} · Vorrat {s} s', { have: b.input.iron, cap: capOf(state, b, 'iron'), s: Math.ceil(b.charge ?? 0) }), ['iron']]);
      lines.push([t('Verbrauch'), t('1 {good} pro {s} s Welle', { good: goodName('iron'), s: S.ironSeconds })]);
      if (feed?.row && !feed.step) lines.push(feed.row); // with a step the sentence under the head names the cause once
      hall = { mode: b.mode, modes: S.order.map((id) => ({ id, name: S.modes[id].name, desc: S.modes[id].desc })) };
    } else if (kind === 'support') {
      status = online ? [t('Sendet'), 'good'] : [OFF_NET, 'bad'];
      const n = state.buildings.filter((t) => def(t.type).tower && signalFactor(state, t) > 1).length;
      lines.push([t('Wirkung'), t('+{n} % Reichweite', { n: Math.round(d.support.rangeBonus * 100) })], [t('Umkreis'), t('{n} Felder', { n: fmtNum(d.support.radius) })], [t('Verstärkte Türme'), String(n)]);
    } else if (kind === 'depot') {
      // Clean-Pass 2026-12-03 (Art): the state says only „Verbunden“; the load bar below says how busy it is.
      status = online ? [t('Verbunden'), 'good'] : [OFF_NET, 'bad'];
      upgrade = depotModel(b, online);
    } else if (kind === 'lab') {
      status = STATUS_TEXT.lab[b.status] ?? ['', 'good'];
      // One line per good: stock in the input and research points per unit (best first).
      for (const g of Object.keys(d.lab.fp)) {
        lines.push([goodName(g), t('{have} / {cap} · {n} FP je Stück', { have: b.input[g] ?? 0, cap: capOf(state, b, g), n: d.lab.fp[g] }), [g]]);
      }
      const cycle = recipeTime(state, b);
      lines.push([t('Forschung'), rate(b, 'made', 'fp', 60 / cycle).replace('/min', ` ${t('FP')}/min`)]);
      lines.push([t('Takt'), t('1 Gut pro {s} s', { s: fmtNum(cycle) })]);
      if (feed?.row && feed.kind !== 'ok' && !feed.step) lines.push(feed.row);
      lab = { paused: !!b.paused };
    } else {
      status = STATUS_TEXT[kind]?.[b.status] ?? ['', 'good'];
      // QA 2026-12-06: in endless the field grows back after the wave – no advice to tear the work down.
      if (b.status === 'depleted' && state.endless) {
        const r = reserveInfo(state, b, recipeTime);
        if (r) status = [reserveText(r), 'warn'];
      }
      // Probe „Feuer am Osttor“: the oil under this pump is frozen until wave b.thawAt is over (sim/coldoil.js)
      if (b.status === 'frozen') status = thawsTooLate(state, b.thawAt) ? [t('Gefroren bis nach dem Finale'), 'warn'] : [t('Gefroren · läuft nach Welle {n}', { n: b.thawAt }), 'calm'];
      // QA 2026-12-01: ammo on the way in the build phase is no alarm („Munition kommt“, neutral).
      if (kind === 'tower' && ammoComing(state, b)) status = STATUS_TEXT.tower.coming;
      if (feed?.kind === 'radio') status = [t('Funkloch'), 'warn']; // QA 2026-12-04: the ammo does not come, a jammer holds it
      // Netz verständlich Teil 3: before the tower runs dry it says how long its ammo lasts.
      const left = kind === 'tower' ? soonOf(b.id) : null;
      if (left !== null && feed?.kind !== 'radio') status = [t('Reicht noch ~{n} s', { n: left }), 'warn']; // EN ≤ 14 characters (panel head)
      // Clean-Pass 2026-12-03 (Art, Fabrik-Panel): the red bar names the missing input – the state says it once in short
      // (STATUS_TEXT.processor.noInput „Wartet auf Nachschub“).
      if (kind === 'tower') {
        const ts = towerStats(b);
        const one = CONFIG.goods[ts.ammo].one;
        // HUD-Entwurf (CEO 09.12.): number, bar (5th value: share) and one word (6th value, ui.js `.line.ammo`).
        const have = b.input[ts.ammo];
        const cap = capOf(state, b, ts.ammo);
        const fc = state.phase === 'build' ? nextForecast() : null;
        const dryWave = fc?.emptyIds?.includes(b.id) ? fc.wave : null;
        lines.push([t('Munition'), `${have} / ${cap}`, [ts.ammo], 'ammo', cap > 0 ? Math.min(1, have / cap) : 0, ammoWord(have, cap, dryWave, ts.ammoPerShot)]);
        lines.push(...waveGainLines(state, b)); // QA-Spaß 13.12.: what this tower did in the last wave, per gold
        // SL-053 probe: veteran rank with the progress to the next one (5th value: bar share, ui.js `.line.rank`).
        const vet = rankInfo(state, b);
        if (vet) lines.push([t('Rang'), rankLine(vet), null, 'rank', vet.progress]);
        // SL-053 probe Verbund (ART.md D5): partners and their fire-rate bonus, or the step to the first partner.
        if (bondOn(state)) lines.push([t('Verbund'), bondLine(state, b), ['rate']]);
        const arms = armsMul(state, b); // Probe „HQ mit Weiche“: the Zeughaus bonus (not in the values under „Details“)
        if (arms > 1) lines.push([t('Zeughaus'), t('+{n} % Schaden', { n: Math.round((arms - 1) * 100) }), ['damage']]);
        // SL-014: a Wartungshalle changes the fire rate (Schnellfeuer) or the ammo per shot (Sparbetrieb). SL-053: Verbund too.
        const fast = rateFactor(state, b) * bondMul(state, b);
        const thrift = ammoFactor(state, b);
        const perShot = ammoUse(state, ts.ammoPerShot) * thrift;
        // QA 2026-12-01: two numbers, two words – measured use („zuletzt“) and the use at full fire („höchstens“, as on the upgrade card).
        const most = t('höchstens {n}/min', { n: fmtNum(Math.round((60 * fast / ts.interval) * perShot)) });
        const used = flow.perMinute(state, b, 'used', ts.ammo);
        // QA 2026-12-02 (panel height): the use is a small line right under „Munition“ – both words in one row.
        lines.push([t('Verbrauch'), used === null ? most : t('zuletzt {n}/min · {most}', { n: fmtNum(Math.round(used)), most }), null, 'use']);
        // SL-023: where the ammo comes from (the map shows the route) and which depot slows it down.
        // Netz verständlich Teil 4: the row comes from the one model of all buildings that take goods (feedcause.js):
        // a cut link, a missing link of the chain, a busy node („HQ ausgelastet“, amber), else the source and the way.
        if (feed?.row) lines.push(feed.row);
        // QA 2026-11-30 (panel too tall at 1180×820): combat values are compact tiles ('stat'), three per row.
        if (ts.cone) { const effect = coneEffect(ts); lines.push([t('Schaden'), t('{n} je Stoß', { n: fmtNum(ts.damage) }), ['damage'], 'stat'], [effect.kind === 'acid' ? t('Ätzung') : t('Brand'), `${fmtNum(effect.damage)}/s · ${fmtNum(effect.duration)} s`, [effect.kind], 'stat']); }
        else if (ts.chain) lines.push([t('Schaden'), t('{n} je Blitz', { n: fmtNum(ts.damage) }), ['damage'], 'stat'], [t('Sprünge'), `${ts.chain}`, ['chain'], 'stat'], [t('Schild'), t('{n}× Schaden', { n: fmtNum(ts.shieldMul) }), null, 'stat']);
        else lines.push([t('Schaden'), t('{n} je {what}', { n: fmtNum(ts.damage), what: ts.ammoPerShot > 1 ? `${fmtNum(ts.ammoPerShot)} ${low(goodName(ts.ammo))}` : low(one) }), ['damage'], 'stat']);
        lines.push([t('Feuerrate'), `${Math.round((60 * fast) / ts.interval)}/min`, ['rate'], 'stat']);
        // Probe „Säure frisst Panzer“ (06.12.): the acid sprayer names what its etching opens for the other towers.
        if (ts.acidDps) lines.push([t('Frisst Panzer'), t('Geätzte: −{n} Panzerung', { n: CONFIG.combat.etchArmor })]);
        // Probe „Säure zersetzt“ (12.12., Salzküste): the vulnerability and what it brought the other towers so far.
        if (ts.acidDps && CONFIG.maps[state.mapId]?.acidVuln) {
          const v = Math.round(CONFIG.combat.acidVuln * 100), d = Math.round(state.stats?.etch?.dmg ?? 0);
          lines.push([t('Zersetzt'), d > 0 ? t('Geätzte nehmen +{v} % Schaden · bisher +{d} für deine Türme', { v, d: fmtNum(d) }) : t('Geätzte nehmen +{v} % Schaden von jedem Turm', { v })]);
        }
        // ART T2: the word of the bounce mark – this tower's hits bounce off a Panzerkäfer (armour 4)
        else if (!ts.cone && !ts.chain && !ts.air && hitGrade('beetle', ts.damage, ts.pierce ?? 0) === GRADE.BOUNCE) lines.push([t('Panzer'), armorWord({ good: ts.ammo })]);
        const h = hallOf(state, b);
        // The values above already include the hall; this line names it (or why it does not work).
        if (h) lines.push([t('Wartung'), h.charge > 0 ? modeOf(h).name : t('Halle ohne Eisen')]);
        if (ts.pierce || ts.multi > 1) lines.push([t('Extra'), [ts.pierce ? t('Durchschlag {n}', { n: ts.pierce }) : '', ts.multi > 1 ? t('{n} Ziele pro Schuss', { n: ts.multi }) : ''].filter(Boolean).join(' · '), [ts.pierce ? 'pierce' : 'damage']]);
        if (ts.splash) lines.push([t('Fläche'), t('{n} Felder', { n: fmtNum(ts.splash) }), ['splash'], 'stat']);
        if (ts.burst) lines.push([t('Sprengradius'), t('{n} Felder', { n: fmtNum(ts.burst) }), ['splash'], 'stat'], [t('Ziele'), t('nur Flieger'), null, 'stat']); // chain F flak
        // Probe „Sperrfeuer“ (Eisgang): the flak names what it opens for the crossbows, the crossbow what flyers do to it.
        if (dodgeOn(state) && ts.burst) lines.push([t('Trudeln'), b.assist ? t('{n} Bolzen trafen trudelnde Flieger', { n: fmtNum(b.assist) }) : t('Getroffene Flieger trudeln {n} s', { n: fmtNum(CONFIG.combat.dodge.shaken) })]);
        else if (dodgeOn(state) && ts.ammo === 'bolts') lines.push([t('Flieger'), t('weichen aus: jeder {n}. Bolzen fliegt vorbei', { n: CONFIG.combat.dodge.every })]);
        const sig = signalFactor(state, b);
        const reach = towerRange(state, b, ts);
        lines.push([sig > 1 ? t('Reichweite (Signal)') : t('Reichweite'), t('{n} Felder', { n: `${ts.minRange ? `${fmtNum(ts.minRange)}–` : ''}${fmtNum(reach)}` }), ['range'], 'stat']);
        // 05.12.: target mode „Netz“ only where net enemies come (or the tower already uses it).
        const modes = CONFIG.targetModes.filter((m) => m !== 'net' || b.target === 'net' || planHasNetFoes(state));
        tower = { target: b.target, prio: b.prio, rank: vet?.rank ?? 0, modes, netHint: modes.includes('net') ? netHint() : null };
        paths = pathModel(b);
        bossCmp = bossCompare(paths, compareWaves(state));
        if (bossCmp) for (const p of paths) p.boss = null; // the line above the cards replaces the line on each card
      } else {
        // Clean-Pass 2026-12-03 (Art, Fabrik-Panel): one recipe row as a picture, the rate once (factoryview.js).
        const r = d.recipe;
        const first = r && Object.keys(r.out)[0];
        if (r) factory = factoryView({ recipe: r, time: recipeTime(state, b), input: b.input, inCap: d.inCap, output: b.output, outCap: d.outCap,
          // QA 13.12. (Polarnacht W24): a frozen pump makes nothing – 0/min, not the nominal „≈ 25/min“
          made: b.status === 'frozen' ? 0 : flow.perMinute(state, b, 'made', first), waiting: b.status === 'noInput' });
        // Probe „Werk mit Weiche“ (Ausgeschöpft): Tempo or Sparwerk as an upgrade card like the depot ways.
        if (r && factoryBranching(state, b)) {
          // the measured pace is kept per factory, stage, wave and phase: a live number would rebuild the card (taps get lost)
          const key = `${b.id}|${b.level ?? 1}|${state.wave}|${state.phase}`;
          if (madeCache.key !== key || madeCache.made === null) Object.assign(madeCache, { key, made: flow.perMinute(state, b, 'made', first), status: b.status });
          upgrade = factoryWayView({ recipe: r, time: recipeTime(state, b), level: b.level ?? 1, branch: b.branch ?? null, gold: state.gold,
            made: madeCache.made, status: madeCache.status, finite: finiteGood(state.mapId, Object.keys(r.in)[0]) });
        }
        // Probe Werk-Vorrang (Frostsee): the frost slows this factory; the ★ toggle says who takes the shared goods first.
        const slow = CONFIG.maps[state.mapId]?.slowRecipe?.[b.type];
        if (slow) lines.push([t('Frost'), t('braucht {n}-mal so lange', { n: fmtNum(slow) }), null, 'warn']);
        steer = steerModel(steerOf(state, b));
        if (steer && feed?.kind === 'steer') steer.note = null; // the step under the head already says it (one cause, one step)
        // SL-055 map 8: what the field still holds and how long it lasts at this pace.
        const res = d.terrain ? reserveInfo(state, b, recipeTime) : null;
        // An empty field is said once, by the state line („Feld leer – reiß das Werk ab“).
        if (res && res.left > 0) lines.push([t('Vorrat'), reserveText(res), [res.good], (res.waves ?? Infinity) < 1.5 ? 'warn' : undefined]);
        // Netz verständlich Teil 2: where the input comes from („unterwegs“ while it waits). The reason it does not
        // come stands once, as the step under the head (no second row with the same words).
        if (feed?.row && !feed.step) lines.push(feed.row);
      }
    }
    // Netz verständlich: without a route to the HQ the panel names the one cause and the one step (src/netgap.js).
    const gt = online ? null : gapText(gapFor(state, b), gapCostsStar(state));
    if (gt) status = [gt.status, gt.act ? 'bad' : 'warn'];
    // Netz verständlich Teil 2: a factory, the lab or the hall that waits names the one step under its head
    // (towers keep „Ursache zeigen ›“ and their warning). The button leads to the place of the step (fixCause).
    const fs = !gt && feed?.step && kind !== 'tower' ? { step: feed.step, act: feed.act } : null;
    return {
      id: b.id, type: b.type, name: b.outpost ? def('hq').outpost.name : d.name, status: status[0], statusClass: status[1], lines, tower, upgrade, paths, bossCmp, lab, hall, factory, steer, show: tower ? showsCause(b) || feed?.kind === 'radio' : false,
      gap: gt ? { step: gt.step, act: gt.act, give: gapFor(state, b)?.ashore ? abandonOffer(state) : null } : fs,
      refund: d.fixed ? null : refundFor(b),
      chains: chainsOf(state.mapId, b.type), // ART I2: chain strip under the panel icon (Säule 4)
    };
  }
  return {
    infoModel() { sync(); return infoModel(); },
    wayView() { sync(); return wayView(); },
  };
}
