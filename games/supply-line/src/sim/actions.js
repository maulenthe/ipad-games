// Every player intent goes through applyAction – UI never mutates state directly.
// Returns { ok: true } or { ok: false, reason: '<deutscher Text für den Spieler>' }.
import { CONFIG } from '../config.js';
import { t } from '../i18n.js';
import { checkPlacement, makeBuilding, buildingAt, prioAllowed } from './buildings.js';
import { def, getNetwork, linkKey } from './network.js';
import { startWave, continueEndless } from './waves.js';
import { research, checkDepotUpgrade, nextDepotStage, checkFactoryUpgrade, nextFactoryStage } from './tech.js';
import { upgradeTower, sameStage } from './towers.js';
import { isOver } from './state.js';
import { recordSpend } from './stats.js';
import { setMode } from './service.js';
import { stepChallenge } from './challenge.js';
import { buildCost } from './talents.js';
import { capOf } from './tech.js';
import { dropWays } from './ways.js';
import { strandedIds } from './thaw.js';
import { applySupply, useKit } from './front.js';
import { takeMilestone } from './milestones.js';
import { freezeNew } from './coldoil.js';
import { claimOrder, rollOrder } from './orders.js';
import { pressureOf } from './difficulty.js';

/** Refund for demolishing building b (70 % of everything invested, incl. upgrades). */
export function refundFor(b) {
  return Math.floor((b.invested ?? def(b.type).cost) * CONFIG.economy.refundRate);
}

/** Map 12 „Eisgang“: what giving up the cut-off bank brings – { n, refund } (n = 0: nothing to give up). */
export function abandonOffer(state) {
  const ids = strandedIds(state);
  let refund = 0;
  for (const b of state.buildings) if (ids.has(b.id)) refund += refundFor(b);
  return { n: ids.size, refund };
}

export function applyAction(state, action) {
  const r = runAction(state, action);
  if (r.ok) stepChallenge(state); // map challenge: a build or upgrade over the limit breaks it for good
  return r;
}

function runAction(state, action) {
  if (action.type === 'endless') {
    if (!continueEndless(state)) return { ok: false, reason: t('Endlos geht erst nach dem Sieg') };
    rollOrder(state); // Wellen-Aufträge: the first endless wave has its order too
    return { ok: true };
  }
  if (isOver(state) && action.type !== 'noop') return { ok: false, reason: t('Die Partie ist vorbei') };
  switch (action.type) {
    case 'build': {
      const { building, col, row } = action;
      const check = checkPlacement(state, building, col, row);
      if (!check.ok) return check;
      const cost = buildCost(state, building);
      if (state.gold < cost) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: cost }) };
      const kit = useKit(state, building); // SLC-022 Scheibe 3: free build from the start delivery (cost is 0 then)
      state.gold -= cost;
      recordSpend(state, building, cost);
      const b = makeBuilding(state, building, col, row);
      b.invested = cost; // a kit building refunds nothing
      freezeNew(state, b); // Probe „Feuer am Osttor“: a pump on frozen oil runs after some waves
      const tw = def(building).tower;
      if (tw && kit) b.input[tw.ammo] = capOf(state, b, tw.ammo); // kit towers come loaded
      state.buildings.push(b);
      state.netRev += 1;
      state.stats.built += 1;
      return { ok: true, id: b.id };
    }
    case 'demolish': {
      const b = action.id !== undefined
        ? state.buildings.find((x) => x.id === action.id)
        : buildingAt(state, action.col, action.row);
      if (!b) return { ok: false, reason: t('Hier steht nichts') };
      if (def(b.type).fixed) return { ok: false, reason: t('Das HQ kannst du nicht abreißen') };
      const refund = refundFor(b);
      state.gold += refund;
      state.buildings.splice(state.buildings.indexOf(b), 1);
      // SL-050: locks of its links go with the building.
      if (state.locks?.length) state.locks = state.locks.filter((k) => !k.split('-').includes(String(b.id)));
      dropWays(state, b.id); // SL-054: its ways go with it
      state.netRev += 1;
      return { ok: true, refund };
    }
    case 'abandon': {
      // QA 2026-12-05 (map 12 „Eisgang“): give up the bank the thaw cut off – every stranded building goes with refund.
      const ids = strandedIds(state);
      if (!ids.size) return { ok: false, reason: t('Kein Gebäude ist vom Netz abgeschnitten') };
      let refund = 0;
      for (const id of ids) {
        const r = runAction(state, { type: 'demolish', id });
        if (r.ok) refund += r.refund;
      }
      return { ok: true, refund, n: ids.size };
    }
    case 'startWave': {
      if (state.phase !== 'build') return { ok: false, reason: t('Die Welle läuft bereits') };
      const bonus = startWave(state, true);
      return bonus === false ? { ok: false, reason: t('Keine weitere Welle') } : { ok: true, bonus };
    }
    case 'research':
      return research(state, action.node);
    case 'upgradeDepot': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).depot) return { ok: false, reason: t('Nur für Depots und HQ') };
      const branch = action.branch ?? 0; // Probe „Depot mit Weiche“: the way at the first upgrade (0 Umschlag, 1 Lager)
      if (branch !== 0 && branch !== 1) return { ok: false, reason: t('Unbekannter Pfad') };
      const check = checkDepotUpgrade(state, b, branch);
      if (!check.ok) return check;
      const next = nextDepotStage(b, state, branch);
      state.gold -= next.cost;
      recordSpend(state, 'depot', next.cost);
      b.invested = (b.invested ?? 0) + next.cost;
      b.level = next.level;
      if (next.branch != null) b.branch = next.branch;
      state.netRev += 1; // radius changed
      // QA 09.12.: the free tower spots this land stage opened (main.js computes them before the purchase, netplan.js
      // stageGain) stay in the state – the save keeps them across a reload (netplan.js freshSpots).
      if (Array.isArray(action.spots) && action.spots.length) {
        state.landKept = { spots: action.spots.slice(0, CONFIG.landSpotMax).map(([c, r]) => [c | 0, r | 0]), wave: state.wave };
      }
      return { ok: true, level: b.level };
    }
    case 'upgradeFactory': { // Probe „Werk mit Weiche“: 0 Tempo, 1 Sparwerk – the first stage picks the way for good
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).recipe) return { ok: false, reason: t('Nur für Fabriken') };
      const branch = action.branch ?? 0;
      if (branch !== 0 && branch !== 1) return { ok: false, reason: t('Unbekannter Pfad') };
      const check = checkFactoryUpgrade(state, b, branch);
      if (!check.ok) return check;
      const next = nextFactoryStage(b, branch);
      state.gold -= next.cost;
      recordSpend(state, b.type, next.cost);
      b.invested = (b.invested ?? 0) + next.cost;
      b.level = next.level;
      b.branch = next.branch;
      return { ok: true, level: b.level };
    }
    case 'upgradeTower': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).tower) return { ok: false, reason: t('Nur für Türme') };
      if (action.path !== 0 && action.path !== 1) return { ok: false, reason: t('Unbekannter Pfad') };
      return upgradeTower(state, b, action.path);
    }
    case 'upgradeSame': { // QA-Spaß 13.12. (Klickorgie): every tower of the type at the same stage – as many as the gold pays
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).tower) return { ok: false, reason: t('Nur für Türme') };
      const same = sameStage(state, b, action.path);
      if (!same.ids.length) return upgradeTower(state, b, action.path); // the lock reason of the single upgrade
      if (!same.k) return { ok: false, reason: t('Nicht genug Gold ({n} benötigt)', { n: same.per }) };
      const ids = same.ids.slice(0, same.k);
      for (const id of ids) upgradeTower(state, state.buildings.find((x) => x.id === id), action.path);
      return { ok: true, ids };
    }
    case 'setTarget': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).tower) return { ok: false, reason: t('Nur für Türme') };
      if (!CONFIG.targetModes.includes(action.mode)) return { ok: false, reason: t('Unbekannter Zielmodus') };
      b.target = action.mode;
      return { ok: true };
    }
    case 'pressure': // Schwerer: a new match takes the pressure of its map and level (only at tick 0)
      if (state.tick !== 0) return { ok: false, reason: t('Nur beim Start') };
      state.pressure = pressureOf(state);
      return { ok: true, pressure: state.pressure };
    case 'claimOrder':
      return claimOrder(state); // Wellen-Aufträge: the reward of the order met in the last wave
    case 'milestone':
      return takeMilestone(state, action.id); // SLC-019
    case 'hold': {
      // Guided first match: stop or resume the build countdown (production keeps running).
      state.hold = !!action.on;
      return { ok: true };
    }
    case 'pauseLab': {
      // SL-018: a paused lab takes no goods and makes no research points; its stock stays.
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).lab) return { ok: false, reason: t('Nur für Labore') };
      b.paused = !!action.on;
      return { ok: true };
    }
    case 'setService': {
      // SL-014: Wartungshalle mode – "rapid" (Schnellfeuer) or "save" (Sparbetrieb).
      const b = state.buildings.find((x) => x.id === action.id);
      if (!b || !def(b.type).service) return { ok: false, reason: t('Nur für Wartungshallen') };
      return setMode(b, action.mode);
    }
    case 'setPriority': {
      const b = state.buildings.find((x) => x.id === action.id);
      if (!prioAllowed(state, b)) return { ok: false, reason: t('Nur für Türme') };
      b.prio = !!action.high;
      delete b.prioRun; // Probe „★ als Tausch“: a new ★ starts its count (sim/logistics.js notePrioRun)
      return { ok: true };
    }
    case 'setStore': {
      // Depot store on/off (Gesellschafter 07.12.): off – the depot takes no more goods, its stock still feeds towers.
      const b = state.buildings.find((x) => x.id === action.id);
      if (b?.type !== 'depot') return { ok: false, reason: t('Nur für Depots') };
      b.storeOn = !!action.on;
      state.netRev += 1;
      return { ok: true };
    }
    case 'lockLink':
      return lockLink(state, action.a, action.b, !!action.locked);
    case 'supply': {
      // SLC-022 Feldzug-Karte (probe): the start bonus from a won neighbour map, only at tick 0.
      return applySupply(state, action.from, action.stars);
    }
    default:
      return { ok: false, reason: t('Unbekannte Aktion: {type}', { type: action.type }) };
  }
}

/**
 * SL-050 (Gesellschafter 03.12.): lock or free the link between depots a and b (network view). A locked link
 * carries nothing, so the carriers take another way. A lock that would cut a depot off the HQ is refused.
 */
function lockLink(state, a, b, locked) {
  const key = linkKey(a, b);
  const link = getNetwork(state).links.find((l) => l.key === key);
  if (!link) return { ok: false, reason: t('Hier ist keine Verbindung') };
  state.locks ??= [];
  if (!locked) {
    state.locks = state.locks.filter((k) => k !== key);
    state.netRev += 1;
    return { ok: true };
  }
  if (state.locks.includes(key)) return { ok: true };
  const before = getNetwork(state).depots.length;
  state.locks.push(key);
  state.netRev += 1;
  if (getNetwork(state).depots.length < before) {
    state.locks.pop();
    state.netRev += 1;
    return { ok: false, reason: t('Das ist der einzige Weg – sonst fällt ein Depot aus dem Netz') };
  }
  return { ok: true };
}
