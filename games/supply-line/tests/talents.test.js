// Kommandant mit Talentbaum (v1.1, VISION §0.3, CEO-Freigabe 2026-12-02): stars give talent points, a match copies
// the talents at its start into state.talents, and every node changes the rules it names (before / after).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement, buildingAt } from '../src/sim/buildings.js';
import { netRadius, getNetwork, def } from '../src/sim/network.js';
import { refillTokens, send, stepCarriers, stepProduction } from '../src/sim/logistics.js';
import { recipeTime, capOf } from '../src/sim/tech.js';
import { spawnEnemy, damageEnemy, stepTowers } from '../src/sim/combat.js';
import { towerRange, nextTier } from '../src/sim/towers.js';
import { migrate } from '../src/sim/migrate.js';
import {
  talentPoints, validTalents, spentPoints, nodeState, toggleTalent, buildCost,
} from '../src/sim/talents.js';
import { playBot, PASSIVE } from './helpers.js';
import { NORTH_E, PASSIVE_E } from './bots-eisen.js';

const C = CONFIG.commander;
const ALL = Object.fromEntries(Object.keys(C.nodes).map((id) => [id, true]));

/** A classic Kohlental match with the given talents (classic: every building without learning stages). */
function match(talents = null) {
  return createState(1, 'kohlental', 'normal', 'classic', talents);
}
/** Builds type on the first free tile in the network (rows top-down). */
function buildAny(s, type) {
  s.gold += 1000;
  for (let r = 0; r < s.world.rows; r++) {
    for (let c = 0; c < s.world.cols; c++) {
      if (!checkPlacement(s, type, c, r).ok) continue;
      const res = applyAction(s, { type: 'build', building: type, col: c, row: r });
      assert.ok(res.ok, res.reason);
      return buildingAt(s, c, r);
    }
  }
  throw new Error(`kein Platz für ${type}`);
}
const hq = (s) => s.buildings.find((b) => b.type === 'hq');

test('Baum: 3 Äste mit je 5 Knoten, Kosten 1-2-2-3-4 (36 TP für alles)', () => {
  assert.equal(C.branches.length, 3);
  for (const br of C.branches) {
    assert.equal(br.nodes.length, 5);
    for (const id of br.nodes) assert.ok(C.nodes[id]?.name && C.nodes[id]?.desc, id);
  }
  assert.equal(spentPoints(ALL), 36);
});

test('Talentpunkte: 1 Stern = 1 TP über alle Karten und Schwierigkeiten', () => {
  const stars = {
    kohlental: { normal: { win: true, lives: true, challenge: true }, iron: { win: true, lives: false, challenge: false } },
    messingkueste: { easy: { win: true, lives: true, challenge: false } },
    unknownMap: { normal: { win: true, lives: true, challenge: true } },
  };
  assert.equal(talentPoints(stars), 6);
  assert.equal(talentPoints(null), 0);
});

test('Knoten brauchen den Knoten darüber; zu wenige TP sperren; Rückgabe nimmt die Knoten darunter mit', () => {
  let sel = {};
  assert.equal(nodeState(sel, 3, 'wideNet'), 'locked');
  assert.equal(nodeState(sel, 0, 'quickCarriers'), 'poor');
  sel = toggleTalent(sel, 3, 'quickCarriers');
  sel = toggleTalent(sel, 3, 'wideNet');
  assert.deepEqual(sel, { quickCarriers: true, wideNet: true });
  assert.equal(nodeState(sel, 3, 'fullTowers'), 'poor');
  assert.equal(nodeState(sel, 3, 'drill'), 'poor', '3 TP sind verteilt');
  sel = toggleTalent(sel, 3, 'quickCarriers');
  assert.deepEqual(sel, {}, 'ohne den oberen Knoten fällt der Ast');
  // validTalents: gaps and too many points are cleaned (fewer stars after a reset of the meta save)
  assert.deepEqual(validTalents({ quickCarriers: true, fullTowers: true, drill: true }, 9), { quickCarriers: true, drill: true });
  assert.equal(spentPoints(validTalents(ALL, 10)) <= 10, true);
});

test('Partie kopiert die Talente beim Start; unbekannte Knoten fallen weg; ohne Talente keine Änderung', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign', { startGold: true, nonsense: true });
  assert.deepEqual(s.talents, { startGold: true });
  assert.equal(s.gold, createState(1, 'kohlental', 'normal', 'campaign').gold + C.nodes.startGold.gold);
  assert.deepEqual(createState(1).talents, {});
});

test('Alter Spielstand (v18) bekommt leere Talente', () => {
  const old = JSON.parse(JSON.stringify(createState(3)));
  old.saveVersion = 18;
  delete old.talents;
  const s = migrate(old);
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.deepEqual(s.talents, {});
});

test('Logistik: Flinke Träger, Weites Netz, Großer Umschlag, Feldbahn', () => {
  // Flinke Träger
  const run = (t) => { const s = match(t); s.carriers.push({ id: 99, good: 'bolts', to: -1, pts: [0, 0, 100, 0], len: 100, d: 0 }); stepCarriers(s, 1); return s.carriers[0].d; };
  assert.ok(Math.abs(run({ quickCarriers: true }) / run() - C.nodes.quickCarriers.carrierSpeed) < 1e-9);
  // Weites Netz
  assert.equal(netRadius(match({ wideNet: true }), hq(match())) - netRadius(match(), hq(match())), C.nodes.wideNet.radius);
  // Großer Umschlag: one second of throughput, 25 % more
  const tokens = (t) => { const s = match(t); hq(s).tokens = 0; refillTokens(s, 10); return hq(s).tokens; };
  assert.ok(Math.abs(tokens({ bigHub: true }) / tokens() - C.nodes.bigHub.throughput) < 1e-9);
  // Feldbahn: a unit uses 1/carry of a token; depots cost 20 % more
  const used = (t) => {
    const s = match(t);
    const b = buildAny(s, 'crossbow');
    const h = hq(s);
    h.store.bolts = 5;
    const before = h.tokens;
    assert.ok(send(s, h, b, 'bolts'));
    return before - h.tokens;
  };
  assert.equal(used(), 1);
  assert.equal(used({ fieldRail: true }), 1 / C.nodes.fieldRail.carry);
  assert.equal(buildCost(match({ fieldRail: true }), 'depot'), Math.round(CONFIG.buildings.depot.cost * 1.2));
});

test('Logistik: Volle Türme – ein neuer Turm startet mit vollem Lager', () => {
  const plain = buildAny(match(), 'crossbow');
  const s = match({ fullTowers: true });
  const full = buildAny(s, 'crossbow');
  assert.equal(plain.input.bolts, 0);
  assert.equal(full.input.bolts, capOf(s, full, 'bolts'));
});

test('Industrie: Startkapital, Gute Werkzeuge, Günstige Rohstoffe, Feldlabor, Voller Rückbau', () => {
  assert.equal(match({ startGold: true }).gold - match().gold, 40);
  // Gute Werkzeuge: factories, not the lab
  const s0 = match(); const s1 = match({ goodTools: true });
  const saw0 = buildAny(s0, 'sawmill'); const saw1 = buildAny(s1, 'sawmill');
  assert.ok(Math.abs(recipeTime(s0, saw0) / recipeTime(s1, saw1) - 1.1) < 1e-9);
  assert.equal(recipeTime(s1, buildAny(s1, 'lab')), recipeTime(s0, buildAny(s0, 'lab')));
  // Günstige Rohstoffe: the build costs less gold, and the action takes that price
  const r = match({ cheapRaw: true });
  assert.equal(buildCost(r, 'sawmill'), Math.round(CONFIG.buildings.sawmill.cost * 0.85));
  assert.equal(buildCost(r, 'boltshop'), CONFIG.buildings.boltshop.cost, 'Fabriken kosten gleich');
  r.gold = 500;
  const free = (() => { for (let y = 0; y < r.world.rows; y++) for (let x = 0; x < r.world.cols; x++) if (checkPlacement(r, 'sawmill', x, y).ok) return [x, y]; })();
  applyAction(r, { type: 'build', building: 'sawmill', col: free[0], row: free[1] });
  assert.equal(r.gold, 500 - buildCost(r, 'sawmill'));
  // Feldlabor: 20 % more FP from the same input
  const fp = (t) => {
    const s = match(t);
    const lab = buildAny(s, 'lab');
    lab.input.bolts = 1;
    for (let i = 0; i < 40; i++) stepProduction(s, 0.1);
    return s.fp;
  };
  assert.ok(fp() > 0);
  assert.ok(Math.abs(fp({ fieldLab: true }) / fp() - 1.2) < 1e-9);
  // Voller Rückbau
  const refund = (t) => { const s = match(t); const b = buildAny(s, 'sawmill'); return applyAction(s, { type: 'demolish', id: b.id }).refund; };
  assert.equal(refund(), Math.floor(CONFIG.buildings.sawmill.cost * 0.7));
  assert.equal(refund({ fullRefund: true }), CONFIG.buildings.sawmill.cost);
});

test('Feuerkraft: Drill, Größere Magazine, Scharfe Augen, Günstiger Ausbau', () => {
  // Drill: 5 % more damage from towers
  const hit = (t) => {
    const s = match(t);
    const b = buildAny(s, 'crossbow');
    spawnEnemy(s, 'runner', 10);
    const e = s.enemies[0];
    const hp = e.hp;
    damageEnemy(s, e, 10, b);
    return hp - e.hp;
  };
  assert.ok(Math.abs(hit({ drill: true }) / hit() - 1.05) < 1e-9);
  // Größere Magazine
  const s0 = match(); const s1 = match({ bigMags: true, sharpEyes: true, cheapUpgrade: true });
  const b0 = buildAny(s0, 'crossbow'); const b1 = buildAny(s1, 'crossbow');
  assert.equal(capOf(s1, b1, 'bolts'), Math.round(def('crossbow').inCap.bolts * 1.25));
  // Scharfe Augen
  assert.ok(Math.abs(towerRange(s1, b1) - towerRange(s0, b0) - 0.3) < 1e-9);
  // Günstiger Ausbau: shown price and paid price
  const price = nextTier(b1, 0, s1).cost;
  assert.equal(price, Math.round(nextTier(b0, 0, s0).cost * 0.9));
  s1.gold = 1000;
  assert.ok(applyAction(s1, { type: 'upgradeTower', id: b1.id, path: 0 }).ok);
  assert.equal(s1.gold, 1000 - price);
});

test('Feuerkraft: Ersatzmagazin – ein leerer Turm schießt einmal je Welle 5 Schuss ohne Nachschub', () => {
  const shots = (t) => {
    const s = match(t);
    const b = buildAny(s, 'crossbow');
    hq(s).store.bolts = 0;
    b.input.bolts = 0;
    assert.ok(applyAction(s, { type: 'startWave' }).ok);
    s.spawnQueue = [];
    for (let i = 0; i < 12; i++) spawnEnemy(s, 'runner', 50, 0.5 + i * 0.4);
    // put every enemy into range of the tower (positions along the path near it)
    for (let k = 0; k < 600; k++) {
      const c = { x: b.col + 0.5, y: b.row + 0.5 };
      for (const e of s.enemies) { e.x = c.x + 1; e.y = c.y; }
      stepTowers(s, 1 / 30);
    }
    return { shots: b.shots, ammo: b.input.bolts };
  };
  assert.equal(shots().shots, 0);
  const spare = shots({ spareMag: true });
  assert.equal(spare.shots, C.nodes.spareMag.shots);
  assert.equal(spare.ammo, 0, 'kein Bolzen verbraucht');
});

test('Talente ersetzen den Nachschub nicht: Mit allen 36 TP verlieren passive und halbe Verteidigungen weiter', () => {
  const p = playBot(PASSIVE, { rules: 'campaign', talents: ALL });
  assert.equal(p.phase, 'lost');
  assert.ok(p.wave <= 5, `passiv verliert Kohlental erst in Welle ${p.wave}`);
  const pe = playBot(PASSIVE_E, { mapId: 'eisenkessel', rules: 'campaign', talents: ALL });
  assert.equal(pe.phase, 'lost');
  assert.ok(pe.wave <= 5, `passiv verliert Eisenkessel erst in Welle ${pe.wave}`);
  // only the north front defended: the south gate still breaks with every talent
  assert.equal(playBot(NORTH_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, talents: ALL }).phase, 'lost');
});
