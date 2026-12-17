// Code-Atlas (Scheibe 27, 13.12.): the supply line of the wave preview (forecast head, cause, advice, need bar) moved
// out of main.js. main.js hands in the forecast run and the map watch; the texts and rules stay as they were.
import { CONFIG } from './config.js';
import { t, low } from './i18n.js';
import { forecastLine, forecastLevel, forecastHead, barLevel, needBar, livesCause, emptyLine, FORECAST_OK_HINT, holdsView, lossText } from './wavebar.js';
import { missingLink, linkAdvice } from './sim/supply.js';
import { supplyCheck, supplyLine, counterTower } from './sim/stats.js';
import { isUnlocked } from './sim/buildings.js';
import { forecastable } from './sim/forecast.js';
import { forecastAmmoCause, armorWord, stormLine, broodLine, broodAct, airWord, airName } from './sim/breach.js';
import { supplyStep, stepTarget } from './netplan.js';
import { poleToShow, chainPlan } from './sim/chainplan.js';
import { airTower, airGuards } from './airview.js';
import { waveGroups } from './sim/waves.js';
import { buildCost } from './sim/talents.js';
import { trialSpot } from './sim/trial.js';

/**
 * QA-Spaß 16.12. (Kohlental W11: „Ich weiß nicht, ob ich 2 oder 5 Armbrüste brauche“): the towers that guard the air
 * route (airGuards) and the HP the flyers arrive with (breach.js airCause). QA-SOFORT 17.12. (W10 → W11: „3 von ≈4“
 * after the third crossbow): need = the guards that hold the wave, played on copies with one guard more on each tile
 * „Armbrust ›“ picks (src/airneed.js) – it shows from 0 guards on and stays when the player takes those tiles.
 * null without arrival data.
 */
export function airGuardLine(st, air, need = null, depot = false, pending = false) {
  const a = air?.arrive;
  if (!a) return null;
  const n = airGuards(st);
  // POLISH (QA 17.12., Kohlental after W10: the line jumped from „… kommen mit 68 von 68 HP an“ to the goal): while the
  // need is measured the line says so.
  if (pending) return `${t('Luftschutz {n}', { n })} · ${t('Ziel rechnet …')}`;
  const guard = need > n ? t('Luftschutz {n} von ≈{m}', { n, m: need }) : t('Luftschutz {n}', { n });
  // QA-SOFORT 17.12. (Kohlental W11 without a depot at the line): the goal and its price – „Depot + 3 Armbrüste ≈ 190 Gold“.
  if (depot && need > n) {
    const type = counterTower(st, air.type);
    const k = need - n;
    const towers = k > 1 ? CONFIG.breach.plural[type] ?? CONFIG.buildings[type].name : CONFIG.buildings[type].name;
    const cost = buildCost(st, 'depot') + k * buildCost(st, type);
    return `${guard} · ${t('Depot + {k} {towers} ≈ {cost} Gold', { k, towers: low(towers), cost })}`;
  }
  const enemies = CONFIG.enemies[air.type].plural ?? CONFIG.enemies[air.type].name;
  return `${guard} · ${t('{enemies} kommen mit {hp} von {max} HP an', { enemies, hp: a.hp, max: a.max })}`;
}

/**
 * QA-Spaß 17.12. (Kohlental W11, Punkt 2: „Hält die Welle, verschwindet die Luftschutz-Zeile. Ich sehe meinen Lohn
 * nicht.“): a wave that holds and brings air enemies keeps the line – „✓ Luftschutz 3 · Flieger fallen vor dem Tor“.
 * Only on maps without flak, as the need (src/airneed.js); null without air enemies in the next wave or without guards.
 */
export function airHeldLine(st) {
  if (CONFIG.buildings.flak.maps.includes(st.mapId)) return null;
  let top = null;
  for (const g of waveGroups(st.wave + 1, st)) if (CONFIG.enemies[g.type].air && (!top || g.count > top.count)) top = g;
  const n = top ? airGuards(st) : 0;
  if (!n) return null;
  const e = CONFIG.enemies[top.type];
  return `✓ ${t('Luftschutz {n}', { n })} · ${t('{enemies} fallen vor dem Tor', { enemies: e.plural ?? e.name })}`;
}

/**
 * POLISH (QA 17.12., Kohlental W10 with 89 gold: after the depot „Armbrust ›“ led to „Nicht genug Gold (50 benötigt)“):
 * the button word of a build the gold does not pay yet names the gap – „Armbrust › · fehlt 10 Gold“ (poor: grey).
 */
export function buildGo(st, type) {
  const name = CONFIG.buildings[type].short ?? CONFIG.buildings[type].name;
  const short = buildCost(st, type) - st.gold;
  return short > 0 ? { go: t('{name} › · fehlt {n} Gold', { name, n: Math.ceil(short) }), poor: true } : { go: `${name} ›` };
}

/** QA-SOFORT 17.12.: the button of a crossbow whose bolt chain is still missing – „Kette + Armbrust ›“ (chain price + tower). */
export function chainGo(st, chainCost) {
  const name = CONFIG.buildings.crossbow.short ?? CONFIG.buildings.crossbow.name;
  const short = chainCost + buildCost(st, 'crossbow') - st.gold;
  return short > 0 ? { go: t('Kette + {name} › · fehlt {n} Gold', { name, n: Math.ceil(short) }), poor: true } : { go: t('Kette + {name} ›', { name }) };
}

/** „Flieger brechen durch · Flakwerk braucht Eisen“ – flyers are the cause and the works of the flak lacks an input. */
export function starveWord(air, starve) {
  return `${airName(air)} · ${t('{maker} braucht {good}', { maker: CONFIG.buildings[starve.maker].name, good: low(CONFIG.goods[starve.good]?.name ?? starve.good) })}`; // POLISH 15.12.: „needs iron“
}

/** The ammo of the tower that counters the flyers of `air` (flak: shrapnel), or null. */
function airAmmo(st, air) {
  return CONFIG.buildings[counterTower(st, air.type)]?.tower?.ammo ?? null;
}

/**
 * deps: fc (forecast run state, `fc.shown`), cover (map watch, `cover.shown`), advise() (build steps on this
 * difficulty), crossbowFix(), duelAdvice(), slowStep(st, f), goldPreview(f), checkedNow(), callForecast() (the price of calling
 * now, forecastrun.js; null while it runs), callPending() (true while that price is first measured), airNeed() (the guards that hold the air, src/airneed.js; null unknown).
 * Returns supplyPreview(st) – the preview's supply line for the next wave, or null.
 */
export function createSupplyPreview({ fc, cover, advise, crossbowFix, duelAdvice, slowStep, goldPreview, checkedNow, callForecast, callPending = () => false, airNeed = () => null }) {
  /** QA 04.12.: the cause text when the chain of `good` has a worked-out or unlinked maker, else null. */
  const brokenMemo = { key: '', text: null, pole: null };
  function brokenChain(st, good) {
    let empty = 0;
    for (const b of st.buildings) if (b.status === 'depleted') empty++;
    const key = `${st.mapId}|${good}|${st.netRev}|${st.buildings.length}|${empty}`;
    if (brokenMemo.key !== key) {
      const link = missingLink(st, good);
      brokenMemo.key = key;
      brokenMemo.text = link && (link.depleted || link.offline) ? linkAdvice(link).text : null;
      // QA-Spaß 15.12. (Gletscher W17): a worked-out field on a map with poles – „Zeigen ›“ leads to the next free pole.
      brokenMemo.pole = link?.depleted ? poleToShow(st) : null;
    }
    return brokenMemo.text;
  }

  /**
   * The crossbow tile of „Armbrust ›“ (trialSpot; route: only that front) and the bolt chain it still needs (chainPlan:
   * steps and price, null when bolts reach the network or the chain cannot be planned), cached per network.
   */
  const spotMemo = { key: '', spot: null, chain: null };
  function pathSpot(st, route = null) {
    const key = `${st.mapId}|${st.netRev}|${st.buildings.length}|${route}`;
    if (spotMemo.key !== key) {
      const spot = isUnlocked(st, 'crossbow') ? trialSpot(st, 'crossbow', route) : null;
      const plan = spot ? chainPlan(st, 'crossbow', spot) : null;
      Object.assign(spotMemo, { key, spot, chain: plan?.steps.length && !plan.reason ? plan : null });
    }
    return spotMemo;
  }

  /** POLISH 1: „Bolzen fehlen nur 10 % der Zeit“ – the dry share of a forecast whose cause is the firepower. */
  function dryNote(f) {
    const good = f.demand?.good ?? f.ammo;
    const name = good && CONFIG.goods[good] ? CONFIG.goods[good].name : t('Munition');
    return t('{good}: nur {n} % der Zeit leer', { good: name, n: f.lost ?? 1 });
  }

  /** QA-Spaß 15.12.: the line „Erz fehlt: Das Feld ist leer …“ is a button to the next free pole (map `trail`). */
  function supplyPreview(st) {
    const out = preview(st);
    // QA-Spaß 16.12. (Gletscher W20: „10 von 16 ♥ · Flak ›“ stood 1–4 s after the flak was built – „I nearly set a fifth
    // flak“): while a change of the player is measured, the old head stays grey with „rechnet neu …“, no advice, no button.
    // QA 17.12. (Gletscher W10): the same while the call price is still measured – „✓ hält“ without „jetzt −4 ♥“ read as safe.
    if (out?.forecast && (fc.shownKey !== fc.key || callPending())) return { forecast: true, pending: true, ok: false, level: 'calc', text: out.text, keep: out.keep, cause: t('rechnet neu …'), hint: null, show: false, go: null };
    if (out?.hint && out.hint === brokenMemo.text && brokenMemo.pole) Object.assign(out, { pole: brokenMemo.pole, show: true, go: null });
    return out;
  }

  function preview(st) {
    // QA 2026-12-02: the forecast of the next wave comes first; the last wave is the fallback while it runs.
    const f = fc.shown && fc.shown.wave === st.wave + 1 ? fc.shown : null;
    // UX-Pass U4 (CEO 2026-12-03): on Normal and Eisern the preview names problem and place, no build step.
    const tell = advise();
    if (f) {
      let sstep = f.ok || !tell ? null : supplyStep(st, f);
      // QA 07.12. (Kohlental W14): a production step the trial proved useless gives way to the next step.
      if (sstep?.kind === 'chain' && sstep.fix) sstep = slowStep(st, f) ?? sstep;
      // SL-042: a fire step that saves more lives than more ammo comes first; the supply step moves behind „Details“.
      const fire = f.ok || !tell ? null : duelAdvice();
      // QA 04.12. (Ausgeschöpft W8): a broken chain (field worked out, maker outside the network) is named on every
      // difficulty – it is the cause, not a build advice („Holz fehlt: Das Feld ist leer. …“).
      const broken = f.ok || tell || !f.demand ? null : brokenChain(st, f.demand.good);
      // QA-SOFORT 16.12. (Gletscher W20/W21): when calling now costs more, the condition „… wenn du die Bauphase abwartest“
      // stands first (`cond`). POLISH (QA 16.12., Eisenkessel W12: „✓ hält“ with the condition, but no „jetzt ✗“ on the
      // call button): without that contrast the line is noise – also on a holding and a green forecast.
      const now = f.fatal ? null : callForecast?.();
      const cond = now && (now.fatal || now.lives > (f.lives ?? 0)) ? FORECAST_OK_HINT : undefined;
      const hint = f.ok ? null : fire ?? sstep?.text ?? broken ?? null;
      // QA 2026-12-02 (Eisenkessel W10): demand against production as a bar, the build advice as a light part.
      // POLISH 1.1: idle gold that holds the wave as upgrades is the one advice (goldPreview).
      const gold = f.lives > 0 ? goldPreview(f) : null;
      const need = needBar(f.demand, sstep?.kind === 'chain' && !fire && !gold ? sstep.gain : 0);
      if (need) need.level = barLevel(f);
      // QA 2026-12-02 (Kohlental W6/W7): green only when the wave costs no life; else red with cause and step.
      if (f.lives > 0) {
        // CEO 2026-12-02: only a step the trial proved better (undefined while it runs, null: no single build helps).
        // POLISH 1.1 (CEO 03.12., Kohlental W10): with the gold plan the build step moves behind „Details“.
        const step = gold ? undefined : tell ? checkedNow() : undefined;
        // POLISH 1 „Was fehlt?“: the defeat window's rule (sim/breach.js ammoIsCause) – a little dry time with
        // strong enemies is „Türme zu schwach“ here as there, with the dry share as a note.
        const ammo = forecastAmmoCause(st, f);
        // QA 07.12. (Frostsee W8): towers that stand the whole wave empty are the cause in front, at their maker
        // („Flak leer – Flakwerk bekommt zu wenig Eisen“), whatever the share of the other towers.
        const empty = f.ok ? null : emptyLine(f.empty);
        const powerFirst = !f.ok && !ammo && !empty;
        // POLISH (QA 15.12., Gletscher W20: „Bolzen: nur 11 % der Zeit leer“ over a red bar): ammo is not the cause – grey bar.
        if (powerFirst && need) need.level = 'calm';
        // QA 08.12. (Vorposten W12): hits that bounce off name the armour, as the defeat window does (armorCause).
        const weak = f.armor && !cover.shown?.low ? armorWord(f.armor) : cover.shown?.low ? t('Reichweite fehlt') : t('Türme zu schwach');
        const cause = powerFirst ? `${weak} · ${dryNote(f)}`
          : livesCause(f, step, !!cover.shown?.low, step === 'chain' ? crossbowFix() : null);
        // Clean-Pass 2026-12-03 (Art, Kohlental W12): head, bar and one advice. With an ammo shortage the advice is the
        // supply step; the empty share („Türme 16 % der Zeit leer“) moves behind „Details“.
        const step2 = gold && !f.ok && hint ? ` · ${hint}` : '';
        // QA-SOFORT 14.12. (Eisgang W25, Normal: „Prognose: Niederlage“ – no reason, no way): without an advice line in
        // front (Normal and Eisern name no build step) the cause stands in front, as in the defeat window.
        const front = f.ok || powerFirst || !!empty || (!gold && !hint);
        // HUD-Entwurf (CEO 09.12.): the lives left as a bar under the head (share 0..1), like the ammo bar of a tower.
        const out = { ok: false, short: ammo, armor: powerFirst && !cover.shown?.low ? weak : null, lives: f.lives, loss: lossText(f), level: 'low', text: forecastHead(f, st.lives), keep: st.lives > 0 ? Math.max(0, st.lives - f.lives) / st.lives : 0,
          cause: front ? cause : null, detail: front ? null : fire && !gold ? `${cause} · ${sstep.text}` : `${cause}${step2}`, hint: f.ok || gold ? null : hint,
          need, show: !f.ok && !!f.list?.length, forecast: true, fire: !!fire && !gold, go: goLabel(st, fire || gold ? null : sstep), gold };
        // QA 08.12. (Hafenfestung W18): a storm that costs the lives at its gate is the cause in front („Sturm am Nordtor: 36
        // Schildträger“); the supply cause moves behind „Details“.
        if (f.storm) Object.assign(out, { storm: f.storm, cause: stormLine(f.storm), detail: out.cause ?? out.detail });
        // QA 09.12. (Polarnacht W25): a boss that falls near the gate and whose brood runs through is the cause in front
        // („Dampfkoloss fällt zu spät: 12 Schwärme laufen durch“), with the heavy-hit tiers as the advice.
        else if (f.brood) Object.assign(out, { brood: f.brood, short: false, armor: null, cause: broodLine(f.brood), detail: out.cause ?? out.detail, hint: out.gold ? null : broodAct(f.brood) });
        // QA-SOFORT 15.12. (Gletscher W20): flyers cost most lives – the head names them and their counter, as the
        // defeat window does (breach.js airCause); no crossbow advice beside it. QA-SOFORT 15.12. (W20, v0.358.0): no ammo
        // bar either – „Bolzen/min 300 von 1.108“ under „baue Flak“ was a second recipe.
        // QA-SOFORT 16.12. (Gletscher W20, after „Mine ›“ and one „Flak ›“): flyers cost 13 of 13 ♥, but the short grenades
        // of the mortars took the head („Granaten fehlen“). A foundry made enough grenades and still lost 11 ♥; two more
        // flak hold. A shortage of another good than the flak's stays behind „Details“.
        // Kohlental (QA-Spaß 16.12.): flyers that cost every lost life are the cause, even with full ammo (f.ok) and when
        // bolts bounce off beetles – they flew past the towers.
        else if (f.air && (powerFirst || f.ok || (ammo && !empty && f.demand?.good !== airAmmo(st, f.air))) && (!f.armor || f.air.lives >= f.lives) && !cover.shown?.low) {
          Object.assign(out, { air: f.air, armor: null, cause: airWord(st, f.air), detail: out.cause ?? out.detail, hint: null, fire: false, go: null, need: null });
          // QA-SOFORT 15.12. (Gletscher W20, v0.358.5): 7 flak stood empty – the works gets no iron. The line names the
          // works and its input, „Mine ›“ glides to a free tile for the root of the chain and chooses it (sim/airstarve.js).
          if (f.starve) Object.assign(out, { cause: starveWord(f.air, f.starve), show: true, pole: f.starve.spot ? { ...f.starve.spot, field: true } : null,
            ...(f.starve.spot ? buildGo(st, f.starve.root) : { go: null }) });
          // QA-Spaß 15.12. (Gletscher W20, „Zeigen ›“ at „baue Flak“ only moved the map): „Flak ›“ chooses the flak and
          // pins it on the free tile that covers the most open air route (main.js onSupplyTap → placement.js airSpot).
          else {
            const tw = counterTower(st, f.air.type);
            // POLISH (QA 17.12., Kohlental W11): no network tile reaches the line – the button names what it picks, „Depot ›“.
            const first = airNeed()?.depot ? 'depot' : tw;
            if (airTower(st, CONFIG.buildings[tw]) && isUnlocked(st, tw)) Object.assign(out, { show: true, pole: { tower: tw, air: true, field: true }, ...buildGo(st, first) });
          }
          // QA-Spaß 16.12. (Kohlental W11: „18 von 20 ♥ · Flieger brechen durch“ before and after a crossbow at the line):
          // every guard moves a number – „Luftschutz 1 von ≈3 · Flieger kommen mit 44 von 68 HP an“.
          if (!f.starve) { const an = airNeed(); out.guard = airGuardLine(st, f.air, an?.need, an?.depot, an?.pending); }
          // QA-Spaß 16.12. (Gletscher W20: „Flak ›“ and beside it „Dein Gold kann die Welle halten · Baue aus oder baue
          // neu“ – two advices, one without a target): the button is the one advice.
          if (out.pole) out.gold = null;
        }
        // QA-SOFORT 17.12. (Rostfluss W2 without a tower: „Munition reicht“): no tower stands – that is the cause.
        // QA-SOFORT 17.12. (Rostfluss W1, v0.368.7: „Ich weiß nicht, wo ich bauen soll“): „Armbrust ›“ pins a crossbow on
        // the free network tile that reaches the most path (sim/trial.js trialSpot), as „Armbrust ›“ at the air line does.
        const noTower = !f.demand && !st.buildings.some((b) => CONFIG.buildings[b.type].tower);
        if (noTower) Object.assign(out, { noTower: true, cause: t('Kein Turm am Pfad · jeder Gegner kostet ♥'), detail: null, hint: null, need: null, gold: null });
        // QA-SOFORT 17.12. (Kohlental W1, v0.369.1: after „Armbrust ›“ stood „✗ Reichweite fehlt · −4 ♥“ without a button, and
        // the crossbow was empty in W2): in the first waves (coverEarly) the button stays while the reach is low and points
        // to the weakest front (cover.route); without bolts in the network it builds the chain first – „Kette + Armbrust ›“.
        const low = cover.shown?.low && !out.go && !out.pole && st.wave + 1 <= CONFIG.preview.coverEarly.untilWave;
        if (noTower || low) {
          const { spot, chain } = pathSpot(st, noTower ? null : cover.shown.route);
          if (spot) Object.assign(out, { show: true, gold: null, pole: { ...spot, tower: 'crossbow', field: true, pin: true, chain: !!chain, route: noTower ? null : cover.shown.route },
            ...(chain ? chainGo(st, chain.cost) : buildGo(st, 'crossbow')) });
        }
        if (cond) out.cond = cond; // QA-SOFORT 16.12. (Gletscher W20: „14 von 16 ♥ bleiben“ beside „jetzt ✗ Niederlage“)
        return out;
      }
      // QA 07.12. (Kohlental W10–W13, „Prognose: 4 % leer“ and a rat without effect): a wave that costs no life holds.
      // The head says so in ♥ terms; the dry share is the one small line, and no build step is offered.
      const holds = holdsView(f);
      // QA-SOFORT 16.12. (Gletscher W21: „✓ hält“ beside „jetzt ✗ Niederlage“): the condition first, then the dry share.
      const guard = airHeldLine(st) ?? undefined;
      if (holds) return { ok: true, short: false, level: null, text: holds.text, keep: 1, cond, cause: holds.cause, guard, hint: null, need: null, show: false, forecast: true, go: null };
      // Art 2026-12-03 (Rostfluss W12): „1 % leer“ is amber, red only from CONFIG.preview.forecastLowShare.
      return { ok: f.ok, short: !f.ok, level: forecastLevel(f), text: forecastLine(f), cond: f.ok ? cond : undefined, guard, hint, need, show: !f.ok && !!f.list?.length, forecast: true, go: goLabel(st, fire ? null : sstep) };
    }
    // QA 08.12. (Eisenkessel W14): the forecast of the new build phase still runs – say so, not the last wave's line.
    if (forecastable(st)) return { pending: true, ok: false, short: false, level: 'wait', text: t('Prognose rechnet …'), hint: null, show: false };
    const c = supplyCheck(st);
    if (!c) return null;
    // QA 2026-12-01: severity (share of fire time, red/orange) and the one measured best step, not three options.
    const step = c.ok || !tell ? null : supplyStep(st, c);
    const hint = c.ok ? t('kein Turm stand leer') : step?.text ?? null;
    return { ok: c.ok, level: c.level ?? null, text: supplyLine(c), hint, show: !c.ok && !!c.list?.length, go: goLabel(st, step) };
  }

  /** Erstspieler-Pass (CEO 2026-12-03): the button word of the preview advice – where a tap leads (stepTarget). */
  function goLabel(st, step) {
    return step ? stepTarget(st, step).label : null;
  }

  return supplyPreview;
}
