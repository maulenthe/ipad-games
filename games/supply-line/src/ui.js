import { encodeResult } from './sim/daily.js';
import { dailyPanel, shareText, checkPanel, comparePanel, dailyRankText } from './daily-ui.js';
import { scorePreview } from './sim/score.js';
// DOM HUD + menus. Large touch targets, German texts.
import { GAME, CONFIG } from './config.js';
import { keyParts } from './tutorial.js';
import { toastFitsAbove, bottomRoom, waveMeetsBar, cancelFit } from './dodge.js';
import { createMsgQueue, offerMsg, pumpMsg, holdMsg, clearMsgs, dropMsgs, replaceMsg, yieldMsg } from './msgqueue.js';
import { drawBuildingShape, drawEnemyShape, drawMapPlan, drawEmblem } from './render.js';
import { chainsOf, stripCss, TOWER_OF_CHAIN } from './hallview.js';
import { THEME } from './theme.js';
import { drawGoodIcon, drawTechIcon, hasIcon } from './icons.js';
import { waveSpec } from './sim/waves.js';
import { endTips, readyTile, idleFixText, mergeIdle, reportHead, idleResearchText } from './sim/stats.js';
import { chainStages, balanceLevel, fixPart } from './sim/supply.js';
import { cardState, countMarks, cardStars, shownMarks, starHead, victoryRewards, chapterHeads, chapterLine } from './campaign.js';
import { drawCampaignNet, netNodes, linkLooks, newTracks, chapterOf, supplyTags, supplyColor } from './campaignview.js';
import { nodeMark, tpHead } from './commander.js';
import { previewRow, previewVerdict, coverGoldText, coverStep, coverSeconds } from './wavebar.js';
import { techNodeView, reqView } from './techview.js';
import { titleButtons, titleLastLine } from './titleview.js';
import { endStage } from './endstage.js';
import { signShapes, shiftName } from './shiftview.js';
import { t, LOCALE, low } from './i18n.js';
import { modifierRows, activeModifiers, challengesAvailable } from './modifiers-ui.js';
import { barMode, barTypes, freshTypes } from './buildbar.js';
import { feedbackUrl, feedbackSession, openFeedbackLink } from './feedback.js';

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

function iconCanvas(type, size = 40) {
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawBuildingShape(ctx, type, 0, 0, size);
  return c;
}

/** Small canvas with the icon of a good (Info-Pass, Punkt 1). */
/**
 * QA 2026-12-01: ammo balance as two bars (Design-Grundsatz 8/9). Top: what the chain makes per minute,
 * bottom: what the towers need in a fight. The planned building shows as a lighter part; red when the
 * need is bigger than what is made.
 */
/**
 * QA 2026-12-02 (Eisenkessel W10): wave preview, demand against production as one bar (needBar in wavebar.js).
 * Green up to what the chain makes, red gap up to the mark at the demand, light part = production after the advised
 * build. Text only as a short label: „Bolzen/min 600 von 628 −28“.
 */
/** Ernte 07.12.: the change of the forecast after the player's last build („+5 ♥“), beside the head of the supply line. */
function jumpBadge(supply) {
  return supply?.jump ? [el('em', { class: `fjump ${supply.jump.level}` }, supply.jump.text)] : [];
}

function needBarEl(n) {
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  const track = el('span', { class: 'nb-track' },
    el('i', { class: 'made', style: `width:${pct(n.share.made)}` }),
    el('i', { class: 'gap', style: `left:${pct(n.share.made)};width:${pct(n.share.need - n.share.made)}` }),
    ...(n.after != null ? [el('i', { class: 'add', style: `left:${pct(n.share.made)};width:${pct(n.share.after - n.share.made)}` })] : []),
    el('i', { class: 'mark', style: `left:${pct(n.share.need)}` }));
  // Clean-Pass 2026-12-03 (Art): the filled part takes the colour of the forecast (n.level from barLevel).
  return el('span', { class: `need-bar${n.closes ? ' closes' : ''}${n.level ? ` lv-${n.level}` : ''}`, 'aria-label': t('{good} pro Minute: {made} von {need}', { good: CONFIG.goods[n.good].name, made: n.made, need: n.need }) },
    // Clean-Pass 2026-12-03 (QA): one number pair; the red gap and the light „mit Bau“ part speak through the bar
    // (no second number, no green check mark beside a red value).
    el('span', { class: 'nb-head' }, goodIcon(n.good, 16), el('span', {}, `${CONFIG.goods[n.good].name}/min`),
      el('b', {}, t('{made} von {need}', { made: n.made, need: n.need })),
      ...(n.after != null ? [el('small', { class: 'nb-after' }, el('i', {}), t('mit Bau'))] : [])),
    track);
}

function renderBalance(box, b) {
  if (!b) { box.classList.add('hidden'); box.replaceChildren(); return; }
  const madeTo = b.tower ? b.made : b.newMade;
  const needTo = b.tower ? b.withNew : b.need;
  const max = Math.max(1, b.made, b.need, madeTo, needTo);
  const pct = (v) => `${Math.round((v / max) * 100)}%`;
  const short = needTo > madeTo;
  const bar = (cls, from, to) => el('span', { class: `bal-track ${cls}` },
    el('i', { class: 'now', style: `width:${pct(Math.min(from, to))}` }),
    ...(to > from ? [el('i', { class: 'add', style: `left:${pct(from)};width:${pct(to - from)}` })] : []));
  const num = (from, to) => (to !== from ? `${from} → ${to}` : `${to}`);
  const unit = CONFIG.goods[b.good].name;
  const rows = [
    el('div', { class: 'bal-row' }, el('span', { class: 'bal-label' }, t('Herstellung')), bar('made', b.made, madeTo),
      el('b', {}, num(b.made, madeTo))),
    el('div', { class: 'bal-row' }, el('span', { class: 'bal-label' }, t('Bedarf im Kampf')), bar('need', b.need, needTo),
      el('b', {}, num(b.need, needTo))),
  ];
  // QA 2026-12-01: no need yet (no tower of this ammo) is grey, not a green „reicht“.
  const idle = needTo === 0;
  // QA 2026-12-02: the forecast of the next wave shows no empty tower → the stocks carry it: amber „knapp“, not red.
  const tight = balanceLevel(b) === 'tight';
  // QA 2026-12-02: the one-line hint (.slim) keeps „Bolzen“ and hides „pro Minute“.
  const head = el('div', { class: 'bal-head' }, goodIcon(b.good, 16), el('span', {}, unit, el('i', { class: 'pm' }, t(' pro Minute'))),
    el('em', {}, tight ? t('knapp') : short ? t('zu wenig') : idle ? t('noch kein Bedarf') : t('reicht')));
  if (!b.tower && b.newMade <= b.made && b.missing) head.append(el('small', {}, t('kein Zuwachs: {what} fehlt', { what: b.missing })));
  // QA 2026-12-01: when short, one line says what closes the gap and how much it brings (sim/supply.js fixFor).
  if (short && b.fix) {
    const closes = madeTo + b.fix.gain >= needTo;
    rows.push(el('div', { class: `bal-fix${closes ? '' : ' part'}` }, el('span', { class: 'bal-arrow' }, '→'),
      ...b.fix.types.map((t, i) => el('span', { class: 'bal-b' }, iconCanvas(t, 18), fixPart(t, b.fix.counts?.[i] ?? 1))),
      el('b', {}, `+${b.fix.gain}/min`), closes ? el('small', {}, priceText(b.fix.cost, b.gold)) : el('small', {}, t('reicht noch nicht'))));
  }
  if (tight) rows.push(el('div', { class: 'bal-note' }, t('Prognose Welle {n}: Munition reicht. Auf Dauer zu wenig.', { n: b.nextWave })));
  box.replaceChildren(head, ...rows);
  box.classList.toggle('short', short && !tight);
  box.classList.toggle('tight', tight);
  box.classList.toggle('idle', idle);
  box.classList.remove('hidden');
}

/**
 * QA 2026-12-02 (Kohlental, Armbrust gewählt): is the build hint one line? Yes once a tile is pinned (the player has
 * chosen), or when its whole form (rect, screen px) lies over a free tile for the chosen building (covers).
 */
export function hintSlim(pinned, rect, covers) {
  if (pinned) return true;
  return !!rect && covers(rect.x, rect.y, rect.w, rect.h);
}

/** QA 2026-12-02 (Rostfluss W14): price of a fix, with the missing gold („180 Gold, fehlen 40“). */
export function priceText(cost, gold) {
  const lack = gold == null ? 0 : cost - gold;
  return lack > 0 ? t('{cost} Gold, fehlen {lack}', { cost, lack }) : t('{cost} Gold', { cost });
}

function goodIcon(good, size = 18) {
  const c = el('canvas', { class: 'icon good', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawGoodIcon(ctx, good, size / 2, size / 2, size);
  return c;
}

function enemyIcon(type, size = 26) {
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawEnemyShape(ctx, type, size / 2, size / 2, size * 0.36);
  return c;
}

/** QA 2026-12-04 (Lernkarte „Neu: Störsender“ showed the depot): a stage card about an enemy shows that enemy's shape. */
/** POLISH 4 (QA 06.12.): a canvas icon from a key 'building:<type>', 'enemy:<type>', 'tech:<node>' or 'fx:<key>'. */
function artIcon(art, size) {
  const [kind, key] = art.split(':');
  if (kind === 'building' || kind === 'enemy') return stageIcon(key, size);
  if (kind !== 'tech') return goodIcon(key, size);
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawTechIcon(ctx, key, size / 2, size / 2, size);
  return c;
}

function stageIcon(type, size) {
  if (CONFIG.buildings[type] || !CONFIG.enemies[type]) return iconCanvas(type, size);
  const c = el('canvas', { class: 'icon', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  // A bit lower and smaller than enemyIcon: the jammer's antenna ball stays inside the canvas.
  drawEnemyShape(ctx, type, size / 2, size * 0.58, size * 0.3);
  return c;
}

const NUM = new Intl.NumberFormat(LOCALE);
/** German number format: 1.250 – large values compact (12,4 Tsd.). */
/** Do two screen rectangles { x, y, w, h } overlap (with `gap` px of margin)? */
export function rectsMeet(a, b, gap = 0) {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}

/**
 * QA 2026-11-30: the warning line never covers a card at the bottom left (stage card, tutorial card).
 * alert: { x, y, w, h } of the line in its home place, cards: open card rectangles, rootH: screen height.
 * Returns the `bottom` in px that puts the line `gap` px above the highest card it meets, or null (home place).
 */
/**
 * QA 2026-12-01: a fast player calls each wave right from the report. A tap on the wave button in the build
 * phase first shows a waiting stage card ('card'); a tap with the card open counts as read and starts the wave.
 */
export function waveTapAction({ waiting = 0, cardOpen = false, waveRunning = false } = {}) {
  if (!waveRunning && !cardOpen && waiting > 0) return 'card';
  return 'wave';
}

export function alertLift(alert, cards, rootH, gap = 8) {
  let top = Infinity;
  for (const c of cards) if (c && rectsMeet(alert, c, gap)) top = Math.min(top, c.y);
  return top === Infinity ? null : Math.round(rootH - top + gap);
}

export function fmt(n) {
  if (typeof n !== 'number') return String(n);
  if (Math.abs(n) >= 100000) return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(n / 1000)} ${t('Tsd.')}`;
  return NUM.format(Math.round(n));
}

export function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// QA 2026-12-01: upgrade values with one decimal („Schaden 7 → 9,5“, not „9,45“).
const DEC = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const INT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DEC2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }); // SLC-003 score factors (×1,56)
/** U5 (Gesellschafter 03.12.): headline values as whole numbers („42 → 70“); below 10 one decimal stays („7 → 9,5“). */
export const num = (v) => (Math.abs(v) >= 10 ? INT : DEC).format(v);
// Stats where a smaller number is the better one (shown green when it falls).
const LOWER_IS_BETTER = new Set(['ammo']);
/** QA 2026-12-01: what to do when the time in reach is short (coverageHint advice keeps the challenge). */
// QA 2026-12-02: depot / depotMove – the red stretch lies outside the network, a tower there cannot be built yet.
const COVER_ADVICE = {
  crossbow: t('Baue eine Armbrust näher am Pfad'), tower: t('Baue einen Turm näher am Pfad'), upgrade: t('Baue Türme am Pfad aus'),
  depot: t('Baue zuerst ein Depot zur roten Strecke'), depotMove: t('Reiße ein Depot ab und baue es zur roten Strecke'),
  first: t('Zuerst Nachschub, dann Türme'), // SL-041: the forecast says the ammo runs short
};

/**
 * QA 2026-12-02: layout of the two upgrade paths. Exactly one path at its top tier (no next step):
 * it becomes a strip (done) and the other path a full-width card (wide). Otherwise two columns.
 */
export function pathLayout(paths) {
  const open = paths.map((p) => !!p.next);
  const one = paths.length === 2 && open.filter(Boolean).length === 1;
  return { one, done: open.map((o) => one && !o), wide: open.map((o) => one && o) };
}

/** Upgrade path as a small tree: three nodes on a line – done (✓), next (glows), later, locked (🔒). */
function upgradeTree(p, i) {
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  return el('div', { class: `tree p${i}`, 'aria-label': t('{name}: Stufe {n} von {max}', { name: p.name, n: p.level, max: p.nodes.length }) },
    ...p.nodes.map((n, k) => el('span', { class: `node ${n.state}${n.master ? ' master' : ''}` },
      // Clean-Pass 2026-12-03: no price under the node – it looked like a value; the price stands on the button.
      // SLC-017: the Meisterstück (endless) is a star.
      el('i', {}, n.state === 'done' ? (n.master ? '★' : '✓') : n.state === 'locked' || (n.tech && n.state !== 'done') ? '🔒' : n.master ? '★' : ROMAN[k]))));
}

// Art 2026-11-30: icon of the headline stat of an upgrade card (FX icons in icons.js).
const ROW_ICON = { damage: 'damage', rate: 'rate', range: 'range', splash: 'splash', burst: 'splash', pierce: 'pierce', burn: 'burn', burnTime: 'burn', acid: 'acid', acidTime: 'acid', chain: 'chain' };

/** Headline of an upgrade card: the stat that changes most (a new effect first). Munition is a cost, never the headline. */
export function mainDeltaRow(rows) {
  let best = null;
  let bestScore = -1;
  for (const r of rows) {
    if (LOWER_IS_BETTER.has(r.key)) continue;
    const score = r.from === 0 ? Infinity : Math.abs(r.to / r.from - 1);
    if (score > bestScore) { best = r; bestScore = score; }
  }
  return best;
}

/** Art 2026-12-01: demolition icon (hammer over a broken wall), stroke in currentColor, 20 px. */
function demolishIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ['M3 21h18', 'M5 21v-6h4l1 2 2-2v6', 'M14 4l6 6', 'M17 7l-6.5 6.5', 'M12.5 5.5l3-3 6 6-3 3']) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.8');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.append(p);
  }
  return svg;
}

/**
 * Before → after of the next tier (Design-Grundsatz 8, Art 2026-11-30): one large headline with icon
 * („Schaden 7 → 9,45“), a before/after bar of the Wirkung, then the other changes and „Je Gold“.
 */
function deltaList(d, chainShown = false, effect = '') {
  const [a, b] = d.power;
  const pct = a > 0 ? Math.round((b / a - 1) * 100) : 0;
  const parts = [];
  const main = mainDeltaRow(d.rows);
  if (main) {
    const better = main.to > main.from;
    const icon = ROW_ICON[main.key] && hasIcon(ROW_ICON[main.key]) ? goodIcon(ROW_ICON[main.key], 16) : null;
    parts.push(el('div', { class: `dmain ${better ? 'up' : 'down'}` },
      el('span', { class: 'dlabel' }, ...(icon ? [icon] : []), main.label),
      el('span', { class: 'dval' }, el('s', {}, num(main.from)), ' → ', el('b', {}, num(main.to)))));
  } else if (effect) {
    // U5: an effect without a number (mines, pulse) is one short line in the headline slot.
    parts.push(el('div', { class: 'dmain text up' }, el('span', { class: 'dval' }, el('b', {}, effect))));
  }
  // SL-026 "Wirkung" = towerPower(): damage per minute × reach × area and control effects. Bar: before grey, after green.
  // U5 (Gesellschafter 03.12.): „je Gold“ is no longer shown – the ratio stays internal (advice, bots, tests).
  if (pct) {
    const before = Math.max(0, Math.min(100, (a / Math.max(a, b)) * 100));
    const after = Math.max(0, Math.min(100, (b / Math.max(a, b)) * 100));
    // U5 (Ruhe im Bild): „Wirkung“, the bar and „+69 %“ in one line.
    parts.push(el('div', { class: `dbar ${pct > 0 ? 'up' : 'down'}`, 'aria-label': `${t('Wirkung')} ${pct > 0 ? '+' : ''}${pct} %` },
      el('div', { class: 'dbar-top' }, el('span', {}, t('Wirkung')),
        el('div', { class: 'dbar-track' },
          el('i', { class: 'after', style: `width:${after.toFixed(1)}%` }),
          el('i', { class: 'before', style: `width:${before.toFixed(1)}%` })),
        el('span', { class: 'dpct' }, el('b', {}, `${pct > 0 ? '+' : ''}${pct} %`)))));
  }
  // Art 2026-12-01: the other changes as one row of icon chips („◎ 3,2 → 4“, „Bolzen 109 → 147/min“), ≥ 13 px.
  const chips = [];
  for (const r of d.rows) {
    if (r === main) continue;
    const better = LOWER_IS_BETTER.has(r.key) ? r.to < r.from : r.to > r.from;
    const val = `${DEC.format(r.from)} → ${DEC.format(r.to)}`;
    // QA 2026-12-02: the chain balance below (upChainRow) already shows the ammo of the upgrade.
    if (r.key === 'ammo' && d.ammo && chainShown) continue;
    if (r.key === 'ammo' && d.ammo) {
      // More ammo per minute is a cost, not a danger: copper with the ammo icon instead of a warning sign.
      const good = CONFIG.goods[d.ammo].name;
      chips.push(el('span', { class: `dchip ammo ${better ? 'less' : 'more'}`, title: t('{good} pro Minute', { good }), 'aria-label': `${t('{good} pro Minute', { good })} ${val}` },
        goodIcon(d.ammo, 15), el('small', {}, t('höchstens')), el('span', { class: 'dv' }, el('b', {}, val), el('small', {}, '/min')))); // QA 2026-12-01: same word as the panel
      continue;
    }
    const iconKey = ROW_ICON[r.key];
    const head = iconKey && hasIcon(iconKey) ? goodIcon(iconKey, 15) : el('span', {}, r.label);
    chips.push(el('span', { class: `dchip ${better ? 'up' : 'down'}`, title: r.label, 'aria-label': `${r.label} ${val}` }, head, el('b', {}, val)));
  }
  // Clean-Pass 2026-12-03: always three slots (headline, bar, extra row), so both paths share one grid.
  const slot = (cls, n) => n ?? el('div', { class: `dslot ${cls}` });
  const mainEl = parts.find((n) => n.classList.contains('dmain'));
  const barEl = parts.find((n) => n.classList.contains('dbar'));
  return el('div', { class: 'deltas' }, slot('dmain', mainEl), slot('dbar', barEl),
    slot('dchips', chips.length ? el('div', { class: 'dchips' }, ...chips) : null));
}

/**
 * QA 2026-12-02: chain balance of an upgrade, the same numbers as the build hint – „Kette 60/min · Bedarf 48 → 56“
 * with „reicht“ (green) or „zu wenig“ (orange) and the step that closes the gap. Only when the upgrade uses more ammo.
 * Pure view data: { good, made, from, to, short, fix: [{ type, name }], gain } or null.
 */
export function chainView(c) {
  if (!c || !(c.withUp > c.need)) return null;
  const short = c.withUp > c.made;
  const fix = short && c.fix?.types.length
    ? { types: c.fix.types.map((t, i) => ({ type: t, name: CONFIG.buildings[t].short ?? CONFIG.buildings[t].name, count: c.fix.counts?.[i] ?? 1, text: fixPart(t, c.fix.counts?.[i] ?? 1) })),
      gain: c.fix.gain, cost: c.fix.cost }
    : null;
  return { good: c.good, made: c.made, from: c.need, to: c.withUp, short, fix };
}

/**
 * Art 2026-12-02: the upgrade card shows the chain only when it delivers too little (one warning line plus the fix).
 * A chain that suffices needs no line – the card keeps name, effect, bar and price. Pure: chainView or null.
 */
export function chainWarn(c) {
  const v = chainView(c);
  // QA 2026-12-03: the same rule as the build hint (balanceLevel) – while the forecast of the next wave shows
  // no empty tower („Nachschub reicht“), the card shows no warning. One statement about the supply.
  return v && v.short && c.next !== 'ok' ? v : null;
}

/**
 * Art 2026-12-02: the button line of an upgrade – lock reason (13 px) and price (15 px) as separate parts, so the
 * price stays large and the line wraps between the parts instead of shrinking („🔒 Welle 4“ | „25 Gold“).
 * Pure: { why, price, warn } from the text of `pathModel` (`lockPrice`, „fehlen N Gold“ or „N Gold“).
 */
export function costParts(text) {
  if (!text) return { why: '', price: '', warn: false };
  const cut = text.lastIndexOf(' · ');
  if (text.startsWith('🔒') && cut > 0) return { why: text.slice(0, cut), price: text.slice(cut + 3), warn: true };
  return { why: '', price: text, warn: text.startsWith(t('fehlen {n} Gold').split('{n}')[0]) };
}

function upChainRow(c) {
  const v = chainWarn(c);
  if (!v) return null;
  const unit = CONFIG.goods[v.good].name;
  // Art 2026-12-02: one line „⚠ [Bolzen] Bedarf 82 → 91 · Kette 60/min“, then the fix as icons with counts and price.
  const fixText = v.fix ? v.fix.types.map((t) => t.text).join(', ') : '';
  const box = el('div', { class: 'upchain short',
    'aria-label': `${t('{good} pro Minute', { good: unit })}: ${t('Kette')} ${v.made}, ${t('Bedarf')} ${v.from} → ${v.to}, ${t('zu wenig')}${fixText ? `: ${fixText}, ${t('{n} Gold', { n: v.fix.cost })}` : ''}` },
    el('div', { class: 'uc-row' },
      el('span', { class: 'uc-seg' }, el('i', { class: 'uc-warn' }, '⚠'), goodIcon(v.good, 15), el('span', {}, t('Bedarf')), el('b', { class: 'to' }, `${v.from} → ${v.to}`)),
      el('span', { class: 'uc-seg' }, el('span', {}, t('Kette')), el('b', {}, `${v.made}/min`))),
    ...(v.fix ? [el('div', { class: 'uc-fix' },
      ...v.fix.types.map((t) => el('span', { title: t.text }, iconCanvas(t.type, 16), `+${t.count}`)),
      el('b', { class: 'uc-cost' }, t('{n} Gold', { n: v.fix.cost })))] : []));
  return box;
}

/** Clean-Pass 2026-12-03: lines of the tower panel that stay visible; the rest waits behind „Details“. */
export const TOWER_HEAD_LINES = new Set([t('Munition'), t('Engpass'), t('Rang'), t('Verbund')]); // SL-053: veteran rank and Verbund stay in the head
export const DETAILS_LABEL = { closed: t('Details: Nachschub, Werte, Ziel ▾'), open: t('Details schließen ▴') };
// Clean-Pass (Art 2026-12-03): end buttons in one short line each; the plan on „Weiter“ fits the button height.
/** ART J1.2: the phase sign of an endless shift (shiftview.js signShapes) as an SVG of `size` px. */
function shiftSign(idx, size) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('class', 'shift-sign');
  svg.setAttribute('aria-hidden', 'true');
  for (const sh of signShapes(idx)) {
    const n = document.createElementNS(NS, sh.tag);
    for (const [k, v] of Object.entries(sh.attrs)) n.setAttribute(k, String(v));
    svg.append(n);
  }
  return svg;
}

export const END_BUTTONS = { look: t('Karte ansehen'), endless: t('Endlos'), retry: t('Nochmal'), menu: t('Zum Hauptmenü') };

/**
 * Fehler (Gesellschafter, 03.12. 20:00): the end window always leads to the main menu – after a victory, a defeat and
 * the end of an endless match. „Kampagne“ is gone from here (it is one tap further in the main menu, no loop back
 * into the end window). Button ids from left to right; opts as for openEnd.
 */
export function endButtonIds({ onRetry = null, onEndless = null, replay = null, next = null } = {}) {
  return ['look', ...(onRetry ? ['menu', 'retry'] : []), ...(onEndless ? ['endless'] : []), ...(replay ? ['replay'] : []),
    ...(onRetry ? [] : ['menu']), ...(next ? ['next'] : [])];
}
const END_PIC = 40;

// Clean-Pass 2026-12-03 (QA): details of the wave preview behind one button.
export const PREVIEW_MORE = { closed: t('Details: Stärke, Reichweite ▾'), open: t('Details schließen ▴') };

/** Clean-Pass 2026-12-03 (QA): head of the preview – „Welle 5 · 20 Läufer“ for one type, else „Welle 15 · 73 Gegner“. */
export function previewTitle(label, items) {
  if (!items?.length) return label;
  return `${label} · ${previewCount(items)}`;
}

/** UX-Pass U4: size of the wave – „36 Läufer“ for one type, else „73 Gegner“ (head and folded line). */
export function previewCount(items) {
  const n = items.reduce((a, it) => a + it.count, 0);
  const one = items.length === 1 ? CONFIG.enemies[items[0].type] : null;
  return one ? `${n} ${low(one.plural)}` : t('{n} Gegner', { n });
}

/**
 * Clean-Pass 2026-12-03 (QA): „In Reichweite“ stands in the preview only when it asks for something – too short
 * (red) or a step (advice, idle gold). A good or only „knapp“ reach without a step waits behind „Details“.
 */
export function previewCoverShown(cover, step) {
  if (!cover) return false;
  return !!cover.low || !!step?.advice || !!step?.gold;
}

/** QA 2026-12-02: more enemies are a warning only when the supply forecast of the next wave shows empty towers. */
export function moreWarn(more, supply) {
  return !!more && more.ratio >= CONFIG.preview.moreRatio && !!supply?.forecast && !!(supply.short ?? !supply.ok);
}

/** UX-Pass U2: the tempo after `n` (1× → 2× → 3× → 1×), from CONFIG.sim.speeds. */
export function nextTempo(n) {
  const fast = CONFIG.sim.speeds.filter((s) => s > 0);
  return fast[(fast.indexOf(n) + 1) % fast.length] ?? fast[0];
}

/**
 * UX-Pass U2: what the two speed buttons show. speed: now (0 = pause), tempo: the last tempo > 0,
 * cap: the tempo the build phase really runs at (null: none). Pure, for tests.
 */
export function speedButtonsModel(speed, tempo, cap = null, rest = false) {
  const paused = speed === 0;
  const capped = !paused && cap != null && cap < tempo;
  // QA-Spaß 07.12.: no tower reaches the last enemies – the button offers the fastest tempo for the rest of the wave.
  const max = Math.max(...CONFIG.sim.speeds);
  const offer = !!rest && !paused && tempo < max;
  return {
    pause: { text: paused ? '▶' : '❚❚', active: paused, label: paused ? t('Weiterspielen') : t('Pause') },
    tempo: { text: offer ? t('Rest {n}×', { n: max }) : `${tempo}×`, active: !paused && tempo > 1, capped, idle: paused, rest: offer,
      label: offer ? t('Kein Turm erreicht die letzten Gegner: Rest der Welle mit {n}×', { n: max })
        : capped ? t('Tempo {n}×, Bauphase läuft mit {cap}×', { n: tempo, cap }) : t('Tempo {n}×', { n: tempo }) },
  };
}

export function createUI(root, handlers) {
  // --- Top bar -------------------------------------------------------------
  const resources = el('div', { class: 'hud-resources', id: 'hud-resources' });
  // Goal + progress (Design-Grundsatz 8): wave count, a track with one segment per wave (boss marked), stars.
  const goalLabel = el('b', {});
  const goalTrack = el('span', { class: 'goal-track' });
  const goalStars = el('span', { class: 'goal-stars' });
  // Kommandant: a small badge with the icon of the strongest branch and the number of talents in this match.
  const goalCmd = el('span', { class: 'goal-cmd hidden' });
  const modifierBadge = el('span', { class: 'hud-modifiers hidden' });
  const goalShift = el('span', { class: 'goal-shift hidden' }); // ART J1.2: phase sign of the endless shift
  const goalBtn = el('button', { class: 'goal', id: 'hud-goal', onclick: () => showGoalCard() }, el('span', { class: 'goal-w' }, `${t('Welle')} `, goalLabel), goalShift, goalTrack, goalStars, goalCmd, modifierBadge);
  // ART J1.1: one chip under the wave bar when a new shift begins (phase sign + „Schicht 3 · Tiefe Nacht“).
  const shiftChip = el('div', { class: 'shift-chip', 'aria-live': 'polite' });
  let shiftChipTimer = 0;
  let goalKey = '';
  let goalLives = null; // last lives-star state (v0.49.0)
  let goal = null;
  let speedCap = null;
  let restOn = false; // QA-Spaß 07.12.: „Rest 3×“ offered (setRestOffer)
  let activeModifierRows = [];
  let modifierKey = '';
  // UX-Pass U2 (Gesellschafter 2026-12-03): two buttons instead of four – pause (❚❚ / ▶) and one tempo button
  // that steps 1× → 2× → 3× and shows the tempo. A tap on the tempo also ends a pause.
  let speedNow = 1;
  let tempo = 1;
  const pauseBtn = el('button', { class: 'btn speed pause', 'data-speed': 0,
    onclick: () => handlers.onSpeed(speedNow === 0 ? tempo : 0) }, '❚❚');
  const tempoBtn = el('button', { class: 'btn speed tempo', 'data-speed': 'tempo',
    onclick: () => (restOn && speedNow > 0 && handlers.onRest ? handlers.onRest() : handlers.onSpeed(speedNow === 0 ? tempo : nextTempo(tempo))) }, '1×');
  // UX-Pass U1: no title, no version (main menu and settings show it), no FP (the research button shows them).
  // Active modifiers sit in the goal button (one element less); its card lists them.
  const bar = el('div', { class: 'hud-bar' },
    el('div', { class: 'hud-mid' }, resources, goalBtn),
    el('div', { class: 'hud-right' }, pauseBtn, tempoBtn,
      el('button', { class: 'btn', 'aria-label': t('Menü'), onclick: () => openMenu() }, '☰')),
  );
  root.append(bar);

  function paintSpeed() {
    const m = speedButtonsModel(speedNow, tempo, speedCap, restOn);
    pauseBtn.textContent = m.pause.text;
    pauseBtn.classList.toggle('active', m.pause.active);
    pauseBtn.setAttribute('aria-label', m.pause.label);
    tempoBtn.textContent = m.tempo.text;
    tempoBtn.classList.toggle('active', m.tempo.active);
    tempoBtn.classList.toggle('run', m.tempo.capped);
    tempoBtn.classList.toggle('idle', m.tempo.idle);
    tempoBtn.classList.toggle('rest', m.tempo.rest);
    tempoBtn.setAttribute('aria-label', m.tempo.label);
  }

  function modifierIcon(row, size) {
    return el('span', { class: 'modifier-icon', 'aria-hidden': 'true' }, goodIcon(row.icon, size));
  }

  /** UX-Pass U1: the active modifiers as a block of the goal card (tap on the goal button), none without modifiers. */
  function modifierBlock() {
    if (!activeModifierRows.length) return [];
    return [el('div', { class: 'cmd-match goal-modifiers' }, el('b', {}, t('Aktive Erschwernisse')),
      ...activeModifierRows.map((row) => el('div', { class: 'modifier-active-row' },
        modifierIcon(row, 28), el('span', { class: 'modifier-copy' }, el('b', {}, row.name), el('span', {}, row.detail)))))];
  }

  // --- Hint banner ---------------------------------------------------------
  // Warnings always; tips (kind 'tip') get a close button – closed tips never come back.
  const hintText = el('span', {});
  const hintClose = el('button', { class: 'hint-x', 'aria-label': t('Tipp schließen'), onclick: () => { if (lastHintId) handlers.onTipClose?.(lastHintId); } }, '✕');
  const hint = el('div', { class: 'hint hidden' }, hintText, hintClose);
  root.append(hint);
  let lastHint = '';
  let lastHintId = null;
  // Art 2026-11-30: a warning is one short line at the bottom left (red bar), never over the path.
  // Tap: the map shows the tower it means and its panel gives the full advice.
  const alertText = el('span', { class: 'alert-t' });
  const alert = el('button', { class: 'alert hidden', onclick: () => { if (lastAlert?.focus != null) handlers.onAlertTap?.(lastAlert.focus); } },
    alertText, el('span', { class: 'alert-go', 'aria-hidden': 'true' }, t('Zeigen ›')));
  root.append(alert);
  let lastAlert = null;
  let lastAlertKey = '';
  function setHint(model) {
    const warn = model && model.kind !== 'tip' ? model : null;
    const tipModel = warn ? null : model;
    const akey = warn ? `${warn.kind}|${warn.short ?? warn.text}|${warn.act}|${warn.focus}` : '';
    lastAlert = warn;
    if (akey !== lastAlertKey) {
      lastAlertKey = akey;
      // QA 2026-12-01: two lines – what happens (whole, no „…“) and what to build.
      alertText.replaceChildren(...(warn ? [el('b', {}, `⚠ ${warn.short ?? warn.text}`), ...(warn.act ? [el('small', {}, warn.act)] : [])] : []));
      alert.classList.toggle('hidden', !warn);
      alert.classList.toggle('danger', warn?.kind === 'danger');
      alert.classList.toggle('caution', warn?.kind === 'caution'); // QA 07.12.: a second row holds – yellow edge
      alert.setAttribute('aria-label', warn?.text ?? '');
    }
    liftAlert();
    const key = tipModel ? `${tipModel.kind}|${tipModel.text}` : '';
    if (key === lastHint) return;
    lastHint = key;
    lastHintId = tipModel?.id ?? null;
    hintText.textContent = tipModel?.text ?? '';
    hint.classList.toggle('hidden', !tipModel);
    hint.classList.toggle('tip', !!tipModel);
  }

  // Lesbarkeit (v0.45.4): a tip never covers the path. main.js rates the slots (path tiles under each one,
  // src/dodge.js) and moves the tip. Slots that meet another panel are left out.
  let hintSlot = 'top';
  let hintHome = null; // y of the home slot
  const boxOf = (n) => {
    if (!n || n.classList.contains('hidden') || n.offsetParent === null) return null;
    const r = n.getBoundingClientRect();
    return r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  };
  /** Candidate slots of the open tip in screen px, in order of preference (null without a tip, [] if none is free). */
  function hintSlots() {
    if (hint.classList.contains('hidden') || !hint.classList.contains('tip')) return null;
    const away = hint.classList.contains('away');
    if (away) hint.classList.remove('away'); // measure the waiting tip in its last slot
    const r = hint.getBoundingClientRect();
    if (away) hint.classList.add('away');
    if (hintSlot === 'top' || hintHome === null) hintHome = r.top; // under the HUD (CSS)
    const w = r.width;
    const h = r.height;
    const W = root.getBoundingClientRect().width || innerWidth;
    const edge = CONFIG.tips.edge;
    const bar = boxOf(tabsRow) ?? boxOf(buildBar);
    const slots = [
      { id: 'top', x: (W - w) / 2, y: hintHome, w, h },
      { id: 'left', x: edge, y: hintHome, w, h },
      { id: 'right', x: W - w - edge, y: hintHome, w, h },
    ];
    if (bar) slots.push({ id: 'low', x: (W - w) / 2, y: bar.y - h - edge, w, h });
    // QA 2026-12-01: the build hint (ammo balance) and the ✓ button count as panels – a tip never covers them.
    const panels = [info, preview, previewMini, alert, report, reportChip, unlockCard, bossCard, coach, waveBtn, netBtn, techBtn, toolInfo, confirmBtn]
      .map(boxOf).filter(Boolean);
    return slots.filter((s) => !panels.some((p) => rectsMeet(s, p, 6)));
  }
  /**
   * Moves the tip to a slot from hintSlots(); 'top' is its home under the HUD.
   * null: no slot is free – the tip waits (hidden) until a panel closes; it comes back by itself.
   */
  function setHintSlot(slot) {
    hint.classList.toggle('away', !slot);
    if (!slot) return;
    const left = slot.id === 'top' ? '' : `${Math.round(slot.x)}px`;
    const top = slot.id === 'top' ? '' : `${Math.round(slot.y)}px`;
    if (slot.id === hintSlot && hint.style.left === left && hint.style.top === top) return;
    hintSlot = slot.id;
    hint.classList.toggle('free', slot.id !== 'top');
    hint.style.left = left;
    hint.style.top = top;
  }
  const currentHintSlot = () => hintSlot;

  // QA 2026-11-30: with a card open at the bottom left, the warning line stands above it (both readable).
  let alertHome = null;
  let lastLift = '';
  function liftAlert() {
    if (alert.classList.contains('hidden')) return;
    const box = (n) => {
      if (n.classList.contains('hidden') || n.classList.contains('up')) return null;
      const r = n.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    if (!alertHome || lastLift === '') {
      const r = alert.getBoundingClientRect();
      alertHome = { x: r.left, y: r.top, w: r.width, h: r.height };
    }
    const lift = alertLift(alertHome, [box(unlockCard), box(coach)], root.getBoundingClientRect().bottom || innerHeight);
    const v = lift == null ? '' : `${lift}px`;
    if (v === lastLift) return;
    lastLift = v;
    alert.style.bottom = v;
    alert.classList.toggle('lifted', !!v);
  }

  // --- ART E3.1 boss bar (replaces the hint while a boss is alive) -------------------------------
  // One row per boss (at most CONFIG.anim.boss.barMax): dome icon, name, HP, armour chip, HP bar with the damage of
  // the last 0.6 s as a light rest. A fallen boss: bar empties, name struck through, „besiegt“, row fades out.
  // Tap on a row (or the bar): the camera glides to that boss.
  const bossBar = el('div', { class: 'boss hidden', role: 'button', 'aria-label': t('Zum Boss'), onclick: (ev) => {
    const row = ev.target.closest?.('.boss-row:not(.down)') ?? bossBar.querySelector('.boss-row:not(.down)');
    if (row) handlers.onBossTap?.(Number(row.dataset.id));
  } });
  root.append(bossBar);
  const bossRows = new Map(); // boss id -> { row, fill, trail, hp, key }
  function bossRow(b) {
    const fill = el('i', { class: 'fill' });
    const trail = el('i', { class: 'trail' });
    const hp = el('span', { class: 'boss-hp' });
    const armor = CONFIG.enemies[b.type].armor;
    const run = el('em', { class: 'boss-run' }); // QA-Spaß 05.12.: „♥ −10 · HQ in 0:40“, red once no tower reaches its way
    const row = el('div', { class: 'boss-row', 'data-id': String(b.id) },
      el('div', { class: 'boss-head' }, enemyIcon(b.type, 22), el('b', {}, CONFIG.enemies[b.type].name), hp,
        ...(armor ? [el('em', { class: 'boss-chip' }, t('Panzerung {n}', { n: armor }))] : [])),
      el('span', { class: 'boss-track' }, trail, fill),
      run);
    return { row, fill, trail, hp, run, key: '', runKey: '' };
  }
  /** list: living bosses [{ id, type, frac, hp }]; gone: [{ id, fallen }] – bosses that left the map since the last call. */
  function setBoss(list, gone = []) {
    for (const g of gone) {
      const r = bossRows.get(g.id);
      if (!r) continue;
      bossRows.delete(g.id);
      if (!g.fallen) { r.row.remove(); continue; }
      r.row.classList.add('down');
      r.fill.style.width = '0%';
      r.trail.style.width = '0%';
      r.hp.textContent = t('besiegt');
      setTimeout(() => { r.row.remove(); if (!bossBar.querySelector('.boss-row')) bossBar.classList.add('hidden'); }, CONFIG.anim.boss.fadeSeconds * 1000);
    }
    for (const b of list) {
      let r = bossRows.get(b.id);
      if (!r) { r = bossRow(b); bossRows.set(b.id, r); bossBar.append(r.row); }
      if (b.leak != null) {
        const sec = Number.isFinite(b.eta) ? Math.ceil(b.eta) : null;
        const runKey = `${b.leak}|${sec}|${b.open}`;
        if (runKey !== r.runKey) {
          r.runKey = runKey;
          const time = sec === null ? '–' : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
          r.run.textContent = b.open ? t('Kein Turm mehr am Weg · ♥ −{n} · HQ in {time}', { n: b.leak, time })
            : t('♥ −{n} · HQ in {time}', { n: b.leak, time });
          r.row.classList.toggle('open', !!b.open);
        }
      }
      const key = Math.round(b.frac * 400);
      if (key === r.key) continue;
      r.key = key;
      const w = `${Math.max(0, Math.min(1, b.frac)) * 100}%`;
      r.fill.style.width = w;
      r.trail.style.width = w; // the trail follows after a delay (style.css .boss-track .trail)
      r.hp.textContent = t('{n} LP', { n: Math.ceil(b.hp) });
    }
    bossBar.classList.toggle('hidden', !bossBar.querySelector('.boss-row'));
  }

  // --- Alarm (QA, SL-025): red edge flash on lost lives + marker that points to the exit gate ---------
  const hurt = el('div', { class: 'hurt' });
  const alarmText = el('b', {});
  const alarmArrow = el('i', { class: 'arr' });
  const alarmBtn = el('button', { class: 'alarm hidden', 'aria-label': t('Zum Tor'), onclick: () => handlers.onAlarm?.() }, alarmArrow, alarmText);
  root.append(hurt, alarmBtn);
  let lastAlarm = '';
  function setAlarm(a) {
    const key = a ? `${Math.round(a.x)}|${Math.round(a.y)}|${a.off}|${!!a.thin}|${a.fade}|${a.text}|${Math.round(a.angle * 20)}` : '';
    if (key === lastAlarm) return;
    lastAlarm = key;
    alarmBtn.classList.toggle('hidden', !a);
    if (!a) return;
    alarmBtn.classList.toggle('off', a.off);
    alarmBtn.classList.toggle('fade', !!a.fade);
    alarmBtn.classList.toggle('thin', !!a.thin); // POLISH 2: see-through over enemies or the HQ
    alarmBtn.style.transform = `translate(${Math.round(a.x)}px, ${Math.round(a.y)}px)`;
    alarmArrow.style.transform = `rotate(${a.angle}rad)`;
    if (alarmText.textContent !== a.text) alarmText.textContent = a.text;
  }
  // QA 2026-12-01 (Eisenkessel): gate signs at the screen edge (src/gatesign.js). Tap: the camera glides to the gate.
  const gateEls = [];
  let lastGates = '';
  function setGateSigns(list) {
    const key = list.map((g) => `${g.kind}|${g.route}|${Math.round(g.x)}|${Math.round(g.y)}|${Math.round(g.angle * 20)}|${g.name}|${g.halfW}|${g.boss}|${g.pulse}|${!!g.thin}`).join(';');
    if (key === lastGates) return;
    lastGates = key;
    while (gateEls.length < list.length) {
      const arr = el('i', { class: 'garr' });
      const name = el('b', {});
      const mark = el('span', { class: 'gheart' }, '♥');
      const dome = el('span', { class: 'gboss hidden' }); // ART E3.2: dome icon of the boss on this route
      const btn = el('button', { class: 'gate-sign hidden', onclick: () => handlers.onGateSign?.(btn.dataset.route | 0, btn.dataset.kind) },
        arr, mark, name, dome);
      gateEls.push({ btn, arr, name, mark, dome, boss: null });
      root.insertBefore(btn, alarmBtn);
    }
    gateEls.forEach((g, i) => {
      const s = list[i];
      g.btn.classList.toggle('hidden', !s);
      if (!s) return;
      g.btn.dataset.route = String(s.route);
      g.btn.dataset.kind = s.kind ?? 'gate';
      // Art 2026-12-03: an entrance sign shows only the arrow (the » said the same); a gate keeps its ♥.
      // The width follows the text (gatesign.js signHalfW), the sign is centred on its point.
      const entry = s.kind === 'entry';
      g.btn.classList.toggle('entry', entry);
      g.btn.classList.toggle('thin', !!s.thin); // POLISH 2: see-through over enemies
      g.mark.classList.toggle('hidden', entry);
      g.btn.style.width = `${2 * s.halfW}px`;
      g.btn.setAttribute('aria-label', entry ? t('Zum {name}: hier kommen die Gegner', { name: s.name }) : t('Zum {name}', { name: s.name }));
      g.btn.style.transform = `translate(${Math.round(s.x - s.halfW)}px, ${Math.round(s.y)}px)`;
      g.arr.style.transform = `rotate(${s.angle}rad)`;
      if (g.name.textContent !== s.name) g.name.textContent = s.name;
      if (g.boss !== s.boss) {
        g.boss = s.boss;
        g.dome.replaceChildren(...(s.boss ? [enemyIcon(s.boss, CONFIG.gateSign.size.boss)] : []));
        g.dome.classList.toggle('hidden', !s.boss);
        g.btn.classList.toggle('has-boss', !!s.boss);
        if (!s.boss) g.btn.classList.remove('boss-in');
      }
      if (s.pulse) { // the first sight in a boss wave: the frame pulses 2× (style.css)
        g.btn.classList.remove('boss-in');
        void g.btn.offsetWidth;
        g.btn.classList.add('boss-in');
      }
    });
  }

  // ART E3.2: pointers at the screen edge to bosses off screen – circle with the dome icon and a small arrow; tap = glide.
  const ptrEls = [];
  let lastPtrs = '';
  function setBossPointers(list) {
    const key = list.map((p) => `${p.id}|${Math.round(p.x)}|${Math.round(p.y)}|${Math.round(p.angle * 20)}`).join(';');
    if (key === lastPtrs) return;
    lastPtrs = key;
    while (ptrEls.length < list.length) {
      const arr = el('i', { class: 'bp-arr' });
      const icon = el('span', { class: 'bp-icon' });
      const btn = el('button', { class: 'boss-ptr hidden', 'aria-label': t('Zum Boss'), onclick: () => handlers.onBossTap?.(Number(btn.dataset.id)) },
        el('span', { class: 'bp-ring' }, icon), arr);
      ptrEls.push({ btn, arr, icon, type: null });
      root.insertBefore(btn, alarmBtn);
    }
    ptrEls.forEach((p, i) => {
      const s = list[i];
      p.btn.classList.toggle('hidden', !s);
      if (!s) return;
      p.btn.dataset.id = String(s.id);
      if (p.type !== s.type) { p.type = s.type; p.icon.replaceChildren(enemyIcon(s.type, 18)); }
      p.btn.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
      p.arr.style.transform = `rotate(${s.angle}rad)`;
    });
  }

  // ART E3.2: a red vignette on the screen edge when a boss enters (1.2 s in and out, once per wave – main.js).
  const bossVig = el('div', { class: 'boss-vig' });
  root.append(bossVig);
  function bossVignette() {
    bossVig.classList.remove('show');
    void bossVig.offsetWidth;
    bossVig.classList.add('show');
  }
  /** Screen rects of open cards and the wave preview (gate signs move off them) and of the building panel (signs under it hide). */
  // QA 2026-12-01: the build hint („Depot: Erweitert das Netz …“) and the ✓ button count as cards, too – a sign never covers them.
  function cardRects() {
    const o = root.getBoundingClientRect();
    // The building panel (right) is tall: a sign under it is dropped, not moved (drop).
    // CEO 2026-12-02: the tip line counts, too (Eisenkessel: „Tippe auf einen Turm …“ covered „Nordtor“).
    // QA 2026-12-03 (Eisenkessel W5): the report and its chip („Welle 4 geschafft ›“) and the warning count, too.
    return [unlockCard, coach, preview, previewMini, toolInfo, confirmBtn, hint, alert, report, reportChip, info].filter((n) => !n.classList.contains('hidden') && n.offsetParent !== null).map((n) => {
      const r = n.getBoundingClientRect();
      return { left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top, drop: n === info };
    });
  }
  /** QA 2026-12-01: screen rects of the fixed HUD (top bar, build bar, wave button, corner buttons): a gate under them is not seen. */
  function hudRects() {
    const o = root.getBoundingClientRect();
    const out = [];
    for (const n of [bar, buildBar, tabsRow, waveBtn, netBtn, techBtn]) {
      const r = n.getBoundingClientRect();
      if (r.width && r.height) out.push({ left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top });
    }
    return out;
  }
  function flashHurt() {
    hurt.classList.remove('on');
    void hurt.offsetWidth; // restart the animation
    hurt.classList.add('on');
  }

  // --- Developer overlay (STANDARDS §3): FPS, frame time, entities ---------------------
  const dev = el('div', { class: 'dev hidden' });
  root.append(dev);
  function setDev(text) {
    dev.classList.toggle('hidden', !text);
    if (text && dev.textContent !== text) dev.textContent = text;
  }

  // --- Wave banner (ART.md: 1,5 s, dezent) ------------------------------------
  const bannerTitle = el('b', {});
  const bannerSub = el('span', {});
  const banner = el('div', { class: 'banner' }, bannerTitle, bannerSub);
  root.append(banner);
  let bannerTimer = 0;
  function showBanner(title, sub, ms) {
    bannerTitle.textContent = title;
    bannerSub.textContent = sub ?? '';
    // POLISH 2 (Messingküste W1: the start toast lay on „Welle 1“): the banner takes the place, the toast waits.
    if (yieldMsg(msgs, nowS(), CONFIG.toast.queue.rest)) renderToast();
    banner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => banner.classList.remove('show'), ms);
  }

  // --- SL-025: boss card – announcement before the boss wave and the entrance ---------------
  const bossCard = el('div', { class: 'bosscard hidden' });
  root.append(bossCard);
  let bossCardTimer = 0;
  /** tag: small label above the title ("Ankündigung" / "Boss"); facts: short value chips. */
  function showBossCard(type, tag, title, facts, ms) {
    bossCard.replaceChildren(enemyIcon(type, 48),
      el('div', { class: 'bc-txt' }, el('span', { class: 'bc-tag' }, tag), el('b', {}, title),
        el('div', { class: 'bc-facts' }, ...facts.map((f) => el('i', {}, f)))));
    bossCard.classList.remove('hidden', 'show', 'to-bar');
    void bossCard.offsetWidth; // restart the entrance animation
    bossCard.classList.add('show');
    banner.classList.remove('show'); // the card takes the place of the wave banner
    bossBar.classList.add('under-card'); // ... and of the boss bar (same spot under the goal bar)
    clearTimeout(bossCardTimer);
    // ART E3.1: card and bar are one element – after its time the card shrinks into the bar, then the bar shows
    bossCardTimer = setTimeout(() => {
      bossCard.classList.add('to-bar');
      bossCardTimer = setTimeout(() => { bossCard.classList.add('hidden'); bossCard.classList.remove('to-bar'); bossBar.classList.remove('under-card'); },
        CONFIG.anim.boss.shrinkSeconds * 1000);
    }, ms);
  }

  // --- Build bar with tabs (VISION §11) -----------------------------------------
  const buildButtons = new Map();
  let lastLimKey = '';
  let lastPrices = null; // v1.1: build prices of the match (talents), same object while the match runs
  const buildBar = el('div', { class: 'build-bar' });
  // QA 04.12. (Bergpass, 6 build buttons, English): the one-row running wave button („8 enemies left · Show the lead
  // enemy ›“) reached over the „Lab“ button. When it would meet the build bar, its two parts stand in two lines.
  let lastWaveShape = '';
  function stackWave() {
    const btn = root.querySelector('.wave-btn');
    if (!btn) return;
    btn.classList.remove('stack');
    if (!btn.classList.contains('running')) return;
    const a = btn.getBoundingClientRect();
    const b = buildBar.getBoundingClientRect();
    if (b.width > 0 && waveMeetsBar(a, b, CONFIG.camera.freeMargin)) btn.classList.add('stack');
  }
  // POLISH 2 (QA 04.12., Bergpass): „Auswahl aufheben“ never lies on „Forschung“ – slim (✕) or above the bar.
  function fitCancel() {
    const btn = buildBar.querySelector('.tool-cancel');
    if (!btn || btn.classList.contains('hidden')) return;
    btn.classList.remove('slim', 'lift');
    let right = 0;
    for (const n of root.querySelectorAll('.net-btn')) {
      const r = n.getBoundingClientRect();
      if (r.width > 0) right = Math.max(right, r.right);
    }
    const fit = cancelFit(buildBar.getBoundingClientRect().left, right, CONFIG.buildBar.cancel);
    if (fit !== 'wide') btn.classList.add(fit === 'lift' ? 'slim' : fit, fit);
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { stackWave(); fitCancel(); }).observe(buildBar);
  const tabsRow = el('div', { class: 'build-tabs' });
  const tabButtons = new Map();
  let activeTab = CONFIG.buildTabs[0].id;
  const seenUnlocked = new Set(); // buildings the player has seen unlocked (for the "new" dot)
  const freshLearn = new Set(); // SL-022: buildings of a just opened learning stage (tab dot until seen)
  let lastUnlocked = new Set();
  for (const tab of CONFIG.buildTabs) {
    const dot = el('i', { class: 'dot' });
    const tb = el('button', { class: 'tab', onclick: () => selectTab(tab.id) }, tab.name, dot);
    tabButtons.set(tab.id, tb);
    tabsRow.append(tb);
    for (const type of tab.items) {
      const d = CONFIG.buildings[type];
      const cost = el('span', { class: 'cost' }, String(d.cost));
      const lim = el('span', { class: 'blim hidden' }); // QA 2026-12-01: challenge limit "4 / 4 ★"
      const strip = el('i', { class: 'chain-strip hidden' }); // ART I2: chain colour under the icon
      // QA 2026-12-03: a building research opened during the match carries a green dot until the first tap.
      const btn = el('button', { class: 'build-btn', 'data-tab': tab.id, onclick: () => { btn.classList.remove('fresh'); handlers.onTool(type); } },
        iconCanvas(type), strip, el('span', { class: 'name' }, d.short), cost, lim, el('i', { class: 'bdot' }));
      btn._strip = strip;
      btn._cost = cost;
      btn._lim = lim;
      buildButtons.set(type, btn);
      buildBar.append(btn);
    }
  }
  // Clean-Pass (QA 2026-12-03): up to CONFIG.buildBar.flatMax buildings stand in one row without tabs, one tap each.
  let flat = false;
  // QA 2026-12-03: only buildable cards count – locked ones are not on the bar (research window names them).
  function applyBarMode(shown) {
    const mode = barMode(CONFIG.buildTabs, shown);
    flat = mode.flat;
    tabsRow.classList.toggle('hidden', flat);
    root.classList.toggle('bar-flat', flat);
    for (const [type, btn] of buildButtons) btn.classList.toggle('group-start', mode.starts.includes(type));
    // A tab without a buildable card is not shown; the active tab moves to the first one with cards.
    const set = new Set(shown);
    for (const tab of CONFIG.buildTabs) tabButtons.get(tab.id).classList.toggle('hidden', !tab.items.some((i) => set.has(i)));
    if (!flat && !CONFIG.buildTabs.find((tb) => tb.id === activeTab)?.items.some((i) => set.has(i))) {
      activeTab = CONFIG.buildTabs.find((tb) => tb.items.some((i) => set.has(i)))?.id ?? activeTab;
    }
  }
  function selectTab(id) {
    activeTab = id;
    for (const [tid, tb] of tabButtons) tb.classList.toggle('active', tid === id);
    for (const [type, btn] of buildButtons) {
      const show = flat || btn.dataset.tab === id;
      btn.classList.toggle('hidden', !show);
      if (show && lastUnlocked.has(type)) seenUnlocked.add(type);
      if (show) freshLearn.delete(type);
    }
    updateTabDots();
  }
  function updateTabDots() {
    for (const tab of CONFIG.buildTabs) {
      const fresh = tab.id !== activeTab && tab.items.some((t) => (CONFIG.buildings[t].tech && lastUnlocked.has(t) && !seenUnlocked.has(t)) || freshLearn.has(t));
      tabButtons.get(tab.id).classList.toggle('fresh', fresh);
    }
  }
  root.append(tabsRow, buildBar);
  selectTab(activeTab);
  // Two lines: what the building does, then how to place it (SL-018: tap, or drag and release).
  const toolName = el('b', {});
  const toolHow = el('span', {}, t('Tippe auf ein grünes Feld, dann baue mit ✓. Ein Finger verschiebt die Karte.'));
  // QA 2026-12-01: ammo balance of the chosen building (sim/supply.js) – made vs. needed in a fight, as bars.
  const toolBal = el('div', { class: 'tool-bal hidden' });
  const toolInfo = el('div', { class: 'tool-info hidden' }, toolName, toolBal, toolHow);
  root.append(toolInfo);
  let fitTool = null; // QA 2026-12-02: tool of the last fit check, and the rect of its whole hint (setToolFit)
  let fitRect = null;
  // QA 2026-12-01: the wave preview starts right of the build tabs, the build hint stays inside their span.
  // Measured on screen (tab widths come from the text); style.css has a fallback until the first layout.
  function layoutBottom() {
    const t = (flat ? buildBar : tabsRow).getBoundingClientRect();
    const b = waveBtn.getBoundingClientRect();
    if (!t.width || !b.width) return;
    const box = root.getBoundingClientRect();
    const room = bottomRoom({ x: t.left - box.left, y: t.top - box.top, w: t.width, h: t.height }, b.right - box.left, CONFIG.preview.tabsGap);
    // Art 2026-12-03: at most CONFIG.preview.maxWidth wide, so the preview covers little of the map.
    root.style.setProperty('--preview-max', `${Math.min(room.preview, CONFIG.preview.maxWidth)}px`);
    root.style.setProperty('--hint-max', `${room.hint}px`);
  }
  window.addEventListener('resize', layoutBottom);
  // SL-030: big X left of the build bar (cancel the choice) and the ✓ button next to a pinned preview.
  const cancelBtn = el('button', { class: 'tool-cancel hidden', 'aria-label': t('Auswahl aufheben'), onclick: () => handlers.onToolCancel() },
    el('span', { class: 'x' }, '✕'), el('span', { class: 'lbl' }, t('Auswahl aufheben')));
  buildBar.append(cancelBtn);
  let lastCancelHidden = true;
  const confirmCost = el('span', { class: 'cost' });
  const confirmBond = el('small', { class: 'bond' }); // SL-053 Verbund: „Verbund +16 %“ under „Bauen“
  const confirmBtn = el('button', { class: 'confirm hidden', 'aria-label': t('Bauen'), onclick: () => handlers.onConfirm() },
    el('span', { class: 'tick' }, '✓'), el('span', { class: 'lbl' }, t('Bauen'), el('small', { class: 'lose' }, t('★ verlieren')), confirmBond), confirmCost);
  root.append(confirmBtn);
  let confirmKey = '';

  // --- Wave button ---------------------------------------------------------
  const waveTitle = el('b', {});
  const waveSub = el('span', {});
  const waveFill = el('i', {});
  const waveBar = el('span', { class: 'wave-bar hidden', 'aria-hidden': 'true' }, waveFill); // v0.46.0: progress of the running wave
  const waveBtn = el('button', { class: 'wave-btn', onclick: () => handlers.onStartWave() }, waveTitle, waveSub, waveBar);
  root.append(waveBtn);
  const preview = el('div', { class: 'preview hidden' });
  root.append(preview);
  let lastPreview = '';
  let previewArgs = []; // Clean-Pass 2026-12-03: the last preview data (the „Details“ button redraws it)
  let previewMore = false; // Clean-Pass 2026-12-03: preview details open (per page load)
  // UX-Pass U4: the preview is one line above „Welle N rufen“; a tap opens it. A verdict that costs lives (✗)
  // opens it once by itself. Each new wave starts folded.
  let previewOpen = false;
  let openFor = null; // label of the wave the open state belongs to
  let autoFor = null; // label of the wave whose ✗ opened the preview by itself
  let steerFor = null; // QA-Spaß 06.12.: label of the wave whose ★ question opened the preview
  // QA 2026-12-01: only one panel on the right. While a building panel is open, the preview is one line
  // above the wave button; a tap closes the panel and shows the whole preview again.
  const miniLabel = el('b', {});
  const miniCount = el('span', { class: 'cnt' });
  const miniBoss = el('span', { class: 'mboss hidden' }, 'Boss');
  const miniWarn = el('span', { class: 'mwarn hidden' });
  // QA 2026-12-01: a pinned build with its ✓ button hides the preview, too (the button and its warning stay free);
  // a tap on the line drops the pin and shows the whole preview again.
  // Clean-Pass 2026-12-03 (QA): with an open card the tap counts as „Verstanden“.
  const previewMini = el('button', { class: 'preview-mini hidden', 'aria-label': t('Wellen-Vorschau zeigen'),
    onclick: () => {
      if (cardShown() && !panelShown()) { unlockCard.querySelector('.btn.primary')?.click(); return; }
      previewOpen = true;
      if (confirmOpen) handlers.onUnpin();
      else if (panelShown()) handlers.onDeselect();
      syncMini();
    } },
    miniLabel, miniCount, miniBoss, miniWarn, el('span', { class: 'go' }, '▴'));
  root.append(previewMini);
  let miniData = null; // { label, count, boss, verdict } of the last preview, null without a preview
  let confirmOpen = false; // the ✓ button of a pinned build is on screen
  const panelShown = () => !info.classList.contains('hidden');
  const cardShown = () => !unlockCard.classList.contains('hidden');
  function syncMini() {
    const panel = panelShown();
    const card = cardShown();
    const open = panel || confirmOpen || card;
    root.classList.toggle('panel-open', panel);
    root.classList.toggle('pin-open', confirmOpen && !panel);
    root.classList.toggle('card-open', card && !panel && !confirmOpen);
    root.classList.toggle('preview-folded', !previewOpen); // UX-Pass U4
    const show = (open || !previewOpen) && !!miniData;
    root.classList.toggle('has-mini', show && open);
    previewMini.classList.toggle('hidden', !show);
    if (!show) return;
    const { label, count, boss, verdict } = miniData;
    miniLabel.textContent = label;
    miniCount.textContent = count;
    miniBoss.classList.toggle('hidden', !boss);
    miniWarn.className = `mwarn ${verdict ? verdict.level : 'hidden'}`;
    miniWarn.textContent = verdict ? verdict.text : '';
    // POLISH 3 (QA 04.12., „× Munition fe…“; tests/text-clip.mjs, Bergpass W14): a verdict that does not fit beside
    // wave, count and Boss gets its own second line – never cut.
    previewMini.classList.remove('two');
    if (verdict && miniWarn.scrollWidth > miniWarn.clientWidth + 1) previewMini.classList.add('two');
  }

  // --- Info panel ----------------------------------------------------------
  // Rebuilt only when its structure changes; values are patched in place so that
  // buttons survive the per-frame updates (taps would get lost otherwise).
  const info = el('div', { class: 'info hidden' });
  root.append(info);
  let infoStruct = '';
  let infoRefs = null;
  // Scroll hint: a soft shadow with „mehr“ at the bottom while content is hidden below.
  function updateMore() {
    const more = info.scrollHeight > info.clientHeight + 2 && info.scrollTop + info.clientHeight < info.scrollHeight - 4;
    if (info.classList.contains('more') !== more) info.classList.toggle('more', more);
  }
  info.addEventListener('scroll', updateMore, { passive: true });
  const TARGET_LABELS = { first: t('Erster'), last: t('Letzter'), strong: t('Stärkster'), near: t('Nächster'), net: t('Netz') };
  let detailsOpen = false; // Clean-Pass 2026-12-03: tower details (use, route, values, target), closed by default
  /** Clean-Pass 2026-12-03 (Art): load bar and upgrade card of a depot or the HQ (view from depotview.js). */
  function depotParts(id, v) {
    const P = CONFIG.panel.depot;
    let load = null;
    const refs = {};
    if (v.load) {
      refs.fill = el('i', {});
      refs.word = el('b', {});
      refs.tip = el('div', { class: 'load-tip hidden' });
      load = el('div', { class: 'loadbar' },
        el('div', { class: 'load-top' }, el('span', { class: 'lk' }, P.loadLabel), el('div', { class: 'load-track' }, refs.fill), refs.word), refs.tip);
      refs.load = load;
    }
    const tree = upgradeTree({ name: P.pathName, level: v.nodes.filter((n) => n.state === 'done').length, nodes: v.nodes }, 0);
    let card;
    if (v.next) {
      refs.cost = el('span', { class: 'cost' });
      refs.btn = el('button', { class: 'btn wide upgrade', onclick: () => handlers.onUpgrade(id) }, el('span', {}, v.next.name), refs.cost);
      const rows = v.next.rows.map((r) => el('div', { class: 'dmain up' },
        el('span', { class: 'dlabel' }, ...(hasIcon(r.key) ? [goodIcon(r.key, 16)] : []), r.label),
        el('span', { class: 'dval' }, el('s', {}, DEC.format(r.from)), ' → ', el('b', {}, DEC.format(r.to)), el('small', {}, ` ${r.unit}`))));
      card = el('div', { class: 'paths one' }, el('div', { class: 'path wide depot' },
        el('div', { class: 'path-head' }, el('b', {}, P.pathName)), tree, refs.btn, el('div', { class: 'deltas' }, ...rows),
        v.next.effect ? el('p', { class: 'muted small' }, v.next.effect) : ''));
    } else {
      card = el('div', { class: 'paths one' }, el('div', { class: 'path done' },
        el('div', { class: 'path-head' }, el('b', {}, P.pathName)), tree, el('div', { class: 'muted small' }, v.doneText)));
    }
    patchDepot(refs, v);
    return { load, card, ...refs };
  }
  function patchDepot(r, v) {
    if (r.fill && v.load) {
      r.fill.style.width = `${(v.load.share * 100).toFixed(1)}%`;
      if (r.word.textContent !== v.load.word) r.word.textContent = v.load.word;
      r.load.dataset.tone = v.load.tone;
      if (r.tip.textContent !== v.load.tip) r.tip.textContent = v.load.tip;
      r.tip.classList.toggle('hidden', !v.load.tip);
    }
    if (r.cost && v.next && r.cost.dataset.t !== v.next.price) {
      r.cost.dataset.t = v.next.price;
      const cp = costParts(v.next.price);
      r.cost.replaceChildren(...(cp.why ? [el('span', { class: 'why-t' }, cp.why)] : []), el('b', {}, cp.price));
      r.cost.classList.toggle('why', !!cp.why);
      r.cost.classList.toggle('short', cp.warn);
      r.btn.classList.toggle('locked', !v.next.ok);
    }
  }
  let factoryOpen = false; // Clean-Pass 2026-12-03: factory details (recipe amounts, time), closed by default
  /** Clean-Pass 2026-12-03 (Art, Fabrik-Panel): one recipe row [in + in → out], the rate once under the arrow. */
  function factoryParts(v, parts) {
    const F = CONFIG.panel.factory;
    const slotEl = (s) => {
      const r = { fill: el('i', {}), count: el('b', {}) };
      r.box = el('div', { class: 'fslot' }, el('div', { class: 'fslot-top' }, goodIcon(s.good, 22), r.count), el('div', { class: 'load-track' }, r.fill));
      return r;
    };
    const ins = v.ins.map(slotEl);
    const outs = v.outs.map(slotEl);
    const rate = el('small', {});
    const row = el('div', { class: `frecipe${v.ins.length ? '' : ' solo'}` });
    ins.forEach((s, i) => { if (i) row.append(el('span', { class: 'fplus' }, '+')); row.append(s.box); });
    row.append(el('div', { class: 'farrow' }, el('span', {}, '→'), rate));
    outs.forEach((s) => row.append(s.box));
    const detail = el('b', {});
    const box = el('div', { class: `pdetails${factoryOpen ? '' : ' hidden'}` },
      el('div', { class: 'line' }, el('span', { class: 'lk' }, F.recipeLabel), detail));
    const label = el('span', {}, factoryOpen ? F.details.open : F.details.closed);
    const toggle = el('button', { class: 'btn pmore', 'aria-expanded': String(factoryOpen), onclick: () => {
      factoryOpen = !factoryOpen;
      box.classList.toggle('hidden', !factoryOpen);
      toggle.setAttribute('aria-expanded', String(factoryOpen));
      label.textContent = factoryOpen ? F.details.open : F.details.closed;
      updateMore();
    } }, label);
    parts.push(row, toggle, box);
    const refs = { ins, outs, rate, detail };
    patchFactory(refs, v);
    return refs;
  }
  function patchFactory(r, v) {
    const put = (s, m) => {
      s.fill.style.width = `${(m.share * 100).toFixed(1)}%`;
      const t = `${m.have}/${m.cap}`;
      if (s.count.textContent !== t) s.count.textContent = t;
      if (s.box.dataset.tone !== m.tone) s.box.dataset.tone = m.tone;
    };
    r.ins.forEach((s, i) => put(s, v.ins[i]));
    r.outs.forEach((s, i) => put(s, v.outs[i]));
    if (r.rate.textContent !== v.rate) r.rate.textContent = v.rate;
    if (r.detail.textContent !== v.detail) r.detail.textContent = v.detail;
  }
  /**
   * QA 2026-12-05 (map 12 „Eisgang“): „Ufer aufgeben“ in the panel of a building the thaw cut off. Two taps (like
   * „Abriss“): the first names the refund for all buildings on that bank, the second gives them up.
   */
  function giveUpButton(give) {
    let armed = 0;
    const label = give.n === 1 ? t('Ufer aufgeben: 1 Gebäude, +{g} Gold', { g: fmt(give.refund) })
      : t('Ufer aufgeben: {n} Gebäude, +{g} Gold', { n: give.n, g: fmt(give.refund) });
    const btn = el('button', { class: 'btn pshow pgive', onclick: () => {
      if (armed) { clearTimeout(armed); armed = 0; handlers.onAbandon?.(); return; }
      btn.textContent = t('Nochmal tippen: aufgeben (+{g} Gold)', { g: fmt(give.refund) });
      btn.classList.add('armed');
      armed = setTimeout(() => { armed = 0; btn.textContent = label; btn.classList.remove('armed'); }, CONFIG.panel.demolishArmSeconds * 1000);
    } }, label);
    return btn;
  }

  function setInfo(model) {
    if (!model) {
      if (infoStruct) { info.classList.add('hidden'); infoStruct = ''; infoRefs = null; syncMini(); }
      return;
    }
    // The lock text ("fehlen 12 Gold") changes with every kill: it is patched in place, not part of the structure.
    // Depot/HQ: load, price and „ok“ change all the time – they are patched in place like the lock text.
    const up = model.upgrade && { nodes: model.upgrade.nodes, next: model.upgrade.next && { name: model.upgrade.next.name, rows: model.upgrade.next.rows, effect: model.upgrade.next.effect },
      done: model.upgrade.doneText, load: !!model.upgrade.load };
    const struct = JSON.stringify([model.id, model.type, model.name, model.lines.map((l) => [l[0], l[2], l[3]]), model.refund, model.tower, up, model.paths, model.lab, model.hall, model.gap, model.steer,
      model.factory && [model.factory.ins.map((x) => x.good), model.factory.outs.map((x) => x.good)]],
      (k, v) => (k === 'lock' ? undefined : v));
    if (struct !== infoStruct) {
      infoStruct = struct;
      const status = el('div', { class: 'status' });
      let costs = null;
      const values = model.lines.map(() => el('b', {}));
      // QA 2026-11-30: status under the name, combat values as tiles – so „Abreißen“ fits at 1180×820.
      const lineEls = [];
      const tiles = [];
      // UX-Pass U3: no advice box in the panel – the own state stands above, „Zeigen ›“ leads to the place of the cause
      // (the wave preview names it once). Shown for a tower without ammo or with little.
      const panelWarn = el('button', { class: 'btn pshow hidden', onclick: () => handlers.onShowCause?.() }, t('Ursache zeigen ›'));
      const detailLines = [];
      const detailTiles = [];
      model.lines.forEach(([k, , goods, kind], i) => {
        const icons = (goods ?? []).map((g) => goodIcon(g, kind === 'stat' ? 15 : 18));
        const node = kind === 'stat'
          ? el('div', { class: 'stat' }, el('span', { class: 'lk' }, ...icons, k), values[i])
          : el('div', { class: `line${kind ? ` ${kind}` : ''}` }, el('span', { class: 'lk' }, ...icons, k), values[i]);
        if (kind === 'stat') tiles.push(node);
        else lineEls.push(node);
        // Clean-Pass 2026-12-03: a tower shows only „Munition“ and a bottleneck in the head part.
        if (model.tower && !TOWER_HEAD_LINES.has(k)) (kind === 'stat' ? detailTiles : detailLines).push(node);
        // „Zeigen ›“ follows the head lines (QA 2026-12-02: right under the ammo).
        if (model.tower && k === t('Munition')) lineEls.push(panelWarn);
      });
      // Tower: „Vorrang“ (supply first) is a star toggle in the details (U5), ★ after the name when active.
      const prio = model.tower ? el('button', {
        class: `btn prio${model.tower.prio ? ' active' : ''}`,
        'aria-label': model.tower.prio ? t('Vorrang aufheben') : t('Vorrang beim Nachschub geben'),
        onclick: () => handlers.onPriority(model.id, !model.tower.prio),
      }, el('span', { class: 'star' }, model.tower.prio ? '★' : '☆'), el('small', {}, t('Vorrang'))) : null;
      // Art 2026-12-01: „Abriss“ is an icon button in the head (no wide button at the bottom, the panel does not scroll).
      // Destructive (STANDARDS §4): the first tap arms it, a red line under the head names the refund, the second tap demolishes.
      let demolish = null;
      let confirm = null;
      if (model.refund !== null) {
        const id = model.id;
        let armed = 0;
        // SL-053 (ART.md D4): demolishing a veteran hurts visibly – the line names the rank that is lost.
        const rank = model.tower?.rank ?? 0;
        confirm = el('div', { class: 'pconfirm hidden' }, rank
          ? t('Nochmal tippen: abreißen (+{n} Gold) · Rang {r} geht verloren', { n: fmt(model.refund), r: CONFIG.veterans.names[rank - 1] })
          : t('Nochmal tippen: abreißen (+{n} Gold)', { n: fmt(model.refund) }));
        const disarm = () => { armed = 0; demolish.classList.remove('armed'); confirm.classList.add('hidden'); };
        demolish = el('button', {
          class: 'btn demolish', 'aria-label': t('Abreißen (+{n} Gold)', { n: fmt(model.refund) }),
          onclick: () => {
            if (armed) { clearTimeout(armed); disarm(); handlers.onDemolish(id); return; }
            demolish.classList.add('armed');
            confirm.classList.remove('hidden');
            armed = setTimeout(disarm, CONFIG.panel.demolishArmSeconds * 1000);
          },
        }, demolishIcon(), el('small', {}, t('Abriss')));
      }
      const parts = [
        // U5: the head keeps name, state, „Abriss“ and ✕ (full tower name at 1180×820). „Vorrang“ waits behind
        // „Details“ (it is about supply); an active priority shows as ★ after the name.
        el('div', { class: 'info-head' }, el('span', { class: 'info-icon' }, iconCanvas(model.type, 34),
          // ART I2: the same chain strip as in the build bar – which chains this building serves on this map
          ...(model.chains?.length ? [el('i', { class: 'chain-strip', style: `background:${stripCss(model.chains)}` })] : [])),
          el('div', { class: 'info-title' },
          el('b', {}, model.name, ...(model.tower?.prio || model.steer?.prio ? [el('span', { class: 'prio-mark', 'aria-label': t('Vorrang') }, ' ★')] : [])), status),
          ...(demolish ? [demolish] : []),
          el('button', { class: 'btn close', onclick: () => handlers.onDeselect() }, '✕')),
        ...(confirm ? [confirm] : []),
        // Netz verständlich (Gesellschafter 03.12.): without a route to the HQ one row names the step,
        // „Depot setzen ›“ pins the ghost depot on the map (src/netgap.js).
        ...(model.gap ? [el('div', { class: 'pgap' }, el('span', {}, model.gap.step),
          ...(model.gap.act ? [el('button', { class: 'btn pshow', onclick: () => handlers.onFixGap?.() }, model.gap.act)] : []),
          ...(model.gap.give ? [giveUpButton(model.gap.give)] : []))] : []),
        ...lineEls,
        ...(tiles.length ? [el('div', { class: 'stats' }, ...tiles)] : []),
      ];
      if (model.tower) {
        const id = model.id;
        // QA 2026-12-02: „Ziel“ stands in the row of its buttons (one row less, the panel fits at 1180×820).
        const modes = model.tower.modes ?? CONFIG.targetModes;
        const target = el('div', { class: `seg target${modes.length > 4 ? ' five' : ''}` }, el('span', { class: 'ctl-label' }, t('Ziel')), ...modes.map((m) => el('button', {
            class: `seg-btn${model.tower.target === m ? ' active' : ''}${m === 'net' ? ' net' : ''}`,
            onclick: () => handlers.onTarget(id, m),
          }, TARGET_LABELS[m] ?? m)));
        // Clean-Pass 2026-12-03 (CEO 5): head, ammo and upgrades stay visible; use, route, values and target
        // wait behind one toggle („Details“). A bottleneck and the warning stay in the head part.
        const moved = new Set([...detailLines, ...detailTiles]);
        const keep = parts.filter((n) => !moved.has(n) && !n.classList.contains('stats'));
        const prioRow = el('div', { class: 'prio-row' }, el('span', { class: 'ctl-label' }, t('Nachschub')), prio);
        const box = el('div', { class: `pdetails${detailsOpen ? '' : ' hidden'}` },
          ...detailLines, ...(detailTiles.length ? [el('div', { class: 'stats' }, ...detailTiles)] : []), prioRow, target,
          ...(model.tower.netHint ? [el('div', { class: 'net-hint' }, model.tower.netHint)] : []));
        const label = el('span', {}, detailsOpen ? DETAILS_LABEL.open : DETAILS_LABEL.closed);
        const toggle = el('button', { class: 'btn pmore', 'aria-expanded': String(detailsOpen), onclick: () => {
          detailsOpen = !detailsOpen;
          box.classList.toggle('hidden', !detailsOpen);
          info.querySelector('.paths')?.classList.toggle('brief', !detailsOpen);
          toggle.setAttribute('aria-expanded', String(detailsOpen));
          label.textContent = detailsOpen ? DETAILS_LABEL.open : DETAILS_LABEL.closed;
          updateMore();
        } }, label);
        parts.length = 0;
        parts.push(...keep, toggle, box);
      }
      if (model.paths) {
        const id = model.id;
        costs = [];
        parts.push(el('div', { class: 'ctl-label' }, t('Ausbau')));
        // QA 2026-12-02: one path at its top tier shrinks to a strip, the open path takes the full width
        // (button and chain left, effect right), so price and chain demand fit at 1180×820 in every tier.
        const layout = pathLayout(model.paths);
        // U5 (Ruhe im Bild): per path only button with price, headline and Wirkung. Other values and the
        // chain demand of the upgrade wait behind „Details“ (class `brief` hides them).
        const row = el('div', { class: `paths${layout.one ? ' one' : ''}${model.tower && !detailsOpen ? ' brief' : ''}` });
        parts.push(row);
        model.paths.forEach((p, i) => {
          // CEO 06.12.: a strip with the Meisterstück (4 nodes) has no room for „Höchste Stufe“ in one line (`deep`).
          const box = el('div', { class: `path${layout.done[i] ? ` done${p.nodes.length > 3 ? ' deep' : ''}` : layout.wide[i] ? ' wide' : ''}` },
            el('div', { class: 'path-head' }, el('b', {}, p.name)), upgradeTree(p, i));
          if (p.next) {
            box.append(el('button', {
              class: `btn wide upgrade${p.state === 'ok' ? '' : ' locked'}`,
              onclick: () => handlers.onTowerUpgrade(id, i),
            }, el('span', {}, p.next.name), costs[i] = el('span', { class: 'cost' })));
            const chainEl = upChainRow(p.chain);
            // A known chain balance replaces the ammo chip – also when it suffices (Art 2026-12-02: no extra line).
            // Clean-Pass 2026-12-03: every slot exists in both paths (empty .dslot), so headline, bar, extra row,
            // chain box and note stand at the same height in both columns (CSS subgrid in .paths).
            box.append(p.delta ? deltaList(p.delta, !!chainView(p.chain), p.next.effect)
              : el('div', { class: 'deltas' }, ...['dmain', 'dbar', 'dchips'].map((c) => el('div', { class: `dslot ${c}` }))));
            box.append(chainEl ?? el('div', { class: 'dslot upchain' }));
            // Effects without a number (mines, puddles, pulse) still need their text.
            // U5: a short effect line (`effect`) replaces the long text; notes (locks, challenge) stay.
            const textOnly = !p.delta || p.delta.rows.length === 0;
            const longText = textOnly && !(p.delta && p.next.effect);
            box.append((p.note || longText) ? el('div', { class: 'muted small' }, p.note || p.next.desc) : el('div', { class: 'dslot note' }));
          } else {
            box.append(el('div', { class: 'muted small' }, layout.done[i] ? CONFIG.panel.doneNote : p.note));
          }
          row.append(box);
        });
      }
      if (model.steer) {
        // Probe Werk-Vorrang (Frostsee): the same ★ toggle as a tower's, with one line who gets the short goods first.
        const id = model.id;
        const on = model.steer.prio;
        parts.push(el('div', { class: 'prio-row' }, el('span', { class: 'ctl-label' }, t('Nachschub')), el('button', {
          class: `btn prio${on ? ' active' : ''}`,
          'aria-label': on ? t('Vorrang aufheben') : t('Vorrang beim Nachschub geben'),
          onclick: () => handlers.onPriority(id, !on),
        }, el('span', { class: 'star' }, on ? '★' : '☆'), el('small', {}, t('Vorrang')))));
        if (model.steer.note) parts.push(el('div', { class: `muted small steer-note${model.steer.warn ? ' warn' : ''}` }, model.steer.note));
      }
      if (model.lab) {
        // SL-018: a paused lab takes no goods, so the bolts stay with the towers.
        const id = model.id;
        const on = !model.lab.paused;
        parts.push(el('button', { class: `btn wide${model.lab.paused ? ' active' : ''}`, onclick: () => handlers.onLabPause(id, on) },
          model.lab.paused ? t('▶ Forschung fortsetzen') : t('❚❚ Labor pausieren')));
        parts.push(el('div', { class: 'muted small' }, model.lab.paused
          ? t('Das Labor behält seine Güter und nimmt keine neuen.')
          : t('Pausiere das Labor, wenn deine Türme die Güter brauchen.')));
      }
      if (model.hall) {
        // SL-014: one mode per hall – Schnellfeuer or Sparbetrieb. The text below explains the trade-off.
        const id = model.id;
        const cur = model.hall.modes.find((m) => m.id === model.hall.mode) ?? model.hall.modes[0];
        parts.push(el('div', { class: 'ctl-label' }, t('Modus')),
          el('div', { class: 'seg two' }, ...model.hall.modes.map((m) => el('button', {
            class: `seg-btn${m.id === cur.id ? ' active' : ''}`,
            onclick: () => handlers.onService(id, m.id),
          }, m.name))),
          el('div', { class: 'muted small' }, cur.desc));
      }
      let factory = null;
      if (model.factory) factory = factoryParts(model.factory, parts);
      let depot = null;
      if (model.upgrade) {
        // Clean-Pass 2026-12-03 (Art): depot and HQ like the tower – load bar under the head, one upgrade card.
        depot = depotParts(model.id, model.upgrade);
        if (depot.load) parts.splice(confirm ? 2 : 1, 0, depot.load);
        parts.push(el('div', { class: 'ctl-label' }, t('Ausbau')), depot.card);
      }
      info.replaceChildren(...parts);
      infoRefs = { status, values, costs, panelWarn, warnKey: '', depot, factory };
      if (info.classList.contains('hidden')) tuckReport(); // one card at a time
      info.classList.remove('hidden');
      syncMini();
    }
    // Netz verständlich: a building without a route to the HQ shows its one step (.pgap), not „Ursache zeigen“.
    const wkey = model.show && !model.gap ? 'show' : '';
    if (infoRefs.warnKey !== wkey) {
      infoRefs.warnKey = wkey;
      infoRefs.panelWarn.classList.toggle('hidden', !wkey);
      updateMore();
    }
    if (infoRefs.status.textContent !== model.status) infoRefs.status.textContent = model.status;
    infoRefs.status.className = `status ${model.statusClass}`;
    model.lines.forEach(([, v, , , bar], i) => {
      if (infoRefs.values[i].textContent !== v) infoRefs.values[i].textContent = v;
      if (bar !== undefined) infoRefs.values[i].parentNode.style.setProperty('--p', String(bar)); // SL-053 rank progress
    });
    if (infoRefs.depot) patchDepot(infoRefs.depot, model.upgrade);
    if (infoRefs.factory) patchFactory(infoRefs.factory, model.factory);
    infoRefs.costs?.forEach((c, i) => {
      const n = model.paths[i]?.next;
      const txt = n ? model.paths[i].lock || t('{n} Gold', { n: fmt(n.cost) }) : '';
      if (c && c.dataset.t !== txt) {
        c.dataset.t = txt;
        const cp = costParts(txt);
        c.replaceChildren(...(cp.why ? [el('span', { class: 'why-t' }, cp.why)] : []), el('b', {}, cp.price));
        c.classList.toggle('why', !!model.paths[i].lock);
        c.classList.toggle('short', cp.warn);
      }
    });
    updateMore();
  }

  // --- Network overlay toggle ------------------------------------------------
  const netBtn = el('button', { class: 'net-btn', onclick: () => handlers.onToggleNet() }, iconCanvas('depot', 34), el('span', { class: 'lbl' }, t('Netz-'), el('wbr'), t('Ansicht')));
  root.append(netBtn);
  const techFp = el('b', {}, '0');
  const techBtn = el('button', { class: 'net-btn tech-btn', onclick: () => openTech() }, el('span', { class: 'flask' }, '⚗'), el('span', {}, t('Forschung')), techFp);
  root.append(techBtn);
  const unlockCard = el('div', { class: 'unlock-card hidden' });
  root.append(unlockCard);
  // Clean-Pass 2026-12-03 (QA): one card at a time – while a stage card (or the goal card) is open, the wave
  // preview is its one line; the whole preview comes back after „Verstanden“.
  // ART H4.4 (POLISH 1, 07.12.): a stage card that opens a building points at its button with the finder (pointLearn).
  let learnSpot = null;
  new MutationObserver(() => {
    syncMini();
    if (unlockCard.classList.contains('hidden')) learnSpot?.classList.add('hidden'); // the finder goes with the card
  }).observe(unlockCard, { attributes: true, attributeFilter: ['class'] });
  // --- Wave report (SL-024, Info-Pass Punkt 5): numbers of the last wave and a small bar chart -------------
  const report = el('div', { class: 'wave-report hidden', onclick: () => hideReport() });
  // QA 2026-11-30: a closed report folds into a small button. It never covers the path entrance.
  const reportChipLabel = el('span', {});
  const reportChip = el('button', { class: 'report-chip hidden', 'aria-label': t('Bilanz zeigen'), onclick: () => openReport() },
    iconCanvas('depot', 18), reportChipLabel);
  root.append(report, reportChip);
  let reportWave = 0;
  // QA 2026-11-30: one card after the other. A new stage card waits until the wave report is closed.
  // Stage cards that wait, oldest first. The first one is the second page of the report („Neu: … Weiter ›“).
  const waiting = [];
  const addWaiting = (st, front = false) => {
    if (waiting.some((w) => w === st || w.title === st.title)) return; // a stage with its „first“ line is a copy
    if (front) waiting.unshift(st); else waiting.push(st);
  };
  let shownStage = null; // stage on the unlock card right now (null: closed or the goal card)
  // QA 2026-11-30: stage cards only in the build phase. While a wave runs, a new card waits for the next report.
  let waveRunning = false;
  function hideReport() {
    const was = !report.classList.contains('hidden');
    report.classList.add('hidden');
    if (was && reportWave) reportChip.classList.remove('hidden');
    releaseUnlock();
  }
  /**
   * main.js tells the phase. A wave starts: an open stage card closes and waits for the report of this wave
   * (its second page again). The card never covers the path while enemies walk, and „Der Countdown wartet“ stays true.
   */
  function setWaveRunning(on) {
    if (on === waveRunning) return;
    waveRunning = on;
    if (!on) return;
    if (shownStage && !unlockCard.classList.contains('hidden')) {
      addWaiting(shownStage, true);
      shownStage = null;
      unlockCard.classList.add('hidden');
    }
    report.querySelector('.rp-next')?.remove(); // „Weiter ›“ comes back with the next report
  }
  /** Build phase, no report and no card open: the oldest waiting stage card shows now (one card at a time). */
  function releaseUnlock() {
    if (waiting.length && !waveRunning && report.classList.contains('hidden') && unlockCard.classList.contains('hidden')) showUnlock(waiting.shift());
  }
  /** Tap on the chip: the report opens (it closes on tap or with the next wave). An open stage card waits behind it. */
  function openReport() {
    if (!reportWave) return;
    if (shownStage && !unlockCard.classList.contains('hidden')) {
      addWaiting(shownStage, true);
      shownStage = null;
      unlockCard.classList.add('hidden');
    }
    reportChip.classList.add('hidden');
    report.classList.remove('hidden');
  }
  /** QA 2026-11-30: a new wave starts – the path entrance must be free. The report folds into the chip. */
  function foldReport() {
    if (!report.classList.contains('hidden')) hideReport();
  }
  /** New match or end of the match: no report, no chip. */
  function clearReport() {
    dropToast(); // U6: no toast of the last match waits into the new one
    waiting.length = 0;
    reportWave = 0;
    report.classList.add('hidden');
    reportChip.classList.add('hidden');
  }
  /** A card (wave report, stage card, goal card) is open: tips wait (main.js updateBanner). */
  function cardOpen() {
    return !report.classList.contains('hidden') || !unlockCard.classList.contains('hidden') || (waiting.length > 0 && !waveRunning) || banner.classList.contains('show') || !bossCard.classList.contains('hidden');
  }
  /** SL-022: card for a newly opened stage: what it does, when it pays off. Taps close it. */
  function showUnlock(stage, first = null) {
    if (first) stage = { ...stage, first }; // QA 07.12.: „Zuerst ⚗ Forschung …“ waits with the card
    if (waveRunning) { addWaiting(stage); return; }
    if (!report.classList.contains('hidden')) { queueUnlock(stage); return; }
    shownStage = stage;
    renderNext(); // the chip reopens the report without a stale „Weiter ›“
    unlockCard.replaceChildren(
      el('div', { class: 'unlock-head' }, stageIcon(stage.icon, 36), el('b', {}, stage.title)),
      el('p', {}, stage.text),
      ...(stage.first ? [el('p', { class: 'unlock-first' }, stage.first)] : []),
      el('p', { class: 'unlock-tip' }, el('b', {}, `${stage.tipHead} `), stage.tip),
      // Clean-Pass 2026-12-03 (QA): the countdown stands while this card is open (main.js); the wave button
      // says so („wartet auf dich“), the card does not repeat it.
      el('div', { class: 'unlock-foot' },
        el('button', { class: 'btn primary', onclick: () => { shownStage = null; unlockCard.classList.add('hidden'); releaseUnlock(); } }, t('Verstanden'))));
    unlockCard.classList.remove('hidden');
    // Restart the entry animation for a second card in a row.
    unlockCard.style.animation = 'none';
    void unlockCard.offsetWidth;
    unlockCard.style.animation = '';
    for (const t of stage.opens) { const b = buildButtons.get(t); if (b) { freshLearn.add(t); glow(b); } }
    updateTabDots();
    // The bar shows the new button with the next frame (main.js refresh) – measure after it.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (shownStage === stage && !unlockCard.classList.contains('hidden')) pointLearn(stage); }));
  }
  /**
   * ART H4.4: the new building's button (or its tab) gets the tutorial finder – 4 brass corners, no dim – while the
   * card is open. Not during the tutorial: the coach has its own finder.
   */
  function pointLearn(stage) {
    const type = root.classList.contains('coaching') ? null : stage.opens.find((x) => buildButtons.has(x));
    const r = type ? uiRect(`build:${type}`) : null;
    if (!r || !r.w) { learnSpot?.classList.add('hidden'); return; }
    if (!learnSpot) {
      learnSpot = el('div', { class: 'spot learn-spot hidden' }, el('div', { class: 'spot-in' }, ...corners()));
      learnSpot.style.setProperty('--spot-breathe', String(AT.breathe));
      learnSpot.style.setProperty('--spot-breathe-s', `${AT.breatheS}s`);
      root.append(learnSpot);
    }
    const pad = AT.learnPad;
    learnSpot.style.transform = `translate(${r.x - pad}px, ${r.y - pad}px)`;
    learnSpot.style.width = `${r.w + pad * 2}px`;
    learnSpot.style.height = `${r.h + pad * 2}px`;
    learnSpot.style.setProperty('--arm', `${armPx(r.w + pad * 2, r.h + pad * 2)}px`);
    learnSpot.classList.remove('hidden');
  }
  /**
   * QA 2026-11-30: a new stage card is the second page of the wave report. The report names it at the
   * bottom („Neu: … Weiter ›“); a tap shows it. Until the player read it, the build countdown stands (main.js).
   */
  function queueUnlock(stage, front = false) {
    addWaiting(stage, front);
    renderNext();
  }
  /** The report's second page names the oldest waiting card; no waiting card, no „Weiter ›“. */
  function renderNext() {
    // Clean-Pass 2026-12-03 (QA): the new card has one entry – the wave button („Neu: … · Zuerst lesen ›“).
    // The report shows no own „Weiter ›“ line any more.
    report.querySelector('.rp-next')?.remove();
  }
  /** Clean-Pass 2026-12-03 (QA): a panel opens – the report folds into its chip; a waiting card keeps waiting. */
  function tuckReport() {
    if (report.classList.contains('hidden')) return;
    report.classList.add('hidden');
    if (reportWave) reportChip.classList.remove('hidden');
  }
  /**
   * QA 2026-12-01: tap on „Welle rufen“. A waiting stage card opens first (the report folds into its chip),
   * the wave waits. With the card open the tap counts as „Verstanden“. Returns true when the wave may start.
   */
  function waveTap() {
    const open = !unlockCard.classList.contains('hidden'); // a stage card or the goal card
    if (waveTapAction({ waiting: waiting.length, cardOpen: open, waveRunning }) === 'card') {
      if (!report.classList.contains('hidden')) hideReport(); // hideReport opens the oldest waiting card
      else releaseUnlock();
      return false;
    }
    if (open) { shownStage = null; unlockCard.classList.add('hidden'); }
    return true;
  }
  /** Title of the oldest stage card that waits (null: none). The wave button names it. */
  function waitingTitle() {
    return !waveRunning && waiting.length ? waiting[0].title : null;
  }
  /** A new stage card is open or waits behind the report: the build countdown stands. */
  function stagePending() {
    return waiting.length > 0 || (!!shownStage && !unlockCard.classList.contains('hidden'));
  }
  /** QA 2026-11-30: "704 Gold nicht genutzt – das sind 14 Armbrüste." */
  // QA 2026-12-01: with a tower limit (challenge) only the crossbows up to the limit, the rest as upgrades.
  function bowsText(n) {
    return n === 1 ? t('eine Armbrust') : t('{n} Armbrüste', { n });
  }
  function idleText(idle) {
    if (idle.fix) return idleFixText(idle);
    // QA 2026-12-02: the red stretch lies outside the network – the depot comes first.
    if (idle.depot) {
      if (!idle.towers) return t('{gold} Gold nicht genutzt – das ist ein Depot zur roten Strecke, den Rest für Turm-Ausbau.', { gold: fmt(idle.gold) });
      const v = { gold: fmt(idle.gold), bows: bowsText(idle.towers) };
      return idle.limited ? t('{gold} Gold nicht genutzt – das sind ein Depot zur roten Strecke und {bows} bis zur Grenze.', v) : t('{gold} Gold nicht genutzt – das sind ein Depot zur roten Strecke und {bows}.', v);
    }
    // QA 2026-12-03: at most CONFIG.stats.idleMaxTowers crossbows, the rest goes into upgrades.
    if (idle.capped) return t('{gold} Gold nicht genutzt – genug für {bows} und Turm-Ausbau.', { gold: fmt(idle.gold), bows: bowsText(idle.towers) });
    if (!idle.limited) return t('{gold} Gold nicht genutzt – das sind {bows}.', { gold: fmt(idle.gold), bows: bowsText(idle.towers) });
    if (idle.towers > 0) return t('{gold} Gold nicht genutzt – das sind {bows} bis zur Grenze, den Rest für Turm-Ausbau.', { gold: fmt(idle.gold), bows: bowsText(idle.towers) });
    return t('{gold} Gold nicht genutzt – die Grenze der Herausforderung ist erreicht, baue damit Türme aus.', { gold: fmt(idle.gold) });
  }
  function showWaveReport(m) {
    const cell = (icon, label, value, cls = '') => el('div', { class: `rp-cell ${cls}` }, icon, el('span', {}, label), el('b', {}, value));
    const dot = (cls) => el('i', { class: `res-dot ${cls}` });
    const parts = [
      // QA: a wave that cost lives does not read like a success.
      // QA 2026-12-01: the long title (lives lost) stands alone – no „Bilanz“ glued to it.
      el('div', { class: `rp-head${m.lost ? ' bad' : ''}` }, el('b', {}, m.lost ? t('Welle {n} überstanden · −{lost} ♥', { n: m.wave, lost: m.lost }) : t('Welle {n} geschafft', { n: m.wave })),
        // Spielgefühl: a streak of clean waves shows as a green chip (from CONFIG.stats.cleanStreak on), else „Bilanz“.
        ...(m.lost ? (m.starLost ? [el('span', { class: 'rp-starlost' }, t('★ Leben-Stern verloren'))] : []) : m.clean >= CONFIG.stats.cleanStreak ? [el('span', { class: 'rp-streak' }, t('✓ {n} ohne Verlust', { n: m.clean }))] : [el('span', { class: 'muted' }, t('Bilanz'))])),
      el('div', { class: 'rp-grid' },
        cell(dot('gold'), t('Gold verdient'), `+${fmt(m.earned)}`, 'good'),
        cell(dot('lives'), t('Leben verloren'), m.lost ? `−${m.lost}` : '0', m.lost ? 'bad' : 'good'),
        cell(iconCanvas('depot', 18), t('Lieferungen'), fmt(m.delivered)),
        cell(goodIcon('rate', 16), t('Versorgung'), `${m.supply}\u00a0%`, m.short ? 'bad' : 'good')),
    ];
    if (m.top) parts.push(el('div', { class: 'rp-top' }, iconCanvas(m.top.type, 26), el('span', {}, t('Bester Turm: '), el('b', {}, m.topName), t(' · {n} besiegt', { n: m.top.kills }))));
    parts.push(reportChart(m.series, m.total));
    // Spielgefühl: the bottleneck has a place – „Zeigen ›“ selects the tower that stood empty longest.
    // Clean-Pass 2026-12-03 (QA Kupferschlucht W8): the report names the cause only. The step for the next wave
    // stands once, in the wave preview.
    if (m.short && m.dryText && m.dry) {
      parts.push(el('div', { class: 'rp-tip rp-dry' },
        el('span', {}, t('Engpass: {what}.', { what: m.dryText })),
        el('button', { class: 'rp-go', onclick: () => handlers.onAlertTap?.(m.dry.id) }, t('Zeigen ›'))));
    } else if (m.short) {
      parts.push(el('div', { class: 'rp-tip' }, t('Engpass: Deine Türme hatten nur {n} % der Zeit Munition.', { n: m.supply })));
    }
    else if (m.lost && m.idle) parts.push(el('div', { class: 'rp-tip idle' }, `${idleText(m.idle)} ${m.idle.limited ? t('So hältst du die Herausforderung.') : t('Baue Türme am Pfad oder baue Türme aus.')}`));
    else if (m.lost) parts.push(el('div', { class: 'rp-tip' }, t('Türme zu schwach: Deine Türme hatten Munition, aber Gegner kamen durch. Baue einen weiteren Turm am Pfad oder baue einen Turm aus.')));
    report.replaceChildren(...parts);
    reportWave = m.wave;
    // Clean-Pass 2026-12-03 (QA Kupferschlucht W8): one layer at a time – the report starts folded, the chip
    // carries its head line and opens the numbers on tap. The wave preview stays the one card of the build phase.
    const head = reportHead(m);
    reportChipLabel.textContent = `${head.text} ›`;
    reportChip.classList.toggle('bad', head.tone === 'bad');
    reportChip.classList.toggle('good', head.tone === 'good');
    report.classList.add('hidden');
    reportChip.classList.remove('hidden');
    reportChip.style.animation = 'none';
    void reportChip.offsetWidth;
    reportChip.style.animation = '';
  }

  /** Bars: gold earned per wave (the last wave in gold), a red mark on waves that cost lives; empty slots for the waves to come. */
  function reportChart(series, total = series.length) {
    const W = 276;
    const H = 46;
    const c = el('canvas', { class: 'rp-chart', width: W * 2, height: H * 2 });
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    const n = Math.max(series.length, total, 1);
    const slot = (W - 4) / n;
    ctx.fillStyle = THEME.muted;
    ctx.globalAlpha = 0.18;
    for (let i = series.length; i < n; i++) { ctx.beginPath(); ctx.roundRect(2 + i * slot, H - 4, slot - 3, 2, 1); ctx.fill(); }
    ctx.globalAlpha = 1;
    const max = Math.max(1, ...series.map((s) => s.earned));
    const bw = slot - 3;
    series.forEach((s, i) => {
      const h = Math.max(2, ((H - 12) * s.earned) / max);
      const x = 2 + i * slot;
      ctx.fillStyle = i === series.length - 1 ? THEME.gold : THEME.brass;
      ctx.globalAlpha = i === series.length - 1 ? 1 : 0.55;
      ctx.beginPath(); ctx.roundRect(x, H - 2 - h, bw, h, 2); ctx.fill();
      ctx.globalAlpha = 1;
      if (s.lost) { ctx.fillStyle = THEME.danger; ctx.beginPath(); ctx.arc(x + bw / 2, 5, 3, 0, Math.PI * 2); ctx.fill(); }
    });
    return el('div', { class: 'rp-chart-box' }, el('span', { class: 'muted small' }, t('Gold je Welle · rot: Leben verloren')), c);
  }

  /** Tap on the HUD goal: what wins the map and what the stars need (texts from handlers.goalText). */
  function showGoalCard() {
    if (!goal) return;
    const g = handlers.goalText?.(goal);
    if (!g) return;
    shownStage = null;
    unlockCard.replaceChildren(
      el('div', { class: 'unlock-head' }, iconCanvas('hq', 36), el('b', {}, g.title)),
      el('p', {}, g.text),
      g.shift ? el('p', { class: 'goal-shift-line' }, shiftSign(g.shiftIdx, 18), el('span', {}, g.shift)) : '',
      el('div', { class: 'star-list' }, ...g.stars.map((x) => el('div', { class: `star-row${x.on ? ' on' : ''}${x.bad ? ' bad' : ''}${x.warn ? ' warn' : ''}` }, el('i', {}, '★'), el('span', {}, x.text)))),
      // Kommandant: what the talents of this match do, as before → after (or how to get talents).
      // UX-Pass U11: the Kommandant block only with talents in this match.
      ...(g.talents?.length ? [el('div', { class: 'cmd-match' },
        el('b', {}, g.talents.length === 1 ? t('Kommandant · {n} Talent', { n: 1 }) : t('Kommandant · {n} Talente', { n: g.talents.length })),
        // QA 2026-12-02: one line per talent with its effect (before → after), grouped by branch
        ...g.talentRows.map((r) => el('div', { class: 'cmd-match-row' }, iconCanvas(r.icon, 24),
          el('span', {}, el('b', {}, `${r.name} `), el('em', {}, `· ${r.count}`),
            ...r.items.map((i) => el('small', {}, el('span', { class: 'cmd-tn' }, `${i.name}: `), `${i.label} `, el('b', {}, i.text)))))))] : []),
      ...modifierBlock(),
      el('button', { class: 'btn primary', onclick: () => unlockCard.classList.add('hidden') }, t('Verstanden')));
    unlockCard.classList.remove('hidden');
  }
  /** Short golden glow on a button that just opened (SL-022). */
  function glow(node) {
    node.classList.remove('unlock-fx');
    void node.offsetWidth;
    node.classList.add('unlock-fx');
    setTimeout(() => node.classList.remove('unlock-fx'), 2600);
  }

  // --- Toast ---------------------------------------------------------------
  // UX U6 „Eine Meldung zur Zeit“ (CEO/Gesellschafter 03.12.): one toast on one place – under the goal bar (and under the
  // boss bar), where the tip and the wave banner stand. The queue (src/msgqueue.js) decides what shows: a reply to the
  // player's tap at once, information (soft) one after the other. While a toast shows, the tip waits.
  const toast = el('div', { class: 'toast' });
  root.append(toast, shiftChip);
  const msgs = createMsgQueue();
  const nowS = () => performance.now() / 1000;
  let windowHeld = false; // a window took the toast's room: the queue waits until it is closed
  /** U6: information waits while a card stands in the place (stage card, wave banner, boss card) or a window has no room. */
  function toastBlocked() {
    return windowHeld || !unlockCard.classList.contains('hidden') || banner.classList.contains('show') || !bossCard.classList.contains('hidden');
  }
  /** U6: the toast's place is one gap under the lowest bar at the top (goal bar, boss bar, boss card). */
  function placeToast() {
    if (!toast.classList.contains('show') || toast.classList.contains('top')) { toast.style.top = ''; return; }
    const top = root.getBoundingClientRect().top;
    let y = 0;
    for (const node of [goalBtn, bossBar, bossCard]) {
      if (node.classList.contains('hidden')) continue;
      const r = node.getBoundingClientRect();
      if (r.height) y = Math.max(y, r.bottom - top);
    }
    toast.style.top = `${Math.round(y + CONFIG.toast.below)}px`;
  }
  /** POLISH (QA 07.12., Rang-Meldung „+10“ | „% damage“): a number and its unit (%, ♥, s) never break apart. */
  const keepUnits = (text) => String(text).replace(/(\d) (%|♥|s\b)/g, '$1\u00a0$2');
  /** soft: information (the game tells it by itself) – it waits for its turn. Else a reply to a tap: it shows at once. */
  // tag: the phase the message holds in ('build') – dropToasts(tag) removes it when that phase ends (QA 07.12.).
  function showToast(text, ms = 2000, bad = false, soft = false, tag = null) {
    if (offerMsg(msgs, { text, ms, bad, info: soft, tag }, nowS(), toastBlocked(), CONFIG.toast.queue) === 'show') renderToast();
  }
  /** Shows the queue's current toast (or nothing). */
  function renderToast() {
    const m = msgs.cur;
    if (!m) { toast.classList.remove('show'); hint.classList.remove('yield'); return; }
    toast.textContent = keepUnits(m.text);
    toast.classList.toggle('bad', !!m.bad);
    const inWindow = !modal.classList.contains('hidden');
    toast.classList.toggle('top', inWindow);
    if (inWindow && !toastRoom()) { holdToast(); return; }
    if (!m.info) banner.classList.remove('show'); // a reply takes the place of the wave banner
    toast.classList.add('show');
    hint.classList.add('yield');
    placeToast();
  }
  /** Every frame (main.js): ends a toast after its time and starts the next waiting one. */
  function tickToasts() {
    if (pumpMsg(msgs, nowS(), toastBlocked())) renderToast();
    else if (msgs.cur) placeToast(); // the boss bar came or went
  }
  /** Free band above the open window for the toast (CONFIG.toast.window). */
  function toastRoom() {
    const panel = modal.firstElementChild?.getBoundingClientRect();
    const W = CONFIG.toast.window;
    return !panel || toastFitsAbove(toast.offsetHeight, panel.top - root.getBoundingClientRect().top, W.top, W.gap);
  }
  /** The window covers the toast's place: it waits (with its time left) and comes when the window closes. */
  function holdToast() {
    holdMsg(msgs, nowS());
    windowHeld = true;
    toast.classList.remove('show');
    hint.classList.remove('yield');
  }
  /** Ends the toasts of the match at once, also the waiting ones. */
  function dropToast() {
    clearMsgs(msgs);
    windowHeld = false;
    renderToast();
  }
  /** QA 07.12. (Salzküste W10): text replaces every toast with the same tag at once (msgqueue.js replaceMsg). */
  function replaceToast(text, ms, bad, tag) {
    replaceMsg(msgs, { text, ms, bad, tag }, nowS(), CONFIG.toast.queue);
    renderToast();
  }
  /** QA 07.12.: the phase `tag` ended – its messages leave the queue and the screen (msgqueue.js dropMsgs). */
  function dropToasts(tag) {
    if (dropMsgs(msgs, tag)) { pumpMsg(msgs, nowS(), toastBlocked()); renderToast(); }
  }
  function releaseToast() {
    toast.classList.remove('top');
    windowHeld = false;
    tickToasts();
  }

  // --- Tutorial: spotlight + coach card (STANDARDS §7, ART.md) ---------------------------
  // The spotlight dims everything but one rectangle; it never takes taps (pointer-events: none).
  // ART H4.1: the finder – 4 brass corners that breathe, glides to the next target (CONFIG.anim.tutorial).
  const corners = () => ['tl', 'tr', 'bl', 'br'].map((c) => el('i', { class: c }));
  const AT = CONFIG.anim.tutorial;
  const spot = el('div', { class: 'spot hidden' }, el('div', { class: 'spot-in' }, ...corners()));
  spot.style.setProperty('--spot-glide', `${AT.glide}s`);
  spot.style.setProperty('--spot-breathe', String(AT.breathe));
  spot.style.setProperty('--spot-breathe-s', `${AT.breatheS}s`);
  const coachLamps = el('div', { class: 'coach-lamps' }); // ART H4.2: one signal lamp per step
  coachLamps.style.setProperty('--lamp-snap', `${AT.snap}s`);
  const coachStep = el('span', { class: 'coach-step' });
  const coachSign = el('div', { class: 'coach-sign hidden' });
  const coachTitle = el('b', { class: 'coach-title hidden' }); // Erstspieler-Pass: praise („Welle 1 geschafft!“)
  const coachText = el('p', {});
  const coachNext = el('button', { class: 'btn coach-next', onclick: () => handlers.onCoachNext?.() });
  // Erstspieler-Pass (CEO 03.12., POLISH 1): one stray tap left a newcomer without a task. Two taps (like „Abriss“):
  // the first asks „Wirklich? Nochmal tippen“, the second skips; after CONFIG.panel.demolishArmSeconds it disarms.
  let skipArmed = 0;
  const skipLabel = t('Überspringen');
  const coachSkip = el('button', { class: 'btn coach-skip', onclick: () => {
    if (skipArmed) { clearTimeout(skipArmed); skipArmed = 0; coachSkip.textContent = skipLabel; coachSkip.classList.remove('armed'); handlers.onCoachSkip?.(); return; }
    coachSkip.textContent = t('Wirklich? Nochmal tippen');
    coachSkip.classList.add('armed');
    skipArmed = setTimeout(() => { skipArmed = 0; coachSkip.textContent = skipLabel; coachSkip.classList.remove('armed'); }, CONFIG.panel.demolishArmSeconds * 1000);
  } }, skipLabel);
  const coachRow = el('div', { class: 'coach-row' }, coachSkip, coachNext);
  const coach = el('div', { class: 'coach hidden' },
    el('div', { class: 'coach-head' }, coachLamps, coachStep),
    el('div', { class: 'coach-body' }, coachSign, el('div', { class: 'coach-main' }, coachTitle, coachText)),
    coachRow);
  // Art 2026-12-01: a second frame marks the exit gate (tutorial step 1), so the player sees where the path ends.
  const gateSpotEl = el('div', { class: 'spot-gate hidden' }, ...corners(), el('span', {}, `♥ ${CONFIG.gateSign.name}`));
  root.append(spot, gateSpotEl, coach);
  let lastGate = '';
  /** Places the gate frame at rect (screen px) or hides it (null). */
  function placeGate(r) {
    const key = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)}` : '';
    if (key === lastGate) return;
    lastGate = key;
    gateSpotEl.classList.toggle('hidden', !r);
    if (!r) return;
    const s = Math.max(r.w, CONFIG.tutorial.gateMinPx);
    gateSpotEl.style.transform = `translate(${r.x + r.w / 2 - s / 2}px, ${r.y + r.h / 2 - s / 2}px)`;
    gateSpotEl.style.width = gateSpotEl.style.height = `${s}px`;
    gateSpotEl.style.setProperty('--arm', `${armPx(s, s)}px`);
  }
  let lastCoach = '';
  let lastSpot = '';
  /** Screen rectangle of a UI target: 'wave', 'tech', 'net', 'build:<type>' (its tab while hidden). */
  function uiRect(key) {
    let node = null;
    if (key === 'wave') node = waveBtn;
    else if (key === 'tech') node = techBtn;
    else if (key === 'net') node = netBtn;
    else if (key === 'confirm') node = confirmBtn.classList.contains('hidden') ? null : confirmBtn;
    else if (key.startsWith('speed:')) node = key === 'speed:0' ? pauseBtn : tempoBtn;
    else if (key.startsWith('build:')) {
      const btn = buildButtons.get(key.slice(6));
      if (btn && btn.classList.contains('hidden')) node = tabButtons.get(btn.dataset.tab);
      else node = btn;
    }
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  // QA 2026-11-30: the target of a step is never hidden by the card. The card sits bottom left;
  // when the spotlight would fall under it, the card moves to the top left (class `up`).
  let lastDodge = '';
  let downRect = null;
  function dodgeCoach(r) {
    if (coach.classList.contains('hidden')) return;
    if (!coach.classList.contains('up')) {
      const b = coach.getBoundingClientRect();
      downRect = { x: b.left, y: b.top, w: b.width, h: b.height };
    }
    coach.classList.toggle('up', !!(r && downRect && rectsMeet(r, downRect, 12)));
  }
  /** model: { step, text, next, rect } or null. rect in screen px (null = no spotlight). */
  function setCoach(model) {
    const key = model ? `${model.step}|${model.title}|${model.text}|${model.next}` : '';
    if (key !== lastCoach) {
      lastCoach = key;
      clearTimeout(finaleTimer);
      coachLamps.classList.remove('blink');
      if (!model && lampCount && lampIndex === lampCount - 1 && !coach.classList.contains('hidden')) finale();
      else {
        coach.classList.toggle('hidden', !model);
        root.classList.toggle('coaching', !!model); // the coach card replaces the tool info line
      }
      if (model) {
        coachStep.textContent = model.count ? `${model.index + 1} / ${model.count}` : model.step;
        drawLamps(model);
        drawSign(model.sign);
        coachTitle.textContent = model.title ?? '';
        coachTitle.classList.toggle('hidden', !model.title);
        coachText.replaceChildren(...keyParts(model.text).map((x) => (x.key ? el('b', {}, x.text) : x.text)));
        coachNext.textContent = model.next ?? '';
        coachNext.classList.toggle('hidden', !model.next);
        coachSkip.classList.toggle('hidden', !!model.last);
      }
    }
    placeGate(model?.gate ?? null);
    spot.classList.toggle('tap', !!model?.tap); // a pulsing ring: „tap here“
    const r = model?.rect;
    const pad = 6;
    const skey = r ? `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}` : '';
    if (skey === lastSpot && key === lastDodge) return;
    lastDodge = key;
    dodgeCoach(r);
    if (skey === lastSpot) return;
    lastSpot = skey;
    const shown = !spot.classList.contains('hidden');
    spot.classList.toggle('hidden', !r);
    if (!r) return;
    if (!shown) spot.style.transition = 'none'; // a new finder appears in place, a shown one glides (ART H4.1)
    spot.style.transform = `translate(${r.x - pad}px, ${r.y - pad}px)`;
    spot.style.width = `${r.w + pad * 2}px`;
    spot.style.height = `${r.h + pad * 2}px`;
    spot.style.setProperty('--arm', `${armPx(r.w + pad * 2, r.h + pad * 2)}px`);
    if (!shown) { void spot.offsetWidth; spot.style.transition = ''; }
    spotCentre = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  /** ART H4.1: corner legs 30 % of the short side, 16–28 px. */
  function armPx(w, h) {
    return Math.round(Math.max(AT.armMin, Math.min(AT.armMax, Math.min(w, h) * AT.armShare)));
  }
  // ART H4.2/H4.3: lamps (done = lit, current = ring); a step just done snaps its lamp and throws sparks at its target.
  let lampIndex = -1;
  let lampCount = 0;
  let spotCentre = null;
  let finaleTimer = 0;
  /** ART H4.3: after the last step all lamps blink once together (on, off, on), then the card closes. */
  function finale() {
    for (const i of coachLamps.children) i.className = 'on';
    coachLamps.style.setProperty('--lamp-blink', `${AT.blink * 3}s`);
    void coachLamps.offsetWidth;
    coachLamps.classList.add('blink');
    coachRow.classList.add('hidden');
    lampIndex = -1;
    finaleTimer = setTimeout(() => {
      coach.classList.add('hidden');
      coachRow.classList.remove('hidden');
      coachLamps.classList.remove('blink');
      root.classList.remove('coaching');
    }, AT.blink * 3 * 1000 + AT.blinkHold * 1000);
  }
  function drawLamps(model) {
    coachLamps.classList.toggle('hidden', !model.count);
    lampCount = model.count ?? 0;
    if (!model.count) { lampIndex = -1; return; }
    const done = lampIndex >= 0 && model.index > lampIndex;
    coachLamps.replaceChildren(...Array.from({ length: model.count }, (_, i) => el('i', {
      class: i < model.index ? (done && i === model.index - 1 ? 'on snap' : 'on') : i === model.index ? 'now' : '',
    })));
    if (done && spotCentre) sparks(spotCentre);
    lampIndex = model.index;
  }
  function sparks(at) {
    const box = el('div', { class: 'spot-sparks' });
    box.style.transform = `translate(${at.x}px, ${at.y}px)`;
    box.style.setProperty('--spark-life', `${AT.sparkLife}s`);
    for (let i = 0; i < AT.sparks; i++) {
      const a = (i / AT.sparks) * Math.PI * 2 - Math.PI / 2;
      const dot = el('i', {});
      dot.style.setProperty('--dx', `${Math.round(Math.cos(a) * AT.sparkPx)}px`);
      dot.style.setProperty('--dy', `${Math.round(Math.sin(a) * AT.sparkPx)}px`);
      box.append(dot);
    }
    root.append(box);
    setTimeout(() => box.remove(), AT.sparkLife * 1000 + 50);
  }
  function drawSign(sign) {
    coachSign.className = `coach-sign${sign ? (sign.kind === 'building' ? '' : ` ${sign.kind}`) : ' hidden'}`;
    coachSign.replaceChildren(...(sign?.kind === 'building' ? [iconCanvas(sign.type, 22)] : []));
  }

  // --- Modal ---------------------------------------------------------------
  const modal = el('div', { class: 'modal hidden' });
  root.append(modal);
  let modalLocked = false;
  function openModal(...content) {
    const wasOpen = !modal.classList.contains('hidden');
    modal.replaceChildren(el('div', { class: 'panel' }, ...content));
    modal.classList.remove('hidden');
    if (!wasOpen) {
      // QA 2026-12-01: a toast on screen moves above the window, or waits when there is no room.
      if (toast.classList.contains('show')) renderToast();
      handlers.onModal?.(true); // nested screens keep the speed from before the first one
    } else fitToast(); // a taller window replaced a small one (menu → Kampagne)
    requestAnimationFrame(fitToast); // the window fills after openModal (texts, stars, size class): check once more
  }
  /** QA 2026-12-01: a toast above the window waits when the window grew into its place. */
  function fitToast() {
    if (toast.classList.contains('show') && toast.classList.contains('top') && !toastRoom()) holdToast();
  }
  /** Size class of the open window (maps, help, wide …); the toast checks its room again. */
  function panelClass(...cls) {
    modal.firstChild.classList.add(...cls);
    fitToast();
  }
  function closeModal() {
    modal.classList.add('hidden');
    modalLocked = false;
    handlers.onModal?.(false);
    releaseToast();
  }
  modal.addEventListener('pointerdown', (e) => { if (e.target === modal && !modalLocked) closeModal(); });

  /**
   * SLC-019 Meilenstein-Wahl: one card per bonus (gain green, price red). The window stays until the player picks one;
   * the match is paused meanwhile (onModal). m = { title, text, taken, cards: [{ id, icon, name, plus, minus }] }.
   */
  function openMilestone(m, onPick) {
    const card = (o) => el('button', { class: 'modifier-card milestone-card', onclick: () => { closeModal(); onPick(o.id); } },
      el('span', { class: 'modifier-icon milestone-icon', 'aria-hidden': 'true' }, o.art ? artIcon(o.art, 32) : o.icon),
      el('span', { class: 'modifier-copy' }, el('b', {}, o.name), el('span', { class: 'ms-plus' }, /^\+/.test(o.plus) ? o.plus : `+ ${o.plus}`),
        ...(o.plusNow ?? []).map((s) => el('span', { class: 'ms-now' }, s)),
        el('span', { class: 'ms-minus' }, `− ${o.minus}`),
        ...(o.minusNow ?? []).map((s) => el('span', { class: 'ms-now' }, s))));
    // SL-071: the numbers of the match stand in the window – the veil hides the HUD.
    openModal(el('h2', {}, m.title), ...(m.now ? [el('p', { class: 'ms-status' }, m.now)] : []), el('p', { class: 'muted' }, m.text),
      el('div', { class: 'modifier-list' }, ...m.cards.map(card)), ...(m.taken ? [el('p', { class: 'muted small' }, m.taken)] : []));
    panelClass('modifiers', 'milestone');
    modalLocked = true;
  }

  /**
   * QA idea 05.12. (Eisgang-Entscheidungskarte): the ice broke and a bank lost its way to the HQ. Two cards side by
   * side with the numbers of this match – build the way back or give the bank up. Closing („Später entscheiden“)
   * keeps the map line, which opens this window again. m = { title, now, text, later, way, give }:
   * way = { name, plus, goods: [{ good, text, bad }], minus, minusNow: [text], short (gold too low), act,
   *   off (text: no way, card disabled) }, give = { name, plus, plusNow: [text], lost: [{ type, n }], goods, act, confirm }.
   */
  function openThaw(m, onWay, onGive) {
    const goodRow = (g) => el('span', { class: `ms-now thaw-good${g.bad ? ' bad' : ''}` }, goodIcon(g.good, 16), el('span', {}, g.text));
    // QA 06.12.: the defence on each side – towers fed or dry (icons), free fields, next wave and gold for towers.
    const defRow = (d) => el('span', { class: `ms-now thaw-def${d.bad ? ' bad' : ''}` },
      ...(d.lead ? [el('span', {}, d.lead)] : []), ...(d.towers ?? []).map((x) => el('span', { class: 'thaw-b' }, iconCanvas(x.type, 18), `${x.n}×`)),
      el('span', {}, d.text));
    const w = m.way;
    const way = el('button', { class: `modifier-card thaw-card${w.off ? ' off' : ''}`, ...(w.off ? { disabled: '' } : {}),
      onclick: () => { closeModal(); onWay(); } },
    el('span', { class: 'thaw-top' }, el('span', { class: 'modifier-icon thaw-icon' }, iconCanvas('depot', 30)), el('b', {}, w.name)),
    el('span', { class: 'modifier-copy' },
      el('span', { class: 'ms-plus' }, `+ ${w.plus}`), ...w.goods.map(goodRow),
      el('span', { class: 'ms-minus' }, `− ${w.minus}`), ...w.minusNow.map((x) => el('span', { class: `ms-now${w.short ? ' bad' : ''}` }, x)),
      ...(w.defense ?? []).map(defRow),
      el('span', { class: w.off ? 'ms-now thaw-off' : 'thaw-act' }, w.off ?? w.act)));
    const g = m.give;
    let armed = false;
    const hint = el('span', { class: 'thaw-act' }, g.act);
    const give = el('button', { class: 'modifier-card thaw-card', onclick: () => {
      // Two taps like „Abreißen“: the bank is gone for good.
      if (!armed) { armed = true; give.classList.add('armed'); hint.textContent = g.confirm; return; }
      closeModal();
      onGive();
    } },
    el('span', { class: 'thaw-top' }, el('span', { class: 'modifier-icon thaw-icon' },
      ...g.lost.slice(0, 1).map((x) => iconCanvas(x.type, 30))), el('b', {}, g.name)),
    el('span', { class: 'modifier-copy' },
      el('span', { class: 'ms-plus' }, `+ ${g.plus}`), ...g.plusNow.map((x) => el('span', { class: 'ms-now' }, x)),
      el('span', { class: 'ms-minus' }, `− ${g.minus}`),
      el('span', { class: 'ms-now thaw-lost' }, ...g.lost.map((x) => el('span', { class: 'thaw-b' }, iconCanvas(x.type, 18), `${x.n}×`))),
      ...g.goods.map(goodRow), ...(g.defense ?? []).map(defRow), hint));
    openModal(el('h2', {}, m.title), el('p', { class: 'ms-status' }, m.now), el('p', { class: 'muted' }, m.text),
      el('div', { class: 'thaw-cards' }, way, give),
      el('div', { class: 'end-buttons' }, el('button', { class: 'btn', onclick: closeModal }, m.later)));
    panelClass('modifiers', 'thaw');
  }

  function openFeedback(back) {
    const context = feedbackSession(() => handlers.feedbackContext());
    const kinds = [t('Fehler'), t('Unklar'), t('Zu schwer/leicht'), t('Idee')];
    let chosen = kinds[0];
    const buttons = kinds.map((kind) => el('button', {
      class: `seg-btn${kind === chosen ? ' active' : ''}`,
      'aria-pressed': String(kind === chosen),
      onclick: () => {
        chosen = kind;
        for (const button of buttons) {
          const active = button.textContent === chosen;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        }
      },
    }, kind));
    const message = el('textarea', { id: 'feedback-message', maxlength: CONFIG.feedback.textLimit, rows: 5 });
    const send = el('button', { class: 'btn primary', disabled: '', onclick: () => {
      const url = feedbackUrl({ kind: chosen, text: message.value, context: context() });
      if (!openFeedbackLink(url, (...args) => window.open(...args))) showToast(t('Feedback konnte nicht geöffnet werden.'));
    } }, t('Senden'));
    message.addEventListener('input', () => { send.disabled = !message.value.trim(); });
    openModal(el('h2', {}, t('Feedback')),
      el('span', { id: 'feedback-kind-label' }, t('Art des Feedbacks')),
      el('div', { class: 'seg two', role: 'group', 'aria-labelledby': 'feedback-kind-label' }, ...buttons),
      el('label', { for: 'feedback-message' }, t('Nachricht (max. {n} Zeichen)', { n: CONFIG.feedback.textLimit })), message,
      el('p', { class: 'muted' }, t('Öffnet ein vorbereitetes GitHub-Issue.')),
      el('div', { class: 'end-buttons' }, el('button', { class: 'btn', onclick: back }, t('Zurück')), send));
    panelClass('feedback');
  }

  /** In-game menu (☰): the match stays paused behind it. */
  function openMenu() {
    openModal(
      el('h2', {}, GAME.title),
      el('button', { class: 'btn wide primary', onclick: closeModal }, t('Weiterspielen')),
      el('button', { class: 'btn wide', onclick: () => openHelp(openMenu) }, t('Anleitung zeigen')),
      el('button', { class: 'btn wide', onclick: () => openSettings(openMenu) }, t('Einstellungen')),
      el('button', { class: 'btn wide', onclick: () => openFeedback(openMenu) }, t('Feedback')),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); handlers.onMainMenu(); } }, t('Zum Hauptmenü')),
      el('p', { class: 'muted' }, t('Version {v} · Autosave aktiv', { v: GAME.version })),
    );
  }

  /**
   * Settings (SL-020, Clean-Pass QA 2026-12-03): switches with their state (Tipps An | Aus), tutorial, the save code
   * under its own head. The developer overlay only with ?dev in the address. back() reopens the screen before.
   */
  function openSettings(back) {
    const m = handlers.settingsModel();
    const set = { tips: handlers.onToggleTips, weather: handlers.onToggleWeather, dev: handlers.onToggleDev, lang: handlers.onLang };
    // CEO 2026-12-03: the language row has its own choices (Deutsch | English) and loads the page again.
    const toggle = (row) => el('div', { class: 'set-row' },
      el('span', { class: 'ctl-label' }, row.label),
      el('div', { class: 'seg two' }, ...(row.choices ?? m.choices).map((c) => el('button', {
        class: `seg-btn${c.value === row.on ? ' active' : ''}`,
        'aria-pressed': String(c.value === row.on),
        onclick: () => { if (c.value === row.on) return; set[row.id](c.value); if (row.id !== 'lang') openSettings(back); },
      }, c.label))));
    const save = { export: () => openExport(() => openSettings(back)), import: () => openImport(() => openSettings(back)) };
    openModal(
      el('h2', {}, m.title),
      ...m.toggles.map(toggle),
      el('button', { class: 'btn wide', onclick: () => openModal(
        el('h2', {}, t('Tutorial neu starten?')),
        el('p', {}, t('Das Tutorial beginnt mit einer neuen Partie. Dein aktueller Spielstand geht verloren.')),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onRestartTutorial(); } }, t('Neue Partie mit Tutorial')),
        el('button', { class: 'btn wide', onclick: () => openSettings(back) }, t('Abbrechen')),
      ) }, m.tutorial),
      el('p', { class: 'ctl-label set-head' }, m.save.head),
      el('div', { class: 'title-row' }, ...m.save.buttons.map((b) => el('button', { class: 'btn', onclick: save[b.id] }, b.label))),
      el('button', { class: 'btn wide', onclick: () => openHelp(() => openSettings(back)) }, t('Anleitung zeigen')),
      // POLISH 4 (QA 03.12.): Feedback sits once – in the main menu and in the ☰ menu, not again in the settings.
      el('button', { class: 'btn wide set-back', onclick: back }, m.back),
    );
  }

  // --- Main menu (SL-020, VISION §0.1) ------------------------------------------
  // A full-screen layer above the HUD and below modals. The map of the save drifts behind it.
  // Art 2026-12-03: the main menu shows the app icon (CONFIG.brand); the canvas emblem stays as a stand-in
  // while the image is missing.
  const emblem = el('canvas', { class: 'title-emblem hidden', width: 240, height: 240 });
  const mark = el('img', { class: 'title-mark', src: CONFIG.brand.mark, alt: '' });
  mark.style.borderRadius = `${CONFIG.brand.radius * 100}%`;
  mark.addEventListener('error', () => { mark.classList.add('hidden'); emblem.classList.remove('hidden'); });
  const title = el('div', { class: 'title hidden' });
  root.append(title);
  let titleOpen = false;
  // ART H2.5 (Art 05.12.): the stage of the main menu is the title picture of the chapter of the next map (a running
  // match: its chapter), slowly moving; the menu column lies on a dark gradient. Until the picture is there (or when
  // it fails) the match drifts behind the menu as before.
  const stage = el('div', { class: 'title-stage', 'aria-hidden': 'true' });
  const stageShade = el('div', { class: 'title-shade', 'aria-hidden': 'true' });
  let stageSrc = null;
  let stageReady = false;
  function setStage(mapId) {
    const k = chapterOf(mapId);
    const src = CONFIG.campaign.chapters[k < 0 ? 0 : k]?.menu ?? null;
    if (src === stageSrc) return;
    stageSrc = src;
    stageReady = false;
    stage.classList.remove('ready');
    if (!src || typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      if (stageSrc !== src) return;
      stage.style.backgroundImage = `url("${src}")`;
      stage.classList.add('ready');
      stageReady = true;
    };
    img.src = src;
  }
  /** Art 2026-12-01: small padlock as inline SVG (currentColor), for locked campaign cards. */
  const lockIcon = () => {
    const s = el('span', { class: 'lock-ico', 'aria-hidden': 'true' });
    s.innerHTML = '<svg viewBox="0 0 16 16" width="1em" height="1em"><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor"/></svg>';
    return s;
  };

  async function copyDaily(result, code, back) {
    // Säule 6: the text ends with a link; it opens the check with this code in the game of the receiver.
    const text = shareText(result, code, `${location.origin}${location.pathname}`);
    try { await navigator.clipboard.writeText(text); showToast(t('Kopiert')); }
    catch {
      const ta = el('textarea', { readonly: '', rows: 4 }); ta.value = text;
      openModal(el('h2', {}, t('Ergebnis kopieren')), ta,
        el('button', { class: 'btn wide', onclick: back }, t('Zurück')));
      ta.select();
    }
  }

  function openDaily() {
    const model = handlers.dailyModel();
    const start = () => {
      if (!model.running) { closeModal(); handlers.onDaily(); return; }
      openModal(el('h2', {}, t('Tagesbefehl starten?')),
        el('p', {}, t('Dein laufender Spielstand wird ersetzt.')),
        el('button', { class: 'btn wide danger', onclick: () => { closeModal(); handlers.onDaily(); } }, t('Tagesbefehl starten')),
        el('button', { class: 'btn wide', onclick: openDaily }, t('Abbrechen')));
    };
    const copy = (result, code) => copyDaily(result, code, openDaily);
    // ART J3: the modifiers as brass medallions with their own icons (the same as in the modifier window).
    const medal = (id) => { const row = modifierRows(CONFIG.modifiers).find((r) => r.id === id); return goodIcon(row?.icon, 24); };
    openModal(...dailyPanel(el, model, start, closeModal, copy, medal, () => openDailyCheck('')));
    panelClass('daily');
    const clock = modal.querySelector('[data-daily-clock]');
    const timer = setInterval(() => {
      if (!clock.isConnected || modal.classList.contains('hidden')) { clearInterval(timer); return; }
      const current = handlers.dailyModel();
      if (current.order.date !== model.order.date) { clearInterval(timer); openDaily(); return; }
      clock.textContent = t('Neuer Befehl in {h} Std. {m} Min. · Serie: {n} Tage', {
        h: Math.floor(current.remaining / 3600), m: Math.floor(current.remaining % 3600 / 60), n: current.streak,
      });
    }, 1000);
  }

  /** Säule 6: paste a rival's message → comparison → board (telegram). text: prefilled (shared link). */
  function openDailyCheck(text = '', name = '') {
    const check = (value, who) => {
      const view = handlers.checkRival(value, who);
      if (view.error) return view.error;
      openModal(...comparePanel(el, view, openDaily));
      panelClass('daily-check');
      return null;
    };
    openModal(...checkPanel(el, { text, name }, check, openDaily));
    panelClass('daily-check');
  }

  function renderTitle() {
    const m = handlers.titleModel();
    const titleAction = {
      cont: () => handlers.onContinue(),
      next: () => handlers.onNewGame(m.next.id, m.difficulty), // UX-Pass U10: only shown without a running match
      last: () => handlers.onLastMatch(),
      campaign: () => openCampaign(() => closeModal()),
      commander: () => openCommander(() => { closeModal(); renderTitle(); }),
    };
    const lastLine = titleLastLine(m);
    setStage(m.stageMap);
    title.replaceChildren(stage, stageShade, el('div', { class: 'title-col' },
      el('div', { class: 'title-head' }, mark, emblem,
        el('div', {}, el('h1', {}, GAME.title), el('p', { class: 'title-tag' }, t('Halte den Nachschub am Laufen.')))),
      // Clean-Pass 2026-12-03: all buttons built the same (name + one line), the difficulty only at its switch.
      ...titleButtons(m).map((b) => el('button', {
        class: `title-btn${b.primary ? ' primary' : ''}${b.tone ? ` has-${b.tone}` : ''}${b.id === 'cont' && m.contMap ? ' has-plan' : ''}`,
        onclick: () => titleAction[b.id](),
      }, ...(b.id === 'cont' && m.contMap ? [contPlan(m.contMap)] : []),
      el('b', {}, b.label), el('span', {}, b.star ? el('i', { class: 'title-star' }, '★ ') : '', b.sub))).flatMap((btn, i) => (i === 0 && lastLine
        ? [btn, el('button', { class: 'title-last', onclick: titleAction.last }, el('b', {}, lastLine.label), ` · ${lastLine.sub} ›`)] : [btn])),
      !m.fresh ? el('button', { class: 'title-btn', onclick: openDaily }, el('b', {}, t('Tagesbefehl')), el('span', {}, t('Jeden Tag eine neue Herausforderung'))) : '',
      // UX-Pass U10: the difficulty is chosen in the campaign only; the guide sits in the settings.
      el('div', { class: 'title-row' },
        el('button', { class: 'btn', onclick: () => openSettings(closeModal) }, t('Einstellungen')),
        el('button', { class: 'btn', onclick: () => openFeedback(closeModal) }, t('Feedback'))),
      el('p', { class: 'title-ver' }, t('Version {v}', { v: GAME.version })),
    ));
  }
  /** ART H2.5: the plan of the running map (72 × 44 px) at the left of „Weiterspielen“. */
  function contPlan(mapId) {
    const c = el('canvas', { class: 'title-plan', 'aria-hidden': 'true' });
    drawMapPlan(c, mapId, CONFIG.menu.contPlanH);
    return c;
  }
  function openTitle() {
    renderTitle();
    title.classList.remove('hidden');
    root.classList.add('in-title');
    titleOpen = true;
  }
  function closeTitle() {
    title.classList.add('hidden');
    root.classList.remove('in-title');
    titleOpen = false;
  }

  /**
   * Kommandant (v1.1, VISION §0.3): the talent tree as 3 columns (branch = column), nodes from top to bottom joined by
   * a line. Each node shows cost, effect as before → after and its state (taken, open, too few TP, locked with a
   * padlock). Tap = take or give back (with the nodes below). „Neu verteilen“ gives back every point, free of cost.
   */
  function openCommander(back) {
    const body = el('div', { class: 'cmd-tree' });
    const head = el('div', { class: 'cmd-head' });
    const note = el('p', { class: 'cmd-note' }, '');
    const reset = el('button', { class: 'btn', onclick: () => { handlers.onTalentReset(); render(t('Alle Punkte sind wieder frei.')); } }, t('Neu verteilen'));
    function render(msg = '') {
      const m = handlers.commanderModel();
      const pct = m.points ? Math.round((m.spent / m.points) * 100) : 0;
      // Clean-Pass (Art 2026-12-03): one statement – the TP still free; the bar shows spent/total without a number.
      const tp = tpHead(m.points, m.spent);
      head.replaceChildren(
        el('div', { class: 'cmd-tp' },
          el('b', { class: tp.tone }, tp.text),
          m.points ? el('span', { class: 'cmd-bar', 'aria-hidden': 'true' }, el('i', { style: `width:${pct}%` })) : ''),
        reset);
      reset.disabled = m.spent === 0;
      // Art 2026-12-02: each branch has its colour (--branch): head bar, line through the nodes, borders.
      body.replaceChildren(...m.branches.map((br) => el('div', { class: `cmd-col cmd-${br.id}`, style: `--branch:${THEME.branch[br.id]}` },
        el('div', { class: 'cmd-col-head' }, iconCanvas(br.icon, 32),
          el('span', { class: 'cmd-col-name' }, el('b', {}, br.name),
            el('span', { class: 'cmd-col-tp' },
              el('span', { class: 'cmd-bar br', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round((br.spent / br.max) * 100)}%` })),
              `${br.spent} / ${br.max} TP`))),
        ...br.nodes.map((n) => el('button', {
          class: `cmd-node ${n.state}`,
          'aria-label': `${n.name}, ${n.cost} TP, ${n.state === 'on' ? t('gewählt') : n.state === 'open' ? t('wählbar') : t('gesperrt')}`,
          onclick: () => {
            if (n.state === 'on' || n.state === 'open') { handlers.onTalent(n.id); render(n.state === 'on' ? t('„{name}“ zurückgegeben.', { name: n.name }) : t('„{name}“ gewählt.', { name: n.name })); }
            else render(n.need);
          },
        },
        el('span', { class: 'cmd-mark', 'aria-hidden': 'true' }, nodeMark(n.state) === 'lock' ? lockIcon() : nodeMark(n.state) === 'tick' ? '✓' : ''),
        el('span', { class: 'cmd-txt' },
          el('b', {}, n.name, el('small', {}, ` · ${n.cost} TP`)),
          el('span', { class: 'cmd-desc' }, n.desc),
          n.delta ? el('span', { class: 'cmd-delta' }, `${n.delta.label}: `, el('b', {}, n.delta.text)) : ''))))));
      note.textContent = msg || (handlers.matchRunning() ? t('Die laufende Partie behält ihre Talente. Neue Talente gelten ab der nächsten Partie.') : t('Tippe auf ein Talent, um es zu wählen oder zurückzugeben.'));
    }
    openModal(
      el('h2', {}, t('Kommandant')),
      el('p', { class: 'muted' }, t('Jeder Stern der Kampagne gibt 1 Talentpunkt (TP). Ein Talent braucht das Talent darüber. Neu verteilen kostet nichts.')),
      head, body, note,
      el('div', { class: 'end-buttons' }, el('button', { class: 'btn', onclick: back }, t('Zurück'))),
    );
    panelClass('cmd');
    render();
  }

  /**
   * Campaign (SL-020, VISION §0.2): maps in order with lock, stars and record, plus the difficulty.
   * back() reopens the screen the player came from. Warns when a running match gets lost.
   */
  /** SLC-022: icon of a delivery – its first kit building, a flask for a free Weiche; an empty ring for „none“. */
  function supplyIcon(o) {
    const first = o ? Object.keys(o.kits)[0] : null;
    if (first && first !== 'switch') {
      const ic = iconCanvas(first, 32);
      ic.classList.add('modifier-icon');
      return ic;
    }
    const c = el('canvas', { class: 'modifier-icon', width: 64, height: 64, style: 'width:32px;height:32px' });
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    if (first === 'switch') drawTechIcon(ctx, 'labWing', 16, 16, 28);
    else {
      ctx.beginPath(); ctx.arc(16, 16, 9, 0, Math.PI * 2);
      if (o) { ctx.fillStyle = THEME.brass; ctx.fill(); }
      ctx.lineWidth = 2; ctx.strokeStyle = o ? THEME.brassDark : THEME.muted; ctx.stroke();
    }
    return c;
  }

  const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function openCampaign(back, choice = null) {
    const maps = handlers.maps();
    const levels = handlers.difficulties();
    let diff = choice?.diff ?? handlers.currentDifficulty();
    let pick = choice?.pick ?? handlers.suggestMap(diff);
    const selected = new Set(choice?.selected ?? []);
    // SLC-022 Feldzug-Karte (probe): one delivery from a won neighbour map as the start bonus.
    // supply: map id of the picked delivery, null = none, undefined = the default for this map.
    let supply = choice?.supply;
    const supplyNow = () => (supply === undefined ? handlers.defaultSupply(pick) : supply);
    const keep = () => ({ pick, diff, selected: [...selected], supply });
    const cards = maps.map((m, i) => {
      const pic = el('canvas', { class: 'map-pic' });
      // QA 2026-12-01: the whole map as a plan (path, gates, HQ, water), so its idea shows at one look.
      drawMapPlan(pic, m.id, CONFIG.campaign.pic.h);
      // Art 2026-12-01: a badge on the plan – lock (locked) or tick (won).
      const badge = el('span', { class: 'pic-badge' });
      const picBox = el('span', { class: 'pic-box' }, pic, badge);
      const info = el('span', { class: 'rec' }, '');
      // Clean-Pass (Art 2026-12-03): one row of star chips (the challenge is visible before the start).
      const chal = el('span', { class: 'card-chal' });
      const card = el('button', { class: 'map-card', 'data-map': m.id, onclick: () => select(m.id) },
        picBox, el('span', { class: 'card-title' }, el('b', {}, m.name), el('span', { class: 'map-no' }, t('Karte {n}', { n: i + 1 }))),
        chal, el('span', { class: 'blurb' }, m.blurb), info);
      return { card, info, chal, badge, m };
    });
    // Motivation (Gesellschafter: „Gibt es nach 2 Stunden noch neue Ziele?“): each difficulty shows its own stars, e.g. „★ 4/15“.
    const diffBtns = levels.map((l) => {
      const got = maps.reduce((n, m) => n + countMarks(m.marks[l.id]), 0);
      const max = maps.length * 3;
      return el('button', { class: 'seg-btn', 'data-diff': l.id, onclick: () => setDiff(l.id) }, l.name,
        el('span', { class: `seg-stars${got >= max ? ' full' : ''}`, 'aria-label': t('{got} von {max} Sternen', { got, max }) }, `★ ${got}/${max}`));
    });
    const diffText = el('p', { class: 'diff-blurb' }, '');
    const start = el('button', { class: 'btn primary', onclick: () => {
      if (!maps.find((m) => m.id === pick)?.unlocked) return;
      closeModal(); handlers.onNewGame(pick, diff, [...selected], supplyNow());
    } }, '');
    const modifierButton = el('button', { class: 'btn modifier-choice', onclick: () => openModifiers() });
    const supplyButton = el('button', { class: 'btn modifier-choice supply-choice', onclick: () => openSupply() });
    function openSupply() {
      const cur = supplyNow();
      const row = (o) => el('button', {
        class: `modifier-card ${cur === (o?.from ?? null) ? 'active' : ''}`,
        'aria-pressed': String(cur === (o?.from ?? null)),
        onclick: () => { supply = o?.from ?? null; openCampaign(back, keep()); },
      }, supplyIcon(o),
      el('span', { class: 'modifier-copy' },
        el('b', {}, o ? o.name : t('Keine Lieferung')),
        ...(o ? [el('span', { class: 'supply-what' }, o.what), el('span', { class: 'supply-plan' }, o.plan)] : []),
        el('span', {}, o ? t('aus {map} · {stars}', { map: o.map, stars: '★'.repeat(o.stars) }) + (o.worth ? ` · ${o.worth}` : '')
          : t('Du startest ohne Startbonus.'))));
      const offers = handlers.supplyOffers(pick);
      // POLISH (QA 07.12., Frostsee): with one offer there is nothing to pick from – the text names the one map.
      const blurb = offers.length === 1 ? t('{map} liefert dir einen Bausatz für deine Eröffnung. Nimm ihn oder starte ohne. Ab 2 Sternen dort liefert sie mehr.', { map: offers[0].map })
        : t('Jede gewonnene Nachbarkarte liefert einen Bausatz für deine Eröffnung. Du wählst einen. Ab 2 Sternen dort liefert sie mehr.');
      openModal(el('h2', {}, t('Lieferung zum Start')),
        el('p', { class: 'muted' }, blurb),
        el('div', { class: 'modifier-list' }, ...offers.map(row), row(null)),
        // QA 05.12.: a way out – the old choice stays
        el('div', { class: 'end-buttons' }, el('button', { class: 'btn', onclick: () => openCampaign(back, keep()) }, t('Zurück'))));
      panelClass('modifiers');
    }
    function openModifiers() {
      const list = el('div', { class: 'modifier-list' });
      function renderModifiers() {
        list.replaceChildren(...modifierRows(CONFIG.modifiers).map((row) => el('button', {
          class: `modifier-card ${selected.has(row.id) ? 'active' : ''}`,
          'aria-pressed': String(selected.has(row.id)),
          onclick: () => {
            if (selected.has(row.id)) selected.delete(row.id); else selected.add(row.id);
            renderModifiers();
          },
        }, modifierIcon(row, 28),
        el('span', { class: 'modifier-copy' }, el('b', {}, row.name), el('span', {}, row.detail)),
        el('span', { class: 'mod-score' }, `×${DEC2.format(row.score)}`))));
      }
      openModal(el('h2', {}, t('Erschwernisse')),
        el('p', { class: 'muted' }, t('Gelten ab Welle 1 und im Endlosspiel.')),
        el('p', { class: 'muted' }, t('Erschwernisse ändern die Sterne nicht. Sie vervielfachen die Punkte.')),
        list,
        handlers.matchRunning() ? el('p', { class: 'warn-line' }, t('⚠ Dein Spielstand geht verloren.')) : '',
        el('div', { class: 'end-buttons' },
          el('button', { class: 'btn primary', onclick: () => openCampaign(back, keep()) }, t('Fertig'))));
      panelClass('modifiers');
      renderModifiers();
    }
    function label() {
      const l = levels.find((x) => x.id === diff);
      const m = maps.find((x) => x.id === pick);
      const eligible = challengesAvailable(m, diff);
      if (!eligible) selected.clear();
      modifierButton.classList.toggle('hidden', !eligible);
      const factor = scorePreview(0, 0, [...selected]).factor;
      modifierButton.textContent = selected.size
        ? t('Erschwernisse: {n} · Punkte ×{f} ›', { n: selected.size, f: DEC2.format(factor) })
        : t('Erschwernisse: keine ›');
      // SLC-003: one line per card – what a victory brings (1 life … all lives) and the record; no own menu button.
      // UX-Pass U11 (+ Art 03.12.): the record only once there is one; the switch below names the difficulty.
      for (const c of cards) {
        const cm = c.m;
        if (!cm.unlocked) { c.info.replaceChildren(lockIcon(), t('Gesperrt: Gewinne zuerst {map}.', { map: cm.lockedBy })); continue; }
        const p = scorePreview(cm.waves, l.lives, [...selected]);
        // POLISH 4 (QA 05.–06.12.): the line stands under the map text; the record in grey, smaller.
        const parts = [el('span', { class: 'rec-win' }, t('Sieg: {a}–{b} Punkte', { a: fmt(p.win), b: fmt(p.max) }))];
        if (cm.records[diff]) parts.push(el('span', { class: 'rec-best' }, t('Rekord: {n} Punkte ({rec})', { n: fmt(cm.points[diff] ?? 0), rec: cm.records[diff] })));
        c.info.replaceChildren(...parts);
      }
      start.disabled = !m.unlocked;
      const offers = m.unlocked ? handlers.supplyOffers(pick) : [];
      const cur = offers.find((o) => o.from === supplyNow());
      supplyButton.classList.toggle('hidden', !offers.length);
      // ART H2.1: a short chip in the start bar – the net shows where the delivery comes from (its line and train).
      supplyButton.textContent = cur ? t('Lieferung: {what} ›', { what: cur.name }) : t('Lieferung: keine ›');
      supplyButton.title = cur ? t('Lieferung: {what} aus {map} ›', { what: cur.name, map: cur.map }) : '';
      start.textContent = m.unlocked ? t('{map} starten · {diff}', { map: m.name, diff: l.name }) : t('{map} ist gesperrt', { map: m.name });
    }
    function select(id) {
      if (id !== pick) supply = undefined; // another map: its own default delivery
      pick = id;
      for (const c of cards) c.card.classList.toggle('active', c.m.id === id);
      for (const n of nodes) {
        n.btn.classList.toggle('active', n.m.id === id);
        n.btn.setAttribute('aria-pressed', String(n.m.id === id));
      }
      const card = cards.find((c) => c.m.id === id);
      if (card) detail.replaceChildren(card.card);
      label();
      drawNet();
    }
    // QA 07.12.: only a tap on a level is a choice (meta.diffChosen) – opening the Feldzug (also by the Sieg-Fahrt) is none.
    function setDiff(id, chosen = true) {
      diff = id;
      if (chosen) handlers.onDifficulty(id);
      for (const b of diffBtns) b.classList.toggle('active', b.dataset.diff === id);
      const l = levels.find((x) => x.id === id);
      diffText.textContent = l.campaignBlurb ?? l.blurb;
      head.textContent = `${t('Gewinne eine Karte, dann ist die nächste frei.')} ${starHead(maps[0].lives[id])}`;
      // ART H2.1: „★ 17 / 45“ at the top right – the stars of the chosen difficulty; the rule as its title.
      const got = maps.reduce((n, m) => n + countMarks(m.marks[id]), 0);
      // QA 07.12. (like the main menu, menuStars): no star on this level yet – the level with the most stars and its name.
      const best = got ? null : levels.map((l) => ({ l, n: maps.reduce((k, m) => k + countMarks(m.marks[l.id]), 0) }))
        .reduce((x, y) => (y.n > (x?.n ?? 0) ? y : x), null);
      starTotal.textContent = best ? `★ ${best.n} / ${maps.length * 3} · ${best.l.name}` : `★ ${got} / ${maps.length * 3}`;
      starTotal.title = head.textContent;
      chapterHeads(maps, id).forEach((h, k) => {
        const c = chapters[k];
        c.h = h;
        c.head.classList.toggle('locked', h.locked);
        c.line.replaceChildren(...(h.locked && !h.soon ? [lockIcon()] : []), chapterLine(h));
      });
      for (const n of nodes) {
        // QA 07.12. (Sieg-Fahrt): a map won on another level shows that victory (shownMarks), never ☆☆☆.
        const shown = shownMarks(n.m.marks, id);
        const look = cardState(n.m.unlocked, shown.marks);
        n.btn.classList.toggle('locked', look === 'locked');
        n.btn.classList.toggle('won', look === 'won');
        n.mark.replaceChildren(look === 'locked' ? lockIcon() : '');
        // ART H2.2: name and stars are drawn on the net (outline, never crossed by a line); the button says them.
        const got = countMarks(shown.marks);
        const lvl = shown.level ? ` · ${levels.find((x) => x.id === shown.level)?.name ?? ''}` : '';
        n.btn.setAttribute('aria-label', look === 'locked' ? `${n.m.name} · ${t('Gesperrt')}` : `${n.m.name} · ${t('{got} von {max} Sternen', { got, max: 3 })}${lvl}`);
      }
      for (const { card, info, chal, badge, m } of cards) {
        const shown = shownMarks(m.marks, id);
        const look = cardState(m.unlocked, shown.marks);
        card.classList.toggle('locked', look === 'locked');
        card.classList.toggle('won', look === 'won');
        badge.className = `pic-badge ${look}`;
        badge.replaceChildren(look === 'locked' ? lockIcon() : look === 'won' ? '✓' : '');
        const k = shown.marks;
        const other = shown.level ? levels.find((x) => x.id === shown.level)?.name : null;
        // Clean-Pass (CEO 03.12.): star count (brass = won, outline = open) and the map's own challenge.
        // Win and lives are the same on every card – what a star brings stands once in the head.
        const cs = cardStars(k, m.lives[id], m.challenge);
        const stars = el('span', { class: `card-stars${other ? ' other' : ''}` }, ...cs.stars.map((s) => el('i', { class: s.on ? 'on' : '', title: s.title }, s.on ? '★' : '☆')),
          ...(other ? [el('span', { class: 'star-level' }, t('auf {level}', { level: other }))] : []));
        chal.replaceChildren(stars, ...(cs.challenge ? [el('span', { class: 'star-chip', title: t('Herausforderung: {text}', { text: cs.challenge }) }, cs.challenge)] : []));
        chal.setAttribute('aria-label', t('{got} von {max} Sternen', { got: cs.got, max: cs.max }));
      }
      label();
    }
    const head = el('p', { class: 'muted' }, '');
    const starTotal = el('span', { class: 'camp-stars' });
    // SLC-022 Scheibe 2 (Feldzug-Karte): the campaign as a net – three chapter fields, every map a ring (campaignview.js).
    // The rings are buttons over the canvas (tap ≥ 44 px, name and stars below); the picked map shows its card below
    // the net. H1 chapter heads become the labels of the fields.
    const canvas = el('canvas', { class: 'net-canvas', 'aria-hidden': 'true' });
    const chapters = chapterHeads(maps, diff).map((h) => {
      const line = el('span', { class: 'ch-line' });
      const label = el('div', { class: 'net-ch', role: 'heading', 'aria-level': '3' },
        el('span', { class: 'ch-no' }, t('KAPITEL {n}', { n: h.numeral })), el('b', { class: 'ch-name' }, h.name), line);
      return { h, head: label, line };
    });
    const nodes = maps.map((m) => {
      const mark = el('span', { class: 'nn-mark', 'aria-hidden': 'true' });
      const btn = el('button', { class: 'net-node', 'data-map': m.id, 'aria-label': m.name, onclick: () => select(m.id) }, mark);
      return { btn, mark, m };
    });
    const net = el('div', { class: 'camp-net' }, canvas, ...chapters.map((c) => c.head), ...nodes.map((n) => n.btn));
    const detail = el('div', { class: 'map-detail' });
    // SL-070 (QA-Spaß 05.12.): every delivery has a kit sign beside its line. Tap = this delivery, its train starts;
    // tap the chosen one again = no delivery. The chip in the start bar stays as the list with the details.
    let tagBtns = [];
    function pickSupply(from) {
      supply = supplyNow() === from ? null : from;
      t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      label();
      drawNet();
    }
    function supplyTag(g, o) {
      const first = Object.keys(o.kits)[0];
      const more = (o.kits[first] > 1 ? `×${o.kits[first]}` : '') + (Object.keys(o.kits).length > 1 ? '+' : '');
      const line = t('Lieferung aus {map}: {name} – {what}', { map: o.map, name: o.name, what: o.what });
      return el('button', {
        class: `net-supply${g.chosen ? ' chosen' : ''}`, 'data-from': g.from, 'aria-pressed': String(g.chosen),
        'aria-label': line, title: line, style: `left:${g.x}px;top:${g.y}px;--kit:${supplyColor(g.from) ?? THEME.brass}`,
        onclick: () => pickSupply(g.from),
      }, supplyIcon(o), ...(more ? [el('span', { class: 'ns-more' }, more)] : []));
    }
    let netW = 0;
    let netH = 0;
    // ART H2.1: the net fills the stage between the head and the start bar (1180 × 820: 1180 × 520 px).
    function netSize() {
      const V = CONFIG.campaignNet.view;
      return { w: net.clientWidth || 900, h: Math.max(V.min, net.clientHeight || V.min) };
    }
    function drawNet() {
      if (!net.isConnected) return;
      const { w, h } = netSize();
      netW = w;
      netH = h;
      const at = Object.fromEntries(netNodes(w, h).map((p) => [p.id, p]));
      chapters.forEach((c, k) => { c.head.style.left = `${(w / chapters.length) * k}px`; c.head.style.width = `${w / chapters.length}px`; });
      for (const n of nodes) {
        const p = at[n.m.id];
        n.btn.classList.toggle('hidden', !p);
        if (p) { n.btn.style.left = `${p.x}px`; n.btn.style.top = `${p.y}px`; }
      }
      const m = maps.find((x) => x.id === pick);
      const offers = m?.unlocked ? handlers.supplyOffers(pick) : [];
      const shown = Object.fromEntries(maps.map((x) => [x.id, shownMarks(x.marks, diff)]));
      const states = Object.fromEntries(maps.map((x) => [x.id, cardState(x.unlocked, shown[x.id].marks)]));
      const next = choice?.ride ? choice.pick : handlers.suggestMap(diff); // Sieg-Fahrt: the flag stands on the new front
      const chosen = offers.some((o) => o.from === supplyNow()) ? supplyNow() : null;
      // ART H2.3 „Gleis wächst“: tracks won since the last look grow once from the newly won ring.
      const won = new Set(maps.filter((x) => states[x.id] === 'won').map((x) => x.id));
      const looks = linkLooks(won, pick, offers, chosen);
      for (const b of tagBtns) b.remove();
      tagBtns = supplyTags(looks, at).map((g) => supplyTag(g, offers.find((o) => o.from === g.from)));
      net.append(...tagBtns);
      const seenList = handlers.campTracks?.(diff);
      // Probe Sieg-Fahrt: never opened on this level → the tracks of the map just won still grow (the rest counts as seen).
      const rideFrom = choice?.ride ? choice.from : null;
      const seen = seenList ? new Set(seenList)
        : rideFrom ? new Set(looks.filter((l) => l.state === 'won' && l.a !== rideFrom && l.b !== rideFrom).map((l) => l.key)) : null;
      const grow = newTracks(looks, seen);
      const tracks = looks.filter((l) => l.state === 'won').map((l) => l.key);
      if (!seenList || grow.size) handlers.onCampTracks?.(diff, tracks);
      netModel = {
        states, pick, offers, chosen, next: states[next] === 'open' ? next : null,
        marks: Object.fromEntries(maps.map((x) => { const k = shown[x.id].marks; return [x.id, [!!k.win, !!k.lives, ...(x.challenge ? [!!k.challenge] : [])]]; })),
        // QA 07.12.: stars of another level are drawn faint with the level's initial (L, N, E)
        tags: Object.fromEntries(maps.filter((x) => shown[x.id].level).map((x) => [x.id, (levels.find((l) => l.id === shown[x.id].level)?.name ?? '').slice(0, 1)])),
        names: Object.fromEntries(maps.map((x) => [x.id, x.name])),
        lockedChapters: chapters.map((c) => c.h.locked),
        grow: netModel ? netModel.grow : grow, // only the first look of this screen grows
        still: reducedMotion(),
        trainIcon: chosen ? supplyIcon(offers.find((o) => o.from === chosen)) : null,
      };
      animateNet();
    }
    // ART H2.3: the chosen delivery runs as a train; the board is a layer, only the train is drawn per frame.
    let netModel = null;
    let raf = 0;
    let t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    function animateNet() {
      if (typeof requestAnimationFrame === 'undefined') { drawCampaignNet(canvas, netW, netH, netModel, 0); return; }
      cancelAnimationFrame(raf);
      const step = (ts) => {
        if (!net.isConnected) return;
        if (drawCampaignNet(canvas, netW, netH, netModel, Math.max(0, ts - t0) / 1000)) raf = requestAnimationFrame(step);
      };
      step(performance.now());
    }
    // ART H2.1 (Art 05.12.): the campaign is a full screen – head 56 px (back, „Feldzug“, stars), the net as the stage,
    // the start bar below (≤ 244 px): row 1 the picked map (plan, name, idea, stars), row 2 difficulty, delivery,
    // challenges and start.
    openModal(
      el('div', { class: 'camp-head' },
        el('button', { class: 'btn camp-back', onclick: back }, t('‹ Menü')),
        // Probe Sieg-Fahrt: after a victory the head names the new front under the title.
        choice?.ride ? el('div', { class: 'camp-title' }, el('h2', {}, t('Kampagne')),
          el('span', { class: 'camp-ride' }, t('Neue Front: {name}', { name: maps.find((m) => m.id === choice.pick)?.name ?? '' })))
          : el('h2', {}, t('Kampagne')),
        starTotal),
      net,
      el('div', { class: 'camp-bar' },
        detail,
        el('div', { class: 'camp-row' },
          el('div', { class: 'seg diff', role: 'group', 'aria-label': t('Schwierigkeit') }, ...diffBtns),
          el('div', { class: 'foot-choices' }, supplyButton, modifierButton),
          start),
        el('div', { class: 'diff-line' }, diffText,
          handlers.matchRunning() ? el('p', { class: 'warn-line' }, t('⚠ Dein Spielstand geht verloren.')) : '')),
    );
    panelClass('maps', 'camp-full');
    setDiff(diff, false);
    select(pick);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (!net.isConnected) { ro.disconnect(); return; }
        if ((net.clientWidth && net.clientWidth !== netW) || (net.clientHeight && net.clientHeight !== netH)) drawNet();
      });
      ro.observe(net);
    }
  }

  /**
   * QA 2026-12-01: the guide shows each supply chain as an icon row (Design-Grundsatz 9) and short points
   * with icons. The ✕ stays visible at the top right while the panel scrolls.
   */
  function chainRow(tower) {
    const B = CONFIG.buildings;
    const stages = chainStages(tower);
    stages.splice(stages.length - 1, 0, { b: ['hq'], label: t('HQ · Depot') }); // goods travel over the network
    const parts = [];
    stages.forEach((st, i) => {
      if (i) parts.push(el('span', { class: 'chain-arrow', 'aria-hidden': 'true' }, '›'));
      const goods = !!st.g;
      const ids = st.b ?? st.g;
      const label = st.label ?? ids.map((id) => (goods ? CONFIG.goods[id].name : B[id].short ?? B[id].name)).join(' + ');
      parts.push(el('span', { class: `chain-step${goods ? ' good' : ''}` },
        el('span', { class: 'chain-icons' }, ...ids.map((id) => (goods ? goodIcon(id, 22) : iconCanvas(id, 30)))),
        el('small', {}, label)));
    });
    const tech = B[tower].tech;
    const name = t('Kette {id}', { id: tech ? tech.slice(-1).toUpperCase() : 'A' });
    return el('div', { class: 'chain-row' },
      el('div', { class: 'chain-name' }, el('b', {}, name), el('small', {}, tech ? t('Forschung') : t('ab Start'))),
      el('div', { class: 'chain-flow' }, ...parts));
  }
  function openHelp(back) {
    const point = (icon, text) => el('li', {}, iconCanvas(icon, 26), el('span', {}, text));
    const towers = Object.keys(CONFIG.buildings).filter((t) => CONFIG.buildings[t].tower?.ammo);
    openModal(
      el('button', { class: 'btn close help-x', 'aria-label': t('Anleitung schließen'), onclick: back }, '✕'),
      el('h2', {}, t('So spielst du')),
      el('p', {}, t('Halte die Gegner auf, bevor sie das Tor am Ende des Pfads erreichen. Türme schießen nur mit Munition aus deinen Ketten.')),
      el('h3', { class: 'help-h' }, t('Die Ketten')),
      ...towers.map(chainRow),
      el('h3', { class: 'help-h' }, t('Das Wichtigste')),
      el('ul', { class: 'help-points' },
        point('depot', t('Baue nur im Netz. Ein Depot macht das Netz größer.')),
        point('boltshop', t('Jeder farbige Punkt ist eine Lieferung. Zu viele Lieferungen machen einen Engpass.')),
        point('crossbow', t('Tippe ein Feld an, dann baue mit ✓. Der Bau-Hinweis zeigt Herstellung und Bedarf an Munition.')),
        point('mortar', t('Tippe auf einen Turm, dann baust du ihn aus: 2 Ausbaulinien bis Stufe 2. In Klassisch geht eine bis Stufe 3.')),
        point('lab', t('Das Labor macht aus Munition Forschung. Pausiere es, wenn deine Türme die Munition brauchen.')),
        point('servicehall', t('Die Wartungshalle braucht Eisen. Sie gibt Schnellfeuer oder Sparbetrieb.')),
        point('hq', t('Halte alle Wellen, die letzte bringt einen Boss. Abriss gibt {pct} % zurück.', { pct: Math.round(CONFIG.economy.refundRate * 100) })),
      ),
      el('p', { class: 'help-stars' }, t('★ Kampagne: Jede Karte hat 3 Sterne: Sieg, Sieg mit mindestens {pct} % deiner Leben und die Herausforderung der Karte.', { pct: Math.round(CONFIG.campaign.stars.lives * 100) })),
      el('button', { class: 'btn wide', onclick: back }, t('Zurück')),
    );
    panelClass('help');
  }

  /**
   * SL-027: research as an illustrated tree. Branch columns, one row per depth, lines from each
   * node to its successors (SVG behind the nodes). Tap a node: the detail card below shows what it
   * does and what it costs; the button there researches it (choice shows its effect first).
   */
  let techPick = null;
  function openTech(picked = techPick, fresh = null, reveal = false) {
    const m = handlers.getTechModel();
    const all = m.branches.flatMap((br) => br.nodes);
    const byId = new Map(all.map((n) => [n.id, n]));
    const branchOf = new Map(m.branches.flatMap((br) => br.nodes.map((n) => [n.id, br.id])));
    // Default pick: the first node you can research now, else the first one that is still open.
    if (!byId.has(picked)) picked = (all.find((n) => n.state === 'ok') ?? all.find((n) => n.state !== 'done') ?? all[0])?.id;
    techPick = picked;
    const rows = 1 + Math.max(0, ...all.map((n) => n.depth));
    const STATE_TAG = { done: t('Erforscht'), ok: t('Bereit'), poor: t('Zu wenig FP'), locked: t('Gesperrt'), soon: t('Bald'), closed: t('Nicht gewählt') };
    const nodeEls = new Map();

    const branchIx = new Map(m.branches.map((br, i) => [br.id, i]));
    const branchEls = m.branches.map((br, bi) => {
      const rowEls = [];
      for (let d = 0; d < rows; d++) {
        // Nodes that need research from a branch to the left sit on the left (short lines).
        const side = (n) => Math.min(bi, ...n.requires.map((r) => branchIx.get(branchOf.get(r))));
        const inRow = br.nodes.filter((n) => n.depth === d).sort((a, b) => side(a) - side(b));
        // Probe „Forschung mit Weiche“: the two sides of a switch stand next to each other with „oder“ between them.
        for (let i = 0; i < inRow.length; i++) {
          const j = inRow.findIndex((x) => x.id === inRow[i].pair);
          if (j > i + 1) inRow.splice(i + 1, 0, ...inRow.splice(j, 1));
        }
        const nodeBtns = inRow.map((n) => {
          const c = el('canvas', { width: 88, height: 88 });
          const ctx = c.getContext('2d');
          ctx.scale(2, 2);
          drawTechIcon(ctx, n.id, 22, 22, 42);
          // Clean-Pass 2026-12-03 (Art): one price line (brass = affordable, grey = not yet), none when researched.
          const v = techNodeView(n);
          const b = el('button', {
            class: `tnode ${n.state}${n.repeat ? ' repeat' : ''}${n.id === picked ? ' picked' : ''}${n.id === fresh ? ' fresh' : ''}`,
            'aria-label': `${n.name}: ${STATE_TAG[n.state]}`,
            onclick: () => openTech(n.id, null, true),
          },
          el('span', { class: 'disc' }, c, n.state === 'locked' || n.state === 'soon' ? el('i', { class: 'lock' }, '🔒') : n.state === 'done' ? el('i', { class: 'tick' }, '✓') : '',
            v.badge ? el('i', { class: 'lvl' }, v.badge) : ''), // SLC-018: level of a repeatable node
          el('b', {}, n.name),
          el('small', { class: v.footTone }, v.foot));
          nodeEls.set(n.id, b);
          return b;
        });
        const cells = [];
        inRow.forEach((n, i) => {
          if (i && inRow[i - 1].pair === n.id) cells.push(el('span', { class: 'tor', 'aria-hidden': 'true' }, t('oder')));
          cells.push(nodeBtns[i]);
        });
        // Weiche on every map (05.12.): a row with a switch pair and a third node narrows its nodes, „oder“ overlaps the gap.
        const tight = inRow.length >= 3 && inRow.some((x) => x.pair);
        rowEls.push(el('div', { class: tight ? 'trow tight' : 'trow' }, ...cells));
      }
      return el('div', { class: `tbranch ${br.id}` }, el('h3', {}, br.name), ...rowEls);
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'tlinks');
    const tree = el('div', { class: 'ttree' }, svg, ...branchEls);

    // Detail card of the picked node: name, effect, cost, prerequisites, one clear action.
    const n = byId.get(picked);
    let detail = el('div', { class: 'tdetail' });
    if (n) {
      const c = el('canvas', { width: 112, height: 112 });
      const ctx = c.getContext('2d');
      ctx.scale(2, 2);
      drawTechIcon(ctx, n.id, 28, 28, 54);
      // Clean-Pass 2026-12-03 (Art): the button carries the state („Erforschen · 120 FP“ or „Noch 108 FP“);
      // no state chip, no „Dir fehlen …“ line, the prerequisite line only when there is one.
      const v = techNodeView(n, n.pair ? byId.get(n.pair)?.name : null);
      const action = el('button', {
        class: `btn ${v.button.ok ? 'primary' : 'off'}`,
        onclick: () => {
          if (!v.button.ok) { if (n.reason) showToast(n.reason); return; }
          const err = handlers.onResearch(n.id);
          if (err) showToast(err); else openTech(n.id, n.id, true);
        },
      }, v.button.label);
      // POLISH 3 (QA 05.12.): a met prerequisite reads „✓ Fließband“, not „Braucht: Fließband oder …“.
      const req = reqView(n, (r) => byId.get(r)?.state, (r) => byId.get(r)?.name ?? r);
      const reqLine = !req ? '' : req.met ? el('span', { class: 'req' }, el('em', { class: 'met' }, `✓ ${req.names.join(' · ')}`))
        : el('span', { class: 'req' }, t('Braucht: '), ...req.items.flatMap((r, i) => [
          // Weiche II (05.12.): an `anyOf` node needs one side of the first switch – „A oder B“
          i && req.or ? `${t('oder')} ` : '',
          el('em', { class: r.met ? 'met' : '' }, r.name)]));
      // Probe „Forschung mit Weiche“: before → after in numbers, and which node the switch closes.
      const delta = n.delta?.length
        ? el('div', { class: 'tdelta' }, ...n.delta.map((r) => el('span', {}, `${r.label}: `, el('s', {}, r.before), ' → ', el('b', {}, r.after))))
        : '';
      const pairLine = n.pair && n.state !== 'closed' && n.state !== 'done'
        ? el('span', { class: 'req switch' }, t('Weiche: schließt „{name}“', { name: byId.get(n.pair)?.name ?? n.pair }))
        : '';
      detail = el('div', { class: `tdetail ${n.state}` },
        el('span', { class: 'disc big' }, c),
        el('div', { class: 'txt' },
          el('div', { class: 'tname' }, el('b', {}, n.name)),
          el('p', {}, n.desc),
          delta,
          reqLine,
          pairLine),
        action);
    }

    openModal(
      el('div', { class: 'tech-head' }, el('h2', {}, t('Forschung')),
        el('span', { class: 'prog' }, t('{done}/{total} erforscht', { done: m.done, total: m.total })),
        el('span', { class: 'fp' }, t('{n} FP', { n: m.fp }),
          // „Forschung vertiefen“ (05.12.): what the labs make – a second lab shows its worth here
          m.fpRate ? el('small', {}, t(' · +{n}/min', { n: m.fpRate })) : '')),
      el('p', { class: 'muted' }, t('Labore machen aus Bolzen Forschungspunkte (FP). Jeder Bolzen für die Forschung fehlt deinen Türmen.')),
      // QA-Spaß 05.12.: the price ladder before the first switch – plan „deep or wide“ and whether a second lab pays.
      m.ladder ? el('p', { class: 'tladder' }, m.ladder) : '',
      // SL-031: without a lab the panel shows the next step first (FP come only from labs).
      // QA 05.12.: the Forschungsakte – say how many switches are free and that they need no lab.
      m.freeSwitch ? el('div', { class: 'tnext' }, iconCanvas('lab', 30),
        el('span', {}, el('b', {}, t('Forschungsakte: {n} Weiche gratis, auch ohne Labor.', { n: m.freeSwitch })),
          m.labs ? '' : t(' Für weitere Weichen brauchst du ein Labor.'))) :
      m.labs ? '' : el('div', { class: 'tnext' }, iconCanvas('lab', 30),
        el('span', {}, el('b', {}, t('Du hast noch kein Labor.')), t(' Baue eins. Dann bekommst du FP.')),
        el('button', { class: 'btn primary', onclick: () => { closeModal(); handlers.onPickTool('lab'); } }, t('Labor wählen'))),
      tree,
      detail,
      // QA 05.12. (Hafenfestung, 1180 × 820): the tree is taller than the window – the way back stays at the bottom.
      el('button', { class: 'btn wide stick-foot', onclick: closeModal }, t('Zurück zum Spiel')),
    );
    panelClass('wide');

    // Lines need the laid-out positions: draw them once the modal is in the DOM.
    requestAnimationFrame(() => {
      // SLC-018: the repeatable nodes add a row – after a tap the detail card (with its button) stays in view on 1180 × 820
      if (reveal) detail.scrollIntoView?.({ block: 'nearest' });
      const box = tree.getBoundingClientRect();
      svg.setAttribute('width', box.width);
      svg.setAttribute('height', box.height);
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      for (const node of all) {
        const to = nodeEls.get(node.id)?.querySelector('.disc');
        for (const r of node.requires) {
          const from = nodeEls.get(r); // start below the label, so a line never crosses text
          if (!from || !to) continue;
          const a = from.getBoundingClientRect();
          const b = to.getBoundingClientRect();
          const x1 = a.left + a.width / 2 - box.left; const y1 = a.bottom - box.top;
          const x2 = b.left + b.width / 2 - box.left; const y2 = b.top - box.top;
          const my = (y1 + y2) / 2;
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`);
          // Clean-Pass 2026-12-03 (Art): every line solid – patina green when both are researched, grey otherwise.
          const st = byId.get(r).state === 'done' && node.state === 'done' ? 'done' : 'shut';
          p.setAttribute('class', `${st}${branchOf.get(r) !== branchOf.get(node.id) ? ' far' : ''}`);
          svg.append(p);
        }
      }
    });
  }

  function openExport(back) {
    const code = handlers.getExportCode();
    const ta = el('textarea', { readonly: '' });
    ta.value = code;
    openModal(
      el('h2', {}, 'Spielstand exportieren'),
      el('p', {}, 'Bewahre diesen Code sicher auf, zum Beispiel in Notizen.'),
      ta,
      el('button', { class: 'btn wide', onclick: async () => {
        try { await navigator.clipboard.writeText(code); showToast(t('Kopiert')); }
        catch { ta.select(); showToast(t('Kopiere den Code bitte von Hand')); }
      } }, 'Kopieren'),
      el('button', { class: 'btn wide', onclick: back }, 'Zurück'),
    );
  }

  function openImport(back) {
    const ta = el('textarea', { placeholder: 'Code hier einfügen' });
    openModal(
      el('h2', {}, 'Spielstand importieren'),
      ta,
      el('button', { class: 'btn wide', onclick: () => {
        const err = handlers.onImport(ta.value);
        if (err) showToast(err); else { closeModal(); handlers.onImported?.(); showToast(t('Spielstand geladen')); }
      } }, 'Laden'),
      el('button', { class: 'btn wide', onclick: back }, 'Zurück'),
    );
  }

  function openError(onContinue, onReload) {
    openModal(
      el('h2', {}, 'Etwas ist schiefgelaufen'),
      el('p', {}, 'Dein Spielstand ist gesichert. Spiele weiter oder lade den letzten Stand.'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); onContinue(); } }, 'Weiterspielen'),
      el('button', { class: 'btn wide', onclick: () => { closeModal(); onReload(); } }, 'Letzten Stand laden'),
    );
    modalLocked = true;
  }

  /**
   * End screen (SL-011). m = summarize(state) from src/sim/stats.js, opts = { total, record, onLook, onEndless }.
   * onEndless (only after a victory): "Weiterspielen (Endlos)" (SL-013).
   * Layout: verdict + tip, 4 key numbers, towers | gold + industry, lives per wave, two buttons.
   */
  /**
   * QA (Gesellschafter: „Will ich nach einer Karte sofort die nächste starten?“): after a victory the main
   * button leads to the next map (via the Feldzug, Sieg-Fahrt) – with a small preview of it.
   */
  function nextButton(n) {
    const pic = el('canvas', { class: 'next-pic' });
    drawMapPlan(pic, n.id, END_PIC); // the same plan as in the campaign
    // Clean-Pass (Art 2026-12-03): one line like every end button – idea and challenge stand in the campaign.
    // Sieg-Fahrt (Probe 06.12., CEO-Ja 07.12.): „Weiter“ opens the Feldzug with the next map picked; there the new track
    // grows and the delivery train runs to the new front. Start in the Feldzug bar; ‹ Menü leads to the main menu.
    const go = () => {
      modalLocked = false;
      closeModal();
      openCampaign(() => { closeModal(); handlers.onMainMenu(); }, { pick: n.id, diff: n.difficulty, ride: true, from: n.from });
    };
    return el('button', { class: 'btn primary next-map', onclick: go },
      pic, el('b', {}, t('Weiter: {name} ›', { name: n.name })));
  }

  /** QA 06.12. (Säule 7): Endlos II in the end screen – milestones (or „keine“) and Dauerforschung levels. */
  function endlessLines(run) {
    if (!run) return [];
    const ms = run.milestones.length ? run.milestones.map((x) => `${x.icon} ${x.name}`).join(' · ') : t('keine');
    const rows = [el('div', { class: 'line' }, el('span', {}, t('Meilensteine')), el('b', {}, ms))];
    if (run.deep.length) rows.push(el('div', { class: 'line' }, el('span', {}, t('Dauerforschung')),
      el('b', {}, run.deep.map((x) => t('{name} Stufe {n}', { name: x.name, n: x.level })).join(' · '))));
    return rows;
  }

  function openEnd(m, opts) {
    // QA 06.12. (Salzküste W17): a toast of the match (e.g. „★ Leben-Stern verloren“) says nothing new after the end –
    // it neither lies over the end window nor comes back over the main menu.
    dropToast();
    const tile = (label, value, sub = '', none = false) => el('div', { class: `end-tile${none ? ' none' : ''}` }, el('b', {}, value), el('span', {}, label),
      sub ? el('span', { class: 'sub' }, sub) : '');
    const maxKills = Math.max(1, ...m.towers.map((t) => t.kills));
    const towerRows = m.towers.length
      ? m.towers.map((t) => el('div', { class: 'end-row' }, iconCanvas(t.type, 28), el('span', { class: 'name' }, t.name),
        el('div', { class: 'bar' }, el('i', { style: `width:${Math.max(3, Math.round((100 * t.kills) / maxKills))}%` })),
        el('b', {}, `${fmt(t.kills)} · ${t.share} %`)))
      : [el('p', { class: 'muted' }, m.noTowers ? CONFIG.stats.noTowerKillsText : CONFIG.stats.noKillsText)];
    let bestLine = null;
    if (m.best) {
      const paths = CONFIG.buildings[m.best.type].paths ?? [];
      const ups = m.best.ups.map((n, i) => (n > 0 ? `${paths[i]?.name} ${n}` : null)).filter(Boolean).join(' · ');
      bestLine = el('p', { class: 'end-best' }, el('span', {}, t('Bester Turm ')), el('b', {}, t('{name}: {n} Gegner', { name: m.best.name, n: fmt(m.best.kills) })),
        ups ? el('span', {}, ` (${ups})`) : '');
    }
    // QA 06.12. (Probe „Säure frisst Panzer“): the acid's work for the other towers – it never shows in the kills.
    const etchLine = m.etch ? el('p', { class: 'end-best end-etch' }, el('span', {}, t('Säure öffnete ')),
      el('b', {}, t('{n} Panzer (−{a})', { n: fmt(m.etch.foes), a: m.etch.armor })),
      el('span', {}, t(' · +{d} Schaden der anderen Türme · {k} davon besiegt', { d: fmt(m.etch.dmg), k: fmt(m.etch.kills) }))) : '';
    const spendBar = el('div', { class: 'stack' }, ...m.spent.filter((x) => x.share > 0)
      .map((x) => el('i', { class: x.key, style: `width:${x.share}%` })));
    const spendLegend = el('div', { class: 'legend' }, ...m.spent.map((x) =>
      el('span', {}, el('i', { class: x.key }), `${x.label} `, el('b', {}, `${x.share} %`))));
    const goods = el('div', { class: 'goods' }, ...m.goods.slice(0, CONFIG.stats.goodsMax).map((g) =>
      el('span', {}, el('i', { style: `background:${THEME.goods[g.good] ?? THEME.muted}` }), `${g.name} `, el('b', {}, fmt(g.n)))));
    const title = m.endless ? t('Endlos bis Welle {n}', { n: m.wave }) : m.won ? t('Sieg!') : t('Niederlage');
    const waves = m.endless ? t('Welle {n} (Endlos)', { n: m.wave }) : t('Welle {n} von {total}', { n: m.wave, total: opts.total });
    // ART H3.1 stage band at the top (replaces head, star rows and star sum line): chapter picture, verdict on the
    // left, star slots on the right; H3.2 the stars snap in one after another (style.css .end-stage, CONFIG.anim.end).
    const S = opts.stars;
    const st = endStage(opts.waves.mapId, m.won && !m.endless, S, opts.slots ?? null);
    const lose = !m.won && !m.endless;
    const L = opts.slots; // after a defeat: { challenge, need } – the slots show which stars the map has
    const starText = {
      win: () => (S ? t('Karte gewonnen ({level})', { level: m.difficulty }) : t('Gewinne die Karte')), // POLISH 4 (QA 05.12.)
      // Clean-Pass (Art 2026-12-03): the lives left stand only here (no tile „Leben übrig“).
      lives: () => (S ? (S.marks.lives ? t('Wenig Leben verloren ({n} von {of} übrig)', { n: m.lives, of: m.startLives }) : t('Gewinne mit mindestens {need} Leben ({n} übrig)', { need: S.need, n: m.lives }))
        : t('Gewinne mit mindestens {need} Leben', { need: L?.need ?? 0 })),
      challenge: () => (S ? (S.marks.challenge ? t('Herausforderung: {text}', { text: S.challenge }) : t('Herausforderung verfehlt: {text}', { text: S.challenge }))
        : t('Herausforderung: {text}', { text: L?.challenge ?? '' })),
    };
    const caption = { win: t('Sieg'), lives: t('Leben'), challenge: t('Herausforderung') };
    const reason = el('p', { class: 'stage-reason hidden' });
    const E = CONFIG.anim.end;
    const slot = (r) => el('button', {
      class: `star-slot ${r.on || r.kept ? 'on' : 'off'}${r.kept ? ' kept' : ''}${r.key === 'challenge' ? ' ring' : ''}`, style: `--d:${r.delay}s`,
      'aria-label': starText[r.key](),
      onclick: () => { reason.textContent = starText[r.key]() + (r.kept ? t(' (schon früher geholt)') : ''); reason.classList.remove('hidden'); },
    },
    el('span', { class: 'star' }, starShape(), ...(r.on ? Array.from({ length: E.sparks }, (_, i) =>
      el('i', { class: 'spark', style: `--a:${Math.round((360 * i) / E.sparks + 15)}deg;animation-delay:${(r.delay + E.pop * 0.6).toFixed(2)}s` })) : [])),
    el('span', { class: 'cap' }, caption[r.key]),
    r.fresh ? el('b', { class: 'star-new' }, t('neu')) : '');
    const rewards = S ? victoryRewards(S.total - S.prev, opts.unlocked ?? [], opts.next?.name ?? null) : null;
    const later = (node) => { node.classList.add('later'); return node; };
    // Säule 6: a guest map of the daily order (not unlocked yet) – the stars count for the daily result only.
    const sum = S?.guest ? t('Gastkarte: {n} von 3 Sternen, sie zählen nur für den Tagesbefehl.', { n: S.total }) : S ? (S.total > S.prev ? t('Sterne auf dieser Karte: {a} → {b}', { a: S.prev, b: S.total }) : S.total >= 3 ? t('Alle Sterne geholt.') : t('Sterne auf dieser Karte: {n} von 3', { n: S.total })) : '';
    const shiftEnd = m.endless && opts.shift ? { idx: opts.shift.idx, filter: THEME.endlessShift.phases[opts.shift.idx]?.end ?? '' } : null;
    const stage = el('div', { class: `end-stage ${lose ? 'lose' : 'win'}${st.chapterWon ? ' chapter' : ''}` },
      // ART J1.2: the endless end picture keeps the chapter picture, darkened to the shift reached.
      el('div', { class: 'stage-pic', style: (st.image ? `background-image:url("${st.image}");` : '') + (shiftEnd?.filter ? `filter:${shiftEnd.filter}` : '') }),
      el('div', { class: 'stage-shade' }),
      el('div', { class: 'stage-text' },
        el('h2', { class: m.won ? 'win' : 'lose' }, st.chapterWon ? t('Kapitel {n} gewonnen', { n: st.chapter.numeral }) : title),
        shiftEnd ? el('span', { class: 'stage-shift' }, shiftSign(shiftEnd.idx, 20), el('span', {}, t('{name} erreicht', { name: shiftName(shiftEnd.idx) }))) : '',
        el('span', { class: 'stage-sub' }, st.chapterWon ? `${t('Sieg!')} ${opts.mapName} · ${m.difficulty}` : `${opts.mapName} · ${m.difficulty} · ${waves}`),
        sum ? el('span', { class: 'stage-line' }, sum) : '',
        // SLC-003: the points of the match (waves × factor + lives) – the same number for daily, record and share text.
        opts.score ? el('span', { class: 'stage-points' }, el('b', {}, fmt(opts.score.points)), ` ${t('Punkte')}`,
          opts.score.factor > 1 ? el('span', { class: 'factor' }, ` · ${t('Erschwernisse ×{f}', { f: DEC2.format(opts.score.factor) })}`) : '',
          // SLC-003.2 (H3): a new record snaps in after the stars like a stamp; otherwise the record stands small behind.
          opts.score.isNew ? el('span', { class: 'rec-stamp', style: `--d:${st.after.toFixed(2)}s` }, t('★ Neuer Rekord'),
            el('small', {}, t('vorher {n}', { n: fmt(opts.score.best) })))
            : opts.score.best !== null ? el('span', { class: 'factor' }, ` · ${t('Rekord {n}', { n: fmt(opts.score.best) })}`) : '') : ''),
      st.slots.length ? el('div', { class: 'stage-stars' }, el('div', { class: 'slots' }, ...st.slots.map(slot)),
        // QA 2026-12-03 (Rostfluss): new talent points are a button – spend them before the next map.
        rewards?.tp ? el('button', { class: 'btn tp-gain', onclick: () => { modalLocked = false; openCommander(() => openEnd(m, opts)); } }, rewards.tp.label) : '') : '');
    // Below the stage: the reason of a tapped star, record, maps set free and the step to Normal (fade in with the report).
    const extras = [
      // A map the button „Weiter“ already names gets no own sign.
      ...(rewards?.unlocked ?? []).map((n) => el('span', { class: 'badge new' }, t('Neue Karte frei: {name}', { name: n }))),
      // CEO/QA 2026-12-04: after the first victory on Leicht the next map runs on Normal – the change in numbers.
      opts.next?.change ? later(el('span', { class: 'level-change' }, opts.next.change)) : null,
      // Säule 6: the place of the own best on today's board (only with rivals).
      opts.dailyRank ? el('span', { class: 'badge' }, dailyRankText(opts.dailyRank)) : null,
    ].filter(Boolean);
    const camp = extras.length ? el('div', { class: 'stage-extra' }, ...extras) : '';
    // SL-024 part 2: why the front broke, with a button to the spot on the map.
    // QA 2026-11-30: one main reason with the icon of the building to build, no contradicting tips.
    // Clean-Pass (QA 2026-12-03): the same step as the gold line → one line in the box, no own gold line.
    const merged = mergeIdle(!m.won ? opts.breach : null, m.idle);
    // QA 2026-12-03 (Rostfluss W12): unused FP for a node are a reason too – the advice names the research first.
    const fpLine = m.idleFp ? idleResearchText(m.idleFp) : '';
    const br = opts.breach && !m.won ? el('div', { class: 'end-breach' },
      opts.breach.icon ? iconCanvas(opts.breach.icon, 40) : '',
      el('div', {}, el('b', {}, opts.breach.title), el('p', {}, [fpLine, merged.text].filter(Boolean).join(' '))),
      el('button', { class: 'btn', onclick: () => { closeModal(); opts.onLook(); } }, t('Auf der Karte zeigen'))) : '';
    openModal(
      stage,
      reason,
      camp,
      opts.daily ? el('button', { class: 'btn', onclick: () => copyDaily(opts.daily, encodeResult(opts.daily), () => openEnd(m, opts)) }, t('Ergebnis kopieren')) : '',
      br,
      merged.idle ? el('p', { class: 'end-idle' }, el('i', { class: 'res-dot gold' }), idleText(merged.idle)) : '',
      ...[...(!br && fpLine ? [fpLine] : []), ...endTips(m, br ? opts.breach : null)].slice(0, 2).map((t, i) => el('p', { class: i ? 'end-tip second' : 'end-tip' }, t)),
      // Clean-Pass (Art 2026-12-03): waves stand in the head, lives in the star row – the tiles show what stands nowhere else.
      el('div', { class: 'end-tiles' },
        tile(t('Besiegte Gegner'), fmt(m.kills)),
        // QA 2026-12-02: after a defeat the tile also shows the lost wave, so title and tile never disagree.
        // QA 2026-12-02 (2): without a tower the tile shows „–“ and „kein Turm gebaut“ in grey.
        ...[readyTile(m, opts.breach)].map((r) => tile(t('Türme feuerbereit'), r.value, r.sub, r.none)),
        tile(t('Lieferungen'), fmt(m.delivered)),
        tile(t('Spielzeit'), formatTime(m.time))),
      el('div', { class: 'end-cols' },
        // QA 2026-11-30: the lives chart sits in the left column, so the buttons never cover it.
        // Clean-Pass (QA 2026-12-03): one tower type – its row repeats the tile „Besiegte Gegner“; „Bester Turm“ stays.
        el('section', {}, ...(m.towers.length === 1 ? [] : [el('h3', {}, t('Besiegt von')), ...towerRows]), bestLine ?? '', etchLine,
          el('h3', {}, t('Leben nach jeder Welle')),
          livesChart(m.history, Math.max(opts.total, m.wave), m.startLives, opts.waves, m.won)),
        el('section', {},
          el('h3', {}, t('Gold ausgegeben: {n}', { n: fmt(m.spentTotal) })), spendBar, spendLegend,
          el('div', { class: 'line' }, el('span', {}, t('Gold verdient (davon Rufbonus)')), el('b', {}, `${fmt(m.earned)} (${fmt(m.earlyGold)})`)),
          el('div', { class: 'line' }, el('span', {}, t('Forschung')), el('b', {}, t('{n} erforscht · {fp} FP', { n: m.researched, fp: fmt(m.fpMade) }))),
          ...endlessLines(m.endlessRun),
          // QA 2026-12-02: an empty „Hergestellt“ says so instead of standing empty.
          el('h3', {}, t('Hergestellt')), m.goods.length ? goods : el('p', { class: 'muted' }, CONFIG.stats.noGoodsText))),
      // Clean-Pass (Art 2026-12-03): every button one line and the same height. Map and difficulty stand in the head,
      // the open challenge in the star row.
      // Fehler 03.12.: „Zum Hauptmenü“ in every end window (endButtonIds); after a defeat „Nochmal“ stays the main button.
      el('div', { class: 'end-buttons' }, ...endButtonIds(opts).map((id) => ({
        look: () => el('button', { class: 'btn', onclick: () => { closeModal(); opts.onLook(); } }, END_BUTTONS.look),
        menu: () => el('button', { class: `btn menu${opts.onRetry || opts.next ? '' : ' primary'}`, onclick: () => { modalLocked = false; closeModal(); handlers.onMainMenu(); } }, END_BUTTONS.menu),
        retry: () => el('button', { class: 'btn primary retry', onclick: () => { modalLocked = false; closeModal(); opts.onRetry(); } }, END_BUTTONS.retry),
        endless: () => el('button', { class: 'btn endless', onclick: () => { closeModal(); opts.onEndless(); } }, END_BUTTONS.endless),
        // Spielgefühl: a won map with open stars – play it again with the open star as the goal.
        replay: () => el('button', { class: 'btn replay', onclick: () => { modalLocked = false; closeModal(); opts.replay.start(); } }, END_BUTTONS.retry),
        next: () => nextButton(opts.next),
      })[id]())),
    );
    panelClass('wide', 'end');
    // ART H3.2: the report fades in after the stars; a tap anywhere in the window skips the sequence.
    const panel = modal.firstChild;
    panel.style.setProperty('--after', `${st.after}s`);
    panel.addEventListener('pointerdown', () => panel.classList.add('skip'), { once: true });
    modalLocked = true;
  }

  /** ART H3.1: a five-pointed star as SVG (fill and outline from style.css .star-slot). */
  function starShape() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 44 44');
    const p = document.createElementNS(NS, 'polygon');
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 9 : 20;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(22 + r * Math.cos(a)).toFixed(1)},${(23 + r * Math.sin(a)).toFixed(1)}`);
    }
    p.setAttribute('points', pts.join(' '));
    svg.append(p);
    return svg;
  }

  /** Lives after every wave as a small line chart (boss waves marked, lost lives as red dots). */
  function livesChart(history, total, startLives, waves, won = false) {
    const isBoss = (w) => waveSpec(w, waves)?.groups.some(([type]) => CONFIG.enemies[type]?.boss);
    const { width: W, height: H } = CONFIG.stats.chart;
    const c = el('canvas', { class: 'end-chart', width: W * 2, height: H * 2 });
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    const padL = 64;
    const padR = 10;
    const padT = 8;
    const padB = 22;
    const maxLives = Math.max(startLives, ...history.map((h) => h.lives));
    const x = (wave) => padL + ((wave - 0) / total) * (W - padL - padR);
    const y = (lives) => padT + (1 - lives / maxLives) * (H - padT - padB);
    ctx.font = `13px ${THEME.font}`;
    ctx.fillStyle = THEME.muted;
    ctx.strokeStyle = THEME.panelLine;
    ctx.lineWidth = 1;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (const v of [0, maxLives]) {
      ctx.beginPath(); ctx.moveTo(padL, y(v)); ctx.lineTo(W - padR, y(v)); ctx.stroke();
      ctx.fillText(t('{n} Leben', { n: v }), padL - 8, y(v));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // POLISH 4 (QA 04.12., „Boss 13“/„Boss 15“ on top of each other): a label that would touch a drawn one is left out;
    // the last boss first, then the wave marks.
    const drawn = [];
    const label = (text, cx) => {
      const half = ctx.measureText(text).width / 2 + CONFIG.stats.chartLabelGap / 2;
      if (drawn.some(([a, b]) => cx - half < b && cx + half > a)) return;
      drawn.push([cx - half, cx + half]);
      ctx.fillText(text, cx, H - 6);
    };
    ctx.fillStyle = THEME.brass;
    for (let w = total; w >= 1; w--) {
      if (!isBoss(w)) continue;
      ctx.strokeStyle = THEME.brassDark;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(x(w), padT); ctx.lineTo(x(w), H - padB); ctx.stroke();
      ctx.setLineDash([]);
      label(t('Boss {n}', { n: w }), Math.min(x(w), W - padR - 26));
    }
    ctx.fillStyle = THEME.muted;
    for (let w = 10; w < total; w += 10) if (!isBoss(w)) label(t('Welle {n}', { n: w }), x(w));
    label(t('Welle {n}', { n: 1 }), x(1) + 8);
    if (!history.length) return c;
    const pts = [{ wave: 0, lives: startLives }, ...history];
    ctx.strokeStyle = won ? THEME.brass : THEME.ok; // ART H3.4: brass after a victory (green = net/lab in the gold bar)
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(x(p.wave), y(p.lives)) : ctx.moveTo(x(p.wave), y(p.lives))));
    ctx.stroke();
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].lives >= pts[i - 1].lives) continue;
      ctx.fillStyle = THEME.danger;
      ctx.beginPath(); ctx.arc(x(pts[i].wave), y(pts[i].lives), 3.5, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  }

  let lastResources = '';
  let lastWave = '';
  let lastTool = undefined;
  let lastGold = -1;
  let lastBalKey = '';
  let lastUnlockedKey = '';

  /**
   * Spaß-Tor (Probe-Link ?probe=<map>): a running match would be lost – ask first. onStart starts the probe map.
   */
  function openProbe(name, onStart) {
    openModal(
      el('h2', {}, t('Probe: {name}', { name })),
      el('p', {}, t('Die Probe startet eine neue Partie auf dieser Karte. Deine laufende Partie geht verloren.')),
      el('button', { class: 'btn wide danger', onclick: () => { closeModal(); onStart(); } }, t('Probe starten')),
      el('button', { class: 'btn wide', onclick: closeModal }, t('Abbrechen')),
    );
  }

  return {
    showToast,
    replaceToast,
    dropToasts,
    tickToasts,
    openProbe,
    /** Id of the open build tab (QA 2026-12-01: the tutorial names a closed tab). */
    openTab: () => (flat ? null : activeTab), // Clean-Pass 2026-12-03: no tab to open in the flat bar
    hintSlots,
    setHintSlot,
    currentHintSlot,
    openModal,
    closeModal,
    openEnd,
    openError,
    showBanner,
    setHint,
    setCoach,
    uiRect,
    setBoss,
    setAlarm,
    setGateSigns,
    setBossPointers,
    bossVignette,
    cardRects,
    hudRects,
    flashHurt,
    setDev,
    setInfo,
    isModalOpen: () => !modal.classList.contains('hidden'),
    openMilestone,
    openThaw,
    openTitle,
    closeTitle,
    openDailyCheck,
    renderTitle,
    isTitleOpen: () => titleOpen,
    /** ART H2.5: the chapter picture covers the menu (the match need not be drawn behind it). */
    titleStageReady: () => titleOpen && stageReady,
    /** Main menu emblem: slow gears and a line of goods (render loop, only while the menu shows). */
    tickTitle(t) {
      if (!titleOpen || emblem.classList.contains('hidden')) return;
      const g = emblem.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, emblem.width, emblem.height);
      drawEmblem(g, emblem.width, t);
    },
    toastVisible: () => toast.classList.contains('show'),
    setSpeed(speed) {
      speedNow = speed;
      if (speed > 0) tempo = speed;
      paintSpeed();
    },
    /** QA-Spaß 07.12.: on = the tempo button offers „Rest 3×“ (idleTail in src/sim/idletail.js). */
    setRestOffer(on) {
      if (restOn === !!on) return;
      restOn = !!on;
      paintSpeed();
    },
    /** QA 2026-12-02: n = the speed the build phase really runs at (dashed tempo button), null: no cap. */
    setSpeedCap(n) {
      if (speedCap === n) return;
      speedCap = n;
      paintSpeed();
    },
    /** Replace the resource display: [[iconClass, label, value], ...]. */
    setResources(items) {
      const key = JSON.stringify(items);
      if (key === lastResources) return; // called every frame – only touch the DOM on change
      lastResources = key;
      resources.replaceChildren(...items.map(([cls, label, value]) =>
        el('span', { class: `res ${cls}` }, el('i', {}), label ? `${label} ` : '', el('b', {}, fmt(value)))));
    },
    setEndMap(on) { root.classList.toggle('end-map', on); },
    setNetOverlay(on) { netBtn.classList.toggle('active', on); },
    /** SL-022: closed learning stages – the research button stays away until its stage opens. */
    setLearn(locks) {
      const was = techBtn.classList.contains('absent');
      techBtn.classList.toggle('absent', locks.research);
      if (was && !locks.research) glow(techBtn);
    },
    showUnlock,
    cardOpen,
    stagePending,
    waveTap,
    waitingTitle,
    showWaveReport,
    foldReport,
    setWaveRunning,
    releaseUnlock,
    clearReport,
    showBossCard,
    /** HUD goal from goalModel() (campaign.js). Touches the DOM only on change. */
    /** Returns m (main.js passes it on). */
    setModifiers(ids) {
      const key = JSON.stringify(ids);
      if (key === modifierKey) return;
      modifierKey = key;
      activeModifierRows = activeModifiers(CONFIG.modifiers, ids);
      modifierBadge.classList.toggle('hidden', !activeModifierRows.length);
      modifierBadge.replaceChildren(...activeModifierRows.map((row) => modifierIcon(row, 18)));
      modifierBadge.title = activeModifierRows.map((row) => row.name).join(', ');
      modifierBadge.setAttribute('aria-label', t('Aktive Erschwernisse') + ': ' + modifierBadge.title);
    },
    /** ART J1.1: chip under the wave bar for CONFIG.anim.shift.chip s (new endless shift). */
    showShiftChip(idx, label) {
      const r = goalBtn.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      shiftChip.style.left = `${Math.round(r.left + r.width / 2 - box.left)}px`;
      shiftChip.style.top = `${Math.round(r.bottom - box.top + 8)}px`;
      shiftChip.replaceChildren(shiftSign(idx, 16), el('span', {}, label));
      shiftChip.classList.remove('show');
      void shiftChip.offsetWidth;
      shiftChip.classList.add('show');
      clearTimeout(shiftChipTimer);
      shiftChipTimer = setTimeout(() => shiftChip.classList.remove('show'), CONFIG.anim.shift.chip * 1000);
    },
    setGoal(m) {
      const key = JSON.stringify([m.done, m.running, m.total, m.endless, m.marks, m.livesState, m.challenge?.broken, m.segments.map((g) => g.state[0]), m.talents, m.record, m.shift?.label]);
      goal = m;
      if (key === goalKey) return m;
      goalKey = key;
      // v0.49.0: the lives star falls once when it is lost during a wave.
      const drop = m.livesState === 'lost' && goalLives && goalLives !== 'lost' && m.running;
      goalLives = m.livesState;
      const endless = m.endless || m.done > m.total;
      goalLabel.textContent = endless ? `${m.wave} · ${t('Endlos')}` : `${Math.min(m.total, m.wave)}/${m.total}`;
      goalTrack.classList.toggle('hidden', endless);
      goalShift.classList.toggle('hidden', !m.shift);
      if (m.shift) { goalShift.replaceChildren(shiftSign(m.shift.idx, 16)); goalShift.title = m.shift.label; }
      if (!endless) goalTrack.replaceChildren(...m.segments.map((g) => el('i', { class: `${g.state}${g.boss ? ' bw' : ''}` })));
      // ★ victory · ★ lives · ★ challenge (the third one has a ring; crossed out once missed).
      const ch = m.challenge;
      const lifeCls = `life${m.marks.lives ? ' on' : ''}${m.marks.lives && m.livesState === 'risk' ? ' risk' : ''}${drop ? ' drop' : ''}`;
      // QA 2026-12-03: in endless mode the record is the goal (the campaign stars are final); gold once beaten.
      if (m.record) goalStars.replaceChildren(el('span', { class: `goal-rec${m.record.beaten ? ' new' : ''}` }, m.record.text));
      else goalStars.replaceChildren(el('i', { class: m.marks.win ? 'on' : '' }, '★'), el('i', { class: lifeCls }, '★'),
        el('i', { class: `ch${m.marks.challenge || !ch ? ' on' : ''}${ch?.broken ? ' x' : ''}` }, '★'));
      goalCmd.classList.toggle('hidden', !m.talents);
      if (m.talents) goalCmd.replaceChildren(iconCanvas(m.talents.icon, 16), el('b', {}, String(m.talents.count)), el('span', {}, m.talents.count === 1 ? t('Talent') : t('Talente')));
      goalBtn.setAttribute('aria-label', m.record ? t('Endlos, Welle {n}, {record}', { n: m.wave, record: m.record.text })
        : `${t('Welle {n} von {total}, {stars} Sterne', { n: m.done, total: m.total, stars: m.stars })}${m.livesState === 'risk' ? t(', Leben-Stern in Gefahr') : ''}${m.talents ? t(', {n} Talente', { n: m.talents.count }) : ''}`);
      return m;
    },
    setFp(fp, canResearch, urge = false) {
      // CEO Erstspieler-Pass 03.12. (Fachwörter): „0 FP“ means nothing to a newcomer – the points show once there are
      // any (the research window explains „Forschungspunkte (FP)“).
      const text = fp > 0 ? t('{n} FP', { n: fp }) : '';
      if (techFp.textContent !== text) techFp.textContent = text;
      techBtn.classList.toggle('ready', canResearch);
      techBtn.classList.toggle('urge', urge); // QA 07.12.: an open learning card waits for this research
    },
    /** unlocked: Set of building types the player may build. */
    /** SL-030: shows the ✓ button at spot = { x, y, ok, cost } (screen px) or hides it (null or not buildable). */
    setConfirm(spot) {
      const key = spot && spot.ok ? `${spot.x}|${spot.y}|${spot.cost}|${spot.breaks ? 1 : 0}|${spot.bond ?? 0}` : '';
      if (key === confirmKey) return;
      confirmKey = key;
      confirmBtn.classList.toggle('hidden', !key);
      if (confirmOpen !== !!key) { confirmOpen = !!key; syncMini(); }
      if (key) {
        confirmBtn.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        confirmBtn.style.width = `${spot.w}px`;
        confirmCost.textContent = String(spot.cost);
        // QA 2026-12-01: this build breaks the map challenge – the button says so in red before the tap.
        confirmBtn.classList.toggle('warn', !!spot.breaks);
        confirmBtn.classList.toggle('bonded', !!spot.bond);
        confirmBond.textContent = spot.bond ? t('Verbund +{p} %', { p: spot.bond }) : '';
        confirmBtn.setAttribute('aria-label', spot.breaks ? 'Bauen, verliert den dritten Stern' : 'Bauen');
      }
    },
    /**
     * QA 2026-12-02 (Kohlental, Armbrust gewählt): the build hint covers no free tile for the chosen building.
     * covers(x, y, w, h): true when the screen rect lies over such a tile (main.js). The hint is one line (.slim:
     * „Bolzen: zu wenig → +1 Werkstatt (35 Gold)“) when its whole form would cover one, or once a tile is pinned.
     */
    setToolFit(covers, pinned) {
      if (toolInfo.classList.contains('hidden')) return;
      const box = root.getBoundingClientRect();
      if (!toolInfo.classList.contains('slim')) {
        const r = toolInfo.getBoundingClientRect();
        if (!r.width) return; // hidden by CSS (tutorial coaching)
        fitRect = { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
      }
      const slim = hintSlim(pinned, fitRect, covers);
      if (slim === toolInfo.classList.contains('slim')) return;
      toolInfo.classList.toggle('slim', slim);
    },
    /** limits: QA 2026-12-01, challenge limits per build card { type: { value, n, full } } (buildLimit) or null. */
    setTool(tool, gold, unlocked, available = null, balance = null, limits = null, prices = null) {
      // v1.1: talents may change prices for this match – the bar shows the match's price.
      if (prices !== lastPrices) {
        lastPrices = prices;
        for (const [type, btn] of buildButtons) {
          // SLC-022 Scheibe 3: a kit from the start delivery – „gratis“ (×n when more than one) instead of the price.
          const kit = prices?.kits?.[type] ?? 0;
          btn._cost.textContent = kit ? (kit > 1 ? t('gratis ×{n}', { n: kit }) : t('gratis')) : String(prices?.[type] ?? CONFIG.buildings[type].cost);
          btn._cost.classList.toggle('kit', !!kit);
        }
        // the tab of a kit building carries a green dot until the kit is used
        for (const tab of CONFIG.buildTabs) tabButtons.get(tab.id)?.classList.toggle('kit', tab.items.some((type) => prices?.kits?.[type] > 0));
        lastGold = -1; // re-check „poor“
      }
      const ukey = `${[...unlocked].join()}|${available ? [...available].join() : ''}`;
      const bkey = balance ? `${balance.made}|${balance.need}|${balance.withNew}|${balance.newMade}|${balance.fix?.types.join() ?? ''}|${balance.fix?.counts?.join() ?? ''}|${balance.fix && balance.gold < balance.fix.cost ? balance.gold : ''}|${balance.next ?? ''}` : '';
      const lkey = limits ? JSON.stringify(limits) : '';
      if (lkey !== lastLimKey) {
        lastLimKey = lkey;
        for (const [type, btn] of buildButtons) {
          const l = limits?.[type];
          btn._lim.classList.toggle('hidden', !l);
          btn.classList.toggle('at-limit', !!l?.full);
          if (l) btn._lim.textContent = `${l.value} / ${l.n} ★`;
        }
      }
      if (tool === lastTool && gold === lastGold && ukey === lastUnlockedKey && bkey === lastBalKey) return;
      lastBalKey = bkey;
      lastTool = tool;
      lastGold = gold;
      if (ukey !== lastUnlockedKey) {
        // First call (new game or loaded save): everything open so far counts as seen.
        const first = !lastUnlockedKey;
        if (first) for (const t of unlocked) seenUnlocked.add(t);
        const fresh = new Set(freshTypes(lastUnlocked, unlocked, first));
        lastUnlockedKey = ukey;
        lastUnlocked = new Set(unlocked);
        const shown = new Set(barTypes([...buildButtons.keys()], available, unlocked));
        for (const [type, btn] of buildButtons) {
          // SL-021 + QA 2026-12-03: buildings the map does not offer or research has not opened are not on the bar.
          btn.classList.toggle('absent', !shown.has(type));
          // ART I2: chain strip – only chains whose tower this map offers
          const chains = chainsOf(null, type).filter((l) => !available || available.has(TOWER_OF_CHAIN[l]));
          btn._strip.style.background = stripCss(chains);
          btn._strip.classList.toggle('hidden', !chains.length);
          if (first) btn.classList.remove('fresh');
          else if (fresh.has(type)) btn.classList.add('fresh');
        }
        applyBarMode([...shown]);
        selectTab(activeTab);
        layoutBottom();
      }
      for (const [type, btn] of buildButtons) {
        btn.classList.toggle('active', type === tool);
        btn.classList.toggle('poor', (prices?.[type] ?? CONFIG.buildings[type].cost) > gold);
      }
      if (tool) {
        const tab = CONFIG.buildTabs.find((t) => t.items.includes(tool));
        if (tab && tab.id !== activeTab) selectTab(tab.id);
      }
      if (cancelBtn.classList.toggle('hidden', !tool) !== lastCancelHidden) { lastCancelHidden = !tool; fitCancel(); }
      if (tool) {
        const d = CONFIG.buildings[tool];
        toolName.textContent = `${d.name}: ${d.hint}`;
        renderBalance(toolBal, balance);
        // QA 2026-12-02: a new tool shows the whole hint first; setToolFit shrinks it when it covers free tiles.
        if (tool !== fitTool) { fitTool = tool; fitRect = null; toolInfo.classList.remove('slim'); }
        toolInfo.classList.remove('hidden');
        layoutBottom();
      } else toolInfo.classList.add('hidden');
    },
    /**
     * items: [{ type, count, byRoute }] or null to hide. piers: short pier names (maps with several routes)
     * or null; then every row also shows how many enemies of the type come over which pier (SL-018).
     */
    /** ratio: strength compared to the wave before (strengthRatio in sim/waves.js) or null. */
    /** cover: { seconds, low, route } from coverageHint (QA 2026-12-01: "In Reichweite 12 s je Gegner") or null. */
    /** more: { count, diff, ratio } from countChange (QA 2026-12-01: „Gegner 34 (+6)“, more enemies need more ammo) or null. */
    /** supply: { ok, text } from supplyCheck/supplyLine (QA 2026-12-01: the preview warns about the supply, too) or null. */
    setPreview(label, items, piers = null, ratio = null, cover = null, more = null, supply = null, steer = null) {
      previewArgs = [label, items, piers, ratio, cover, more, supply, steer];
      const sec = coverSeconds(cover);
      const key = JSON.stringify([label, items, piers, ratio, sec, cover?.low, cover?.level, cover?.advice, cover?.route, cover?.gold, cover?.ammoFix, cover && String(cover.checked), more, supply, steer, previewMore]);
      if (key === lastPreview) return;
      lastPreview = key;
      const step = coverStep(cover, supply); // SL-041
      // UX-Pass U4: one line „Welle 10 · 36 Läufer · ✓ hält“; a new wave starts folded, ✗ opens it once.
      const verdict = items?.length ? previewVerdict(cover, supply) : null;
      if (label !== openFor) { openFor = label; previewOpen = false; }
      if (verdict?.level === 'low' && autoFor !== label) { autoFor = label; previewOpen = true; }
      // QA-Spaß 06.12. (Frostsee): the ★ question opens the preview once per wave – no search for the works.
      if (steer && steerFor !== label) { steerFor = label; previewOpen = true; }
      miniData = items?.length ? { label, count: previewCount(items), boss: items.some((it) => CONFIG.enemies[it.type]?.boss), verdict } : null;
      syncMini();
      if (!items || !items.length) { preview.classList.add('hidden'); return; }
      const split = !!piers && piers.length > 1;
      preview.classList.toggle('split', split);
      preview.classList.toggle('fronts3', split && piers.length === 3); // SL-057 Hafenfestung: a third count column
      // Clean-Pass 2026-12-03 (QA): the head names the wave and its size once („Welle 15 · 73 Gegner“).
      const title = previewTitle(label, items);
      // UX-Pass U4: a tap on the head folds the preview back into its line.
      const fold = () => { previewOpen = false; syncMini(); };
      const head = split
        ? el('span', { class: 'chip head fold', role: 'button', 'aria-label': t('Vorschau zuklappen'), onclick: fold },
          el('span', { class: 'preview-label' }, `${title} ▾`), ...piers.map((p) => el('i', {}, p)))
        : el('span', { class: 'preview-label fold', role: 'button', 'aria-label': t('Vorschau zuklappen'), onclick: fold }, `${title} ▾`);
      // Clean-Pass 2026-12-03 (QA + Art): the preview shows what to do; „In Reichweite“ only when it asks for a step.
      // Strength, enemy growth and a good reach stand behind „Details“ (Studio rule: details on a tap).
      const coverAct = sec != null && previewCoverShown(cover, step);
      const coverChip = sec != null ? el('span', { class: `chip cover ${cover.level ?? (cover.low ? 'low' : 'good')}` },
        el('span', {}, t('In Reichweite')), el('b', {}, `${sec} s`),
        el('small', {}, `${split && (cover.low || cover.level === 'fair') ? `${piers[cover.route] ?? ''}: ` : ''}${cover.low ? t('zu kurz, rot: kein Turm')
          : cover.level === 'fair' ? t('knapp · gut ab {n} s', { n: cover.goal ?? CONFIG.preview.coverGoodSeconds })
            : t('je Gegner · gut ab {n} s ✓', { n: cover.goal ?? CONFIG.preview.coverGoodSeconds })}`),
        // SL-041: with an ammo shortage in the forecast the supply step comes first (coverStep).
        ...(step.advice ? [el('small', { class: 'act' }, step.text ?? COVER_ADVICE[step.advice])] : []),
        // QA 2026-12-02: idle gold before the wave, not only in the report after the lost lives.
        ...(step.gold ? [el('small', { class: 'act gold' }, coverGoldText(step.gold))] : [])) : null;
      const strChip = ratio ? el('span', { class: 'chip str' },
        el('span', { class: ratio >= CONFIG.preview.strongRatio ? 'up' : '' }, `${t('Stärke')} `, el('b', {}, `×${ratio.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`)),
        ...(more ? [el('span', { class: `cnt${moreWarn(more, supply) ? ' up' : ''}` }, `${t('Gegner')} `,
          el('b', {}, String(more.count)), more.diff ? el('em', {}, ` (${more.diff > 0 ? '+' : '−'}${Math.abs(more.diff)})`) : '')] : []),
        el('small', {}, moreWarn(more, supply) ? t('Mehr Gegner: mehr Munition nötig') : t('zur letzten Welle'))) : null;
      // Clean-Pass 2026-12-03 (Art): the empty share of a forecast loss stands behind „Details“, first.
      const detailChip = supply?.detail ? el('span', { class: 'chip sdetail' }, el('span', {}, supply.detail)) : null;
      const extra = [detailChip, strChip, coverAct ? null : coverChip].filter(Boolean);
      // QA-Spaß 06.12. (Frostsee, Probe Werk-Vorrang): „Luft-Welle: ★ Flakwerk?“ – one tap gives the works ★.
      const steerChip = steer ? el('button', { class: 'chip supply go steer', 'aria-label': steer.text, onclick: () => handlers.onSteer?.(steer.id, steer.rivals) },
        el('b', {}, steer.text), el('span', { class: 'sgo' }, t('★ geben')), ...(steer.note ? [el('small', {}, steer.note)] : []), ...(steer.cost ? [el('small', { class: `steer-cost${steer.price ? ' warn' : ''}` }, steer.cost)] : [])) : null;
      preview.replaceChildren(head, ...(steerChip ? [steerChip] : []),
        // Spielgefühl 2026-12-01: an enemy type the match has not met yet carries a „neu“ badge.
        // QA 2026-12-02: the badge sits in the name cell, so the front counts keep their columns.
        ...items.flatMap((it) => {
          const row = previewRow(it, piers);
          const chip = el('span', { class: `chip${row.boss ? ' is-boss' : ''}${row.fresh || row.surge ? ' is-new' : ''}` }, enemyIcon(it.type),
            el('span', { class: 'nm' }, row.name, ...(row.boss ? [el('em', { class: 'new boss-tag' }, 'Boss')] : []),
              ...(row.fresh ? [el('em', { class: 'new' }, t('neu'))] : []), ...(row.surge ? [el('em', { class: 'new' }, t('mehr'))] : [])), el('b', {}, row.count),
            ...row.fronts.map((n) => el('i', {}, n)));
          // Clean-Pass 2026-12-03 (QA): what the new type does and its counter, once, under its row.
          return it.line ? [chip, el('small', { class: 'new-line' }, it.line)] : [chip];
        }),
        // QA 2026-12-01: supply is the core of the game – did the ammo last in the last wave?
        // Spielgefühl (v0.65.0): with empty towers the line is a button – „Zeigen ›“ marks them on the map.
        ...(supply ? [supply.show
          ? el('button', { class: `chip supply go ${supply.level ?? 'low'}`, 'aria-label': t('Leere Türme zeigen'), onclick: () => handlers.onSupplyTap?.() },
            // Erstspieler-Pass (CEO 03.12.): the word names where the tap leads („Labor ›“, „Forschung ›“, „HQ ›“).
            el('b', {}, supply.text), ...jumpBadge(supply), el('span', { class: 'sgo' }, supply.go ?? t('Zeigen ›')),
            // QA 2026-12-02 (Kohlental W6/W7): a forecast with lost lives names the cause first.
            ...(supply.cause ? [el('small', { class: 'need' }, supply.cause)] : []),
            ...(supply.need ? [needBarEl(supply.need)] : []),
            // v0.108.0: on Normal the forecast has no step (hint null) – no empty line, no „null“.
            ...(supply.hint ? [el('small', { class: 'act' }, supply.hint)] : []))
          : el('span', { class: `chip supply ${supply.ok ? 'ok' : supply.level ?? 'low'}` },
            el('b', {}, supply.text), ...jumpBadge(supply), ...(supply.cause ? [el('small', { class: 'act' }, supply.cause)] : []),
            ...(supply.hint ? [el('small', {}, supply.hint)] : []))] : []),
        // POLISH 1.1 (CEO 03.12., Kohlental W10): idle gold as upgrades holds the wave – a tap shows the first tower.
        ...(supply?.gold ? [supply.gold.id != null ? el('button', { class: 'chip supply go ok goldplan', 'aria-label': supply.gold.text, onclick: () => handlers.onAlertTap?.(supply.gold.id) },
          el('b', {}, supply.gold.text), el('span', { class: 'sgo' }, t('Turm ›')), el('small', { class: 'act' }, supply.gold.note))
          // Ernte 07.12.: on Normal and Eisern no tower to tap – the gold's potential and the player's choice.
          : el('span', { class: 'chip supply ok goldplan' }, el('b', {}, supply.gold.text), el('small', { class: 'act' }, supply.gold.note))] : []),
        ...(coverAct ? [coverChip] : []),
        ...(extra.length ? [el('button', { class: 'btn pmore', 'aria-expanded': String(previewMore),
          onclick: () => { previewMore = !previewMore; lastPreview = ''; this.setPreview(...previewArgs); } },
        previewMore ? PREVIEW_MORE.open : PREVIEW_MORE.closed)] : []),
        ...(previewMore ? extra : []));
      preview.classList.remove('hidden');
      layoutBottom();
    },
    /** UX-Pass U3/U4: opens the wave preview (the one place of the diagnosis). */
    openPreview() { previewOpen = true; syncMini(); },
    /** Erstspieler-Pass (CEO 2026-12-03): research opens at node `id` (a tap on the preview advice). */
    openResearch(id) { openTech(id); },
    /** UX-Pass U4: true while the preview is open (tests, screen check). */
    previewIsOpen() { return previewOpen; },
    /** Tutorial: the wave button is dimmed (still tappable) before the step that asks for it. */
    setWaveDim(on) {
      if (waveBtn.classList.contains('dim') !== on) waveBtn.classList.toggle('dim', on);
    },
    /** progress: share 0..1 of the running wave (bar under the text), null in the build phase. */
    /** UX-Pass U12: a tap on the locked wave button lights it up once (its text names the next step). */
    nudgeWave() { glow(waveBtn); },
    setWave(title, sub, enabled, urgent, progress = null) {
      const pct = progress == null ? -1 : Math.round(progress * 100);
      const key = `${title}|${sub}|${enabled}|${urgent}|${pct}`;
      if (key === lastWave) return;
      lastWave = key;
      waveTitle.textContent = title;
      waveSub.textContent = sub;
      waveBtn.disabled = !enabled;
      waveBtn.classList.toggle('urgent', !!urgent);
      waveBtn.classList.toggle('running', pct >= 0);
      waveBar.classList.toggle('hidden', pct < 0);
      if (pct >= 0) waveFill.style.width = `${pct}%`;
      const shape = `${title}|${sub}|${pct >= 0}`;
      if (shape !== lastWaveShape) { lastWaveShape = shape; stackWave(); }
    },
  };
}
