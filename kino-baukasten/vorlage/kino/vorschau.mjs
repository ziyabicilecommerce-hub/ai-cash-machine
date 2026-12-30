// Bilderbogen zum Ansehen vor dem Rendern: node kino/vorschau.mjs <film> [sekunde ...]  ->  vorschau/<film>.jpg
// Ohne Sekunden: zwei Bilder je Szene und die Schlusskarte. Die Sprechzeiten sind geschaetzt, im echten Film kommen sie von der Stimme.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefen, schaetzen } from './regeln.js';

const wurzel = normalize(join(dirname(fileURLToPath(import.meta.url)), '..')), [name = '', ...stellen] = process.argv.slice(2), datei = join(wurzel, 'filme', `${name}.json`);
if (!/^[a-z0-9-]+$/.test(name) || !existsSync(datei)) { console.log('Aufruf: node kino/vorschau.mjs <name der Datei in filme, ohne .json> [sekunde ...]'); process.exit(1); }
const film = JSON.parse(readFileSync(datei, 'utf8')), fehler = pruefen(film); if (fehler.length) { console.log(`❌ Erst diese Fehler beheben:\n- ${fehler.join('\n- ')}`); process.exit(1); }
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('Playwright fehlt. Einmal ausführen: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); }
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((f, a) => { const p = normalize(join(wurzel, decodeURIComponent(f.url.split('?')[0]))); if (!p.startsWith(wurzel) || !TYP[extname(p)] || !existsSync(p)) { a.writeHead(404).end(); return; } a.writeHead(200, { 'content-type': TYP[extname(p)] }); createReadStream(p).pipe(a); }).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const seite = await browser.newPage(), pannen = []; seite.on('pageerror', (e) => pannen.push(e.message)); seite.on('console', (m) => { if (m.type() === 'error') pannen.push(m.text().slice(0, 400)); });
  await seite.goto(`http://127.0.0.1:${server.address().port}/kino/film.html`); await seite.waitForFunction('window.bereit', null, { timeout: 60000 });
  const plan = await seite.evaluate(([w, n]) => window.starten(360, 640, w, n), [schaetzen(film.text), name]), g = [0, ...Object.values(plan.schnitt), plan.dauer];
  const zeiten = stellen.length ? stellen.map(Number).filter((t) => t >= 0 && t <= plan.dauer) : [...g.slice(0, -1).flatMap((a, i) => [0.25, 0.75].map((q) => a + ((i === g.length - 2 ? plan.dauer - 2.4 : g[i + 1]) - a) * q)), plan.dauer - 0.6];
  if (!zeiten.length) throw new Error(`Der Film ist nur ${plan.dauer.toFixed(1)} Sekunden lang.`);
  const bild = await seite.evaluate((zeiten) => { const q = document.querySelector('canvas'), n = Math.min(6, zeiten.length), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 270 * n; c.height = 480 * Math.ceil(zeiten.length / n); zeiten.forEach((t, i) => { window.bildJpeg(t); const l = (i % n) * 270, o = Math.floor(i / n) * 480; x.drawImage(q, l, o, 270, 480); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(l, o, 74, 24); x.fillStyle = '#fff'; x.font = '16px sans-serif'; x.fillText(`${t.toFixed(1)} s`, l + 8, o + 17); }); return c.toDataURL('image/jpeg', 0.85).slice(23); }, zeiten);
  if (pannen.length) throw new Error(pannen.join('\n')); mkdirSync(join(wurzel, 'vorschau'), { recursive: true }); writeFileSync(join(wurzel, 'vorschau', `${name}.jpg`), Buffer.from(bild, 'base64'));
  console.log(`✅ vorschau/${name}.jpg: ${zeiten.length} Bilder, der Film dauert ungefähr ${plan.dauer.toFixed(0)} Sekunden.\nSzenen beginnen bei: ${g.slice(0, -1).map((t) => t.toFixed(1)).join(', ')} s`);
} catch (e) { console.log(`❌ ${e.message}`); process.exitCode = 1; } finally { await browser.close(); server.close(); }
