// The release check that runs in the browser (scripts/smoke.mjs calls window.__smoke in every size, the CI also in WebKit).
// It walks through every screen with real taps and measures the layout boxes: everything inside the window, type from 13 px,
// tap targets from 44 px with 8 px between them, no text cut by its box, no box on top of another. Then the whole walk again with a
// foreign, wide typeface and 110 % text size: no box may depend on the measures of one font.
// Loaded only by the developer hook: a player never gets here.
import { CONFIG, GAME } from './config.js';
import { TEXT } from './texts.js';
import { STEPS } from './guide.js';
import { createState } from './sim/state.js';
import { planNight } from './sim/waves.js';

const SCROLLERS = ['.picker-panel', '.look-list', '.report-body']; // lists that may be longer than the window
const BOXES = 'button, .panel, .sheet, .pill, .choice, .guide, .toast, li, section, article, dl > div, header';
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];
const fail = (where, what) => { throw new Error(`${where}: ${what}`); };
const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.hidden'); };
const label = (e) => (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ').join('.') : e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 28) + '"';
const ownText = (e) => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());

/** Measures every visible thing of the interface. `where` names the screen in the error. */
function audit(where) {
  const W = innerWidth, H = innerHeight;
  const ui = $('#ui');
  const modal = $('.modal:not(.hidden)');
  const all = [...(modal ?? ui).querySelectorAll('*')].filter(shown).filter(e => modal || !e.closest('.modal'));
  for (const q of SCROLLERS) for (const s of $$(q)) if (shown(s) && s.scrollWidth > s.clientWidth + 1) fail(where, `${q} scrolls sideways`);
  for (const e of all) {
    const st = getComputedStyle(e);
    // A scroller that is not on the list must not need scrolling.
    if (/auto|scroll/.test(st.overflowY) && e.scrollHeight > e.clientHeight + 1 && !SCROLLERS.some(q => e.matches(q))) fail(where, `${label(e)} needs scrolling`);
    const r = e.getBoundingClientRect();
    const scroller = e.closest(SCROLLERS.join(','));
    const clip = scroller && scroller !== e ? scroller.getBoundingClientRect() : null;
    const inView = !clip || (r.bottom > clip.top + 1 && r.top < clip.bottom - 1);
    if (!inView) continue;
    const text = ownText(e);
    if ((text || e.tagName === 'BUTTON') && !clip && (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5)) fail(where, `${label(e)} leaves the window (${Math.round(r.left)},${Math.round(r.top)} – ${Math.round(r.right)},${Math.round(r.bottom)})`);
    if (text) {
      const size = parseFloat(st.fontSize);
      if (size < 13) fail(where, `${label(e)} is set in ${size} px`);
      if (e.tagName === 'P' && size < 15 && !e.matches('.version')) fail(where, `the sentence ${label(e)} is set in ${size} px`);
      if (e.matches('.res b') && size < 17) fail(where, `the HUD number ${label(e)} is set in ${size} px`);
      // No text is cut by its own box, and none hangs out of the box that holds it.
      if (e.scrollWidth > e.clientWidth + 1 && st.overflowX !== 'visible') fail(where, `${label(e)} cuts its text`);
      const box = e.closest(BOXES);
      if (box && box !== e) {
        const b = box.getBoundingClientRect();
        if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) fail(where, `${label(e)} hangs out of ${label(box)}`);
      }
    }
  }
  // Tap targets: 44 px, and 8 px between any two of them.
  const taps = all.filter(e => e.tagName === 'BUTTON' || e.tagName === 'SUMMARY').map(e => [e, e.getBoundingClientRect()]);
  for (const [e, r] of taps) if (r.width < 43.5 || r.height < 43.5) fail(where, `${label(e)} is ${Math.round(r.width)} × ${Math.round(r.height)} px`);
  for (let i = 0; i < taps.length; i++) for (let j = i + 1; j < taps.length; j++) {
    const [a, ra] = taps[i], [b, rb] = taps[j];
    if (a.contains(b) || b.contains(a)) continue;
    const dx = Math.max(ra.left - rb.right, rb.left - ra.right), dy = Math.max(ra.top - rb.bottom, rb.top - ra.bottom);
    if (Math.max(dx, dy) < 7.5) fail(where, `${label(a)} and ${label(b)} are ${Math.round(Math.max(dx, dy))} px apart`);
  }
  // A faded message takes no tap: nothing invisible lies over the map.
  const note = $('.toast');
  if (note && !note.classList.contains('show') && getComputedStyle(note).pointerEvents !== 'none') fail(where, 'the faded message still takes taps');
  // The boxes over the map do not lie on each other.
  if (!modal) {
    const boxes = ['#hud-resources', '.choice', '.guide', '.hud-right', '.build-bar', '.main-action', '.council-open', '.sheet', '.squad-hint', '.wall-confirm', '.boss-bar']
      .map(q => $(q)).filter(e => e && shown(e) && !e.classList.contains('away')).map(e => [e, e.getBoundingClientRect()]);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [a, ra] = boxes[i], [b, rb] = boxes[j];
      if (ra.left < rb.right - 1 && rb.left < ra.right - 1 && ra.top < rb.bottom - 1 && rb.top < ra.bottom - 1) fail(where, `${label(a)} lies on ${label(b)}`);
    }
    // At most six things in the head bar.
    const head = $$('#hud-resources > .res, .hud-right .btn').filter(shown).length + ($('.choice:not(.hidden)') || $('.guide:not(.hidden)') ? 1 : 0);
    if (head > 6) fail(where, `the head bar holds ${head} things`);
  }
}

export async function run(G) {
  const canvas = $('#game');
  const point = (type, x, y, id = 1) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, pointerType: 'touch', bubbles: true }));
  const tap = async (x, y) => { point('pointerdown', x, y); point('pointerup', x, y); await frame(); };
  const drag = async (a, b) => {
    point('pointerdown', a.x, a.y);
    for (let i = 1; i <= 8; i++) point('pointermove', a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8);
    point('pointerup', b.x, b.y);
    await frame();
  };
  const click = async (q, where) => { const e = typeof q === 'string' ? $(q) : q; if (!e || !shown(e)) fail(where, `nothing to tap for ${q}`); e.click(); await frame(); };
  const text = (q) => $(q)?.textContent ?? '';
  const button = (words) => $$('.modal button').find(b => shown(b) && b.textContent.trim().startsWith(words));
  const nightOver = async () => { for (let i = 0; i < 20000 && G.state.phase === 'night'; i++) G.tick(G.state, 1 / CONFIG.sim.tickRate); await frame(); await frame(); };
  const screen = (p) => ({ x: (p.x - G.cam.x) * G.cam.zoom + G.cam.viewW / 2, y: (p.y - G.cam.y) * G.cam.zoom + G.cam.viewH / 2 });

  async function walk(pass) {
    const at = (name) => `${pass}${innerWidth} × ${innerHeight}, ${name}`;
    const check = async (name) => { await frame(); audit(at(name)); };

    // --- Title of a new player: one main button -----------------------------------------------------------------
    G.reset();
    await check('title');
    if ($$('.home-actions .btn.accent').length !== 1 || !button(TEXT.play)) fail(at('title'), 'a new player needs exactly one main button "Spielen"');
    if (!text('.version').includes(GAME.version)) fail(at('title'), 'the version is missing');

    // --- "So spielst du": five cards, then the lists ---------------------------------------------------------------
    await click(button(TEXT.manual), at('title'));
    for (let i = 0; i < TEXT.manualCards.length; i++) {
      await check('manual card ' + (i + 1));
      if (!$('.manual-art') || $$('.manual-text li').length > 3) fail(at('manual'), 'a card is a picture and at most three lines');
      if (i < TEXT.manualCards.length - 1) await click($$('.manual-foot .btn').at(-1), at('manual'));
    }
    if (TEXT.manualCards.length > 5) fail(at('manual'), 'more than five cards');
    await click('[data-tab="lookup"]', at('manual'));
    const want = { signs: TEXT.lookup.signs.length, buildings: Object.keys(CONFIG.buildings).length + Object.values(CONFIG.upgrades).reduce((n, paths) => n + Object.keys(paths).length, 0),
      keep: CONFIG.castle.stages.length, enemies: Object.keys(CONFIG.enemies).length };
    for (const list of Object.keys(want)) {
      await click(`.look-tabs [data-list="${list}"]`, at('lookup'));
      await check('lookup ' + list);
      const rows = $$('.look-list li');
      if (rows.length !== want[list]) fail(at('lookup ' + list), `${rows.length} rows instead of ${want[list]}`);
      for (const row of rows) if (!row.querySelector('.look-art > *') || !row.querySelector('b').textContent || row.querySelectorAll('p').length < 2) fail(at('lookup ' + list), 'a row needs a picture, a name and a sentence');
    }
    await click('.panel-head .icon-btn', at('lookup'));

    // --- The introduction, by touch -----------------------------------------------------------------------------------
    await click(button(TEXT.play), at('title'));
    const seen = [];
    const step = async (name) => {
      await frame();
      if (G.step !== name) fail(at('introduction'), `step "${name}" expected, the game is at "${G.step}"`);
      if (seen.at(-1) !== name) seen.push(name);
      await check('introduction ' + name);
      if (text('.guide p') !== TEXT.guide.steps[name]) fail(at(name), 'the card does not say the step');
      // The card never covers what the step points at, and the finger stays inside the window.
      const card = $('.guide').getBoundingClientRect();
      for (const q of ['.guide-ring', '.guide-finger i', '.guide-focus']) {
        const e = $(q); if (!e || !shown(e)) continue;
        const r = e.getBoundingClientRect();
        if (q !== '.guide-finger i' && r.left < card.right && card.left < r.right && r.top < card.bottom && card.top < r.bottom) fail(at(name), `the card covers ${q}`);
        if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) fail(at(name), `${q} is outside the window`);
      }
    };
    const mark = () => { const r = $('.guide-ring').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const gold = () => G.state.gold;
    await step('goal');
    // Wrong taps change nothing: the night does not start, no other building is picked.
    await click('.main-action', at('goal'));
    await click('[data-build="house"]', at('goal'));
    if (G.state.phase !== 'day' || shown($('.sheet'))) fail(at('goal'), 'a wrong tap changed the game');
    await click('.guide-next', at('goal'));
    await step('pickTower');
    await click('[data-build="house"]', at('pickTower'));
    await step('pickTower');
    if (!$('.guide.nudge')) fail(at('pickTower'), 'after a wrong tap the step must show again, larger');
    await click('[data-build="archer"]', at('pickTower'));
    await step('placeTower');
    await tap(60, innerHeight / 2); // far from the mark: nothing is set there
    await step('placeTower');
    await tap(mark().x, mark().y);
    await step('confirmTower');
    if (text('.wall-confirm .accent') !== TEXT.sheet.confirm(CONFIG.buildings.archer.cost)) fail(at('confirmTower'), '✓ does not name the price');
    let before = gold();
    await click('.wall-confirm .accent', at('confirmTower'));
    if (before - gold() !== CONFIG.buildings.archer.cost) fail(at('confirmTower'), 'the tower did not cost its price');
    await step('startNight');
    await click('.main-action', at('startNight'));
    await click('.main-action', at('startNight')); // the second tap of a double tap must not skip the night
    await step('watch');
    await check('night 1');
    await nightOver();
    if (G.state.phase !== 'day' || G.state.night !== 2) fail(at('night 1'), 'the first night of the introduction was not survived');
    await check('morning report');
    if (text('.report-numbers dd') !== '+' + TEXT.num(G.state.report.income)) fail(at('report'), 'the report does not show the gold of the morning');
    await click('.report-actions .btn', at('report'));
    await step('pickHouse');
    await click('[data-build="house"]', at('pickHouse'));
    await step('placeHouse');
    await tap(mark().x, mark().y);
    await step('confirmHouse');
    await click('.wall-confirm .accent', at('confirmHouse'));
    await step('danger');
    await click('.guide-next', at('danger'));
    await step('pickWall');
    await click('[data-build="palisade"]', at('pickWall'));
    await step('drawWall');
    const way = $('.guide-line').getBoundingClientRect();
    if (way.width < 20 && way.height < 20) fail(at('drawWall'), 'the way of the wall is not shown');
    // A wall beside the road is not what the step asks for.
    await drag({ x: 80, y: innerHeight * 0.45 }, { x: 150, y: innerHeight * 0.5 });
    await step('drawWall');
    const wall = G.guideWall();
    await drag(screen(wall.start), screen(wall.end));
    await step('confirmWall');
    before = gold();
    const price = text('.wall-confirm .accent');
    await click('.wall-confirm .accent', at('confirmWall'));
    if (price !== TEXT.sheet.confirm(before - gold())) fail(at('confirmWall'), `the wall cost ${before - gold()}, ✓ said "${price}"`);
    await step('lose');
    await click('.guide-next', at('lose'));
    await step('plan');
    await click('.guide-next', at('plan'));
    await step('startNight2');
    await click('.main-action', at('startNight2'));
    await frame();
    if (G.step !== null || !G.meta.guided) fail(at('introduction'), 'the introduction must be over when the second night begins');
    if (seen.join() !== STEPS.join()) fail(at('introduction'), 'steps out of order: ' + seen.join());

    // --- A night: pause, speed, the app goes to the background ---------------------------------------------------------
    await check('night 2');
    await click('[data-speed="next"]', at('night'));
    if (text('[data-speed="next"]') !== TEXT.hud.speed(2)) fail(at('night'), 'the speed button does not show the pace');
    if (G.meta.pace !== 2) fail(at('night'), 'the chosen pace is not kept for the next start');
    G.away();
    await frame();
    if (G.speed !== 0 || !button(TEXT.next)) fail(at('background'), 'going to the background must pause the night behind the pause menu');
    await check('pause menu');
    for (const words of [TEXT.next, TEXT.restart, TEXT.pickMap, TEXT.intro, TEXT.manual]) if (!button(words)) fail(at('pause menu'), `"${words}" is missing`);
    if (!text('.version').includes(GAME.version)) fail(at('pause menu'), 'the version is missing');
    await click(button(TEXT.restart), at('pause menu'));
    await check('question');
    if (!button(TEXT.ask.no)) fail(at('question'), 'a restart must ask first');
    await click(button(TEXT.ask.no), at('question'));
    await click(button(TEXT.next), at('pause menu'));
    await nightOver();
    await click('.report-actions .btn', at('report 2'));

    // --- The free morning: the question, a tip, the windows -------------------------------------------------------------
    await check('morning');
    if (!shown($('.choice'))) fail(at('morning'), 'the morning has no card');
    // Gegenprobe 2: the card offers the next stage beside the house from the first free morning; every step has its price; the keep says its stage in words.
    if ($$('.choice-grow').filter(shown).length < 2 || !$('.choice-grow[data-step="keep"] .choice-cost')) fail(at('morning'), 'the card must offer a house and the next stage, each with its price');
    if (!/Stufe \d von \d/.test(text('.keep-stage'))) fail(at('morning'), 'the keep does not say its stage');
    // Gegenprobe 3: one thing after the other – the first free morning introduces „Schutz“ (a number for every attacked side), the boss follows a morning later; the card stays low.
    if ($$('.side-chip').filter(shown).length !== G.state.wave.attacks.length) fail(at('morning'), 'not every attacked side shows its protection');
    if ($('.choice-boss')) fail(at('morning'), 'the first free morning already speaks of the boss');
    if ($('.choice').getBoundingClientRect().height > (pass ? 220 : 165)) fail(at('morning'), `the morning card is ${Math.round($('.choice').getBoundingClientRect().height)} px high and covers the map`);
    // Gegenprobe 3: beside the card the map answers (the strip that holds the card once swallowed taps on a tower there).
    { const pill = $('#hud-resources').getBoundingClientRect(); const under = document.elementFromPoint(pill.left + 40, pill.bottom + 24);
      if (under?.tagName !== 'CANVAS') fail(at('morning'), `beside the card a tap does not reach the map but <${under?.tagName.toLowerCase()} class="${under?.className}">`); }
    await wait(1300); await frame();
    if (!$('.toast.tip.show')) fail(at('morning'), 'the first free morning explains nothing');
    await check('tip');
    G.ui.clearToast();
    await click('.keep-res', at('morning'));
    await check('keep');
    // No attack sign stands under the open window (it would stand in a wrong place).
    { const win = $('.sheet').getBoundingClientRect(), boxes = G.signBoxes();
      for (let k = 0; k < boxes.length; k += 4) if (boxes[k] < win.right && boxes[k + 2] > win.left && boxes[k + 1] < win.bottom && boxes[k + 3] > win.top) fail(at('keep'), 'an attack sign stands under the window'); }
    if ($$('.keep-stages li').length !== CONFIG.castle.stages.length) fail(at('keep'), 'the keep does not show its five stages');
    G.state.gold = 9999; // the largest number in the head bar
    await frame();
    const next = text('.sheet .btn.accent');
    before = gold();
    await click('.sheet .btn.accent', at('keep'));
    if (!next.includes(TEXT.gold(before - gold()))) fail(at('keep'), 'the keep cost something else than its button said');
    await check('keep built');
    const tower = G.state.slots.find(s => s.building?.type === 'archer');
    G.selectSlot(tower.id);
    await check('tower sheet');
    const option = $('.sheet .option');
    const gain = option.querySelector('.opt-stat').textContent, cost = option.querySelector('.opt-cost').textContent;
    before = gold();
    await click(option, at('tower sheet'));
    // A double tap does not buy the next level as well.
    const after = gold();
    await click('.sheet .option', at('tower sheet'));
    if (gold() !== after) fail(at('upgrade'), 'a double tap bought twice');
    if (cost.trim() !== TEXT.num(before - gold())) fail(at('upgrade'), `the upgrade cost ${before - gold()}, the card said ${cost}`);
    await check('tower sheet 2');
    for (const part of gain.split(' · ')) if (!text('.sheet .chips').includes(part.split('→ ')[1])) fail(at('upgrade'), `"${part}" is not what the tower shows after the upgrade`);
    G.selectSlot(null);
    await click('[data-build="barracks"]', at('morning'));
    await check('placing');
    await click('.sheet-close', at('placing'));
    await click('.council-open', at('morning'));
    await check('council');
    if ($$('.council-node').length !== Object.keys(CONFIG.council.nodes).length || !$('.council-node.open.selected') || !text('.council-effects dd').includes('→')) fail(at('council'), 'the council needs every decree, one chosen, with before → after');
    const [was, will] = text('.council-effects dd').split(' → ').map(v => parseInt(v.replace(/\D/g, ''), 10));
    const decree = $('.council-node.selected').dataset.id;
    await click('.council-buy', at('council'));
    await click(`.council-node[data-id="${decree}"]`, at('council'));
    await check('council bought');
    if (parseInt(text('.council-effects dd').replace(/\D/g, ''), 10) !== will || was === will) fail(at('council'), 'before → after is not what the decree gave');
    await click('.council-panel .icon-btn', at('council'));

    // --- A late morning: the longest headline, two sides, the Endgegner; then the night with squads ---------------------
    G.start('ford', 1);
    const s = G.state;
    s.gold = 9999;
    for (let i = 0; i < 4; i++) G.act({ type: 'upgradeKeep' });
    for (const [x, y] of [[-150, 130], [130, 150], [-140, -200]]) { const site = G.findSite(s, 'barracks', { x, y }); G.act({ type: 'place', building: 'barracks', x: site.x, y: site.y }); }
    for (const { pathId } of s.wave.attacks) { const w = G.guideWallOn(pathId); if (w) G.act({ type: 'buildWallLine', start: w.start, end: w.end }); }
    s.night = 12; s.wave = planNight(s, 12); s.gold = 1234;
    G.fit();
    await check('late morning');
    // The boss ahead: the card says what his armour takes; a message never lies on a red attack sign.
    if (!shown($('.choice-boss')) || !text('.choice-boss').includes(TEXT.enemies[s.wave.boss].name)) fail(at('late morning'), 'the boss morning does not say what the boss asks for');
    // v0.99: what will probably fall stands on the card once the night ahead is counted (a few frames), and a side that loses something carries no tick.
    for (let i = 0; i < 400 && $('.choice-verdict').textContent === TEXT.choice.counting; i++) await frame();
    if ([TEXT.choice.counting, ''].includes(text('.choice-verdict').trim())) fail(at('late morning'), 'the card does not say what tonight will cost');
    // Gegenprobe 3: also with the boss line the card stays low (v0.158: up to 260 px, a third of the map).
    if (!pass && $('.choice').getBoundingClientRect().height > 175) fail(at('late morning'), `the morning card is ${Math.round($('.choice').getBoundingClientRect().height)} px high and covers the map`);
    G.ui.showTip(TEXT.tips.upgrade + ' ' + TEXT.tips.ruin);
    await frame(); await frame();
    const note = $('.toast').getBoundingClientRect(), signs = G.signBoxes();
    for (let k = 0; k < signs.length; k += 4) if (signs[k] < note.right && signs[k + 2] > note.left && signs[k + 1] < note.bottom && signs[k + 3] > note.top) fail(at('late morning'), 'a message lies on an attack sign');
    for (const r of $$('.attack-edges li').filter(shown).map(e => e.getBoundingClientRect())) if (r.left < note.right && r.right > note.left && r.top < note.bottom && r.bottom > note.top) fail(at('late morning'), 'a message lies on the arrow of an attack');
    const card = $('.choice').getBoundingClientRect();
    if (card.left < note.right && card.right > note.left && card.top < note.bottom && card.bottom > note.top) fail(at('late morning'), 'a message lies on the morning card');
    await check('late morning with a message');
    for (const q of ['.council-open', '.main-action']) { const b = $(q); if (!b || !shown(b)) continue; const r = b.getBoundingClientRect();
      for (let k = 0; k < signs.length; k += 4) if (signs[k] < r.right && signs[k + 2] > r.left && signs[k + 1] < r.bottom && signs[k + 3] > r.top) fail(at('late morning'), `an attack sign lies under ${q}`); }
    G.ui.clearToast();
    await click('.main-action', at('late morning'));
    const section = s.slots.find(x => x.building?.type === 'palisade' && x.pathId != null);
    if (section) { const p = screen(section); await tap(p.x, p.y + 4); }
    await check('late night');
    if (!shown($('.squad-hint'))) fail(at('late night'), 'the night does not say what to do with the squads');
    // Two fingers, a double tap, a drag over the edge, letting go on a panel: nothing breaks, nothing is built.
    const built = s.stats.built;
    point('pointerdown', 300, 300, 1); point('pointerdown', 420, 360, 2); point('pointermove', 460, 380, 2); point('pointerup', 460, 380, 2); point('pointerup', 300, 300, 1);
    await tap(500, 400); await tap(500, 400);
    point('pointerdown', 600, 400, 3); point('pointermove', 900, 500, 3); point('pointermove', innerWidth + 40, innerHeight + 40, 3); point('pointercancel', innerWidth + 40, innerHeight + 40, 3);
    await frame();
    if (s.stats.built !== built || s.phase !== 'night') fail(at('late night'), 'stray fingers changed the game');
    // The boss on the field: his life stands wide at the top; a tap on the keep sends the free squads there.
    s.castle.hp = s.castle.maxHp = 99999;
    for (let i = 0; i < 9000 && s.phase === 'night' && !s.enemies.some(e => CONFIG.enemies[e.type].boss); i++) G.tick(s, 1 / CONFIG.sim.tickRate);
    await frame();
    await check('boss on the field');
    if (!shown($('.boss-bar')) || !text('.boss-bar').includes(TEXT.num(CONFIG.enemies[s.wave.boss].hp))) fail(at('boss'), 'the boss on the field has no life bar at the top');
    const keep = screen({ x: 0, y: -30 });
    await tap(keep.x, keep.y);
    if (!s.slots.some(x => x.post === -1)) fail(at('boss'), 'a tap on the keep does not send the free squads there');
    await check('squads at the keep');

    // --- The end, both ways, and the error screen -------------------------------------------------------------------------
    for (const [name, to] of [['lost', (x) => { x.phase = 'lost'; x.result = { side: 0, enemy: 'king', breach: true, defence: null }; }],
      ['lost early', (x) => { x.phase = 'lost'; x.night = 3; x.result = { side: 5, enemy: 'wolf', breach: false, defence: 'open' }; x.council.points = 2; }],
      ['won', (x) => { x.phase = 'won'; x.result = { stars: 2, castle: true, buildings: false }; }]]) {
      const end = createState(1, 'normal', name === 'won' ? 'short' : 'ford');
      end.night = 12; end.gold = 137; end.stats = { kills: 1234, built: 57, lost: 12, goldEarned: 12345, troopsLost: 3 };
      to(end);
      G.load(end);
      await frame();
      await check('end ' + name);
      if (name !== 'won' && (!$('.end-why') || !$('.end-advice') || !button(TEXT.end.again(TEXT.maps.ford.name)))) fail(at(name), 'a defeat names its reason, one piece of advice and offers the same map again');
      if (name === 'won' && !button(TEXT.end.nextMap(TEXT.maps.graupass.name))) fail(at(name), 'a win offers the next map');
      if (!text('.end-stats').includes('12.345')) fail(at(name), 'numbers are not in German format');
    }
    await click(button(TEXT.toTitle), at('end'));
    G.start('graupass', 1);
    G.ui.showError();
    await check('error');
    await click(button(TEXT.error.on), at('error'));
    G.ui.openTitle();
    await check('title with a game');
    await click(button(TEXT.pickMap), at('title'));
    await check('map picker');
    if ($$('.map-cards section').length !== CONFIG.campaignOrder.length + 1) fail(at('map picker'), 'a map is missing');
    await click('.map-cards .btn', at('map picker'));
    await check('question for a new map');
    await click(button(TEXT.ask.no), at('question'));
    await click('.panel-head .icon-btn', at('map picker'));
    G.ui.closeModal();
  }

  await walk('');
  // The same walk with a foreign, wider typeface and larger type: on the iPad the letters have other measures than in any test browser.
  const root = document.documentElement.style;
  const font = root.getPropertyValue('--font');
  root.setProperty('--font', '"DejaVu Serif", "Noto Serif", Georgia, serif');
  root.setProperty('--ts', '1.1');
  try { await walk('hardened, '); } finally { root.setProperty('--font', font); root.setProperty('--ts', '1'); }
  G.reset();
}
