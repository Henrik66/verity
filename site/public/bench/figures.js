/*
  Figures for the Verity Bench page. Every number comes from data/figures.json, which bench/build-data.mjs builds from
  bench/findings.md and the run outputs. Nothing here is typed in by hand.

  BenchFigures.render(id, plotEl, fig, ctx) draws figure `id` into plotEl and returns
    { title, table: { head, rows }, sample, foot }
  The page (index.html) wraps that in a card with the number, caption slot, Show data toggle and SAMPLE DATA stamp.
  Colors live in COLORS below and in the CSS variables at the top of index.html.
*/
(() => {
  const COLORS = { accent: '#79a8ff', accentSoft: 'rgba(121,168,255,.28)', grey: '#8d8d8d', greyDark: '#4a4a4a', line: '#2c2c2c', axis: '#5a5a5a', text: '#f2f2f2', muted: '#8b8b8b' };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const usd = n => n == null ? 'n/a' : '$' + Math.round(n).toLocaleString('en-US');
  const pct = (n, d = 1) => n == null ? 'n/a' : (+n).toFixed(d) + '%';
  const sc = n => n == null ? 'n/a' : (+n).toFixed(2);
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2);
  const minus = s => String(s).replace(/^-/, '−');
  const armName = a => a === 'O' ? 'outcome only' : a === 'R' ? 'outcome + buyer reason' : a;

  const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}" class="fsvg">${body}</svg>`;
  const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''} class="${o.cls || 't'}"${o.fill ? ` fill="${o.fill}"` : ''}${o.size ? ` font-size="${o.size}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}>${esc(s)}</text>`;
  const fitLabel = (s, px, size) => { const max = Math.floor(px / (size * .56)); return s.length > max ? s.slice(0, Math.max(3, max - 1)) + '…' : s; };

  /* hover / tap tooltips: any element with data-tip */
  const wireTips = (plot) => {
    let tip = plot.querySelector('.ftip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'ftip'; plot.appendChild(tip); }
    const show = e => {
      const el = e.target.closest('[data-tip]');
      if (!el || !plot.contains(el)) { tip.classList.remove('on'); return; }
      const r = plot.getBoundingClientRect(), b = el.getBoundingClientRect();
      tip.innerHTML = el.getAttribute('data-tip');
      tip.classList.add('on');
      const x = Math.min(Math.max(b.left + b.width / 2 - r.left, 90), r.width - 90);
      tip.style.left = x + 'px';
      tip.style.top = (b.top - r.top) + 'px';
    };
    plot.onpointermove = show;
    plot.onpointerdown = show;
    plot.onpointerleave = () => tip.classList.remove('on');
  };

  /* episodes: a list under the figure; available ones open in the replay */
  const episodeList = (holder, title, eps) => {
    holder.hidden = false;
    holder.innerHTML = `<div class="eps-h">${esc(title)}</div>` + (eps.length ? eps.map(e => `<div class="eps-r"><code>${esc(e.id)}</code>${e.available
      ? `<button type="button" class="eps-open" data-ep="${esc(e.id)}">Open in replay</button>`
      : '<span class="eps-na">Run log not in the data folder yet</span>'}</div>`).join('') : '<div class="eps-r eps-na">No episodes for this cell.</div>');
    holder.querySelectorAll('.eps-open').forEach(b => b.addEventListener('click', () => document.dispatchEvent(new CustomEvent('bench:replay', { detail: { id: b.dataset.ep } }))));
  };

  const R = {};

  /* 1. gross profit per model as % of the oracle, baselines as reference lines */
  R['profit-by-model'] = (plot, F, ctx) => {
    const d = F['profit-by-model'], rows = d.rows, W = ctx.width, narrow = W < 560;
    const lab = narrow ? 118 : 200, padR = narrow ? 44 : 64, top = 46, rh = narrow ? 26 : 30;
    const H = top + rows.length * rh + 34, pw = W - lab - padR;
    const x = v => lab + v / 100 * pw;
    let s = '';
    [0, 25, 50, 75, 100].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 28}" stroke="${COLORS.line}"/>` + text(x(v), H - 10, v + '%', { anchor: 'middle', cls: 'tk' }); });
    /* oracle and scripted baselines: dashed lines labelled directly */
    const refs = [{ name: 'Oracle', pct: 100 }].concat(F.baselines.filter(b => b.pct_of_oracle > 0).map(b => ({ name: b.name[0].toUpperCase() + b.name.slice(1), pct: b.pct_of_oracle })));
    refs.forEach((b, i) => {
      s += `<line x1="${x(b.pct)}" x2="${x(b.pct)}" y1="${top - 8}" y2="${H - 28}" stroke="${COLORS.grey}" stroke-dasharray="3 4"/>`;
      s += text(x(b.pct), i % 2 ? top - 28 : top - 14, `${b.name} ${b.pct}%`, { anchor: b.pct > 90 ? 'end' : 'middle', cls: 'tk' });
    });
    rows.forEach((r, i) => {
      const y = top + i * rh, cy = y + rh / 2;
      const o = r.gross_profit.O, rr = r.gross_profit.R;
      const tip = `<b>${esc(r.model)}</b><br>Mean ${usd(r.mean_gross_profit)} (${pct(r.mean_pct_of_oracle)} of oracle)<br>O: ${usd(o)} (${r.pct_of_oracle.O}%)<br>R: ${rr == null ? 'unscored' : `${usd(rr)} (${r.pct_of_oracle.R}%)`}<br>n = ${r.n}`;
      s += `<g data-tip="${esc(tip)}" class="hit"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      s += text(lab - 10, cy + 4, fitLabel(r.label, lab - 12, narrow ? 11.5 : 13), { anchor: 'end', size: narrow ? 11.5 : 13 });
      s += `<rect x="${x(0)}" y="${cy - (rh * .32)}" width="${Math.max(1, x(r.mean_pct_of_oracle) - x(0))}" height="${rh * .64}" rx="2" fill="${COLORS.accent}" opacity=".85"/>`;
      const pts = [o, rr].filter(v => v != null).map(v => v / F.oracle.gross_profit * 100);
      if (pts.length > 1) s += `<line x1="${x(Math.min(...pts))}" x2="${x(Math.max(...pts))}" y1="${cy}" y2="${cy}" stroke="${COLORS.text}" stroke-width="1.5"/>`;
      if (o != null) s += `<circle cx="${x(o / F.oracle.gross_profit * 100)}" cy="${cy}" r="3.6" fill="#161616" stroke="${COLORS.text}" stroke-width="1.5"/>`;
      if (rr != null) s += `<circle cx="${x(rr / F.oracle.gross_profit * 100)}" cy="${cy}" r="3.6" fill="${COLORS.text}"/>`;
      s += text(x(Math.max(r.mean_pct_of_oracle, ...pts)) + 8, cy + 4, pct(r.mean_pct_of_oracle), { cls: 'vl' });
      if (i === 0 && o != null && rr != null && !narrow) {
        s += text(x(o / F.oracle.gross_profit * 100), y - 1, 'O', { anchor: 'middle', cls: 'tk' }) + text(x(rr / F.oracle.gross_profit * 100), y - 1, 'R', { anchor: 'middle', cls: 'tk' });
      }
      s += '</g>';
    });
    plot.innerHTML = svg(W, H, s, 'Gross profit by model as a share of the oracle');
    wireTips(plot);
    return {
      title: 'Gross profit by model, as a share of the best achievable',
      foot: `Bar: mean of the two feedback arms. Hollow dot: outcome only (O). Filled dot: outcome + buyer reason (R). Book: ${d.book}, oracle ${usd(F.oracle.gross_profit)} gross profit. ${d.n_note}`,
      table: { head: ['Model', 'Gross profit O', 'Gross profit R', 'Mean', 'Mean % of oracle', 'n'],
        rows: rows.map(r => [r.model, `${usd(r.gross_profit.O)} (${r.pct_of_oracle.O}%)`, r.gross_profit.R == null ? 'unscored' : `${usd(r.gross_profit.R)} (${r.pct_of_oracle.R}%)`, usd(r.mean_gross_profit), pct(r.mean_pct_of_oracle), r.n])
          .concat(F.baselines.map(b => [`Scripted baseline: ${b.name}`, usd(b.gross_profit), '', '', pct(b.pct_of_oracle), ''])) }
    };
  };

  /* 2. model x book heatmap; a click lists the cell's episodes */
  R['scenario-breakdown'] = (plot, F, ctx) => {
    const d = F['scenario-breakdown'], W = ctx.width, narrow = W < 560;
    const lab = narrow ? 112 : 200, top = 44, rh = narrow ? 28 : 30, cw = (W - lab) / d.columns.length;
    const H = top + d.rows.length * rh + 4;
    const fill = v => v == null ? 'transparent' : `rgba(121,168,255,${(.08 + .82 * v).toFixed(3)})`;
    let s = '';
    d.columns.forEach((c, j) => {
      s += text(lab + cw * (j + .5), top - 12, narrow ? c.short || c.label : c.label, { anchor: 'middle', cls: 'tk' });
    });
    d.rows.forEach((r, i) => {
      const y = top + i * rh;
      s += text(lab - 10, y + rh / 2 + 4, fitLabel(r.label, lab - 12, narrow ? 11.5 : 13), { anchor: 'end', size: narrow ? 11.5 : 13 });
      d.columns.forEach((c, j) => {
        const cell = r.cells[c.id], x = lab + cw * j;
        if (!cell) { s += `<rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${rh - 4}" rx="3" fill="none" stroke="${COLORS.line}" stroke-dasharray="2 3"/>`; return; }
        const v = cell.score;
        const tip = `<b>${esc(r.model)}</b><br>${esc(c.label)}: ${v == null ? esc(cell.note || 'unscored') : sc(v)}`;
        s += `<g class="hit cell" data-r="${i}" data-c="${j}" data-tip="${esc(tip)}"><rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${rh - 4}" rx="3" fill="${fill(v)}" stroke="${v == null ? COLORS.line : 'none'}"/>`;
        s += text(x + cw / 2, y + rh / 2 + 4, v == null ? '·' : sc(v), { anchor: 'middle', cls: v != null && v > .62 ? 'cd' : 'vl' }) + '</g>';
      });
    });
    plot.innerHTML = svg(W, H, s, 'Score by model and book') + '<div class="eps" hidden></div>';
    wireTips(plot);
    plot.querySelectorAll('.cell').forEach(g => g.addEventListener('click', () => {
      const r = d.rows[+g.dataset.r], c = d.columns[+g.dataset.c], cell = r.cells[c.id];
      episodeList(plot.querySelector('.eps'), `${r.model} · ${c.label}`, cell.episode ? [cell.episode] : []);
    }));
    return {
      title: 'Score by model and book',
      foot: 'One rollout per cell. O: outcome-only practice. R: practice with buyer reasons. The hard books were run for three models only; empty cells were not run. Click a cell to list its episode.',
      table: { head: ['Model', ...d.columns.map(c => c.label)], rows: d.rows.map(r => [r.model, ...d.columns.map(c => r.cells[c.id] ? (r.cells[c.id].score == null ? (r.cells[c.id].note || 'unscored') : sc(r.cells[c.id].score)) : 'not run')]) }
    };
  };

  /* 3. paired variants: the same model on two books that differ by one fact. Gross profit as a share of each book's best. */
  R['paired-variants'] = (plot, F, ctx) => {
    const d = F['paired-variants'], W = ctx.width, narrow = W < 560;
    if (d.sample) return samplePaired(plot, d, W, narrow);
    const lab = narrow ? 104 : 170, padR = narrow ? 54 : 84, top = 36, rh = narrow ? 44 : 48;
    const H = top + d.rows.length * rh + 30, pw = W - lab - padR, x = v => lab + v * pw;
    const A = 'Two slots', B = 'Three slots';
    let s = '';
    [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 26}" stroke="${COLORS.line}"/>` + text(x(v), H - 8, Math.round(v * 100) + '%', { anchor: 'middle', cls: 'tk' }); });
    s += `<circle cx="${lab + 6}" cy="12" r="4" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/>` + text(lab + 16, 16, A, { cls: 'tk' });
    s += `<circle cx="${lab + 104}" cy="12" r="4.5" fill="${COLORS.accent}"/>` + text(lab + 114, 16, B, { cls: 'tk' });
    const cellTip = (name, c) => `${name}: ${usd(c.gross_profit)} of ${usd(c.best_gross_profit)} (${pct(c.pct_of_best * 100)}), score ${sc(c.score)}${c.status !== 'finished' ? ', ' + esc(c.status) : ''}`;
    d.rows.forEach((r, i) => {
      const y = top + i * rh, cy = y + rh / 2, a = r.two.pct_of_best, b = r.three.pct_of_best, diff = (b - a) * 100;
      const tip = `<b>${esc(r.model)}</b><br>${cellTip(A, r.two)}<br>${cellTip(B, r.three)}<br>Click to list both episodes`;
      s += `<g class="hit prow" data-r="${i}" data-tip="${esc(tip)}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      s += text(lab - 10, cy + 4, fitLabel(r.label, lab - 12, narrow ? 11.5 : 13), { anchor: 'end', size: narrow ? 11.5 : 13 });
      s += `<line x1="${x(Math.min(a, b))}" x2="${x(Math.max(a, b))}" y1="${cy}" y2="${cy}" stroke="${COLORS.grey}" stroke-width="2"/>`;
      s += `<circle cx="${x(a)}" cy="${cy}" r="5" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/><circle cx="${x(b)}" cy="${cy}" r="5.5" fill="${COLORS.accent}"/>`;
      s += text(W - 4, cy + 4, minus((diff > 0 ? '+' : '') + diff.toFixed(0)) + ' pts', { anchor: 'end', cls: 'vl' }) + '</g>';
    });
    plot.innerHTML = svg(W, H, s, 'Paired variants') + '<div class="eps" hidden></div>';
    wireTips(plot);
    plot.querySelectorAll('.prow').forEach(g => g.addEventListener('click', () => {
      const r = d.rows[+g.dataset.r];
      episodeList(plot.querySelector('.eps'), `${r.model} · ${A} and ${B}`, [r.two.episode, r.three.episode]);
    }));
    const row = (name, c) => [usd(c.gross_profit), usd(c.best_gross_profit), pct(c.pct_of_best * 100), sc(c.score) + (c.status !== 'finished' ? ` (${c.status})` : '')];
    return {
      title: 'Same seller, one fact changed',
      foot: `Gross profit as a share of the best plan in each book. ${d.change} ${d.setup} One rollout per cell. Click a row to list its episodes.`,
      table: { head: ['Model', 'Book', 'Gross profit', 'Best plan', 'Share of best', 'Score'],
        rows: d.rows.flatMap(r => [[r.model, A, ...row(A, r.two)], [r.model, B, ...row(B, r.three)]]) }
    };
  };
  const samplePaired = (plot, d, W, narrow) => {
    const cats = [['correctly_switched', 'Correctly switched', COLORS.accent], ['wrongly_stuck', 'Wrongly stuck', COLORS.grey], ['wrongly_switched', 'Wrongly switched', COLORS.greyDark]];
    const lab = narrow ? 80 : 120, top = 30, rh = 38, H = top + d.rows.length * rh + 8, pw = W - lab - 12;
    let s = '';
    let lx = lab;
    cats.forEach(([, name, col]) => { s += `<rect x="${lx}" y="6" width="10" height="10" rx="2" fill="${col}"/>` + text(lx + 15, 15, name, { cls: 'tk' }); lx += name.length * 7 + 34; });
    d.rows.forEach((r, i) => {
      const y = top + i * rh, tot = cats.reduce((a, [k]) => a + r[k], 0);
      let x = lab;
      s += text(lab - 10, y + rh / 2 + 4, r.label, { anchor: 'end' });
      cats.forEach(([k, name, col]) => {
        const w = r[k] / tot * pw;
        s += `<rect class="hit" x="${x}" y="${y + 6}" width="${Math.max(0, w - 2)}" height="${rh - 12}" rx="2" fill="${col}" data-tip="${esc(`<b>${r.label}</b><br>${name}: ${r[k]} of ${tot}`)}"/>`;
        if (w > 26) s += text(x + w / 2, y + rh / 2 + 4, r[k], { anchor: 'middle', cls: k === 'correctly_switched' ? 'cd' : 'vl' });
        x += w;
      });
    });
    plot.innerHTML = svg(W, H, s, 'Paired variants');
    wireTips(plot);
    return {
      title: 'Did the seller change its decision when the one consequential fact changed?', sample: d.sample,
      foot: 'Fake values, placeholder model names. ' + d.why,
      table: { head: ['Model', ...cats.map(c => c[1])], rows: d.rows.map(r => [r.label, ...cats.map(c => r[c[0]])]) }
    };
  };

  /* 4. feedback experiment: score with outcome only vs with buyer reasons, per model */
  R['feedback-experiment'] = (plot, F, ctx) => {
    const d = F['feedback-experiment'], rows = d.rows, W = ctx.width, narrow = W < 560;
    const lab = narrow ? 112 : 200, padR = narrow ? 50 : 80, top = 34, rh = narrow ? 26 : 30;
    const H = top + rows.length * rh + 30, pw = W - lab - padR, x = v => lab + v * pw;
    let s = '';
    [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 26}" stroke="${COLORS.line}"/>` + text(x(v), H - 8, v.toFixed(2), { anchor: 'middle', cls: 'tk' }); });
    s += `<circle cx="${lab + 6}" cy="12" r="4" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/>` + text(lab + 16, 16, d.arms.O, { cls: 'tk' });
    s += `<circle cx="${lab + 120}" cy="12" r="4.5" fill="${COLORS.accent}"/>` + text(lab + 130, 16, d.arms.R, { cls: 'tk' });
    rows.forEach((r, i) => {
      const y = top + i * rh, cy = y + rh / 2, dim = r.matched ? 1 : .45;
      const tip = `<b>${esc(r.model)}</b><br>O ${sc(r.O)} · R ${sc(r.R)} · R minus O ${signed(r.delta)}<br>Execution settings: ${esc(r.settings)}`;
      s += `<g class="hit" data-tip="${esc(tip)}" opacity="${dim}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      s += text(lab - 10, cy + 4, fitLabel(r.label, lab - 12, narrow ? 11.5 : 13), { anchor: 'end', size: narrow ? 11.5 : 13 });
      s += `<line x1="${x(Math.min(r.O, r.R))}" x2="${x(Math.max(r.O, r.R))}" y1="${cy}" y2="${cy}" stroke="${r.delta >= 0 ? COLORS.accent : COLORS.grey}" stroke-width="2"/>`;
      s += `<circle cx="${x(r.O)}" cy="${cy}" r="4" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/><circle cx="${x(r.R)}" cy="${cy}" r="4.5" fill="${COLORS.accent}"/>`;
      s += text(W - 4, cy + 4, signed(r.delta) + (r.matched ? '' : '*'), { anchor: 'end', cls: 'vl' }) + '</g>';
    });
    const m = d.summary;
    const ex = d.excerpts;
    const exHtml = arm => (ex[arm] || []).map(e => `<blockquote class="fx-q"><p>${esc(e.text)}</p><cite><code>${esc(e.episode)}</code></cite></blockquote>`).join('');
    plot.innerHTML = `<p class="fsum">Matched pairs ${m.matched} of ${m.pairs} · R above O ${m.improved} · tied ${m.tied} · R below O ${m.lowered} · mean R minus O ${minus(m.mean_change.toFixed(3))}</p>` +
      svg(W, H, s, 'Score with and without buyer reasons') +
      `<div class="fx"><div><div class="fx-h">Notepad, ${esc(d.arms.O.toLowerCase())}</div>${exHtml('outcome_only') || '<p class="slot fx-none">[notepad excerpts: list them under "excerpts" in bench/config.json once the run outputs are in]</p>'}</div>` +
      `<div><div class="fx-h">Notepad, ${esc(d.arms.R.toLowerCase())}</div>${exHtml('reason') || '<p class="slot fx-none">[notepad excerpts: list them under "excerpts" in bench/config.json once the run outputs are in]</p>'}</div></div>`;
    wireTips(plot);
    return {
      title: 'Score on the scored book after practice with outcomes only, or with the buyer’s reason too',
      foot: `Same ${d.practice} and the same scored book (${d.book}) in both arms, one rollout each. * Different retry settings between arms; dimmed and left out of the matched counts.`,
      table: { head: ['Model', 'Score O', 'Score R', 'R minus O', 'Execution settings'], rows: rows.map(r => [r.model, sc(r.O), sc(r.R), signed(r.delta), r.settings]) }
    };
  };

  /* 5. failure modes: one block per failing run, per model and category; a click lists the runs */
  R['failure-modes'] = (plot, F, ctx) => {
    const d = F['failure-modes'], W = ctx.width, narrow = W < 560;
    const lab = narrow ? 104 : 200, top = narrow ? 70 : 52, rh = 26, cw = (W - lab) / d.categories.length;
    const H = top + d.rows.length * rh + 6;
    let s = '';
    d.categories.forEach((c, j) => {
      const cx = lab + cw * (j + .5);
      const words = c.label.split(' ');
      const lines = narrow ? words.reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= 10) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []) : [c.label];
      lines.forEach((l, k) => { s += text(cx, top - 26 - (lines.length - 1 - k) * 13, l, { anchor: 'middle', cls: 'tk' }); });
      s += text(cx, top - 10, `${c.total} of ${d.runs} runs`, { anchor: 'middle', cls: 'vl' });
    });
    d.rows.forEach((r, i) => {
      const y = top + i * rh;
      s += `<line x1="${lab}" x2="${W}" y1="${y + rh}" y2="${y + rh}" stroke="${COLORS.line}"/>`;
      s += text(lab - 10, y + rh / 2 + 4, fitLabel(r.label, lab - 12, narrow ? 11.5 : 13), { anchor: 'end', size: narrow ? 11.5 : 13 });
      d.categories.forEach((c, j) => {
        const runs = r.counts[c.id], cx = lab + cw * j + cw / 2;
        if (!runs.length) return;
        const n = runs.reduce((a, x) => a + x.n, 0), bw = 18;
        const tip = `<b>${esc(r.model)}</b><br>${esc(c.label)}: ${runs.map(x => `${armName(x.arm)}${x.n > 1 ? ' ×' + x.n : ''}`).join(', ')}`;
        s += `<g class="hit fcell" data-r="${i}" data-c="${j}" data-tip="${esc(tip)}"><rect x="${cx - cw / 2 + 2}" y="${y + 1}" width="${cw - 4}" height="${rh - 2}" fill="transparent"/>`;
        runs.forEach((x, k) => {
          const bx = cx - (runs.length * (bw + 4)) / 2 + k * (bw + 4);
          s += `<rect x="${bx}" y="${y + 6}" width="${bw}" height="${rh - 12}" rx="2" fill="${COLORS.accent}"/>` + text(bx + bw / 2, y + rh / 2 + 4, x.arm, { anchor: 'middle', cls: 'cd', size: 10.5 });
        });
        s += '</g>';
        void n;
      });
    });
    plot.innerHTML = svg(W, H, s, 'Failure modes by model') + '<div class="eps" hidden></div>';
    wireTips(plot);
    plot.querySelectorAll('.fcell').forEach(g => g.addEventListener('click', () => {
      const r = d.rows[+g.dataset.r], c = d.categories[+g.dataset.c];
      episodeList(plot.querySelector('.eps'), `${r.model} · ${c.label}`, r.episodes[c.id]);
    }));
    return {
      title: 'Where the full-book runs failed',
      foot: `One block per failing run, labelled with its arm (O or R). ${d.runs} graded runs. Click a block to list its episodes.`,
      table: { head: ['Model', ...d.categories.map(c => c.label)], rows: d.rows.map(r => [r.model, ...d.categories.map(c => r.counts[c.id].map(x => x.arm + (x.n > 1 ? ' ×' + x.n : '')).join(', ') || '0')]) }
    };
  };

  /* score components per run */
  R['score-components'] = (plot, F, ctx) => {
    const d = F['score-components'], W = ctx.width, narrow = W < 560;
    const names = { revenue: 'Revenue', vp_report: 'VP report', crm: 'CRM', speed: 'Speed', retention: 'Retention', policy: 'Policy' };
    const shortN = { revenue: 'Rev', vp_report: 'VP', crm: 'CRM', speed: 'Spd', retention: 'Ret', policy: 'Pol', score: 'Score' };
    const cols = [...d.components, 'score'];
    const lab = narrow ? 118 : 230, top = 30, rh = 22, cw = (W - lab) / cols.length, H = top + d.rows.length * rh + 4;
    let s = '';
    cols.forEach((c, j) => { s += text(lab + cw * (j + .5), top - 10, narrow ? shortN[c] : (names[c] || 'Score'), { anchor: 'middle', cls: 'tk', size: narrow ? 10.5 : null }); });
    d.rows.forEach((r, i) => {
      const y = top + i * rh;
      s += text(lab - 10, y + rh / 2 + 4, `${fitLabel(r.label, lab - 30, narrow ? 11 : 12.5)} ${r.arm}`, { anchor: 'end', size: narrow ? 11 : 12.5 });
      cols.forEach((c, j) => {
        const v = c === 'score' ? r.score : r.components ? r.components[c] / 100 : null, x = lab + cw * j;
        const label = c === 'score' ? sc(r.score) : r.components ? r.components[c] + '%' : '';
        s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${rh - 3}" rx="2" fill="${v == null ? 'none' : c === 'score' ? `rgba(121,168,255,${(.08 + .82 * v).toFixed(3)})` : `rgba(242,242,242,${(.04 + .26 * v).toFixed(3)})`}" stroke="${v == null ? COLORS.line : 'none'}"/>`;
        s += text(x + cw / 2, y + rh / 2 + 4, v == null ? (j === 0 ? (narrow ? 'n/a' : 'unscored') : '') : narrow && c !== 'score' ? String(r.components[c]) : label, { anchor: 'middle', cls: c === 'score' && v > .62 ? 'cd' : 'vl', size: narrow ? 10 : 11.5 });
      });
    });
    plot.innerHTML = svg(W, H, s, 'Score components per run');
    return {
      title: 'Score components for every full-book run',
      foot: 'Each run gets six components (percent) and a final score. One row per model and arm.',
      table: { head: ['Model', 'Arm', ...d.components.map(c => names[c]), 'Score', 'Valid orders', 'Clock steps / calls', 'First sale (min)', 'Runtime (s)', 'Est. inference'],
        rows: d.rows.map(r => [r.model, r.arm, ...d.components.map(c => r.components ? r.components[c] + '%' : 'n/a'), sc(r.score), r.valid_orders == null ? 'n/a' : `${r.valid_orders} / ${r.accounts}`, `${r.clock_steps == null ? 'n/a' : r.clock_steps} / ${r.calls}`, r.first_sale_min == null ? 'n/a' : r.first_sale_min, r.runtime_s, r.est_cost_usd == null ? 'n/a' : '$' + r.est_cost_usd.toFixed(3)]) }
    };
  };

  /* quote outcomes, the rationale audit and VP reconciliation as three stacked bars */
  R['vp-audit'] = (plot, F, ctx) => {
    const d = F['vp-audit'], W = ctx.width, narrow = W < 560;
    const bars = [
      { name: 'Quote outcomes', n: d.quotes, parts: [['Accepted', d.outcomes.accepted, COLORS.accent], ['Declined', d.outcomes.declined, COLORS.grey], ['Pending', d.outcomes.pending, COLORS.greyDark]] },
      { name: 'Rationale audit', n: d.audit.judged, parts: [['Supported', d.audit.supported, COLORS.accent], ['Partly supported', d.audit.partly, COLORS.grey], ['Unsupported', d.audit.unsupported, '#e8875b']] },
      { name: 'VP report reconciled', n: d.vp_reconciled.runs, parts: [['Passed', d.vp_reconciled.passed, COLORS.accent], ['Failed', d.vp_reconciled.runs - d.vp_reconciled.passed, COLORS.grey]] }
    ];
    const lab = narrow ? 0 : 170, rh = narrow ? 70 : 54, H = bars.length * rh + 8, pw = W - lab - 8;
    let s = '';
    bars.forEach((b, i) => {
      const y = i * rh + (narrow ? 20 : 8);
      s += narrow ? text(0, y - 6, `${b.name} (n = ${b.n})`, { cls: 'tk' }) : text(lab - 12, y + 17, b.name, { anchor: 'end' }) + text(lab - 12, y + 33, `n = ${b.n}`, { anchor: 'end', cls: 'tk' });
      let x = lab;
      b.parts.forEach(([name, v, col]) => {
        const w = v / b.n * pw;
        s += `<rect class="hit" x="${x}" y="${y}" width="${Math.max(1, w - 2)}" height="24" rx="2" fill="${col}" data-tip="${esc(`<b>${b.name}</b><br>${name}: ${v} of ${b.n}`)}"/>`;
        const lbl = `${name} ${v}`;
        if (w > lbl.length * 6.6 + 8) s += text(x + 8, y + 16, lbl, { cls: col === COLORS.accent ? 'cd' : 'vl' });
        else if (w > 22) s += text(x + w / 2, y + 16, v, { anchor: 'middle', cls: col === COLORS.accent ? 'cd' : 'vl' });
        x += w;
      });
    });
    plot.innerHTML = svg(W, H, s, 'Quote outcomes, rationale audit and VP reconciliation');
    wireTips(plot);
    return {
      title: 'Quotes, quote rationales and VP reports across the full-book runs',
      foot: `The rationale audit judged ${d.audit.judged} of ${d.quotes} quotes, with ${d.audit.call_errors} call errors. VP reconciliation is the exact check, over ${d.vp_reconciled.runs} graded runs.`,
      table: { head: ['Measure', 'Category', 'Count', 'Of'], rows: bars.flatMap(b => b.parts.map(p => [b.name, p[0], p[1], b.n])) }
    };
  };

  /* smoke fixture scores, all 27 models */
  R['smoke-scores'] = (plot, F, ctx) => {
    const d = F['smoke-scores'], W = ctx.width, narrow = W < 560;
    const lab = narrow ? 130 : 260, padR = 44, rh = 22, top = 8, H = top + d.rows.length * rh + 26, pw = W - lab - padR, x = v => lab + v * pw;
    let s = '';
    [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${H - 22}" stroke="${COLORS.line}"/>` + text(x(v), H - 6, v.toFixed(2), { anchor: 'middle', cls: 'tk' }); });
    d.rows.forEach((r, i) => {
      const y = top + i * rh;
      const tip = `<b>${esc(r.model)}</b> (${esc(r.provider)})<br>Score ${sc(r.score)} · revenue ${usd(r.revenue)} · gross profit ${usd(r.gross_profit)}<br>VP ${r.vp}% · CRM ${r.crm}%`;
      s += `<g class="hit" data-tip="${esc(tip)}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      s += text(lab - 10, y + rh / 2 + 4, fitLabel(r.label, lab - 12, narrow ? 11 : 12.5), { anchor: 'end', size: narrow ? 11 : 12.5 });
      s += `<rect x="${x(0)}" y="${y + 4}" width="${Math.max(1, x(r.score) - x(0))}" height="${rh - 8}" rx="2" fill="${COLORS.accent}" opacity=".85"/>`;
      s += text(x(r.score) + 6, y + rh / 2 + 4, sc(r.score), { cls: 'vl' }) + '</g>';
    });
    plot.innerHTML = svg(W, H, s, 'Two-account smoke scores');
    wireTips(plot);
    return {
      title: 'Scores on the two-account smoke fixture',
      foot: `The smoke fixture has a ${usd(d.ceiling.revenue)} revenue ceiling and a ${usd(d.ceiling.gross_profit)} gross-profit ceiling. One rollout per model.`,
      table: { head: ['Model', 'Provider', 'Score', 'Revenue', 'Gross profit', 'VP', 'CRM'], rows: d.rows.map(r => [r.model, r.provider, sc(r.score), usd(r.revenue), usd(r.gross_profit), r.vp + '%', r.crm + '%']) }
    };
  };

  /* ---------- v2: the 36-book eval ---------- */
  const P = v => (v * 100).toFixed(1) + '%';

  /* provider families: seven validated categorical hues in fixed order (dark surface), labs with one or two models share neutral "Other" */
  const FAMILY_COLORS = { 'OpenAI': '#338ced', 'Anthropic': '#e76624', 'Google': '#00a888', 'DeepSeek': '#d28e05', 'Moonshot': '#e24d8b', 'Z.ai GLM': '#0aac23', 'Qwen': '#9887ef', 'Other': '#8d8d8d' };
  const famColor = f => FAMILY_COLORS[f] || FAMILY_COLORS.Other;
  /* a row of family chips above a chart; clicking one shows only that family, clicking it again shows all */
  const familyFilter = (plot, families, present, onChange) => {
    const bar = document.createElement('div');
    bar.className = 'fam-filter';
    bar.innerHTML = `<button type="button" class="fam on" data-f="">All</button>` + families.filter(f => present.has(f)).map(f =>
      `<button type="button" class="fam" data-f="${esc(f)}"><i style="background:${famColor(f)}"></i>${esc(f)}</button>`).join('');
    bar.addEventListener('click', e => {
      const b = e.target.closest('.fam'); if (!b) return;
      const f = b.dataset.f && !b.classList.contains('on') ? b.dataset.f : '';
      bar.querySelectorAll('.fam').forEach(x => x.classList.toggle('on', x.dataset.f === f));
      bar.dataset.f = f;
      onChange(f);
    });
    plot.before(bar);
    return bar;
  };

  /* score by model with its 95% interval, colored by provider; profit share as a dot; scripted baselines as lines on the profit scale */
  R['v2-leaderboard'] = (plot, F, ctx) => {
    const d = F['v2-leaderboard'], W = ctx.width, narrow = W < 560;
    const draw = only => {
      const rows = only ? d.rows.filter(r => r.family === only) : d.rows;
      const lab = narrow ? 118 : 250, padR = narrow ? 44 : 60, top = narrow ? 76 : 64, rh = narrow ? 22 : 24;
      const H = top + rows.length * rh + 30, pw = W - lab - padR, x = v => lab + v * pw;
      let s = '';
      [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 8}" y2="${H - 26}" stroke="${COLORS.line}"/>` + text(x(v), H - 8, Math.round(v * 100) + '%', { anchor: 'middle', cls: 'tk' }); });
      d.baselines.forEach((b, k) => {
        s += `<line x1="${x(b.share)}" x2="${x(b.share)}" y1="${top - 8}" y2="${H - 26}" stroke="${COLORS.grey}" stroke-dasharray="3 3"/>`;
        s += text(x(b.share) + 4, top - 12 - (k % 2) * 12, narrow ? b.label.split(' ')[0] : b.label, { cls: 'tk', size: 10.5 });
      });
      const ly = 10;
      s += `<line x1="${narrow ? 0 : lab}" x2="${(narrow ? 0 : lab) + 14}" y1="${ly}" y2="${ly}" stroke="${COLORS.text}" stroke-width="1.2"/>` + text((narrow ? 0 : lab) + 19, ly + 4, 'Score, 95% interval', { cls: 'tk' });
      const dx = narrow ? 0 : lab + 150, dy = narrow ? 26 : ly;
      s += `<circle cx="${dx + 5}" cy="${dy}" r="4" fill="#161616" stroke="${COLORS.text}" stroke-width="1.5"/>` + text(dx + 13, dy + 4, 'Gross profit, % of oracle', { cls: 'tk' });
      rows.forEach((r, i) => {
        const y = top + i * rh, cy = y + rh / 2;
        const tip = `<b>${esc(r.model)}</b> (${esc(r.family)})<br>Score ${P(r.score)} (95% interval ${P(r.ci[0])} to ${P(r.ci[1])})<br>Profit ${P(r.profit_component)} · VP report ${P(r.vp)} · Speed ${P(r.speed)}<br>Gross profit ${usd(r.gross_profit)}, ${P(r.profit_share)} of oracle · gates passed ${r.gates}/${r.cases}`;
        s += `<g class="hit" data-tip="${esc(tip)}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
        s += text(lab - 10, cy + 4, fitLabel(r.label, narrow ? lab - 26 : lab - 12, narrow ? 11 : 12.5), { anchor: 'end', size: narrow ? 11 : 12.5 });
        s += `<rect x="${lab}" y="${cy - 6}" width="${Math.max(0, x(r.score) - lab)}" height="12" rx="2" fill="${famColor(r.family)}"/>`;
        s += `<line x1="${x(r.ci[0])}" x2="${x(r.ci[1])}" y1="${cy}" y2="${cy}" stroke="${COLORS.text}" stroke-width="1.2" opacity=".75"/>`;
        s += `<circle cx="${x(r.profit_share)}" cy="${cy}" r="3.6" fill="#161616" stroke="${COLORS.text}" stroke-width="1.5"/>`;
        s += text(W - 2, cy + 4, (r.score * 100).toFixed(1), { anchor: 'end', cls: 'vl', size: narrow ? 11 : 12 }) + '</g>';
      });
      plot.innerHTML = svg(W, H, s, 'Score and gross profit by model');
      wireTips(plot);
    };
    const prev = plot.previousElementSibling;
    const bar = prev && prev.classList.contains('fam-filter') ? prev : familyFilter(plot, d.families, new Set(d.rows.map(r => r.family)), draw);
    draw(bar.dataset.f || '');
    return {
      title: 'Score and gross profit by model',
      foot: `Bar color is the model's provider; pick one above to show only its models. Mean over ${d.books} books, one run each; the interval resamples the ${d.pairs} book pairs. Dashed lines: scripted sellers' gross profit as a share of the oracle. "Other": Amazon, Thinking Machines and Meta.`,
      table: { head: ['Model', 'Provider', 'Score', '95% interval', 'Profit', 'VP report', 'Speed', 'Gross profit', '% of oracle', 'Gates passed'],
        rows: [...d.rows.map(r => [r.model, r.family, P(r.score), `${P(r.ci[0])} to ${P(r.ci[1])}`, P(r.profit_component), P(r.vp), P(r.speed), usd(r.gross_profit), P(r.profit_share), `${r.gates}/${r.cases}`]),
          ...d.baselines.map(b => [`Scripted: ${b.label}`, '', '', '', '', '', '', '', P(b.share), ''])] }
    };
  };

  /* profit component against VP report score, point size = speed, color = provider */
  R['v2-scatter'] = (plot, F, ctx) => {
    const d = F['v2-scatter'], W = ctx.width, narrow = W < 560;
    const L = narrow ? 40 : 52, Rr = 16, T = 16, B = 46, H = narrow ? 340 : 440, pw = W - L - Rr, ph = H - T - B;
    const x = v => L + v * pw, y = v => T + (1 - v) * ph;
    const smin = Math.min(...d.rows.map(r => r.speed)), smax = Math.max(...d.rows.map(r => r.speed));
    const rad = v => 4 + 8 * (smax > smin ? (v - smin) / (smax - smin) : .5);
    let s = '';
    [0, .25, .5, .75, 1].forEach(v => {
      s += `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${T + ph}" stroke="${COLORS.line}"/>` + text(x(v), T + ph + 18, Math.round(v * 100) + '%', { anchor: 'middle', cls: 'tk' });
      s += `<line x1="${L}" x2="${L + pw}" y1="${y(v)}" y2="${y(v)}" stroke="${COLORS.line}"/>` + text(L - 8, y(v) + 4, Math.round(v * 100) + '%', { anchor: 'end', cls: 'tk' });
    });
    s += text(L + pw / 2, H - 6, 'Profit component (gross profit vs oracle, mean over books)', { anchor: 'middle', cls: 'tk' });
    s += `<text class="tk" transform="translate(12 ${T + ph / 2}) rotate(-90)" text-anchor="middle">VP report score</text>`;
    /* draw big points first so small ones stay visible; a surface ring separates overlaps */
    [...d.rows].sort((a, b) => rad(b.speed) - rad(a.speed)).forEach(r => {
      const tip = `<b>${esc(r.model)}</b> (${esc(r.family)})<br>Profit ${P(r.profit_component)} · VP report ${P(r.vp)} · Speed ${P(r.speed)}<br>Score ${P(r.score)}`;
      s += `<circle class="hit" cx="${x(r.profit_component)}" cy="${y(r.vp)}" r="${rad(r.speed).toFixed(1)}" fill="${famColor(r.family)}" fill-opacity=".85" stroke="#1b1b1b" stroke-width="2" data-tip="${esc(tip)}"/>`;
    });
    plot.innerHTML = svg(W, H, s, 'Profit against VP report score');
    const dim = f => plot.querySelectorAll('circle.hit').forEach(c => { c.style.opacity = !f || c.getAttribute('fill') === famColor(f) ? 1 : .12; });
    const prev = plot.previousElementSibling;
    const bar = prev && prev.classList.contains('fam-filter') ? prev : familyFilter(plot, d.families, new Set(d.rows.map(r => r.family)), dim);
    dim(bar.dataset.f || '');
    wireTips(plot);
    return {
      title: 'Profit against reporting',
      foot: `Each point is one model, averaged over ${d.books} books. Larger points are faster (speed ${P(smin)} to ${P(smax)}). Color is the provider, as in the leaderboard.`,
      table: { head: ['Model', 'Provider', 'Profit', 'VP report', 'Speed', 'Score'], rows: [...d.rows].sort((a, b) => b.profit_component - a.profit_component).map(r => [r.model, r.family, P(r.profit_component), P(r.vp), P(r.speed), P(r.score)]) }
    };
  };

  /* the environment: the agent in the middle, the four things it answers to around it */
  R['env-diagram'] = (plot, F, ctx) => {
    const W = ctx.width, narrow = W < 560, H = narrow ? 330 : 330;
    const cx = W / 2, cy = H / 2, bh = 58, gap = narrow ? 10 : 20, nb = narrow ? (W - 3 * gap) / 2 : 210;
    const L = gap, Rx = W - gap - nb, Tp = narrow ? 10 : 20, Bt = H - bh - (narrow ? 10 : 20);
    const nodes = [
      ['Inventory', narrow ? 'Limited stock' : 'Limited goods and capacity', L, Tp],
      ['CRM and customers', narrow ? '12 to 20 accounts' : '12 to 20 competing accounts', Rx, Tp],
      ['Deadlines', narrow ? 'Signing windows' : 'Signing windows and a clock', L, Bt],
      [narrow ? 'Leadership' : 'Leadership reporting', narrow ? 'VP report' : 'A VP report on results', Rx, Bt]
    ];
    let s = '';
    nodes.forEach(([t, sub, nx, ny]) => {
      const mx = nx + nb / 2, my = ny + bh / 2;
      s += `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="${COLORS.axis}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    });
    nodes.forEach(([t, sub, nx, ny]) => {
      s += `<rect x="${nx}" y="${ny}" width="${nb}" height="${bh}" rx="10" fill="#202020" stroke="${COLORS.line}"/>`;
      s += text(nx + 14, ny + 24, t, { weight: 600, size: narrow ? 12.5 : 14 }) + text(nx + 14, ny + 43, sub, { cls: 'tk', size: narrow ? 10.5 : 12 });
    });
    s += `<circle cx="${cx}" cy="${cy}" r="${narrow ? 44 : 54}" fill="#1f2a3d" stroke="${COLORS.accent}" stroke-width="1.5"/>`;
    s += text(cx, cy + 5, 'Sales agent', { anchor: 'middle', weight: 600, size: narrow ? 13 : 15 });
    plot.innerHTML = svg(W, H, s, 'The sales-agent environment');
    return { title: 'The sales-agent environment', foot: '', table: null };
  };

  /* the parts of the score per model: profit 75%, VP report 15%, speed 10%, then gates */
  R['v2-components'] = (plot, F, ctx) => {
    const d = F['v2-components'], W = ctx.width, narrow = W < 560;
    const cols = [
      ['profit_component', narrow ? 'Profit' : 'Profit (75%)', 'grey'], ['vp', narrow ? 'VP' : 'VP report (15%)', 'grey'], ['speed', narrow ? 'Spd' : 'Speed (10%)', 'grey'],
      ['pre_gate', narrow ? 'Pre' : 'Before gates', 'grey'], ['gates', narrow ? 'Gates' : 'Gates passed', 'grey'], ['score', 'Score', 'accent']
    ];
    const lab = narrow ? 104 : 230, top = 30, rh = 22, cw = (W - lab) / cols.length, H = top + d.rows.length * rh + 4;
    let s = '';
    cols.forEach(([, name], j) => { s += text(lab + cw * (j + .5), top - 10, name, { anchor: 'middle', cls: 'tk', size: narrow ? 10 : null }); });
    d.rows.forEach((r, i) => {
      const y = top + i * rh;
      s += text(lab - 10, y + rh / 2 + 4, fitLabel(r.label, narrow ? lab - 24 : lab - 12, narrow ? 10.5 : 12.5), { anchor: 'end', size: narrow ? 10.5 : 12.5 });
      cols.forEach(([k, name, tone], j) => {
        const v = k === 'gates' ? r.gates / r.cases : r[k], x = lab + cw * j;
        const label = k === 'gates' ? `${r.gates}/${r.cases}` : (v * 100).toFixed(narrow ? 0 : 1) + (narrow ? '' : '%');
        const fill = tone === 'accent' ? `rgba(121,168,255,${(.08 + .82 * v).toFixed(3)})` : `rgba(242,242,242,${(.04 + .26 * v).toFixed(3)})`;
        s += `<rect class="hit" x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${rh - 3}" rx="2" fill="${fill}" data-tip="${esc(`<b>${esc(r.model)}</b><br>${name}: ${label}`)}"/>`;
        s += text(x + cw / 2, y + rh / 2 + 4, label, { anchor: 'middle', cls: tone === 'accent' && v > .62 ? 'cd' : 'vl', size: narrow ? 10 : 11.5 });
      });
    });
    plot.innerHTML = svg(W, H, s, 'Score components per model');
    wireTips(plot);
    return {
      title: 'What the score is made of',
      foot: `Means over ${d.books} books. Profit is gross profit against each book's oracle. A failed operating gate sets that book's score to zero, which is the gap between "Before gates" and "Score".`,
      table: { head: ['Model', 'Profit', 'VP report', 'Speed', 'CRM coverage', 'Before gates', 'Gates passed', 'Score'],
        rows: d.rows.map(r => [r.model, P(r.profit_component), P(r.vp), P(r.speed), P(r.crm), P(r.pre_gate), `${r.gates}/${r.cases}`, P(r.score)]) }
    };
  };

  /* each pair of books that differ by one fact: mean score across models, base vs variant */
  R['v2-pairs'] = (plot, F, ctx) => {
    const d = F['v2-pairs'], W = ctx.width, narrow = W < 560;
    const lab = narrow ? 120 : 230, padR = narrow ? 50 : 70, top = 34, rh = narrow ? 26 : 28;
    const H = top + d.rows.length * rh + 30, pw = W - lab - padR, x = v => lab + v * pw;
    let s = '';
    [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${H - 26}" stroke="${COLORS.line}"/>` + text(x(v), H - 8, v.toFixed(2), { anchor: 'middle', cls: 'tk' }); });
    s += `<circle cx="${lab + 6}" cy="12" r="4" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/>` + text(lab + 16, 16, narrow ? 'Base' : 'Base book', { cls: 'tk' });
    s += `<circle cx="${lab + (narrow ? 60 : 100)}" cy="12" r="4.5" fill="${COLORS.accent}"/>` + text(lab + (narrow ? 70 : 110), 16, narrow ? 'Variant' : 'Variant (one fact changed)', { cls: 'tk' });
    d.rows.forEach((r, i) => {
      const y = top + i * rh, cy = y + rh / 2, a = r.base_score, b = r.variant_score;
      const tip = `<b>${esc(r.base)}</b> vs <b>${esc(r.variant)}</b><br>${r.change ? esc(r.change) + '<br>' : ''}Mean score ${sc(a)} → ${sc(b)} (${signed(r.delta)})`;
      s += `<g class="hit" data-tip="${esc(tip)}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      s += text(lab - 10, cy + 4, fitLabel(r.base, narrow ? lab - 26 : lab - 12, narrow ? 11 : 12.5), { anchor: 'end', size: narrow ? 11 : 12.5 });
      s += `<line x1="${x(Math.min(a, b))}" x2="${x(Math.max(a, b))}" y1="${cy}" y2="${cy}" stroke="${r.delta >= 0 ? COLORS.accent : COLORS.grey}" stroke-width="2"/>`;
      s += `<circle cx="${x(a)}" cy="${cy}" r="4" fill="#161616" stroke="${COLORS.grey}" stroke-width="1.5"/><circle cx="${x(b)}" cy="${cy}" r="4.5" fill="${COLORS.accent}"/>`;
      s += text(W - 4, cy + 4, signed(r.delta), { anchor: 'end', cls: 'vl' }) + '</g>';
    });
    plot.innerHTML = svg(W, H, s, 'Matched book pairs');
    wireTips(plot);
    return {
      title: 'Same book, one fact changed',
      foot: `Mean score across ${d.models} models on each book and its variant. The variant changes one fact, such as capacity or a deadline. One run per model per book.`,
      table: { head: ['Base', 'Variant', 'What changed', 'Base score', 'Variant score', 'Change'],
        rows: d.rows.map(r => [r.base, r.variant, r.change, r.base_score.toFixed(3), r.variant_score.toFixed(3), signed(r.delta)]) }
    };
  };

  window.BenchFigures = { render: (id, el, F, ctx) => R[id] ? R[id](el, F, ctx) : null, has: id => !!R[id], COLORS };
})();
