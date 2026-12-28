import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const lies = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const kino = new URL('../../automations/kino/', import.meta.url).pathname;

test('Kino: jede Marke im Film kommt im gesprochenen Text vor', () => {
  const worte = lies('automations/kino/das-letzte-fenster.txt').replace(/\[[^\]]*\]/g, ' ').toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-zäöüß]/g, ''));
  const marken = [...lies('automations/kino/film.js').matchAll(/wo\('([^']+)'(?:, (\d))?/g)];
  assert.ok(marken.length > 20);
  for (const [, w, n = 1] of marken) assert.ok(worte.filter((x) => x === w).length >= Number(n), `Wort fehlt: ${w} (${n})`);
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
  for (const f of readdirSync(kino).filter((x) => /\.(js|mjs|py|html)$/.test(x))) assert.ok(lies(`automations/kino/${f}`).split('\n').length < 500, f);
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
