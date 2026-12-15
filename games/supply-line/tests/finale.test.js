// SL-Lead 12.12. (QA-Spaß Nordlager 5/10): Ausblick aufs Finale – the preview plays every wave up to the last one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { finaleWave, finaleRun, marchBetter, rawGoods } from '../src/sim/finale.js';
import { goldPlanState } from '../src/sim/trial.js';
import { waveCount } from '../src/sim/waves.js';
import { finaleView, finaleUpLine, scopedHead } from '../src/wavebar.js';
import { playBot } from './helpers.js';
import { EAST_N, STAY_N } from './bots-nord.js';
import { ACID_S } from './bots-salz.js';
import { MAIN_A } from './bots-ausg.js';
import { EN } from '../src/lang/en.js';

// The research line of the Nordlager lesson: Meisterstufe researched, never bought (tierCap 2), state after wave 22.
// Der letzte Wald (14.12.): the view tests below keep the forest of 12.12. (40 per tile; now 30), where the camp forest
// runs dry during the march – the rule „Feld leer → umziehen“ needs that moment. `forest` sets it for one state.
const FOREST = CONFIG.maps.nordlager.deplete;
const OLD_WOOD = Math.round((FOREST.forest * 40) / 30);
function nordAt(wave, plan = EAST_N, wood = FOREST.forest) {
  const now = FOREST.forest;
  FOREST.forest = wood;
  let snap = null;
  try {
    playBot(plan, { mapId: 'nordlager', rules: 'campaign', spend: true, retire: true, tierCap: 2, seed: 1, untilWave: wave,
      onWave: (s) => { if (s.wave === wave) snap = JSON.parse(JSON.stringify(s)); } });
  } finally { FOREST.forest = now; }
  return snap;
}

test('Finale: the outlook shows only on probe maps, from `ahead` waves before the end until the last wave is next', () => {
  const s = nordAt(CONFIG.finale.ahead); // any build-phase state of Nordlager
  const last = waveCount(s);
  for (const [wave, want] of [[last - CONFIG.finale.ahead - 1, null], [last - CONFIG.finale.ahead, last], [last - 2, last], [last - 1, null]]) {
    assert.equal(finaleWave({ ...s, wave }), want, `wave ${wave}`);
  }
  assert.equal(finaleWave({ ...s, wave: last - 3, phase: 'wave' }), null, 'not during a wave');
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(finaleWave({ ...k, wave: waveCount(k) - 3, phase: 'build' }), null, 'Kohlental is no probe map');
});

test('Finale Nordlager W22: waited out the bolts run out in wave 25 (forest dry), called early it holds; today\'s gold as Sprengkraft and Zünder holds', (t) => {
  const now = FOREST.forest;
  FOREST.forest = OLD_WOOD; // the march below runs on the forest of 12.12. as well
  t.after(() => { FOREST.forest = now; });
  const s = nordAt(22, STAY_N, OLD_WOOD);
  assert.ok(s.tech.masterwork, 'Meisterstufe researched');
  const r = finaleRun(s);
  assert.equal(r.wave, 25);
  assert.equal(r.base.won, false, 'build nothing more: the finale is lost');
  assert.equal(r.base.wave, 25);
  assert.equal(r.base.empty?.type, 'crossbow', 'the crossbows stand empty');
  assert.equal(r.full.won, true, 'full ammo holds: ammo is the cause');
  // The plan that holds is path 0 (heavy mortars and flak take the load off the bolts); Kadenz burns more bolts.
  assert.equal(r.plan?.path, 0);
  assert.equal(r.plan.res.won, true);
  // QA-SOFORT 12.12.: waves called early hold the same finale – the verdict is „knapp“, not „Niederlage“.
  assert.equal(r.early.won, true, 'every wave called early: the finale holds');
  assert.equal(r.base.empty.dry, 24, 'the forest at the outpost runs dry before wave 24');
  const v = finaleView(r, true);
  assert.equal(v.level, 'fair');
  assert.match(v.text, /^Finale \(Welle 25\): knapp$/);
  assert.match(v.tempo, /^Ohne Bau: Wellen früh rufen hält · −\d+ ♥ · abwarten Niederlage$/);
  assert.equal(v.sub, null, 'the tempo line replaces „wenn du nichts mehr baust“');
  assert.equal(v.cause, 'Armbrust leer – Feld mit Holz leer ab Welle 24');
  // QA-Spaß 13.12.: two ways with price and result – the dry field says „umziehen“, the gold plan names its towers.
  assert.equal(v.ways[0].kind, 'supply');
  assert.match(v.ways[0].text, /^Nachschub: Werke auf ein volles Feld mit Holz umziehen · volle Munition: hält/);
  assert.equal(v.ways[1].kind, 'plan');
  assert.match(v.ways[1].text, /^Ausbau: Sprengkraft ×2(?: an \d+ Türmen)?, Zünder ×2(?: an \d+ Türmen)?, Präzision.* \([\d.]+ Gold\) → hält ohne Verlust$/);
  assert.ok(v.id != null, 'with advice: a tap shows the first tower of the plan');
  const plain = finaleView(r, false);
  assert.equal(plain.id, null, 'Normal/Eisern: no tower to tap');
  assert.match(plain.ways[1].text, /^Ausbau: Sprengkraft ×2/);
});

// Der letzte Wald (14.12.): the camp forests were worked out before the outlook; no supply fix turns the march, but the
// big forest south of the bend is full – the supply way says „umziehen“ instead of only „volle Munition“.
test('Finale Nordlager W20 without the last forest: a worked-out field and a full one – the supply way is the move', () => {
  const s = nordAt(20, STAY_N);
  const r = finaleRun(s);
  assert.equal(r.base.won, false);
  assert.equal(r.base.empty?.good, 'wood');
  assert.equal(r.base.empty.move, true, 'a forest field is empty, another one is full');
  assert.equal(r.full.won, true);
  const v = finaleView(r, true);
  assert.match(v.ways[0].text, /^Nachschub: Werke auf ein volles Feld mit Holz umziehen · volle Munition: hält/);
});

test('Finale view: a finale that holds without loss is one green line', () => {
  const v = finaleView({ wave: 25, base: { won: true, wave: 25, lives: 0, empty: null }, full: null, plan: null });
  assert.equal(v.level, 'ok');
  assert.equal(v.cause, null);
  assert.deepEqual(v.ways, []);
  assert.match(v.text, /hält ohne Verlust/);
});

test('Finale: march order – won beats lost, a later defeat beats an earlier one, then fewer ♥', () => {
  const lost = (wave) => ({ won: false, wave, lives: 20 });
  const won = (lives) => ({ won: true, wave: 25, lives });
  assert.ok(marchBetter(lost(25), won(9)));
  assert.ok(marchBetter(lost(23), lost(25)));
  assert.ok(marchBetter(won(5), won(2)));
  assert.ok(!marchBetter(won(2), won(5)));
  assert.ok(!marchBetter(won(2), null));
});

test('Gold plan on one path: every upgrade takes that path', () => {
  const s = nordAt(22);
  for (const path of [0, 1]) {
    const p = goldPlanState(s, 'focus', path);
    assert.ok(p?.ups.length > 0, `path ${path}`);
    assert.ok(p.ups.every((u) => u.path === path), `path ${path}`);
  }
});

test('Finale view (QA-SOFORT 12.12.): lost without a dry field keeps „Niederlage“ and the full-ammo line; no tempo line when both ways agree', () => {
  const lost = { won: false, wave: 25, lives: 20, empty: { type: 'crossbow', n: 3, maker: 'boltshop', good: 'wood' } };
  const v = finaleView({ wave: 25, base: lost, early: { ...lost, wave: 24 }, full: { won: true, wave: 25, lives: 0 }, plan: null });
  assert.equal(v.level, 'low');
  assert.match(v.text, /Niederlage$/);
  assert.equal(v.tempo, null);
  assert.equal(v.sub, 'wenn du nichts mehr baust');
  assert.equal(v.cause, 'Armbrust leer – Bolzenwerkstatt bekommt zu wenig Holz');
  // QA-SOFORT 14.12.: „volle Munition“ names no build – never the green ✓.
  assert.deepEqual(v.ways, [{ kind: 'supply', text: 'Nachschub: volle Munition → hält ohne Verlust', best: false }]);
  const w = finaleView({ wave: 25, base: { won: true, wave: 25, lives: 4, empty: null }, early: { ...lost }, full: null, plan: null });
  assert.equal(w.level, 'fair');
  assert.match(w.text, /knapp$/);
  assert.match(w.tempo, /^Ohne Bau: abwarten hält · −4 ♥ · Wellen früh rufen Niederlage$/);
});

// Balance 13.12. („Karten mit Klippe zuerst“): no finale tips without a warning. The main bots keep building and win;
// the outlook answers „what if I stop now?“ – on both maps the towers run dry, full ammo holds.
function snapsOf(bot, opts, waves) {
  const out = {};
  playBot(bot, { rules: 'campaign', spend: true, seed: 1, untilWave: Math.max(...waves), ...opts,
    onWave: (s) => { if (waves.includes(s.wave) && s.phase === 'build') out[s.wave] = JSON.parse(JSON.stringify(s)); } });
  return out;
}

test('Finale Salzküste: after W19 building nothing more loses to the late beetles, after W21 it holds', () => {
  const s = snapsOf(ACID_S, { mapId: 'salzkueste', grow: true }, [19, 21]);
  const early = finaleRun(s[19]);
  assert.equal(early.wave, 24);
  assert.equal(early.base.won, false, 'W19: the finale is lost without more builds');
  assert.equal(early.full.won, true, 'full ammo holds: supply is the cause');
  // QA-SOFORT 13.12.: the supply fix of the defeat window was tried – it does not hold, so the line does not send the
  // player to the sawmills (it says what the fix gives and that it is not enough).
  assert.ok(early.supply?.fix.types.includes('sawmill'), 'W19: the supply fix was tried');
  assert.equal(early.supply.res.won, false, 'W19: more wood alone loses');
  const ev = finaleView(early, false);
  assert.match(ev.ways[0].text, /^Nachschub: \+\d+ Sägewerke.* \(\d+ Gold\) → Niederlage/);
  assert.ok(!ev.ways[0].best || ev.ways.length === 1, 'wood that does not hold is not the marked way when upgrades exist');
  const late = finaleRun(s[21]);
  assert.equal(late.base.won, true, 'W21: the network carries the finale');
  // W21: the same kind of fix holds the finale – then the line names it with its price and result.
  assert.equal(late.supply?.res.won, true);
  assert.ok(late.supply.res.lives < late.base.lives);
  assert.match(finaleView(late, false).ways[0].text, /^Nachschub: \+\d+ Sägewerke, \+\d+ Werkstätten \(\d+ Gold\) → hält/);
});

test('Finale view (QA-Spaß 13.12.): wood that does not hold vs. upgrades that help – both ways with price, the upgrades marked', () => {
  const lost = { won: false, wave: 23, lives: 20, empty: { type: 'crossbow', n: 9, maker: 'boltshop', good: 'wood' } };
  const fix = { types: ['sawmill', 'boltshop'], counts: [6, 3], cost: 315, gain: 450 };
  const plan = { plan: { ups: [{ id: 1, path: 0 }], cost: 90, s: { buildings: [{ id: 1, type: 'crossbow' }] } }, path: 0, res: { won: true, wave: 24, lives: 6 } };
  const r = { wave: 24, base: lost, early: lost, full: { won: true, wave: 24, lives: 0 }, supply: { fix, good: 'wood', res: { won: false, wave: 24, lives: 20 } }, plan };
  const v = finaleView(r, false);
  assert.equal(v.cause, 'Armbrust leer – Bolzenwerkstatt bekommt zu wenig Holz');
  assert.deepEqual(v.ways, [
    { kind: 'supply', text: 'Nachschub: +6 Sägewerke, +3 Werkstätten (315 Gold) → Niederlage', best: false },
    { kind: 'plan', text: 'Ausbau: Präzision (90 Gold) → hält · −6 ♥', best: true }]);
  // Without a plan no way holds: no mark, and the cause adds that the towers are too weak.
  const alone = finaleView({ ...r, plan: null });
  assert.equal(alone.ways[0].best, false);
  assert.equal(alone.cause, 'Armbrust leer – Bolzenwerkstatt bekommt zu wenig Holz · Türme zu schwach für Welle 23');
  const holds = finaleView({ ...r, supply: { fix, good: 'wood', res: { won: true, wave: 24, lives: 2 } } });
  assert.deepEqual(holds.ways.map((w) => w.best), [true, false], 'wood −2 ♥ beats upgrades −6 ♥');
  // Many upgrades on many towers: „Präzision ×24 an 12 Türmen“ (QA: „24 Ausbauten an Türmen, die mir niemand nennt“).
  const many = { ups: [], cost: 1300, s: { buildings: [] } };
  for (let i = 0; i < 12; i++) { many.s.buildings.push({ id: i, type: 'crossbow' }); many.ups.push({ id: i, path: 0 }, { id: i, path: 0 }); }
  assert.match(finaleView({ ...r, plan: { ...plan, plan: many } }).ways[1].text, /^Ausbau: Präzision ×24 an 12 Türmen \(1\.300 Gold\)/);
});

test('Finale view (QA-Spaß 13.12.): beside a finale line the forecast head names its scope', () => {
  assert.equal(scopedHead('Prognose: ✓ hält'), 'Diese Welle: ✓ hält');
  assert.equal(scopedHead('Prognose: −3 ♥'), 'Diese Welle: −3 ♥');
  assert.equal(scopedHead('Welle 9'), 'Welle 9');
});

test('Finale Ausgeschöpft: after W17 the forest runs dry and the finale falls; full ammo holds', () => {
  const s = snapsOf(MAIN_A, { mapId: 'ausgeschoepft', spend: 'surplus', retire: true }, [17]);
  const r = finaleRun(s[17]);
  assert.equal(r.wave, 22);
  assert.equal(r.base.won, false);
  assert.equal(r.full.won, true);
  const v = finaleView(r, false);
  assert.match(v.cause, /Feld mit Holz leer ab Welle \d+$/);
  assert.match(v.ways[0].text, /^Nachschub: Werke auf ein volles Feld mit Holz umziehen · volle Munition: hält/);
});

// QA-SOFORT 14.12. (Ausgeschöpft W20, Englisch): „Gießerei bekommt zu wenig Eisen“, but the Ore field is empty – the
// field behind the missing good counts, the supply way names the move to a full Ore field (not only „volle Munition“).
test('Finale Ausgeschöpft W20: iron is short, the Ore field behind it is worked out – the supply way is the move to Ore', () => {
  assert.deepEqual([...rawGoods('iron')].sort(), ['coal', 'iron', 'ore']);
  const s = snapsOf(MAIN_A, { mapId: 'ausgeschoepft', spend: 'surplus', retire: true }, [20]);
  const r = finaleRun(s[20]);
  assert.equal(r.base.won, false);
  assert.equal(r.base.empty?.good, 'iron');
  assert.equal(r.base.empty.field, 'ore');
  const v = finaleView(r, false);
  assert.match(v.ways[0].text, /^Nachschub: Werke auf ein volles Feld mit Erz umziehen · volle Munition: hält/);
  assert.ok(!v.ways.some((w) => w.best && /^Nachschub: volle Munition/.test(w.text)));
});

// QA-SOFORT 14.12. (Salzküste W22): „Präzision für alle 15 · 900 Gold“ stood without a verdict while the finale line said
// „Ausbau → Niederlage“ – the button now names the finale with today's gold on its path, with the missing ammo.
test('Finale verdict under „für alle“: per path, with the missing ammo when full ammo would hold', () => {
  const lost = { won: false, wave: 23, lives: 20, empty: { type: 'crossbow', n: 9, maker: 'boltshop', good: 'wood' } };
  const r = { wave: 24, base: lost, full: { won: true, wave: 24, lives: 0 }, paths: { 0: { won: false, wave: 24, lives: 20 }, 1: { won: true, wave: 24, lives: 6 } } };
  assert.deepEqual(finaleUpLine(r, 0, 'crossbow'), { text: '→ Finale: Niederlage · zu wenig Bolzen', won: false, dry: 'Bolzen' });
  assert.deepEqual(finaleUpLine(r, 1, 'crossbow'), { text: '→ Finale: hält · −6 ♥', won: true, dry: null });
  // QA-Spaß 14.12.: the card's Wirkung says „nur mit Bolzen“ only on a tower that fires bolts.
  assert.deepEqual(finaleUpLine(r, 0, 'mortar'), { text: '→ Finale: Niederlage · zu wenig Bolzen', won: false, dry: null });
  assert.equal(finaleUpLine({ ...r, full: { ...lost } }, 0).text, '→ Finale: Niederlage', 'full ammo does not help: no ammo note');
  assert.equal(finaleUpLine(r, 2), null, 'path not measured');
  const quiet = { ...r, base: { ...lost, empty: null } };
  assert.equal(finaleUpLine(quiet, 0, 'mortar').text, '→ Finale: Niederlage · zu wenig Granaten', 'no empty tower named: the open tower');
  assert.equal(finaleUpLine(null, 0), null);
});

// POLISH (QA 12.12., Nordlager W20): after a purchase the old plan („Mit deinem Gold möglich …“) must not stay visible
// while the finale is measured again – the line turns grey, without ways and without the tower button.
test('finale line while measuring a build again: grey, no ways, no plan for spent gold', async () => {
  const { finaleBusy } = await import('../src/wavebar.js');
  const v = { level: 'low', text: 'Finale (Welle 25): Niederlage', sub: 'x', tempo: 'y', cause: 'z', ways: [{ kind: 'plan', text: 'p' }], id: 7 };
  const b = finaleBusy(v);
  assert.equal(b.level, 'calc');
  assert.equal(b.text, v.text, 'the old verdict stays as the head');
  assert.equal(b.sub, 'rechnet neu …');
  assert.deepEqual(b.ways, []);
  assert.equal(b.id, null);
  assert.equal(b.cause, null);
  assert.equal(finaleBusy(null), null);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/forecastrun.js', import.meta.url), 'utf8');
  assert.match(src, /fin\.cur !== fin\.shown \? finaleBusy\(v\)/, 'finalePreview uses it while a new outlook runs');
  assert.match(src, /fin\.cur === fin\.shown \? finaleUpLine/, 'the upgrade card line waits, too');
});

// Spaß-Tor „Feuer am Osttor“ = bleibt (CEO 14.12.) → QA idea (Polarnacht, Stufe 2: „Gold gespart, W22 an Bolzen verloren“):
// the finale outlook from W20. A player who saves from W19 on loses to the bolts, not to the brood; every forest in the
// network is taken, so the supply way is depots to a free forest.
test('Finale Polarnacht W20 (saved from W19): the bolts break the line, full ammo holds – the supply way is depots to a free forest', async () => {
  const { BRIDGE_P } = await import('./bots-polar.js');
  const { step } = await import('../src/sim/state.js');
  const { startWave } = await import('../src/sim/waves.js');
  assert.ok(CONFIG.finale.maps.includes('polarnacht'));
  const s = playBot(BRIDGE_P, { mapId: 'polarnacht', rules: 'campaign', spend: true, tierCap: 2, seed: 1, untilWave: 19 });
  while (!(s.wave === 20 && s.phase === 'build')) { if (s.phase === 'build') startWave(s, true); step(s, 1 / CONFIG.sim.tickRate); }
  const r = finaleRun(s);
  assert.equal(r.wave, 25);
  assert.equal(r.base.won, false, 'building nothing more loses');
  assert.ok(r.base.wave <= 23, `the line breaks before the brood (W${r.base.wave})`);
  assert.equal(r.full.won, true, 'full ammo holds');
  assert.equal(r.supply?.field, 'wood', 'no free forest in the network');
  assert.equal(r.supply.res, null);
  const v = finaleView(r);
  assert.equal(v.level, 'low');
  assert.match(v.ways[0].text, /^Nachschub: Depots zu einem freien Feld mit Holz, dort mehr Werke · volle Munition: hält/);
});

test('Finale view: no free field of the good – the supply way names depots to a free field and counts as a build', () => {
  const lost = { won: false, wave: 22, lives: 11, empty: null };
  const held = { won: true, wave: 25, lives: 6 };
  const v = finaleView({ wave: 25, base: lost, early: lost, full: held, supply: { fix: { types: ['sawmill'], counts: [6] }, good: 'bolts', field: 'wood', res: null }, plan: null });
  assert.deepEqual(v.ways, [{ kind: 'supply', text: 'Nachschub: Depots zu einem freien Feld mit Holz, dort mehr Werke · volle Munition: hält · −6 ♥', best: true }]);
  assert.match(EN.text['Nachschub: Depots zu einem freien Feld mit {good}, dort mehr Werke · volle Munition: {end}'], /depots to a free field/);
});

// QA-SOFORT 15.12. (Vorposten W20–W22: „Bolzen fehlen“ came one build phase before the end): the outlook from W17.
test('Finale Vorposten (LINK_V saved from W17): from W17 the outlook says the line falls; the supply way alone loses, upgrades hold', async () => {
  const { LINK_V } = await import('./bots-vor.js');
  const { step } = await import('../src/sim/state.js');
  const { startWave } = await import('../src/sim/waves.js');
  const s = playBot(LINK_V, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', untilWave: 17 });
  assert.equal(waveCount(s), 22);
  while (!(s.wave === 17 && s.phase === 'build')) { if (s.phase === 'build') startWave(s, true); step(s, 1 / CONFIG.sim.tickRate); }
  assert.equal(finaleWave(s), 22, 'the outlook shows from W17');
  while (!(s.wave === 19 && s.phase === 'build')) { if (s.phase === 'build') startWave(s, true); step(s, 1 / CONFIG.sim.tickRate); }
  const r = finaleRun(s);
  assert.equal(r.base.won, false, 'saving the gold loses');
  const v = finaleView(r);
  assert.equal(v.level, 'low');
  const supply = v.ways.find((w) => w.kind === 'supply');
  const plan = v.ways.find((w) => w.kind === 'plan');
  assert.match(supply?.text ?? '', /^Nachschub: .* → Niederlage$/, 'the supply way alone loses');
  assert.match(plan?.text ?? '', /^Ausbau: .* → hält/, 'the upgrades hold');
});
