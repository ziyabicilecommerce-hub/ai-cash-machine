// Koran – Daten: arabischer Text, Übersetzungen und Rezitationen kommen live von alquran.cloud (Islamic Network).
// Hier wird kein Vers von Hand abgetippt: der Text wird genau so angezeigt, wie die Quelle ihn liefert.
// Einmal geladene Suren werden im Browser gespeichert (Cache Storage) und gehen danach auch ohne Netz.
export const API = 'https://api.alquran.cloud/v1';
export const ARABISCH = 'quran-uthmani';
export const LAUTSCHRIFT = 'en.transliteration';

export const UEBERSETZUNGEN = [
  { id: 'de.aburida', sprache: 'Deutsch', name: 'Abu Rida Muhammad ibn Ahmad ibn Rassoul' },
  { id: 'de.bubenheim', sprache: 'Deutsch', name: 'Frank Bubenheim & Nadeem Elyas' },
  { id: 'de.khoury', sprache: 'Deutsch', name: 'Adel Theodor Khoury' },
  { id: 'tr.diyanet', sprache: 'Türkçe', name: 'Diyanet İşleri' },
  { id: 'en.sahih', sprache: 'English', name: 'Sahih International' },
];
export const REZITATOREN = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahmaan As-Sudais' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq El-Minshawi' },
];

const ZIFFERN = '٠١٢٣٤٥٦٧٨٩';
export const arabischeZahl = (n) => String(n).replace(/\d/g, (z) => ZIFFERN[z]);
export const ortName = (art) => (/medin/i.test(art || '') ? 'Medina' : /mecc|makk/i.test(art || '') ? 'Mekka' : '');

// ---------- Zwischenspeicher: Cache Storage, sonst nur im Arbeitsspeicher ----------
const imSpeicher = new Map();
export function cacheSpeicher(name = 'koran-daten-v1') {
  const hatCache = typeof caches !== 'undefined';
  return {
    async lesen(url) {
      if (imSpeicher.has(url)) return imSpeicher.get(url);
      if (!hatCache) return null;
      try { const r = await (await caches.open(name)).match(url); if (!r) return null; const d = await r.json(); imSpeicher.set(url, d); return d; } catch { return null; }
    },
    async schreiben(url, daten) {
      imSpeicher.set(url, daten);
      if (!hatCache) return;
      try { await (await caches.open(name)).put(url, new Response(JSON.stringify(daten), { headers: { 'content-type': 'application/json' } })); } catch { /* voll oder privat */ }
    },
  };
}

// Holt einen Pfad der API; liefert data oder wirft einen verständlichen Fehler. 404 bei der Suche = keine Treffer.
export async function holen(pfad, { laden = (u) => fetch(u), speicher = cacheSpeicher(), leerBei404 = false } = {}) {
  const url = `${API}${pfad}`;
  const alt = await speicher?.lesen(url);
  if (alt) return alt;
  let res;
  try { res = await laden(url); } catch { throw new Error('Keine Verbindung. Bereits geöffnete Suren gehen auch offline.'); }
  if (res.status === 404 && leerBei404) return null;
  let j = null;
  try { j = await res.json(); } catch { /* keine JSON-Antwort */ }
  if (!res.ok || !j || Number(j.code) !== 200 || j.data == null) {
    if (leerBei404 && Number(j?.code) === 404) return null;
    throw new Error(`Die Koran-Quelle antwortet gerade nicht (${res.status}). Bitte gleich nochmal versuchen.`);
  }
  await speicher?.schreiben(url, j.data);
  return j.data;
}

// ---------- Aufbereiten ----------
const edition = (liste, id) => (Array.isArray(liste) ? liste.find((e) => e?.edition?.identifier === id) : null);

export function surenListe(data) {
  return (Array.isArray(data) ? data : []).filter((s) => s && Number(s.number) >= 1 && Number(s.number) <= 114).map((s) => ({
    nr: Number(s.number), arabisch: String(s.name || ''), name: String(s.englishName || ''), bedeutung: String(s.englishNameTranslation || ''),
    verse: Number(s.numberOfAyahs) || 0, ort: ortName(s.revelationType),
  }));
}

// data = Liste der Ausgaben (arabisch, Übersetzung, optional Lautschrift) einer Sure
export function sureAufbereiten(data, uebersetzung) {
  const ar = edition(data, ARABISCH) || (Array.isArray(data) ? data[0] : null);
  if (!ar || !Array.isArray(ar.ayahs) || !ar.ayahs.length) throw new Error('Die Sure kam unvollständig an. Bitte nochmal öffnen.');
  const tr = edition(data, uebersetzung), lt = edition(data, LAUTSCHRIFT);
  return {
    nr: Number(ar.number), arabisch: String(ar.name || ''), name: String(ar.englishName || ''), bedeutung: String(ar.englishNameTranslation || ''),
    ort: ortName(ar.revelationType), anzahl: ar.ayahs.length,
    verse: ar.ayahs.map((a, i) => ({
      nr: Number(a.numberInSurah) || i + 1, global: Number(a.number) || 0, juz: Number(a.juz) || 0, seite: Number(a.page) || 0,
      sajda: !!a.sajda, arabisch: String(a.text || ''),
      uebersetzung: tr?.ayahs?.[i] ? String(tr.ayahs[i].text || '') : '', laut: lt?.ayahs?.[i] ? String(lt.ayahs[i].text || '') : '',
    })),
  };
}

// Rezitation einer Sure: Liste der Audio-Adressen je Vers (Reihenfolge wie die Verse)
export function audioListe(data) {
  return (Array.isArray(data?.ayahs) ? data.ayahs : []).map((a) => ({ nr: Number(a.numberInSurah) || 0, url: String(a.audio || ''), ersatz: String((a.audioSecondary || [])[0] || '') }));
}

export function suchTreffer(data, max = 60) {
  return (Array.isArray(data?.matches) ? data.matches : []).slice(0, max).map((m) => ({
    sure: Number(m.surah?.number) || 0, sureName: String(m.surah?.englishName || ''), vers: Number(m.numberInSurah) || 0, text: String(m.text || ''),
  })).filter((t) => t.sure && t.vers);
}

export const juzStart = (data) => {
  const a = data?.ayahs?.[0];
  return a ? { sure: Number(a.surah?.number) || 1, vers: Number(a.numberInSurah) || 1 } : null;
};

// ---------- Abrufe ----------
export const suren = (o) => holen('/surah', o).then(surenListe);
export const sure = (nr, uebersetzung, mitLaut = false, o) => holen(`/surah/${nr}/editions/${[ARABISCH, uebersetzung, ...(mitLaut ? [LAUTSCHRIFT] : [])].join(',')}`, o).then((d) => sureAufbereiten(d, uebersetzung));
export const rezitation = (nr, rezitator, o) => holen(`/surah/${nr}/${rezitator}`, o).then(audioListe);
export const suche = (wort, uebersetzung, o) => holen(`/search/${encodeURIComponent(wort)}/all/${uebersetzung}`, { ...o, leerBei404: true }).then((d) => suchTreffer(d));
export const juz = (nr, o) => holen(`/juz/${nr}/${ARABISCH}`, o).then(juzStart);
