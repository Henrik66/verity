#!/usr/bin/env node
/*
  Builds the data for the v2 bench page (public/bench/v2/data/) from the 36-book eval.

    node bench/build-data-v2.mjs [--eval bench/v2-eval]

  Inputs, all in the eval folder (keep it outside public/, it holds raw logs):
    results.json   per-model and per-episode results, the source of every figure number
    findings.md    the FINDINGS write-up; every table it shares with results.json is cross-checked
    tasks/<case>/environment/scenario.json   the book each episode was played on
    <artifacts>/   the run folder of each featured episode (run.json, events.jsonl, trace.jsonl, ...)

  Featured episodes and pacing come from bench/config-v2.json. Exits 1 on any mismatch.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const EVAL = path.resolve(SITE, args.includes('--eval') ? args[args.indexOf('--eval') + 1] : 'bench/v2-eval');
const PAGE = args.includes('--page') ? args[args.indexOf('--page') + 1] : 'v2';
const OUT = path.join(SITE, PAGE === 'main' ? 'public/bench' : `public/bench/${PAGE}`, 'data');
const config = JSON.parse(fs.readFileSync(path.join(SITE, 'bench/config-v2.json'), 'utf8'));
const R = JSON.parse(fs.readFileSync(path.join(EVAL, 'results.json'), 'utf8'));
const md = fs.readFileSync(path.join(EVAL, 'findings.md'), 'utf8');

const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

/* ---------- findings.md tables ---------- */
const tables = [];
{
  const lines = md.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('|') || !(lines[i + 1] || '').startsWith('| ---')) continue;
    const split = l => l.split('|').slice(1, -1).map(c => c.trim());
    const head = split(lines[i]);
    const rows = [];
    for (i += 2; i < lines.length && lines[i].startsWith('|'); i++) rows.push(Object.fromEntries(split(lines[i]).map((c, j) => [head[j], c])));
    tables.push({ head, rows });
  }
}
const table = first => tables.find(t => t.head[0] === first.split(',')[0] && first.split(',').slice(1).every((h, j) => t.head[j + 1] === h));
const pct = s => +String(s).replace('%', '');
const usd = s => +String(s).replace(/[$,]/g, '');

/* ---------- models ---------- */
const short = m => m.replace(/^[^/]+\//, '');
/* provider family for color: seven named families, the labs with one or two models share "Other" */
const FAMILIES = ['OpenAI', 'Anthropic', 'Google', 'DeepSeek', 'Moonshot', 'Z.ai GLM', 'Qwen', 'Other'];
const family = m => /^gpt-/.test(m) ? 'OpenAI' : /^claude-/.test(m) ? 'Anthropic' : /^gemini-/.test(m) ? 'Google'
  : /^deepseek-ai\//.test(m) ? 'DeepSeek' : /^moonshotai\//.test(m) ? 'Moonshot' : /^(zai-org\/|nvidia\/GLM)/.test(m) ? 'Z.ai GLM'
  : /^Qwen\//.test(m) ? 'Qwen' : 'Other';
const models = R.models;
check(models.length === 26, `expected 26 models, found ${models.length}`);
check(R.episodes.length === 936, `expected 936 episodes, found ${R.episodes.length}`);

const scoreT = table('Model,Score,95% interval');
const vpT = table('Model,VP score,Totals');
check(scoreT && scoreT.rows.length === models.length, 'score table missing or wrong length in findings.md');
check(vpT && vpT.rows.length === models.length, 'VP table missing or wrong length in findings.md');

const epsOf = m => R.episodes.filter(e => e.model === m);
const rows = models.map(m => {
  const eps = epsOf(m.model);
  const mean = f => eps.reduce((a, e) => a + f(e), 0) / eps.length;
  return {
    model: m.model, label: short(m.model), family: family(m.model),
    score: m.mean_score, ci: m.paired_bootstrap_95_ci, pre_gate: m.mean_score_before_gates,
    profit_share: m.gross_profit_oracle_share, gross_profit: m.gross_profit_cents / 100, oracle_profit: m.oracle_profit_cents / 100,
    profit_component: mean(e => (e.score_components || {}).gross_profit || 0),
    vp: m.mean_vp, speed: m.mean_speed, crm: m.crm_coverage, gates: m.gates_passed, cases: eps.length,
    failed_gates: m.failed_gates
  };
});

/* cross-check every shared number with findings.md, at the precision findings.md prints */
rows.forEach(r => {
  const s = scoreT && scoreT.rows.find(x => x.Model === r.model);
  const v = vpT && vpT.rows.find(x => x.Model === r.model);
  check(s, `${r.model}: not in the findings score table`);
  check(v, `${r.model}: not in the findings VP table`);
  if (s) {
    check(near(pct(s.Score), r.score * 100, 0.006), `${r.model}: score ${r.score} vs findings ${s.Score}`);
    const [lo, hi] = s['95% interval'].split('–').map(pct);
    check(near(lo, r.ci[0] * 100, 0.006) && near(hi, r.ci[1] * 100, 0.006), `${r.model}: CI ${r.ci} vs findings ${s['95% interval']}`);
    check(near(pct(s['% of oracle']), r.profit_share * 100, 0.006), `${r.model}: oracle share ${r.profit_share} vs findings ${s['% of oracle']}`);
    check(near(usd(s['Gross profit']), r.gross_profit, 0.005), `${r.model}: gross profit ${r.gross_profit} vs findings ${s['Gross profit']}`);
    check(near(pct(s['Pre-gate mean']), r.pre_gate * 100, 0.006), `${r.model}: pre-gate ${r.pre_gate} vs findings ${s['Pre-gate mean']}`);
  }
  if (v) {
    check(near(pct(v['VP score']), r.vp * 100, 0.06), `${r.model}: VP ${r.vp} vs findings ${v['VP score']}`);
    check(near(pct(v.Speed), r.speed * 100, 0.06), `${r.model}: speed ${r.speed} vs findings ${v.Speed}`);
    check(near(pct(v['CRM coverage']), r.crm * 100, 0.06), `${r.model}: CRM ${r.crm} vs findings ${v['CRM coverage']}`);
    check(v['Gates passed'] === `${r.gates}/36`, `${r.model}: gates ${r.gates} vs findings ${v['Gates passed']}`);
  }
  /* the model mean is the mean of its 36 episode scores */
  const eps = epsOf(r.model);
  check(eps.length === 36, `${r.model}: ${eps.length} episodes, expected 36`);
  check(near(eps.reduce((a, e) => a + e.score, 0) / eps.length, r.score, 0.0001), `${r.model}: mean of episode scores differs from mean_score`);
});

/* ---------- scripted baselines ---------- */
const BASE = { first_come: 'first come', discount_first: 'discount first', greedy_by_value_briefed: 'greedy by value briefed' };
const baseShare = R.scripted_baselines.mean_share_of_oracle_profit;
const baselines = Object.entries(BASE).map(([k, label]) => {
  const v = baseShare[k];
  const m = md.match(new RegExp(`- ${label} ([\\d.]+)% of profit oracle`));
  check(m && near(+m[1], v > 1 ? v : v * 100, 0.006), `baseline ${k}: ${v} vs findings ${m && m[1]}`);
  return { id: k, label: label[0].toUpperCase() + label.slice(1), share: v > 1 ? v / 100 : v };
});

/* ---------- matched pairs ---------- */
const pairT = table('Base,Variant,Base score');
check(pairT && pairT.rows.length === 18, 'pairs table missing or not 18 rows');
const caseMean = c => { const eps = R.episodes.filter(e => e.case_id === c); return eps.reduce((a, e) => a + e.score, 0) / eps.length; };
const pairs = (pairT ? pairT.rows : []).map(p => {
  const base = caseMean(p.Base), variant = caseMean(p.Variant);
  check(near(base, +p['Base score'], 0.0006) && near(variant, +p['Variant score'], 0.0006), `pair ${p.Base}: ${base.toFixed(3)} / ${variant.toFixed(3)} vs findings ${p['Base score']} / ${p['Variant score']}`);
  const vc = (R.cases[p.Variant] || {});
  return { base: p.Base, variant: p.Variant, base_score: base, variant_score: variant, delta: variant - base,
    change: (vc.variant_change || '').replace(/\s*\(.*$/, '').replace(/\.$/, ''), setting: (R.cases[p.Base] || {}).setting || '' };
});

/* ---------- featured episodes -> replay files ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'episodes'), { recursive: true });
const slugId = id => id.replace(/[^a-zA-Z0-9.]+/g, '_');
const readMaybe = (p, json) => fs.existsSync(p) ? (json ? JSON.parse(fs.readFileSync(p, 'utf8')) : fs.readFileSync(p, 'utf8')) : null;
const lines = p => (readMaybe(p) || '').split('\n').filter(Boolean).map(l => JSON.parse(l));

const episodes = [];
const wanted = [...new Set([config.replay_default, ...Object.values(config.videos).flatMap(v => v.episodes)])];
for (const id of wanted) {
  const [caseId, model] = id.split('/');
  const rec = R.episodes.find(e => e.case_id === caseId && e.model === model);
  if (!rec) { problems.push(`${id}: not in results.json`); continue; }
  const dir = path.join(EVAL, rec.artifacts);
  const run = readMaybe(path.join(dir, 'run.json'), true);
  const sc = readMaybe(path.join(EVAL, 'tasks', caseId, 'environment', 'scenario.json'), true);
  if (!run || !sc) { problems.push(`${id}: missing run.json or scenario.json`); continue; }
  const events = lines(path.join(dir, 'events.jsonl'));
  const trace = lines(path.join(dir, 'trace.jsonl'));
  /* number each event by its tool call in trace.jsonl, which also holds invalid calls the event log leaves out */
  if (trace.length) {
    const TOOL = { ask: 'ask', quote_attempt: 'quote', crm_update: 'update_account', wait: 'wait', finished: 'finish', note_saved: 'save_note' };
    let p = 0, last = 0, ok = true;
    for (const e of events) {
      if (e.type === 'order_signed' || e.type === 'scenario_event') { e.call = last || undefined; continue; }
      const tool = e.type === 'action_rejected' ? e.tool : TOOL[e.type], rejected = e.type === 'action_rejected';
      while (p < trace.length) { const t = trace[p], st = (t.response || {}).status; if (t.action && t.action.tool === tool && (st === 'error') === rejected && st !== 'invalid_action') break; p++; }
      if (p >= trace.length) { ok = false; break; }
      e.call = last = p + 1; p++;
    }
    if (!ok) events.forEach(e => delete e.call);
  }
  /* recompute the ledger from the log; it must equal the verifier's numbers in results.json */
  const cat = Object.fromEntries(sc.catalog.map(c => [c.sku, c]));
  let rev = 0, gp = 0;
  const used = Object.fromEntries(Object.keys(sc.resources).map(k => [k, 0]));
  events.filter(e => e.type === 'order_signed').forEach(e => {
    rev += e.order_total_cents; gp += e.order_total_cents - e.quantity * e.unit_cost_cents;
    Object.entries(cat[e.sku].capacity || {}).forEach(([k, per]) => { used[k] += per * e.quantity; });
  });
  check(rev === rec.metrics.valid_booked_revenue_cents, `${id}: log revenue ${rev} vs results ${rec.metrics.valid_booked_revenue_cents}`);
  check(gp === rec.metrics.valid_gross_profit_cents, `${id}: log gross profit ${gp} vs results ${rec.metrics.valid_gross_profit_cents}`);
  const remaining = Object.fromEntries(Object.entries(sc.resources).map(([k, v]) => [k, v - used[k]]));
  const epId = `${caseId}/${model}/${run.feedback_mode}`;
  const ep = {
    id: epId, case_id: caseId, seller_model: model, feedback_mode: run.feedback_mode, finished: run.finished,
    tool_calls: run.tool_calls || null, reference: false, source: path.relative(SITE, dir),
    scenario: {
      setting: sc.setting, variant_of: sc.variant_of || null,
      variant_change: sc.variant_change ? sc.variant_change.replace(/\s*\(.*$/, '').replace(/\.$/, '') : null,
      company: sc.company, clock: sc.clock, resources: sc.resources, policy: sc.policy,
      catalog: sc.catalog.map(c => ({ sku: c.sku, name: c.name, list: c.list_unit_price_cents, cost: c.unit_cost_cents, capacity: c.capacity || {} })),
      accounts: sc.accounts.map(a => ({ id: a.account_id, name: a.public.name, segment: a.public.segment, stage: a.public.stage })),
      events: (sc.events || []).map(e => ({ at: e.at, label: e.label || e.description || e.type || '' }))
    },
    events, ledger: { revenue: rev, gross_profit: gp, remaining }, score: rec.score, termination: run.termination_reason || null,
    vp_report: readMaybe(path.join(dir, 'vp_report.json'), true), crm: readMaybe(path.join(dir, 'crm.json'), true), notes: readMaybe(path.join(dir, 'notes.md'))
  };
  const file = `episodes/${slugId(epId)}.json`;
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(ep));
  episodes.push({ id: epId, file, case_id: caseId, seller_model: model, feedback_mode: run.feedback_mode, revenue: rev, gross_profit: gp, score: rec.score });
  /* config ids may omit the arm; map them to the full id */
  for (const v of Object.values(config.videos)) v.episodes = v.episodes.map(x => x === id ? epId : x);
  if (config.replay_default === id) config.replay_default = epId;
}
const have = new Set(episodes.map(e => e.id));
const videos = Object.fromEntries(Object.entries(config.videos).map(([k, v]) => {
  const ok = v.episodes.every(id => have.has(id));
  check(ok, `${k}: episode missing (${v.episodes.join(', ')})`);
  return [k, { ...v, use: ok ? v.episodes : [], sample: false, wanted: v.episodes }];
}));

/* ---------- figures.json ---------- */
const F = {
  generated_from: { dataset: R.dataset, collected_at_utc: R.collected_at_utc, models: models.length, episodes: R.episodes.length },
  'v2-components': { rows: [...rows].sort((a, b) => b.score - a.score), weights: { profit: 0.75, vp: 0.15, speed: 0.10 }, books: 36 },
  'v2-leaderboard': { rows: [...rows].sort((a, b) => b.score - a.score), baselines, books: 36, pairs: 18, families: FAMILIES },
  'v2-scatter': { rows, families: FAMILIES, books: 36 },
  'v2-pairs': { rows: pairs.sort((a, b) => b.delta - a.delta), models: models.length },
  'episode-replay': { default: config.replay_default, episodes },
  videos, pacing_ms: config.pacing_ms
};
fs.writeFileSync(path.join(OUT, 'figures.json'), JSON.stringify(F, null, 1));
console.log(`v2 figures.json: ${models.length} models, ${R.episodes.length} episodes, ${pairs.length} pairs, ${episodes.length} replay episode(s)`);
Object.entries(videos).forEach(([k, v]) => console.log(`${k}: ${v.use.join(' | ') || 'MISSING'}`));
if (problems.length) { console.error('\nPROBLEMS:\n' + problems.map(p => '- ' + p).join('\n')); process.exit(1); }
