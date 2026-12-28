// Rendert den Film oder einen Teil davon: node rendern.mjs worte.json ziel/ [teil] [teile] [breite] [hoehe] [fps] [film]
// Teil 0..n-1 laesst sich auf mehrere Rechner verteilen; jedes Bild haengt nur von seiner Zeit ab.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const wurzel = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const [worteDatei, ziel, teil = 0, teile = 1, breite = 1080, hoehe = 1920, fps = 30, film = process.env.FILM || 'das-letzte-fenster'] = process.argv.slice(2).map((x, i) => (i < 2 || i > 6 ? x : Number(x)));
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };

const server = createServer((frage, antwort) => {
  const p = normalize(join(wurzel, decodeURIComponent(frage.url.split('?')[0])));
  if (!p.startsWith(wurzel) || !TYP[extname(p)] || !existsSync(p)) { antwort.writeHead(404).end(); return; }
  antwort.writeHead(200, { 'content-type': TYP[extname(p)] }); createReadStream(p).pipe(antwort);
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
mkdirSync(ziel, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const seite = await browser.newPage(), fehler = [];
seite.on('pageerror', (e) => fehler.push(e.message));
seite.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text().slice(0, 500)); });
await seite.goto(`http://127.0.0.1:${server.address().port}/automations/kino/film.html`);
await seite.waitForFunction('window.bereit', null, { timeout: 60000 });
const plan = await seite.evaluate(([b, h, w, f]) => window.starten(b, h, w, f), [breite, hoehe, JSON.parse(readFileSync(worteDatei, 'utf8')), film]);
writeFileSync(join(ziel, 'plan.json'), JSON.stringify(plan));

const alle = Math.round(plan.dauer * fps), von = Math.floor((alle * teil) / teile), bis = Math.floor((alle * (teil + 1)) / teile);
const datei = join(ziel, `teil-${String(teil).padStart(2, '0')}.mp4`);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-color_range', 'tv', datei], { stdio: ['pipe', 'inherit', 'inherit'] });
const zu = new Promise((gut, schlecht) => ff.on('close', (c) => (c ? schlecht(new Error('ffmpeg ' + c)) : gut())));
const start = Date.now();
for (let i = von; i < bis; i++) {
  const bild = Buffer.from(await seite.evaluate((t) => window.bildJpeg(t), i / fps), 'base64');
  if (fehler.length) throw new Error(fehler.join('\n'));
  if (!ff.stdin.write(bild)) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await zu; await browser.close(); server.close();
console.log(`Teil ${teil + 1}/${teile}: Bilder ${von}-${bis - 1} von ${alle}, ${((Date.now() - start) / 1000 / Math.max(1, bis - von)).toFixed(2)} s je Bild`);
