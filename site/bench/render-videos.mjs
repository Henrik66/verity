#!/usr/bin/env node
/*
  Renders V1, V2 and V3 from the replay into public/bench/test/media/.

    node bench/render-videos.mjs              1920x1080 at 30 fps (DPR 2), plus the 1080x1350 cut of V1 and the hero loop
    node bench/render-videos.mjs --preview    15 fps at DPR 1, for fast iteration
    node bench/render-videos.mjs --only v2

  Each frame: open replay.html?v=<video>, call window.__setTime(t), screenshot. Then ffmpeg encodes H.264 MP4
  (yuv420p, CRF 20) and VP9 WebM, writes a poster PNG, and deletes the frames.
*/
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, newPage, ORIGIN, SITE } from './browser.mjs';

const args = process.argv.slice(2);
const PREVIEW = args.includes('--preview');
const PAGE = args.includes('--page') ? args[args.indexOf('--page') + 1] : 'test';
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const FPS = PREVIEW ? 15 : 30, DPR = PREVIEW ? 1 : 2;
const MEDIA = path.join(SITE, `public/bench/${PAGE}/media`);
const FRAMES = path.join(SITE, 'bench/.frames');
const LIMIT = 6 * 1024 * 1024;
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });

const fig = JSON.parse(fs.readFileSync(path.join(SITE, `public/bench/${PAGE}/data/figures.json`), 'utf8'));
fs.mkdirSync(MEDIA, { recursive: true });
const manifestPath = path.join(MEDIA, 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

/* landscape frames are 960x540 CSS px; at DPR 2 that is 1920x1080. The vertical cut is 540x675 -> 1080x1350. */
const jobs = [];
for (const [key, v] of Object.entries(fig.videos)) {
  if (only && !only.includes(key)) continue;
  if (!v.use.length) { console.warn(`${key}: no episodes available, skipped`); continue; }
  jobs.push({ key, name: key, query: `v=${key}`, w: 960, h: 540, v });
  if (v.vertical) jobs.push({ key, name: `${key}-vertical`, query: `v=${key}&orient=portrait`, w: 540, h: 675, v });
}

const browser = await launch();
const t0 = Date.now();
for (const job of jobs) {
  const dir = path.join(FRAMES, job.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const page = await newPage(browser, { width: job.w, height: job.h, dpr: DPR });
  await page.goto(`${ORIGIN}/bench/${PAGE}/replay.html?${job.query}`);
  const ready = await page.evaluate(() => window.__ready);
  if (ready.error) throw new Error(`${job.name}: ${ready.error}`);
  const info = await page.evaluate(() => window.__info);
  const dur = await page.evaluate(() => window.__duration);
  const n = Math.ceil(dur / 1000 * FPS) + 1;
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.__setTime(t), Math.min(dur, i * 1000 / FPS));
    await page.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.png') });
  }
  if (page.errors.length) throw new Error(`${job.name}: console errors: ${page.errors.join(' | ')}`);
  await page.context().close();

  const mp4 = path.join(MEDIA, `${job.name}.mp4`), webm = path.join(MEDIA, `${job.name}.webm`), poster = path.join(MEDIA, `${job.name}-poster.png`);
  /* the even-size filter keeps x264 happy at preview sizes (540x675 at DPR 1) */
  const input = ['-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2'];
  /* start at CRF 20 (H.264) and 34 (VP9); step up by 2 until the file is under 6 MB */
  const fit = (enc, crf0, file) => {
    let crf = crf0;
    for (;;) {
      ffmpeg([...input, ...enc(crf), file]);
      if (fs.statSync(file).size <= LIMIT || crf >= crf0 + 10) return crf;
      crf += 2;
    }
  };
  const crf = {
    mp4: fit(c => ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(c), '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], 20, mp4),
    webm: fit(c => ['-c:v', 'libvpx-vp9', '-crf', String(c), '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p'], 34, webm)
  };
  /* poster: the frame two thirds in, where the book is well under way */
  fs.copyFileSync(path.join(dir, String(Math.floor(n * 2 / 3)).padStart(5, '0') + '.png'), poster);

  const out = { mp4: `media/${job.name}.mp4`, webm: `media/${job.name}.webm`, poster: `media/${job.name}-poster.png`,
    seconds: +(dur / 1000).toFixed(2), fps: FPS, width: job.w * DPR, height: job.h * DPR, frames: n,
    bytes: { mp4: fs.statSync(mp4).size, webm: fs.statSync(webm).size, poster: fs.statSync(poster).size },
    crf, sample: info.sample, stamp: info.stamp, episodes: info.ids, wanted: info.wanted, title: job.v.title, preview: PREVIEW };

  /* the hero loop: the first loop_seconds of V1, re-encoded so it cuts cleanly */
  if (job.v.loop_seconds && job.name === job.key) {
    const lm = path.join(MEDIA, `${job.key}-loop.mp4`), lw = path.join(MEDIA, `${job.key}-loop.webm`);
    const cut = ['-t', String(job.v.loop_seconds)];
    ffmpeg([...input, ...cut, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', lm]);
    ffmpeg([...input, ...cut, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', lw]);
    fs.copyFileSync(path.join(dir, '00000.png'), path.join(MEDIA, `${job.key}-loop-poster.png`));
    out.loop = { mp4: `media/${job.key}-loop.mp4`, webm: `media/${job.key}-loop.webm`, poster: `media/${job.key}-loop-poster.png`, seconds: job.v.loop_seconds,
      bytes: { mp4: fs.statSync(lm).size, webm: fs.statSync(lw).size } };
  }
  manifest[job.name] = out;
  fs.rmSync(dir, { recursive: true, force: true });
  const big = Object.entries(out.bytes).filter(([k, b]) => k !== 'poster' && b > LIMIT);
  console.log(`${job.name}: ${n} frames, ${out.seconds}s, ${out.width}x${out.height}, mp4 ${(out.bytes.mp4 / 1e6).toFixed(2)} MB (CRF ${crf.mp4}), webm ${(out.bytes.webm / 1e6).toFixed(2)} MB (CRF ${crf.webm})${out.sample ? ', SAMPLE DATA' : ''}${big.length ? '  OVER 6 MB: ' + big.map(b => b[0]).join(', ') : ''}`);
}
await browser.close();
fs.rmSync(FRAMES, { recursive: true, force: true });
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
console.log(`videos done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
