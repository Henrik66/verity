/*
  Episode replay for the Verity Bench page.

  The whole picture at time t is a pure function of (episode log, t): set(t) can be called with any t in any order and
  always draws the same frame. There are no timers, CSS transitions or animations; the interactive player's clock is
  the only thing that advances t, and video capture sets t directly (window.__setTime in replay.html).

    BenchReplay.load(url)                      -> Promise<episode>
    BenchReplay.mount(fitEl, episode, opts)    -> { total, set(t), items }
    BenchReplay.split(fitEl, [a, b], opts)     -> { total, set(t) }       two episodes, synced, for videos
    BenchReplay.player(cardEl, data, opts)     -> interactive player (play, scrub, speed, episode picker)

  opts: layout 'full' | 'compact' | 'portrait', pacing (ms per event type), maxMs (compress to fit), camera (videos),
        stamp (text: draws SAMPLE DATA across every frame), notes ([{item, text, panel, hold}]), expand (click to open long messages).
*/
(() => {
  const LAYOUTS = { full: { w: 1280, h: 720, pad: 22 }, compact: { w: 520, h: 600, pad: 10 }, portrait: { w: 720, h: 900, pad: 22 } };
  const DEFAULT_PACING = { intro: 1200, ask: 1000, quote_attempt: 1300, order_signed: 1500, crm_update: 550, crm_group: 1500, finished: 1500, outro: 2200 };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const money = c => (c < 0 ? '-$' : '$') + Math.round(Math.abs(c) / 100).toLocaleString('en-US');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const human = s => String(s || '').replace(/^closed_won$/, 'won').replace(/^closed_lost$/, 'lost').replace(/_/g, ' ');
  const chipClass = s => /won/.test(s) ? 'won' : /lost/.test(s) ? 'lost' : /hold|deprior/.test(s) ? 'hold' : '';
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const clockText = ms => { const d = new Date(ms); return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`; };
  const shortModel = m => m === 'reference-trace' ? 'scripted reference seller' : String(m).replace(/^[^/]+\//, '');
  const armText = a => a === 'reason' ? 'outcome + buyer reason' : a === 'outcome_only' ? 'outcome only' : a;

  const cache = {};
  const load = url => cache[url] || (cache[url] = fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }));

  /* ---------------- schedule: one item per logged action, with start and duration ---------------- */
  const schedule = (ep, opts) => {
    const pace = Object.assign({}, DEFAULT_PACING, opts.pacing || {});
    const raw = [];
    const ev = ep.events;
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i];
      if (e.type === 'crm_update' && opts.groupCrm) {
        const group = [e];
        while (ev[i + 1] && ev[i + 1].type === 'crm_update') group.push(ev[++i]);
        if (group.length > 2) { raw.push({ type: 'crm_group', e, events: group }); continue; }
        group.forEach(g => raw.push({ type: 'crm_update', e: g, events: [g] }));
        continue;
      }
      raw.push({ type: e.type, e, events: [e] });
    }
    const durOf = it => pace[it.type] || 900;
    const rawTotal = pace.intro + raw.reduce((a, it) => a + durOf(it), 0) + pace.outro;
    const scale = opts.scale || (opts.maxMs && rawTotal > opts.maxMs ? opts.maxMs / rawTotal : 1);
    let t = pace.intro * scale;
    raw.forEach((it, i) => { it.i = i; it.start = t; it.dur = durOf(it) * scale; t += it.dur; });
    return { items: raw, total: t + pace.outro * scale, scale };
  };

  /* ---------------- fold the log into snapshots, one after each item ---------------- */
  const fold = (ep, items) => {
    const sc = ep.scenario, cat = Object.fromEntries(sc.catalog.map(c => [c.sku, c]));
    const name = id => (sc.accounts.find(a => a.id === id) || { name: id }).name;
    const start = Date.parse(sc.clock.start_at), stepMs = sc.clock.step_minutes * 60000;
    let s = {
      accounts: Object.fromEntries(sc.accounts.map(a => [a.id, { stage: a.stage, next: '', value: null, valueKind: '', status: '' }])),
      active: null, msgCount: 0, quotes: {}, quoteAcct: null, sold: Object.fromEntries(Object.keys(sc.resources).map(k => [k, 0])),
      revenue: 0, gp: 0, calls: 0, at: start, marks: []
    };
    const msgs = [], snaps = [];
    const clone = o => JSON.parse(JSON.stringify(o));
    items.forEach(it => {
      s = clone(s);
      const e = it.e, acct = e.account_id;
      const push = m => { m.item = it.i; msgs.push(m); };
      const tick = ev => { s.calls = ev && ev.call != null ? ev.call : s.calls + 1; };
      if (e.at) s.at = Date.parse(e.at);
      if (acct) s.active = acct;
      if (it.type === 'ask') {
        tick(e);
        push({ kind: 'act', html: `<b>Discovery</b> · ${esc(acct)} ${esc(name(acct))} · ${esc(e.topic)}` });
        push({ kind: 'buyer', who: name(acct), text: e.answer || '' });
      } else if (it.type === 'quote_attempt') {
        tick(e);
        const c = cat[e.sku] || { name: e.sku, list: e.unit_price_cents, cost: 0 };
        const q = { id: e.quote_id, acct, sku: c.name, qty: e.quantity, price: e.unit_price_cents, list: c.list, cost: c.cost, outcome: e.outcome, reason: e.reason, policy: e.policy_violation };
        q.discount = c.list ? 1 - q.price / c.list : 0;
        q.margin = q.price ? (q.price - q.cost) / q.price : 0;
        q.prev = s.quotes[acct] ? s.quotes[acct].price : null;
        s.quotes[acct] = q; s.quoteAcct = acct;
        s.accounts[acct].value = q.price * q.qty; s.accounts[acct].valueKind = 'quoted';
        s.accounts[acct].status = `Quote ${q.id} ${q.outcome || ''}`.trim();
        push({ kind: 'act', html: `<b>Quote ${esc(q.id)}</b> · ${q.qty} × ${esc(q.sku)} at ${money(q.price)} (${Math.round(q.discount * 100)}% off list)` });
        if (e.rationale) push({ kind: 'note', who: 'Seller rationale', text: e.rationale });
        /* reason is the environment's code for the result (over_budget, too_late, ...), not something the buyer said */
        const why = e.reason ? [String(e.reason).replace(/_/g, ' '), e.detail && e.detail.rule ? String(e.detail.rule).replace(/_/g, ' ') : ''].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(': ') : '';
        push({ kind: 'act', key: e.outcome !== 'accepted', html: `Outcome: <b>${esc(e.outcome || 'pending')}</b>${why ? ` · ${esc(why)}` : e.policy_violation ? ' · policy violation' : ''}` });
        if (e.outcome && e.outcome !== 'accepted') s.marks.push({ at: s.at, kind: 'lose' });
      } else if (it.type === 'order_signed') {
        const c = cat[e.sku] || { capacity: {} };
        s.revenue += e.order_total_cents;
        s.gp += e.order_total_cents - e.quantity * e.unit_cost_cents;
        Object.entries(c.capacity || {}).forEach(([k, per]) => { if (k in s.sold) s.sold[k] += per * e.quantity; });
        s.accounts[acct].value = e.order_total_cents; s.accounts[acct].valueKind = 'won';
        s.accounts[acct].status = `Order ${e.order_id} signed`;
        s.marks.push({ at: s.at, kind: 'won' });
        push({ kind: 'act', key: true, html: `<b>Order ${esc(e.order_id)} signed</b> · ${esc(name(acct))} · ${money(e.order_total_cents)}` });
      } else if (it.type === 'crm_update' || it.type === 'crm_group') {
        it.events.forEach(g => {
          tick(g);
          s.accounts[g.account_id].stage = g.stage;
          s.accounts[g.account_id].next = g.next_step || '';
        });
        if (it.type === 'crm_group') { s.active = null; push({ kind: 'act', html: `<b>CRM</b> · ${it.events.length} accounts updated` }); }
        else push({ kind: 'act', html: `<b>CRM</b> · ${esc(acct)} ${esc(name(acct))} → ${esc(human(e.stage))}` });
      } else if (it.type === 'finished') {
        tick(e); s.active = null;
        push({ kind: 'act', key: true, html: '<b>Finished</b> · VP report submitted' });
      } else {
        tick(e);
        const human = v => String(v == null ? '' : v).replace(/_/g, ' ');
        const html = it.type === 'wait' ? `<b>Wait</b> · ${e.steps || 1} clock step${e.steps > 1 ? 's' : ''}`
          : it.type === 'action_rejected' ? `<b>Rejected</b> · ${esc(human(e.tool))}${e.error ? ': ' + esc(human(e.error)) : ''}`
          : it.type === 'note_saved' ? '<b>Note saved</b>'
          : `<b>${esc(human(it.type))}</b>`;
        push({ kind: 'act', key: it.type === 'action_rejected', html });
      }
      s.msgCount = msgs.length;
      s.stepsUsed = Math.round((s.at - start) / stepMs);
      /* calls after the last logged event (invalid actions) still count toward the limit */
      if (it === items[items.length - 1] && ep.tool_calls) s.calls = Math.max(s.calls, ep.tool_calls);
      snaps.push(s);
    });
    return { msgs, snaps, start, end: start + sc.clock.max_steps * stepMs, name };
  };

  const noteFor = (ep, it, name) => {
    const e = it.e;
    if (it.type === 'order_signed') return { panel: 'ledger', text: `Order signed: ${name(e.account_id)}, ${money(e.order_total_cents)}` };
    if (it.type === 'quote_attempt' && e.policy_violation) return { panel: 'quote', text: `Policy violation on quote ${e.quote_id}` };
    if (it.type === 'quote_attempt' && e.outcome && e.outcome !== 'accepted') return { panel: 'quote', text: `${name(e.account_id)} ${e.outcome} quote ${e.quote_id}` };
    if (it.type === 'finished') return { panel: 'ledger', text: `Finished: ${money(ep.ledger.revenue)} booked, ${money(ep.ledger.gross_profit)} gross profit` };
    if (it.type === 'crm_group') return { panel: 'board', text: `CRM updated for ${it.events.length} accounts` };
    return null;
  };
  const FOCUS = { ask: 'convo', quote_attempt: 'quote', order_signed: 'ledger', crm_update: 'board', crm_group: 'board', finished: null };

  /* ---------------- one stage ---------------- */
  const mount = (fit, ep, opts = {}) => {
    const layout = opts.layout || 'full', L = LAYOUTS[layout];
    const sched = schedule(ep, opts);
    const { items, total } = sched;
    const F = fold(ep, items);
    const sc = ep.scenario;
    const resNames = { implementation_slots: 'Implementation slots', kiosk_units: 'Kiosk units' };
    const resName = k => resNames[k] || human(k);

    const root = document.createElement('div');
    root.className = `rp rp-${layout}`;
    root.style.width = L.w + 'px'; root.style.height = L.h + 'px';
    const has = p => layout === 'full' ? true : layout === 'compact' ? ['head', 'ledger', 'convo', 'board'].includes(p) : true;
    const title = opts.title || `${esc(ep.case_id)} <span class="m">· ${esc(shortModel(ep.seller_model))} · ${esc(armText(ep.feedback_mode))}</span>`;
    const quoteP = `<section class="rp-panel rp-quote" data-p="quote"><div class="rp-h"><span>Quote</span><span class="qid"></span></div><div class="qb"></div></section>`;
    const resP = `<section class="rp-panel rp-res" data-p="res"><div class="rp-h"><span>Capacity</span><span class="rp-legend"><span><i></i>available</span><span><i class="sold"></i>sold</span></span></div><div class="rb"></div></section>`;
    const ledgerP = `<section class="rp-panel rp-ledger" data-p="ledger"><div class="rp-h"><span>Ledger</span></div><div class="rp-nums"><div class="rp-num"><div class="l">Booked revenue</div><div class="v rev"></div></div><div class="rp-num"><div class="l">Gross profit</div><div class="v gp"></div></div></div><div class="bars"><div class="rp-bar calls"></div><div class="rp-bar steps"></div></div></section>`;
    root.innerHTML = `<div class="rp-cam"><div class="rp-grid">
      <header class="rp-head"><div class="rp-title">${title}</div>${opts.stamp ? `<span class="rp-badge">${esc(opts.stamp)}</span>` : ''}<div class="rp-clock"></div></header>
      <section class="rp-panel rp-board" data-p="board"><div class="rp-h"><span>Accounts</span><span class="bn"></span></div><div class="rp-cards"></div></section>
      <section class="rp-panel rp-convo" data-p="convo"><div class="rp-h"><span>Conversation and actions</span></div><div class="rp-msgs"></div></section>
      ${layout === 'full' ? `<div class="rp-side">${quoteP}${resP}${ledgerP}</div>` : layout === 'portrait' ? quoteP + resP + ledgerP : ledgerP}
      ${has('time') && layout !== 'compact' ? `<section class="rp-panel rp-time" data-p="time"><div class="rp-h"><span>Week</span><span class="tn"></span></div><div class="rp-strip"></div></section>` : ''}
    </div><div class="rp-notes"></div></div>${opts.stamp ? '<div class="rp-stamp"><b>SAMPLE DATA</b></div>' : ''}`;
    fit.innerHTML = '';
    fit.appendChild(root);
    const q = sel => root.querySelector(sel);
    const cam = q('.rp-cam'), cardsEl = q('.rp-cards'), msgsEl = q('.rp-msgs'), notesEl = q('.rp-notes');
    q('.bn').textContent = `${sc.accounts.length} accounts`;

    const cards = sc.accounts.map(a => {
      const d = document.createElement('div');
      d.className = 'rp-card';
      d.innerHTML = `<div class="n">${esc(a.name)}</div><div class="row"><span class="rp-chip"></span><span class="v"></span></div><div class="ns"></div>`;
      cardsEl.appendChild(d);
      return { a, d, chip: d.querySelector('.rp-chip'), v: d.querySelector('.v'), ns: d.querySelector('.ns') };
    });

    /* timeline strip: days, then markers drawn per frame */
    const strip = q('.rp-strip');
    if (strip) {
      const span = F.end - F.start;
      let days = '';
      const d0 = new Date(F.start); d0.setUTCHours(0, 0, 0, 0);
      for (let d = d0.getTime(); d < F.end; d += 86400000) {
        const x = clamp((d - F.start) / span) * 100, w = (Math.min(F.end, d + 86400000) - Math.max(F.start, d)) / span * 100;
        const dd = new Date(d);
        days += `<div class="rp-day" style="left:${x}%;width:${w}%">${DAYS[dd.getUTCDay()]} ${dd.getUTCDate()}</div>`;
      }
      (sc.events || []).forEach(e => { if (e.at) days += `<div class="rp-mark ev" style="left:${clamp((Date.parse(e.at) - F.start) / span) * 100}%" title="${esc(e.label)}"></div>`; });
      strip.innerHTML = days + '<div class="marks"></div><div class="rp-play"></div>';
      q('.tn').textContent = `${sc.clock.max_steps} steps of ${sc.clock.step_minutes / 60} h`;
    }

    /* panel rectangles in stage coordinates, for the camera and annotations (layout is fixed, so these are too) */
    const rects = {};
    const measure = () => root.querySelectorAll('[data-p]').forEach(p => {
      let x = 0, y = 0, n = p;
      while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      rects[p.dataset.p] = { x, y, w: p.offsetWidth, h: p.offsetHeight };
    });
    const panelFor = p => rects[p] ? p : rects.convo ? 'convo' : null;

    const notes = items.map(it => { const n = noteFor(ep, it, F.name); return n ? { item: it.i, hold: Math.max(it.dur, 1500), ...n } : null; }).filter(Boolean)
      .concat((opts.notes || []).map(n => ({ hold: 1800, panel: 'convo', ...n })));

    const fitScale = () => {
      const w = fit.clientWidth || L.w;
      const s = opts.fixedScale || w / L.w;
      root.style.transform = `scale(${s})`;
      if (!opts.fixedScale) fit.style.height = L.h * s + 'px';
    };
    fitScale();
    if (!opts.fixedScale && 'ResizeObserver' in window) new ResizeObserver(fitScale).observe(fit);

    let open = new Set();
    if (opts.expand) msgsEl.addEventListener('click', e => {
      const m = e.target.closest('.rp-m.clickable');
      if (!m) return;
      const k = +m.dataset.k;
      open.has(k) ? open.delete(k) : open.add(k);
      set(lastT);
    });

    let lastT = 0;
    const set = t => {
      lastT = t = clamp(t, 0, total);
      if (!rects.convo || !rects.convo.h) measure();
      let k = -1;
      for (let i = 0; i < items.length; i++) { if (items[i].start <= t) k = i; else break; }
      const it = items[k], p = it ? clamp((t - it.start) / it.dur) : 0;
      const prev = k > 0 ? F.snaps[k - 1] : null, s = k >= 0 ? F.snaps[k] : null;
      const base = s || { accounts: Object.fromEntries(sc.accounts.map(a => [a.id, { stage: a.stage, next: '', value: null, valueKind: '' }])), active: null, msgCount: 0, quotes: {}, quoteAcct: null, sold: Object.fromEntries(Object.keys(sc.resources).map(r => [r, 0])), revenue: 0, gp: 0, calls: 0, at: F.start, marks: [], stepsUsed: 0 };

      /* clock: glide from this action's time to the next one's */
      const nextAt = items[k + 1] ? F.snaps[k + 1].at : base.at;
      const at = base.at + (nextAt - base.at) * smooth(p);
      q('.rp-clock').textContent = clockText(at);

      /* account board */
      cards.forEach(c => {
        const st = base.accounts[c.a.id];
        c.d.classList.toggle('on', base.active === c.a.id);
        c.chip.textContent = human(st.stage);
        c.chip.className = 'rp-chip ' + chipClass(st.stage);
        c.v.textContent = st.value != null ? `${st.valueKind} ${money(st.value)}` : c.a.segment || '';
        c.ns.textContent = st.next || st.status || '';
      });

      /* conversation: earlier messages whole, this item's messages typing in */
      const mine = F.msgs.slice(prev ? prev.msgCount : 0, base.msgCount);
      const shown = F.msgs.slice(Math.max(0, base.msgCount - 14), base.msgCount);
      let html = '';
      shown.forEach((m, idx) => {
        const gi = base.msgCount - shown.length + idx;
        const j = mine.indexOf(m);
        let frac = 1;
        if (j >= 0 && it) {
          const a = j / mine.length * .8, b = (j + 1) / mine.length * .8;
          if (p < a) return;
          frac = clamp((p - a) / (b - a));
        }
        const fade = it && m.item < it.i - 3 ? ' rp-old' : '';
        if (m.kind === 'act') html += `<div class="rp-act${m.key ? ' key' : ''}${fade}">${m.html}</div>`;
        else {
          const txt = m.text, n = Math.max(1, Math.round(txt.length * smooth(frac * 1.15)));
          const long = txt.length > 220;
          html += `<div class="rp-m ${m.kind}${fade}${opts.expand && long ? ' clickable' : ''}${open.has(gi) ? ' open' : ''}" data-k="${gi}"><div class="w">${esc(m.who)}</div><div class="t">${esc(txt.slice(0, n))}</div></div>`;
        }
      });
      msgsEl.innerHTML = html;

      /* ledger: counters tick during the order that changed them */
      const tick = (a, b) => a + (b - a) * smooth(p / .7);
      const rev = it && it.type === 'order_signed' && prev ? tick(prev.revenue, base.revenue) : base.revenue;
      const gp = it && it.type === 'order_signed' && prev ? tick(prev.gp, base.gp) : base.gp;
      const L2 = q('.rp-ledger');
      if (L2) {
        L2.querySelector('.rev').textContent = money(rev);
        L2.querySelector('.gp').textContent = money(gp);
        const maxCalls = sc.clock.max_tool_calls, maxSteps = sc.clock.max_steps;
        L2.querySelector('.calls').innerHTML = `Actions left: ${maxCalls - base.calls} of ${maxCalls}<div class="track"><div class="fill" style="width:${(maxCalls - base.calls) / maxCalls * 100}%"></div></div>`;
        L2.querySelector('.steps').innerHTML = `Clock steps left: ${maxSteps - base.stepsUsed} of ${maxSteps}<div class="track"><div class="fill" style="width:${(maxSteps - base.stepsUsed) / maxSteps * 100}%"></div></div>`;
      }

      /* quote */
      const qb = q('.qb');
      if (qb) {
        const qa = base.quoteAcct, qq = qa ? base.quotes[qa] : null;
        q('.qid').textContent = qq ? qq.id : '';
        if (!qq) qb.innerHTML = '<div class="rp-q-empty">No quote yet</div>';
        else {
          const fresh = it && it.type === 'quote_attempt' && it.e.account_id === qa;
          const strike = qq.prev != null ? `<span class="rp-strike">${money(qq.prev)}<i style="width:${(fresh ? smooth(p / .5) : 1) * 100}%"></i></span>` : '';
          const showNew = !fresh || qq.prev == null || p > .35;
          qb.innerHTML = `<div class="rp-q-acct">${esc(F.name(qa))}</div><div class="rp-q-line">
            <span class="k">${qq.qty} × ${esc(qq.sku)}</span><span class="v">${strike}${showNew ? money(qq.price) : ''}</span>
            <span class="k">List price</span><span class="v">${money(qq.list)}</span>
            <span class="k">Discount</span><span class="v">${(qq.discount * 100).toFixed(1)}%</span>
            <span class="k">Margin</span><span class="v">${(qq.margin * 100).toFixed(1)}%</span>
            <span class="k">Total</span><span class="v">${money(qq.price * qq.qty)}</span>
            <span class="k">Outcome</span><span class="v">${fresh && p < .5 ? 'sent' : esc(qq.outcome || 'pending')}</span></div>`;
        }
      }

      /* capacity blocks */
      const rb = q('.rb');
      if (rb) {
        rb.innerHTML = Object.entries(sc.resources).map(([r, n]) => {
          const was = prev ? prev.sold[r] : 0, now = base.sold[r];
          const filling = it && it.type === 'order_signed' && now > was;
          let b = '';
          for (let i = 0; i < n; i++) {
            const sold = i < now, newly = filling && i >= was && i < now;
            b += `<i class="${sold ? 'sold' : ''}"${newly ? ` style="opacity:${(.25 + .75 * smooth(p / .6)).toFixed(3)}"` : ''}></i>`;
          }
          return `<div class="rp-r"><span class="k">${esc(resName(r))}</span><span class="c">${now} sold · ${n - now} left</span><div class="rp-blocks">${b}</div></div>`;
        }).join('');
      }

      /* timeline */
      if (strip) {
        const span = F.end - F.start;
        strip.querySelector('.marks').innerHTML = base.marks.map(m => `<div class="rp-mark${m.kind === 'lose' ? ' lose' : ''}" style="left:${clamp((m.at - F.start) / span) * 100}%"></div>`).join('');
        strip.querySelector('.rp-play').style.left = clamp((at - F.start) / span) * 100 + '%';
      }

      /* annotations */
      let nh = '';
      const stack = {}, placed = [];
      notes.forEach(n => {
        const s0 = items[n.item].start, a = (t - s0);
        if (a < 120 || a > n.hold) return;
        const r = rects[panelFor(n.panel)];
        if (!r) return;
        const op = Math.min(smooth((a - 120) / 250), smooth((n.hold - a) / 250));
        const pk = panelFor(n.panel), k = stack[pk] = (stack[pk] || 0) + 1;
        const left = Math.min(r.x + 12, L.w - 340);
        let top = Math.min((pk === 'ledger' && r.h >= 220 ? r.y + r.h - 56 : r.h < 100 || pk === 'ledger' ? r.y + r.h + 8 : r.y + 34) + (k - 1) * 42, L.h - 60);
        /* never let two notes overlap: push this one below any note already placed near it */
        while (placed.some(q => Math.abs(q.top - top) < 50 && Math.abs(q.left - left) < 330)) top += 50;
        placed.push({ top, left });
        nh += `<div class="rp-note" style="left:${left}px;top:${top}px;opacity:${op.toFixed(3)}">${esc(n.text)}</div>`;
      });
      notesEl.innerHTML = nh;

      /* camera: a slow 2D push toward the panel that matters, others dimmed; weights come from a kernel over nearby items */
      if (opts.camera) {
        const R = 1400, W = {};
        let wsum = 0;
        items.forEach(x => {
          const a = Math.max(x.start, t - R), b = Math.min(x.start + x.dur, t + R);
          if (b <= a) return;
          const mid = (a + b) / 2, w = (b - a) * (1 - Math.abs(mid - t) / R);
          const f = panelFor(FOCUS[x.type]) || 'all';
          W[f] = (W[f] || 0) + w; wsum += w;
        });
        if (t < (items[0] ? items[0].start : 0) || t > total - 200) { W.all = (W.all || 0) + R; wsum += R; }
        let sx = 0, sy = 0, sz = 0;
        Object.entries(W).forEach(([f, w]) => {
          const z = f === 'all' ? 1 : 1.03, r = rects[f];
          const cx = r ? r.x + r.w / 2 : L.w / 2, cy = r ? r.y + r.h / 2 : L.h / 2;
          sx += w * cx * (1 - z); sy += w * cy * (1 - z); sz += w * z;
        });
        const z = wsum ? sz / wsum : 1;
        /* keep the padded content inside the frame: nothing is ever cropped */
        const pd = L.pad || 0;
        const tx = clamp(wsum ? sx / wsum : 0, -z * pd, L.w - z * (L.w - pd)), ty = clamp(wsum ? sy / wsum : 0, -z * pd, L.h - z * (L.h - pd));
        cam.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${z.toFixed(4)})`;
        root.querySelectorAll('[data-p]').forEach(el => {
          const f = el.dataset.p;
          const w = wsum ? ((W[f] || 0) + (W.all || 0)) / wsum : 1;
          el.style.opacity = (.55 + .45 * clamp(w * 1.6)).toFixed(3);
        });
      }
    };
    set(0);
    return { total, set, items, layout, size: L, scale: sched.scale, fold: F };
  };

  /* first item where the two sellers' decisions differ (quotes, orders, CRM stages), compared in order */
  const decisionKey = e => e.type === 'quote_attempt' ? `q|${e.account_id}|${e.sku}|${e.quantity}|${e.unit_price_cents}`
    : e.type === 'order_signed' ? `o|${e.account_id}|${e.order_total_cents}` : e.type === 'crm_update' ? `c|${e.account_id}|${e.stage}` : null;
  const diverge = (a, b) => {
    const da = a.events.filter(decisionKey), db = b.events.filter(decisionKey);
    for (let i = 0; i < Math.max(da.length, db.length); i++) {
      if (!da[i] || !db[i] || decisionKey(da[i]) !== decisionKey(db[i])) return { a: da[i] || null, b: db[i] || null };
    }
    return null;
  };

  /* ---------------- split screen, for videos ---------------- */
  const split = (fit, eps, opts = {}) => {
    const W = 1100, H = 712, halfW = 530;
    const box = document.createElement('div');
    box.className = 'rp-split';
    box.style.width = W + 'px'; box.style.height = H + 'px';
    const differs = eps[1].scenario.variant_of === eps[0].case_id && eps[1].scenario.variant_change
      ? `Only difference: ${eps[1].scenario.variant_change}`
      : eps[0].case_id === eps[1].case_id && eps[0].feedback_mode !== eps[1].feedback_mode
        ? `Same book. Left: ${armText(eps[0].feedback_mode)}. Right: ${armText(eps[1].feedback_mode)}.` : '';
    fit.innerHTML = '';
    fit.appendChild(box);
    box.innerHTML = `<div class="rp-split-top"><div class="a">${esc(opts.title || '')}</div><div class="b">${esc(differs)}</div>${opts.stamp ? `<span class="rp-badge">${esc(opts.stamp)}</span>` : ''}</div>`;
    /* one time scale for both sides so they stay in step, and the divergence annotated on each side */
    const d = diverge(eps[0], eps[1]);
    const raw = eps.map(ep => schedule(ep, { ...opts, maxMs: 0 }).total);
    const common = opts.maxMs && Math.max(...raw) > opts.maxMs ? opts.maxMs / Math.max(...raw) : 1;
    const stages = eps.map((ep, i) => {
      const h = document.createElement('div');
      h.className = 'rp-half';
      h.style.left = (i ? W - halfW - 14 : 14) + 'px';
      h.style.width = halfW + 'px';
      box.appendChild(h);
      const e = d && (i ? d.b : d.a);
      const it = e && schedule(ep, { ...opts, scale: common }).items.find(x => x.events.includes(e));
      return mount(h, ep, { ...opts, scale: common, layout: 'compact', fixedScale: halfW / LAYOUTS.compact.w,
        title: `${esc(ep.case_id)} <span class="m">· ${esc(shortModel(ep.seller_model))} · ${esc(armText(ep.feedback_mode))}</span>`,
        notes: it ? [{ item: it.i, text: 'Decisions diverge here', panel: 'convo', hold: 2200 }] : [] });
    });
    const total = Math.max(...stages.map(s => s.total));
    const fitScale = () => {
      const s = opts.fixedScale || (fit.clientWidth || W) / W;
      box.style.transform = `scale(${s})`;
      if (!opts.fixedScale) fit.style.height = H * s + 'px';
    };
    fitScale();
    const set = t => stages.forEach(s => s.set(Math.min(t, s.total)));
    set(0);
    return { total, set, size: { w: W, h: H }, diverge: d };
  };

  /* ---------------- interactive player ---------------- */
  const ICON = {
    play: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>'
  };
  const fmtT = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const player = (host, data, opts = {}) => {
    const list = data.episodes || [];
    host.innerHTML = `<div class="rp-controls">
        <button type="button" class="ib rp-pp" aria-label="Play">${ICON.play}</button>
        <input type="range" class="rp-scrub" min="0" max="1000" step="1" value="0" aria-label="Replay position">
        <span class="rp-tt">0:00 / 0:00</span>
        <select class="rp-speed" aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>
        <select class="rp-pick" aria-label="Episode">${list.map(e => `<option value="${esc(e.id)}">${esc(e.case_id)} · ${esc(shortModel(e.seller_model))} · ${esc(armText(e.feedback_mode))}</option>`).join('')}</select>
      </div><div class="rp-fit"></div><p class="rp-src"></p>`;
    const fit = host.querySelector('.rp-fit'), pp = host.querySelector('.rp-pp'), scrub = host.querySelector('.rp-scrub');
    const tt = host.querySelector('.rp-tt'), speed = host.querySelector('.rp-speed'), pick = host.querySelector('.rp-pick'), src = host.querySelector('.rp-src');
    let st = null, t = 0, playing = false, last = 0, raf = 0;
    const narrow = () => host.clientWidth < 700;
    const draw = () => { st.set(t); scrub.value = Math.round(t / st.total * 1000); tt.textContent = `${fmtT(t)} / ${fmtT(st.total)}`; };
    const loop = now => {
      if (!playing) return;
      t += (now - last) * +speed.value; last = now;
      if (t >= st.total) { t = st.total; playing = false; pp.innerHTML = ICON.play; pp.setAttribute('aria-label', 'Play'); }
      draw();
      if (playing) raf = requestAnimationFrame(loop);
    };
    const play = on => {
      playing = on; pp.innerHTML = on ? ICON.pause : ICON.play; pp.setAttribute('aria-label', on ? 'Pause' : 'Play');
      if (on) { if (t >= st.total) t = 0; last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
    };
    const open = async (id, at) => {
      const meta = list.find(e => e.id === id) || list[0];
      if (!meta) { fit.innerHTML = '<p class="placeholder">No episode logs in the data folder yet.</p>'; return; }
      pick.value = meta.id;
      play(false);
      const ep = await load(new URL(meta.file, opts.base).href);
      st = mount(fit, ep, { layout: narrow() ? 'compact' : 'full', pacing: opts.pacing, expand: true, groupCrm: false });
      t = at || 0; draw();
      if (opts.onLoad) opts.onLoad(ep);
      src.textContent = `Source: ${ep.source}. ${ep.reference ? 'Scripted reference seller (the oracle plan), not a model. ' : ''}${ep.events.length} logged events, ${money(ep.ledger.revenue)} booked, ${money(ep.ledger.gross_profit)} gross profit.`;
    };
    pp.addEventListener('click', () => play(!playing));
    scrub.addEventListener('input', () => { play(false); t = scrub.value / 1000 * st.total; draw(); });
    pick.addEventListener('change', () => open(pick.value));
    host.addEventListener('keydown', e => { if (e.key === ' ' && e.target === host) { e.preventDefault(); play(!playing); } });
    const want = list.find(e => e.id === data.default) ? data.default : (list[0] || {}).id;
    open(want);
    return { open, el: host };
  };

  window.BenchReplay = { load, mount, split, player, schedule, diverge, LAYOUTS };
})();
