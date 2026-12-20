// Flugzeuge erklären (Gesellschafter 20.12.): the guided lesson before the first air wave (src/airlesson.js) – when it
// is due, its three steps on a map without flak and on a map with flak, the warning in the preview one wave before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { waveGroups } from '../src/sim/waves.js';
import { firstAir, airLessonDue, airLessonSteps, airAhead, createAirLesson } from '../src/airlesson.js';
import { EN } from '../src/lang/en.js';

const kohl = (wave, learned = true) => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.wave = wave;
  for (const st of CONFIG.maps.kohlental.campaign.learn) s.learned[st.id] = true;
  if (!learned) delete s.learned.airway;
  return s;
};

test('the first air wave of a match; Kohlental: flyers in wave 11', () => {
  const s = kohl(0);
  assert.deepEqual(firstAir(s), { wave: 11, type: 'flyer' });
  assert.ok(waveGroups(11, s).some((g) => g.type === 'flyer'));
  for (let w = 1; w < 11; w++) assert.ok(!waveGroups(w, s).some((g) => CONFIG.enemies[g.type].air), `wave ${w}`);
});

test('the lesson is due in the build phases of the last two waves before the first air wave, with the air route open', () => {
  assert.equal(airLessonDue(kohl(8)), null, 'three waves before: too early');
  assert.deepEqual(airLessonDue(kohl(9)), { wave: 11, type: 'flyer', key: 'lesson:air:bow' });
  assert.equal(airLessonDue(kohl(10)).key, 'lesson:air:bow');
  assert.equal(airLessonDue(kohl(11)), null, 'the air wave is over');
  assert.equal(airLessonDue(kohl(9, false)), null, 'the air route is not open yet (card „Neu: Flieger“)');
  const wave = kohl(9);
  wave.phase = 'wave';
  assert.equal(airLessonDue(wave), null);
});

test('three short steps: what comes, which towers hit, what to build and what it needs', () => {
  const s = kohl(9);
  const steps = airLessonSteps(s, 'flyer', 11);
  assert.equal(steps.length, 3);
  assert.deepEqual(steps[0].sign, { kind: 'enemy', type: 'flyer' });
  assert.match(steps[0].text, /Welle 11.*rote Strichlinie/);
  assert.ok(steps[0].at, 'the finder stands at the air line');
  assert.match(steps[1].text, /Gegen Flieger: Armbrust/);
  assert.match(steps[1].text, /Reichweite/);
  assert.equal(steps[2].title, 'Das baust du: Armbrust');
  assert.match(steps[2].text, /Bolzenwerkstatt macht Bolzen aus Holz/);
  assert.deepEqual(steps[2].go, { tower: 'crossbow', air: true });
  assert.equal(steps[2].next, 'Armbrust ›');
  for (const st of steps) assert.ok(st.text.length <= 190, `${st.text.length}: ${st.text}`);
});

test('a map with flak: the lesson names the flak, its works and what the works needs', () => {
  const s = createState(1, 'frostsee', 'normal', 'campaign');
  for (const st of CONFIG.maps.frostsee.campaign.learn ?? []) s.learned[st.id] = true;
  const first = firstAir(s);
  assert.ok(first, 'Frostsee has air waves');
  s.wave = first.wave - 1;
  const due = airLessonDue(s);
  assert.equal(due.key, 'lesson:air:flak');
  const steps = airLessonSteps(s, due.type, due.wave);
  assert.equal(steps[2].title, 'Das baust du: Flak');
  assert.match(steps[2].text, /Flakwerk macht Schrapnell aus Gas \+ Eisen/);
  assert.match(steps[1].text, /Nur gegen den Boden: .*Dampfmörser/);
  assert.equal(steps[2].go.tower, 'flak');
});

test('the preview warns one wave before the first air wave', () => {
  assert.equal(airAhead(kohl(8)), null);
  const a = airAhead(kohl(9)); // the preview shows wave 10, the flyers come in wave 11
  assert.equal(a.type, 'flyer');
  assert.equal(a.ahead, 11);
  assert.ok(a.line.length > 0 && a.line.length <= 70, a.line);
  assert.equal(airAhead(kohl(10)), null, 'the preview of wave 11 lists the flyers itself');
});

test('the flow: three taps, the last one hands the tower to the map and marks the lesson as seen', () => {
  const s = kohl(9);
  const seen = {};
  const shown = [];
  const built = [];
  const glides = [];
  let blocked = false;
  const lesson = createAirLesson({ state: () => s, seen: (k) => !!seen[k], markSeen: (k) => { seen[k] = true; }, ui: () => ({ setCoach: (m) => shown.push(m) }),
    blocked: () => blocked, rectOf: ([c, r, w, h]) => ({ x: c, y: r, w, h }), glide: (x, y) => glides.push([x, y]), build: (p) => built.push(p) });
  blocked = true;
  lesson.update();
  assert.equal(lesson.open(), false, 'waits while a card or the tutorial is open');
  blocked = false;
  lesson.update();
  assert.equal(lesson.open(), true);
  assert.equal(shown.at(-1).step, 'Flieger 1/3');
  assert.equal(shown.at(-1).count, 3);
  assert.equal(shown.at(-1).rect.w, CONFIG.airLesson.finder);
  assert.equal(lesson.next(), true);
  lesson.update();
  assert.equal(shown.at(-1).step, 'Flieger 2/3');
  assert.equal(shown.at(-1).rect, null);
  lesson.next();
  lesson.update();
  assert.equal(shown.at(-1).step, 'Flieger 3/3');
  assert.equal(lesson.replaces(s, 'airway'), true, 'the card „Neu: Flieger“ stays away while the lesson is new');
  lesson.next();
  assert.equal(shown.at(-1), null);
  assert.deepEqual(built, [{ tower: 'crossbow', air: true }]);
  assert.equal(seen['lesson:air:bow'], true);
  assert.equal(lesson.open(), false);
  lesson.update();
  assert.equal(lesson.open(), false, 'once per profile');
  assert.equal(lesson.replaces(s, 'airway'), false);
  assert.equal(lesson.next(), false, 'the tutorial keeps its own „Weiter“');
  assert.ok(glides.length >= 2);
});

test('English for every new text', () => {
  for (const de of ['Flieger {i}/{n}', 'Neu: Flieger', 'Weiter ›', 'Nicht jeder Turm trifft sie', 'Gegen Flieger: {list}.', 'Nur gegen den Boden: {list}.',
    'Ein Turm trifft nur, wenn die Linie in seiner Reichweite liegt.', 'Das baust du: {tower}', 'Munition: {maker} macht {good} aus {inputs}.',
    'Flieger kommen in Welle {n}. Sie fliegen über die „rote Strichlinie“, nicht über den Pfad.',
    'Flieger kommen in Welle {n}. Sie fliegen über den Pfad und sind schneller als Läufer.']) assert.ok(EN.text[de], `English for „${de}“`);
});
