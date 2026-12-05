#!/usr/bin/env node
/*
  Loads the bench page in headless Chromium at desktop and mobile widths and reports what a reader would hit:
  console errors, figures that failed to draw, the contents highlight while scrolling, lazy video loading,
  reduced motion, and total transfer size. Screenshots go to the folder given (default: bench/.check/).

    node bench/check-page.mjs [outDir] [--prod]
*/
import fs from 'node:fs';
import path from 'node:path';
import { launch, newPage, ORIGIN, SITE } from './browser.mjs';

const args = process.argv.slice(2);
const OUT = path.resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--page') || path.join(SITE, 'bench/.check'));
const PROD = args.includes('--prod');
const PAGE = args.includes('--page') ? args[args.indexOf('--page') + 1] : 'test';
fs.mkdirSync(OUT, { recursive: true });

const browser = await launch();
const report = {};
for (const [name, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }], ['reduced', { width: 1440, height: 900, reducedMotion: 'reduce' }]]) {
  const page = await newPage(browser, { ...vp, dpr: 1 });
  let bytes = 0;
  const media = [];
  page.on('response', async r => { try { const b = await r.body(); bytes += b.length; if (/\/media\//.test(r.url())) media.push(r.url().replace(/^.*\/media\//, '')); } catch { /* streamed */ } });
  await page.goto(`${ORIGIN}/bench/${PAGE === 'main' ? '' : PAGE + '/'}index.html${PROD ? '?prod' : ''}`);
  await page.waitForSelector('.fig .fig-body svg, .fig .fig-body .rp-fit, .fig .fig-body video', { timeout: 15000 });
  await page.waitForTimeout(800);
  const before = [...media];
  const r = await page.evaluate(async () => {
    const out = { figures: [], toc: [], slots: document.querySelectorAll('.slot').length, stamps: document.querySelectorAll('.fig-badge').length };
    document.querySelectorAll('.fig').forEach(f => {
      const b = f.querySelector('.fig-body');
      out.figures.push({ id: f.id, num: f.querySelector('.fig-num').textContent, ok: !!b.querySelector('svg, .rp-fit .rp, video, img'), placeholder: !!b.querySelector('.placeholder'), overflow: b.scrollWidth > b.clientWidth + 2 });
    });
    const cur = () => (document.querySelector('.toc a.on') || {}).textContent || (document.querySelector('.mtoc .cur') || {}).textContent || '';
    for (const h of [...document.querySelectorAll('#content h2')]) {
      h.scrollIntoView({ behavior: 'instant' }); window.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 150));
      out.toc.push([h.textContent, cur()]);
    }
    window.scrollTo(0, 0);
    return out;
  });
  /* scroll the whole page so lazy videos load, then screenshot it */
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 600) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(600);
  r.videosBeforeScroll = before.filter(u => /\.(mp4|webm)$/.test(u));
  r.videosAfterScroll = [...new Set(media.filter(u => /\.(mp4|webm)$/.test(u)))];
  r.videoElements = await page.evaluate(() => [...document.querySelectorAll('video')].map(v => ({ src: (v.currentSrc || '').replace(/^.*\/media\//, ''), paused: v.paused, autoplayAttrs: v.muted && v.loop && v.playsInline })));
  r.playButtons = await page.evaluate(() => document.querySelectorAll('.vplay').length);
  r.bytes = bytes;
  r.errors = page.errors;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
  report[name] = r;
  await page.context().close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
for (const [k, r] of Object.entries(report)) {
  const bad = r.figures.filter(f => !f.ok || f.placeholder || f.overflow);
  const tocOk = r.toc.every(([h, c]) => c.trim() === h.trim());
  console.log(`${k}: ${r.figures.length} figures (${bad.length ? 'PROBLEMS ' + JSON.stringify(bad) : 'all drawn'}), contents highlight ${tocOk ? 'follows every section' : 'MISMATCH ' + JSON.stringify(r.toc.filter(([h, c]) => c.trim() !== h.trim()))}, ` +
    `slots ${r.slots}, sample badges ${r.stamps}, videos fetched before scrolling ${r.videosBeforeScroll.length} / after ${r.videosAfterScroll.length}, play buttons ${r.playButtons}, ` +
    `transfer ${(r.bytes / 1e6).toFixed(2)} MB, console errors ${r.errors.length}${r.errors.length ? ': ' + r.errors.join(' | ') : ''}`);
}
console.log('screenshots and report.json in ' + OUT);
