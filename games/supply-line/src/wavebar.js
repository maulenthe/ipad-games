// Spielgefühl (v0.46.0): the running wave shows its progress, and a tap shows the front.
// Pure view data (no DOM): main.js feeds it to the wave button and the camera.
import { waveGroups } from './sim/waves.js';
import { getMap, routeLen } from './sim/map.js';
import { CONFIG } from './config.js';
import { fixPart } from './sim/supply.js';
import { finaleAmmo, marchBetter } from './sim/finale.js';
import { stormWord, broodWord, airName } from './sim/breach.js';
import { t, int, low } from './i18n.js';
import { forecastable } from './sim/forecast.js';

/**
 * Progress of the running wave: { total, left, done, share } – left = enemies alive plus enemies still to come,
 * done = enemies that are gone (destroyed or through the gate). share 0..1. null outside a wave.
 */
export function waveProgress(state) {
  if (state.phase !== 'wave') return null;
  let alive = 0;
  for (const e of state.enemies) if (e.hp > 0) alive++;
  const left = alive + state.spawnQueue.length;
  const planned = waveGroups(state.wave, state).reduce((n, g) => n + g.count, 0);
  const total = Math.max(planned, left, 1); // extra spawns (boss escorts, endless) never give a negative bar
  return { total, left, done: total - left, share: (total - left) / total };
}

/** The alive enemy with the shortest way left to its gate: { x, y, route, rest } in tiles, or null. */
export function leadEnemy(state) {
  const map = getMap(state.mapId);
  let lead = null;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const rest = routeLen(map, e.route) - e.pos;
    if (!lead || rest < lead.rest) lead = { x: e.x, y: e.y, route: e.route, rest };
  }
  return lead;
}

/** UX-Pass U4: true when the preview of difficulty `diff` names a build step (Leicht), false for Normal and Eisern. */
export function showsAdvice(diff) {
  return CONFIG.preview.adviceOn.includes(diff);
}

/** UX-Pass U4: the reach hint without a build step and without idle gold (problem and place only). */
export function plainCover(cover) {
  if (!cover) return cover;
  const { advice, gold, ammoFix, checked, ...rest } = cover;
  return rest;
}

/** UX-Pass U4: „Bolzen fehlen“ / „Brandöl fehlt“ (knapp: „Bolzen knapp“) for ammo good `good`, else „Munition“. */
function ammoWord(good, short) {
  if (!good || !CONFIG.goods[good]) return short ? t('Munition knapp') : t('Munition fehlt');
  const name = CONFIG.goods[good].name;
  if (short) return t('{good} knapp', { good: name });
  return CONFIG.missingLink.plural.includes(good) ? t('{good} fehlen', { good: name }) : t('{good} fehlt', { good: name });
}

/**
 * UX-Pass U4: verdict of the folded preview, one line above „Welle N rufen“: „✓ hält“, „! Bolzen knapp“ or
 * „✗ Bolzen fehlen · −3 ♥“. Red (low) only when the forecast costs lives (STANDARDS §4a); that one opens the
 * preview by itself. cover/supply as for setPreview. Returns { level: 'ok'|'fair'|'low', text } or null.
 */
export function previewVerdict(cover, supply) {
  // QA 08.12. (Eisenkessel W14): while the forecast of the new build phase runs, no old verdict of the last wave
  if (supply?.pending) return { level: 'wait', text: `… ${t('Prognose rechnet')}` };
  const good = supply?.need?.good ?? null;
  if (supply?.lives > 0) {
    const loss = supply.loss ?? `−${supply.lives} ♥`; // POLISH QA 17.12.: the same number as head and call button
    // QA 08.12. (Hafenfestung W18): a storm names its gate („✗ Sturm Nordtor · −15 ♥“), before the ammo
    if (supply.storm) return { level: 'low', text: `✗ ${stormWord(supply.storm)} · ${loss}` };
    if (supply.brood) return { level: 'low', text: `✗ ${broodWord(supply.brood)} · ${loss}` }; // QA 09.12. (Polarnacht W25)
    if (supply.air) return { level: 'low', text: `✗ ${airName(supply.air)} · ${loss}` }; // QA-SOFORT 15.12. (Gletscher W20)
    if (supply.noTower) return { level: 'low', text: `✗ ${t('Kein Turm am Pfad')} · ${loss}` }; // QA-SOFORT 17.12. (Rostfluss W1)
    const what = supply.short ? ammoWord(good, false) : supply.armor ?? (cover?.low ? t('Reichweite fehlt') : t('Türme zu schwach'));
    return { level: 'low', text: `✗ ${what} · ${loss}` };
  }
  if (supply && !supply.ok) return { level: 'fair', text: `! ${supply.forecast ? ammoWord(good, true) : t('Munition knapp')}` };
  if (cover?.low) return { level: 'fair', text: `! ${t('Reichweite knapp')}` };
  // QA-Spaß 16.12. (Eisenkessel W12): folded „✓ hält“ over „jetzt ✗ −3 ♥“ on the call button read as a contradiction –
  // with the condition of the open preview (supply.cond: calling now costs more) the line says when it holds.
  if (supply?.forecast && supply.ok) return { level: 'ok', text: `✓ ${supply.cond ? t('hält, wenn du wartest') : t('hält')}` };
  return null;
}

/**
 * QA 2026-12-02: one preview row as fixed cells, so the „neu“ badge never adds a grid cell and pushes the front
 * counts into the next line. Cells: icon, name (with the badge inside), count, then one count per front (split).
 * Pure view data: { boss, fresh, name, count, fronts: string[] }.
 */
export function previewRow({ type, count, byRoute, fresh, surge }, piers = null) {
  const def = CONFIG.enemies[type];
  const split = !!piers && piers.length > 1;
  return {
    boss: !!def.boss,
    fresh: !!fresh,
    surge: !fresh && !!surge, // Ernte 08.12.: far more of a known type – badge „mehr“

    name: def.name, // Clean-Pass 2026-12-03: „Boss“ is a red badge beside the name (the name stays one line)
    count: `×${count}`,
    fronts: split ? piers.map((p, r) => String(byRoute?.[r] ?? 0)) : [],
  };
}

/**
 * QA 2026-12-02: the idle gold next to the reach advice, before the wave – „430 Gold frei: das reicht für 4 Armbrüste“.
 * g: coverGold from sim/breach.js or null.
 */
export function coverGoldText(g) {
  if (!g) return null;
  const n = g.towers;
  const what = g.tower ? (n === 1 ? t('einen Turm') : t('{n} Türme', { n })) : n === 1 ? t('eine Armbrust') : t('{n} Armbrüste', { n });
  return t('{gold} Gold frei: das reicht für {what}', { gold: g.gold, what: g.depot ? t('ein Depot und {what}', { what }) : what });
}

/**
 * SL-041 (QA Eisenkessel W9): one order of steps in the preview. When the forecast says the ammo runs short (red),
 * „In Reichweite“ gives no tower advice and no idle gold – a new tower would need still more ammo. It says
 * „Zuerst Nachschub, dann Türme“ (advice 'first'); a depot step stays (it grows the network).
 * cover: coverageHint, supply: supplyPreview (main.js). Returns { advice (key or null), gold (coverGold or null) }.
 */
export function coverStep(cover, supply) {
  if (!cover) return { advice: null, gold: null };
  const tower = ['crossbow', 'tower', 'upgrade'].includes(cover.advice);
  // Clean-Pass 2026-12-03 (QA Kohlental W6): a forecast with lost lives names its cause and step in its own row
  // (livesCause). The reach chip then shows only value and guide – one advice, once. A short reach (red) keeps its
  // own advice: the forecast row then says only „zu wenig Reichweite“.
  if (tower && supply?.forecast && supply.cause && !cover.low) return { advice: null, gold: null };
  // QA 2026-12-02 (Kohlental W8): a green forecast holds the wave – „knapp“ stays as info, no tower advice and no
  // idle gold. A new tower could only spread the ammo thinner and make the forecast worse.
  if (tower && supply?.forecast && supply.ok) return { advice: null, gold: null };
  // Erstspieler-Pass 2026-12-03: when the proven step is a fire step (supply.fire), the chip does not say
  // „Zuerst Nachschub“ next to it – one advice, the same one.
  if (tower && supply?.short && supply.level === 'low') return { advice: supply.fire ? null : 'first', gold: null };
  // CEO 2026-12-02: with a forecast the tower advice stands only when a trial on a copy (sim/trial.js) loses fewer
  // lives. checked: the proved step; undefined while the trial runs, null when no single build helps – no advice.
  if (tower && supply?.forecast && 'checked' in cover) {
    const st = cover.checked;
    if (!st) return { advice: null, gold: null };
    if (st === 'chain') return cover.ammoFix ? { advice: 'chain', text: chainFirst(cover.ammoFix), gold: null } : { advice: null, gold: null };
    return { advice: st, gold: st === cover.advice ? cover.gold ?? null : null };
  }
  // QA 2026-12-02: before a new crossbow the preview checks its ammo – too few bolts → the factories first.
  if (cover.advice === 'crossbow' && cover.ammoFix) return { advice: 'chain', text: chainFirst(cover.ammoFix), gold: null };
  return { advice: cover.advice ?? null, gold: cover.gold ?? null };
}

/**
 * Clean-Pass 2026-12-03 (QA Kohlental W6): the shown seconds in reach, cut to whole seconds. The level compares the
 * exact value with a whole guide value, so 11.6 s shows „11 s · knapp · gut ab 12 s“, never „12 s · knapp“.
 */
export function coverSeconds(cover) {
  return cover ? Math.floor(cover.seconds + 1e-9) : null;
}

/**
 * QA 2026-12-02 (Kohlental W8): a new tower needs more ammo than the chain makes – the factories come first.
 * fix: fixFor (sim/supply.js). „Zuerst +1 Sägewerk, +1 Werkstatt (60 Gold), dann eine Armbrust“.
 * lower: start in lower case (inside a sentence).
 */
export function chainFirst(fix, lower = false) {
  const parts = fix.types.map((t, i) => fixPart(t, fix.counts[i]));
  const text = t('Zuerst {parts} ({cost} Gold), dann eine Armbrust', { parts: parts.join(', '), cost: fix.cost });
  return lower ? text[0].toLowerCase() + text.slice(1) : text;
}

/**
 * POLISH (QA 17.12., Kohlental W10: „✗ … −1 ♥“, „0 bis −1 ♥“ and „knapp · 0 bis −1 ♥“ for one wave): one loss in the same
 * words at the folded line, the open head and the call button – „−3 ♥“, „0 bis −2 ♥“, „Niederlage“ or „Niederlage möglich“.
 */
export function lossText(f) {
  const range = f.low != null && !f.lowFatal;
  if (f.fatal) return range ? t('Niederlage möglich') : low(t('Niederlage'));
  return range && f.low < f.lives ? t('{a} bis −{n} ♥', { a: f.low ? `−${f.low}` : '0', n: f.lives }) : `−${f.lives} ♥`;
}

/**
 * QA 08.12. (Eisenkessel W14, „sofort rufen kostet alle ♥“): the price of calling now on the wave button, beside the
 * bonus – „jetzt −18 ♥“ or „jetzt ✗ Niederlage“. f: forecast of calling now or null. null when it costs no life.
 * wait (POLISH QA 17.12.): the forecast of the preview – when calling now costs no more, the button shows its number.
 * POLISH (QA 15.12., Gletscher W20: „✓ hält“ over „jetzt ✗ −2 bis −8 ♥“ – the ✗ read as defeat): ✗ only at a defeat.
 */
export function callCost(f, wait = null) {
  if (!f || !(f.lives > 0)) return null;
  const g = wait?.lives > 0 && !f.fatal && f.lives <= wait.lives ? wait : f;
  // QA-SOFORT 14.12.: a close wave shows the range of the call-now copies (sim/forecast.js callRange: low, lowFatal)
  if (g.fatal) return g.low == null || g.lowFatal ? t('jetzt ✗ Niederlage') : t('jetzt ✗ Niederlage möglich');
  return t('jetzt {loss}', { loss: lossText(g) });
}

// QA-SOFORT 14.12. (Hafenfestung W14, Frostsee W12): the call button waits for the forecast and asks twice at a defeat.
// One guard per page: `at` = the build phase it belongs to, `since` its first frame, `armed` the time of the first tap.
const gate = { at: '', since: 0, armed: null, ready: null, waitTap: false };

/**
 * State of the call button for the build phase of `state`, f = callForecast() (null while it runs):
 * 'wait' (no forecast yet, at most forecast.callWaitMs), 'armed' (a defeat, the first tap was given), 'settle' (the price
 * just arrived after a tap in the wait, callSettleMs) or null.
 * key (QA-Spaß 16.12.): the forecast key – a build starts the wait again, so the price of the build is shown first.
 */
export function callGate(state, f, now = performance.now(), key = '') {
  const F = CONFIG.forecast;
  const at = `${state.seed}|${state.wave}|${state.phase}|${key}`;
  if (gate.at !== at) Object.assign(gate, { at, since: now, armed: null, ready: null, waitTap: false });
  if (!f && forecastable(state) && now - gate.since < F.callWaitMs) return 'wait';
  if (f && gate.ready == null) gate.ready = now; // the moment the price shows
  if (gate.armed != null && now - gate.armed < F.callArmMs) return 'armed';
  // POLISH QA 16.12. (Kohlental W10): after a tap in the wait the price shows callSettleMs before a tap calls – the button is grey meanwhile.
  return gate.waitTap && gate.ready != null && now - gate.ready < F.callSettleMs ? 'settle' : null;
}

/**
 * A tap on the call button: true = call the wave now. Waits for the forecast; at „✗ Niederlage“ only the second tap calls.
 * QA-SOFORT 14.12. (Kohlental W10: a tap fell into „rechnet …“, the next one 0.3 s later called a wave for −17 of 20 ♥):
 * after a tap in the wait the button takes no call for callSettleMs, and a call that costs at least callArmShare of
 * the lives asks twice like a defeat.
 */
export function callTap(state, f, now = performance.now(), key = '') {
  const F = CONFIG.forecast;
  const g = callGate(state, f, now, key);
  if (g === 'wait') { gate.waitTap = true; return false; }
  if (g === 'settle') return false;
  const costly = f?.fatal || (f?.lives > 0 && f.lives >= state.lives * F.callArmShare);
  if (costly && g !== 'armed') { gate.armed = now; return false; }
  gate.armed = null;
  return true;
}

/** QA 2026-12-02: second line of a forecast without empty towers. */
export const FORECAST_OK_HINT = t('mit deinen Türmen, wenn du die Bauphase abwartest');

/**
 * QA 2026-12-02: headline of the supply forecast for the next wave (forecastResult in sim/forecast.js):
 * „Prognose: ✓ hält“ / „Prognose: Türme ca. 16 % ohne Bolzen“.
 */
export function forecastLine(f) {
  if (!f) return '';
  // QA 2026-12-02 (Kohlental W6/W7): lost lives come first – green only when the wave costs no life.
  if (f.fatal) return t('Prognose: Niederlage');
  if (f.lives > 0) return t('Prognose: −{n} ♥', { n: f.lives });
  if (f.ok) return t('Prognose: ✓ hält');
  // QA 2026-12-02: a short title in one line, the number first („Zeigen ›“ beside it). The good stands in the
  // demand line below („Braucht ca. 134 Bolzen/min, du machst 60“).
  if (f.lost != null) return t('Prognose: {n} % leer', { n: f.lost });
  return f.count > 1 ? t('Prognose: {n} Türme leer', { n: f.count }) : t('Prognose: 1 Turm leer');
}

/**
 * QA 07.12. (Kohlental W10–W13): a forecast with dry towers that costs no life holds. The head says „✓ hält“ (lives,
 * not „4 % leer“); the dry share is one small line. null for a green forecast or one that costs lives.
 */
export function holdsView(f) {
  if (!f || f.ok || f.fatal || f.lives > 0) return null;
  const good = f.demand?.good ?? f.ammo;
  const name = good && CONFIG.goods[good] ? CONFIG.goods[good].name : t('Munition');
  const cause = f.lost != null ? t('{good} {n} % der Zeit leer · kostet kein ♥', { good: name, n: Math.max(1, f.lost) }) : t('kostet kein ♥');
  return { text: t('Prognose: ✓ hält'), cause };
}

/**
 * Art 2026-12-03 (Rostfluss W12): colour of a forecast without lost lives. Green when the supply holds; amber
 * („fair“) below CONFIG.preview.forecastLowShare % empty, red („low“) from it or without a share.
 */
export function forecastLevel(f) {
  if (!f || f.ok) return null;
  return f.lost != null && f.lost < CONFIG.preview.forecastLowShare ? 'fair' : 'low';
}

/**
 * QA 2026-12-03 (Kupferschlucht W8): a forecast with lost lives names what is left, so „−9 ♥“ with 10 ♥ does not
 * read as „I hold“. f = forecast result, lives = lives now. null when the wave costs no life or ends the match
 * (then the title says it). { left, text: „1 von 10 ♥ bleibt“, tight: left ≤ CONFIG.preview.tightLives }.
 */
export function livesLeft(f, lives) {
  if (!f || f.fatal || !(f.lives > 0) || !(lives > 0)) return null;
  const left = Math.max(0, lives - f.lives);
  const text = left === 1 ? t('{left} von {lives} ♥ bleibt', { left, lives }) : t('{left} von {lives} ♥ bleiben', { left, lives });
  return { left, text, tight: left <= CONFIG.preview.tightLives };
}

/**
 * Clean-Pass 2026-12-03 (Art, Kohlental W12): one statement about the loss. A forecast with lost lives names what is
 * left in the head („Prognose: 4 von 20 ♥ bleiben“) instead of „−16 ♥“ plus a second line. Else forecastLine.
 */
export function forecastHead(f, lives) {
  // QA-SOFORT 16.12. (Kohlental W8): a close wave lands on both sides from round to round – one verdict with the range
  // (sim/forecast.js steadyJoin), the same words as the call button („knapp: 0 bis −2 ♥“).
  // POLISH (QA 17.12., Kohlental W10: „knapp · −7 bis −8 ♥“ is no close call): „knapp“ only when the range holds 0 ♥.
  if (f?.low != null && !f.lowFatal && (f.fatal || f.low < f.lives)) {
    if (f.fatal) return t('Prognose: knapp · Niederlage möglich');
    return f.low ? t('Prognose: {text}', { text: lossText(f) }) : t('Prognose: knapp · {a} bis −{n} ♥', { a: '0', n: f.lives });
  }
  const rest = livesLeft(f, lives);
  return rest ? t('Prognose: {text}', { text: rest.text }) : forecastLine(f);
}

/**
 * Clean-Pass 2026-12-03 (Art): the filled part of the demand bar takes the colour of the forecast – one statement,
 * one colour. Lost lives: always 'low' (red), else forecastLevel ('fair' amber, 'low' red, null green).
 */
export function barLevel(f) {
  if (!f) return null;
  if (f.lives > 0 || f.fatal) return 'low';
  return forecastLevel(f);
}

/**
 * QA 07.12. (Frostsee W8: two new flak stay empty, the preview said „Bolzen 33 % öfter leer“): the cause of towers that
 * stand the whole forecast wave empty, at the maker of their ammo (sim/forecast.js emptyCause) – the problem, no build.
 * „Flak leer – Flakwerk bekommt zu wenig Eisen“. null without such towers.
 */
export function emptyLine(e) {
  if (!e?.type) return null;
  const tower = CONFIG.buildings[e.type]?.name ?? e.type;
  if (!e.maker) return t('Türme ohne Munition');
  const maker = CONFIG.buildings[e.maker]?.name ?? e.maker;
  if (e.none) return t('{tower} leer – kein {maker} im Netz', { tower, maker });
  if (e.good) return t('{tower} leer – {maker} bekommt zu wenig {good}', { tower, maker, good: CONFIG.goods[e.good]?.name ?? e.good });
  return t('{tower} leer – Nachschub kommt nicht an', { tower });
}

/**
 * SL-Lead 12.12. (QA-Spaß Nordlager): the chip „Ausblick aufs Finale“ from finaleRun-shaped data { wave, base, full,
 * plan, early, supply } (sim/finale.js). { level, text, sub, tempo, cause, ways: [{ kind, text, best }], id } – id: first tower of the gold plan (only with advice,
 * Ernte 07.12.: on Normal and Eisern the gold names what it can do, not where). null without a base result.
 */
function finaleEnd(x, wave) {
  return x.won ? (x.lives > 0 ? t('hält · −{n} ♥', { n: x.lives }) : t('hält ohne Verlust'))
    : x.wave >= wave ? t('Niederlage') : t('Niederlage schon in Welle {n}', { n: x.wave });
}

/**
 * QA-SOFORT 14.12. (Salzküste W22: „Präzision für alle 15 · 900 Gold“ without a verdict, one tap spent the gold on the
 * way the finale line calls „Niederlage“): the finale march with today's gold on this path (r.paths, forecastrun.js),
 * for the line under the „für alle“ button. „→ Finale: Niederlage · zu wenig Bolzen“ when full ammo would turn it.
 * tower: the type of the open tower, for the ammo when the march names no empty tower. { text, won } or null.
 */
export function finaleUpLine(r, path, tower = null) {
  const res = r?.paths?.[path];
  if (!res || !r.base) return null;
  const end = finaleEnd(res, r.wave);
  const type = !res.won && finaleAmmo(r.base, r.full) ? r.base.empty?.type ?? tower : null;
  const good = type ? CONFIG.buildings[type]?.tower?.ammo : null;
  const name = good ? CONFIG.goods[good]?.name ?? good : null;
  // QA-Spaß 14.12. („+106 %“ green on the card, „Bolzen fehlen“ below it): dry names the good when it is the ammo of
  // the open tower – then its Wirkung bar says „nur mit Bolzen“ (a crossbow card never says „nur mit Granaten“).
  const dry = good && good === CONFIG.buildings[tower]?.tower?.ammo ? name : null;
  return { text: name ? t('→ Finale: {end} · zu wenig {good}', { end, good: name }) : t('→ Finale: {end}', { end }), won: res.won, dry };
}

/**
 * POLISH (QA 12.12., Nordlager W20: „4–5 s steht noch ‚Mit deinem Gold möglich‘, obwohl ich schon gekauft habe“): while
 * the finale is measured again after a build, its old verdict stays grey without ways – no plan for gold already spent.
 */
export function finaleBusy(v) {
  return v && { ...v, level: 'calc', sub: t('rechnet neu …'), tempo: null, cause: null, ways: [], id: null };
}

export function finaleView(r, advice = true) {
  const b = r?.base;
  if (!b) return null;
  // QA-SOFORT 14.12. (Eisgang W25: the wave line „Flak leer“, the finale „Armbrust leer“ and a supply way for the bolts –
  // two answers for the same wave 26): when the finale breaks in the next wave, the line of that wave speaks alone.
  if (!b.won && r.at != null && b.wave === r.at + 1) return null;
  const end = (x) => finaleEnd(x, r.wave);
  // QA-SOFORT 12.12. (Nordlager W20: „Niederlage“, played without builds: won with 3 ♥): when the tempo alone turns
  // the finale (waves waited out against called early), the verdict is „knapp“ and one line names both ways.
  const e = r.early;
  const tight = !!e && e.won !== b.won;
  const out = { level: tight ? 'fair' : b.won ? (b.lives > 0 ? 'fair' : 'ok') : 'low',
    text: t('Finale (Welle {n}): {end}', { n: r.wave, end: tight ? t('knapp') : end(b) }),
    sub: t('wenn du nichts mehr baust'), tempo: null, cause: null, ways: [], id: null };
  if (b.won && b.lives === 0) return out;
  // QA-Spaß 12.12. („4–5 Zeilen kleine Schrift“): the tempo line takes the place of „wenn du nichts mehr baust“.
  if (tight) {
    out.tempo = e.won ? t('Ohne Bau: Wellen früh rufen {early} · abwarten {wait}', { early: end(e), wait: end(b) })
      : t('Ohne Bau: abwarten {wait} · Wellen früh rufen {early}', { early: end(e), wait: end(b) });
    out.sub = null;
  }
  // Ammo is the cause when full ammo turns the march (won, or fewer ♥ lost); else the towers are too weak.
  // QA-SOFORT 12.12.: a field of the missing good ran dry in the march – more works there change nothing.
  const ammo = finaleAmmo(b, r.full);
  const dry = b.empty?.dry != null && (b.empty.field ?? b.empty.good);
  const weakAt = b.won ? r.wave : b.wave;
  out.cause = ammo && dry ? t('{tower} leer – Feld mit {good} leer ab Welle {n}', {
    tower: CONFIG.buildings[b.empty.type]?.name ?? b.empty.type, good: low(CONFIG.goods[dry]?.name ?? dry), n: b.empty.dry }) // POLISH (QA 13.12.): „wood field“
    : ammo ? emptyLine(b.empty) ?? t('Türme ohne Munition') : t('Türme zu schwach für Welle {n}', { n: weakAt });
  // QA-Spaß 13.12. (Salzküste 5/10: „zwei Urteile in einem Fenster“, „Präzision ×24 – Klickorgie ohne Ziel“): the line
  // sets two ways side by side, each with price and result – supply (the fix of the defeat window, or the move to a full
  // field when one ran dry) and upgrades (today's gold on one path). The better way is marked; the player chooses.
  const ways = [];
  const sup = ammo && !dry ? r.supply : null;
  if (ammo) {
    const res = sup?.res ?? r.full;
    const move = dry || (!sup?.res && b.empty?.move ? b.empty.field ?? b.empty.good : null); // Der letzte Wald (14.12.): a full field waits
    // QA-Spaß 13.12. (Polarnacht): every field of the good in the network is taken – depots to a free one.
    const room = !move && !sup?.res && sup?.field;
    const text = move ? t('Nachschub: Werke auf ein volles Feld mit {good} umziehen · volle Munition: {end}', { good: CONFIG.goods[move]?.name ?? move, end: end(r.full) })
      : room ? t('Nachschub: Depots zu einem freien Feld mit {good}, dort mehr Werke · volle Munition: {end}', { good: CONFIG.goods[room]?.name ?? room, end: end(r.full) })
      : sup?.res ? t('Nachschub: {parts} ({gold} Gold) → {end}', { parts: sup.fix.types.map((ty, i) => fixPart(ty, sup.fix.counts[i])).join(', '), gold: int(sup.fix.cost), end: end(sup.res) })
        : t('Nachschub: volle Munition → {end}', { end: end(r.full) });
    // QA-SOFORT 14.12.: „volle Munition“ alone names no build – that way is never the green ✓.
    if (res) ways.push({ kind: 'supply', text, res, best: false, step: !!(move || room || sup?.res) });
  }
  const p = r.plan;
  if (p?.plan?.ups?.length && p.res) {
    // The upgrades by tower type, most first: „Präzision ×24 an 12 Türmen“ – the player sees how many towers it takes.
    const ups = {};
    const towers = {};
    for (const u of p.plan.ups) {
      const ty = p.plan.s.buildings.find((x) => x.id === u.id)?.type;
      if (!ty) continue;
      ups[ty] = (ups[ty] ?? 0) + 1;
      (towers[ty] ??= new Set()).add(u.id);
    }
    const paths = Object.keys(ups).sort((a, c) => ups[c] - ups[a]).map((ty) => {
      const name = CONFIG.buildings[ty]?.paths?.[p.path]?.name ?? ty;
      const k = towers[ty].size;
      const n = ups[ty] > 1 ? `${name} ×${ups[ty]}` : name;
      return k > 1 ? t('{n} an {k} Türmen', { n, k }) : n;
    }).join(', ');
    ways.push({ kind: 'plan', text: t('Ausbau: {paths} ({gold} Gold) → {end}', { paths, gold: int(p.plan.cost), end: end(p.res) }), res: p.res, best: false , step: true });
    // Ernte 07.12.: on Normal and Eisern the gold names what it can do, not where – only Leicht taps to the tower.
    if (advice) out.id = p.plan.ups[0].id;
  }
  // The better way is marked when it holds the finale (a later defeat gets no green ✓); a tie marks none.
  const top = ways.reduce((m, w) => (marchBetter(m?.res ?? b, w.res) ? w : m), null);
  if (top?.step && top.res.won && !ways.some((w) => w !== top && !marchBetter(w.res, top.res))) top.best = true;
  // No way holds: the ammo is not the whole story – the towers are too weak for the wave that breaks the line.
  if (ammo && !ways.some((w) => w.res.won)) out.cause = `${out.cause} · ${t('Türme zu schwach für Welle {n}', { n: weakAt })}`;
  out.ways = ways.map(({ kind, text, best }) => ({ kind, text, best }));
  return out;
}

/**
 * QA-Spaß 13.12. (Salzküste: „Prognose ✓ hält“ green above a red finale – two verdicts in one window): with a finale
 * line beside it, the forecast head names its scope – „Diese Welle: ✓ hält“ – so the two verdicts do not collide.
 */
export function scopedHead(text) {
  const pre = t('Prognose: {text}', { text: '' });
  return typeof text === 'string' && text.startsWith(pre) ? t('Diese Welle: {text}', { text: text.slice(pre.length) }) : text;
}

/** CEO 2026-12-02: no single build makes the forecast better (sim/trial.js). */
export const NO_STEP = t('Munition reicht · ein Bau allein rettet laut Prognose kein ♥');

/** QA 2026-12-02 (Kohlental W6/W7): advice when the forecast loses lives with enough ammo (fireStep in sim/forecast.js). */
const FIRE_ADVICE = {
  crossbow: t('baue eine Armbrust mehr am Pfad'), tower: t('baue einen Turm mehr am Pfad'), upgrade: t('baue Türme am Pfad aus'),
};

/**
 * QA 2026-12-02 (Kohlental W6/W7): second line of a forecast that costs lives. Supply short → the line about the
 * ammo („Türme 59 % leer“, the supply advice follows); else the cause and one step („Zu wenig Feuerkraft: …“).
 * reach: the reach is short (cover level 'low') – the cover chip carries its own advice.
 * ammoFix: fixFor of a new crossbow (ammoBalance) when the chain cannot feed it, else null.
 */
export function livesCause(f, step, reach = false, ammoFix = null) {
  if (!f || !(f.lives > 0)) return null;
  // QA-SOFORT 14.12. (Eisgang W23: „Türme 18 % leer“ under „✗ Bolzen fehlen“): the line names the good, as the head does.
  const d = f.demand;
  const lack = d?.good && CONFIG.goods[d.good] ? (d.need > d.made ? t('{what} – deine Kette macht zu wenig', { what: ammoWord(d.good, false) })
    : t('{what} – Nachschub kommt zu langsam an', { what: ammoWord(d.good, false) })) : null;
  if (!f.ok) return emptyLine(f.empty) ?? lack ?? (f.lost != null ? t('Türme {n} % der Zeit leer', { n: f.lost }) : t('Türme ohne Munition'));
  if (reach) return t('Munition reicht · zu wenig Reichweite (rote Strecke)');
  // CEO 2026-12-02: the step is the one a trial proved (sim/trial.js). undefined: the trial runs; null: no single build
  // saves a life – the preview says so instead of a step that would not help.
  if (step === undefined) return t('Munition reicht · Türme zu schwach');
  if (step === null) return NO_STEP;
  // QA 2026-12-02 (Kohlental W8): the bolts carry the towers of now, not one more – the factories first.
  if ((step === 'crossbow' || step === 'chain') && ammoFix) return t('Türme zu schwach, Bolzen knapp: {step}', { step: chainFirst(ammoFix, true) });
  return t('Munition reicht · Türme zu schwach: {step}', { step: FIRE_ADVICE[step] ?? FIRE_ADVICE.crossbow });
}

/**
 * QA 2026-12-02 (Eisenkessel W10): demand of the forecast wave against the chain as one bar (Design-Grundsatz 9:
 * Bilanzen als Balken). Filled up to what the chain makes, a mark at the demand, the gap red; gain (per minute, from
 * the build advice) shows as a light part up to the production after the build. Shares 0..1 of the longest value.
 * { good, made, need, gap, after, closes, share: { made, need, after } } or null without a shortage.
 */
export function needBar(demand, gain = 0) {
  if (!demand || !(demand.need > demand.made)) return null;
  const made = Math.max(0, Math.round(demand.made));
  const need = Math.round(demand.need);
  const after = gain > 0 ? made + Math.round(gain) : null;
  const max = Math.max(1, need, after ?? 0);
  const share = (v) => Math.round((v / max) * 1000) / 1000;
  return { good: demand.good, made, need, gap: need - made, after, closes: after != null && after >= need,
    share: { made: share(made), need: share(need), after: after == null ? null : share(after) } };
}

/**
 * QA 2026-12-02: demand of the forecast wave against the chain – „Braucht ca. 90 Bolzen/min, du machst 60“.
 * Only when the chain makes less than the wave needs (else the way, not the production, is the problem): null.
 */
export function needLine(demand) {
  if (!demand || !(demand.need > demand.made)) return null;
  return t('Braucht ca. {need} {good}/min, du machst {made}', { need: demand.need, good: CONFIG.goods[demand.good].name, made: demand.made });
}

/**
 * SL-042 (QA 2026-12-03, Kupferschlucht W8–9): the trial showed that a fire step saves more lives than the supply
 * step. The preview names that step first, with the price: price = firePrice() of sim/trial.js ({ type, cost, name }).
 */
export function fireFirst(step, price) {
  // Erstspieler-Pass 2026-12-03: plain words („Hilft jetzt am meisten“) and how to do it (tap the tower).
  if (!price) return null;
  if (step === 'tesla') return t('Hilft jetzt am meisten: baue eine Tesla-Spule gegen Schilde ({cost} Gold)', { cost: price.cost });
  const tower = CONFIG.buildings[price.type]?.short ?? CONFIG.buildings[price.type]?.name ?? price.type;
  return t('Hilft jetzt am meisten: Ausbau „{tier}“ ({tower}, {cost} Gold). Tippe dazu auf den Turm.', { tier: price.name, tower, cost: price.cost });
}

/** Normal note of a plan of upgrades: „Armbrust: 1 Ausbau (20 Gold) – tippe auf einen Turm. …“ (one tower type). */
function upNote(plan) {
  const ups = plan.ups.length === 1 ? t('1 Ausbau') : t('{n} Ausbauten', { n: plan.ups.length });
  const gold = t('{n} Gold', { n: int(plan.cost) });
  const types = [...new Set(plan.ups.map((u) => plan.s?.buildings.find((b) => b.id === u.id)?.type))];
  if (types.length !== 1 || !types[0]) {
    const where = plan.towers === 1 ? t('an 1 Turm') : t('an {n} Türmen', { n: plan.towers });
    return t('{ups} {where} ({gold}) – tippe auf einen Turm. Die Prognose rechnet jeden Ausbau nach.', { ups, where, gold });
  }
  const d = CONFIG.buildings[types[0]];
  return t('{tower}: {ups} ({gold}) – tippe auf einen Turm. Die Prognose rechnet jeden Ausbau nach.', { tower: d.short ?? d.name, ups, gold });
}

/**
 * POLISH 1.1 (CEO 03.12., „Welle 10 auf Kohlental ist eine Wand“): the idle gold as upgrades, with the forecast it
 * gives. base: forecast without a build, g: { plan, res } of the gold plan (sim/trial.js). Shown only when the plan
 * saves at least CONFIG.goldPlan.minSaved of the lost lives or turns a lost match into a held one.
 * Returns { id (first tower of the plan), text, note } or null.
 */
export function goldPlanView(base, g, advice = true) {
  if (!base || !(base.lives > 0) || !g?.plan || !g.res) return null;
  const { plan, res } = g;
  const saved = base.lives - res.lives;
  const rescue = base.fatal && !res.fatal;
  if (res.fatal || (!rescue && !(saved > 0 && saved >= base.lives * CONFIG.goldPlan.minSaved))) return null;
  // Ernte 07.12. (CEO-Review: „Die Vorschau sagt ihm, was er bauen soll, statt ihn wählen zu lassen“): on Normal and
  // Eisern (UX-Pass U4) the chip names only what the gold can do. Where it goes is the player's choice; each build
  // answers with the change of the forecast („+5 ♥“, forecastjump.js). No tower to tap (id null).
  if (!advice) {
    const can = res.lives === 0 ? t('Dein Gold kann die Welle halten')
      : rescue ? t('Dein Gold kann die Niederlage verhindern') : t('Dein Gold kann {n} ♥ retten', { n: saved });
    // QA-SOFORT 17.12. (Kohlental W8): when only new towers help (all upgrades bought), the note says so.
    // QA-Spaß 17.12. (Nordlager W5–W8, Normal: „Baue aus oder baue neu“, no button – lost with 659 Gold idle, while one
    // crossbow upgrade for 20 Gold held W6): a plan of upgrades names how many, the price and the tower type, not where.
    const note = !plan.builds?.length ? upNote(plan)
      : plan.builds.some((x) => x !== 'crossbow') ? t('Mehr Armbrüste und mehr Bolzen – die Prognose rechnet jeden Bau nach.')
        : t('Mehr Armbrüste – die Prognose rechnet jeden Bau nach.');
    return { id: null, text: can, note };
  }
  const text = res.lives === 0 ? t('Dein Gold hält die Welle')
    : rescue ? t('Dein Gold verhindert die Niederlage') : t('Dein Gold rettet {n} ♥', { n: saved });
  const ups = plan.ups.length === 1 ? t('1 Ausbau') : t('{n} Ausbauten', { n: plan.ups.length });
  const then = res.lives === 0 ? t('dann ohne Verlust') : t('dann −{n} ♥', { n: res.lives });
  const gold = t('{n} Gold', { n: int(plan.cost) });
  // QA-SOFORT 17.12. (Kohlental W8): a plan that builds („+2 Armbrüste, +3 Sägewerke, +2 Werkstätten, 4 Ausbauten“) has
  // no tower to show yet – the chip names the builds and the player places them.
  if (plan.builds?.length) {
    const types = [...new Set(plan.builds)];
    const parts = types.map((x) => [x, plan.builds.filter((y) => y === x).length])
      .map(([x, n]) => (x === 'crossbow' ? (n === 1 ? t('+1 Armbrust') : t('+{n} Armbrüste', { n })) : low(fixPart(x, n))));
    if (plan.ups.length) parts.push(ups);
    return { id: null, text, note: `${parts.join(', ')} (${gold}) · ${then}` };
  }
  const where = plan.towers === 1 ? t('an 1 Turm') : t('an {n} Türmen', { n: plan.towers });
  return { id: plan.ups[0].id, text, note: `${ups} ${where} (${gold}) · ${then}` };
}
