// SL-017: guided first match (steps as data, countdown hold, skipping ahead) and one-time context tips.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { stepAt, stepCount, stepDone, settle, initialProgress, focusOf, focusTaps, wantsHold, stepText } from '../src/tutorial.js';
import { bannerFor, tipCandidates, warning } from '../src/hints.js';
import { run } from './helpers.js';

const STEPS = CONFIG.tutorial.steps;

test('tutorial: 5–10 steps, ≤ 2 sentences of ≤ 20 words each, every step can end', () => {
  assert.ok(STEPS.length >= 5 && STEPS.length <= 10, `${STEPS.length} steps`);
  const ids = new Set();
  for (const s of STEPS) {
    assert.ok(!ids.has(s.id), `unique id ${s.id}`);
    ids.add(s.id);
    const sentences = s.text.split(/(?<=[.!?])\s+/).filter(Boolean);
    assert.ok(sentences.length <= 2, `${s.id}: ${sentences.length} sentences`);
    for (const x of sentences) assert.ok(x.split(/\s+/).length <= 20, `${s.id}: "${x}"`);
    const ends = [s.next, s.build, s.until?.wave, s.until?.cleared].filter((v) => v !== undefined);
    assert.equal(ends.length, 1, `${s.id} has exactly one way to end`);
    if (s.build) {
      assert.ok(CONFIG.buildings[s.build], `${s.id}: building ${s.build}`);
      assert.equal(s.tile.length, 4, `${s.id}: suggested tile block`);
    }
  }
  // Erstspieler-Pass 2026-12-03: sawmill, bolt workshop, two crossbows, wave, watch the wave (flow), depot, third crossbow.
  const order = ['sawmill', 'boltshop', 'crossbow', 'tower2', 'wave', 'flow', 'depot', 'tower3', 'done'].map((id) => STEPS.findIndex((s) => s.id === id));
  assert.ok(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1])), `order ${order}`);
  assert.ok(stepAt(stepCount() - 1).next, 'the last step ends with a button');
});

test('tutorial: playing the steps as asked works on the suggested fields and ends with 3 crossbows before wave 2', () => {
  const s = createState(3);
  let i = initialProgress(null, s);
  assert.equal(i, 0, 'a fresh match starts the tutorial');
  let guard = 0;
  while (i < stepCount() && guard++ < 50) {
    const st = stepAt(i);
    if (st.next) i += 1; // the player taps the button
    else if (st.build) {
      const [c, r] = st.tile;
      assert.ok(checkPlacement(s, st.build, c, r).ok, `${st.id}: suggested field ${c},${r} is free`);
      assert.ok(applyAction(s, { type: 'build', building: st.build, col: c, row: r }).ok, `${st.id}: affordable`);
      assert.ok(stepDone(st, s));
    } else if (st.until?.wave) {
      if (s.phase === 'build') applyAction(s, { type: 'startWave' });
      else run(s, 60);
    } else if (st.until?.cleared) run(s, 30); // the player watches the wave
    i = settle(i, s);
  }
  assert.equal(i, stepCount(), 'all steps done');
  assert.equal(s.wave, 1, 'the player calls wave 2 alone');
  assert.equal(s.buildings.filter((b) => b.type === 'crossbow').length, 3, 'QA 2026-12-03: the third crossbow is a build step');
  assert.ok(s.lives > 0, 'the tutorial defence holds the first waves');
});

test('tutorial (QA 2026-11-30): who follows the steps holds wave 1 without losing a life', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = createState(seed);
    const lives = s.lives;
    let i = 0;
    while (stepAt(i)?.id !== 'depot') {
      const st = stepAt(i);
      if (st.next) i += 1;
      else if (st.build) {
        const [c, r] = st.tile;
        assert.ok(applyAction(s, { type: 'build', building: st.build, col: c, row: r }).ok, `${st.id}`);
        run(s, 4); // the player reads the next card
      } else if (st.until?.wave) applyAction(s, { type: 'startWave' });
      else if (st.until?.cleared) run(s, 1); // the watched first wave
      i = settle(i, s);
    }
    while (s.phase !== 'build') run(s, 1);
    assert.equal(s.wave, 1);
    assert.equal(s.lives, lives, `seed ${seed}: wave 1 costs no life`);
  }
});

test('tutorial: building ahead skips steps; an existing match does not start it', () => {
  const s = createState(4);
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 8 });
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  assert.equal(settle(1, s), 3, 'sawmill and workshop done -> the crossbow step');
  assert.equal(settle(0, s), 0, 'a button step waits for the tap');
  const flow = STEPS.findIndex((x) => x.id === 'flow');
  assert.equal(stepDone(STEPS[flow], { wave: 1, phase: 'wave', buildings: [] }), false, 'the watched wave still runs');
  assert.equal(stepDone(STEPS[flow], { wave: 1, phase: 'build', buildings: [] }), true, 'wave 1 is over');
  assert.equal(stepDone(STEPS[flow], { wave: 2, phase: 'wave', buildings: [] }), true);
  assert.equal(initialProgress(null, s), 'done', 'match already running');
  assert.equal(initialProgress(2, s), 2, 'stored progress stays');
  assert.equal(initialProgress('done', createState(1)), 'done');
});

test('tutorial: spotlight shows the build button first, then the suggested field', () => {
  const st = STEPS.find((s) => s.id === 'sawmill');
  assert.deepEqual(focusOf(st, null), { ui: 'build:sawmill' });
  assert.deepEqual(focusOf(st, 'crossbow'), { ui: 'build:sawmill' });
  assert.deepEqual(focusOf(st, 'sawmill'), { tile: st.tile });
  assert.deepEqual(focusOf(st, 'sawmill', null, 1, true), { ui: 'confirm' }, 'Erstspieler-Pass: a valid preview stands -> ✓');
  assert.deepEqual(focusOf(st, 'crossbow', null, 1, true), { ui: 'build:sawmill' }, 'another tool: back to the button');
  assert.equal(focusTaps(st), true, 'a build step asks for taps');
  assert.equal(focusTaps(STEPS[0]), false, 'the welcome frame only shows the entrance');
  assert.deepEqual(focusOf(STEPS.find((s) => s.id === 'wave'), null), { ui: 'wave' });
  assert.equal(focusOf(null, null), null);
  const done = STEPS.find((s) => s.id === 'done');
  const s = createState(12);
  assert.deepEqual(focusOf(done, null, s), { ui: 'wave' }, 'the last card: wave button');
  assert.equal(focusTaps(done), true, 'the wave button is a place to tap');
});

test('hold stops the build countdown, production keeps running; never locks a poor player', () => {
  const s = createState(5);
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 8 });
  assert.ok(applyAction(s, { type: 'hold', on: true }).ok);
  const before = s.countdown;
  run(s, 200);
  assert.equal(s.countdown, before, 'countdown stands');
  assert.equal(s.phase, 'build');
  assert.ok(s.buildings[0].store.wood > 0, 'the sawmill delivered wood meanwhile');
  applyAction(s, { type: 'hold', on: false });
  run(s, 1);
  assert.ok(s.countdown < before, 'countdown runs again');

  const sawStep = STEPS.find((x) => x.id === 'sawmill');
  const fresh = createState(6);
  assert.equal(wantsHold(sawStep, fresh), true);
  fresh.gold = 10; // spent everything elsewhere
  assert.equal(wantsHold(sawStep, fresh), false, 'no gold for the asked building -> countdown runs');
  // QA: the call-early step waits for the player – it ends only when they call the wave.
  assert.equal(wantsHold(STEPS.find((x) => x.id === 'done'), createState(7)), true, 'the last card stops the countdown');
  fresh.phase = 'wave';
  assert.equal(wantsHold(STEPS[0], fresh), false, 'only in the build phase');
});

test('save v8 -> v9: hold added, round trip keeps it', () => {
  const old = JSON.parse(serialize(createState(8)));
  old.saveVersion = 8;
  delete old.hold;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.hold, false);
  const s = createState(9);
  applyAction(s, { type: 'hold', on: true });
  assert.equal(deserialize(serialize(s)).hold, true);
});

test('context tips: one at a time, seen tips stay away, tips off or tutorial hides them, warnings stay', () => {
  const s = createState(10);
  assert.equal(bannerFor(s).id, 'sawmill');
  assert.match(bannerFor(s).text, /^Tipp: /);
  assert.equal(bannerFor(s, { seen: { sawmill: true } }), null, 'seen -> gone');
  assert.equal(bannerFor(s, { tipsOn: false }), null);
  assert.equal(bannerFor(s, { quiet: true }), null);
  // Clean-Pass 2026-12-03: a new enemy type before wave 4 (swarm) is no tip – its line stands in the preview.
  s.wave = 3;
  const ids = tipCandidates(s).map((t) => t.id);
  assert.ok(!ids.includes('enemy:swarm'), ids.join());
  assert.ok(ids.includes('lab'));
  assert.equal(bannerFor(s).id, 'lab');
  assert.equal(bannerFor(s, { seen: { lab: true } })?.id ?? null, ids.filter((i) => i !== 'lab')[0] ?? null, 'next unseen tip');
  // Warnings win and ignore all tip settings.
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  s.phase = 'wave';
  const dry = s.buildings.find((b) => b.type === 'crossbow');
  dry.status = 'noAmmo';
  s.waveTime = dry.dry = 10; // dry long enough to warn (QA 2026-12-01)
  const w = bannerFor(s, { tipsOn: false, quiet: true });
  assert.equal(w.kind, 'warn');
  assert.deepEqual(w, warning(s));
  assert.match(w.text, /Armbrust hat keine Bolzen/);
});

test('every tip text follows the writing rules (≤ 25 words per sentence)', () => {
  const s = createState(11);
  const texts = [];
  for (const wave of [0, 1, 3, 5, 13, 16, 21]) {
    s.wave = wave;
    texts.push(...tipCandidates(s).map((t) => t.text));
  }
  assert.ok(texts.length > 3);
  for (const t of texts) for (const x of t.split(/(?<=[.!?])\s+/)) assert.ok(x.split(/\s+/).length <= 25, x);
});

// QA 2026-11-30: the depot step used to run without hold – wave 2 started while the player looked for the depot.
test('tutorial on the campaign map: wave 2 never starts by itself, a slow player loses no time', () => {
  const s = createState(13, CONFIG.tutorialMap, CONFIG.difficulty.default, 'campaign');
  const sync = (i) => {
    const hold = wantsHold(stepAt(i), s);
    if (hold !== !!s.hold) applyAction(s, { type: 'hold', on: hold });
  };
  // The player waits a long time in every step (reads, searches the field), like main.js does each frame.
  const slow = (i, seconds) => { for (let t = 0; t < seconds; t++) { sync(i); run(s, 1); } };
  const callIndex = stepCount(); // QA 2026-12-03: no step calls wave 2 – every step holds the countdown
  let i = 0;
  let guard = 0;
  while (i < stepCount() && guard++ < 200) {
    const st = stepAt(i);
    if (i < callIndex) {
      slow(i, (st.until?.wave || st.until?.cleared) && s.phase === 'wave' ? 0 : 90);
      assert.ok(s.wave <= 1, `${st.id}: wave ${s.wave} started by itself`);
    }
    if (st.next) i += 1;
    else if (st.build) {
      const [c, r] = st.tile;
      const res = applyAction(s, { type: 'build', building: st.build, col: c, row: r });
      assert.ok(res.ok, `${st.id}: ${res.reason ?? ''}`);
    } else if (st.until?.wave) {
      if (s.phase === 'build') applyAction(s, { type: 'startWave' });
      else { sync(i); run(s, 1); }
    } else if (st.until?.cleared) { sync(i); run(s, 1); }
    i = settle(i, s);
  }
  assert.equal(i, stepCount(), 'all steps done');
  assert.equal(s.wave, 1);
});

test('coach card dodges its target: rectsMeet finds overlaps with a margin', async () => {
  const { rectsMeet } = await import('../src/ui.js');
  const card = { x: 14, y: 532, w: 330, h: 180 }; // bottom-left card at 1180×820
  assert.equal(rectsMeet({ x: 320, y: 476, w: 60, h: 60 }, card, 12), true, 'curve tile under the card corner');
  assert.equal(rectsMeet({ x: 705, y: 662, w: 108, h: 56 }, card, 12), false, 'build button on the right');
  assert.equal(rectsMeet({ x: 350, y: 600, w: 40, h: 40 }, card, 12), true, 'within the margin');
  assert.equal(rectsMeet({ x: 360, y: 600, w: 40, h: 40 }, card, 12), false, 'beyond the margin');
});

// QA 2026-11-30: every step asks only for what the player can do now. QA 2026-12-03: ring and text ask for the same.
test('only the step „wave“ asks for a wave; the third crossbow is a build step with the ring on button, field and ✓', () => {
  for (const st of CONFIG.tutorial.steps) {
    if (st.until?.wave) assert.equal(st.id, 'wave', `step ${st.id} asks for a wave`);
  }
  const t3 = CONFIG.tutorial.steps.find((st) => st.id === 'tower3');
  assert.equal(t3.build, 'crossbow');
  assert.equal(t3.count, 3);
  assert.match(t3.text, /Baue damit eine dritte Armbrust/);
  assert.deepEqual(focusOf(t3, null), { ui: 'build:crossbow' });
  assert.deepEqual(focusOf(t3, 'crossbow'), { tile: t3.tile });
  assert.deepEqual(focusOf(t3, 'crossbow', null, 1, true), { ui: 'confirm' });
  const done = CONFIG.tutorial.steps.find((st) => st.id === 'done');
  assert.match(done.text, /Dann rufe Welle 2/); // QA 16.12.: the gestures come first on this card
  assert.deepEqual(done.focus, { ui: 'wave' }, 'only now the ring lies on „Welle 2 rufen“');
});

test('QA 2026-12-01: a build step names the closed tab first, the open tab or the chosen tool needs no hint', () => {
  const s = createState(1);
  const shop = CONFIG.tutorial.steps.find((st) => st.id === 'boltshop');
  assert.match(stepText(shop, s, 'rohstoffe', null), /^Tippe auf „Verarbeitung“, dann auf „Werkstatt“, dann auf das markierte Feld/);
  assert.equal(stepText(shop, s, 'verarbeitung', null), shop.text);
  assert.equal(stepText(shop, s, 'rohstoffe', 'boltshop'), shop.text);
  const bow = CONFIG.tutorial.steps.find((st) => st.id === 'crossbow');
  assert.match(stepText(bow, s, 'verarbeitung', null), /^Tippe auf „Türme“, dann auf „Armbrust“/);
  const depot = CONFIG.tutorial.steps.find((st) => st.id === 'depot');
  assert.match(stepText(depot, s, 'tuerme', null), /^Tippe auf „Netz“\. Baue ein Depot/);
  assert.equal(stepText(depot, s), depot.text, 'without the tab (tests, old callers) the text stays');
});

// Erstspieler-Pass 2026-12-03: the first wave is watched without a task. QA 2026-12-03 (60 s at 1×): after the first
// kills the card shows the tempo button, until the player has tapped it once.
test('the watched wave: first no task and no spotlight, after 3 kills the tempo button until the game runs 2×', () => {
  const flow = CONFIG.tutorial.steps.find((st) => st.id === 'flow');
  const s = createState(1);
  s.phase = 'wave';
  s.wave = 1;
  assert.ok(!flow.build && !flow.next && !flow.hold, 'nothing to do but watch');
  assert.equal(focusOf(flow, null, s, 1), null);
  assert.equal(stepText(flow, s, null, null, 1), flow.text);
  s.stats.kills = flow.then.kills;
  assert.deepEqual(focusOf(flow, null, s, 1), { ui: 'speed:2' });
  assert.match(stepText(flow, s, null, null, 1), /Tippe oben auf das Tempo/);
  assert.equal(focusTaps(flow), true, 'the tempo button is a place to tap');
  assert.equal(focusOf(flow, null, s, 2), null, 'tapped once: the spotlight goes');
  assert.equal(stepText(flow, s, null, null, 2), flow.text, '… and the card says the first text again');
  const depot = CONFIG.tutorial.steps.find((st) => st.id === 'depot');
  assert.match(depot.title, /Welle 1 geschafft/, 'the praise comes right after the first wave');
});

// Codex-Review 10.12. (CEO 12.12.): step 2 offers no depot – a forest tile outside the network must not ask for one.
test('tutorial: an out-of-network tile in a build step names the bright area, not a depot', async () => {
  const { placeReason } = await import('../src/tutorial.js');
  const { EN } = await import('../src/lang/en.js');
  const s = createState(1, CONFIG.tutorialMap, 'normal');
  const i = CONFIG.tutorial.steps.findIndex((st) => st.id === 'sawmill');
  const map = (await import('../src/sim/map.js')).getMap(s.mapId);
  let far = null;
  for (let r = 0; r < map.rows && !far; r++) for (let c = 0; c < map.cols && !far; c++) {
    const res = checkPlacement(s, 'sawmill', c, r);
    if (!res.ok && /Netzes/.test(res.reason)) far = res.reason;
  }
  assert.ok(far, 'a forest tile outside the network exists');
  assert.equal(placeReason(i, far), 'Außerhalb des Netzes. Wähle ein Feld im hellen Bereich.');
  const depotStep = CONFIG.tutorial.steps.findIndex((st) => st.build === 'depot');
  assert.equal(placeReason(depotStep, far), far, 'the depot step keeps the depot advice');
  assert.equal(placeReason(i, 'Das Feld ist belegt'), 'Das Feld ist belegt', 'other reasons stay');
  assert.equal(placeReason('done', far), far);
  assert.ok(EN.text['Außerhalb des Netzes. Wähle ein Feld im hellen Bereich.']);
});
