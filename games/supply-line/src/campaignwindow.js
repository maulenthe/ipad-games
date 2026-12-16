// The campaign window (SL-020, SLC-022 Feldzug-Karte): the net of the three chapters, the picked map, difficulty,
// delivery, challenges and start. Moved out of ui.js (Code-Atlas, CEO 08.12.); `host` is the HUD:
// { handlers, openModal, closeModal, panelClass, lockIcon, modifierIcon }.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { drawTechIcon } from './icons.js';
import { drawMapPlan } from './render.js';
import { scorePreview } from './sim/score.js';
import { cardState, countMarks, cardStars, shownMarks, starHead, chapterHeads, chapterLine } from './campaign.js';
import { drawCampaignNet, netNodes, linkLooks, newTracks, supplyTags, supplyColor } from './campaignview.js';
import { modifierRows, challengesAvailable } from './modifiers-ui.js';
import { iconCanvas, fmt, DEC2 } from './ui.js';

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
  if (first === 'switch') drawTechIcon(ctx, 'bigCarts', 16, 16, 28);
  else {
    ctx.beginPath(); ctx.arc(16, 16, 9, 0, Math.PI * 2);
    if (o) { ctx.fillStyle = THEME.brass; ctx.fill(); }
    ctx.lineWidth = 2; ctx.strokeStyle = o ? THEME.brassDark : THEME.muted; ctx.stroke();
  }
  return c;
}

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function openCampaignWindow(host, back, choice = null) {
  const { handlers, openModal, closeModal, panelClass, lockIcon, modifierIcon } = host;
  const openCampaign = (b, c) => openCampaignWindow(host, b, c);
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
