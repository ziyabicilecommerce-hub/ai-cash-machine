// Flitz & Quaki: alle 1000 Level gültig und schaffbar, Physik (Sprung, Wände, Gegner, Boss, Schild).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as L from '../../flitz-quaki/level.js';
import * as P from '../../flitz-quaki/physik.js';

const FEST = new Set(['#', 'B', 'G', 'X', 'K']);
// Oberkante des Bodens: von unten nach oben, solange fest (schwebende Blöcke zählen nicht als Boden)
const oberkante = (lv, x) => { let top = null; for (let y = L.HOEHE - 1; y >= 0 && FEST.has(lv.kacheln[y][x]); y--) top = y; return top; };

test('alle 1000 Level werden gebaut, sind gleich bei gleicher Nummer und haben Start, Ziel und Bosse', () => {
  assert.deepEqual(L.levelBauen(37).kacheln, L.levelBauen(37).kacheln, 'gleicher Seed = gleiches Level');
  assert.notDeepEqual(L.levelBauen(37).kacheln, L.levelBauen(38).kacheln);
  for (let nr = 1; nr <= L.LEVEL_MAX; nr++) {
    const lv = L.levelBauen(nr);
    assert.ok(lv.breite >= 100 && lv.breite <= 260, `Level ${nr}: Breite ${lv.breite}`);
    assert.ok(lv.kacheln.every((r) => r.length === lv.breite));
    assert.ok(oberkante(lv, 2) !== null && oberkante(lv, Math.floor(lv.ziel.x)) !== null, `Level ${nr}: Start/Ziel ohne Boden`);
    assert.ok(lv.checkpoint.x > 2 && lv.checkpoint.x < lv.ziel.x, `Level ${nr}: Checkpoint`);
    if (nr % 10 === 0) {
      assert.ok(lv.boss && lv.arena > 0, `Level ${nr}: Boss fehlt`);
      assert.equal(lv.boss.typ, nr % 100 === 0 ? 'baron' : 'waechter');
      assert.equal(lv.thema, 'burg');
    } else assert.equal(lv.boss, null);
  }
  assert.equal(L.levelBauen(1000).boss.hp, 10, 'Endkampf ist der härteste');
});

test('Level sind schaffbar: Lücken überspringbar, Stufen hochkommbar', () => {
  const sprungHoehe = P.SPRUNG ** 2 / (2 * P.G), sprungWeite = (2 * P.SPRUNG / P.G) * P.LAUF;
  assert.ok(sprungHoehe > 3.4 && sprungWeite > 5.8, `Sprung ${sprungHoehe.toFixed(2)} hoch, ${sprungWeite.toFixed(2)} weit`);
  for (let nr = 1; nr <= L.LEVEL_MAX; nr += 7) {
    const lv = L.levelBauen(nr);
    // Hilfe = Bretter ('=') oder bewegliche Plattformen im Bereich von a bis b
    const hilfe = (a, b) => lv.plattformen.some((p) => p.x <= b + 2 && p.x + p.b + (p.achse === 'x' ? p.weite : 0) >= a - 2)
      || lv.kacheln.some((r) => r.slice(Math.max(0, a), b + 1).includes('='));
    let luecke = 0, vorher = oberkante(lv, 0);
    for (let x = 1; x < lv.breite - 1; x++) {   // letzte Spalte = Abschlusswand der Boss-Arena
      const o = oberkante(lv, x);
      if (o === null) { luecke++; continue; }
      if (luecke && !hilfe(x - luecke, x - 1)) assert.ok(luecke <= 5, `Level ${nr}: Lücke ${luecke} bei x=${x}`);
      if (vorher !== null && !hilfe(x - 4, x)) assert.ok(vorher - o <= 3, `Level ${nr}: Stufe ${vorher - o} bei x=${x}`);
      luecke = 0; vorher = o;
    }
  }
});

function testWelt(zeilen) {
  const kacheln = zeilen.map((z) => z.split(''));
  while (kacheln.length < L.HOEHE) kacheln.unshift(Array(kacheln[0].length).fill('.'));
  const level = { nr: 1, breite: kacheln[0].length, kacheln, gegner: [], muenzen: [], plattformen: [], boss: null, arena: 0 };
  return P.welt(level);
}
const boden = (b) => [...Array(2)].map(() => '#'.repeat(b));

test('Spieler: landet, läuft, springt etwa 3,6 Kacheln hoch, stoppt an Wänden', () => {
  const w = testWelt(['.'.repeat(30), '.'.repeat(20) + '#' + '.'.repeat(9), ...boden(30)]);
  const s = P.spielerNeu(0, 2, 5);
  for (let i = 0; i < 120; i++) P.spielerSchritt(w, s, {}, 1 / 60);
  assert.ok(s.amBoden); assert.ok(Math.abs(s.y + s.h - 13) < 0.01, `steht auf dem Boden: ${s.y}`);
  const yBoden = s.y; let hoechster = s.y;
  P.spielerSchritt(w, s, { sprung: true, sprungNeu: true }, 1 / 60);
  for (let i = 0; i < 60; i++) { P.spielerSchritt(w, s, { sprung: true }, 1 / 60); hoechster = Math.min(hoechster, s.y); }
  assert.ok(yBoden - hoechster > 3.3 && yBoden - hoechster < 4, `Sprunghöhe ${(yBoden - hoechster).toFixed(2)}`);
  for (let i = 0; i < 240; i++) P.spielerSchritt(w, s, { rechts: true }, 1 / 60);
  assert.ok(s.x + s.w <= 20.01, `Wand stoppt: ${s.x}`);
});

test('Kurz tippen springt niedriger, Doppelsprung nur mit Schuhen', () => {
  const w = testWelt(boden(10));
  const hoehe = (e, schuhe) => {
    const s = P.spielerNeu(0, 2, 11.5); s.schuhe = schuhe;
    for (let i = 0; i < 30; i++) P.spielerSchritt(w, s, {}, 1 / 60);
    const y0 = s.y; let min = s.y;
    for (let i = 0; i < 90; i++) { P.spielerSchritt(w, s, e(i), 1 / 60); min = Math.min(min, s.y); }
    return y0 - min;
  };
  const kurz = hoehe((i) => ({ sprung: i < 3, sprungNeu: i === 0 }));
  const lang = hoehe((i) => ({ sprung: true, sprungNeu: i === 0 }));
  const doppelOhne = hoehe((i) => ({ sprung: true, sprungNeu: i === 0 || i === 25 }), false);
  const doppelMit = hoehe((i) => ({ sprung: true, sprungNeu: i === 0 || i === 25 }), true);
  assert.ok(kurz < lang * 0.6, `kurz ${kurz} vs lang ${lang}`);
  assert.ok(Math.abs(doppelOhne - lang) < 0.2); assert.ok(doppelMit > lang + 1.5, `Doppelsprung ${doppelMit}`);
});

test('Kiste von unten, Stacheln, Absturz, Schild', () => {
  const w = testWelt(['....G.....', '..........', '..........', '..........', '.....S....', ...boden(10)]);
  const s = P.spielerNeu(0, 4.1, 11.5);
  for (let i = 0; i < 30; i++) P.spielerSchritt(w, s, {}, 1 / 60);
  let ev = P.spielerSchritt(w, s, { sprung: true, sprungNeu: true }, 1 / 60);
  for (let i = 0; i < 40 && !ev.some((e) => e.startsWith('kiste')); i++) ev = P.spielerSchritt(w, s, { sprung: true }, 1 / 60);
  assert.ok(ev.includes('kiste:4,8'), `Kiste getroffen: ${ev}`);
  const t = P.spielerNeu(0, 5.1, 11.5); let autsch = false;
  for (let i = 0; i < 30; i++) autsch ||= P.spielerSchritt(w, t, {}, 1 / 60).includes('autsch');
  assert.ok(autsch, 'Stacheln tun weh');
  t.schild = true; assert.equal(P.verletzen(t), 'schild'); assert.equal(P.verletzen(t), null, 'kurz unverwundbar');
  t.unverwundbar = 0; assert.equal(P.verletzen(t), 'tot');
  const f = P.spielerNeu(0, 2, 20); assert.ok(P.spielerSchritt(w, f, {}, 1 / 60).includes('absturz'));
});

test('Gegner drehen an Kanten um, Boss braucht mehrere Treffer und öffnet das Ziel', () => {
  const w = testWelt(['.'.repeat(12), '....###.....', '#'.repeat(12)]);
  w.level.nr = 1;
  w.gegner = [P.gegnerNeu({ typ: 'mampfer', x: 5, y: 11 }, 0, w.level)];
  for (let i = 0; i < 600; i++) { w.zeit += 1 / 60; P.gegnerSchritt(w, [P.spielerNeu(0, 0, 0)], 1 / 60); }
  assert.ok(w.gegner[0].x >= 3.9 && w.gegner[0].x <= 6.3, `bleibt auf der Plattform: ${w.gegner[0].x}`);
  const lv = L.levelBauen(10); const bw = P.welt(lv);
  assert.equal(bw.zielOffen, false);
  for (let i = 0; i < lv.boss.hp; i++) { bw.boss.schutz = 0; assert.ok(P.bossTreffer(bw)); }
  assert.equal(bw.boss.lebt, false); assert.equal(bw.zielOffen, true);
});

test('Dateien: gleiche ?v=-Version und unter 500 Zeilen', () => {
  const ordner = 'flitz-quaki'; const versionen = new Set();
  for (const d of readdirSync(ordner)) {
    const text = readFileSync(`${ordner}/${d}`, 'utf8');
    assert.ok(text.split('\n').length < 500, `${d} hat zu viele Zeilen`);
    for (const m of text.matchAll(/\.js\?v=(\d+)/g)) versionen.add(m[1]);
  }
  assert.equal(versionen.size, 1, `verschiedene Versionen: ${[...versionen]}`);
});
