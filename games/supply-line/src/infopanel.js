// Info panel (DOM): the card of the selected building – head, ammo, details, upgrades, depot/HQ and factory parts.
// Code-Umbau (CEO 08.12., Code-Atlas): moved out of ui.js; ui.js keeps the element and calls setInfo each frame.
// Rebuilt only when its structure changes; values are patched in place so that buttons survive the per-frame updates.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { hasIcon } from './icons.js';
import { stripCss } from './hallview.js';
import { fmt, costParts, iconCanvas, chainView, pathLayout, goodIcon, upgradeTree, demolishIcon, upChainRow, deltaList, DEC,
  TOWER_HEAD_LINES, DETAILS_LABEL } from './ui.js';
import { mainDeltaRow } from './uiparts.js';

/**
 * info = the panel element (ui.js places it); host = { handlers, syncMini, tuckReport }.
 * Returns { setInfo(model), updateMore() }.
 */
export function createInfoPanel(info, host) {
  const { handlers } = host;
  let infoStruct = '';
  // QA-SOFORT 14.12. (Salzküste: one tap spent 900 of 1.082 gold): „für alle“ over CONFIG.panel.allConfirm gold asks for a
  // second tap within allConfirmMs. key: tower id | path of the armed button; survives a panel rebuild.
  const allArm = { key: '', until: 0, cost: 0 };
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
    // Depot store (Gesellschafter 07.12.): a bar and „8 / 12“ per ammo good, one sentence what the store does.
    let store = null;
    if (v.store) {
      refs.sfill = el('i', {});
      refs.srows = el('span', { class: 'store-rows' });
      // HQ-Lager im gleichen Bild (Paket C): the HQ store has no switch; its raw goods follow as plain numbers
      refs.sbtn = v.store.button ? el('button', { class: 'btn store-btn', onclick: () => handlers.onStore(id, refs.sbtn.dataset.on !== '1') }) : null;
      refs.sraw = v.store.raw ? el('span', { class: 'store-rows raw' }) : null;
      refs.stip = el('div', { class: 'load-tip' });
      store = refs.sraw // HQ: up to 6 ammo goods – the rows go under the bar instead of beside it
        ? el('div', { class: 'loadbar depot-store hq' },
          el('div', { class: 'load-top' }, el('span', { class: 'lk' }, v.store.label), el('div', { class: 'load-track' }, refs.sfill)),
          refs.srows, refs.sraw, refs.stip)
        : el('div', { class: 'loadbar depot-store' },
          el('div', { class: 'load-top' }, el('span', { class: 'lk' }, v.store.label), el('div', { class: 'load-track' }, refs.sfill), refs.srows),
          refs.stip, refs.sbtn);
    }
    const tree = upgradeTree({ name: v.pathName, level: v.nodes.filter((n) => n.state === 'done').length, nodes: v.nodes }, 0);
    const rowsOf = (next) => next.rows.map((r) => el('div', { class: 'dmain up' },
      el('span', { class: 'dlabel' }, ...(hasIcon(r.key) ? [goodIcon(r.key, 16)] : []), r.label),
      // a value that stays (Arsenal: radius) shows once, without arrow and green
      el('span', { class: 'dval' }, ...(r.from === r.to ? [el('b', { class: 'same' }, DEC.format(r.to))] : [el('s', {}, DEC.format(r.from)), ' → ', el('b', r.worse ? { class: 'worse' } : {}, DEC.format(r.to))]), el('small', {}, ` ${r.unit}`))));
    let card;
    if (v.ways) {
      // Probe „Depot mit Weiche“: two ways side by side like the two paths of a tower; the choice holds for good.
      refs.ways = v.ways.map((w, i) => {
        const cost = el('span', { class: 'cost' });
        const btn = el('button', { class: 'btn wide upgrade', onclick: () => handlers.onUpgrade(id, i) }, el('span', {}, w.next.name), cost);
        return { cost, btn };
      });
      card = el('div', { class: 'paths depot-ways' }, ...v.ways.map((w, i) => el('div', { class: 'path depot' },
        el('div', { class: 'path-head' }, el('b', {}, `${w.icon} ${w.name}`)), el('p', { class: 'muted small' }, w.desc),
        // QA-Spaß 09.12.: what this way brings here and now; the mark matches the map (new land green, Zeughaus gold ring)
        el('p', { class: `way-gain ${w.gain?.kind ?? 'none'}` }, w.gain?.text ?? ''),
        refs.ways[i].btn, el('div', { class: 'deltas' }, ...rowsOf(w.next)))));
    } else if (v.next) {
      refs.cost = el('span', { class: 'cost' });
      refs.btn = el('button', { class: 'btn wide upgrade', onclick: () => handlers.onUpgrade(id) }, el('span', {}, v.next.name), refs.cost);
      card = el('div', { class: 'paths one' }, el('div', { class: 'path wide depot' },
        el('div', { class: 'path-head' }, el('b', {}, v.pathName)), tree, refs.btn, el('div', { class: 'deltas' }, ...rowsOf(v.next)),
        v.next.effect ? el('p', { class: 'muted small' }, v.next.effect) : ''));
    } else {
      card = el('div', { class: 'paths one' }, el('div', { class: 'path done' },
        el('div', { class: 'path-head' }, el('b', {}, v.pathName)), tree, el('div', { class: 'muted small' }, v.doneText)));
    }
    patchDepot(refs, v);
    return { load, store, card, ...refs };
  }
  function patchDepot(r, v) {
    if (r.sfill && v.store) {
      r.sfill.style.width = `${(v.store.share * 100).toFixed(1)}%`;
      const tip = v.store.note || v.store.tip;
      if (r.stip.textContent !== tip) r.stip.textContent = tip;
      if (r.sbtn && r.sbtn.textContent !== v.store.button) { r.sbtn.textContent = v.store.button; r.sbtn.dataset.on = v.store.on ? '1' : ''; r.sbtn.classList.toggle('active', v.store.on); }
      for (const [box, rows] of [[r.srows, v.store.rows], [r.sraw, v.store.raw]]) {
        const key = box && rows.map((x) => `${x.good} ${x.text}`).join();
        if (box && box.dataset.t !== key) {
          box.dataset.t = key;
          box.replaceChildren(...rows.map((x) => el('b', {}, goodIcon(x.good, 16), x.text)));
        }
      }
    }
    if (r.fill && v.load) {
      r.fill.style.width = `${(v.load.share * 100).toFixed(1)}%`;
      if (r.word.textContent !== v.load.word) r.word.textContent = v.load.word;
      r.load.dataset.tone = v.load.tone;
      if (r.tip.textContent !== v.load.tip) r.tip.textContent = v.load.tip;
      r.tip.classList.toggle('hidden', !v.load.tip);
    }
    if (r.cost && v.next) patchPrice(r.cost, r.btn, v.next);
    if (r.ways && v.ways) v.ways.forEach((w, i) => patchPrice(r.ways[i].cost, r.ways[i].btn, w.next));
  }
  function patchPrice(cost, btn, next) {
    if (cost.dataset.t === next.price) return;
    cost.dataset.t = next.price;
    const cp = costParts(next.price);
    cost.replaceChildren(...(cp.why ? [el('span', { class: 'why-t' }, cp.why)] : []), el('b', {}, cp.price));
    cost.classList.toggle('why', !!cp.why);
    cost.classList.toggle('short', cp.warn);
    btn.classList.toggle('locked', !next.ok);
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
      if (infoStruct) { info.classList.add('hidden'); infoStruct = ''; infoRefs = null; host.syncMini(); }
      return;
    }
    // The lock text ("fehlen 12 Gold") changes with every kill: it is patched in place, not part of the structure.
    // Depot/HQ: load, price and „ok“ change all the time – they are patched in place like the lock text.
    const up = model.upgrade && { nodes: model.upgrade.nodes, next: model.upgrade.next && { name: model.upgrade.next.name, rows: model.upgrade.next.rows, effect: model.upgrade.next.effect },
      done: model.upgrade.doneText, load: !!model.upgrade.load, head: model.upgrade.pathName, ways: model.upgrade.ways?.map((w) => [w.name, w.next.rows, w.gain?.text]), store: model.upgrade.store && [model.upgrade.store.note, model.upgrade.store.rows.length, model.upgrade.store.raw?.length] };
    const struct = JSON.stringify([model.id, model.type, model.name, model.lines.map((l) => [l[0], l[2], l[3]]), model.refund, model.tower, up, model.paths, model.lab, model.hall, model.gap, model.steer,
      model.factory && [model.factory.ins.map((x) => x.good), model.factory.outs.map((x) => x.good)]],
      (k, v) => (k === 'lock' || k === 'finale' ? undefined : v));
    if (struct !== infoStruct) {
      infoStruct = struct;
      const status = el('div', { class: 'status' });
      let costs = null;
      let allCosts = null;
      let allBars = null; // QA-Spaß 14.12.: the Wirkung bar of each card, „nur mit Bolzen“ when the finale lacks ammo
      const values = model.lines.map(() => el('b', {}));
      // QA 2026-11-30: status under the name, combat values as tiles – so „Abreißen“ fits at 1180×820.
      const lineEls = [];
      const tiles = [];
      // UX-Pass U3: no advice box in the panel – the own state stands above, „Zeigen ›“ leads to the place of the cause
      // (the wave preview names it once). Shown for a tower without ammo or with little.
      const panelWarn = el('button', { class: 'btn pshow hidden', onclick: () => handlers.onShowCause?.() }, t('Ursache zeigen ›'));
      const detailLines = [];
      const detailTiles = [];
      const words = [];
      model.lines.forEach(([k, , goods, kind], i) => {
        const icons = (goods ?? []).map((g) => goodIcon(g, kind === 'stat' ? 15 : 18));
        // HUD-Entwurf (CEO 09.12.): „Munition · Bolzen“, „8 / 20 knapp“ and a bar under both (`.line.ammo`).
        if (kind === 'ammo') words[i] = el('em', { class: 'aword' });
        const node = kind === 'stat'
          ? el('div', { class: 'stat' }, el('span', { class: 'lk' }, ...icons, k), values[i])
          : kind === 'ammo'
            ? el('div', { class: 'line ammo' }, el('span', { class: 'lk' }, ...icons, `${k} · ${CONFIG.goods[goods[0]].name}`), el('span', { class: 'aval' }, values[i], words[i]))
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
        // QA-Spaß 10.12.: one line compares both paths against the boss (bossCompare in infomodel.js).
        const cmp = model.bossCmp;
        // The label spans both columns, each path's gain stands above its card (same grid as .paths).
        // QA-Spaß 12.12.: three rows – path names, now (the number on the card, against the next wave), the boss in its
        // wave or the finale (the last wave of the map).
        if (cmp) parts.push(el('div', { class: 'bosscmp' }, el('span', {}), ...cmp.items.map((it) => el('span', { class: 'cmp-name' }, it.name)),
          el('span', {}, cmp.nowLabel), ...cmp.items.map((it) => el('b', { class: it.nowBest ? 'up' : '' }, it.now)),
          el('span', {}, cmp.label), ...cmp.items.map((it) => el('b', { class: it.best ? 'up' : '' }, it.pct))));
        // QA 2026-12-02: one path at its top tier shrinks to a strip, the open path takes the full width
        // (button and chain left, effect right), so price and chain demand fit at 1180×820 in every tier.
        const layout = pathLayout(model.paths);
        // U5 (Ruhe im Bild): per path only button with price, headline and Wirkung. Other values and the
        // chain demand of the upgrade wait behind „Details“ (class `brief` hides them).
        const row = el('div', { class: `paths${layout.one ? ' one' : ''}${model.tower && !detailsOpen ? ' brief' : ''}` });
        parts.push(row);
        model.paths.forEach((p, i) => {
          // CEO 06.12.: a strip with the Meisterstück (4 nodes) has no room for „Höchste Stufe“ in one line (`deep`).
          // HUD-Entwurf (CEO 09.12.): card = name with its tier → next tier name → before → after → Wirkung → button
          // with the price only (the tier name is no longer on the button).
          const box = el('div', { class: `path${layout.done[i] ? ` done${p.nodes.length > 3 ? ' deep' : ''}` : layout.wide[i] ? ' wide' : ''}` },
            el('div', { class: 'path-head' }, el('b', {}, p.name), upgradeTree(p, i)));
          if (p.next) {
            // POLISH (QA 12.12., „Pierce“ twice): the tier name stays out when the value row below has the same word
            const same = p.delta && mainDeltaRow(p.delta.rows)?.label.toLowerCase() === p.next.name.toLowerCase();
            box.append(el('div', { class: 'psub' }, same ? '' : p.next.name));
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
            const noteEl = (p.note || longText) ? el('div', { class: 'muted small' }, p.note || p.next.desc) : null;
            // QA-Spaß 09.12.: the boss line shares the note slot (the subgrid has 8 rows).
            const bossEl = p.boss ? el('div', { class: `bosshit ${p.boss.up ? 'up' : 'down'}` }, p.boss.text) : null;
            box.append(bossEl ? el('div', {}, bossEl, ...(noteEl ? [noteEl] : [])) : noteEl ?? el('div', { class: 'dslot note' }));
            box.append(el('button', {
              class: `btn wide upgrade${p.state === 'ok' ? '' : ' locked'}`,
              'aria-label': `${p.name}: ${p.next.name}`,
              onclick: () => handlers.onTowerUpgrade(id, i),
            }, costs[i] = el('span', { class: 'cost' })));
          } else {
            box.append(el('div', { class: 'muted small' }, layout.done[i] && p.state !== 'max' ? CONFIG.panel.doneNote : p.note)); // POLISH (QA 09.12.): „Sperrfeuer ✓ · höchste Stufe“
          }
          row.append(box);
        });
        // QA-Spaß 13.12. („Präzision ×24 – Klickorgie“): one tap upgrades every tower of this type at the same stage.
        // Each button stands under its card; the price refreshes with the gold (allCosts).
        allCosts = model.paths.map(() => null);
        allBars = [...row.children].map((box) => box.querySelector('.dbar'));
        if (model.paths.some((p) => p.all)) {
          parts.push(el('div', { class: `paths-all${layout.one ? ' one' : ''}` }, ...model.paths.map((p, i) => (p.all
            ? el('button', { class: 'btn upall', onclick: () => {
              const key = `${id}|${i}`;
              const a = infoRefs.allModel?.[i];
              if (a && !a.short && a.cost >= CONFIG.panel.allConfirm && !(allArm.key === key && allArm.until > performance.now())) {
                Object.assign(allArm, { key, until: performance.now() + CONFIG.panel.allConfirmMs });
                patchAll();
                return;
              }
              allArm.key = '';
              handlers.onTowerUpgrade(id, i, true);
            } }, allCosts[i] = el('span', {}), el('span', { class: 'upall-fin' }))
            : layout.done[i] ? null : el('span', {}))).filter(Boolean)));
        }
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
        if (depot.store) parts.splice(confirm ? 2 : 1, 0, depot.store);
        if (depot.load) parts.splice(confirm ? 2 : 1, 0, depot.load);
        parts.push(el('div', { class: 'ctl-label' }, t('Ausbau')), depot.card);
      }
      info.replaceChildren(...parts);
      infoRefs = { status, values, words, costs, allCosts, allBars, panelWarn, warnKey: '', depot, factory };
      if (info.classList.contains('hidden')) host.tuckReport(); // one card at a time
      info.classList.remove('hidden');
      host.syncMini();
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
    model.lines.forEach(([, v, , , bar, word], i) => {
      if (infoRefs.values[i].textContent !== v) infoRefs.values[i].textContent = v;
      const line = infoRefs.values[i].closest('.line, .stat');
      if (bar !== undefined) line.style.setProperty('--p', String(bar)); // SL-053 rank progress, ammo share
      if (word && infoRefs.words[i]) {
        if (infoRefs.words[i].textContent !== word.word) infoRefs.words[i].textContent = word.word;
        line.dataset.tone = word.tone;
      }
    });
    if (infoRefs.depot) patchDepot(infoRefs.depot, model.upgrade);
    if (infoRefs.factory) patchFactory(infoRefs.factory, model.factory);
    // QA 14.12.: works, depots and the HQ have no tower paths (paths: null).
    infoRefs.allModel = model.paths?.map((p) => p.all) ?? [];
    infoRefs.allName = model.paths?.map((p) => p.name) ?? [];
    infoRefs.allId = model.id;
    patchAll();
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
  /** „{path} für alle {n} · {gold} Gold“, or the second-tap question while armed, and the finale verdict below it. */
  function patchAll() {
    infoRefs.allCosts?.forEach((c, i) => {
      if (!c) return;
      const a = infoRefs.allModel?.[i];
      const armed = a && allArm.key === `${infoRefs.allId}|${i}` && allArm.until > performance.now();
      const txt = !a ? '' : armed ? t('{gold} Gold ausgeben? Tippe noch einmal', { gold: fmt(a.cost) })
        // QA-Spaß 14.12.: with gold for some, the button buys those („Präzision für 10 von 15 · 600 Gold“)
        : a.k && a.k < a.n ? t('{path} für {k} von {n} · {gold} Gold', { path: infoRefs.allName[i], k: a.k, n: a.n, gold: fmt(a.cost) })
          : t('{path} für alle {n} · {gold} Gold', { path: infoRefs.allName[i], n: a.n, gold: fmt(a.cost) });
      if (c.dataset.t !== txt) { c.dataset.t = txt; c.textContent = txt; }
      const btn = c.parentElement;
      btn.classList.toggle('short', !!a?.short);
      btn.classList.toggle('armed', !!armed);
      const fin = btn.querySelector('.upall-fin');
      const f = a?.finale;
      const ft = f?.text ?? '';
      if (fin.textContent !== ft) fin.textContent = ft;
      fin.dataset.tone = f ? (f.won ? 'ok' : 'low') : '';
      // QA-Spaß 14.12.: the card's „+106 %“ counts with full ammo – when the finale lacks that ammo, the bar says so.
      const bar = infoRefs.allBars?.[i];
      const label = bar?.querySelector('.dbar-top > span');
      if (!label) return;
      const dry = f && !f.won ? f.dry : null;
      bar.classList.toggle('dry', !!dry);
      const lt = dry ? t('nur mit {good}', { good: dry }) : t('Wirkung');
      if (label.textContent !== lt) label.textContent = lt;
    });
  }
  return { setInfo, updateMore };
}
