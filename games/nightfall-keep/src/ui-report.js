// Morning report: income, keep, walls, damaged buildings, and the keep's last nights as bars.
import { TEXT, buildingName } from './texts.js';

const R = TEXT.report, fmt = TEXT.num;

function castleHistoryChart({ el }, history) {
  if (!history?.length) return null;
  const bars = history.map(({ night, hp, maxHp }) => {
    const damage = Math.ceil(maxHp - hp);
    return el('li', { 'aria-label': R.historyOne(night, Math.ceil(hp), maxHp) },
      el('span', { class: damage ? 'history-damage' : 'history-intact', 'aria-hidden': 'true' }, damage ? '−' + fmt(damage) : '✓'),
      el('span', { class: 'history-track', 'aria-hidden': 'true' },
        el('span', { style: `height:${100 * hp / maxHp}%` })),
      el('span', { 'aria-hidden': 'true' }, fmt(night)));
  });
  return el('section', { class: 'report-history' },
    el('h3', {}, R.history),
    el('ol', {}, ...bars));
}

function reportIncome({ el }, report) {
  if (!report.income) return null;
  const sources = Object.entries(report.incomeSources ?? {}).filter(([, amount]) => amount > 0);
  return el('section', { class: 'report-income' },
    el('strong', {}, R.income),
    ...(sources.length ? [
      el('div', { class: 'report-income-bar', 'aria-hidden': 'true' }, ...sources.map(([source, amount]) =>
        el('span', { class: 'income-' + source, style: 'flex-grow:' + amount }))),
      el('ul', { class: 'report-income-key' }, ...sources.map(([source, amount]) =>
        el('li', {}, el('span', { class: 'income-' + source, 'aria-hidden': 'true' }),
          R.sources[source] + ' +' + fmt(amount)))),
    ] : []));
}

function reportDamage(ui, report, state) {
  const { el, closeModal, onShowSlot } = ui;
  const buildings = report.damagedBuildings;
  if (!buildings?.length) {
    return el('p', {}, report.strongest != null ? R.mostFrom(TEXT.compass[report.strongest], report.damage)
      : report.troopsLost ? R.untouched : R.noLoss);
  }
  const rows = buildings.map((row) => {
    const parts = [el('span', {}, R.where(buildingName(row.type, row.level, row.path), row.kind, row.direction, row.multipleDirections)),
      el('b', {}, row.ruined ? R.ruined : R.minus(Math.ceil(row.damage)))];
    // By day a tap closes the report and shows the building on the map.
    const shown = state?.phase === 'day' && state.slots[row.slot]?.building?.type === row.type;
    return el('li', {}, ...(shown
      ? [el('button', { class: 'report-row', onclick: () => { closeModal(); onShowSlot(row.slot); } }, ...parts)]
      : parts));
  });
  const extra = rows.slice(2);
  return el('section', { class: 'report-damage' },
    el('h3', {}, report.buildingHitsPartial ? R.damagesPartial : R.damages),
    el('ul', {}, ...rows.slice(0, 2)),
    ...(extra.length ? [el('details', {},
      el('summary', {}, R.moreDamages(extra.length)),
      el('ul', {}, ...extra))] : []));
}

/** The morning (or night) report: three numbers, everything else behind one tap. `ui` = { el, fmt, menuButton, closeModal, onShowSlot, onShowTrail }. */
export function nightReportPanel(ui, report, { advice = '', back = null, state = null } = {}) {
  const { el, menuButton, closeModal } = ui;
  const rows = [
    [R.kills, report.kills],
    [R.troopsLost, report.troopsLost],
    [R.around, report.walkedAround],
    [R.guardShots, report.guardShots],
  ].filter(([, value]) => value > 0);
  const number = (label, value, mood = '') => el('div', {}, el('dd', { class: mood }, value), el('dt', {}, label));
  const lost = report.buildingsLost ?? 0;
  const history = castleHistoryChart(ui, state?.castleHistory);
  const income = reportIncome(ui, report);
  const body = el('div', { class: 'report-body' },
    el('dl', { class: 'report-numbers' },
      ...(report.income ? [number(R.gold, '+' + fmt(report.income), 'good')] : []),
      ...(report.castleMaxHp ? [number(R.keep, TEXT.pct(report.castleHp / report.castleMaxHp), report.castleDamage ? 'bad' : 'good')] : []),
      number(R.lost, fmt(lost), lost ? 'bad' : 'good')),
    ...(advice ? [el('p', {}, advice)] : []),
    ...(report.walkedAround && report.detourAt && state?.phase === 'day' ? [el('button', { class: 'btn wide',
      onclick: () => { closeModal(); ui.onShowTrail(report.detourAt); } }, R.showTrail)] : []),
    el('details', { class: 'report-more' }, el('summary', {}, R.more),
      ...(income ? [income] : []), ...(history ? [history] : []),
      ...(rows.length ? [el('dl', { class: 'night-report' }, ...rows.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, fmt(value))]))] : []),
      reportDamage(ui, report, state),
      ...(report.rebuilt?.count ? [el('p', { class: 'report-safe' }, R.rebuilt(report.rebuilt.count, report.rebuilt.gold))] : [])));
  const title = report.castleHp === 0 ? R.fell(report.night) : R.survived(report.night);
  return el('div', {
    class: 'panel report-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'night-report-title',
  },
    el('header', { class: 'report-header' }, el('h2', { id: 'night-report-title' }, title)),
    body,
    el('footer', { class: 'report-actions' }, menuButton(back ? R.toResult : R.on, back ?? closeModal, true)));
}
