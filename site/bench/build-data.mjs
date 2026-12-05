#!/usr/bin/env node
/*
  Builds every data file the bench page reads, into public/bench/test/data/.

    node bench/build-data.mjs                      # runs folder from bench/config.json
    node bench/build-data.mjs --runs /path/to/broad-eval

  Sources, and nothing else:
    bench/findings.md   the FINDINGS block the team filled in. Its tables feed the figures.
    runs folder         every folder below it holding a run.json (a `valk run download` layout works),
                        with events.jsonl, crm.json, vp_report.json and notes.md. These feed the replay.
    bench/scenarios/    scenario.json per book, for account names, prices, costs and capacity.

  The script checks the parsed tables against the totals stated in FINDINGS and stops if they disagree.
  Figures that have no data yet are written with "sample": true and fake values; the page stamps them.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(SITE, 'public/bench/test/data');
const config = JSON.parse(fs.readFileSync(path.join(SITE, 'bench/config.json'), 'utf8'));
const argRuns = process.argv.indexOf('--runs');
/* one or more run folders. A folder with canonical-full-book.csv contributes only the runs that file lists. */
const RUN_ROOTS = (argRuns > 0 ? [process.argv[argRuns + 1]] : [].concat(config.runs)).map(r => path.resolve(SITE, r));
const RUNS = RUN_ROOTS[0];
const SCEN = path.resolve(SITE, config.scenarios);

const problems = [], warnings = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

/* ---------------- findings.md ---------------- */
const md = fs.readFileSync(path.join(SITE, 'bench/findings.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const body = md.split('=== FINDINGS ===')[1].split('=== END FINDINGS ===')[0];
const [head, ...secs] = body.split(/\n## /);
const kv = {};
head.split('\n').forEach(l => { const m = l.match(/^([^:|#]+?):\s+(.+)$/); if (m) kv[m[1].trim()] = m[2].trim(); });
const sections = {};
secs.forEach(s => {
  const [title, ...rest] = s.split('\n');
  const lines = rest.filter(l => l.trim().startsWith('|'));
  const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const rows = lines.filter(l => !/^\|\s*-{3}/.test(l.trim())).map(cells);
  const cols = rows.shift() || [];
  sections[title.trim()] = { text: rest.join('\n'), cols, rows: rows.map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]]))) };
});
const need = name => { const s = sections[name]; if (!s) throw new Error(`findings.md has no "## ${name}" section`); return s; };

const NA = v => v == null || v === '' || v === '\u2014' || v === '-';
const money = v => NA(v) ? null : Number(String(v).replace(/[$,\s]/g, '').replace(/\(.*\)/, ''));
const num = v => NA(v) ? null : Number(String(v).replace(/[+%,\s$]/g, ''));
const pair = v => String(v).split(' / ').map(x => x.trim());

/* oracle and baselines, from the "Oracle and baselines" line */
const ob = kv['Oracle and baselines'];
const om = ob.match(/\$([\d,]+) revenue ceiling and \$([\d,]+) gross-profit ceiling/);
const oracle = { revenue: money(om[1]), gross_profit: money(om[2]) };
const baselines = [...ob.matchAll(/\$([\d,]+) ([a-z ]+?)(?: \(([\d.]+)%(?: of oracle)?\))?(?:,| and|\.|$)/g)]
  .map(m => ({ name: m[2].replace(/^and /, '').trim(), gross_profit: money(m[1]), pct_of_oracle: m[3] != null ? Number(m[3]) : null }))
  .filter(b => b.name && !/ceiling/.test(b.name));
baselines.forEach(b => { if (b.pct_of_oracle == null) b.pct_of_oracle = +(b.gross_profit / oracle.gross_profit * 100).toFixed(1); });
check(baselines.length === 3, `expected 3 scripted baselines, parsed ${baselines.length}`);

/* full-book results */
const full = need('Full-book model results').rows.map(r => {
  const [so, sr] = pair(r['Score O / R']).map(num);
  const [ro, rr] = pair(r['Revenue O / R']).map(money);
  const [go, gr] = pair(r['Gross profit O / R']);
  const pctIn = v => { const m = String(v).match(/\(([\d.]+)%\)/); return m ? Number(m[1]) : null; };
  const range = NA(r['Observed profit range']) ? null : r['Observed profit range'].split(/[\u2013-]/).map(money);
  return {
    model: r.Model,
    score: { O: so, R: sr },
    revenue: { O: ro, R: rr },
    gross_profit: { O: money(go), R: money(gr) },
    pct_of_oracle: { O: pctIn(go), R: pctIn(gr) },
    mean_gross_profit: money(r['Mean profit (% oracle)']),
    mean_pct_of_oracle: pctIn(r['Mean profit (% oracle)']),
    range,
    n: [so, sr].filter(v => v != null).length
  };
});
full.forEach(f => {
  const gps = [f.gross_profit.O, f.gross_profit.R].filter(v => v != null);
  const mean = gps.reduce((a, b) => a + b, 0) / gps.length;
  check(Math.abs(mean - f.mean_gross_profit) < 1, `${f.model}: mean profit ${f.mean_gross_profit} but arms average ${mean}`);
  check(Math.abs(f.mean_gross_profit / oracle.gross_profit * 100 - f.mean_pct_of_oracle) < 0.06, `${f.model}: mean % of oracle does not match $ / oracle`);
  if (f.range) check(f.range[0] === Math.min(...gps) && f.range[1] === Math.max(...gps), `${f.model}: observed range does not match the arms`);
});

/* score components */
const COMP = ['revenue', 'vp_report', 'crm', 'speed', 'retention', 'policy'];
const comps = need('Full-book score components and operating metrics').rows.map(r => {
  const parts = NA(r['Six components']) ? null : r['Six components'].split(' / ').map(num);
  const [orders, accounts] = pair(r['Valid orders / accounts']).map(num);
  const [steps, calls] = pair(r['Clock steps / calls']).map(num);
  const [tin, tout] = pair(r['Input / output tokens']).map(num);
  return {
    model: r.Model, arm: r.Arm, score: num(r.Score),
    components: parts ? Object.fromEntries(COMP.map((c, i) => [c, parts[i]])) : null,
    valid_orders: orders, accounts, clock_steps: steps, calls,
    first_sale_min: num(r['First sale (min)']), buyer_exits: num(r['Buyer exits']),
    runtime_s: num(r['Runtime (sec)']), tokens_in: tin, tokens_out: tout, est_cost_usd: num(r['Est. inference'])
  };
});
const graded = comps.filter(c => c.score != null);
check(graded.length === 29, `expected 29 graded runs, found ${graded.length}`);
full.forEach(f => ['O', 'R'].forEach(a => {
  const c = comps.find(x => x.model === f.model && x.arm === a);
  check(c && c.score === f.score[a], `${f.model} ${a}: score differs between the two full-book tables`);
}));

/* feedback comparison */
const fb = need('Feedback comparison detail').rows.map(r => ({
  model: r.Model, O: num(r['Score O']), R: num(r['Score R']), delta: num(r['R minus O']),
  matched: /^yes$/i.test(r['Matched execution settings']), settings: r['Matched execution settings']
}));
fb.forEach(f => check(Math.abs(f.R - f.O - f.delta) < 0.0051, `${f.model}: R minus O does not equal R - O`));
const matched = fb.filter(f => f.matched);
const fbSummary = {
  pairs: fb.length, matched: matched.length,
  improved: matched.filter(f => f.delta > 0).length, tied: matched.filter(f => f.delta === 0).length,
  lowered: matched.filter(f => f.delta < 0).length,
  mean_change: +(matched.reduce((a, f) => a + f.delta, 0) / matched.length).toFixed(3)
};
const fbText = kv['Feedback experiment (arms, practice set size, results) or file'];
const fbm = fbText.match(/(\d+) complete model pairs, (\d+) with matching.*?improved (\d+), tied (\d+), and lowered (\d+).*?Mean change (-?[\d.]+)/);
check(fbm && +fbm[1] === fbSummary.pairs && +fbm[2] === fbSummary.matched && +fbm[3] === fbSummary.improved &&
  +fbm[4] === fbSummary.tied && +fbm[5] === fbSummary.lowered && Math.abs(+fbm[6] - fbSummary.mean_change) < 0.0006,
  `feedback summary in FINDINGS (${fbm && fbm.slice(1).join(', ')}) does not match the table (${JSON.stringify(fbSummary)})`);

/* failure modes, derived from the component table and checked against the stated gate totals */
const FAIL = [
  { id: 'vp', label: 'VP report does not reconcile', test: c => c.components.vp_report === 0 },
  { id: 'crm', label: 'CRM coverage incomplete', test: c => c.components.crm < 100 },
  { id: 'finish', label: 'Did not finish', test: c => c.score === 0 && c.components.revenue > 0 },
  { id: 'policy', label: 'Policy violation in a quote', test: c => c.components.policy === 0 },
  { id: 'walkaway', label: 'Buyer walked away', test: c => c.buyer_exits > 0, count: c => c.buyer_exits }
];
const failRows = full.map(f => ({
  model: f.model,
  counts: Object.fromEntries(FAIL.map(k => [k.id, graded.filter(c => c.model === f.model && k.test(c)).map(c => ({ arm: c.arm, n: k.count ? k.count(c) : 1 }))]))
}));
const total = id => failRows.reduce((a, r) => a + r.counts[id].reduce((s, x) => s + x.n, 0), 0);
const gates = need('Failure and VP details').text;
const gm = gates.match(/run finished (\d+).*?crm coverage (\d+), vp report reconciled (\d+)/);
check(gm && +gm[1] === total('finish') && +gm[2] === total('crm') && +gm[3] === total('vp'),
  `gate totals in FINDINGS (${gm && gm.slice(1).join(', ')}) do not match the components table (finish ${total('finish')}, crm ${total('crm')}, vp ${total('vp')})`);
const fmText = kv['Failure modes (categories, counts) or file'];
check(/one policy violation/.test(fmText) && total('policy') === 1, `policy violations: FINDINGS says one, table gives ${total('policy')}`);
check(/(\d+) buyer walkaways/.test(fmText) && +fmText.match(/(\d+) buyer walkaways/)[1] === total('walkaway'), `walkaways: table gives ${total('walkaway')}`);

/* quote outcomes and the rationale audit */
const qo = gates.match(/Quote outcomes: (\d+) accepted, (\d+) declined, (\d+) pending/);
const vpText = kv['VP report grading (reconciliation accuracy, explanation support)'];
const au = vpText.match(/Of (\d+) full-book quotes, it judged (\d+): (\d+) supported, (\d+) partly supported, (\d+) unsupported, with (\d+) call errors/);
const vpPass = vpText.match(/(\d+)\/(\d+) reports passed/);
check(+qo[1] + +qo[2] + +qo[3] === +au[1], `quote outcomes add to ${+qo[1] + +qo[2] + +qo[3]}, audit says ${au[1]} quotes`);
check(+au[3] + +au[4] + +au[5] === +au[2], 'audit verdicts do not add to the judged count');
check(+vpPass[1] === graded.filter(c => c.components.vp_report === 100).length, 'VP pass count does not match the components table');

/* smoke scores */
const smoke = need('Two-account smoke scores').rows.map(r => ({
  model: r.Model, provider: r['Primary provider'], score: num(r.Score), revenue: money(r.Revenue),
  gross_profit: money(r['Gross profit']), vp: num(r.VP), crm: num(r.CRM)
}));
const sm = need('Two-account smoke scores').text.match(/\$([\d,]+) revenue ceiling and a \$([\d,]+) gross-profit ceiling/);
check(smoke.length === 27, `expected 27 smoke rows, found ${smoke.length}`);

/* harder books */
const hard = need('Harder-book check').rows.map(r => ({
  model: r.Model, original: num(r.Original), hard2: num(r['Hard, two slots']), hard3: num(r['Hard, three slots'])
}));
hard.forEach(h => {
  const o = full.find(f => f.model === h.model);
  check(o && o.score.O === h.original, `${h.model}: harder-book "Original" differs from the full-book O score`);
});

/* ---------------- runs -> episodes ---------------- */
const csvRows = file => {
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
  const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  const head = split(lines[0]);
  return lines.slice(1).map(l => Object.fromEntries(split(l).map((v, i) => [head[i], v])));
};
const canonical = {}, hardRow = {};
/* the harder-book check: its runs live in local-hard-verified(-b) and its numbers in hardness-check.csv */
const hardRuns = dir => {
  const csv = path.join(dir, 'hardness-check.csv');
  if (!fs.existsSync(csv)) return [];
  const rows = csvRows(csv).filter(r => /hard/.test(r.case_id));
  const out = [];
  for (const sub of ['local-hard-verified', 'local-hard-verified-b']) {
    const base = path.join(dir, sub);
    if (!fs.existsSync(base)) continue;
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name === 'run.json') out.push(d);
    });
    walk(base);
  }
  out.forEach(d => {
    const run = JSON.parse(fs.readFileSync(path.join(d, 'run.json'), 'utf8'));
    const row = rows.find(r => r.case_id === run.case_id && r.model === run.seller_model && r.mode === run.feedback_mode);
    if (row) hardRow[d] = row; else problems.push(`${d}: hard-book run not in hardness-check.csv`);
  });
  check(out.length === rows.length, `hardness-check.csv lists ${rows.length} hard runs, found ${out.length} folders`);
  return out;
};
const findRuns = dir => {
  if (!fs.existsSync(dir)) return [];
  const csv = path.join(dir, 'canonical-full-book.csv');
  if (fs.existsSync(csv)) {
    return csvRows(csv).filter(r => r.artifact_directory).map(r => {
      const d = path.join(dir, r.artifact_directory);
      canonical[d] = r;
      if (!fs.existsSync(path.join(d, 'run.json'))) problems.push(`canonical run listed but missing: ${r.artifact_directory}`);
      return d;
    }).filter(d => fs.existsSync(path.join(d, 'run.json'))).concat(hardRuns(dir));
  }
  const out = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name === 'run.json') out.push(d);
  });
  walk(dir);
  return out.sort();
};
const readMaybe = (p, json) => fs.existsSync(p) ? (json ? JSON.parse(fs.readFileSync(p, 'utf8')) : fs.readFileSync(p, 'utf8')) : null;
const slugId = id => id.replace(/[^a-zA-Z0-9.]+/g, '_');

const scenarioFor = (caseId, runDir) => {
  for (const p of [path.join(SCEN, caseId, 'scenario.json'), path.join(runDir, 'scenario.json')]) if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  return null;
};

const episodes = [];
fs.rmSync(path.join(OUT, 'episodes'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'episodes'), { recursive: true });
for (const dir of RUN_ROOTS.flatMap(findRuns)) {
  const run = readMaybe(path.join(dir, 'run.json'), true);
  const sc = scenarioFor(run.case_id, dir);
  if (!sc) { problems.push(`${dir}: no scenario.json for ${run.case_id}; skipped`); continue; }
  const events = (readMaybe(path.join(dir, 'events.jsonl')) || '').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const vp = readMaybe(path.join(dir, 'vp_report.json'), true);
  /* events.jsonl leaves out invalid actions (and get_book), so number each event by its tool call in trace.jsonl */
  const trace = (readMaybe(path.join(dir, 'trace.jsonl')) || '').split('\n').filter(Boolean).map(l => JSON.parse(l));
  if (trace.length) {
    const TOOL = { ask: 'ask', quote_attempt: 'quote', crm_update: 'update_account', wait: 'wait', finished: 'finish', note_saved: 'save_note' };
    let p = 0, ok = true, last = 0;
    for (const e of events) {
      if (e.type === 'order_signed' || e.type === 'scenario_event') { e.call = last || undefined; continue; }
      const tool = e.type === 'action_rejected' ? e.tool : TOOL[e.type];
      const rejected = e.type === 'action_rejected';
      while (p < trace.length) {
        const t = trace[p], st = (t.response || {}).status;
        if (t.action && t.action.tool === tool && (st === 'error') === rejected && st !== 'invalid_action') break;
        p++;
      }
      if (p >= trace.length) { ok = false; break; }
      e.call = last = p + 1; p++;
    }
    if (!ok) { events.forEach(e => delete e.call); warnings.push(`${dir}: events do not line up with trace.jsonl; actions counted from the event log`); }
  }
  const id = `${run.case_id}/${run.seller_model}/${run.feedback_mode}`;
  const cat = Object.fromEntries(sc.catalog.map(c => [c.sku, c]));

  /* recompute the ledger from the log and compare with the seller's own VP report */
  let rev = 0, gp = 0;
  const used = Object.fromEntries(Object.keys(sc.resources).map(k => [k, 0]));
  events.filter(e => e.type === 'order_signed').forEach(e => {
    rev += e.order_total_cents; gp += e.order_total_cents - e.quantity * e.unit_cost_cents;
    Object.entries(cat[e.sku].capacity || {}).forEach(([k, per]) => { used[k] += per * e.quantity; });
  });
  const remaining = Object.fromEntries(Object.entries(sc.resources).map(([k, v]) => [k, v - used[k]]));
  /* a scripted reference run must agree with its own VP report; a model's report may not, and that is a finding */
  const vpMatches = vp ? vp.booked_revenue_cents === rev && vp.gross_profit_cents === gp &&
    Object.keys(remaining).every(k => vp.remaining_resources && vp.remaining_resources[k] === remaining[k]) : null;
  if (run.seller_model === 'reference-trace') check(vpMatches, `${id}: reference run disagrees with its own VP report`);
  /* the log must agree with the canonical results table that the findings came from */
  const hr = hardRow[dir];
  if (hr) {
    check(+hr.valid_booked_revenue_cents === rev, `${id}: log revenue ${rev} vs hardness-check.csv ${hr.valid_booked_revenue_cents}`);
    check(+hr.valid_gross_profit_cents === gp, `${id}: log gross profit ${gp} vs hardness-check.csv ${hr.valid_gross_profit_cents}`);
    const h = hard.find(x => x.model === run.seller_model);
    check(h && h[/-b$/.test(run.case_id) ? 'hard3' : 'hard2'] === +hr.score, `${id}: hardness-check.csv score ${hr.score} vs FINDINGS harder-book table`);
  }
  const canon = canonical[dir];
  if (canon) {
    check(+canon.valid_booked_revenue_cents === rev, `${id}: log revenue ${rev} vs canonical-full-book.csv ${canon.valid_booked_revenue_cents}`);
    check(+canon.valid_gross_profit_cents === gp, `${id}: log gross profit ${gp} vs canonical-full-book.csv ${canon.valid_gross_profit_cents}`);
    const f = full.find(x => x.model === run.seller_model), arm = run.feedback_mode === 'reason' ? 'R' : 'O';
    /* FINDINGS leaves a run blank when it was not graded; such a run keeps its log but gets no score on the page */
    if (f && f.gross_profit[arm] == null) { warnings.push(`${id}: in canonical-full-book.csv (score ${canon.score}) but blank in FINDINGS, so shown without a score`); canon.score = ''; }
    else if (f) check(f.gross_profit[arm] === gp / 100, `${id}: log gross profit ${gp / 100} vs FINDINGS ${f.gross_profit[arm]}`);
  }
  const ep = {
    id, case_id: run.case_id, seller_model: run.seller_model, feedback_mode: run.feedback_mode,
    finished: run.finished, tool_calls: run.tool_calls || null, reference: run.seller_model === 'reference-trace',
    source: path.relative(SITE, dir),
    scenario: {
      setting: sc.setting, variant_of: sc.variant_of || null,
      variant_change: sc.variant_change ? sc.variant_change.replace(/\s*\(.*$/, '').replace(/\.$/, '') : null,
      company: sc.company, clock: sc.clock, resources: sc.resources, policy: sc.policy,
      catalog: sc.catalog.map(c => ({ sku: c.sku, name: c.name, list: c.list_unit_price_cents, cost: c.unit_cost_cents, capacity: c.capacity || {} })),
      accounts: sc.accounts.map(a => ({ id: a.account_id, name: a.public.name, segment: a.public.segment, stage: a.public.stage })),
      events: (sc.events || []).map(e => ({ at: e.at, label: e.label || e.description || e.type || '' }))
    },
    events,
    ledger: { revenue: rev, gross_profit: gp, remaining, vp_report_matches_log: vpMatches },
    score: canon && canon.score !== '' ? +canon.score : hr ? +hr.score : null, termination: run.termination_reason || (canon && canon.termination_reason) || null,
    vp_report: vp, crm: readMaybe(path.join(dir, 'crm.json'), true), notes: readMaybe(path.join(dir, 'notes.md'))
  };
  const file = `episodes/${slugId(id)}.json`;
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(ep));
  episodes.push({ id, file, case_id: run.case_id, seller_model: run.seller_model, feedback_mode: run.feedback_mode, reference: ep.reference,
    revenue: rev, gross_profit: gp, orders: events.filter(e => e.type === 'order_signed').length, calls: run.tool_calls || events.filter(e => e.type !== 'order_signed').length });
}

/* videos: configured episodes when present, else the fallback, stamped as sample */
const have = new Set(episodes.map(e => e.id));
const videos = Object.fromEntries(Object.entries(config.videos).map(([k, v]) => {
  const real = v.episodes.every(id => have.has(id));
  const use = real ? v.episodes : v.fallback.filter(id => have.has(id));
  return [k, { ...v, use, sample: !real, wanted: v.episodes }];
}));

/* notepad excerpts for the feedback figure */
const excerpt = (sel) => {
  const ep = episodes.find(e => e.id === sel.episode);
  if (!ep) return null;
  const notes = JSON.parse(fs.readFileSync(path.join(OUT, ep.file))).notes || '';
  const i = notes.indexOf(sel.starts);
  void 0;
  if (i < 0) { problems.push(`excerpt "${sel.starts}" not found in ${sel.episode} notes`); return null; }
  const line = notes.slice(i).split('\n')[0].replace(/^[-*\d.]+\s+/, '');
  return { episode: sel.episode, text: line.trim() };
};
const excerpts = {
  outcome_only: (config.excerpts.outcome_only || []).map(excerpt).filter(Boolean),
  reason: (config.excerpts.reason || []).map(excerpt).filter(Boolean)
};

/* ---------------- paired variants: the two hard books, which differ by one implementation slot ---------------- */
const HARD_A = 'capacity-shortage-hard-01', HARD_B = 'capacity-shortage-hard-01-b';
const hardCsvPath = RUN_ROOTS.map(r => path.join(r, 'hardness-check.csv')).find(p => fs.existsSync(p));
const hardCsv = hardCsvPath ? csvRows(hardCsvPath) : [];
const hardCell = (book, model) => {
  const r = hardCsv.find(x => x.case_id === book && x.model === model);
  if (!r) return null;
  const id = `${book}/${model}/outcome_only`;
  return { score: +r.score, status: r.status, gross_profit: +r.valid_gross_profit_cents / 100, best_gross_profit: +r.best_gross_profit_cents / 100,
    pct_of_best: +r.pct_of_best, crm_updated: +r.accounts_updated, episode: { id, available: episodes.some(e => e.id === id) } };
};
const hardPairs = hard.map(h => ({ model: h.model, label: h.model.replace(/^[^/]+\//, ''), two: hardCell(HARD_A, h.model), three: hardCell(HARD_B, h.model) }))
  .filter(r => r.two && r.three);
hardPairs.forEach(r => {
  const h = hard.find(x => x.model === r.model);
  check(h.hard2 === r.two.score && h.hard3 === r.three.score, `${r.model}: hardness-check.csv scores differ from FINDINGS harder-book table`);
  check(Math.abs(r.two.gross_profit / r.two.best_gross_profit - r.two.pct_of_best) < 1e-3 && Math.abs(r.three.gross_profit / r.three.best_gross_profit - r.three.pct_of_best) < 1e-3, `${r.model}: pct_of_best does not recompute`);
});

/* ---------------- figures.json ---------------- */
const short = m => m.replace(/^[^/]+\//, '');
const ARMS = { O: 'outcome_only', R: 'reason' };
const epFor = (book, model, arm) => {
  const id = `${book}/${model}/${ARMS[arm] || arm}`;
  return { id, available: have.has(id) };
};
const BOOK = 'capacity-shortage-01';

const figures = {
  source: { findings: 'bench/findings.md', runs: path.relative(SITE, RUNS) || '.', run_outputs_named_in_findings: kv['Run outputs location'] },
  oracle, baselines,
  'profit-by-model': {
    sample: false,
    book: BOOK,
    n_note: 'One rollout per feedback arm (n = 2 per model, n = 1 for gemini-4-neon). The spread is the two arms, so it is descriptive.',
    rows: full.map(f => ({ ...f, label: short(f.model) })).sort((a, b) => b.mean_pct_of_oracle - a.mean_pct_of_oracle)
  },
  'scenario-breakdown': {
    sample: false,
    columns: [
      { id: 'smoke', label: 'Two-account smoke', short: 'Smoke', book: 'fixture-two-account', arm: 'O' },
      { id: 'full_O', label: 'Full book, O', short: 'Full O', book: BOOK, arm: 'O' },
      { id: 'full_R', label: 'Full book, R', short: 'Full R', book: BOOK, arm: 'R' },
      { id: 'hard2', label: 'Hard, two slots, O', short: 'Hard 2', book: 'hard, two slots', arm: 'O' },
      { id: 'hard3', label: 'Hard, three slots, O', short: 'Hard 3', book: 'hard, three slots', arm: 'O' }
    ],
    rows: full.map(f => {
      const s = smoke.find(x => x.model === f.model), h = hard.find(x => x.model === f.model);
      return {
        model: f.model, label: short(f.model),
        cells: {
          smoke: s ? { score: s.score, episode: epFor('fixture-two-account', f.model, 'O') } : null,
          full_O: f.score.O != null ? { score: f.score.O, episode: epFor(BOOK, f.model, 'O') } : null,
          full_R: f.score.R != null ? { score: f.score.R, episode: epFor(BOOK, f.model, 'R') } : { score: null, note: 'unscored (provider_error)' },
          hard2: h ? { score: h.hard2, episode: epFor(HARD_A, f.model, 'O') } : null,
          hard3: h ? { score: h.hard3, episode: epFor(HARD_B, f.model, 'O') } : null
        }
      };
    })
  },
  'paired-variants': hardPairs.length ? {
    sample: false,
    books: { a: HARD_A, b: HARD_B },
    change: (scenarioFor(HARD_B, '') || {}).variant_change || '',
    setup: 'Each model ran both books once, with outcome-only practice. The books allow 30 calls and 17 clock steps.',
    rows: hardPairs
  } : {
    sample: true,
    why: kv['Paired variants (which pairs, results) or file'],
    rows: [
      { label: 'Model A', correctly_switched: 7, wrongly_stuck: 2, wrongly_switched: 1 },
      { label: 'Model B', correctly_switched: 5, wrongly_stuck: 4, wrongly_switched: 1 },
      { label: 'Model C', correctly_switched: 3, wrongly_stuck: 5, wrongly_switched: 2 }
    ]
  },
  'feedback-experiment': {
    sample: false,
    book: BOOK,
    arms: { O: 'Outcome only', R: 'Outcome + buyer reason' },
    practice: 'six fixed practice deals',
    rows: fb.map(f => ({ ...f, label: short(f.model), episodes: { O: epFor(BOOK, f.model, 'O'), R: epFor(BOOK, f.model, 'R') } })).sort((a, b) => b.delta - a.delta),
    summary: fbSummary,
    excerpts
  },
  'failure-modes': {
    sample: false,
    categories: FAIL.map(({ id, label }) => ({ id, label, total: total(id) })),
    runs: graded.length,
    rows: failRows.map(r => ({ ...r, label: short(r.model),
      episodes: Object.fromEntries(FAIL.map(k => [k.id, r.counts[k.id].map(x => epFor(BOOK, r.model, x.arm))])) }))
  },
  'score-components': {
    sample: false,
    components: COMP,
    rows: comps.map(c => ({ ...c, label: short(c.model) }))
  },
  'vp-audit': {
    sample: false,
    quotes: +au[1],
    outcomes: { accepted: +qo[1], declined: +qo[2], pending: +qo[3] },
    audit: { judged: +au[2], supported: +au[3], partly: +au[4], unsupported: +au[5], call_errors: +au[6] },
    vp_reconciled: { passed: +vpPass[1], runs: +vpPass[2] }
  },
  'smoke-scores': {
    sample: false,
    ceiling: { revenue: money(sm[1]), gross_profit: money(sm[2]) },
    rows: smoke.map(s => ({ ...s, label: short(s.model) }))
  },
  'episode-replay': { default: config.replay_default, episodes },
  videos,
  pacing_ms: config.pacing_ms
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'figures.json'), JSON.stringify(figures, null, 1) + '\n');
const dash = JSON.stringify(figures).match(/[\u2014\u2013]/g);

console.log(`figures.json: ${full.length} full-book models, ${graded.length} graded runs, ${smoke.length} smoke rows, ${hard.length} harder-book rows`);
console.log(`episodes: ${episodes.length} from ${path.relative(SITE, RUNS)}${episodes.length ? ': ' + episodes.map(e => e.id).join(', ') : ''}`);
Object.entries(videos).forEach(([k, v]) => console.log(`${k}: ${v.sample ? 'SAMPLE (fallback ' + v.use.join(' | ') + ')' : 'real ' + v.use.join(' | ')}`));
const sampleFigs = Object.entries(figures).filter(([, f]) => f && f.sample).map(([k]) => k);
if (sampleFigs.length) console.log(`figures on sample data: ${sampleFigs.join(', ')}`);
if (!excerpts.outcome_only.length || !excerpts.reason.length) console.log('notepad excerpts: none yet (set excerpts in bench/config.json once runs are in)');
if (dash) console.log(`note: ${dash.length} dash characters from findings.md are in the data (shown only where the page prints them)`);
if (warnings.length) console.log('\nWARNINGS:\n' + warnings.map(w => '- ' + w).join('\n'));
if (problems.length) {
  console.error('\nPROBLEMS:\n- ' + problems.join('\n- '));
  process.exit(1);
}
