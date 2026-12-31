import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const lies = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const kino = new URL('../../automations/kino/', import.meta.url).pathname;

const filme = readdirSync(`${kino}filme`).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const quelle = (f) => lies(f === 'das-letzte-fenster' ? 'automations/kino/film.js' : `automations/kino/filme/${f}.js`);

test('Kino: jede Marke im Film kommt im gesprochenen Text vor', () => {
  assert.ok(filme.length >= 5);
  for (const f of ['das-letzte-fenster', ...filme]) {
    const worte = lies(`automations/kino/${f}.txt`).replace(/\[[^\]]*\]/g, ' ').toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-zäöüß]/g, ''));
    const marken = [...quelle(f).matchAll(/wo\('([^']+)'(?:, (-?\d))?/g)];
    assert.ok(marken.length > 10, f);
    for (const [, w, n = 1] of marken) assert.ok(worte.filter((x) => x === w).length >= Math.abs(Number(n)), `${f}: Wort fehlt: ${w} (${n})`);
  }
});

test('Kino: jedes Geräusch und jedes Klangbett der Filme gibt es wirklich', () => {
  const py = lies('automations/kino/klang.py'), kennt = (block) => new Set([...py.slice(py.indexOf(block), py.indexOf('}', py.indexOf(block))).matchAll(/'([a-z]+)':/g)].map((x) => x[1]));
  const klaenge = kennt('KLANG = {').add('anlauf'), betten = kennt('BETT = {');
  for (const f of filme) {
    const q = quelle(f), teil = q.slice(q.indexOf('const klang = {'), q.indexOf('herz:'));
    const arten = [...teil.slice(teil.indexOf('ereignisse:')).matchAll(/, '([a-z]+)', [\d.m]/g)].map((x) => x[1]);
    assert.ok(arten.length > 10, f);
    for (const a of arten) assert.ok(klaenge.has(a), `${f}: ${a}`);
    assert.match(q, /herz: \[[^,[\]]+, [^,[\]]+\]/, `${f}: herz braucht genau [von, bis]`);
    for (const [, a] of teil.slice(teil.indexOf('bett:'), teil.indexOf('steig:')).matchAll(/([a-z]+): \[\[/g)) assert.ok(betten.has(a), `${f}: Bett ${a}`);
  }
});

test('Kino: jeder Film hat Titel, Frage und einen kurzen Text; jedes Konto genau einen Kanal', () => {
  const titel = new Set();
  for (const f of ['das-letzte-fenster', ...filme]) {
    const j = JSON.parse(lies(`automations/kino/${f}.json`)), text = lies(`automations/kino/${f}.txt`);
    titel.add(j.titel); assert.match(j.caption, /\?$/, f); { const n = text.replace(/\[pause [0-9.]+\]\s*/g, '').length; assert.ok(n > 300 && n < 560, `${f}: ${n} Zeichen`); }
  }
  assert.equal(titel.size, filme.length + 1);
  const y = lies('.github/workflows/kino-posten.yml'), konten = y.match(/options: \[([^\]]+)\]/)[1].split(', '), kanaele = konten.map((k) => y.match(new RegExp(`${k.replace('.', '\\.')}\\) KANAL=([a-f\\d]{24})`))?.[1]);
  assert.equal(new Set(kanaele.filter(Boolean)).size, konten.length);
});

test('Kino: Regieanweisungen landen nicht in den Untertiteln', () => {
  const aus = execFileSync('python3', ['-c', `
import sys, json
sys.path.insert(0, sys.argv[1])
from stimme import worte_aus
t = 'Das bin ich. [whispering] Und hinter mir...'
print(json.dumps(worte_aus(list(t), [i / 10 for i in range(len(t))], [(i + 1) / 10 for i in range(len(t))])))`, kino], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  const w = JSON.parse(aus);
  assert.deepEqual(w.map((x) => x[0]), ['Das', 'bin', 'ich.', 'Und', 'hinter', 'mir...']);
  assert.deepEqual(w[0], ['Das', 0, 0.3]);
  for (let i = 1; i < w.length; i++) assert.ok(w[i][1] >= w[i - 1][2], 'Zeiten laufen vorwärts');
});

test('Kino: der Workflow postet nichts und zeigt den Schlüssel nur der Stimme', () => {
  const y = lies('.github/workflows/kino-film.yml');
  assert.ok(!/buffer|metricool|tiktok|direkt-poster/i.test(y));
  assert.equal(y.match(/secrets\./g).length, 1);
  assert.ok(/--prerelease/.test(y) && /ki-test-kino-/.test(y));
  assert.ok(!/schedule:/.test(y));
});

test('Kino: Dateien bleiben unter 500 Zeilen', () => {
  for (const f of [...readdirSync(kino), ...filme.map((x) => `filme/${x}.js`)].filter((x) => /\.(js|mjs|py|html)$/.test(x))) assert.ok(lies(`automations/kino/${f}`).split('\n').length < 500, f);
});

test('Kino: Posten geht nur von Hand, einmal pro Konto und mit KI-Hinweis', async () => {
  const y = lies('.github/workflows/kino-posten.yml');
  assert.ok(!/schedule:|push:/.test(y));
  assert.ok(y.indexOf('gh release view "$TAG"') < y.indexOf('posten.mjs'), 'Sperre steht vor dem Posten');
  const { serienText, serienTitel } = await import('../../automations/schatten/posten.mjs');
  const folge = JSON.parse(lies('automations/kino/das-letzte-fenster.json'));
  assert.equal(serienTitel(folge), 'Das letzte Fenster');
  assert.match(serienText(folge), /KI-generiert, frei erfundene Geschichte/);
  assert.match(serienText(folge), /#dasletztefenster/);
});

test('Kino: Posten geht nur von Hand, einmal pro Konto und mit KI-Hinweis', async () => {
  const y = lies('.github/workflows/kino-posten.yml');
  assert.ok(!/schedule:|push:/.test(y));
  assert.ok(y.indexOf('gh release view "$TAG"') < y.indexOf('posten.mjs'), 'Sperre steht vor dem Posten');
  const { serienText, serienTitel } = await import('../../automations/schatten/posten.mjs');
  const folge = JSON.parse(lies('automations/kino/das-letzte-fenster.json'));
  assert.equal(serienTitel(folge), 'Das letzte Fenster');
  assert.match(serienText(folge), /KI-generiert, frei erfundene Geschichte/);
  assert.match(serienText(folge), /#dasletztefenster/);
});

test('Kino: die Schlusskarte steht lange genug zum Lesen', () => {
  let geprueft = 0;
  for (const f of filme) {
    const q = quelle(f), ende = q.match(/dauer = (m\.[\w.]+) \+ ([\d.]+)/), karte = q.match(/schluss: t > (m\.[\w.]+) \+ ([\d.]+)/);
    if (!ende || !karte || ende[1] !== karte[1]) continue;
    geprueft++; assert.ok(ende[2] - karte[2] >= 1.1, `${f}: nur ${(ende[2] - karte[2]).toFixed(2)} s`);
  }
  assert.ok(geprueft >= 4, String(geprueft));
});

test('Kino: der fertige Ton bleibt unter der Übersteuerungsgrenze', () => {
  assert.match(lies('automations/kino/ton.py'), /loudnorm=[^']*alimiter=limit=0\.7/);
});

test('Kino: Kunstpausen gehen nicht an ElevenLabs, verschieben aber alle Wörter danach', () => {
  const aus = execFileSync('python3', ['-c', `
import json, sys
sys.path.insert(0, sys.argv[1])
from stimme import pausen_aus, verschieben
t, p = pausen_aus('Es klopft. [pause 1.5] [whispering] Von unten. [pause 0.5] Er kommt.')
w, s = verschieben([['Es', 0, .2], ['klopft.', .3, .6], ['Von', .8, 1], ['unten.', 1.1, 1.4], ['Er', 1.6, 1.7], ['kommt.', 1.8, 2]], p)
print(json.dumps([t, p, w, s]))`, kino], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  const [text, pausen, w, stellen] = JSON.parse(aus);
  assert.equal(text, 'Es klopft. [whispering] Von unten. Er kommt.'); assert.deepEqual(pausen, [[2, 1.5], [4, 0.5]]);
  assert.deepEqual(w.map((x) => x[1]), [0, 0.3, 2.3, 2.6, 3.6, 3.8]); assert.deepEqual(stellen, [[0.7, 1.5], [1.5, 0.5]]);
});
