// 06.12.: #653 gab _automation-runner.yml "models: read" – alle Aufrufer ohne dieses Recht
// endeten mit startup_failure. Dieser Test prüft: jeder Aufrufer gewährt jedes Recht des Runners.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DIR = '.github/workflows';
const STUFE = { none: 0, read: 1, write: 2 };

function rechteBlock(text, einrueckung) {
  const zeilen = text.split('\n');
  const start = zeilen.findIndex((z) => z === `${einrueckung}permissions:`);
  if (start < 0) return null;
  const rechte = {};
  for (const z of zeilen.slice(start + 1)) {
    if (z.trim() === '' || z.trim().startsWith('#')) continue;
    const m = z.match(new RegExp(`^${einrueckung}  ([a-z-]+):\\s*(read|write|none)\\s*(#.*)?$`));   // Kommentar hinter dem Recht ist erlaubt
    if (!m) break;
    rechte[m[1]] = m[2];
  }
  return rechte;
}

test('jeder Runner-Aufrufer gewährt alle Rechte, die _automation-runner.yml verlangt', () => {
  const runner = rechteBlock(readFileSync(`${DIR}/_automation-runner.yml`, 'utf8'), '    ');
  assert.ok(runner && Object.keys(runner).length > 0, 'Runner hat keinen Rechte-Block');
  const fehler = [];
  for (const datei of readdirSync(DIR).filter((d) => /\.ya?ml$/.test(d) && d !== '_automation-runner.yml')) {
    const text = readFileSync(`${DIR}/${datei}`, 'utf8');
    if (!text.includes('uses: ./.github/workflows/_automation-runner.yml')) continue;
    const eigen = rechteBlock(text, '');
    for (const [recht, stufe] of Object.entries(runner)) {
      const hat = eigen ? (eigen[recht] ?? 'none') : 'write';
      if (STUFE[hat] < STUFE[stufe]) fehler.push(`${datei}: ${recht} ${hat} < ${stufe}`);
    }
  }
  assert.deepEqual(fehler, []);
});

// 17.12.: Die Podcast-Fabrik fiel zweimal aus, weil Pollinations streikte und der Ersatz (GitHub Models) ohne
// "models: read" nicht durfte. Jeder eigene Workflow, der ein Skript mit der Gratis-KI startet, braucht das Recht.
test('Workflows mit Gratis-KI (lib/ki.mjs, lib/kiJson.mjs) haben "models: read"', () => {
  const fehler = [];
  for (const datei of readdirSync(DIR).filter((d) => /\.ya?ml$/.test(d) && d !== '_automation-runner.yml')) {
    const text = readFileSync(`${DIR}/${datei}`, 'utf8');
    const eigen = rechteBlock(text, '');
    if (!eigen) continue;   // ohne Rechte-Block gelten die Standardrechte des Repos
    const skripte = [...new Set([...text.matchAll(/node (automations\/[\w./-]+\.mjs)/g)].map((m) => m[1]))];
    const mitKi = skripte.filter((s) => { try { return /lib\/ki(Json)?\.mjs|\.\/ki(Json)?\.mjs/.test(readFileSync(s, 'utf8')); } catch { return false; } });
    if (mitKi.length && STUFE[eigen.models ?? 'none'] < STUFE.read) fehler.push(`${datei} (${mitKi.join(', ')})`);
  }
  assert.deepEqual(fehler, []);
});
