// Code-Umbau (Code-Atlas, Scheibe 6): the forecast run of the wave preview – the next wave on copies of the state,
// stepped in slices each frame: forecast (fc), build trial (tr), duel of supply and fire (duel), gold plan (gp).
// Moved from main.js unchanged; host = { state, titleOpen, advise, coverAdvice, crossbowFix, steerTrial, jump }.
import { CONFIG } from './config.js';
import { t, low } from './i18n.js';
import { forecastable, forecastKey, forecastStart, forecastStep, forecastResult, fireStep, callRange, steadyJoin } from './sim/forecast.js';
import { trialStep, trialSteps, trialStart, trialStepJob, trialResult, trialBetter, duelFireSteps, duelBetter, firePrice, goldPlanStart, goldPlanBetter, goldPlanTrim, goldPlanTrimNext, goldPlanTrimTake } from './sim/trial.js';
import { ammoBalance, forecastNext, starveBalance, rootBalance } from './sim/supply.js';
import { forecastAmmoCause } from './sim/breach.js';
import { supplyStep } from './netplan.js';
import { fireFirst, goldPlanView, finaleView, finaleUpLine, finaleBusy } from './wavebar.js';
import { airNeedStart, airNeedStep } from './airneed.js';
import { counterTower } from './sim/stats.js';
import { airTower } from './airview.js';
import { finaleWave, marchStart, marchStep, marchResult, marchBetter, finalePlan, finaleAmmo, finaleSupply } from './sim/finale.js';

export function createForecastRun(host) {
  /**
   * CEO 2026-12-02: the build step the preview wants to advise before the next wave, or null (green forecast, or the
   * supply comes first). The reach advice of „In Reichweite“ first, else the firepower step of a forecast with lost
   * lives; a crossbow the bolts cannot feed becomes 'chain' (factories first).
   */
  function wantedStep() {
    const state = host.state();
    const f = nextForecast();
    if (!f || !host.advise()) return null; // UX-Pass U4: Normal and Eisern get no build step (no trial needed)
    if (f.ok && !(f.lives > 0)) return null; // green: no tower advice
    if (!f.ok && (f.lives > 0 || f.level === 'low')) return null; // 'first': supply before towers
    let st = trialStep(host.coverAdvice()) ? host.coverAdvice() : f.lives > 0 ? fireStep(state) : null;
    if (st === 'crossbow' && host.crossbowFix()) st = 'chain';
    return st;
  }

  // CEO 2026-12-02: trial of the build advice – the next wave on a copy with the advised build (sim/trial.js), stepped in
  // slices after the forecast. steps: what is still to try; verdict: the first better step, null, or undefined (runs).
  const tr = { key: '', base: null, steps: [], job: null, verdict: undefined };
  function updateTrial(budgetMs) {
    const state = host.state();
    const f = nextForecast();
    const want = f ? wantedStep() : null;
    const key = want ? `${fc.key}|${want}|${host.crossbowFix()?.cost ?? ''}` : '';
    if (key !== tr.key) Object.assign(tr, { key, base: null, steps: [], job: null, verdict: undefined });
    if (!want) return;
    if (tr.base !== f && !tr.job && !tr.steps.length) {
      // a new forecast (stocks refreshed): try again; the old verdict stays shown until the new one is there
      tr.base = f;
      tr.steps = trialSteps(want);
    }
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      if (!tr.job) {
        if (!tr.steps.length) return;
        const st = tr.steps.shift();
        tr.job = trialStart(state, st, st === 'chain' ? host.crossbowFix() : null);
        if (!tr.job) { if (!tr.steps.length) tr.verdict = null; continue; }
      }
      if (!trialStepJob(tr.job, CONFIG.forecast.sliceTicks)) continue;
      const ok = trialBetter(tr.base, trialResult(tr.job));
      const st = tr.job.step;
      tr.job = null;
      if (ok) { tr.verdict = st; tr.steps = []; return; }
      if (!tr.steps.length) tr.verdict = null;
    }
  }

  /** CEO 2026-12-02: the checked build step (see tr), undefined while the trial runs. */
  function checkedNow() {
    return wantedStep() ? tr.verdict : null;
  }

  /**
   * QA 2026-12-02 (Kohlental W4): the build hint and the wave preview say the same about the supply. The per-minute
   * balance is a long-term estimate; with a forecast of the next wave that shows no empty tower the hint is amber
   * „knapp“ (stocks carry the next wave), red „zu wenig“ only when the forecast shows empty towers.
   */
  function toolBalance(type) {
    const state = host.state();
    const f = fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown : null;
    // QA-SOFORT 15.12. (Gletscher W20): the root of a starving air works („Mine ›“) shows the works' ammo.
    const root = f?.starve?.root === type ? f.starve : null;
    const bal = root ? rootBalance(ammoBalance(state, type, f.needs, Object.keys(CONFIG.buildings[root.maker].recipe.out)[0]), root)
      : ammoBalance(state, type, f?.needs);
    if (!bal) return null;
    bal.gold = Math.floor(state.gold); // the fix line says when its price is more than the gold
    if (f) { bal.next = forecastNext(f); bal.nextWave = f.wave; }
    // QA-SOFORT 15.12. (Gletscher W20: „Schrapnell reicht“, then 7 flak stood empty): when the works of this ammo gets
    // too little of an input, the bar counts what it really made in the forecast, not what its recipe could make.
    // QA-SOFORT 17.12. (Nordlager W4: „Schrapnell reicht“, the flak stood 52 s empty): towers of this type empty in the
    // forecast, their works short of an input – the bar counts what it really made, as for a starving air works.
    const dry = f?.empty?.type === type && f.empty.good ? { maker: f.empty.maker, good: f.empty.good, made: f.empty.made ?? 0 } : null;
    return starveBalance(bal, f?.starve ?? dry);
  }

  /** SL-041: the forecast of the next wave, or null while it runs. */
  function nextForecast() {
    const state = host.state();
    return fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown : null;
  }

  // QA 2026-12-02 (Kupferschlucht W3): the preview forecasts the next wave instead of only reporting the last one.
  // The job plays the wave on a copy of the state in slices (at most forecast.frameMs per frame); a change of
  // buildings, upgrades or research starts a new run, the stocks refresh every refreshSeconds.
  // QA-Spaß 16.12. (Gletscher W20: the old „10 von 16 ♥ · Flak ›“ stood 1–4 s after the build, „I nearly set a fifth
  // flak“): shownKey = the key the shown forecast was made for; while it differs from key, a player's change is measured.
  // QA-SOFORT 16.12. (Kohlental W8, Eisenkessel W13): rounds = the results of the same key and wave; shown is their range
// (sim/forecast.js steadyJoin), so a close wave does not flip with each stock refresh. round counts finished rounds.
const fc = { job: null, key: '', jobKey: '', shownKey: '', of: null, check: 0, next: 0, shown: null, last: null, base: null, ref: null, rounds: [], round: 0 };
  function updateForecast(now) {
    const state = host.state();
    const F = CONFIG.forecast;
    if (host.titleOpen() || !forecastable(state)) { fc.job = null; fc.shown = null; fc.base = null; fc.of = state; fc.key = ''; return; }
    if (now >= fc.check) {
      fc.check = now + F.checkSeconds;
      const key = forecastKey(state);
      if (fc.of !== state || key !== fc.key || (!fc.job && now >= fc.next)) {
        if (fc.of !== state) fc.shown = null;
        // Ernte 07.12.: a change by the player is measured against the last forecast before it (chained builds: the first).
        // QA 07.12.: after a noisy drop the next change is measured from the better forecast before it (fc.ref).
        if (fc.of === state && key !== fc.key && fc.shown && !fc.base) fc.base = fc.ref?.wave === fc.shown.wave ? fc.ref : fc.shown;
        if (fc.of !== state) { fc.base = null; fc.ref = null; }
        fc.of = state; fc.key = key;
        fc.job = forecastStart(state);
        fc.jobKey = key;
        fc.next = now + F.refreshSeconds;
      }
    }
    const t0 = performance.now();
    if (fc.job) {
      while (!forecastStep(fc.job, F.sliceTicks) && performance.now() - t0 < F.frameMs);
      if (fc.job.done) {
        const raw = forecastResult(state, fc.job);
        const same = !!fc.shown && fc.shownKey === fc.jobKey && fc.shown.wave === raw?.wave;
        if (!same) fc.rounds = [];
        fc.shown = raw ? steadyJoin(fc.rounds, raw, CONFIG.forecast.steadyRounds, same ? fc.shown : null) : null;
        fc.job = null; fc.shownKey = fc.jobKey; fc.round++;
        if (fc.base) {
          const noise = host.jump(fc.base, fc.shown, now); // main.js: the pop „+5 ♥“ (forecastjump.js)
          fc.ref = noise ? fc.base : null;
          fc.base = null;
        }
        // QA 2026-12-02 (Kohlental W13): the demand stays for the defeat in that wave (fc.shown is cleared in the wave).
        // QA-SOFORT 14.12. (Eisgang W26): the ammo of the empty towers the preview named – the defeat names the same.
        if (fc.shown) fc.last = { of: state, wave: fc.shown.wave, needs: fc.shown.needs ?? null, good: fc.shown.lives > 0 ? CONFIG.buildings[fc.shown.empty?.type]?.tower?.ammo ?? null : null };
      }
    }
    if (!fc.job) updateCallNow(F.frameMs - (performance.now() - t0)); // QA-SOFORT 14.12.: the call button's „jetzt“
    // CEO 2026-12-02: the trial of the build advice gets what is left of the frame budget.
    if (!fc.job) updateTrial(F.frameMs - (performance.now() - t0));
    if (!fc.job) updateAirNeed(F.frameMs - (performance.now() - t0)); // QA-SOFORT 17.12.: „Luftschutz 0 von ≈3“
    if (!fc.job) updateDuel(F.frameMs - (performance.now() - t0)); // SL-042
    if (!fc.job) host.steerTrial(F.frameMs - (performance.now() - t0)); // CEO 06.12.: ★ question (Frostsee)
    if (!fc.job) updateGoldPlan(F.frameMs - (performance.now() - t0)); // POLISH 1.1: idle gold as upgrades
    if (!fc.job) updateFinale(F.frameMs - (performance.now() - t0)); // SL-Lead 12.12.: Ausblick aufs Finale
  }

  // QA-SOFORT 14.12. (Frostsee), 15.12. (Vorposten): the forecast waits out the build phase (sim/forecast.js); copies call
  // the wave now and a little later (CONFIG.forecast.callLeads) – the call button names what calling now costs, as a
  // range on a close wave („jetzt ✗ 0 bis −12 ♥“, sim/forecast.js callRange). Runs after each forecast.
  // QA-Spaß 16.12. (Gletscher W20: „✓ hält“ beside the old „jetzt ✗ −7 bis −8 ♥“): key = the forecast key of shown; the
  // price of a stock refresh stays until the new one is there, the price before a player's change does not.
  // QA-SOFORT 16.12.: one round of call-now copies per forecast round; the button shows the range of the last rounds.
  const cn = { round: -1, jobs: [], res: [], rounds: [], shown: null, key: '', jobKey: '' };
  function updateCallNow(budgetMs) {
    const state = host.state();
    if (!fc.shown) { Object.assign(cn, { round: -1, jobs: [], res: [], rounds: [], shown: null, key: '' }); return; }
    if (cn.round !== fc.round) {
      const jobs = CONFIG.forecast.callLeads.map((lead) => forecastStart(state, { realOnly: true, now: true, lead })).filter(Boolean);
      Object.assign(cn, { round: fc.round, jobs, res: [], jobKey: fc.key });
    }
    const t0 = performance.now();
    while (cn.jobs.length && performance.now() - t0 < budgetMs) {
      if (!forecastStep(cn.jobs[0], CONFIG.forecast.sliceTicks)) continue;
      cn.res.push(forecastResult(state, cn.jobs.shift()));
      if (cn.jobs.length) continue;
      const r = callRange(cn.res);
      const same = !!cn.shown && cn.key === cn.jobKey && cn.shown.wave === r?.wave;
      if (!same) cn.rounds = [];
      cn.shown = r ? steadyJoin(cn.rounds, r, CONFIG.forecast.steadyRounds, same ? cn.shown : null) : null;
      cn.key = cn.jobKey;
    }
  }

  /** The forecast of calling the next wave now (the call button's price), from the call-now copies; null while a change is measured. */
  function callForecast() {
    const f = nextForecast();
    if (!f) return f;
    return cn.key === fc.key && cn.shown?.wave === f.wave ? cn.shown : null; // the last range stays while the next round runs
  }

  /**
   * QA 17.12. (Gletscher W10 after „Weiterspielen“: the folded preview said „✓ hält“ for ≈ 2 s, then „✓ hält, wenn du
   * wartest“ and „jetzt −4 bis −6 ♥“ – „whoever looks early reads ‚hält‘ and calls“): true while the first call price of
   * the shown forecast is still measured. A defeat needs no price; a round without call copies is not pending.
   */
  function callPending() {
    const f = nextForecast();
    return !!f && !f.fatal && cn.key !== fc.key && (cn.round !== fc.round || cn.jobs.length > 0);
  }

  // SL-Lead 12.12. (QA-Spaß Nordlager): the marches of sim/finale.js – base, then (with lost ♥) every wave called early, full ammo (then the supply fix, when full
  // ammo turns it) and one gold plan per CONFIG.finale.paths – stepped in slices after all other trials. shown: the last finished outlook of this wave
  // (stays while a new one runs after a build).
  const fin = { key: '', of: null, todo: [], job: null, cur: null, shown: null };
  function updateFinale(budgetMs) {
    const state = host.state();
    const wave = finaleWave(state);
    const key = wave ? `${forecastKey(state)}|${Math.floor(state.gold / CONFIG.finale.goldStep)}` : '';
    if (fin.of !== state || (fin.shown && fin.shown.at !== state.wave)) fin.shown = null;
    if (key !== fin.key || fin.of !== state) {
      Object.assign(fin, { key, of: state, todo: key ? ['base'] : [], job: null, cur: key ? { at: state.wave, wave, base: null, early: null, full: null, supply: null, plan: null, paths: {} } : null });
    }
    if (!key) return;
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      if (!fin.job) {
        const what = fin.todo.shift();
        if (what === undefined) return;
        if (what === 'base') fin.job = { what, job: marchStart(state) };
        else if (what === 'early') fin.job = { what, job: marchStart(state, state, false, true) };
        else if (what === 'full') fin.job = { what, job: marchStart(state, state, true) };
        else if (what === 'supply') {
          // QA-SOFORT 13.12.: full ammo turned the march – does the supply fix of the defeat window turn it, too?
          const sup = finaleSupply(state, fin.cur.base?.empty);
          if (!sup?.s) {
            fin.cur.supply = sup ? { fix: sup.fix, good: sup.good, field: sup.field, res: null } : null; // no free field: nothing to march
            if (!fin.todo.length) fin.shown = fin.cur;
            continue;
          }
          fin.job = { what, plan: sup, job: marchStart(sup.s, state) };
        } else {
          const plan = finalePlan(state, what);
          if (!plan) { if (!fin.todo.length) fin.shown = fin.cur; continue; }
          fin.job = { what, plan, job: marchStart(plan.s, state) };
        }
      }
      if (!marchStep(fin.job.job, CONFIG.forecast.sliceTicks)) continue;
      const res = marchResult(state, fin.job.job);
      const { what, plan } = fin.job;
      fin.job = null;
      if (what === 'base') {
        fin.cur.base = res;
        if (res && !(res.won && res.lives === 0)) fin.todo.push('early', 'full', ...CONFIG.finale.paths);
      } else if (what === 'early') fin.cur.early = res;
      else if (what === 'full') {
        fin.cur.full = res;
        if (finaleAmmo(fin.cur.base, res)) fin.todo.unshift('supply');
      } else if (what === 'supply') fin.cur.supply = res ? { fix: plan.fix, good: plan.good, res } : null;
      else {
        if (res) fin.cur.paths[what] = res; // QA-SOFORT 14.12.: the verdict under „für alle“ (finaleUpLine)
        if (res && marchBetter(fin.cur.plan?.res ?? fin.cur.base, res)) fin.cur.plan = { plan, path: what, res };
      }
      if (!fin.todo.length) fin.shown = fin.cur;
    }
  }

  /** SL-Lead 12.12.: the chip „Finale (Welle 25): …“ of the preview (wavebar.js finaleView) or null. */
  function finalePreview(advice = host.advise()) {
    const state = host.state();
    const v = fin.shown && fin.of === state && fin.shown.at === state.wave ? finaleView(fin.shown, advice) : null;
    return v && fin.cur !== fin.shown ? finaleBusy(v) : v; // POLISH (QA 12.12.): a build is measured again
  }

  /** QA-SOFORT 14.12.: the finale with today's gold on this tower path ({ text, won }, wavebar.js finaleUpLine) or null. */
  function finaleFor(path, tower) {
    const state = host.state();
    return fin.shown && fin.of === state && fin.shown.at === state.wave && fin.cur === fin.shown ? finaleUpLine(fin.shown, path, tower) : null;
  }

  // POLISH 1.1 (CEO 03.12., Kohlental W10): a forecast with lost lives and idle gold – the next wave on copies with the
  // gold spent on upgrades (sim/trial.js, one copy per CONFIG.goldPlan.modes), stepped in slices after the other trials.
  // best: the better { plan, res } so far; shown: the result of the last finished round (stays while a new one runs).
  // QA 17.12. (Kohlental W5): trim – after the modes the best plan shrinks to the fewest upgrades that do as well.
  const gp = { key: '', base: null, modes: [], job: null, best: null, trim: null, shown: null };
  function updateGoldPlan(budgetMs) {
    const state = host.state();
    const f = nextForecast();
    const key = f && f.lives > 0 ? fc.key : '';
    if (key !== gp.key) Object.assign(gp, { key, base: null, modes: [], job: null, best: null, trim: null, shown: null });
    if (!key) return;
    if (gp.base !== f && !gp.job && !gp.modes.length && !gp.trim) {
      gp.base = f;
      gp.best = null;
      gp.modes = [...CONFIG.goldPlan.modes];
    }
    const done = () => { gp.shown = { base: f, g: gp.trim ? gp.trim.g : gp.best }; gp.trim = null; };
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      if (!gp.job) {
        if (gp.trim) {
          const n = goldPlanTrimNext(gp.trim);
          if (n == null) { done(); return; }
          gp.job = goldPlanStart(state, gp.trim.mode, f.needs, n);
          if (gp.job) gp.job.cap = n;
          else goldPlanTrimTake(gp.trim, n, null);
          continue;
        }
        if (!gp.modes.length) return;
        gp.job = goldPlanStart(state, gp.modes.shift(), f.needs); // QA-SOFORT 17.12.: plans that build size their chain by it
        if (!gp.job && !gp.modes.length) { gp.trim = goldPlanTrim(gp.best); if (!gp.trim) done(); }
        continue;
      }
      if (!trialStepJob(gp.job, CONFIG.forecast.sliceTicks)) continue;
      const g = { plan: gp.job.plan, res: trialResult(gp.job) };
      const cap = gp.job.cap;
      gp.job = null;
      if (gp.trim) { goldPlanTrimTake(gp.trim, cap, g); continue; }
      if (goldPlanBetter(gp.best, g)) gp.best = g;
      if (!gp.modes.length) { gp.trim = goldPlanTrim(gp.best); if (!gp.trim) done(); }
    }
  }

  // QA-SOFORT 17.12. (Kohlental W10 → W11): the guards that hold the next wave against air enemies (src/airneed.js), one
  // guard more per copy on the tiles „Armbrust ›“ picks. Only on maps without flak (there the crossbows are the guards)
  // and when air enemies cost lives. shown: { wave, need } of the last finished job – it stays while a build is measured.
  const an = { key: '', job: null, shown: null };
  function updateAirNeed(budgetMs) {
    const state = host.state();
    const f = nextForecast();
    const type = f?.air && !f.starve && !CONFIG.buildings.flak.maps.includes(state.mapId) ? counterTower(state, f.air.type) : null;
    const key = type && airTower(state, CONFIG.buildings[type]) ? fc.key : '';
    if (an.shown && an.shown.wave !== state.wave + 1) an.shown = null;
    if (key !== an.key) { an.key = key; an.job = key ? airNeedStart(state, type) : null; }
    const t0 = performance.now();
    while (an.job && performance.now() - t0 < budgetMs) {
      if (!airNeedStep(an.job, CONFIG.forecast.sliceTicks)) continue;
      an.shown = { wave: state.wave + 1, need: an.job.need, depot: an.job.depot };
      an.job = null;
    }
  }

  /**
   * QA-SOFORT 17.12.: { need, depot } – the guards that hold the next wave against air enemies (need null: unknown, or none
   * of 6 more hold), depot: they need the depot at the line first. null while unknown.
   */
  function airNeed() {
    if (an.shown) return { need: an.shown.need, depot: an.shown.depot };
    return an.job ? { need: null, depot: an.job.depot, pending: true } : null; // POLISH (QA 17.12.): measured, no goal yet
  }

  /** POLISH 1.1: the gold plan chip of the preview ({ id, text, note }) or null. */
  function goldPreview(f, advice = host.advise()) {
    if (!gp.shown || gp.shown.base.wave !== f.wave) return null;
    return goldPlanView(f, gp.shown.g, advice);
  }

  /**
   * QA 2026-12-02 (Rostfluss W12): demand of the next wave with full supply ({ bolts: 281 }) from the forecast, or null
   * while it runs. Build hint, upgrade card and wave preview use this one number.
   */
  function forecastNeeds() {
    const state = host.state();
    return fc.shown && fc.shown.wave === state.wave + 1 ? fc.shown.needs ?? null : null;
  }

  /** Supply line of the wave preview: { ok, text } or null before the first wave. */
  /** QA 2026-12-03: does the forecast of the next wave cost lives? (false while it runs) */
  function forecastLoss(st) {
    return !!(fc.shown && fc.shown.wave === st.wave + 1 && fc.shown.lives > 0);
  }
  /** QA 07.12.: the guided tip „Deinen Türmen fehlt Munition“ only when the forecast loses lives for lack of ammo. */
  function ammoLoss() {
    const state = host.state();
    const f = nextForecast();
    return !!f && f.lives > 0 && forecastAmmoCause(state, f);
  }

  // SL-042 (QA 2026-12-03, Kupferschlucht W8–9): too little ammo and the wave costs lives. The trial runs the supply
  // step ('supply', the factories of the fix) and then the fire steps (duelFireSteps). verdict: the fire step that saves
  // more lives (undefined while it runs, null: the supply step stays the advice).
  const duel = { key: '', base: null, steps: [], job: null, supply: null, verdict: undefined, price: null };
  const duelMemo = { key: null, f: null, fix: null };
  function duelFix() {
    const state = host.state();
    const f = nextForecast();
    if (!f || f.ok || !(f.lives > 0) || !host.advise()) return null; // UX-Pass U4: no duel without a build step
    // supplyStep sizes the fix (fixFor); once per forecast and network, not every frame.
    const key = `${fc.key}|${state.netRev}|${state.buildings.length}`;
    if (duelMemo.key !== key || duelMemo.f !== f) {
      const sstep = supplyStep(state, f);
      Object.assign(duelMemo, { key, f, fix: sstep?.kind === 'chain' && sstep.fix ? sstep.fix : null });
    }
    return duelMemo.fix;
  }
  function updateDuel(budgetMs) {
    const state = host.state();
    const f = nextForecast();
    const fix = duelFix();
    const key = fix ? `${fc.key}|${fix.types.join()}|${fix.counts.join()}` : '';
    if (key !== duel.key) Object.assign(duel, { key, base: null, steps: [], job: null, supply: null, verdict: undefined, price: null });
    if (!fix) return;
    if (duel.base !== f && !duel.job && !duel.steps.length) {
      duel.base = f;
      duel.supply = null;
      duel.steps = ['supply', ...duelFireSteps(state, f.wave)];
    }
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      if (!duel.job) {
        if (!duel.steps.length) return;
        const st = duel.steps.shift();
        duel.job = trialStart(state, st, st === 'supply' ? fix : null);
        if (!duel.job) { if (st !== 'supply' && !duel.steps.length) duel.verdict = null; continue; }
      }
      if (!trialStepJob(duel.job, CONFIG.forecast.sliceTicks)) continue;
      const res = trialResult(duel.job);
      const st = duel.job.step;
      const copy = duel.job.s;
      duel.job = null;
      if (st === 'supply') {
        duel.supply = res;
        const k = trialKey(fix);
        // ammo: with the factories the towers still run dry (the way is slow); else the towers are too weak.
        if (res) {
          Object.assign(supplyTrial, { key: k, useless: !trialBetter(duel.base, res), ammo: forecastAmmoCause(copy, res),
            step: supplyTrial.key === k ? supplyTrial.step : null });
        }
        continue;
      }
      if (duelBetter(duel.base, duel.supply, res)) { duel.verdict = st; duel.price = firePrice(state, st); duel.steps = []; return; }
      if (!duel.steps.length) duel.verdict = null;
    }
  }
  /** SL-042: the fire step to show before the supply step, with its price text, or null. */
  /**
   * QA 07.12. (Kohlental W14 Boss: „+2 Sägewerke, +1 Werkstatt“, built, still „Niederlage“, no new advice): the trial of
   * the supply step ran and saves no life. Then the preview names the next step (supplyStep without the production).
   */
  function slowStep(st, f) {
    const fix = duelFix();
    // The verdict holds while wave, network and fix stay the same – the forecast refreshes in the build phase, the
    // advice does not flip back to the factories while the next trial runs.
    if (!fix || supplyTrial.key !== trialKey(fix) || !supplyTrial.useless) return null;
    if (!supplyTrial.step) {
      const good = f.demand?.good ?? f.ammo;
      const name = good && CONFIG.goods[good] ? low(CONFIG.goods[good].name) : t('Munition');
      // With the factories the towers had their ammo and still lost lives: the towers are too weak (as the defeat says).
      const s = supplyTrial.ammo ? supplyStep(st, f, { chain: false }) : { kind: 'power', text: t('Türme zu schwach') };
      if (!s) return null;
      supplyTrial.step = { ...s, text: t('Mehr {good} allein rettet kein ♥ · {step}', { good: name, step: s.text }) };
    }
    return supplyTrial.step;
  }
  const supplyTrial = { key: null, useless: false, ammo: false, step: null }; // QA 07.12.: the last verdict of the supply trial
  function trialKey(fix) {
    const state = host.state();
    return `${state.wave}|${state.netRev}|${state.buildings.length}|${fix.types.join()}|${fix.counts.join()}`;
  }
  function duelAdvice() {
    if (!duelFix() || !duel.verdict) return null;
    return fireFirst(duel.verdict, duel.price);
  }

  return { fc, gp, duel, airNeed, updateForecast, nextForecast, callForecast, callPending, forecastNeeds, forecastLoss, ammoLoss, toolBalance, wantedStep, checkedNow, goldPreview, finalePreview, finaleFor, duelFix, duelAdvice, slowStep };
}
