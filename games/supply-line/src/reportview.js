// Wave report contents: the numbers of the last wave, the bar chart and the home chip (moved from ui.js, Code-Umbau Scheibe 13).
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { iconCanvas, goodIcon, fmt, idleText } from './uiparts.js';

/** m: wave report model (sim/stats.js). onAlertTap(id): „Zeigen ›“ at the tower that stood empty longest. Returns the report nodes. */
export function reportParts(m, onAlertTap) {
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
  // QA-Spaß 09.12.: the rule of the homes stands in the report (the chip shows the way to the next one).
  if (m.home) parts.push(el('div', { class: 'rp-home' }, t('⌂ Alle {k} Wellen ohne Verlust zieht eine Familie in ein Haus nahe dem HQ.', { k: m.home.every })));
  if (m.top) parts.push(el('div', { class: 'rp-top' }, iconCanvas(m.top.type, 26), el('span', {}, t('Bester Turm: '), el('b', {}, m.topName), t(' · {n} besiegt', { n: m.top.kills }))));
  parts.push(reportChart(m.series, m.total));
  // Spielgefühl: the bottleneck has a place – „Zeigen ›“ selects the tower that stood empty longest.
  // Clean-Pass 2026-12-03 (QA Kupferschlucht W8): the report names the cause only. The step for the next wave
  // stands once, in the wave preview.
  if (m.short && m.dryText && m.dry) {
    parts.push(el('div', { class: 'rp-tip rp-dry' },
      el('span', {}, t('Engpass: {what}.', { what: m.dryText })),
      el('button', { class: 'rp-go', onclick: () => onAlertTap(m.dry.id) }, t('Zeigen ›'))));
  } else if (m.short) {
    parts.push(el('div', { class: 'rp-tip' }, t('Engpass: Deine Türme hatten nur {n} % der Zeit Munition.', { n: m.supply })));
  }
  else if (m.lost && m.idle) parts.push(el('div', { class: 'rp-tip idle' }, `${idleText(m.idle)} ${m.idle.limited ? t('So hältst du die Herausforderung.') : t('Baue Türme am Pfad oder baue Türme aus.')}`));
  else if (m.lost) parts.push(el('div', { class: 'rp-tip' }, t('Türme zu schwach: Deine Türme hatten Munition, aber Gegner kamen durch. Baue einen weiteren Turm am Pfad oder baue einen Turm aus.')));
  return parts;
}

/** QA-Spaß 09.12.: „ · ⌂ 2 · nächstes Haus in 1 Welle“ (or „ · ⌂ neu bewohnt“) after a held wave; '' without homes. */
export function homeChip(h) {
  if (!h) return '';
  if (h.fresh) return t(' · ⌂ neu bewohnt');
  return h.next === 1 ? t(' · ⌂ {n} · nächstes Haus in 1 Welle', { n: h.n }) : t(' · ⌂ {n} · nächstes Haus in {k} Wellen', { n: h.n, k: h.next });
}

/** Bars: gold earned per wave (the last wave in gold), a red mark on waves that cost lives; empty slots for the waves to come. */
export function reportChart(series, total = series.length) {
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
