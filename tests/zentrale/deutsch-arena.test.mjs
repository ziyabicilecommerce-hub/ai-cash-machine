// Deutsch-Arena: Fragen-Qualität und Spiel-Logik (Punkte, Leiter, Einstufung, 1 vs 1 vs 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as S from '../../deutsch-arena/spiel.js';

const zufall = (seed = 1) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('jedes Niveau hat mindestens 40 saubere Fragen', () => {
  const ids = new Set();
  for (const n of S.NIVEAUS) {
    const fragen = S.ALLE[n];
    assert.ok(fragen.length >= 40, `${n}: nur ${fragen.length} Fragen`);
    const texte = new Set();
    for (const f of fragen) {
      assert.equal(f.niveau, n, f.id);
      assert.ok(!ids.has(f.id), `doppelte ID ${f.id}`); ids.add(f.id);
      assert.ok(S.TYP_NAME[f.typ], `${f.id}: unbekannter Typ ${f.typ}`);
      assert.ok(f.frage.trim().length > 5 && f.erklaerung.trim().length > 5, `${f.id}: Frage oder Erklärung fehlt`);
      assert.equal(f.optionen.length, 4, `${f.id}: braucht genau 4 Antworten`);
      assert.equal(new Set(f.optionen.map((o) => o.trim())).size, 4, `${f.id}: doppelte Antwort`);
      assert.ok(f.optionen.every((o) => o.trim()), `${f.id}: leere Antwort`);
      if (f.typ === 'lesen') assert.ok(f.text && f.text.length > 40, `${f.id}: Lesetext fehlt`);
      const schluessel = `${f.text || ''}|${f.frage}|${f.optionen[0]}`;
      assert.ok(!texte.has(schluessel), `${f.id}: Frage doppelt`); texte.add(schluessel);
    }
  }
});

test('Mischen behält die richtige Antwort', () => {
  const rnd = zufall(7);
  for (const f of Object.values(S.ALLE).flat()) {
    const g = S.frageVorbereiten(f, rnd);
    assert.equal(g.optionen[g.richtig], f.optionen[0], f.id);
    assert.deepEqual([...g.optionen].sort(), [...f.optionen].sort(), f.id);
  }
  // die richtige Antwort landet nicht immer an derselben Stelle
  const stellen = new Set(S.fragenZiehen('B1', 30, zufall(3)).map((f) => f.richtig));
  assert.ok(stellen.size >= 3);
});

test('Leiter: gleich viele Fragen je Niveau, von A2 nach C2', () => {
  for (const anzahl of [10, 13, 15, 20]) {
    const fragen = S.fragenZiehen('leiter', anzahl, zufall(anzahl));
    assert.equal(fragen.length, anzahl);
    const stufen = fragen.map((f) => S.NIVEAUS.indexOf(f.niveau));
    assert.deepEqual(stufen, [...stufen].sort((a, b) => a - b), 'aufsteigend');
    const je = S.NIVEAUS.map((n) => fragen.filter((f) => f.niveau === n).length);
    assert.ok(Math.max(...je) - Math.min(...je) <= 1, `ungleich verteilt: ${je}`);
    assert.equal(new Set(fragen.map((f) => f.id)).size, anzahl, 'keine Frage doppelt');
  }
  assert.throws(() => S.fragenZiehen('D3', 5));
});

test('Punkte: richtig, Tempo und Serie', () => {
  assert.equal(S.punkte(false, 20000, 20000, 1, 'C2'), 0);
  assert.equal(S.punkte(true, 20000, 20000, 1, 'A2'), 100);
  assert.equal(S.punkte(true, 10000, 20000, 1, 'A2'), 75);
  assert.equal(S.punkte(true, 0, 20000, 1, 'A2'), 50);
  assert.equal(S.punkte(true, 20000, 20000, 3, 'A2'), 120);
  assert.equal(S.punkte(true, 20000, 20000, 99, 'A2'), 150, 'Serien-Bonus höchstens +50');
  assert.equal(S.punkte(true, 0, 0, 1, 'C2'), 200, 'Training ohne Zeit: volle Punkte');
  assert.ok(S.punkte(true, 20000, 20000, 1, 'C2') > S.punkte(true, 20000, 20000, 1, 'B1'));
});

test('1 vs 1 vs 1: ganze Partie bis zur Rangliste', () => {
  const sp = [S.neuerSpieler('Ziya', '🦊'), S.neuerSpieler('Ali', '🐼'), S.neuerSpieler('Ben', '🐸')];
  const st = S.neuesSpiel(sp, { niveau: 'leiter', anzahl: 10, dauer: 20000 }, zufall(11));
  assert.equal(st.fragen.length, 10);
  let runden = 0;
  while (st.phase !== 'ende') {
    const f = st.fragen[st.nr];
    assert.ok(S.antworten(st, 0, f.richtig, 2000));
    assert.ok(!S.antworten(st, 0, (f.richtig + 1) % 4, 1000), 'nur eine Antwort pro Frage');
    assert.ok(S.antworten(st, 1, (f.richtig + 1) % 4, 1000));
    assert.ok(!S.alleGeantwortet(st), 'Ben fehlt noch');
    const erg = S.aufloesen(st);
    assert.equal(erg[0].ok, true); assert.equal(erg[1].ok, false); assert.equal(erg[2].wahl, null);
    assert.ok(!S.antworten(st, 2, f.richtig, 100), 'nach der Auflösung zählt nichts mehr');
    S.weiter(st); runden++;
  }
  assert.equal(runden, 10);
  const r = S.rangliste(st);
  assert.deepEqual(r.map((s) => s.name).slice(0, 1), ['Ziya']);
  assert.equal(r[0].richtig, 10); assert.equal(r[0].besteSerie, 10);
  assert.equal(st.spieler[1].punkte, 0);
});

test('Antworten werden geprüft, getrennte Spieler blockieren nicht', () => {
  const st = S.neuesSpiel([S.neuerSpieler('A', '🦊'), S.neuerSpieler('B', '🐼')], { niveau: 'B2', anzahl: 3, dauer: 15000 }, zufall(5));
  assert.ok(!S.antworten(st, 0, 4, 100)); assert.ok(!S.antworten(st, 0, 'x', 100)); assert.ok(!S.antworten(st, 5, 1, 100));
  assert.ok(S.antworten(st, 0, 1, 99999)); assert.equal(st.antworten[0].ms, 15000, 'Zeit wird gekappt');
  assert.ok(!S.alleGeantwortet(st));
  st.spieler[1].weg = true;
  assert.ok(S.alleGeantwortet(st));
});

test('Bots antworten gültig und auf leichten Niveaus öfter richtig', () => {
  const rnd = zufall(9); const bot = S.neuerSpieler('Lexi', '🤖', true, 0.85);
  const quote = (n) => { const fr = S.fragenZiehen(n, 40, rnd); return fr.filter((f) => S.botAntwort(bot, f, 20000, rnd).wahl === f.richtig).length / fr.length; };
  for (const f of S.fragenZiehen('C1', 20, rnd)) {
    const a = S.botAntwort(bot, f, 20000, rnd);
    assert.ok([0, 1, 2, 3].includes(a.wahl)); assert.ok(a.ms >= 5000 && a.ms <= 15000);
  }
  assert.ok(quote('A2') > quote('C2'));
});

test('Einstufungstest: A2 bis C2', () => {
  const durch = (antwortFn) => { const e = S.einstufungStart(zufall(2)); let n = 0; while (!e.fertig && n < 40) { S.einstufungAntwort(e, antwortFn(e), zufall(n + 3)); n++; } return { e, n }; };
  const alles = durch(() => true); assert.equal(alles.e.ergebnis, 'C2'); assert.equal(alles.n, 25);
  const nichts = durch(() => false); assert.equal(nichts.e.ergebnis, 'A1'); assert.equal(nichts.n, 5);
  const b1 = durch((e) => e.stufe < 2 || e.i >= 3); // A2 und B1 alles richtig, B2 nur 2 von 5
  assert.equal(b1.e.ergebnis, 'B1');
  assert.deepEqual(S.einstufungBilanz(b1.e).B2, { richtig: 2, gesamt: 5 });
});

test('Dateien: gleiche ?v=-Version überall und unter 500 Zeilen', () => {
  const ordner = 'deutsch-arena';
  const versionen = new Set();
  for (const d of readdirSync(ordner)) {
    const text = readFileSync(`${ordner}/${d}`, 'utf8');
    assert.ok(text.split('\n').length < 500, `${d} hat zu viele Zeilen`);
    for (const m of text.matchAll(/\.(?:js)\?v=(\d+)/g)) versionen.add(m[1]);
  }
  assert.equal(versionen.size, 1, `verschiedene Versionen: ${[...versionen]}`);
});
