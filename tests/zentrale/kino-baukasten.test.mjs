// Kino-Baukasten zum Weitergeben: Regeln, Beispiel, Posten, Stimme und das fertige Paket.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pruefen, schaetzen, stelle, woerter, ORTE } from '../../kino-baukasten/vorlage/kino/regeln.js';
import { beitrag, kontoFinden } from '../../kino-baukasten/vorlage/kino/posten.mjs';
import { bauen, TECHNIK } from '../../scripts/kino-baukasten.mjs';

const beispiel = () => JSON.parse(readFileSync('kino-baukasten/vorlage/filme/zweimal.json', 'utf8'));

test('Das Beispiel ist fehlerfrei und nutzt nur vorhandene Wörter', () => {
  const f = beispiel(); assert.deepEqual(pruefen(f), []); assert.match(f.beschreibung, /\?$/);
  const w = schaetzen(f.text); assert.ok(w.at(-1)[2] > 15 && w.at(-1)[2] < 45);
});

test('Wort-Suche: Groß/klein, Satzzeichen, Wiederholung und türkische Buchstaben', () => {
  const l = woerter('[flüstert] Die Tür. Jemand öffnet die Tür! Işık söndü.');
  assert.equal(l[0], 'Die'); assert.equal(stelle(l, 'tür'), 1); assert.equal(stelle(l, 'Tür#2'), 5); assert.equal(stelle(l, 'Tür#3'), -1); assert.equal(stelle(l, 'söndü'), 7); assert.equal(stelle(l, ''), -1);
});

test('Fehler werden in klaren Sätzen gemeldet', () => {
  const f = beispiel(); f.titel = ''; f.szenen[1].ab = 'Dinosaurier'; f.szenen[2].ort = 'mond'; f.szenen[3].figuren[0].wer = 'drache'; f.toene.push({ ton: 'klopf' });
  const x = pruefen(f).join('\n'); for (const m of [/Titel fehlt/, /"Dinosaurier" kommt im Text nicht/, /"mond" gibt es nicht/, /"drache" gibt es nicht/, /"bei" fehlt/]) assert.match(x, m);
  const g = beispiel(); [g.szenen[1].ab, g.szenen[3].ab] = [g.szenen[3].ab, g.szenen[1].ab]; assert.match(pruefen(g).join(), /beginnt vor der Szene davor/);
  for (const kaputt of [null, [], 'x', {}, { text: 'a', szenen: 'x' }, { ...beispiel(), szenen: [{ ort: 'wald', figuren: 'x' }] }, { ...beispiel(), toene: {} }, { ...beispiel(), szenen: [{ ort: 'constructor' }] }]) assert.ok(pruefen(kaputt).length > 0);
});

test('Alle Schauplätze aus der Auswahl sind gebaut', () => {
  const s = readFileSync('kino-baukasten/vorlage/kino/schauplaetze.js', 'utf8'), da = s.match(/export const SCHAUPLAETZE = \{([^}]+)\}/)[1].split(',').map((x) => x.trim());
  assert.deepEqual(da.sort(), Object.keys(ORTE).sort());
});

test('Posten: KI-Kennzeichnung ist immer an, das Konto muss eindeutig sein', () => {
  const f = beispiel(); assert.equal(beitrag(f, 'tiktok').metadata.tiktok.isAiGenerated, true); assert.equal(beitrag(f, 'instagram').metadata.instagram.isAiGenerated, true); assert.equal(beitrag(f, 'youtube').metadata.youtube.isAiGenerated, true);
  for (const s of ['de', 'en', 'tr']) assert.match(beitrag({ ...f, sprache: s }, 'tiktok').text, /KI-generiert|AI-generated|Yapay zekâ/); assert.throws(() => beitrag(f, 'pinterest'), /nicht auf pinterest/);
  const k = [{ id: '1', name: 'Kino', service: 'tiktok' }, { id: '2', name: 'anders', service: 'youtube' }];
  assert.equal(kontoFinden(k, '@kino').id, '1'); assert.equal(kontoFinden([k[1]], '').id, '2'); assert.throws(() => kontoFinden(k, ''), /BUFFER_KONTO/); assert.throws(() => kontoFinden(k, 'fremd'), /Kein eindeutiges Konto/);
});

test('Gratis-Stimme: gemeldete Wörter landen auf den Wörtern im Text', () => {
  const py = `import sys, json; sys.path.insert(0, 'kino-baukasten/vorlage/kino'); import stimme_gratis as s
print(json.dumps(s.zuordnen('Er ruft: „Komm, Ali!“ – um 3 Uhr.', [('Er', .1, .2), ('ruft', .2, .5), ('Komm Ali', .6, 1.0), ('3', 1.3, 1.5), ('Uhr', 1.5, 1.8)])))`;
  const w = JSON.parse(execFileSync('python3', ['-c', py], { encoding: 'utf8' }));
  assert.deepEqual(w.map((x) => x[0]), ['Er', 'ruft:', '„Komm,', 'Ali!“', 'um', '3', 'Uhr.']); assert.deepEqual(w[2].slice(1), [0.6, 0.8]); assert.deepEqual(w[4].slice(1), [1.0, 1.3]);
  for (let i = 1; i < w.length; i++) assert.ok(w[i][1] >= w[i - 1][1] && w[i][2] >= w[i][1]);
});

test('Das Paket ist vollständig, ohne eigene Filme, Konten oder Schlüssel', (t) => {
  if (spawnSync('zip', ['-v']).error) { t.skip('zip fehlt'); return; }
  const z = mkdtempSync(join(tmpdir(), 'kino-kit-')); bauen(z);
  for (const f of ['kino-baukasten.zip', 'index.html', 'werkstatt.js', 'beispiel.jpg', 'film.yml', 'ANLEITUNG.md', 'CLAUDE.md', '.gitignore', 'kino/vorschau.mjs', 'filme/zweimal.json', 'kino/THREE-LICENSE.txt', 'kino/ARCHIVO-LIZENZ.txt', ...TECHNIK.map((x) => `kino/${x}`)]) assert.ok(existsSync(join(z, f)), f);
  assert.deepEqual(readdirSync(join(z, 'filme')), ['zweimal.json']); assert.ok(!existsSync(join(z, 'kino/film.js')) && !existsSync(join(z, 'kino/filme')) && !existsSync(join(z, 'kino/plan.json')));
  const alles = [...readdirSync(join(z, 'kino')).filter((f) => /\.(js|mjs|py|html)$/.test(f) && !f.startsWith('three')).map((f) => join(z, 'kino', f)), join(z, 'film.yml'), join(z, 'index.html'), join(z, 'werkstatt.js'), join(z, 'ANLEITUNG.md')].map((f) => readFileSync(f, 'utf8')).join('\n');
  assert.doesNotMatch(alles, /futureflow|zyx_7851|desk\.rebel|purivelle|giyuuu|6a[ce]\w{22}|sk_[a-z0-9]{20}/i);
  const r = readFileSync(join(z, 'kino/rendern.mjs'), 'utf8'); assert.match(r, /\/kino\/film\.html/); assert.doesNotMatch(r, /automations/);
  for (const f of readdirSync(join(z, 'kino')).filter((x) => x.endsWith('.js') && !x.startsWith('three'))) for (const [, m] of readFileSync(join(z, 'kino', f), 'utf8').matchAll(/from '\.\/([^']+)'/g)) assert.ok(existsSync(join(z, 'kino', m)), `${f} braucht ${m}`);
});

test('Arbeitsablauf und Seite passen zusammen', () => {
  const y = readFileSync('kino-baukasten/vorlage/film.yml', 'utf8'), p = readFileSync('.github/workflows/jarvis-pages.yml', 'utf8'), h = readFileSync('kino-baukasten/index.html', 'utf8'), w = readFileSync('kino-baukasten/werkstatt.js', 'utf8');
  assert.match(y, /if: github\.event_name == 'workflow_dispatch' && inputs\.posten/); assert.match(y, /push:\n    paths: \['filme\/\*\.json'\]/); for (const f of ['CLAUDE.md', '.gitignore', 'ANLEITUNG.md']) assert.ok(y.includes(f), f); assert.match(y, /default: false/); assert.doesNotMatch(y, /run:[^\n]*\$\{\{ inputs/); assert.match(p, /node scripts\/kino-baukasten\.mjs _site\/kino-baukasten/); assert.match(p, /- 'kino-baukasten\/\*\*'/);
  for (const [, id] of w.matchAll(/\$\('#([a-zA-Z0-9]+)'\)/g)) assert.match(h, new RegExp(`id="${id}"`), id);
});
