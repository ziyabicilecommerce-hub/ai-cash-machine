// Lügen-Detektor: Spiel-Logik (Abgeben, Raten, Punkte, Reihenfolge, Titel) und Inhalte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as S from '../../luegen-detektor/spiel.js';
import { BOT_SAETZE, IDEEN, BOT_NAMEN } from '../../luegen-detektor/inhalte.js';

const zufall = (seed = 1) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const drei = (n) => [`${n} war schon mal in Japan.`, `${n} kann jonglieren.`, `${n} hat Angst vor Tauben.`];

test('Inhalte: Bot-Sätze gültig, genug Ideen und Bot-Namen', () => {
  assert.ok(BOT_SAETZE.length >= 8 && IDEEN.length >= 20 && BOT_NAMEN.length >= 3);
  for (const b of BOT_SAETZE) {
    const st = { phase: 'schreiben', spieler: [S.neuerSpieler('Bot', '🤖', true)] };
    assert.equal(S.einreichen(st, 0, b.saetze, b.luege), '', b.saetze[0]);
    assert.ok(b.saetze.every((t) => t.length <= S.MAX_ZEICHEN));
  }
});

test('Abgeben prüft die Sätze', () => {
  const st = S.neuesSpiel([S.neuerSpieler('Ziya', '🦊')], {}, zufall(1));
  assert.match(S.einreichen(st, 0, ['a', 'b'], 0), /3 Sätze/);
  assert.match(S.einreichen(st, 0, ['Hallo du', 'x', 'Tschüss du'], 0), /3 Zeichen/);
  assert.match(S.einreichen(st, 0, ['Ich mag Eis.', 'ich mag eis.', 'Ich mag Pizza.'], 0), /verschieden/);
  assert.match(S.einreichen(st, 0, drei('Ich'), 3), /gelogen/);
  assert.equal(S.einreichen(st, 9, drei('Ich'), 0), 'Gerade kann man nichts abgeben.');
  assert.equal(S.einreichen(st, 0, ['  Ich   war in Rom. ', 'Ich kann reiten.', 'x'.repeat(500)], '2'), '');
  assert.equal(st.spieler[0].saetze[0], 'Ich war in Rom.', 'Leerzeichen bereinigt');
  assert.equal(st.spieler[0].saetze[2].length, S.MAX_ZEICHEN, 'gekürzt');
  assert.equal(st.spieler[0].luege, 2);
});

test('Bots geben sofort ab, Menschen nicht', () => {
  const st = S.neuesSpiel([S.neuerSpieler('Ziya', '🦊'), S.neuerSpieler('Robo', '🤖', true), S.neuerSpieler('Byte', '👾', true)], {}, zufall(2));
  assert.deepEqual(st.spieler.map((s) => s.bereit), [false, true, true]);
  assert.notDeepEqual(st.spieler[1].saetze, st.spieler[2].saetze, 'jeder Bot hat eigene Sätze');
  assert.ok(!S.alleBereit(st));
  S.einreichen(st, 0, drei('Ich'), 1);
  assert.ok(S.alleBereit(st));
});

test('Ganze Partie mit 3 Spielern: Punkte, Täuschen, Reihenfolge, Titel', () => {
  const rnd = zufall(5);
  const sp = ['Ziya', 'Ali', 'Ben'].map((n) => S.neuerSpieler(n, '🦊'));
  const st = S.neuesSpiel(sp, { dauer: 30000 }, rnd);
  sp.forEach((s, i) => assert.equal(S.einreichen(st, i, drei(s.name), i), ''));
  assert.ok(S.rundenStarten(st, rnd));
  assert.deepEqual([...st.reihenfolge].sort(), [0, 1, 2], 'jeder ist genau einmal dran');
  let runden = 0;
  while (st.phase !== 'ende') {
    const r = S.oeffentlicheRunde(st);
    const autor = st.spieler[st.autor];
    assert.deepEqual([...r.saetze].sort(), [...autor.saetze].sort(), 'alle 3 Sätze sichtbar');
    assert.ok(!('luege' in r), 'die Lösung wird nicht verraten');
    const luege = S.luegeAngezeigt(st);
    assert.equal(r.saetze[luege], autor.saetze[autor.luege]);
    assert.ok(!S.raten(st, st.autor, luege, 100), 'der Autor darf nicht raten');
    // Ziya erkennt immer sofort, Ali liegt immer falsch, Ben tippt nie
    const andere = [0, 1, 2].filter((i) => i !== st.autor);
    for (const i of andere) {
      if (st.spieler[i].name === 'Ziya') assert.ok(S.raten(st, i, luege, 0));
      if (st.spieler[i].name === 'Ali') assert.ok(S.raten(st, i, (luege + 1) % 3, 15000));
    }
    assert.ok(!S.raten(st, andere[0], luege, 0), 'nur ein Tipp pro Runde');
    if (andere.some((i) => st.spieler[i].name === 'Ben')) assert.ok(!S.alleGeraten(st));
    const l = S.aufloesen(st);
    assert.equal(l.luege, luege);
    S.weiter(st, rnd); runden++;
  }
  assert.equal(runden, 3);
  const [ziya, ali, ben] = st.spieler;
  // Ziya: 2× erkannt mit vollem Tempo (2 × 150), als Autor täuscht sie Ali (75)
  assert.equal(ziya.erkannt, 2); assert.equal(ziya.punkte, 2 * 150 + 75);
  // Ali: nie erkannt; als Autor täuscht er niemanden (Ziya erkennt, Ben tippt nicht)
  assert.equal(ali.erkannt, 0); assert.equal(ali.punkte, 0);
  // Ben: tippt nie; als Autor täuscht er Ali
  assert.equal(ben.punkte, 75); assert.equal(ben.getaeuscht, 1);
  assert.deepEqual(S.rangliste(st).map((s) => s.name), ['Ziya', 'Ben', 'Ali']);
  const t = S.titel(st);
  assert.deepEqual(t.detektiv, [0]);
  assert.deepEqual(t.luegner.sort(), [0, 2], 'Gleichstand: beide sind Meister-Lügner');
});

test('Tempo-Bonus, getrennte Spieler und zu wenige Abgaben', () => {
  const st = S.neuesSpiel(['A', 'B', 'C'].map((n) => S.neuerSpieler(n, '🙂')), { dauer: 20000 }, zufall(8));
  S.einreichen(st, 0, drei('A'), 0);
  assert.ok(!S.rundenStarten(st), 'mit nur einer Abgabe startet nichts');
  S.einreichen(st, 1, drei('B'), 2);
  assert.ok(S.rundenStarten(st));
  assert.equal(st.reihenfolge.length, 2, 'wer nicht abgegeben hat, ist nicht dran');
  const rater = st.autor === 0 ? 1 : 0;
  assert.ok(!S.alleGeraten(st), 'C fehlt noch');
  st.spieler[2].weg = true;
  assert.ok(S.raten(st, rater, S.luegeAngezeigt(st), 10000));
  assert.ok(S.alleGeraten(st), 'getrennte Spieler blockieren nicht');
  assert.equal(S.aufloesen(st).erg[rater].p, 100 + 25, 'halbe Zeit = halber Tempo-Bonus');
  assert.ok(!S.raten(st, rater, 0, 0), 'nach der Auflösung zählt nichts mehr');
  const b = S.botTipp(20000, zufall(3));
  assert.ok([0, 1, 2].includes(b.wahl) && b.ms >= 6000 && b.ms <= 16000);
});

test('Dateien: gleiche ?v=-Version überall und unter 500 Zeilen', () => {
  const ordner = 'luegen-detektor'; const versionen = new Set();
  for (const d of readdirSync(ordner)) {
    const text = readFileSync(`${ordner}/${d}`, 'utf8');
    assert.ok(text.split('\n').length < 500, `${d} hat zu viele Zeilen`);
    for (const m of text.matchAll(/\.js\?v=(\d+)/g)) versionen.add(m[1]);
  }
  assert.equal(versionen.size, 1, `verschiedene Versionen: ${[...versionen]}`);
});
