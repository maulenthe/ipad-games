// Title, pause menu, map picker, "So spielst du", questions before something is lost, the end of a game, the error screen.
import { GAME, CONFIG } from './config.js';
import { TEXT, buildingName } from './texts.js';
import { icon } from './icons.js';
import { menuArt, mapThumb } from './menu-art.js';
import { manualArt } from './manual-art.js';
import { enemySpriteName, keepSpriteName, towerSpriteName } from './sprites.js';
import { defeatCause, lastNight } from './sim/campaign.js';
import { buildingDef } from './sim/rules.js';

const spriteUrl = (name) => new URL('../assets/' + name + '.png', import.meta.url).href;
const picture = (name) => { const i = document.createElement('img'); i.alt = ''; i.src = spriteUrl(name); return i; };

/**
 * @param ui { el, openPanel(panel, locked), closeModal, buildingIcon(type, def, path, own), showNightReport }
 * @param handlers see main.js
 */
export function createMenus(ui, handlers) {
  const { el, openPanel, closeModal } = ui;
  const btn = (label, onclick, accent = false, sub = '') =>
    el('button', { class: 'btn wide' + (accent ? ' accent' : ''), onclick }, el('span', {}, label), ...(sub ? [el('small', {}, sub)] : []));
  const panel = (cls, ...content) => el('div', { class: 'panel ' + cls }, ...content.filter(Boolean));
  const version = () => el('p', { class: 'version' }, TEXT.version(GAME.version));
  let difficulty;

  // --- Title -------------------------------------------------------------------------------------
  function openTitle() {
    const { canResume, fresh, progress, notice } = handlers.sessionInfo();
    const actions = fresh
      ? [btn(TEXT.play, () => { closeModal(); handlers.onIntro(); }, true), btn(TEXT.manual, () => openManual(openTitle))]
      : [...(canResume ? [btn(TEXT.resume, closeModal, true, progress)] : []),
        btn(TEXT.pickMap, () => openPicker(openTitle), !canResume),
        btn(TEXT.manual, () => openManual(openTitle)),
        btn(TEXT.intro, () => (canResume ? ask(TEXT.ask.intro, startIntro, openTitle) : startIntro()))];
    openPanel(panel('home-panel',
      el('div', { class: 'home-layout' },
        el('div', { class: 'home-intro' }, el('h1', {}, TEXT.title), menuArt(undefined, { showRealm: true }), el('p', {}, TEXT.claim),
          ...(notice ? [el('p', { class: 'home-notice' }, notice)] : [])),
        el('div', { class: 'home-actions' }, ...actions, version()))), true);
  }
  function startIntro() { closeModal(); handlers.onIntro(); }

  // --- Pause menu ----------------------------------------------------------------------------------
  function openPause() {
    const { progress, playing, lost } = handlers.sessionInfo();
    openPanel(panel('pause-panel',
      el('h2', {}, TEXT.pause), el('p', { class: 'muted' }, progress),
      ...(playing && lost !== null ? [el('p', { class: 'muted' }, TEXT.pauseStars(lost))] : []),
      btn(TEXT.next, closeModal, true),
      ...(playing ? [btn(TEXT.restart, () => ask(TEXT.ask.restart, () => { closeModal(); handlers.onRestart(); }, openPause))] : []),
      btn(TEXT.pickMap, () => openPicker(openPause)),
      btn(TEXT.intro, () => ask(TEXT.ask.intro, startIntro, openPause)),
      btn(TEXT.manual, () => openManual(openPause)),
      version()));
  }

  /** A question before something is lost: the safe answer is the quiet one. */
  function ask({ q, sub, yes, no = TEXT.ask.no }, onYes, back) {
    openPanel(panel('ask-panel', el('h2', {}, q), el('p', {}, sub), btn(yes, onYes, true), btn(no, back)), true);
  }

  // --- Map picker ------------------------------------------------------------------------------------
  function openPicker(back) {
    const { records, unlocked, canResume, campaign, difficulty: current } = handlers.sessionInfo();
    difficulty ??= current;
    const order = [...CONFIG.campaignOrder, 'endless'];
    const launch = (id) => { closeModal(); handlers.onNewGame(difficulty, id); };
    const cards = order.map((id, i) => {
      const map = CONFIG.campaigns[id], text = TEXT.maps[id];
      const stars = records[id + ':' + difficulty] ?? 0;
      const locked = !unlocked(id);
      return el('section', { class: locked ? 'locked' : '', 'data-map': id },
        mapThumb(id, locked),
        el('h3', {}, id === 'endless' ? text.name : TEXT.picker.number(i + 1, text.name),
          ...(stars && id !== 'endless' ? [el('span', { class: 'map-stars', 'aria-label': TEXT.end.stars(stars) }, ...[0, 1, 2].map(n => starIcon(n < stars)))] : [])),
        el('p', { class: 'map-goal' }, text.goal),
        el('p', { class: 'map-story' }, TEXT.picker.roads(map.terrain.roads.length) + ' · ' + text.story),
        locked ? el('p', { class: 'map-locked' }, icon('lock'), el('span', {}, TEXT.picker.lockedBy(TEXT.maps[order[i - 1]].name)))
          : el('button', { class: 'btn' + (stars ? '' : ' accent'), onclick: () => (canResume ? ask(TEXT.ask.newMap(text.name), () => launch(id), () => openPicker(back)) : launch(id)) },
            canResume && campaign === id ? TEXT.restart : TEXT.picker.play));
    });
    const levels = el('div', { class: 'segments', role: 'group', 'aria-label': TEXT.difficulty.title }, ...Object.keys(CONFIG.difficulty).map(id =>
      el('button', { class: 'btn' + (id === difficulty ? ' active' : ''), 'aria-pressed': String(id === difficulty), onclick: () => { difficulty = id; openPicker(back); } }, TEXT.difficulty[id].name)));
    openPanel(panel('picker-panel',
      el('header', { class: 'panel-head' }, el('h2', {}, TEXT.picker.title), levels,
        el('button', { class: 'btn icon-btn', 'aria-label': TEXT.back, onclick: back }, icon('close'))),
      el('p', { class: 'muted' }, TEXT.difficulty[difficulty].desc + ' ' + TEXT.picker.sub(CONFIG.campaignOrder.length)),
      el('div', { class: 'map-cards' }, ...cards)), true);
  }
  const starIcon = (on) => { const s = icon('star'); s.classList.add(on ? 'star-on' : 'star-off'); return s; };

  // --- "So spielst du" ---------------------------------------------------------------------------------
  function openManual(back, tab = 'cards', at = 0) {
    const tabs = el('div', { class: 'segments', role: 'tablist' }, ...Object.entries(TEXT.manualTabs).map(([id, label]) =>
      el('button', { class: 'btn' + (id === tab ? ' active' : ''), role: 'tab', 'aria-selected': String(id === tab), 'data-tab': id, onclick: () => openManual(back, id, 0) }, label)));
    const head = el('header', { class: 'panel-head' }, el('h2', {}, TEXT.manual), tabs,
      el('button', { class: 'btn icon-btn', 'aria-label': TEXT.close, onclick: back }, icon('close')));
    const body = tab === 'cards' ? manualCard(back, at) : lookup(back, at);
    openPanel(panel('manual-panel', head, ...body), true);
  }

  function manualCard(back, at) {
    const cards = TEXT.manualCards, card = cards[at];
    return [
      el('article', { class: 'manual-card', 'data-card': card.id },
        manualArt(card.id, TEXT.compass[0]),
        el('div', { class: 'manual-text' }, el('h3', {}, card.title), el('ul', {}, ...card.lines.map(line => el('li', {}, line))))),
      el('footer', { class: 'manual-foot' },
        el('button', { class: 'btn', onclick: () => openManual(back, 'cards', at - 1), ...(at ? {} : { disabled: '' }) }, TEXT.back),
        el('span', { class: 'muted' }, TEXT.cardOf(at + 1, cards.length)),
        at < cards.length - 1 ? el('button', { class: 'btn accent', onclick: () => openManual(back, 'cards', at + 1) }, TEXT.next)
          : el('button', { class: 'btn accent', onclick: back }, TEXT.close))];
  }

  function lookup(back, at) {
    const L = TEXT.lookup, K = CONFIG.castle;
    const names = Object.keys(L.lists), list = names[at];
    const row = (art, name, meta, ...lines) => el('li', {}, el('span', { class: 'look-art' }, art),
      el('div', {}, el('p', { class: 'look-name' }, el('b', {}, name), ...(meta ? [el('span', {}, meta)] : [])), ...lines.filter(Boolean).map(line => el('p', {}, line))));
    const rows = {
      signs: () => L.signs.map(([sign, name, what]) => row(icon(sign), name, '', what)),
      buildings: () => Object.keys(CONFIG.buildings).flatMap((type) => {
        const def = CONFIG.buildings[type], text = TEXT.buildings[type];
        const meta = def.settler ? L.free : type === 'palisade' ? TEXT.sheet.from(def.cost) : L.price(def.cost);
        const extra = type === 'palisade' ? L.wallLine(def.hp) : type === 'barracks' ? L.squadLine : '';
        // The tower as it stands at the start: of wood, like the keep.
        return [row(ui.buildingIcon(type, def, null, type === 'archer' ? towerSpriteName(0) : null), text.name, meta, text.desc, extra),
          ...Object.keys(CONFIG.upgrades[type] ?? {}).map(path => row(ui.buildingIcon(type, def, path), buildingName(type, 2, path), L.upgradePrice(buildingDef(type, 2, path).cost), TEXT.upgrades[type][path].desc))];
      }),
      keep: () => K.stages.map((stage, i) => row(picture(keepSpriteName(i)), TEXT.stages[i], '',
        L.stage(stage.cost, stage.unlock ? TEXT.unlocks[stage.unlock].name : ''), L.stageGives(CONFIG.economy.castleIncome + stage.income, Math.round(K.hp * stage.hp)))),
      enemies: () => Object.keys(CONFIG.enemies).map((type) => {
        const def = CONFIG.enemies[type], text = TEXT.enemies[type];
        return row(picture(enemySpriteName(type)), text.name, L.enemyLife(def.hp), text.desc + (def.armor ? ' ' + TEXT.armor(def.armor) : ''), text.answer);
      }),
    };
    return [
      el('div', { class: 'segments look-tabs', role: 'tablist' }, ...names.map((id, i) =>
        el('button', { class: 'btn' + (i === at ? ' active' : ''), role: 'tab', 'aria-selected': String(i === at), 'data-list': id, onclick: () => openManual(back, 'lookup', i) }, L.lists[id]))),
      el('ul', { class: 'look-list', 'data-list': list }, ...rows[list]())];
  }

  // --- End of a game ---------------------------------------------------------------------------------
  function showEnd(state) {
    const E = TEXT.end;
    const won = state.phase === 'won';
    const endless = state.campaign === 'endless';
    const result = state.result ?? {};
    const st = state.stats;
    const all = lastNight(state);
    const map = TEXT.maps[state.campaign].name;
    const index = CONFIG.campaignOrder.indexOf(state.campaign);
    const nextId = won && index >= 0 ? CONFIG.campaignOrder[index + 1] : undefined;
    const goal = TEXT.stages[CONFIG.campaigns[state.campaign].targetLevel ?? 0];
    const art = menuArt(state.phase, { castleName: keepSpriteName(state.castle.stage) });
    art.classList.add('end-art');
    const lines = [];
    if (result.objectiveMissed) lines.push(el('p', {}, E.missedLine(all, goal)));
    else if (won) {
      lines.push(el('p', {}, CONFIG.campaigns[state.campaign].targetLevel ? E.wonGoal(all, goal) : E.wonLine(all)),
        el('p', { class: 'end-stars', 'aria-label': E.stars(result.stars) }, ...[0, 1, 2].map(n => starIcon(n < result.stars))),
        el('p', { class: 'muted' }, E.starKeep[result.castle ? 0 : 1]), el('p', { class: 'muted' }, E.starBuildings[result.buildings ? 0 : 1]));
    } else {
      const c = defeatCause(state);
      lines.push(el('p', { class: 'muted' }, endless ? E.endlessNights(state.night - 1) + ' · ' + E.best(handlers.sessionInfo().records['endless:' + state.difficulty] ?? 0) : E.lostLine(state.night, all)));
      if (c.enemy != null && c.side != null) {
        const boss = CONFIG.enemies[c.enemy].boss;
        lines.push(el('p', { class: 'end-why' }, E.why[c.cause](boss ? TEXT.enemies[c.enemy].name : TEXT.enemies[c.enemy].plural, TEXT.compass[c.side])),
          el('p', { class: 'end-advice' }, E.advice[c.cause === 'breach' && !state.slots.some(s => s.building?.type === 'barracks') ? 'breachAlone' : c.cause]));
      }
      if (c.towers > 0) lines.push(el('p', { class: 'muted' }, (c.cause === 'bossTowers' ? E.unusedStrong : E.unused)(c.gold, c.towers)));
      else if (c.points > 0) lines.push(el('p', { class: 'muted' }, E.unusedPoints(c.points)));
    }
    const stat = (label, value) => el('div', {}, el('dd', {}, TEXT.num(value)), el('dt', {}, label));
    const newGame = (id) => () => { closeModal(); handlers.onNewGame(state.difficulty, id); };
    const next = nextId && TEXT.maps[nextId];
    openPanel(panel('end-panel',
      el('h2', {}, won ? E.won : result.objectiveMissed ? E.missed : E.lost), art, ...lines,
      el('dl', { class: 'end-stats' }, stat(E.stats.kills, st.kills), stat(E.stats.built, st.built), stat(E.stats.lost, st.lost), stat(E.stats.gold, st.goldEarned)),
      ...(won && !next && TEXT.maps[state.campaign].epilogue ? [el('p', { class: 'end-why' }, TEXT.maps[state.campaign].epilogue)] : []),
      ...(next ? [el('p', { class: 'muted' }, E.opened(next.name, next.story)), btn(E.nextMap(next.name), newGame(nextId), true)]
        : won ? [btn(TEXT.pickMap, () => openPicker(() => showEnd(state)), true)]
          : [btn(E.again(map), newGame(state.campaign), true)]),
      el('div', { class: 'btn-row' },
        ...(state.report ? [btn(E.lastNight, () => ui.showNightReport(state.report, { state, back: () => showEnd(state) }))] : []),
        btn(TEXT.toTitle, openTitle))), true);
  }

  // --- Error screen (STANDARDS §2) -----------------------------------------------------------------
  function showError() {
    openPanel(panel('ask-panel', el('h2', {}, TEXT.error.title), el('p', {}, TEXT.error.sub),
      btn(TEXT.error.on, () => { closeModal(); handlers.onErrorContinue(); }, true),
      btn(TEXT.error.reload, () => { closeModal(); handlers.onErrorReload(); })), true);
  }

  return { openTitle, openPause, openPicker, openManual, ask, showEnd, showError };
}
