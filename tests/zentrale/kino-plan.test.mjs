import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KONTEN, faellig, kontoName, ladePlan, naechsterFilm, pauseGrund } from '../../automations/lib/kinoPlan.mjs';

const lies = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const jetzt = Date.parse('2026-12-29T01:00:00Z'), vor = (std) => new Date(jetzt - std * 3600000).toISOString();
const plan = [{ film: 'eins', konto: 'desk.rebel' }, { film: 'zwei', konto: 'desk.rebel' }, { film: 'drei', konto: 'zyx_7851' }];
const rel = (tag_name, std = 1) => ({ tag_name, created_at: vor(std) });

test('Kino-Plan: jeder Film existiert, gehört genau einem Konto und jedes Konto ist bekannt', () => {
  const p = ladePlan();
  assert.equal(new Set(p.map((x) => x.film)).size, p.length, 'derselbe Film nie auf zwei Konten');
  for (const { film, konto } of p) {
    assert.ok(KONTEN.includes(konto), konto);
    for (const e of ['txt', 'json']) assert.ok(existsSync(new URL(`../../automations/kino/${film}.${e}`, import.meta.url)), `${film}.${e}`);
    assert.ok(film === 'das-letzte-fenster' || existsSync(new URL(`../../automations/kino/filme/${film}.js`, import.meta.url)), film);
  }
  const optionen = lies('.github/workflows/kino-posten.yml').match(/options: \[([^\]]+)\]/)[1].split(', ');
  assert.deepEqual([...optionen].sort(), [...KONTEN].sort());
});

test('Kino-Plan: nimmt den neuesten Render des ersten noch nicht geposteten Films', () => {
  assert.equal(naechsterFilm(plan, 'desk.rebel', []), null, 'nicht gerendert = nicht dran');
  const r = [rel('ki-test-kino-20261228-0400-eins'), rel('ki-test-kino-20261228-0900-eins'), rel('ki-test-kino-20261228-0400-zwei')];
  assert.deepEqual(naechsterFilm(plan, 'desk.rebel', r), { film: 'eins', release: 'ki-test-kino-20261228-0900-eins' });
  assert.equal(naechsterFilm(plan, 'desk.rebel', [...r, rel('videobot-auto-eins-desk.rebel', 30)]).film, 'zwei');
  assert.equal(naechsterFilm(plan, 'desk.rebel', [rel('ki-test-kino-20261228-0400-nur-eins')]), null, 'ähnlicher Name zählt nicht');
});

test('Kino-Plan: höchstens ein Film je Konto und Tag', () => {
  const r = [rel('ki-test-kino-20261228-0400-eins'), rel('ki-test-kino-20261228-0400-zwei'), rel('ki-test-kino-20261228-0400-drei')];
  assert.deepEqual(faellig(plan, r, jetzt).map((x) => `${x.film}:${x.konto}`), ['drei:zyx_7851', 'eins:desk.rebel']);
  assert.deepEqual(faellig(plan, [...r, rel('videobot-auto-eins-desk.rebel', 5)], jetzt).map((x) => x.film), ['drei']);
  assert.deepEqual(faellig(plan, [...r, rel('videobot-auto-eins-desk.rebel', 21)], jetzt).map((x) => x.film), ['drei', 'zwei']);
});

test('Kino-Plan: alter Look setzt nur aus, wenn ein Film lief oder wartet', () => {
  assert.equal(pauseGrund(plan, 'desk.rebel', [], jetzt), '');
  assert.match(pauseGrund(plan, 'desk.rebel', [rel('ki-test-kino-20261228-0400-eins')], jetzt), /heute dran/);
  assert.match(pauseGrund(plan, 'desk.rebel', [rel('videobot-auto-eins-desk.rebel', 3)], jetzt), /vor weniger als 20 Stunden/);
  assert.equal(pauseGrund(plan, 'desk.rebel', [rel('videobot-auto-eins-desk.rebel', 25)], jetzt), '');
  assert.equal(pauseGrund(plan, 'futureflowxx', [rel('videobot-auto-eins-desk.rebel', 3)], jetzt), '');
  assert.equal(kontoName('giyuuu sama'), 'giyuuu-sama');
});

test('Kino-Plan: beide alten Bots fragen nach, der Autopilot postet nicht selbst', () => {
  assert.match(lies('.github/workflows/videobot-autopilot.yml'), /kinoPlan\.mjs --pause "\$KONTO"/);
  assert.match(lies('automations/113-buffer-verteiler.mjs'), /await kinoPause\(k\.name\)/);
  const y = lies('.github/workflows/kino-autopilot.yml');
  assert.ok(!/secrets\./.test(y) && /contents: read/.test(y));
  assert.match(lies('.github/workflows/kino-posten.yml'), /group: kino-posten-\$\{\{ inputs\.konto \}\}/);
});

test('Kino-Plan: der pünktliche Radar-Lauf startet den Autopiloten jede Nacht mit', () => {
  const y = lies('.github/workflows/automation-112-reselling-radar.yml');
  const muster = y.match(/case "\$JETZT" in ([^)]+)\) gh workflow run kino-autopilot\.yml/)?.[1].split('|') || [];
  assert.ok(muster.length >= 4);
  for (const m of muster) assert.match(m, /^0[0-4]\d\[0-7\]$/, 'nur nachts, Fenster breiter als der 3-Minuten-Takt');
});

test('Kino-Plan: nach einem Video im alten Look wartet der Film bis zur nächsten Nacht', () => {
  const r = [rel('ki-test-kino-20261228-0400-drei'), rel('videobot-auto-der-klempner-zyx_7851', 2)];
  assert.deepEqual(faellig(plan, r, jetzt), []);
  assert.deepEqual(faellig(plan, [r[0], rel('videobot-auto-der-klempner-zyx_7851', 22)], jetzt).map((x) => x.film), ['drei']);
  assert.deepEqual(faellig(plan, [r[0], rel('videobot-auto-der-klempner-desk.rebel', 2)], jetzt).map((x) => x.film), ['drei'], 'anderes Konto zählt nicht');
});
