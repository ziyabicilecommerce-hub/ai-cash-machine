// Kiez-Kart: Strecken, Fahrphysik, Runden, Items, Bots und Dateien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as P from '../../kiez-kart/physik.js';
import { STRECKEN, FAHRER, ITEMS } from '../../kiez-kart/strecken.js';

const zufall = (seed = 1) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const kart = (id, extra = {}) => P.neuerKart({ id, name: id, avatar: '🦊', farbe: 0xff0000, ...extra });

test('Strecken: geschlossen, gleichmäßig, ohne Überschneidung', () => {
  assert.ok(STRECKEN.length >= 3 && FAHRER.length >= 8 && Object.keys(ITEMS).length === 4);
  for (const def of STRECKEN) {
    const s = P.streckeBauen(def);
    assert.equal(s.punkte.length, P.PROBEN);
    assert.ok(s.laenge > 700 && s.laenge < 1400, `${def.name}: Länge ${s.laenge}`);
    const abstaende = s.punkte.map((q, i) => Math.hypot(s.punkte[(i + 1) % P.PROBEN].x - q.x, s.punkte[(i + 1) % P.PROBEN].z - q.z));
    assert.ok(Math.max(...abstaende) - Math.min(...abstaende) < 0.2, `${def.name}: Punkte ungleichmäßig`);
    // Teile der Strecke, die weit auseinander liegen, dürfen sich nicht berühren (Fahrbahn + Leitplanken)
    for (let i = 0; i < P.PROBEN; i += 3) for (let j = i + 3; j < P.PROBEN; j += 3) {
      const d = Math.min(j - i, P.PROBEN - (j - i)); if (d * s.schritt < 60) continue;
      assert.ok(Math.hypot(s.punkte[i].x - s.punkte[j].x, s.punkte[i].z - s.punkte[j].z) > def.breite + 16, `${def.name}: Überschneidung bei ${i}/${j}`);
    }
  }
});

test('Nächster Punkt und Seite', () => {
  const s = P.streckeBauen(STRECKEN[0]);
  const q = s.punkte[100];
  const r = P.naechster(s, q.x + q.nx * 4, q.z + q.nz * 4);
  assert.ok(Math.abs(r.i - 100) <= 2); assert.ok(Math.abs(r.seite - 4) < 0.3);
  assert.equal(P.naechster(s, q.x, q.z, 95).i, 100, 'Suche mit Hinweis');
});

test('Gas, Gras bremst, Turbo ist schneller, Lenken dreht', () => {
  const s = P.streckeBauen(STRECKEN[0]);
  const a = kart('a'); P.startAufstellen([a], s);
  for (let t = 0; t < 3; t += 1 / 60) P.kartSchritt(a, { lenk: 0 }, 1 / 60, s, t);
  assert.ok(a.v > 25 && a.v <= P.MAX + 0.01, `Tempo ${a.v}`);
  const w = a.w; P.kartSchritt(a, { lenk: 1 }, 0.1, s, 3); assert.ok(a.w < w, 'rechts lenken verringert den Winkel');
  const tb = kart('tb'); P.startAufstellen([tb], s); tb.v = P.MAX; tb.turbo = 2;
  for (let i = 0; i < 60; i++) P.kartSchritt(tb, { lenk: 0 }, 1 / 60, s, 4);
  assert.ok(tb.v > P.MAX + 5 && !tb.gras, `Turbo: ${tb.v}`);
  const g = kart('g'); P.startAufstellen([g], s);
  const q = s.punkte[g.idx]; g.x = q.x + q.nx * (s.breite / 2 + 4); g.z = q.z + q.nz * (s.breite / 2 + 4); g.v = P.MAX;
  for (let i = 0; i < 120; i++) { g.x = q.x + q.nx * (s.breite / 2 + 4); g.z = q.z + q.nz * (s.breite / 2 + 4); P.kartSchritt(g, { lenk: 0 }, 1 / 60, s, 0); }
  assert.ok(g.gras && g.v < 20, `Gras bremst: ${g.v}`);
});

test('Drift lädt Mini-Turbo und Super-Turbo', () => {
  const s = P.streckeBauen(STRECKEN[1]);
  const a = kart('a'); P.startAufstellen([a], s); a.v = 28;
  const fahren = (sek, e) => { let ev = []; for (let t = 0; t < sek; t += 1 / 60) ev = ev.concat(P.kartSchritt(a, e, 1 / 60, s, 0)); return ev; };
  fahren(0.5, { lenk: 1, drift: true }); assert.equal(a.drift, 1);
  assert.deepEqual(fahren(0.05, { lenk: 0, drift: false }), [], 'zu kurz gedriftet: kein Turbo');
  a.v = 28; fahren(0.9, { lenk: 1, drift: true });
  assert.ok(fahren(0.02, { lenk: 0, drift: false }).includes('miniturbo')); assert.ok(a.turbo > 0);
  a.v = 28; fahren(1.6, { lenk: -1, drift: true });
  assert.ok(fahren(0.02, { lenk: 0, drift: false }).includes('superturbo'));
});

test('Bots fahren auf jeder Strecke 3 Runden ins Ziel, Rangliste stimmt', () => {
  for (const def of STRECKEN) {
    const s = P.streckeBauen(def);
    const karts = [0.92, 0.8, 0.7, 0.6].map((st, i) => kart(`bot${i}`, { bot: true, staerke: st }));
    P.startAufstellen(karts, s);
    const boxen = P.boxenBauen(s); const rnd = zufall(4); let t = 0; const runden = new Set();
    while (t < 200 && !karts.every((k) => k.fertig)) {
      const rang = P.rangliste(karts);
      for (const k of karts) {
        const e = P.botEingabe(k, s, karts, rnd);
        for (const ev of P.kartSchritt(k, e, 1 / 30, s, t)) if (ev === 'runde') runden.add(`${k.id}-${k.runde}`);
        P.schubsen(k, karts); P.boxenPruefen(k, boxen, t, rang.indexOf(k), karts.length, rnd);
        if (e.item) P.itemBenutzen(k);
      }
      t += 1 / 30;
    }
    assert.ok(karts.every((k) => k.fertig), `${def.name}: nicht alle im Ziel`);
    assert.ok(karts.every((k) => k.zeit > 60 && k.zeit < 160), `${def.name}: Zeiten ${karts.map((k) => k.zeit)}`);
    const r = P.rangliste(karts);
    for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].zeit <= r[i].zeit);
  }
});

test('Runden zählen auch rückwärts korrekt', () => {
  const s = P.streckeBauen(STRECKEN[0]); const a = kart('a'); P.startAufstellen([a], s);
  const setzen = (i) => { const q = s.punkte[i]; a.x = q.x; a.z = q.z; a.v = 0; P.kartSchritt(a, { lenk: 0 }, 0.001, s, 0); };
  for (const i of [P.PROBEN - 10, P.PROBEN - 3, 2, 10]) setzen(i);
  assert.equal(a.runde, 1);
  for (const i of [2, P.PROBEN - 3]) setzen(i);
  assert.equal(a.runde, 0, 'zurück über die Linie zählt nicht');
});

test('Items: Ziehen, Kristalle, Öl, Bombe, Blase', () => {
  const s = P.streckeBauen(STRECKEN[0]);
  const zaehle = (platz) => { const n = {}; const rnd = zufall(platz + 1); for (let i = 0; i < 4000; i++) { const it = P.itemZiehen(platz, 4, rnd); n[it] = (n[it] || 0) + 1; } return n; };
  const vorne = zaehle(0), hinten = zaehle(3);
  assert.ok(hinten.turbo > vorne.turbo * 1.8, 'Letzte bekommen öfter Turbo');
  assert.ok(vorne.oel > hinten.oel, 'Erste bekommen öfter Öl');
  const boxen = P.boxenBauen(s); assert.equal(boxen.length, 12);
  const a = kart('a'); a.x = boxen[0].x; a.z = boxen[0].z;
  assert.ok(P.boxenPruefen(a, boxen, 10, 0, 4, zufall(2)));
  assert.equal(P.boxenPruefen(a, boxen, 11, 0, 4), null, 'Kristall ist weg und ich habe schon ein Item');
  a.item = 'oel'; a.w = 0; a.x = 0; a.z = 0;
  const oel = P.itemBenutzen(a); assert.equal(oel.art, 'oel'); assert.ok(oel.z < 0, 'Öl landet hinter dem Kart');
  a.item = 'bombe'; const b = P.itemBenutzen(a); assert.equal(b.art, 'bombe');
  const vorher = b.z; P.objektSchritt(b, 0.1); assert.ok(b.z > vorher, 'Bombe fliegt nach vorne');
  const opfer = kart('o'); opfer.x = b.x; opfer.z = b.z; assert.ok(P.trifft(b, opfer)); assert.ok(P.drehen(opfer)); assert.ok(opfer.dreh > 0);
  const geschuetzt = kart('g'); geschuetzt.item = 'blase'; P.itemBenutzen(geschuetzt);
  assert.equal(P.drehen(geschuetzt), false, 'Blase fängt den Treffer ab'); assert.equal(geschuetzt.blase, 0);
  const t = kart('t'); t.item = 'turbo'; assert.deepEqual(P.itemBenutzen(t), { art: 'turbo' }); assert.ok(t.turbo > 1);
  assert.equal(P.itemBenutzen(t), null, 'ohne Item passiert nichts');
});

test('Dateien: gleiche ?v=-Version und unter 500 Zeilen (außer three.js)', () => {
  const ordner = 'kiez-kart'; const versionen = new Set();
  for (const d of readdirSync(ordner)) {
    if (d.startsWith('three') || d.startsWith('THREE')) continue;
    const text = readFileSync(`${ordner}/${d}`, 'utf8');
    assert.ok(text.split('\n').length < 500, `${d} hat zu viele Zeilen`);
    for (const m of text.matchAll(/\.js\?v=(\d+)/g)) versionen.add(m[1]);
  }
  assert.equal(versionen.size, 1, `verschiedene Versionen: ${[...versionen]}`);
});
