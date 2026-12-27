// DOM HUD: head bar, build bar, sheets, the morning's question, the introduction's card and finger. Every word comes from texts.js.
import { THEME } from './theme.js';
import { buildingSpriteName, drawBuildingSprite, enemySpriteName, keepSpriteName, spriteReady, drawSprite, loadSprite, towerSpriteName } from './sprites.js';
import { archerBow } from './drawing.js';
import { CONFIG } from './config.js';
import { TEXT, buildingName } from './texts.js';
import { icon } from './icons.js';
import { lastNight } from './sim/campaign.js';
import { bonusParts, siteIncome, slotLinks, towerRange } from './sim/synergies.js';
import { councilGoldPerHouse } from './sim/council.js';
import { houseIncome } from './sim/day.js';
import { siteRule, terrainOf } from './sim/terrain.js';
import { castleArrowDamage, castleRange, councilFocus } from './sim/council.js';
import { closedReason, keepStage, nextStage, unlockStage, upgradeClosed } from './sim/keep.js';
import { advise, bossView, growStep, protectionAfter, sideName } from './sim/morning-choice.js';
import { bossPlan } from './sim/boss-plan.js';
import { freeSquads, squadStatus } from './sim/troops.js';
import { goesAround, walkersAround } from './sim/detour.js';
import { buildCostOf, rebuildCostOf, maxHpOf, buildingDef, upgradeOptions } from './sim/rules.js';
import { councilPanel } from './ui-council.js';
import { isRingWall } from './sim/wall-line.js';
import { nightReportPanel } from './ui-report.js';
import { createMenus } from './ui-menu.js';

const fmt = TEXT.num;

const el = (tag, attrs = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...children);
  return n;
};

const spriteUrl = (name) => new URL('../assets/' + name + '.png', import.meta.url).href;
/** A price with the coin in front of it. */
const price = (text, cls = 'price') => el('span', { class: cls }, icon('coin'), text);

export function createUI(root, handlers) {
  // --- Head bar: gold, night, life of the keep; at night pause and speed; the menu -------------------
  const goldText = el('b', {}); const nightText = el('b', {}); const keepText = el('b', {});
  // What the next morning brings as the village stands (houses, keep, council): one number, so nobody has to add it up.
  const goldNext = el('small', { class: 'gold-next' });
  const keepMeter = el('i', { class: 'keep-meter' });
  // The way to the goal in words under the life bar: "Stufe 2 von 5" (Gegenprobe 2: five pips explained nothing).
  const keepPips = el('span', { class: 'keep-stage' });
  const nightBtn = el('button', { class: 'res', onclick: () => handlers.onNightReport(), 'aria-label': TEXT.hud.lastReport }, icon('moon'), nightText);
  const resPill = el('div', { class: 'pill resources', id: 'hud-resources' },
    el('span', { class: 'res', 'aria-label': TEXT.hud.gold }, icon('coin'), goldText, goldNext), nightBtn,
    el('button', { class: 'res keep-res', onclick: () => handlers.onShowKeep(), 'aria-label': TEXT.hud.keep }, icon('keep'), keepText, el('span', { class: 'keep-bars' }, el('span', { class: 'keep-track' }, keepMeter), keepPips)));
  const pauseBtn = el('button', { class: 'btn speed', 'data-speed': '0', 'aria-label': TEXT.hud.pauseOn, onclick: () => handlers.onPause() }, icon('pause'));
  const speedBtn = el('button', { class: 'btn speed', 'data-speed': 'next', 'aria-label': TEXT.hud.speedLabel, onclick: () => handlers.onSpeedNext() }, '');
  const speeds = el('div', { class: 'speeds hidden' }, pauseBtn, speedBtn);
  const choice = el('section', { class: 'choice hidden', 'aria-live': 'polite' });
  const guideBox = el('aside', { class: 'guide hidden', 'aria-live': 'polite' });
  // The boss while he lives: his life as a wide bar at the top (a tap on him is not needed to see how the fight stands).
  const bossMeter = el('i'); const bossName = el('b'); const bossLife = el('span'); const bossFace = el('img', { alt: '' });
  const bossBar = el('div', { class: 'boss-bar hidden', role: 'status' }, bossFace, el('div', {}, el('p', {}, bossName, bossLife), el('span', { class: 'boss-track' }, bossMeter)));
  const bar = el('div', { class: 'hud-bar' }, resPill, choice, guideBox, bossBar,
    el('div', { class: 'hud-right' }, speeds, el('button', { class: 'btn menu-open', 'aria-label': TEXT.menu, onclick: () => handlers.onMenu() }, icon('menu'))));
  root.append(bar);
  let hudBottom = resPill.getBoundingClientRect().bottom;
  const measureHud = () => { hudBottom = Math.max(resPill.getBoundingClientRect().bottom, choice.getBoundingClientRect().bottom, guideBox.getBoundingClientRect().bottom, bossBar.getBoundingClientRect().bottom); };
  new ResizeObserver(measureHud).observe(bar);

  // --- One message at a time: a toast for an answer, a tip the first time something appears -------------
  const toast = el('div', { class: 'toast', role: 'status' });
  root.append(toast);
  let toastTimer = 0;
  let toastTop = -1; // px from the top while the message has left its usual place above the build bar, else -1
  /** A message never lies on an attack sign (`signs` = flat screen rects of the map's signs; the arrows at the screen edge count too):
   * it takes the first free place: above the build bar, under the head bar, then upwards from the build bar step by step. */
  function placeToast(signs) {
    if (!toast.classList.contains('show')) return;
    // Beside an open window the message stands in the free part of the map, never half under the window.
    const beside = !sheet.classList.contains('hidden') && !sheet.classList.contains('tool') && !sheet.classList.contains('away');
    const W = beside ? sheet.offsetLeft : root.clientWidth, H = root.clientHeight;
    toast.style.left = beside ? W / 2 + 'px' : ''; toast.style.maxWidth = beside ? Math.min(640, W - 32) + 'px' : '';
    const w = toast.offsetWidth, h = toast.offsetHeight;
    // Over the low bar of the build tool the message stands above that bar, not half under it.
    const floor = sheet.classList.contains('tool') && !sheet.classList.contains('hidden') ? Math.min(H - THEME.toastBottom, sheet.offsetTop - 12) : H - THEME.toastBottom;
    const left = (W - w) / 2, tops = [floor - h, hudBottom + 12];
    for (let top = floor - h - 32; top > hudBottom + 12; top -= 32) tops.push(top); // then upwards, step by step
    const hit = (top, x0, y0, x1, y1) => x0 < left + w + 8 && x1 > left - 8 && y0 < top + h + 8 && y1 > top - 8;
    const edges = attackEdges.classList.contains('hidden') ? [] : [...attackEdges.children].map(e => e.getBoundingClientRect());
    const free = (top) => {
      for (let k = 0; k < signs.length; k += 4) if (hit(top, signs[k], signs[k + 1], signs[k + 2], signs[k + 3])) return false;
      return !edges.some(r => hit(top, r.left, r.top, r.right, r.bottom));
    };
    const spot = Math.max(0, tops.findIndex(free));
    const top = spot || floor !== H - THEME.toastBottom ? Math.round(tops[spot]) : -1;
    if (top === toastTop) return;
    toastTop = top;
    toast.style.bottom = top >= 0 ? 'auto' : ''; toast.style.top = top >= 0 ? top + 'px' : '';
  }
  function showToast(text, ms = 2200, tip = false) {
    toast.textContent = text;
    toast.classList.toggle('tip', tip);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
  }
  toast.addEventListener('click', () => { clearTimeout(toastTimer); toast.classList.remove('show'); });

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  let modalLocked = false;
  /** `locked` = a tap beside the panel does not close it (a question waits for its answer). */
  function openModalPanel(panel, locked = false) {
    modalLocked = locked;
    const wasClosed = modal.classList.contains('hidden');
    modal.replaceChildren(panel);
    modal.classList.remove('hidden');
    if (wasClosed) handlers.onModal?.(true);
  }
  function closeModal() {
    if (modal.classList.contains('hidden')) return;
    modalLocked = false;
    modal.classList.add('hidden');
    handlers.onModal?.(false);
  }
  // A tap beside the panel closes it – on the click, not on the finger going down: else the same tap would fall through to the button
  // that appears underneath (the morning report closed and the night started in one tap).
  modal.addEventListener('click', (e) => { if (e.target === modal && !modalLocked) closeModal(); });

  const menuButton = (label, onclick, accent = false) =>
    el('button', { class: accent ? 'btn wide accent' : 'btn wide', onclick }, label);

  // --- Bottom: at most five build buttons, the night button, the council ------------
  const mainBtn = el('button', { class: 'btn main-action', onclick: () => handlers.onMainAction() }, '');
  const councilBtn = el('button', { class: 'btn council-open hidden', onclick: handlers.onCouncil }, icon('crown'), el('span'));
  const buildBar = el('div', { class: 'build-bar hidden', role: 'toolbar', 'aria-label': TEXT.sheet.build });
  const squadHint = el('p', { class: 'squad-hint pill hidden' }, icon('shield'), el('span'));
  const attackEdges = el('ul', { class: 'attack-edges hidden' });
  root.append(mainBtn, councilBtn, buildBar, squadHint, attackEdges);

  let barKey = '';
  /** `only` = the one building the introduction asks for (the others wait, dimmed). */
  function setBuildBar(state, picked, only) {
    const items = CONFIG.buildBar.map((type) => {
      const closed = closedReason(state, type);
      const full = type === 'barracks' && state.slots.filter(s => s.building?.type === 'barracks').length >= CONFIG.troops.maxSquads;
      return { type, closed, full, cost: buildCostOf(state, type), poor: state.gold < buildCostOf(state, type) };
    });
    const key = JSON.stringify(items) + picked + only + keepStage(state);
    const pictures = { archer: towerSpriteName(keepStage(state)), palisade: keepStage(state) >= 2 ? 'wall-segment' : null };
    if (key === barKey) return;
    barKey = key;
    buildBar.replaceChildren(...items.map(({ type, closed, full, cost, poor }) => {
      const def = CONFIG.buildings[type];
      const wait = Boolean(only) && only !== type;
      return el('button', { class: 'btn build' + (closed ? ' closed' : poor || full ? ' poor' : '') + (picked === type ? ' picked' : '') + (wait ? ' wait' : ''), 'data-build': type,
        onclick: () => (closed || full ? showToast(closed ?? TEXT.no.squads) : handlers.onPickBuilding(type)) },
      buildingIcon(type, def, null, pictures[type]), el('span', { class: 'build-name' }, TEXT.buildings[type].name),
      closed ? el('span', { class: 'build-cost' }, icon('lock'), TEXT.hud.lockedAt(unlockStage(type) + 1))
        : full ? el('span', { class: 'build-cost' }, TEXT.hud.squadsFull(CONFIG.troops.maxSquads))
          : price((type === 'palisade' ? TEXT.hud.from + ' ' : '') + fmt(cost), 'build-cost'));
    }));
  }

  // --- The morning's card: how each side holds tonight, the next step, what makes the village grow -------------------
  let choiceKey = '';
  /** "Die Burg hält · Mauer im Westen fällt wohl": the keep first, then the first loss and how many more. */
  function verdictText(state, { falls, keep, lost, count }) {
    const C = TEXT.choice;
    if (falls) return C.falls;
    const first = lost[0];
    return (keep < 0.995 ? C.keepHurt(Math.max(0.01, keep)) : C.keepHolds) + ' · ' + (!first ? C.noLoss
      : C.loss(first.wall ? TEXT.buildings.palisade.name : buildingName(first.type, first.level, first.path), first.pathId == null ? TEXT.compass[first.side] : sideName(state, first.pathId), Math.max(count, lost.length) - 1));
  }
  let lastChoice = null;
  /** `c` = morningChoice(state) or null (hidden). One line: tonight's sides, each with its protection. One row: the next step for
   * the weakest side with price and effect, beside it what makes the village grow. Below: the boss ahead, in one line. The red
   * signs on the map count the enemies; the card does not repeat them. A price is red when the gold is short.
   * `forecast` = what tonight will probably cost (sim/night-forecast.js), or null while it is still being counted. */
  function setChoice(state, c, forecast = null) {
    const plan = c && bossPlan(state);
    const key = c ? JSON.stringify([c, plan, state.gold, state.night, forecast]) : '';
    lastChoice = c;
    if (key === choiceKey) return;
    choiceKey = key;
    choice.classList.toggle('hidden', !c);
    if (!c) return;
    const C = TEXT.choice;
    const { wave } = state;
    const { grow, house, weak, boss } = c;
    const cost = (n) => el('small', { class: 'choice-cost' + (state.gold < n ? ' short' : '') }, icon('coin'), fmt(n));
    // The game's advice for the next tap (the order the card bot wins with): the button carries a small "Rat".
    const advice = advise(state, c);
    const grows = advice === 'grow' ? growStep(state.gold, grow, house).kind : null;
    // The advised tile carries „Rat“ under its picture: there it takes no room from the words.
    const mark = (on, pic) => el('span', { class: 'choice-pic' }, pic, ...(on ? [el('i', { class: 'choice-tip' }, C.advice)] : []));
    const B = TEXT.bossPlan;
    const level = (side) => (side.safe ? 'good' : side.protection >= 0.4 ? 'fair' : 'bad');
    // A side that holds carries a tick, an open one its bar. Where something will probably fall there is no tick: "hält" would be only half the truth.
    const loses = (side) => side.safe && Boolean(forecast?.lost.some(l => l.pathId === side.pathId));
    const chip = (side) => el('span', { class: 'side-chip ' + (loses(side) ? 'fair' : level(side)) }, ...(side.safe && !loses(side) ? [icon('check')] : []), C.side(side.name, side.protection),
      ...(side.safe ? [] : [el('i', { class: 'guard-meter', 'aria-hidden': 'true' }, el('i', { style: `transform:scaleX(${Math.max(0.04, Math.min(1, side.protection)).toFixed(2)})` }))]));
    const bossNow = wave.boss ? c.sides.find(s => s.counts[wave.boss]) : null;
    // A special night carries its name (the boss has his own line below).
    const title = !bossNow && wave.special ? TEXT.enemies[wave.special].night : null;
    const head = el('div', { class: 'choice-head' }, ...(title ? [el('strong', {}, title)] : []), el('span', { class: 'choice-guard' }, C.guardWord),
      ...[...c.sides].sort((a, b) => a.protection - b.protection).map(chip));
    // The honest half of „Schutz“: the keep may hold while a wall falls. Its line stays while it is counted, so the card does not jump.
    const verdict = el('p', { class: 'choice-verdict' + (!forecast ? '' : forecast.falls ? ' bad' : forecast.count ? ' fair' : ' good'), role: 'status' }, forecast ? verdictText(state, forecast) : C.counting);
    // The next step for a side: its name and price, below it the protection it leads to.
    // An upgrade is named by where it leads (the window offers two ways): "Turm → Ballista", then "Ballista → Stufe 3".
    const stepName = (side) => {
      if (side.step !== 'upgrade') return C.steps[side.step];
      const b = state.slots[side.slot].building, way = TEXT.upgrades[b.type][side.path].name;
      return b.level === 1 ? C.stepTo(C.tower, way) : C.stepTo(way, C.top);
    };
    // Below the step: the side it is for and what it does to its protection.
    const stepLine = (side, ahead) => el('small', {}, side.step ? C.effect(ahead ? TEXT.enemies[plan.boss].name : side.name, side.protection, side.after) : C.noStep);
    // One step to secure at a time: tonight's weakest open side; when tonight holds (or the advice is his side), the boss's side.
    const target = advice === 'boss' || (weak.safe && boss && !boss.safe) ? boss : weak.safe ? null : weak;
    const secureBtn = !target ? [] : [el('button', { class: 'btn choice-secure' + (target === boss ? ' choice-ahead' : '') + (advice === (target === boss ? 'boss' : 'secure') ? ' advised' : ''), onclick: () => handlers.onSecure(target) },
      mark(advice === (target === boss ? 'boss' : 'secure'), icon('shield')), el('span', { class: 'choice-label' },
        el('span', { class: 'choice-step' }, el('b', {}, target.step ? stepName(target) : C.secure(target.name)), ...(target.step ? [cost(target.next)] : [])),
        stepLine(target, target === boss)))];
    // Growth: a house (or a market) and the next stage of the keep, each with what it brings and its price.
    const rows = [];
    if (house) {
      rows.push(el('button', { class: 'btn choice-grow' + (grows === house.kind ? ' advised' : ''), 'data-step': house.kind, onclick: () => handlers.onGrow(house) },
        mark(grows === house.kind, el('img', { alt: '', src: spriteUrl(buildingSpriteName('house', house.kind === 'market' ? 'market' : null)) })),
        el('span', { class: 'choice-label' }, el('span', { class: 'choice-step' }, el('b', {}, C[house.kind]), cost(house.cost)), el('small', {}, C.houseGain(house.income)))));
    }
    if (grow) {
      rows.push(el('button', { class: 'btn choice-grow' + (grows === 'keep' ? ' advised' : ''), 'data-step': 'keep', onclick: () => handlers.onShowKeep() },
        mark(grows === 'keep', el('img', { alt: '', src: spriteUrl(keepSpriteName(grow.stage)) })),
        el('span', { class: 'choice-label' }, el('span', { class: 'choice-step' }, el('b', {}, grow.name), cost(grow.cost)), el('small', {}, C.grows(grow.unlock.name)))));
    }
    // The boss, one line: when and from where, how his side would hold, and what is missing for towers that hurt him.
    const missing = plan?.warn && plan.stage < plan.stageNeed;
    const bossRow = !plan?.warn ? [] : [el('div', { class: 'choice-boss' + (missing || !plan.strong ? ' open' : '') },
      el('img', { alt: '', src: spriteUrl(enemySpriteName(plan.boss)) }),
      el('p', {}, el('b', {}, B.when(TEXT.enemies[plan.boss].name, plan.nights, bossNow?.name)),
        ...(boss ? [el('span', { class: 'side-chip ' + level(boss) }, ...(boss.safe ? [icon('check')] : []), C.side(boss.name, boss.protection))] : []),
        el('span', { class: 'boss-needs' }, missing ? B.stage(TEXT.stages[plan.stageNeed], plan.stageCost) : B.towers(plan.strong))))];
    choice.replaceChildren(head, verdict, ...(secureBtn.length + rows.length ? [el('div', { class: 'choice-row' }, ...secureBtn, ...rows)] : []), ...bossRow);
  }

  function showNightReport(report, opts) {
    if (report) openModalPanel(nightReportPanel({ el, menuButton, closeModal, onShowSlot: handlers.onShowSlot, onShowTrail: handlers.onShowTrail }, report, opts));
  }

  function showCouncil(state, selected = councilFocus(state)) {
    const again = !modal.classList.contains('hidden') && modal.querySelector('.council-panel');
    const panel = councilPanel({ el }, { state, selected, onClose: closeModal,
      onSelect: id => showCouncil(state, id), onBuy: handlers.onBuyDecree });
    if (again) panel.style.animation = 'none'; // a tap in the tree only swaps the card, the panel does not pop in again
    openModalPanel(panel);
  }

  // --- Slot sheet (day) ------------------------------------------------------
  const sheet = el('div', { class: 'sheet hidden' });
  root.append(sheet);

  // ✓ and ✕ beside a drawn wall: the wall is only built by ✓.
  const wallNo = el('button', { class: 'btn', onclick: () => handlers.onCancelWall(), 'aria-label': TEXT.sheet.cancel }, icon('close'));
  const wallYes = el('button', { class: 'btn accent', onclick: () => handlers.onConfirmPlacement(), 'aria-label': TEXT.sheet.build });
  const wallConfirm = el('div', { class: 'wall-confirm hidden' }, wallNo, wallYes);
  root.append(wallConfirm);
  let wallKey = '';
  /** `at`: screen point of the drawn wall's end, or null. The buttons stand below it (above near the bottom), inside the screen and beside the sheet. */
  function setWallConfirm(at, cost, cam) {
    const { below, pad } = CONFIG.placement.wallLine.confirm;
    let key = '';
    if (at) {
      const w = wallConfirm.offsetWidth || 190; const h = wallConfirm.offsetHeight || 56;
      const right = (sheet.classList.contains('hidden') || sheet.classList.contains('tool') ? cam.viewW : sheet.offsetLeft) - pad - w;
      const x = Math.round(Math.max(pad, Math.min(right, at.x - w / 2)));
      // Never on the low bar that says what the wall does: above the wall's end when there is no room below.
      const floor = (sheet.classList.contains('tool') && !sheet.classList.contains('hidden') ? sheet.offsetTop : cam.viewH) - pad;
      const y = Math.round(at.y + below + h > floor ? Math.min(floor - h, at.y - below - h) : Math.max(hudBottom + pad, at.y + below));
      key = x + '|' + y + '|' + cost;
      if (key !== wallKey) {
        wallYes.textContent = TEXT.sheet.confirm(cost);
        wallConfirm.style.transform = `translate(${x}px,${y}px)`;
      }
    }
    if (key === wallKey) return;
    wallConfirm.classList.toggle('hidden', !at);
    wallKey = key;
  }

  /** At most two numbers per building: what it does, then what it withstands. */
  /** `slot` = the standing building: then range and income are what it really has at its place (level, ground, neighbours, council). */
  function chips(state, type, level = 1, path = null, slot = null) {
    const def = buildingDef(type, level, path), L = TEXT.sheet.chips;
    const out = [];
    if (def.income) out.push([L.income, '+' + fmt(slot ? houseIncome(state, slot) : def.income)]);
    if (def.range) out.push([L.damage, fmt(def.damage)], [L.range, fmt(slot ? towerRange(state, slot) : def.range)]);
    if (type === 'barracks') out.push([L.soldiers, fmt(def.troopCap ?? CONFIG.troops.capPerBarracks)], [L.damage, fmt(def.troopDamage ?? CONFIG.troops.damage)]);
    if (!def.range) out.push([L.life, fmt(maxHpOf(state, type, level, path))]);
    return el('dl', { class: 'chips' }, ...out.slice(0, 2).flatMap(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, value))));
  }

  function buildSheet(title, ...body) {
    const close = el('button', { class: 'btn sheet-close', onclick: handlers.onCloseSlot, 'aria-label': TEXT.close }, icon('close'));
    sheet.replaceChildren(el('div', { class: 'sheet-head' }, el('h3', {}, title), close), ...body);
    sheet.classList.remove('hidden', 'tool', 'keep-sheet');
  }

  /** `own` = a picture of its own (the tower and wall of the keep's stage) instead of the type's. */
  function buildingIcon(type, def, path = null, own = null) {
    const badge = el('canvas', { class: 'building-icon', width: 96, height: 96, 'aria-hidden': 'true' });
    const context = badge.getContext('2d');
    function paint() {
      context.clearRect(0, 0, 96, 96);
      if (own && drawSprite(context, loadSprite(own), 48, 48, 94)) return;
      if (drawBuildingSprite(context, type, path, 48, 48, 94)) return;
      if (type === 'archer') archerBow(context, 48, 48, 52);
      else {
        context.fillStyle = THEME.ui.text;
        context.font = `700 52px ${THEME.font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(def.icon, 48, 51);
      }
    }
    const names = new Set([own, buildingSpriteName(type, path), buildingSpriteName(type)]);
    for (const name of names) {
      if (name) spriteReady(name).then(() => { if (badge.isConnected) paint(); });
    }
    paint();
    return badge;
  }

  /** What a purchase does to the protection the card shows: for the side it helps most "Schutz Westen 72 % → 75 %", else that
   * the card's weakest side stays as it is. Null without a card (night, introduction). */
  function guardLine(state, action, tag = 'p') {
    const c = lastChoice;
    if (!c || state.phase !== 'day') return null;
    const S = TEXT.sheet;
    let best = null;
    for (const side of [...c.sides, ...(c.boss ? [c.boss] : [])]) {
      const after = protectionAfter(side.nights ? bossView(state) : state, side.attack, action);
      if (after !== null && Math.round(after * 100) > Math.round(side.protection * 100) && (!best || after - side.protection > best.after - best.side.protection)) best = { side, after };
    }
    return best ? el(tag, { class: 'opt-stat ground-on' }, S.guardGain(best.side.name, best.side.protection, best.after, Boolean(best.side.nights)))
      : el(tag, { class: 'opt-stat' }, S.guardSame(c.weak.name, c.weak.protection));
  }

  /** One line per attacked side: can enemies walk around this wall, and who would? */
  function detourLines(state, detours) {
    const S = TEXT.sheet;
    return (detours ?? []).map(({ pathId, detour }) => {
      const side = detours.length > 1 ? sideName(state, pathId) : '';
      if (!detour) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + S.noWay(side));
      const names = walkersAround(state, pathId, detour).map(type => TEXT.enemies[type].plural);
      if (names.length) return el('p', { class: 'opt-blocked' }, S.walkAround(side, names));
      // „Kein Gegner“ only when no kind at all would walk around: kinds that do not come tonight are named.
      const later = Object.keys(CONFIG.enemies).filter(type => goesAround({ detour }, CONFIG.enemies[type])).map(type => TEXT.enemies[type].plural);
      return el('p', { class: 'opt-stat ground-on' }, '✓ ' + (later.length ? S.longTonight(side, later) : S.longEnough(side)));
    });
  }

  /** A building in the way around a wall: who no longer walks around (green), or that the way gets longer. */
  function closeLines(state, closes, ring = false) {
    const S = TEXT.sheet;
    return (closes ?? []).map(({ pathId, before, detour }) => {
      const side = sideName(state, pathId);
      const left = walkersAround(state, pathId, detour);
      const stopped = walkersAround(state, pathId, before).filter(type => !left.includes(type)).map(type => TEXT.enemies[type].plural);
      if (detour?.extra === before.extra) {
        // The same length: either the very same way, or now on the other side of the wall.
        // A ring wall that misses the way says where the way still runs; for a building nothing changes.
        if (detour.pts.every((p, i) => p.x === before.pts[i]?.x && p.y === before.pts[i]?.y)) {
          return ring ? el('p', { class: 'opt-stat effect-warn' }, '⚠ ' + S.otherEndRing(side)) : null;
        }
        return el('p', { class: 'opt-stat effect-warn' }, '⚠ ' + S.otherEnd(side));
      }
      if (!detour) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + S.closed(side));
      if (stopped.length) return el('p', { class: 'opt-stat ground-on' }, '✓ ' + S.longerStops(side, stopped));
      // Nothing changes for tonight: a wall says so plainly, a building says nothing.
      return ring ? el('p', { class: 'opt-stat effect-warn' }, '⚠ ' + S.longer(side, left.map(type => TEXT.enemies[type].plural))) : null;
    }).filter(Boolean);
  }

  /** While the player places something: one low bar with a name, one sentence and what this spot gives. ✓ and ✕ stand at the spot. */
  function openPlacement(state, placement) {
    const { type, slotId, preview, wallLine, links = [], ground, blocked } = placement;
    const S = TEXT.sheet;
    const def = CONFIG.buildings[type];
    const base = buildCostOf(state, type);
    const cost = placement.wallCost ?? wallLine?.cost ?? (slotId === null ? base : Math.ceil(base * CONFIG.placement.moveFactor));
    const wall = def.slot === 'wall';
    const lines = [];
    if (blocked) lines.push(el('p', { class: 'opt-blocked' }, blocked.reason));
    else if (!preview) {
      const rule = siteRule(type);
      const pair = CONFIG.synergies.bonuses[type];
      lines.push(el('p', {}, wall ? (guideBox.classList.contains('hidden') ? S.placeWall : S.placeWallFirst)
        : def.range ? S.placeTower(def.damage, def.range, rule?.amount(terrainOf(state)) ?? 0, pair?.effect === 'range' ? pair.amount : 0)
          : S.place(type === 'house' ? S.houseHere(def.income + councilGoldPerHouse(state), false) : TEXT.buildings[type].desc)));
      if (type === 'barracks') lines.push(el('p', { class: 'opt-stat' }, S.barracksFree));
      if (type === 'house' && placement.dots?.length) lines.push(el('p', { class: 'opt-stat' }, S.houseDots(CONFIG.synergies.bonuses.house.amount)));
      if (wall && state.slots.some(s => s.building?.type === 'palisade')) lines.push(el('p', { class: 'opt-stat' }, S.tearDown));
    } else {
      const keep = wallLine && placement.fortress;
      if (keep?.lines) lines.push(el('p', { class: 'opt-stat' }, S.ringPiece(keep.lines.length, wallLine.cost, keep.cost)), el('p', { class: 'opt-stat' }, S.ringFree));
      if (keep?.choices?.length > 1) lines.push(...ringOptions(state, keep));
      if (keep?.gates) lines.push(el('p', { class: 'opt-stat ground-on' }, S.closesRing(keep.gates)));
      lines.push(...closeLines(state, placement.closes, Boolean(wallLine?.ring)), ...detourLines(state, placement.detours));
      if (placement.exposed) lines.unshift(el('p', { class: 'opt-blocked' }, S.exposed[placement.exposed]));
      if (def.range) {
        // A tower: what it will have at this place, as one number with its parts (the same the window shows once it stands).
        const parts = [...(ground?.active && ground.effect === 'range' ? [{ source: 'ground', label: ground.label, amount: ground.amount }] : []),
          ...links.filter(l => l.beneficiary === type && l.rule.effect === 'range').map(l => ({ source: 'pair', partner: l.partner.building.type, amount: l.rule.amount }))];
        lines.push(el('p', { class: 'opt-stat' + (parts.length ? ' ground-on' : '') }, S.towerHere(def.damage, def.range + parts.reduce((sum, p) => sum + p.amount, 0), parts)));
      } else if (type === 'house') lines.push(el('p', { class: 'opt-stat' + (siteIncome(state, preview) > def.income + councilGoldPerHouse(state) ? ' ground-on' : '') }, S.houseHere(siteIncome(state, preview))));
      else if (ground?.active) lines.push(el('p', { class: 'opt-stat ground-on' }, ground.label + ': ' + TEXT.plus(ground.amount, ground.unit)));
      // A tower, a barracks or a wall: what it does here to the protection the card shows.
      if (slotId === null && (def.range || type === 'barracks' || wallLine)) {
        const line = guardLine(state, wallLine ? { type: 'buildWallLine', start: wallLine.start, end: wallLine.end } : { type: 'place', building: type, x: preview.x, y: preview.y });
        if (line) lines.push(line);
      }
      // A barracks the card proposed may stand far from the side it is for: the place does not matter for that.
      if (type === 'barracks' && slotId === null) lines.push(el('p', { class: 'opt-stat' }, S.barracksAny));
      for (const { beneficiary, rule } of links) if (!((def.range || type === 'house') && beneficiary === type)) lines.push(el('p', { class: 'opt-stat ground-on' }, S.forOther(TEXT.buildings[beneficiary].name, TEXT.synergy(rule))));
      if (!lines.length) lines.push(el('p', {}, wall ? S.okWall : S.ok));
    }
    const ruler = placement.fortress === undefined && wall && !preview && handlers.canCloseRing() ? [el('button', { class: 'btn ring-plan', onclick: () => handlers.onShowFortress() }, el('span', {}, S.showRing), el('small', {}, S.ringWhy))] : [];
    const name = wallLine?.ring ? TEXT.ringWall.name : TEXT.buildings[type].name;
    buildSheet(el('span', {}, slotId === null ? name : S.move(name)), ...lines.slice(0, 3), ...ruler);
    sheet.querySelector('h3').append(price(wall && !preview ? S.from(cost) : S.cost(cost)));
    sheet.classList.add('tool');
  }

  /** NK-157: the two rings side by side – price, buildings inside, gates; the chosen one is outlined and drawn on the map. */
  function ringOptions(state, keep) {
    const S = TEXT.sheet;
    return [el('p', { class: 'opt-stat effect-lead' }, S.pickRing),
      el('div', { class: 'ring-choice' }, ...keep.choices.map((ring, i) => el('button', {
        class: 'btn option ring-option' + (i === keep.pick ? ' chosen' : '') + (state.gold < ring.cost ? ' poor' : ''),
        'aria-pressed': String(i === keep.pick), onclick: () => handlers.onShowFortress(i) },
        el('span', { class: 'opt-text' },
          el('span', { class: 'opt-name' }, S.rings[ring.kind][0]),
          el('span', { class: 'opt-stat' }, S.inside(ring.inside, ring.total)),
          el('span', { class: 'opt-stat' }, S.rings[ring.kind][1])),
        price(S.cost(ring.cost), 'opt-cost'))))];
  }

  /** Tap on a building: what it does, the next upgrades as one or two cards, and the small tools below. */
  function openSlot(state, slot) {
    const b = slot.building;
    if (!b) return;
    const S = TEXT.sheet;
    const ring = isRingWall(slot);
    const { settler } = CONFIG.buildings[b.type];
    const name = ring ? TEXT.ringWall.name : buildingName(b.type, b.level, b.path); // a wall is always "Mauer": one name per thing
    const desc = ring ? TEXT.ringWall.desc : (b.level > 1 && TEXT.upgrades[b.type]?.[b.path]?.desc) || TEXT.buildings[b.type].desc;
    const body = [];
    const parts = bonusParts(state, slot), numberParts = parts.filter(p => p.effect !== 'armor');
    const helps = settler || b.type === 'barracks' ? slotLinks(state, slot).filter(l => l.beneficiary !== b.type) : [];
    // A standing archer tower needs no sentence: its numbers say what it does (and its upgrades need the room).
    body.push(...(b.type === 'archer' && b.level === 1 && !b.ruined ? [] : [el('p', {}, desc)]), ...(b.ruined || settler ? [] : [chips(state, b.type, b.level, b.path, slot)]),
      ...(b.type === 'palisade' && !ring ? [el('p', { class: 'opt-stat' }, S.wallMade(TEXT.walls[b.level - 1]))] : []),
      // What of the number above comes from the place; a bonus that is no number of its own (a wall's armour) keeps its sentence.
      ...(numberParts.length ? [el('p', { class: 'opt-stat ground-on' }, S.within(numberParts))] : []),
      ...parts.filter(p => p.effect === 'armor').map(part => el('p', { class: 'opt-stat ground-on' }, S.bonus(part))),
      ...(helps.length ? [el('p', { class: 'opt-stat ground-on' }, S.beside(TEXT.buildings[helps[0].beneficiary].name, TEXT.synergy(helps[0].rule)))] : []));
    if (b.ruined && !settler) {
      const cost = rebuildCostOf(state, b.type, b.level, b.path);
      const again = menuButton(S.rebuild(cost), () => handlers.onRebuild(slot.id), true);
      again.classList.toggle('poor', state.gold < cost);
      body.push(again);
    } else if (!settler) {
      body.push(...upgradeOptions(state, b).map((o) => upgradeCard(state, slot, o)));
    }
    if (state.phase === 'day' && !b.ruined) {
      const tools = [];
      const move = Math.ceil(buildCostOf(state, b.type) * CONFIG.placement.moveFactor);
      if (slot.kind === 'wall' && !ring && freeSquads(state).length) tools.push(el('button', { class: 'btn', onclick: () => handlers.onSendSquad(slot.id) }, S.sendSquad));
      if (!ring && !slot.wallLine && !settler) tools.push(el('button', { class: 'btn', onclick: () => handlers.onPickBuilding(b.type, slot.id) }, S.moveCost(move)));
      if (!settler) tools.push(el('button', { class: 'btn', onclick: () => confirmDemolish(slot, b, name) }, S.demolish));
      if (tools.length) body.push(el('div', { class: 'sheet-tools' }, ...tools));
    }
    buildSheet(b.ruined ? S.ruin(name) : S.title(name, settler || slot.kind === 'wall' ? 0 : b.level), ...body);
  }

  function confirmDemolish(slot, b, name) {
    const refund = b.ruined ? 0 : Math.floor(CONFIG.buildings[b.type].cost * CONFIG.placement.refundFactor);
    menus.ask(TEXT.ask.demolish(name, refund, b.type === 'barracks'), () => { closeModal(); handlers.onDemolish(slot.id); }, closeModal);
  }

  /** What an upgrade changes most, as one line "Schaden 12 → 16". */
  function upgradeGain(state, type, from, to, slot = null) {
    const a = buildingDef(type, from.level, from.path); const z = buildingDef(type, to.level, to.path);
    const troops = CONFIG.troops, L = TEXT.sheet.chips;
    const income = (x) => (type === 'house' && slot ? houseIncome(state, slot, x.level, x.path) : undefined);
    const pairs = [[L.income, income(from) ?? a.income, income(to) ?? z.income], [L.damage, a.damage, z.damage], [L.soldiers, a.troopCap ?? troops.capPerBarracks, z.troopCap ?? troops.capPerBarracks],
      [L.life, maxHpOf(state, type, from.level, from.path), maxHpOf(state, type, to.level, to.path)]];
    const [label, before, after] = pairs.find(([, x, y]) => y !== undefined && x !== y) ?? pairs.at(-1);
    // A tower that also shoots further says so, with the range it will really have at its place.
    const lift = slot && a.range ? towerRange(state, slot) - a.range : 0;
    const further = a.range && z.range !== a.range ? ' · ' + TEXT.sheet.gain(L.range, a.range + lift, z.range + lift) : '';
    return TEXT.sheet.gain(label, before, after) + further;
  }

  function upgradeCard(state, slot, option) {
    const b = slot.building;
    const closed = upgradeClosed(state, option.level);
    const { cost } = option;
    return el('button', { class: 'btn option' + (closed ? ' closed' : state.gold < cost ? ' poor' : ''), 'data-path': option.path,
      onclick: () => (closed ? showToast(closed + '.') : handlers.onUpgrade(slot.id, option.path)) },
    buildingIcon(b.type, option.def, option.path),
    el('span', { class: 'opt-text' }, el('span', { class: 'opt-head' }, el('span', { class: 'opt-name' }, buildingName(b.type, option.level, option.path)),
      closed ? el('span', { class: 'opt-cost' }, icon('lock'), closed) : price(fmt(cost), 'opt-cost')), el('span', { class: 'opt-stat' }, upgradeGain(state, b.type, b, option, slot)),
      ...(b.level === 1 ? [el('span', { class: 'opt-stat' }, TEXT.upgrades[b.type][option.path].desc)] : []),
      ...(option.def.range || b.type === 'barracks' ? [guardLine(state, { type: 'upgrade', slot: slot.id, path: option.path }, 'span')].filter(Boolean) : []),
      ...(option.def.range && option.def.damage >= 2 * (bossPlan(state)?.armor ?? Infinity) ? [el('span', { class: 'opt-stat ground-on' }, TEXT.sheet.woundsBoss)] : [])));
  }

  /** Tap on the keep: the five stages as pictures, what the next one opens, and the one button that builds it. */
  function openKeep(state) {
    const stage = keepStage(state), S = TEXT.sheet;
    const { stages } = CONFIG.castle;
    const next = nextStage(state);
    const ladder = el('ol', { class: 'keep-stages', 'aria-label': S.keepStages }, ...stages.map((s, i) =>
      el('li', { class: i === stage ? 'now' : i < stage ? 'done' : i === stage + 1 ? 'next' : '' },
        el('img', { alt: '', src: spriteUrl(keepSpriteName(i)) }), el('b', {}, TEXT.stages[i]),
        el('small', {}, s.unlock ? TEXT.unlocks[s.unlock].name : TEXT.stageStart))));
    buildSheet(S.keep(TEXT.stages[stage]), ladder,
      ...(next ? [
        el('div', { class: 'keep-next' }, buildingIcon(next.unlock.building, CONFIG.buildings[next.unlock.building]),
          el('p', {}, el('b', {}, S.keepNew(next.unlock.name)), el('span', {}, next.unlock.desc))),
        el('dl', { class: 'chips' }, el('div', {}, el('dt', {}, S.chips.income), el('dd', {}, '+' + fmt(next.income))), el('div', {}, el('dt', {}, S.chips.keepLife), el('dd', {}, '+' + fmt(next.hp)))),
        ...(state.phase === 'day' ? [menuButton(S.keepBuild(next.name, next.cost), handlers.onKeepUpgrade, true)] : []),
      ] : [el('p', {}, S.keepDone),
        el('dl', { class: 'chips' }, el('div', {}, el('dt', {}, S.chips.arrow), el('dd', {}, fmt(castleArrowDamage(state)))), el('div', {}, el('dt', {}, S.chips.range), el('dd', {}, fmt(castleRange(state)))))]));
    sheet.querySelector('.btn.accent')?.classList.toggle('poor', Boolean(next) && state.gold < next.cost);
    sheet.classList.add('keep-sheet');
  }

  function closeSlot() { sheet.classList.add('hidden'); }

  const menus = createMenus({ el, openPanel: openModalPanel, closeModal, buildingIcon, showNightReport }, handlers);

  // --- The introduction: one sentence, a mark on the real thing, a finger that shows the move -------------
  const guideLine = el('p', {});
  const guideBar = el('i', {});
  const guideNext = el('button', { class: 'btn accent guide-next', onclick: () => handlers.onGuideNext() }, TEXT.next);
  const guideSkip = el('button', { class: 'btn guide-skip', onclick: () => handlers.onGuideSkip() }, TEXT.skipIntro);
  guideBox.append(el('span', { class: 'guide-progress' }, guideBar), guideLine, el('div', { class: 'guide-buttons' }, guideNext, guideSkip)); // „überspringen“ keeps its place at the edge: a second tap on „Weiter“ never lands on it
  const ring = el('div', { class: 'guide-ring hidden' });
  const line = el('div', { class: 'guide-line hidden' });
  const finger = el('div', { class: 'guide-finger hidden' }, el('i', {}));
  root.append(ring, line, finger);
  let focused = null;
  let guideKey = '';
  /**
   * `g` = null (no introduction, or a window is open) or { step, index, total, text, talk, nudge, mark }.
   * mark: { ui: selector } | { at: {x, y}, ring } | { from, to } in screen px (main.js turns world points into screen points).
   */
  function guide(g) {
    const visible = Boolean(g) && modal.classList.contains('hidden');
    guideBox.classList.toggle('hidden', !visible);
    const target = visible && g.mark?.ui ? root.querySelector(g.mark.ui) : null;
    const shown = target && !target.closest('.hidden') ? target : null;
    if (focused !== shown) {
      focused?.classList.remove('guide-focus');
      shown?.classList.add('guide-focus');
      focused = shown;
    }
    if (!visible) { ring.classList.add('hidden'); finger.classList.add('hidden'); line.classList.add('hidden'); guideKey = ''; return; }
    if (guideLine.textContent !== g.text) guideLine.textContent = g.text;
    guideBox.classList.toggle('nudge', g.nudge);
    guideNext.classList.toggle('hidden', !g.talk);
    guideBar.style.transform = `scaleX(${((g.index + 1) / g.total).toFixed(3)})`;
    // Where the finger shows the move: the middle of a control, a point on the map, or a drag from A to B.
    // A talk step marks a thing that is not to be tapped: no finger there; after a while the finger shows "Weiter".
    let from = null, to = null, down = false;
    const tapped = g.talk ? (g.nudge ? guideNext : null) : shown;
    if (tapped) {
      const r = tapped.getBoundingClientRect();
      // Low on the screen the hand comes from above, so it never hangs out of the picture.
      down = r.top > innerHeight * 0.6;
      from = { x: r.left + r.width / 2, y: down ? r.top + 8 : r.top + r.height * 0.6 };
    } else if (!g.talk && g.mark?.at) from = g.mark.at;
    else if (!g.talk && g.mark?.from) { from = g.mark.from; to = g.mark.to; }
    const at = g.mark?.at ?? null;
    const round = (p) => p && Math.round(p.x) + ',' + Math.round(p.y);
    const key = [g.step, g.nudge, round(from), round(to), round(at)].join('|');
    if (key === guideKey) return;
    guideKey = key;
    ring.classList.toggle('hidden', !(g.mark?.ring && at));
    if (g.mark?.ring && at) ring.style.transform = `translate(${at.x}px,${at.y}px)`;
    // The way of a wall to draw: a dashed line from end to end, the finger runs along it.
    line.classList.toggle('hidden', !to);
    if (to) {
      line.style.width = Math.hypot(to.x - from.x, to.y - from.y) + 'px';
      line.style.transform = `translate(${from.x}px,${from.y}px) rotate(${Math.atan2(to.y - from.y, to.x - from.x)}rad)`;
    }
    finger.classList.toggle('hidden', !from);
    finger.classList.toggle('drag', Boolean(to));
    finger.classList.toggle('nudge', g.nudge);
    if (from) {
      finger.style.transform = `translate(${from.x}px,${from.y}px)` + (down ? ' rotate(180deg)' : '');
      finger.style.setProperty('--dx', (to ? to.x - from.x : 0) + 'px');
      finger.style.setProperty('--dy', (to ? to.y - from.y : 0) + 'px');
    }
  }

  let lastHud = '';

  return {
    ...menus,
    guide,
    hudBottom: () => hudBottom,
    /** Screen rects of the boxes over the map – map signs move below them. */
    coverRects: () => [choice, guideBox, wallConfirm, bossBar].filter(e => !e.classList.contains('hidden')).map(e => e.getBoundingClientRect()).filter(r => r.width > 0),
    /** Boxes a map sign never moves away from: under an open window it is simply not drawn (it would stand in a wrong place), and beside
     * the buttons in the corner it steps aside. */
    hideRects: () => [sheet, councilBtn, mainBtn].filter(e => !e.classList.contains('hidden')).map(e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, aside: e !== sheet }; }).filter(r => r.right > r.left),
    clearToast() { clearTimeout(toastTimer); toast.classList.remove('show'); },
    showToast,
    placeToast,
    showTip: (text) => showToast(text, CONFIG.guide.tipSeconds * 1000, true),
    closeModal,
    openSlot,
    openPlacement,
    openKeep,
    closeSlot,
    showNightReport,
    showCouncil,
    isSheetOpen: () => !sheet.classList.contains('hidden'),
    /** While the finger draws a wall the sheet moves out of the way. */
    setDrawing(on) { sheet.classList.toggle('away', on); },
    setWallConfirm,
    isToolBar: () => sheet.classList.contains('tool'),
    /** Screen y where the low bar begins (the map is free above it). */
    toolBarTop: () => sheet.offsetTop,
    setAttackEdges(edges) {
      attackEdges.classList.toggle('hidden', edges.length === 0);
      attackEdges.replaceChildren(...edges.map(({ arrow, name, count, left, top, alignX, alignY }) =>
        el('li', { style: `left:${left}px;top:${top}px;transform:translate(${-alignX * 100}%,${-alignY * 100}%)` },
          el('span', { 'aria-hidden': 'true' }, arrow), TEXT.hud.offscreen(name, count))));
    },
    setChoice,
    isModalOpen: () => !modal.classList.contains('hidden'),
    /** Per-frame HUD update; touches the DOM only when something changed. */
    update(state, view) {
      const day = state.phase === 'day';
      const night = state.phase === 'night';
      const left = night ? state.enemies.length + state.wave.queue.length - state.wave.next : 0;
      const hp = Math.max(0, Math.ceil(state.castle.hp));
      const squads = night && state.troops.length > 0;
      const free = squads ? TEXT.hud.squads(squadStatus(state)) : '';
      const placing = Boolean(view.placing);
      let boss = null;
      if (night) for (const e of state.enemies) if (CONFIG.enemies[e.type].boss) { boss = e; break; }
      const bossHp = boss ? Math.max(0, Math.ceil(boss.hp)) : -1;
      const open = !sheet.classList.contains('hidden'); // a sheet stands where the council button is
      buildBar.classList.toggle('hidden', !day || placing);
      if (day && !placing) setBuildBar(state, view.picked, view.only);
      const key = [state.gold, state.phase, state.night, hp, state.castle.maxHp, state.castle.stage, state.council.points, left, bossHp, view.approach, view.guided, view.mayStart, placing, open, free, squads, view.bare, view.income, Boolean(state.report)].join('|');
      if (key === lastHud) return;
      lastHud = key;
      goldText.textContent = fmt(Math.floor(state.gold));
      goldNext.textContent = day && view.income ? '+' + fmt(view.income) : '';
      goldNext.title = day && view.income ? TEXT.hud.goldNext(view.income) : '';
      nightText.textContent = TEXT.hud.nightOf(state.night, lastNight(state));
      nightBtn.disabled = !day || !state.report || view.guided;
      keepText.textContent = fmt(hp);
      keepMeter.style.transform = `scaleX(${(hp / state.castle.maxHp).toFixed(3)})`;
      keepMeter.classList.toggle('low', hp < state.castle.maxHp * 0.35);
      keepPips.textContent = TEXT.hud.stage(state.castle.stage + 1, CONFIG.castle.stages.length);
      keepPips.parentNode.parentNode.setAttribute('aria-label', TEXT.hud.keepStage(state.castle.stage + 1, CONFIG.castle.stages.length));
      speeds.classList.toggle('hidden', !night);
      bossBar.classList.toggle('hidden', !boss || Boolean(view.guided));
      if (boss) {
        if (bossBar.dataset.type !== boss.type) { bossBar.dataset.type = boss.type; bossFace.src = spriteUrl(enemySpriteName(boss.type)); }
        bossName.textContent = TEXT.enemies[boss.type].name;
        bossLife.textContent = TEXT.hud.life(bossHp, boss.maxHp);
        bossMeter.style.transform = `scaleX(${(bossHp / boss.maxHp).toFixed(3)})`;
      }
      speedBtn.classList.toggle('hidden', Boolean(view.guided)); // the first night is short: one button less beside the card
      const points = state.council.points;
      councilBtn.classList.toggle('hidden', !day || placing || view.guided || open);
      // Unspent crown points make the council button stand out, so the council is easy to find.
      councilBtn.classList.toggle('has-points', points > 0);
      councilBtn.lastChild.textContent = TEXT.council.button(points);
      squadHint.classList.toggle('hidden', !squads);
      squadHint.lastChild.textContent = free;
      mainBtn.classList.toggle('hidden', day && (placing || open));
      mainBtn.classList.toggle('wait', day && !view.mayStart);
      if (night) mainBtn.replaceChildren(el('span', {}, TEXT.hud.skipNight), el('small', {}, TEXT.hud.left(left)));
      else {
        // A side that no tower reaches shows on the start button itself.
        mainBtn.replaceChildren(el('span', {}, day ? TEXT.hud.startNight(state.night) : TEXT.hud.showResult), ...(day && view.bare ? [el('small', { class: 'danger' }, view.bare)] : []));
      }
      mainBtn.classList.toggle('ended', !day && !night);
      mainBtn.classList.toggle('approach', Boolean(view.approach));
    },
    /** `speed` 0 = paused; `fast` = the chosen pace (1, 2 or 3). */
    setSpeed(speed, fast) {
      pauseBtn.classList.toggle('active', speed === 0);
      pauseBtn.replaceChildren(icon(speed === 0 ? 'play' : 'pause'));
      pauseBtn.setAttribute('aria-label', speed === 0 ? TEXT.hud.pauseOff : TEXT.hud.pauseOn);
      speedBtn.textContent = TEXT.hud.speed(fast);
    },
  };
}
