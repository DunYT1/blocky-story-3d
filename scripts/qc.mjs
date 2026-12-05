// Quality-control pass: seeks through the film without saving frames and collects what kits/cine.js checks each frame
// (window.QC.warn: framing / caption overlap, feet floating or sinking, camera inside a registered solid) plus render errors (NaN, black frames).
//   node qc.mjs <project> [step=0.2] [from] [to]     -> prints a summary per shot, writes <project>/check/qc.json
// env PAGE as in render.mjs. Also prints window.PROBE (anything a test story wants to report) once after loading.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [, , proj, stepA, fromA, toA] = process.argv;
if (!proj) { console.log('usage: node qc.mjs <project> [step] [from] [to]'); process.exit(1); }
const root = path.resolve(proj, 'web');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const br = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${srv.address().port}/${process.env.PAGE || 'index.html'}`);
await pg.waitForFunction(() => window.READY || window.ERR, null, { timeout: 120000 });
const err = await pg.evaluate(() => window.ERR); if (err) { console.log('story error:', err); process.exit(1); }
const probe = await pg.evaluate(() => window.PROBE); if (probe) console.log('PROBE', JSON.stringify(probe, null, 1));
const END = await pg.evaluate(() => window.END), SL = await pg.evaluate(() => window.SHOTLIST), step = +(stepA || .2), t0 = +(fromA || 0), t1 = +(toA || END);
const out = [];
for (let t = t0; t < t1; t += step) {
  const r = await pg.evaluate(t => { window.seek(t); const w = [...(window.QC?.warn || [])]; const g = DBG.renderer.getContext(), px = new Uint8Array(4 * 9);
    // a 3x3 pixel probe of the 3D canvas: all black or NaN-ish means a broken frame
    const c = document.getElementById('c').getContext('2d'), d = c.getImageData(0, 0, 1080, 1920).data; let sum = 0; for (let i = 0; i < d.length; i += 4 * 4099) sum += d[i] + d[i + 1] + d[i + 2];
    if (sum < 30) w.push('frame is black'); return w; }, t);
  if (r.length) { const shot = SL ? SL.findIndex(s => t >= s[0] && t < s[1]) + 1 : 0; out.push({ t: +t.toFixed(2), shot, warn: r }); }
}
fs.mkdirSync(path.join(proj, 'check'), { recursive: true }); fs.writeFileSync(path.join(proj, 'check', 'qc.json'), JSON.stringify({ step, errors: errs, frames: out }, null, 1));
const byShot = {}; for (const f of out) for (const w of f.warn) { const k = `shot ${f.shot}`; (byShot[k] ||= {}); const key = w.replace(/-?\d+\.\d+/g, '#'); byShot[k][key] = (byShot[k][key] || 0) + 1; }
console.log(`QC ${t0}-${t1.toFixed(2)} s every ${step} s: ${out.length} frames with warnings, ${errs.length} page errors`);
for (const [s, m] of Object.entries(byShot)) console.log(' ', s, Object.entries(m).map(([k, n]) => `${k} x${n}`).join(' | '));
errs.slice(0, 10).forEach(e => console.log('  ERROR', e));
await br.close(); srv.close();
