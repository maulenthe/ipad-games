// The end window of a match (openEndWindow): stage band with stars, reasons, tiles, lives chart, spending and the end
// buttons. Moved out of ui.js (Code-Atlas, CEO 08.12.); `host` is the HUD's modal: { modal, openModal, closeModal,
// panelClass, dropToast, lock(on), onMainMenu, openCampaign }.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { drawMapPlan } from './render.js';
import { waveSpec } from './sim/waves.js';
import { endTips, readyTile, mergeIdle, idleResearchText } from './sim/stats.js';
import { victoryRewards } from './campaign.js';
import { endStage } from './endstage.js';
import { shiftName } from './shiftview.js';
import { fmt, formatTime, iconCanvas, stageIcon, shiftSign, idleText, endButtonIds, END_BUTTONS, DEC2 } from './ui.js';

const END_PIC = 40; // the plan on „Weiter“ fits the button height (Clean-Pass, Art 2026-12-03)

function nextButton(n, host) {
  const pic = el('canvas', { class: 'next-pic' });
  drawMapPlan(pic, n.id, END_PIC); // the same plan as in the campaign
  // Clean-Pass (Art 2026-12-03): one line like every end button – idea and challenge stand in the campaign.
  // Sieg-Fahrt (Probe 06.12., CEO-Ja 07.12.): „Weiter“ opens the Feldzug with the next map picked; there the new track
  // grows and the delivery train runs to the new front. Start in the Feldzug bar; ‹ Menü leads to the main menu.
  const go = () => {
    host.lock(false);
    host.closeModal();
    host.openCampaign(() => { host.closeModal(); host.onMainMenu(); }, { pick: n.id, diff: n.difficulty, ride: true, from: n.from });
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

export function openEndWindow(m, opts, host) {
  // QA 06.12. (Salzküste W17): a toast of the match (e.g. „★ Leben-Stern verloren“) says nothing new after the end –
  // it neither lies over the end window nor comes back over the main menu.
  host.dropToast();
  const tile = (label, value, sub = '', none = false) => el('div', { class: `end-tile${none ? ' none' : ''}` }, el('b', {}, value), el('span', {}, label),
    sub ? el('span', { class: 'sub' }, sub) : '');
  // QA-Spaß 13.12. (Brand-Schild): bar and % = share of the damage (m.towers sorted by it), the number = enemies defeated
  const maxShare = Math.max(1, ...m.towers.map((x) => x.share));
  const towerRows = m.towers.length
    ? m.towers.map((x) => el('div', { class: 'end-row' }, iconCanvas(x.type, 28), el('span', { class: 'name' }, x.name),
      el('div', { class: 'bar' }, el('i', { style: `width:${Math.max(3, Math.round((100 * x.share) / maxShare))}%` })),
      el('b', {}, t('{n} · {p} % Schaden', { n: fmt(x.kills), p: x.share }))))
    : [el('p', { class: 'muted' }, m.noTowers ? CONFIG.stats.noTowerKillsText : CONFIG.stats.noKillsText)];
  let bestLine = null;
  if (m.best) {
    const paths = CONFIG.buildings[m.best.type].paths ?? [];
    const ups = m.best.ups.map((n, i) => (n > 0 ? `${paths[i]?.name} ${n}` : null)).filter(Boolean).join(' · ');
    bestLine = el('p', { class: 'end-best' }, el('span', {}, t('Bester Turm ')), el('b', {}, t('{name}: {n} Gegner', { name: m.best.name, n: fmt(m.best.kills) })),
      ups ? el('span', {}, ` (${ups})`) : '');
  }
  // QA 06.12. (Probe „Säure frisst Panzer“): the acid's work for the other towers – it never shows in the kills.
  // Probe „Säure zersetzt“ (12.12.): there every etched enemy counts, not only the armoured ones.
  const etchLine = m.etch ? el('p', { class: 'end-best end-etch' }, el('span', {}, m.etch.vuln ? t('Säure zersetzte ') : t('Säure öffnete ')),
    el('b', {}, m.etch.vuln ? t('{n} Gegner (+{v} %)', { n: fmt(m.etch.foes), v: m.etch.vuln }) : t('{n} Panzer (−{a})', { n: fmt(m.etch.foes), a: m.etch.armor })),
    el('span', {}, t(' · +{d} Schaden der anderen Türme · {k} davon besiegt', { d: fmt(m.etch.dmg), k: fmt(m.etch.kills) }))) : '';
  // Probe „Feuer am Osttor“: the fire that caught the boss brood – the first line of the column, not „Flamme 2 %“.
  const broodLine = m.broodBurn ? el('p', { class: 'end-best end-etch' }, el('b', {}, t('🔥 {n} Brut verbrannt', { n: fmt(m.broodBurn.n) })),
    el('span', {}, t(' · bis zu {l} ♥ gerettet', { l: fmt(m.broodBurn.lives) }))) : '';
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
  const rewards = S ? victoryRewards(opts.unlocked ?? [], opts.next?.name ?? null) : null;
  const later = (node) => { node.classList.add('later'); return node; };
  const sum = S ? (S.total > S.prev ? t('Sterne auf dieser Karte: {a} → {b}', { a: S.prev, b: S.total }) : S.total >= 3 ? t('Alle Sterne geholt.') : t('Sterne auf dieser Karte: {n} von 3', { n: S.total })) : '';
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
      // SLC-003: the points of the match (waves × factor + lives) – the same number for record and end screen.
      opts.score ? el('span', { class: 'stage-points' }, el('b', {}, fmt(opts.score.points)), ` ${t('Punkte')}`,
        opts.score.factor > 1 ? el('span', { class: 'factor' }, ` · ${t('Erschwernisse ×{f}', { f: DEC2.format(opts.score.factor) })}`) : '',
        // SLC-003.2 (H3): a new record snaps in after the stars like a stamp; otherwise the record stands small behind.
        opts.score.isNew ? el('span', { class: 'rec-stamp', style: `--d:${st.after.toFixed(2)}s` }, t('★ Neuer Rekord'),
          el('small', {}, t('vorher {n}', { n: fmt(opts.score.best) })))
          : opts.score.best !== null ? el('span', { class: 'factor' }, ` · ${t('Rekord {n}', { n: fmt(opts.score.best) })}`) : '') : ''),
    st.slots.length ? el('div', { class: 'stage-stars' }, el('div', { class: 'slots' }, ...st.slots.map(slot))) : '');
  // Below the stage: the reason of a tapped star, record, maps set free and the step to Normal (fade in with the report).
  const extras = [
    // A map the button „Weiter“ already names gets no own sign.
    ...(rewards?.unlocked ?? []).map((n) => el('span', { class: 'badge new' }, t('Neue Karte frei: {name}', { name: n }))),
    // CEO/QA 2026-12-04: after the first victory on Leicht the next map runs on Normal – the change in numbers.
    opts.next?.change ? later(el('span', { class: 'level-change' }, opts.next.change)) : null,
  ].filter(Boolean);
  const camp = extras.length ? el('div', { class: 'stage-extra' }, ...extras) : '';
  // SL-024 part 2: why the front broke, with a button to the spot on the map.
  // QA 2026-11-30: one main reason with the icon of the building to build, no contradicting tips.
  // Clean-Pass (QA 2026-12-03): the same step as the gold line → one line in the box, no own gold line.
  const merged = mergeIdle(!m.won ? opts.breach : null, m.idle);
  // QA 2026-12-03 (Rostfluss W12): unused FP for a node are a reason too – the advice names the research first.
  const fpLine = m.idleFp ? idleResearchText(m.idleFp) : '';
  const br = opts.breach && !m.won ? el('div', { class: 'end-breach' },
    opts.breach.icon ? stageIcon(opts.breach.icon, 40) : '', // QA 15.12.: a boss or air enemy draws its own shape
    // QA 15.12. (Gletscher W20): the step against the breach first, unused FP after it in an own line.
    el('div', {}, el('b', {}, opts.breach.title), merged.text ? el('p', {}, merged.text) : '', fpLine ? el('p', { class: 'end-fp' }, fpLine) : ''),
    el('button', { class: 'btn', onclick: () => { host.closeModal(); opts.onLook(); } }, t('Auf der Karte zeigen'))) : '';
  host.openModal(
    stage,
    reason,
    camp,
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
      el('section', {}, broodLine, ...(m.towers.length === 1 ? [] : [el('h3', {}, t('Besiegt von')), ...towerRows]), bestLine ?? '', etchLine,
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
      look: () => el('button', { class: 'btn', onclick: () => { host.closeModal(); opts.onLook(); } }, END_BUTTONS.look),
      menu: () => el('button', { class: `btn menu${opts.onRetry || opts.next ? '' : ' primary'}`, onclick: () => { host.lock(false); host.closeModal(); host.onMainMenu(); } }, END_BUTTONS.menu),
      retry: () => el('button', { class: 'btn primary retry', onclick: () => { host.lock(false); host.closeModal(); opts.onRetry(); } }, END_BUTTONS.retry),
      endless: () => el('button', { class: 'btn endless', onclick: () => { host.closeModal(); opts.onEndless(); } }, END_BUTTONS.endless),
      // Spielgefühl: a won map with open stars – play it again with the open star as the goal.
      replay: () => el('button', { class: 'btn replay', onclick: () => { host.lock(false); host.closeModal(); opts.replay.start(); } }, END_BUTTONS.retry),
      next: () => nextButton(opts.next, host),
    })[id]())),
  );
  host.panelClass('wide', 'end');
  // ART H3.2: the report fades in after the stars; a tap anywhere in the window skips the sequence.
  const panel = host.modal.firstChild;
  panel.style.setProperty('--after', `${st.after}s`);
  panel.addEventListener('pointerdown', () => panel.classList.add('skip'), { once: true });
  host.lock(true);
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
export function livesChart(history, total, startLives, waves, won = false) {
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
