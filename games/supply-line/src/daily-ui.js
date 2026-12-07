// Daily order panel: uses the same modal elements and buttons as the other menu screens.
// ART J3: the order is a telegram – paper, typewriter lines with „STOP“, a red date stamp at the top right,
// the modifiers as brass medallions in one row. Only the window; the map keeps its own light.
import { t, LOCALE } from './i18n.js';
import { CONFIG } from './config.js';
import { encodeResult, verifyResult, dailyGap } from './sim/daily.js';

/** „06 DEZ“ from „2026-12-06“ (UTC, the order's day). */
export function stampDate(date) {
  const d = new Date(`${date}T00:00:00Z`);
  const fmt = (o) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...o }).format(d);
  return { day: fmt({ day: '2-digit' }).replace('.', ''), month: fmt({ month: 'short' }).replace('.', '').toUpperCase() };
}

/** A gap from dailyGap as play words: „3 ♥“, „1 Welle“, „2 Wellen + 4 ♥“; only what is more ('' = nothing). */
export function gapText(gap) {
  if (!gap) return '';
  const parts = [];
  if (gap.waves > 0) parts.push(gap.waves === 1 ? t('1 Welle') : t('{n} Wellen', { n: gap.waves }));
  if (gap.lives > 0) parts.push(`${gap.lives} ♥`);
  return parts.join(' + ');
}

/**
 * POLISH (QA 07.12., Eisenkessel Eisern): the end screen says „Welle 12 von 15“ – the board line names the target's
 * result in the same words („Werkmeister: Sieg mit 2 ♥“ / „bis Welle 13“), no difference in held waves.
 * rank: { rank, n, name, them: { wave, lives } | null }.
 */
export function dailyRankText(rank) {
  if (!rank.them) return t('Tafel heute: Platz {rank} von {n}', rank);
  return rank.them.lives > 0 ? t('Tafel heute: Platz {rank} von {n} · {name}: Sieg mit {lives} ♥', { ...rank, lives: rank.them.lives })
    : t('Tafel heute: Platz {rank} von {n} · {name}: bis Welle {wave}', { ...rank, wave: rank.them.wave });
}

/**
 * model: { order, remaining, streak, result, running, points? { win, max, factor } }.
 * medal(id): optional node with the icon of a modifier (ui.js); without it the medallion shows the config sign.
 */
export function dailyPanel(el, model, onStart, onBack, onCopy, medal = null, onCheck = null) {
  const { order, remaining, streak, result, running, points, board, target, foes = [] } = model;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const map = CONFIG.maps[order.mapId].name;
  const level = CONFIG.difficulty.levels[order.difficulty].name;
  const today = result && result.date === order.date ? result : null;
  const targetGap = target && board?.me ? gapText(dailyGap(target, board.me)) : '';
  const info = result ? t('Letztes Ergebnis: Welle {wave} · {points} Punkte · {stars} Sterne', { ...result, points: new Intl.NumberFormat(LOCALE).format(result.points) }) : t('Noch kein Tagesergebnis');
  const stamp = stampDate(order.date);
  const fact = (n) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(n);
  const num = (n) => new Intl.NumberFormat(LOCALE).format(n);
  const telegram = el('div', { class: 'telegram' },
    el('div', { class: 'tg-stamp', 'aria-label': order.date }, el('b', {}, stamp.day), el('span', {}, stamp.month)),
    el('h2', { class: 'tg-head' }, t('Tagesbefehl')),
    el('p', { class: 'tg-kind' }, t('Telegramm an alle Fronten')),
    el('p', { class: 'tg-line' }, stop(t('Karte {map} · Schwierigkeit {level} · STOP', { map, level }))),
    el('p', { class: 'tg-line' }, stop(t('Für alle gleich · STOP'))),
    // Säule 6: the map of the day even before the campaign reaches it – as a guest map without campaign stars.
    order.guest ? el('p', { class: 'tg-line tg-guest' }, stop(t('Gastkarte · zählt nicht für die Kampagne · STOP'))) : '',
    // QA-Spaß 06.12.: on a guest map the enemies that come earlier than the player knows them, with the counter.
    // POLISH (QA 07.12.): the price of the counter is a line of its own, not glued to the „STOP“ of the warning.
    ...foes.flatMap((f) => {
      const price = priceText(f.price, f.wave);
      return [el('p', { class: 'tg-line tg-foe' }, stop(foeText({ ...f, price: null }))), price ? el('p', { class: 'tg-line tg-foe tg-price' }, stop(price)) : ''];
    }),
    el('div', { class: 'tg-medals' }, ...order.modifiers.map((id) => el('div', { class: 'tg-medal' },
      el('span', { class: 'medal' }, medal ? medal(id) : CONFIG.modifiers[id].icon),
      el('span', { class: 'medal-name' }, CONFIG.modifiers[id].name),
      el('span', { class: 'medal-score' }, `×${fact(CONFIG.modifiers[id].score)}`)))),
    // SLC-003: what a try brings – a victory with 1 life up to all lives, already with the factor.
    points ? el('p', { class: 'tg-line tg-points' }, stop(t('Sieg bringt {a}–{b} Punkte · STOP', { a: num(points.win), b: num(points.max) }))) : '',
    // With rivals the board shows the own best (no number twice).
    today && !board?.rivals ? el('p', { class: 'tg-line tg-today' }, t('Dein Bestes heute: {points} Punkte', { points: num(today.points) })) : '',
    // Säule 6: the best rival not beaten yet – the reason to start (again).
    // QA-Spaß 06.12.: with an own result the gap in play words (what to do better next time).
    target ? el('p', { class: 'tg-line tg-target' }, targetGap
      ? stop(t('Zu schlagen: {name} mit {points} Punkten = {gap} mehr · STOP', { name: target.name, points: num(target.points), gap: targetGap }))
      : stop(t('Zu schlagen: {name} mit {points} Punkten · STOP', { name: target.name, points: num(target.points) }))) : '',
    // Säule 6 (SL-Lead 06.12.): the Werkmeister's note – where the main bot lost the most ♥ on this order.
    houseNote(el, board),
    // POLISH (QA 06.12., Rostfluss): after a try the note names the player's own most expensive wave beside the Werkmeister's.
    today?.worst ? el('p', { class: 'tg-line tg-house tg-own' }, ownWorstText(today.worst)) : '',
    board?.rivals ? boardRows(el, board, num) : '',
    el('p', { class: 'tg-foot', 'data-daily-clock': '' }, streak === 1 ? t('Neuer Befehl in {h} Std. {m} Min. · Serie: 1 Tag', { h: hours, m: minutes })
      : t('Neuer Befehl in {h} Std. {m} Min. · Serie: {n} Tage', { h: hours, m: minutes, n: streak })),
    today ? '' : el('p', { class: 'tg-foot' }, info));
  const nodes = [
    telegram,
    el('button', { class: 'btn wide primary', onclick: onStart }, t('Tagesbefehl starten')),
  ];
  if (running) nodes.splice(1, 0, el('p', { class: 'warn-line' }, t('Dein laufender Spielstand wird ersetzt.')));
  // POLISH (QA 07.12., 1180 × 820): the smaller buttons share one row – „Zurück“ is always on screen without scrolling.
  const row = [];
  if (result) row.push(el('button', { class: 'btn', onclick: () => onCopy(result, encodeResult(result)) }, t('Ergebnis kopieren')));
  if (onCheck) row.push(el('button', { class: 'btn', onclick: () => onCheck() }, t('Ergebnis eines Mitspielers prüfen')));
  row.push(el('button', { class: 'btn', onclick: onBack }, t('Zurück')));
  nodes.push(el('div', { class: 'tg-btns' }, ...row));
  return nodes;
}

/**
 * QA-Spaß 06.12.: „Welle 5: Panzerkäfer · sonst erst ab Welle 8 · baue Mörser … · STOP“ (usual null = never met).
 * POLISH 1 (QA 06.12.): with f.price (sim/stats.js counterPrice) a second sentence names the chain and its gold:
 * „Mörser braucht Erz + Kohle, ≈ 280 Gold · spare ab Welle 2 · STOP“.
 */
export function foeText(f) {
  const head = f.usual ? t('Welle {wave}: {name} · sonst erst ab Welle {usual} · {counter} · STOP', f)
    : t('Welle {wave}: {name} · neu für dich · {counter} · STOP', f);
  const price = priceText(f.price, f.wave);
  return price ? `${stop(head)} ${price}` : head;
}

/** „Mörser braucht Erz + Kohle, ≈ 280 Gold · spare ab Welle 2 · STOP“ ('' without a price). */
export function priceText(price, wave) {
  if (!price) return '';
  const P = CONFIG.daily.price;
  const gold = new Intl.NumberFormat(LOCALE).format(Math.round(price.gold / P.round) * P.round);
  const tower = CONFIG.buildings[price.tower].short ?? CONFIG.buildings[price.tower].name;
  const raw = price.raw.map((g) => CONFIG.goods[g].name).join(' + ');
  const from = Math.max(1, wave - P.saveAhead);
  return raw ? t('{tower} braucht {raw}, ≈ {gold} Gold · spare ab Welle {from} · STOP', { tower, raw, gold, from })
    : t('{tower} ≈ {gold} Gold · spare ab Welle {from} · STOP', { tower, gold, from });
}

/** The board on the telegram: the first rows, the own row always visible (it replaces the last row when it is further down). */
function boardRows(el, board, num) {
  const max = CONFIG.daily.boardRows;
  let rows = board.rows.slice(0, max);
  if (board.me && !rows.includes(board.me)) rows = [...rows.slice(0, max - 1), board.me];
  return el('div', { class: 'tg-board' },
    el('p', { class: 'tg-kind' }, t('Tafel heute')),
    ...rows.map((r) => el('div', { class: r.me ? 'tg-row me' : r.house ? 'tg-row house' : 'tg-row' },
      el('b', { class: 'tg-rank' }, `${r.rank}.`),
      el('span', { class: 'tg-name' }, r.me ? t('Du') : r.house ? `⚙ ${r.name}` : r.name),
      el('span', { class: 'tg-run' }, t('Welle {wave} · {lives} ♥', r)),
      el('b', { class: 'tg-pts' }, num(r.points)))));
}

/** „Werkmeister-Notiz: Welle 9 und 12 kosten die meisten ♥“ from the house row of the board ('' without hard waves). */
export function houseText(house) {
  const hard = house?.hard ?? [];
  if (!hard.length) return '';
  const waves = hard.length === 1 ? String(hard[0]) : t('{a} und {b}', { a: hard.slice(0, -1).join(', '), b: hard.at(-1) });
  return hard.length === 1 ? stop(t('Werkmeister-Notiz: Welle {w} kostet die meisten ♥ · STOP', { w: waves }))
    : stop(t('Werkmeister-Notiz: Wellen {w} kosten die meisten ♥ · STOP', { w: waves }));
}

/** „Dich kostete Welle 4 am meisten: −3 ♥ · STOP“ ('' without a wave that cost a life). */
export function ownWorstText(worst) {
  if (!(worst?.lost > 0)) return '';
  return stop(t('Dich kostete Welle {w} am meisten: −{n} ♥ · STOP', { w: worst.wave, n: worst.lost }));
}

function houseNote(el, board) {
  const text = houseText(board?.rows?.find((r) => r.house));
  return text ? el('p', { class: 'tg-line tg-house' }, text) : '';
}

/** Text to send: summary, wave series and a link that opens the check in the game of the receiver. */
export function shareText(result, code, base) {
  const summary = t('Tagesbefehl {date} · {map} · Welle {wave} · {lives} Leben · {points} Punkte',
    { ...result, map: CONFIG.maps[result.mapId].name, points: new Intl.NumberFormat(LOCALE).format(result.points) }); // QA 06.12.: 1.820 like the telegram
  return [summary, result.series ?? '', `${base}#${CONFIG.daily.hashKey}=${code}`].filter(Boolean).join('\n');
}

/** The verified code of a link hash „#tb=<code>“, or null. */
export function linkCode(hash) {
  const head = `#${CONFIG.daily.hashKey}=`;
  if (typeof hash !== 'string' || !hash.startsWith(head)) return null;
  let code;
  try { code = decodeURIComponent(hash.slice(head.length)); } catch { return null; }
  return verifyResult(code) ? code : null;
}

/** Step 1 of the check: paste a message or code, an optional name. onCheck(text, name) answers with an error text or null. */
export function checkPanel(el, { text = '', name = '' }, onCheck, onBack) {
  const area = el('textarea', { class: 'tb-paste', rows: 3, placeholder: t('Nachricht oder Code hier einsetzen') });
  area.value = text;
  const who = el('input', { class: 'tb-name', type: 'text', maxlength: String(CONFIG.daily.nameMax), placeholder: t('Name (optional)'), autocomplete: 'off' });
  who.value = name;
  const err = el('p', { class: 'warn-line tb-error hidden' });
  const go = () => {
    const msg = onCheck(area.value, who.value);
    if (msg) { err.textContent = msg; err.classList.remove('hidden'); }
  };
  return [
    el('h2', {}, t('Ergebnis prüfen')),
    el('p', {}, t('Setze die Nachricht eines Mitspielers ein. Das Spiel prüft den Code und setzt ihn auf die Tafel.')),
    area, who, err,
    el('button', { class: 'btn wide primary', onclick: go }, t('Prüfen')),
    el('button', { class: 'btn wide', onclick: onBack }, t('Zurück')),
  ];
}

// QA-Spaß 06.12.: „Jonas liegt 78 Punkte vorn = 3 ♥ mehr.“
/** QA 06.12.: „· STOP“ stays on the line of the last word (no lone „STOP“ on the next line). */
export const stop = (text) => text.replace(/ · STOP$/, '\u00a0·\u00a0STOP');

const withGap = (lead, gap) => { const g = gapText(gap); return g ? t('{lead} = {gap} mehr.', { lead, gap: g }) : `${lead}.`; };

/** Step 2: the comparison. view: { cmp (compareDaily), theirs, name, mapName }. */
export function comparePanel(el, { cmp, theirs, name, mapName }, onBoard) {
  const num = (n) => (n === null ? '–' : new Intl.NumberFormat(LOCALE).format(n));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1); // QA 06.12.: „Points“ like „Wave“ in English
  const label = { points: cap(t('Punkte')), wave: t('Welle'), lives: '♥', stars: '★' };
  let verdict;
  if (cmp.fit === 'day') verdict = t('Dieser Code gilt für den {date}. Heute gilt ein neuer Befehl.', { date: theirs.date });
  else if (cmp.fit === 'bad') verdict = t('Dieser Code passt nicht zum Befehl.');
  else if (cmp.fit === 'map') verdict = t('Anderer Befehl: Karte {map}. Der Code kommt aus einer älteren Spielversion. Darum zählt er nicht auf der Tafel.', { map: mapName });
  else if (cmp.lead === null) verdict = t('Du hast heute noch kein Ergebnis. Schlage {points} Punkte.', { points: num(theirs.points) });
  else if (cmp.lead > 0) verdict = withGap(t('Du liegst {n} Punkte vorn', { n: num(cmp.lead) }), cmp.gap);
  else if (cmp.lead < 0) verdict = withGap(t('{name} liegt {n} Punkte vorn', { name, n: num(-cmp.lead) }), cmp.gap && { waves: -cmp.gap.waves, lives: -cmp.gap.lives });
  else verdict = t('Gleichstand.');
  const cell = (v, win) => el('span', { class: win ? 'tb-cell win' : 'tb-cell' }, num(v));
  const table = cmp.fit === 'ok' ? el('div', { class: 'tb-table' },
    el('span', {}), el('b', { class: 'tb-cell' }, t('Du')), el('b', { class: 'tb-cell' }, name),
    ...cmp.rows.flatMap((r) => [el('span', { class: 'tb-key' }, label[r.key]), cell(r.me, r.better === 'me'), cell(r.them, r.better === 'them')]))
    : el('p', {}, t('{name}: Welle {wave} · {lives} ♥ · {points} Punkte', { name, wave: theirs.wave, lives: theirs.lives, points: num(theirs.points) }));
  return [
    el('h2', {}, t('Vergleich')),
    table,
    el('p', { class: cmp.fit === 'ok' ? 'tb-verdict' : 'tb-verdict warn-line' }, verdict),
    el('button', { class: 'btn wide primary', onclick: onBoard }, t('Zur Tafel')),
  ];
}
