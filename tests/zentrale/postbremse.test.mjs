// Post-Bremse und Kanal-Liste: jeder Bot kennt die neuen Buffer-Nummern, keiner postet zu viel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { KANAL_LISTE, schluesselFuer, anzeigeName } from '../../automations/lib/kanaele.mjs';
import { naechsterPlatz, RUHE_STUNDEN, ABSTAND_MIN } from '../../automations/lib/postbremse.mjs';
import { KANAELE, TIKTOK } from '../../automations/lib/bufferVerteiler.mjs';
import { KONTEN } from '../../automations/lib/kinoPlan.mjs';

const lies = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const [A, B, C] = KANAL_LISTE.map((k) => k.id), JETZT = Date.parse('2026-12-31T02:30:00Z'), vor = (min) => new Date(JETZT - min * 60000).toISOString();

test('Kanäle: 6 verschiedene Nummern, Statistik und Film-Plan behalten die internen Namen', () => {
  assert.equal(new Set(KANAL_LISTE.map((k) => k.id)).size, 6);
  assert.deepEqual(KANAL_LISTE.map((k) => k.schluessel.replace(/\s+/g, '-')).sort(), [...KONTEN].sort());
  assert.equal(schluesselFuer(A), 'futureflowx3'); assert.equal(schluesselFuer('fremd', 'x'), 'x');
  assert.notEqual(anzeigeName('zyx_7851'), anzeigeName('purivelle.785'), 'nachtfrass gibt es auf TikTok und Instagram');
  for (const k of [...KANAELE, ...TIKTOK]) assert.equal(schluesselFuer(k.id), k.name);
});

test('Kanäle: keine alte Nummer mehr im Code, jede Nummer steht beim richtigen Konto', () => {
  const alt = /6ac7cb606a5c39cc|6ac7ca226a5c39cc|6ac7cae66a5c39cc|6ae8f441e29c69a1|6ae8f3dbe29c69a1|6ae8f39ae29c69a1/;
  const dateien = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'automations', '.github/workflows', 'buffer-verteiler'], { encoding: 'utf8', cwd: new URL('../..', import.meta.url) }).split('\n').filter((f) => /\.(mjs|py|yml)$|stand\.json$/.test(f));
  assert.deepEqual(dateien.filter((f) => alt.test(lies(f))), []);
  const y = lies('.github/workflows/kino-posten.yml'), v = lies('.github/workflows/videobot-autopilot.yml');
  for (const k of KANAL_LISTE) assert.ok(y.includes(`${k.schluessel.replace(/\s+/g, '-')}) KANAL=${k.id} ;;`), k.schluessel);
  for (const [, konto, id] of v.matchAll(/konto: ([\w.]+), kanal: ([a-f\d]{24})/g)) assert.equal(schluesselFuer(id), konto);
});

test('Post-Bremse: höchstens ein Video je Kanal in 20 Stunden, auch wenn es nur eingeplant ist', () => {
  assert.equal(naechsterPlatz([{ channelId: A, sentAt: vor(19 * 60), text: 'x' }], A, { jetzt: JETZT }).ok, false);
  assert.equal(naechsterPlatz([{ channelId: A, dueAt: vor(-16 * 60), status: 'scheduled', text: 'x' }], A, { jetzt: JETZT }).ok, false);
  assert.equal(naechsterPlatz([{ channelId: A, sentAt: vor((RUHE_STUNDEN + 1) * 60), text: 'x' }], A, { jetzt: JETZT }).ok, true);
  assert.match(naechsterPlatz([{ channelId: A, sentAt: vor(60), text: 'x' }], A, { jetzt: JETZT }).grund, /lichtsammler1 \(TikTok\)/);
});

test('Post-Bremse: Fehler, Entwürfe und Stories zählen nicht', () => {
  const posts = [{ channelId: A, dueAt: vor(5), status: 'error', text: 'x' }, { channelId: A, dueAt: vor(5), status: 'draft', text: 'x' }, { channelId: A, sentAt: vor(5), status: 'sent', text: '' }];
  assert.deepEqual(naechsterPlatz(posts, A, { jetzt: JETZT }), { ok: true, dueAt: '2026-12-31T02:34:00Z' });
});

test('Post-Bremse: zwischen zwei Kanälen liegen immer mindestens 30 Minuten', () => {
  const posts = [{ channelId: B, sentAt: vor(10), text: 'x' }, { channelId: C, dueAt: vor(-25), status: 'scheduled', text: 'x' }], raus = [];
  for (const k of KANAL_LISTE.filter((x) => ![B, C].includes(x.id))) { const p = naechsterPlatz(posts, k.id, { jetzt: JETZT }); assert.ok(p.ok); raus.push(p.dueAt); posts.push({ channelId: k.id, dueAt: p.dueAt, status: 'scheduled', text: 'x' }); }
  const zeiten = posts.map((p) => Date.parse(p.sentAt || p.dueAt)).sort((a, b) => a - b);
  for (let i = 1; i < zeiten.length; i++) assert.ok(zeiten[i] - zeiten[i - 1] >= ABSTAND_MIN * 60000, JSON.stringify(raus));
  assert.ok(raus.every((z) => Date.parse(z) > JETZT + 3 * 60000));
});

test('Post-Bremse: alle Bots, die noch laufen, fragen vorher nach', () => {
  assert.match(lies('automations/schatten/posten.mjs'), /naechsterPlatz\(await ladePosts/);
  assert.equal(lies('automations/113-buffer-verteiler.mjs').match(/naechsterPlatz\(/g).length, 2);
  assert.ok(!/mode: 'shareNow'/.test(lies('automations/113-buffer-verteiler.mjs')));
  assert.match(lies('automations/119-serie-tag.mjs'), /naechsterPlatz\(await ladePosts/);
  for (const f of ['kino-posten', 'videobot-autopilot']) assert.match(lies(`.github/workflows/${f}.yml`), /postbremse\.mjs --frei "\$KANAL"/);
  assert.match(lies('.github/workflows/serie-100-tage.yml'), /119-serie-tag\.mjs --frei/);
});
