// Koran-App: Daten werden fehlertolerant gelesen, Zwischenspeicher, Suche ohne Treffer, Dateien und Pages-Deploy.
// Die Testdaten sind Platzhalter (kein Koran-Text) - der echte Text kommt nur live von der Quelle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as D from '../../koran/daten.js';

const antwort = (status, json) => ({ ok: status >= 200 && status < 300, status, json: async () => json });
const ohneSpeicher = { lesen: async () => null, schreiben: async () => {} };

test('Suren-Liste und Ort werden aufbereitet, Unsinn wird aussortiert', () => {
  const l = D.surenListe([{ number: 1, name: 'ARAB-1', englishName: 'Al-Test', englishNameTranslation: 'The Test', numberOfAyahs: 7, revelationType: 'Meccan' },
    { number: 2, name: 'ARAB-2', englishName: 'B', englishNameTranslation: 'b', numberOfAyahs: 3, revelationType: 'Medinan' }, { number: 999 }, null]);
  assert.equal(l.length, 2);
  assert.deepEqual([l[0].ort, l[1].ort, l[0].verse, l[0].name], ['Mekka', 'Medina', 7, 'Al-Test']);
  assert.equal(D.arabischeZahl(255), '٢٥٥');
});

test('Sure: arabisch + Übersetzung + Lautschrift je Vers zusammengeführt, fehlende Übersetzung bleibt leer', () => {
  const ayahs = (pre) => [1, 2, 3].map((n) => ({ number: 100 + n, numberInSurah: n, juz: n < 3 ? 1 : 2, page: 5, sajda: n === 3 ? { id: 1 } : false, text: `${pre}${n}` }));
  const daten = [
    { number: 9, name: 'ARAB-9', englishName: 'Test', englishNameTranslation: 'Probe', revelationType: 'Medinan', edition: { identifier: 'quran-uthmani' }, ayahs: ayahs('A') },
    { edition: { identifier: 'de.aburida' }, ayahs: ayahs('Ü') },
    { edition: { identifier: 'en.transliteration' }, ayahs: ayahs('L') },
  ];
  const s = D.sureAufbereiten(daten, 'de.aburida');
  assert.equal(s.nr, 9); assert.equal(s.anzahl, 3); assert.equal(s.ort, 'Medina');
  assert.deepEqual(s.verse[2], { nr: 3, global: 103, juz: 2, seite: 5, sajda: true, arabisch: 'A3', uebersetzung: 'Ü3', laut: 'L3' });
  assert.equal(D.sureAufbereiten(daten.slice(0, 1), 'de.khoury').verse[0].uebersetzung, '');
  assert.throws(() => D.sureAufbereiten([], 'de.aburida'), /unvollständig/);
});

test('Rezitation, Suche und Juz-Anfang', () => {
  assert.deepEqual(D.audioListe({ ayahs: [{ numberInSurah: 1, audio: 'https://x/1.mp3', audioSecondary: ['https://y/1.mp3'] }] }), [{ nr: 1, url: 'https://x/1.mp3', ersatz: 'https://y/1.mp3' }]);
  const t = D.suchTreffer({ matches: [{ text: 'T', numberInSurah: 4, surah: { number: 2, englishName: 'B' } }, { text: 'kaputt' }] });
  assert.deepEqual(t, [{ sure: 2, sureName: 'B', vers: 4, text: 'T' }]);
  assert.deepEqual(D.juzStart({ ayahs: [{ numberInSurah: 142, surah: { number: 2 } }] }), { sure: 2, vers: 142 });
  assert.equal(D.juzStart({}), null);
});

test('holen: Daten, Zwischenspeicher, 404 bei der Suche = leer, Fehler verständlich', async () => {
  let aufrufe = 0;
  const speicher = new Map(), sp = { lesen: async (u) => speicher.get(u) || null, schreiben: async (u, d) => speicher.set(u, d) };
  const laden = async () => { aufrufe++; return antwort(200, { code: 200, status: 'OK', data: [{ number: 1 }] }); };
  assert.deepEqual(await D.holen('/surah', { laden, speicher: sp }), [{ number: 1 }]);
  await D.holen('/surah', { laden, speicher: sp });
  assert.equal(aufrufe, 1, 'zweites Mal aus dem Zwischenspeicher');
  assert.equal(await D.holen('/search/x/all/de.aburida', { laden: async () => antwort(404, { code: 404, data: 'nichts' }), speicher: ohneSpeicher, leerBei404: true }), null);
  assert.deepEqual(await D.suche('xyz', 'de.aburida', { laden: async () => antwort(404, { code: 404 }), speicher: ohneSpeicher }), []);
  await assert.rejects(D.holen('/surah/1', { laden: async () => antwort(500, {}), speicher: ohneSpeicher }), /antwortet gerade nicht/);
  await assert.rejects(D.holen('/surah/1', { laden: async () => { throw new Error('offline'); }, speicher: ohneSpeicher }), /Keine Verbindung/);
  let url = '';
  await D.sure(2, 'tr.diyanet', true, { laden: async (u) => { url = u; return antwort(200, { code: 200, data: [{ number: 2, edition: { identifier: 'quran-uthmani' }, ayahs: [{ numberInSurah: 1, text: 'A' }] }] }); }, speicher: ohneSpeicher });
  assert.equal(url, 'https://api.alquran.cloud/v1/surah/2/editions/quran-uthmani,tr.diyanet,en.transliteration');
});

test('Dateien: gleiche ?v=-Version, unter 500 Zeilen, im Pages-Deploy', () => {
  const versionen = new Set();
  for (const f of ['index.html', 'app.js', 'daten.js']) {
    const text = readFileSync(`koran/${f}`, 'utf8');
    assert.ok(text.split('\n').length < 500, `${f} zu lang`);
    for (const m of text.matchAll(/\.js\?v=(\d+)/g)) versionen.add(m[1]);
  }
  assert.equal(versionen.size, 1, `Versionen: ${[...versionen]}`);
  const pages = readFileSync('.github/workflows/jarvis-pages.yml', 'utf8');
  assert.ok(pages.includes("'koran/**'") && pages.includes('cp -r koran _site/koran'));
});
