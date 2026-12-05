/*
  Opens pages from public/ in headless Chromium without a web server: requests to http://bench.local/ are answered
  from disk through Playwright's request interception. Used by render-videos.mjs and check-page.mjs.
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLIC = path.join(SITE, 'public');
export const ORIGIN = 'http://bench.local';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.md': 'text/markdown', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' };

export async function launch() {
  return chromium.launch();
}

export async function newPage(browser, { width, height, dpr = 2, reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion });
  await ctx.route(`${ORIGIN}/**`, async route => {
    const url = new URL(route.request().url());
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(PUBLIC, rel);
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    const body = fs.readFileSync(file);
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = route.request().headers().range;
    if (range && /^video\//.test(type)) {
      const [a, b] = range.replace('bytes=', '').split('-').map(Number);
      const end = isNaN(b) ? body.length - 1 : b;
      return route.fulfill({ status: 206, body: body.subarray(a, end + 1), headers: { 'content-type': type, 'content-range': `bytes ${a}-${end}/${body.length}`, 'accept-ranges': 'bytes' } });
    }
    return route.fulfill({ status: 200, body, headers: { 'content-type': type, 'accept-ranges': 'bytes' } });
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push(String(e)));
  return page;
}
