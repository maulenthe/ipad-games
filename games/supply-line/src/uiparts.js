// Pure DOM helpers and view models of the HUD (moved from ui.js, Code-Umbau Scheibe 11). ui.js re-exports them.
import { CONFIG } from './config.js';
import { drawBuildingShape, drawEnemyShape } from './render.js';
import { drawGoodIcon, drawTechIcon, hasIcon } from './icons.js';
import { idleFixText } from './sim/stats.js';
import { balanceLevel, fixPart } from './sim/supply.js';
import { signShapes } from './shiftview.js';
import { t, LOCALE, low } from './i18n.js';
import { el } from './dom.js';

export function iconCanvas(type, size = 40) {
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
export function jumpBadge(supply) {
  return supply?.jump ? [el('em', { class: `fjump ${supply.jump.level}` }, supply.jump.text)] : [];
}

export function needBarEl(n) {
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

export function renderBalance(box, b) {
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
  // the build in hand (not a tower) lifts a starving works to enough
  const fixes = !b.tower && !!b.starve && madeTo > b.made && !short && !idle;
  // QA 2026-12-02: the forecast of the next wave shows no empty tower → the stocks carry it: amber „knapp“, not red.
  const tight = balanceLevel(b) === 'tight';
  // QA 2026-12-02: the one-line hint (.slim) keeps „Bolzen“ and hides „pro Minute“.
  const head = el('div', { class: 'bal-head' }, goodIcon(b.good, 16), el('span', {}, unit, el('i', { class: 'pm' }, t(' pro Minute'))),
    el('em', {}, tight ? t('knapp') : short ? t('zu wenig') : idle ? t('noch kein Bedarf') : fixes ? t('reicht mit diesem Bau') : t('reicht')));
  if (!b.tower && b.newMade <= b.made && b.missing) head.append(el('small', {}, t('kein Zuwachs: {what} fehlt', { what: b.missing })));
  // QA-SOFORT 15.12. (Gletscher W20): „Flakwerk bekommt zu wenig Eisen“. POLISH (QA 16.12., after „Mine ›“: „Schrapnell
  // reicht“ beside it read as a contradiction): the planned build closes the gap – the shortage is today's.
  if (b.starve) head.append(el('small', {}, fixes ? t('heute: {text}', { text: b.starve }) : b.starve));
  // QA 2026-12-01: when short, one line says what closes the gap and how much it brings (sim/supply.js fixFor).
  if (short && b.fix) {
    const closes = madeTo + b.fix.gain >= needTo;
    rows.push(el('div', { class: `bal-fix${closes ? '' : ' part'}` }, el('span', { class: 'bal-arrow' }, '→'),
      ...b.fix.types.map((t, i) => el('span', { class: 'bal-b' }, iconCanvas(t, 18), fixPart(t, b.fix.counts?.[i] ?? 1))),
      el('b', {}, `+${b.fix.gain}/min`), closes ? priceEl(b.fix.cost, b.gold) : el('small', {}, t('reicht noch nicht'))));
  }
  // QA 09.12. (Ausgeschöpft): no building closes the gap – the way that still helps (sim/supply.js altFix)
  if (short && !b.fix && b.alt) {
    rows.push(el('div', { class: 'bal-fix part' }, el('span', { class: 'bal-arrow' }, '→'), el('span', { class: 'bal-b' }, b.alt.text),
      b.alt.cost ? priceEl(b.alt.cost, b.gold) : ''));
  }
  if (tight) rows.push(el('div', { class: 'bal-note' }, t('Prognose Welle {n}: hält. Auf Dauer zu wenig.', { n: b.nextWave })));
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
/**
 * POLISH (QA 15.12., Gletscher W17: „95 Gold, fehlen 50“ cut at the right edge of the one-line hint): price and
 * lack as two texts – the slim hint shows only „fehlen 50 Gold“.
 */
function priceEl(cost, gold) {
  const lack = gold == null ? 0 : cost - gold;
  if (!(lack > 0)) return el('small', {}, priceText(cost, gold));
  return el('small', {}, el('span', { class: 'pc' }, priceText(cost, gold)), el('span', { class: 'pl' }, t('fehlen {n} Gold', { n: lack })));
}

export function priceText(cost, gold) {
  const lack = gold == null ? 0 : cost - gold;
  return lack > 0 ? t('{cost} Gold, fehlen {lack}', { cost, lack }) : t('{cost} Gold', { cost });
}

export function goodIcon(good, size = 18) {
  const c = el('canvas', { class: 'icon good', width: size * 2, height: size * 2 });
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawGoodIcon(ctx, good, size / 2, size / 2, size);
  return c;
}

export function enemyIcon(type, size = 26) {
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
export function artIcon(art, size) {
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

export function stageIcon(type, size) {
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
export const DEC = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const INT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
export const DEC2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }); // SLC-003 score factors (×1,56)
/** U5 (Gesellschafter 03.12.): headline values as whole numbers („42 → 70“); below 10 one decimal stays („7 → 9,5“). */
export const num = (v) => (Math.abs(v) >= 10 ? INT : DEC).format(v);
// Stats where a smaller number is the better one (shown green when it falls).
const LOWER_IS_BETTER = new Set(['ammo']);
/** QA 2026-12-01: what to do when the time in reach is short (coverageHint advice keeps the challenge). */
// QA 2026-12-02: depot / depotMove – the red stretch lies outside the network, a tower there cannot be built yet.
export const COVER_ADVICE = {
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
export function upgradeTree(p, i) {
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
export function demolishIcon() {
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
export function deltaList(d, chainShown = false, effect = '') {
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

export function upChainRow(c) {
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
// HUD-Entwurf (CEO 09.12.): fixed order head → ammo → details → upgrades. Rang, Verbund and Zeughaus wait in „Details“
// (the map shows rank and Verbund); a bottleneck stays under the ammo.
// QA 12.12. (Probe „Säure zersetzt“): „Zersetzt“ (+40 % and what it brought) stays visible – it is the reason to build the acid.
export const TOWER_HEAD_LINES = new Set([t('Munition'), t('Engpass'), t('Zersetzt')]);
export const DETAILS_LABEL = { closed: t('Details: Nachschub, Werte, Ziel ▾'), open: t('Details schließen ▴') };
// Clean-Pass (Art 2026-12-03): end buttons in one short line each; the plan on „Weiter“ fits the button height.
/** ART J1.2: the phase sign of an endless shift (shiftview.js signShapes) as an SVG of `size` px. */
export function shiftSign(idx, size) {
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

// Clean-Pass 2026-12-03 (QA): details of the wave preview behind one button.
export const PREVIEW_MORE = { closed: t('Details: Stärke, Reichweite ▾'), open: t('Details schließen ▴') };

/** HUD-Entwurf (CEO 09.12.): lives left after the forecast as a bar (keep 0..1 from main.js supplyPreview). */
export function keepBar(supply) {
  return supply.keep == null ? [] : [el('i', { class: 'keep', style: `--p:${supply.keep}` })];
}

/**
 * SL-Lead 12.12. (QA-Spaß Nordlager): the chip „Finale (Welle 25): …“ (wavebar.js finaleView). With a tower of the gold
 * plan (id) it is a button: a tap shows that tower (onAlertTap, like the gold plan chip).
 */
export function finaleChip(f, handlers) {
  const parts = [el('b', {}, f.text), ...(f.id != null ? [el('span', { class: 'sgo' }, t('Turm ›'))] : []), ...(f.sub ? [el('small', {}, f.sub)] : []),
    ...(f.tempo ? [el('small', { class: 'act' }, f.tempo)] : []), ...(f.cause ? [el('small', { class: 'need' }, f.cause)] : []),
    // QA-Spaß 13.12.: two ways with price and result, the better one marked (✓, green).
    ...(f.ways ?? []).map((w) => el('small', { class: `way ${w.kind}${w.best ? ' best' : ''}` }, w.best ? `✓ ${w.text}` : w.text))];
  const cls = `chip supply finale ${f.level}`;
  return f.id != null
    ? el('button', { class: `${cls} go`, 'aria-label': f.text, onclick: () => handlers.onAlertTap?.(f.id) }, ...parts)
    : el('span', { class: cls }, ...parts);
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

/** QA 2026-11-30: "704 Gold nicht genutzt – das sind 14 Armbrüste." */
// QA 2026-12-01: with a tower limit (challenge) only the crossbows up to the limit, the rest as upgrades.
function bowsText(n) {
  return n === 1 ? t('eine Armbrust') : t('{n} Armbrüste', { n });
}
export function idleText(idle) {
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
