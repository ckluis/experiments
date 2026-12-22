#!/usr/bin/env node
// Photographs each product in use, for the detail view beside the vending machine: previews/products/<slug>-<n>.webp.
// Run it when a product's page changes:  PLAYWRIGHT=/path/to/node_modules/playwright node build/shots.mjs [slug ...]
// It needs Playwright with WebKit, and cwebp. The pages in this repo are read from disk; aiCRO and rssWiki are read live.
// Kolom needs only the one picture that shows until its own demo, in previews/kolom, has loaded.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const { webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'previews', 'products');
const W = 640, H = 400, PAD = 14, wait = (p, ms) => p.waitForTimeout(ms);
const press = (p, text) => p.locator('button', { hasText: text }).first().click();
const type = async (p, sel, text) => { await p.fill(sel, text); await wait(p, 900); };

// [what to do first, what to frame, where to hold it (x and y of the frame, 0 to 1; default is the middle), width of the frame]
const SHOTS = {
  kolom: ['previews/kolom/index.html', [[p => p.evaluate(() => KolomDemo.play(2)), '.dm-fit', .5, .5, 1280]], 1280, 800],
  aiCRO: ['https://ckluis.github.io/aiCRO/', [
    [null, 'ol.short', .5, 0, 640],
    [null, '.step:nth-of-type(2) .show', .5, .5, 640],
    [null, '.step:nth-of-type(3) .show', .5, .5, 640],
    [null, '.term', .5, .5, 640]]],
  rssWiki: ['https://ckluis.github.io/rssWiki/', [
    [null, '.read', 0, 0, 640],
    [p => press(p, 'Next article'), '.wiki', .5, 0, 540],
    [null, '.shot img', .16, 0, 640]]],
  terminalHelper: ['terminalHelper.html', [
    [p => type(p, '#ask', 'undo my last commit'), '.wall', .5, 1, 960],
    [p => type(p, '#ask', 'how big is this folder'), '.wall', .5, 1, 960],
    [null, '#tui', .5, 0, 960]], 960, 600],
  nonprofitEventPlanner: ['nonprofitEventPlanner.html', [
    [null, '.todo', 0, 0, 740],
    [p => press(p, 'Send it'), '#desk', .5, 0, 560],
    [p => p.addStyleTag({ content: '.open{visibility:hidden}' }), '#road', 1, 1, 640]]],
  customCMS: ['customCMS.html', [
    [null, '#street', .5, 0, 980],
    [p => wait(p, 9000), '#street', .5, 0, 980],
    [async p => { await p.locator('#street button:enabled').first().click(); await wait(p, 900); }, '#in', 0, 0, 800]], 980, 900],
};

const kind = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': kind[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-')), only = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await webkit.launch();
for (const [slug, [url, shots, vw = 1280, vh = 940]] of Object.entries(SHOTS)) {
  if (only.length && !only.includes(slug)) continue;
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  await p.goto(new URL(url, base).href, { waitUntil: 'networkidle' }); await wait(p, 900);
  for (const [i, [first, sel, x, y, w]] of shots.entries()) {
    if (first) { await first(p); await wait(p, 900); }
    const at = p.locator(sel).first(); await at.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); if (y === 0) await at.evaluate((e, pad) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - pad, behavior: 'instant' }), PAD); await wait(p, 500);
    const r = await at.boundingBox(), h = w * H / W, off = (k, start, size, frame, pad) => k === 0 ? start - pad : k === 1 ? start + size - frame : start + (size - frame) * k;
    const keep = (v, max) => Math.max(0, Math.min(max, v)), png = path.join(tmp, `${slug}-${i}.png`);
    await p.screenshot({ path: png, clip: { x: keep(off(x, r.x, r.width, w, 28), vw - w), y: keep(off(y, r.y, r.height, h, PAD), vh - h), width: w, height: h } });
    execFileSync('cwebp', ['-quiet', '-q', '84', '-resize', '1360', '850', png, '-o', path.join(OUT, `${slug}-${i + 1}.webp`)]);
  }
  await p.close();
}
await b.close(); server.close(); fs.rmSync(tmp, { recursive: true });
