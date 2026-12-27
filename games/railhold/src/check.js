// The scripted check behind window.__smoke (scripts/smoke.mjs runs it in every window size and browser):
// it walks through every screen of the game and measures it. Nothing on the screen leads here.
import { CONFIG } from './config.js';
import { TEXT, num } from './text.js';
import { price, upPrice } from './sim/state.js';
import { towerSheet } from './show.js';

/**
 * Hardening: a foreign font (wide, with other heights) and every type size at 110 %. No field may hang on the
 * metrics of one font – the real device has other ones than any test browser. Returns the way back.
 */
export function harden() {
  const undo = [], tag = document.createElement('style');
  const walk = (rules) => { for (const r of rules) { if (r.cssRules) walk(r.cssRules); const v = r.style && r.style.fontSize; if (v && v.endsWith('px')) { undo.push([r.style, v]); r.style.fontSize = `${(parseFloat(v) * 1.1).toFixed(2)}px`; } } };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  tag.textContent = '* { font-family: "DejaVu Serif", "Bitstream Charter", Georgia, serif !important; }';
  document.head.appendChild(tag);
  return () => { for (const [style, v] of undo) style.fontSize = v; tag.remove(); };
}

export function installSmoke(g) {
  window.__smoke = () => {
    const fail = (text) => { throw new Error(text); };
    const $ = (sel) => document.querySelector(sel), $$ = (sel) => [...document.querySelectorAll(sel)];
    const still = document.createElement('style'); still.textContent = '* { transition: none !important; animation: none !important; }'; document.head.append(still);
    const range = document.createRange();
    const shown = (el) => { // laid out, and no box around it is faded away
      if (!el.offsetWidth || getComputedStyle(el).visibility === 'hidden') return false;
      for (let o = el; o && o.id !== 'ui'; o = o.parentElement) if (getComputedStyle(o).opacity === '0') return false;
      return true;
    };
    let mode = ''; // '' = as it is · 'hard: ' = with a foreign, wide font and 110 % text
    /**
     * Release check of one screen: everything inside the window, type from 13 px, no text cut by its own field,
     * nothing sticks out of the box that lays it out, tap targets from 44 px and 8 px apart, at most 6 things in the head.
     */
    const check = (screen) => {
      const name = mode + screen, all = $$('#ui *').filter(shown), px = (v) => Math.round(v * 10) / 10;
      for (const el of all) {
        if (el.matches('.sheet, canvas, .marker, .marker *')) continue;
        const b = el.getBoundingClientRect(), cs = getComputedStyle(el), own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()), who = `<${el.className || el.tagName}>`;
        if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) fail(`${name}: ${who} runs out of the window (${px(b.left)}, ${px(b.top)}, ${px(b.right)}, ${px(b.bottom)} in ${innerWidth} × ${innerHeight})`);
        if (own && parseFloat(cs.fontSize) < 13) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" is set in ${cs.fontSize} (at least 13 px)`);
        if (own && cs.display !== 'inline') {
          range.selectNodeContents(el);
          const r = range.getBoundingClientRect(), line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, wraps = r.height > line * 1.6;
          if (r.width > b.width + 1.5 || (wraps && r.height > b.height + 2.5)) fail(`${name}: "${el.textContent.trim().slice(0, 24)}" in ${who} is cut (text ${px(r.width)} × ${px(r.height)}, field ${px(b.width)} × ${px(b.height)})`);
        }
        if (/flex|grid/.test(cs.display) && !el.matches('.list')) for (const k of el.children) { // what a box lays out stays inside it
          if (!shown(k) || /absolute|fixed/.test(getComputedStyle(k).position)) continue;
          const q = k.getBoundingClientRect(), out = Math.max(b.left - q.left, b.top - q.top, q.right - b.right, q.bottom - b.bottom);
          if (out > 1) fail(`${name}: <${k.className || k.tagName}> sticks ${px(out)} px out of ${who} (${px(q.width)} × ${px(q.height)} in ${px(b.width)} × ${px(b.height)})`);
        }
      }
      const taps = all.filter((el) => el.matches('[data-act]'));
      for (const el of taps) { const b = el.getBoundingClientRect(); if (b.width < 43.5 || b.height < 43.5) fail(`${name}: tap target <${el.className}> "${el.textContent.slice(0, 16)}" is ${px(b.width)} × ${px(b.height)} (at least 44)`); }
      for (const a of taps) for (const c of taps) {
        if (a === c || a.contains(c) || c.contains(a)) continue;
        const p = a.getBoundingClientRect(), q = c.getBoundingClientRect(), gx = Math.max(q.left - p.right, p.left - q.right), gy = Math.max(q.top - p.bottom, p.top - q.bottom);
        if (Math.max(gx, gy) < 7.5) fail(`${name}: "${a.textContent.slice(0, 14)}" and "${c.textContent.slice(0, 14)}" are closer than 8 px (${px(Math.max(gx, gy))})`);
      }
      const head = [...$$('.bar > *'), ...$$('.ctl > *')].filter(shown).length;
      if (head > 6) fail(`${name}: ${head} things in the head (at most 6)`);
    };
    const tap = (name, arg) => { const b = $$(`#ui [data-act="${name}"]`).find((x) => shown(x) && (arg === undefined || x.dataset.arg === String(arg))); if (!b) fail(`${mode}no button "${name}${arg ?? ''}" on the screen`); b.click(); g.frame(0); };
    const frames = (sec) => { for (let i = 0; i < sec * 10; i++) g.frame(0.1); };
    const run = (sec) => { for (let i = 0; i < sec * CONFIG.tickRate && g.state.phase === 'play'; i++) g.update(); g.frame(0); };
    const said = () => ($('.say.on') ? $('.say p').textContent : '');
    const step = (id) => { g.hud.hush(); g.frame(0.05); if (g.guide.step !== id) fail(`${mode}the intro must stand at "${id}" (it stands at "${g.guide.step}")`); if (said() !== TEXT.guide[id]) fail(`${mode}step "${id}" must say its sentence, not "${said()}"`); };
    const tower = (at) => { g.hand.lift('bolt', at.x + 40, at.y + 200); g.hand.move(at.x + 10, at.y + 90); g.frame(0); g.hand.move(at.x, at.y + 52); g.frame(0); const ok = g.hand.spot?.ok; g.hand.up(); g.frame(0); return ok; };
    const pull = (a, b) => { g.hand.down(a.x, a.y); for (let i = 1; i <= 8; i++) g.hand.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); g.frame(0); g.hand.up(); g.frame(0); };
    const H = CONFIG.hills, mill = CONFIG.yards.mill, d0 = CONFIG.depots.d0;

    const pass = () => {
      g.dice = window.__dice || 20261227;
      // Start from nothing, whatever was tapped before: no save, no memory of the player.
      g.reset(); g.frame(0);
      if (!$('[data-act="play"]') || !$('[data-act="manual"]') || $('[data-act="resume"]') || !$('.ver').textContent.includes(CONFIG.version)) fail('The first title must show "Spielen", "So spielst du" and the version, nothing else');
      check('title');

      // "So spielst du": five cards with a picture, then the lookup with every thing, place, enemy and sign.
      tap('manual');
      for (let i = 0; i < TEXT.cards.length; i++) {
        if (!$('.book .shot canvas') || !$('.book h3')) fail('A card of "So spielst du" needs a picture and a title');
        check(`manual card ${i + 1}`);
        tap('manualNext');
      }
      for (const tab of Object.keys(TEXT.tabs)) {
        tap('manualTab', tab); check(`lookup ${tab}`);
        if ($$('.entry').length !== TEXT.look[tab].length || $$('.entry canvas').length !== TEXT.look[tab].length) fail(`lookup ${tab}: every entry needs name, picture and a sentence`);
        const list = $('.list').getBoundingClientRect(), end = $$('.entry').at(-1).getBoundingClientRect();
        if (!mode && end.bottom > list.bottom + 1) fail(`lookup ${tab}: the entries do not fit (${Math.round(end.bottom - list.bottom)} px too long)`);
      }
      tap('closeManual');
      if (g.ui.sheet !== 'title') fail('Closing "So spielst du" must lead back to the title');

      // The first game is the guided one. It says its goal, then asks for the tower; after 8 seconds it asks louder.
      tap('play');
      if (!g.state.guide || g.state.phase !== 'intro') fail('The first game must be the guided one');
      step('goal'); check('intro goal');
      frames(CONFIG.guide.steps[0].time); step('tower');
      if (g.guide.bold) fail('The step must not be bold from the start');
      frames(CONFIG.guide.nudge + 0.2);
      if (!g.guide.bold || $('.say').dataset.kind !== 'bold') fail('After 8 seconds without the move the step must show itself again, bolder');
      check('intro tower, bold');
      // A wrong move: the first line cannot go to the mill. The game says why and stays at the step.
      const gold = g.state.gold, cost = price(g.state, 'bolt');
      if ($('[data-arg="bolt"] b').textContent !== num(cost)) fail('The slot must show the price of the tower');
      // Something hangs on the finger: the bar turns into the place to give it up. Letting go there builds nothing.
      g.hand.lift('bolt', H[0].x + 40, H[0].y + 300); g.hand.move(H[0].x, H[0].y + 52); g.frame(0);
      if (!$('.drop.on') || shown($('.slot'))) fail('While a tower hangs on the finger the bar must offer to give it up');
      check('carrying a tower');
      g.hand.up(true); g.frame(0);
      if (g.state.towers.length || g.state.gold !== gold || $('.drop.on')) fail('Letting go on the bar must build nothing and cost nothing');
      if (shown($('[data-arg="train"]')) || shown($('[data-arg="wagon"]'))) fail('The intro shows only what it has explained: no train and no wagon in the bar yet');
      if (!tower(H[0]) || g.state.towers.length !== 1) fail('The tower must stand on the hill');
      if (g.state.gold !== gold - cost) fail(`The tower cost ${gold - g.state.gold}, the slot said ${cost}`);
      step('line');
      pull(d0, mill);
      if (g.state.lines.length || !$('.say.on') || $('.say').dataset.kind !== 'why') fail('A first line to the mill must be refused with a reason');
      pull(d0, H[0]);
      if (g.state.phase !== 'play' || g.state.lines.length !== 1) fail('The line from the depot to the tower must start the game');
      step('fire'); check('intro fire');
      // A second finger changes nothing; a cancelled touch leaves no half line behind.
      const cv = document.getElementById('game'), v = g.view.view, touch = (type, x, y, id) => (type === 'pointerdown' ? cv : window).dispatchEvent(new PointerEvent(type, { clientX: v.ox + x * v.k, clientY: v.oy + y * v.k, pointerId: id, bubbles: true }));
      touch('pointerdown', d0.x, d0.y, 1); touch('pointermove', d0.x - 60, d0.y, 1);
      touch('pointerdown', 900, 500, 2); touch('pointermove', mill.x, mill.y, 2); touch('pointerup', mill.x, mill.y, 2);
      if (g.hand.mode !== 'new' || g.state.lines.length !== 1) fail('A second finger must not draw or end the line of the first');
      touch('pointercancel', 0, 0, 1);
      if (g.hand.active() || g.state.lines.length !== 1) fail('A cancelled touch must leave nothing behind');
      // The intro cannot be lost: thirty enemies at the gate take it down to its floor, not further.
      for (let i = 0; i < 30; i++) g.state.enemies.push({ id: 5000 + i, road: 'se', kind: 'runner', d: 640, hp: 999, max: 999, off: 0 });
      run(3);
      if (g.state.phase !== 'play' || g.state.gate !== CONFIG.guide.gate) fail(`The intro must not be lost (gate ${g.state.gate}, ${g.state.phase})`);
      g.state.enemies.length = 0; g.state.gate = CONFIG.gate.hp; g.state.stats.leak = {};
      run(12); step('loot');
      if (!$('.purse.mark')) fail('The step about gold for beaten enemies must mark the purse');
      frames(CONFIG.guide.steps.find((x) => x.id === 'loot').time + 0.1); step('foe'); check('intro foe');
      frames(CONFIG.guide.steps.find((x) => x.id === 'foe').time + 0.1); step('mill'); check('intro mill');
      pull(d0, mill);
      if (g.state.lines.length !== 2) fail('The line to the mill must stand');
      step('gold');
      if (!$('.purse.mark')) fail('The step about gold must mark the purse');
      let waited = 0; for (; waited < 80 && g.guide.step === 'gold'; waited++) { run(1); g.frame(0.05); }
      if (waited > 8) fail(`No step of the intro waits longer than 8 seconds: the gold for the second tower took ${waited}`);
      step('buy');
      const second = H[1];
      if (!tower(second)) fail('The second tower must stand');
      step('link');
      pull(H[0], second);
      if (g.state.towers.some((t) => !g.state.lines.some((l) => l.stops.includes(t.id)))) fail(`The second tower must hang on a line (lines ${JSON.stringify(g.state.lines.map((l) => l.stops))}, towers ${g.state.towers.map((q) => `${q.id} ${q.x}/${q.y}`)}, gold ${Math.floor(g.state.gold)})`);
      for (const id of ['raid', 'end']) { step(id); check(`intro ${id}`); frames(CONFIG.guide.steps.find((x) => x.id === id).time + 0.1); }
      g.frame(0.05); g.frame(0.05);
      if (g.state.guide || !g.meta.guided || g.guide.step) fail('After its last step the intro must be over for good');
      check('game after the intro');

      // The menu: the game stands still; continue, restart, intro, manual, version. Restart asks first.
      tap('menu');
      for (const a of ['go', 'restart', 'intro', 'manual', 'home']) if (!$(`.sheet [data-act="${a}"]`)) fail(`The menu lacks "${a}"`);
      if (!$('.sheet .ver').textContent.includes(CONFIG.version) || !g.stopped()) fail('The menu must show the version and stop the game');
      check('menu');
      tap('manual'); check('manual from the menu'); tap('closeManual');
      if (g.ui.sheet !== 'menu') fail('Closing "So spielst du" must lead back to the menu');
      tap('restart'); check('question');
      if (!g.ui.sheet.startsWith('ask')) fail('Restart must ask first');
      tap('no'); tap('go');
      if (g.stopped()) fail('"Weiter" must go on with the game');
      // Going to the background stops the game.
      const t0 = g.state.t; g.away(); g.frame(0);
      if (g.ui.sheet !== 'menu' || !g.stopped() || g.state.t !== t0) fail('Going to the background must stop the game');
      tap('go');

      // After a breakthrough the game says where and why.
      g.state.enemies.push({ id: 6000, road: 'ne', kind: 'runner', d: 640, hp: 999, max: 999, off: 0 }); run(1); g.frame(0.05);
      if (!said().startsWith(TEXT.breach({ road: 'ne', towers: 0 }).slice(0, 24))) fail(`After a breakthrough the line must say where and why, not "${said()}"`);
      check('line after a breakthrough');
      g.state.gate = CONFIG.gate.hp; frames(CONFIG.tips.news + 0.2);
      if (g.ui.news) fail('The line after a breakthrough must go by itself');

      // A tapped tower: its sheet lies where the bar is. What the next level makes of it, price and refund; what it says is what happens.
      const t = g.state.towers[0];
      g.state.gold = 5; g.hand.picked = t.id; g.frame(0); g.frame(0);
      if (!$('.tools.on') || shown($('.slot')) || !$('.tools .none') || $('.tools .lack').textContent !== TEXT.noGold(upPrice(t) - 5)) fail('A tower sheet without gold must name what is missing');
      check('tower sheet, no gold');
      g.state.gold = 1000; g.frame(0);
      const before = towerSheet(g.state, t);
      if ($('[data-act="up"] b').textContent !== num(before.up) || $('.tools p').textContent !== before.vals.join(' · ') || $('.tools .note').textContent !== before.place) fail('The tower sheet must show price and effect of the upgrade and what its place gives');
      check('tower sheet');
      const upAt = $('[data-act="up"]').getBoundingClientRect(), sellAt = $('[data-act="sell"]').getBoundingClientRect();
      tap('up');
      const after = towerSheet(g.state, t);
      if (g.state.gold !== 1000 - before.up) fail(`The upgrade cost ${1000 - g.state.gold}, the sheet said ${before.up}`);
      before.vals.forEach((v, i) => { if (v.split(' → ')[1] !== after.vals[i].split(' ').slice(1).join(' ').split(' → ')[0]) fail(`Upgrade: the sheet promised "${v}", the tower now shows "${after.vals[i]}"`); });
      tap('up'); g.frame(0);
      // At the last level nothing moves under the finger: the upgrade button stays (and is shut), selling stays where it was and asks first.
      const upNow = $('[data-act="up"]').getBoundingClientRect(), sellNow = $('[data-act="sell"]').getBoundingClientRect();
      if (!$('[data-act="up"]').disabled || !$('[data-act="up"]').textContent.includes(TEXT.full)) fail('A tower at the last level must say so on its upgrade button');
      if (sellNow.left < upNow.right + 20 || Math.abs(sellNow.right - sellAt.right) > 80 || upNow.left > sellAt.left) fail('Selling must keep its own place, away from the upgrade');
      void upAt;
      check('tower sheet, full');
      $('[data-act="up"]').click(); g.frame(0);
      const pay = towerSheet(g.state, t).sell, had = g.state.gold, n = g.state.towers.length;
      if (g.state.towers.length !== n || g.state.gold !== had) fail('A tap on the shut upgrade button must do nothing');
      if ($('[data-act="sell"] b').textContent !== TEXT.plus(pay)) fail('The sheet must show what selling pays');
      tap('sell');
      if (g.state.towers.length !== n || !$('[data-act="sell"].sure') || !$('[data-act="sell"]').textContent.includes(TEXT.sellSure)) fail('Selling must ask first');
      check('tower sheet, selling asks');
      frames(4.2);
      if ($('[data-act="sell"].sure') || g.state.towers.length !== n) fail('The question must lapse after a few seconds');
      tap('closeTower');
      if ($('.tools.on') || !shown($('.slot'))) fail('"Schließen" must close the sheet of the tower and bring the bar back');
      g.hand.picked = t.id; g.frame(0); tap('sell'); tap('sell');
      if (g.state.gold !== had + pay || g.state.towers.length !== n - 1) fail(`Selling paid ${g.state.gold - had}, the sheet said ${pay}`);

      // No gold: every slot says what is missing. The biggest numbers still fit.
      g.state.gold = 0; g.state.freeLines = 0; g.state.tray.train = 0; g.frame(0);
      $('[data-arg="train"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })); g.frame(0);
      if (said() !== TEXT.noGold(price(g.state, 'train'))) fail(`A slot without gold must say what is missing, not "${said()}"`);
      check('slot without gold');
      g.state.gold = 99999; g.state.bought.train = 40; g.state.bought.wagon = 40; g.state.bought.line = 9; g.frame(0);
      if ($('.purse b').textContent !== '99.999') fail('Gold must be written the German way (99.999)');
      check('biggest numbers');
      g.state.bought.train = 0; g.state.bought.wagon = 0; g.state.bought.line = 0;

      // Special choice: two cards, each with what it changes. A tap chooses, „Nehmen“ takes it.
      const s = g.state;
      for (const offer of [['gold', 'marsh'], ['clear', 'depot']]) {
        s.offer = offer; s.phase = 'reward'; g.hud.hush(); g.frame(0); g.frame(0);
        if ($$('.sheet .card').length !== 2 || said() !== TEXT.reward) fail('The special choice needs two cards and its line');
        check(`special choice ${offer.join(' or ')}`);
        const chosen = () => g.ui.pick, taps = () => { tap('reward', 1); return chosen(); };
        if (taps() !== -1) fail('The special choice must not take a tap in the moment it opens');
        window.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9 })); // a finger that was on its way lies on the picture
        frames(CONFIG.choiceWait + 0.1);
        if (taps() !== -1) fail('The special choice must wait until no finger lies on the picture');
        if (offer[0] === 'gold') window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9 })); else frames(CONFIG.choiceMax); // it lifts – or it was lost: the choice never locks
        g.frame(0.05); taps(); g.frame(0);
        if (s.phase !== 'reward' || chosen() !== 1 || $$('.card.picked').length !== 1 || $('.take').disabled) fail('A tap on a card must only choose it');
        check(`special choice ${offer[1]} chosen`); tap('take'); window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9 }));
        if (s.phase !== 'play' || !s.valley[offer[1]]) fail('„Nehmen“ must take the chosen change');
      }

      // Lost: reason, advice, numbers of this game, one tap to the next game.
      s.gate = 1; s.enemies.push({ id: 7000, road: 'sw', kind: 'runner', d: 640, hp: 999, max: 999, off: 0 });
      run(6); g.frame(0);
      if (s.phase !== 'lost' || !$('.sheet.lost .advice') || $$('.stats b').length !== 3) fail('The end must name reason, advice and three numbers');
      if ($$('.stats b')[1].textContent !== num(s.stats.kills)) fail('The end sheet must show the kills of this game');
      check('lost');
      tap('again');
      if (g.state.phase !== 'intro' || g.state.guide || g.ui.sheet) fail('"Noch eine Partie" must start a new game with one tap');
      // Won.
      if (!tower(H[0])) fail('A tower must stand in the new game'); pull(d0, H[0]);
      g.state.wave = CONFIG.waves.count; g.state.plan = null; g.state.spawns.length = 0; g.state.enemies.length = 0; g.state.stats.scouts = true;
      run(1); g.frame(0);
      if (g.state.phase !== 'won') fail('After the last attack the game must be won');
      check('won');
      tap('home');
      if (g.ui.sheet !== 'title' || $('[data-act="resume"]')) fail('After a finished game the title offers a new one');

      // A running game on the title: continue, or a new game that asks first.
      tap('play'); tower(H[0]); pull(d0, H[0]); run(2);
      tap('menu'); tap('home');
      if (!$('[data-act="resume"]') || !$('[data-act="fresh"]') || !$('.panel .small')) fail('The title must offer the saved game');
      check('title with a saved game');
      tap('fresh'); check('question on the title'); tap('no'); tap('resume');
      if (g.ui.sheet || g.state.phase !== 'play') fail('"Weiterspielen" must lead into the game');
      // The error sheet.
      g.ui.note = TEXT.error; g.ui.sheet = 'error'; g.frame(0); check('error');
      g.reset(); g.frame(0);
    };
    try {
      pass();
      const soften = harden();
      mode = 'hard: ';
      try { pass(); } finally { soften(); }
    } finally { still.remove(); g.dice = 0; g.reset(); }
  };
}
