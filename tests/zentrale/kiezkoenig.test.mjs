import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FELDER, GRUPPEN, MAX_RUNDEN } from '../../kiezkoenig/daten.js';
import { neuesSpiel, wuerfeln, kaufen, bauen, kannBauen, miete, zahlen, zugBeenden, botSchritt, nettoWert } from '../../kiezkoenig/spiel.js';

// fester Zufall: gleiche Würfe in jedem Testlauf
const seed = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const wurf = (a, b) => { const z = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01]; return () => z.shift(); };

test('Kiezkönig: 40 Felder, Ecken an 0/10/20/30, 8 Kieze mit 2-3 Straßen', () => {
  assert.equal(FELDER.length, 40);
  assert.deepEqual([0, 10, 20, 30].map((i) => FELDER[i].typ), ['start', 'funkloch', 'park', 'kontrolle']);
  assert.equal(Object.keys(GRUPPEN).length, 8);
  for (const g of Object.keys(GRUPPEN)) assert.ok([2, 3].includes(FELDER.filter((f) => f.gruppe === g).length), g);
  assert.equal(FELDER.filter((f) => f.typ === 'strasse').length, 22);
  assert.equal(FELDER.filter((f) => f.typ === 'linie').length, 4);
  assert.ok(!FELDER.some((f) => /schlossallee|parkstra|badstra|los$/i.test(f.name)), 'eigene Straßennamen');
});

test('Kiezkönig: würfeln, landen, kaufen, Miete verdoppelt bei ganzem Kiez, gleichmäßig bauen', () => {
  const st = neuesSpiel(['Du', 'Bot'], { bots: [false, true] });
  wuerfeln(st, wurf(1, 2));  // auf Feld 3 (Fischgasse)
  assert.equal(st.spieler[0].pos, 3);
  assert.equal(st.phase, 'kaufen');
  assert.ok(kaufen(st));
  assert.equal(st.spieler[0].geld, 1500 - 60);
  st.besitz[1] = { von: 0, stufe: 0 };
  assert.equal(miete(st, 3), FELDER[3].miete * 2);
  assert.ok(kannBauen(st, 0, 3));
  assert.ok(bauen(st, 3));
  assert.ok(!kannBauen(st, 0, 3), 'erst die anderen Straßen bebauen');
  assert.equal(miete(st, 3), FELDER[3].miete * 5);
  zugBeenden(st);
  assert.equal(st.dran, 1);
});

test('Kiezkönig: Pleite gibt Straßen an die Bank zurück, letzter Spieler gewinnt', () => {
  const st = neuesSpiel(['A', 'B']);
  st.besitz[39] = { von: 1, stufe: 0 };
  st.spieler[1].geld = 10;
  zahlen(st, 1, 0, 500, 'Test');
  assert.ok(st.spieler[1].pleite);
  assert.equal(st.besitz[39], undefined);
  assert.equal(st.spieler[0].geld, 1500 + 10 + 200);  // Restgeld + halber Straßenpreis
  assert.equal(st.sieger, 0);
});

test('Kiezkönig: komplette Bot-Spiele laufen ohne Fehler durch und haben immer einen Sieger', () => {
  for (let s = 1; s <= 25; s++) {
    const z = seed(s);
    const st = neuesSpiel(['A', 'B', 'C', 'D'], { bots: [true, true, true, true], zufall: z });
    let schritte = 0;
    while (st.sieger === null && schritte++ < 20000) botSchritt(st, z);
    assert.notEqual(st.sieger, null, `Spiel ${s} ohne Sieger`);
    assert.ok(st.runde <= MAX_RUNDEN + 1);
    for (const p of st.spieler) assert.ok(p.geld >= 0 && Number.isFinite(p.geld));
    assert.ok(nettoWert(st, st.sieger) > 0);
  }
});

test('Kiezkönig: alle Dateien laden dieselbe Version (sonst mischt der Browser alt und neu)', async () => {
  const { readFileSync } = await import('node:fs');
  const v = (datei, re) => readFileSync(`kiezkoenig/${datei}`, 'utf8').match(re)?.[1];
  const html = v('index.html', /ui\.js\?v=(\d+)/), ui1 = v('ui.js', /daten\.js\?v=(\d+)/), ui2 = v('ui.js', /spiel\.js\?v=(\d+)/), sp = v('spiel.js', /daten\.js\?v=(\d+)/);
  assert.ok(html, 'index.html lädt ui.js mit ?v=');
  assert.deepEqual([ui1, ui2, sp], [html, html, html]);
  const farben = Object.values(GRUPPEN).map((g) => g.farbe);
  assert.equal(new Set(farben).size, farben.length, 'jede Kiez-Farbe nur einmal');
});
