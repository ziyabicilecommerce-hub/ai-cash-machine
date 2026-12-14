// Deutsch-Arena – Spiel-Logik ohne Oberfläche (auch in Node testbar).
// Punkte wie bei Quiz-Duellen: richtig + Tempo-Bonus + Serien-Bonus; schwerere Niveaus bringen mehr.
// Imports mit ?v=1 (Cache-Bremse wie bei Kiezkönig: bei jeder Änderung in ALLEN Dateien hochzählen).
import { FRAGEN_A2 } from './fragen-a2.js?v=1';
import { FRAGEN_B1 } from './fragen-b1.js?v=1';
import { FRAGEN_B2 } from './fragen-b2.js?v=1';
import { FRAGEN_C1 } from './fragen-c1.js?v=1';
import { FRAGEN_C2 } from './fragen-c2.js?v=1';

export const NIVEAUS = ['A2', 'B1', 'B2', 'C1', 'C2'];
export const ALLE = { A2: FRAGEN_A2, B1: FRAGEN_B1, B2: FRAGEN_B2, C1: FRAGEN_C1, C2: FRAGEN_C2 };
export const BASIS = { A2: 100, B1: 120, B2: 140, C1: 170, C2: 200 };
export const TYP_NAME = { grammatik: 'Grammatik', wortschatz: 'Wortschatz', lesen: 'Lesen', redewendung: 'Redewendung', satzbau: 'Satzbau' };
export const MAX_SPIELER = 4;
export const BOT_NAMEN = [['Lexi', '🤖'], ['Duden-Dieter', '👾'], ['Grammi', '🦉']];

export function mischen(liste, rnd = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Antwort-Reihenfolge mischen; in den Daten steht die richtige Antwort immer an Stelle 0.
export function frageVorbereiten(f, rnd = Math.random) {
  const reihe = mischen([0, 1, 2, 3], rnd);
  return { ...f, optionen: reihe.map((i) => f.optionen[i]), richtig: reihe.indexOf(0) };
}

// niveau: 'A2' … 'C2' oder 'leiter' (gleich viele Fragen je Niveau, von leicht nach schwer)
export function fragenZiehen(niveau, anzahl, rnd = Math.random) {
  if (niveau === 'leiter') {
    const basis = Math.floor(anzahl / NIVEAUS.length);
    const rest = anzahl % NIVEAUS.length;
    // Rest geht an die mittleren Stufen zuerst (B2, B1, C1 …), damit es nicht nur oben schwer wird
    const extra = ['B2', 'B1', 'C1', 'A2', 'C2'].slice(0, rest);
    return NIVEAUS.flatMap((n) => fragenZiehen(n, basis + (extra.includes(n) ? 1 : 0), rnd));
  }
  const pool = ALLE[niveau];
  if (!pool) throw new Error(`Unbekanntes Niveau: ${niveau}`);
  return mischen(pool, rnd).slice(0, Math.min(anzahl, pool.length)).map((f) => frageVorbereiten(f, rnd));
}

// restMs: wie viel Zeit noch übrig war; serie: richtige Antworten in Folge inklusive dieser
export function punkte(richtig, restMs, dauerMs, serie, niveau) {
  if (!richtig) return 0;
  const tempo = dauerMs > 0 ? Math.max(0, Math.min(1, restMs / dauerMs)) : 1;
  return Math.round(BASIS[niveau] * (0.5 + 0.5 * tempo)) + Math.min(50, Math.max(0, serie - 1) * 10);
}

export function neuerSpieler(name, avatar, bot = false, staerke = 0.75) {
  return { name, avatar, bot, staerke, punkte: 0, serie: 0, besteSerie: 0, richtig: 0, weg: false };
}

export function neuesSpiel(spieler, { niveau = 'B1', anzahl = 10, dauer = 20000 } = {}, rnd = Math.random) {
  return { spieler, fragen: fragenZiehen(niveau, anzahl, rnd), niveau, dauer, nr: 0, phase: 'frage', antworten: {}, letztes: null };
}

export function antworten(st, platz, wahl, ms) {
  if (st.phase !== 'frage' || st.antworten[platz] || !st.spieler[platz]) return false;
  if (!Number.isInteger(wahl) || wahl < 0 || wahl > 3) return false;
  st.antworten[platz] = { wahl, ms: Math.max(0, Math.min(st.dauer, Number(ms) || 0)) };
  return true;
}

// Fertig, wenn alle Spieler geantwortet haben, die noch verbunden sind
export const alleGeantwortet = (st) => st.spieler.every((s, i) => s.weg || st.antworten[i]);

export function aufloesen(st) {
  const f = st.fragen[st.nr];
  st.letztes = st.spieler.map((s, i) => {
    const a = st.antworten[i];
    const ok = !!a && a.wahl === f.richtig;
    s.serie = ok ? s.serie + 1 : 0;
    s.besteSerie = Math.max(s.besteSerie, s.serie);
    if (ok) s.richtig++;
    const p = punkte(ok, st.dauer - (a ? a.ms : st.dauer), st.dauer, s.serie, f.niveau);
    s.punkte += p;
    return { wahl: a ? a.wahl : null, ok, p, ms: a ? a.ms : null };
  });
  st.phase = 'aufloesung';
  return st.letztes;
}

export function weiter(st) {
  st.antworten = {};
  st.nr++;
  st.phase = st.nr >= st.fragen.length ? 'ende' : 'frage';
  return st.phase;
}

export function rangliste(st) {
  return st.spieler.map((s, platz) => ({ ...s, platz }))
    .sort((a, b) => b.punkte - a.punkte || b.richtig - a.richtig || a.platz - b.platz);
}

// Bot: trifft leichtere Niveaus öfter, antwortet nach 25–75 % der Zeit
export function botAntwort(bot, frage, dauer, rnd = Math.random) {
  const p = Math.max(0.15, Math.min(0.95, bot.staerke - 0.12 * NIVEAUS.indexOf(frage.niveau)));
  const ok = rnd() < p;
  const falsche = [0, 1, 2, 3].filter((i) => i !== frage.richtig);
  const wahl = ok ? frage.richtig : falsche[Math.floor(rnd() * falsche.length)];
  return { wahl, ms: Math.round(dauer * (0.25 + 0.5 * rnd())) };
}

// Einstufungstest: je 5 Fragen pro Stufe ab A2; mit 3 von 5 richtig geht es eine Stufe höher.
export const EINSTUFUNG_PRO_STUFE = 5;
export const EINSTUFUNG_BESTANDEN = 3;

export function einstufungStart(rnd = Math.random) {
  return { stufe: 0, fragen: fragenZiehen('A2', EINSTUFUNG_PRO_STUFE, rnd), i: 0, richtigStufe: 0, verlauf: [], fertig: false, ergebnis: null };
}

export function einstufungAntwort(e, ok, rnd = Math.random) {
  if (e.fertig) return e;
  e.verlauf.push({ niveau: NIVEAUS[e.stufe], ok });
  if (ok) e.richtigStufe++;
  e.i++;
  if (e.i < EINSTUFUNG_PRO_STUFE) return e;
  if (e.richtigStufe >= EINSTUFUNG_BESTANDEN) {
    e.ergebnis = NIVEAUS[e.stufe];
    if (e.stufe === NIVEAUS.length - 1) { e.fertig = true; return e; }
    e.stufe++;
    Object.assign(e, { fragen: fragenZiehen(NIVEAUS[e.stufe], EINSTUFUNG_PRO_STUFE, rnd), i: 0, richtigStufe: 0 });
    return e;
  }
  e.fertig = true;
  if (!e.ergebnis) e.ergebnis = 'A1';
  return e;
}

// Auswertung je Niveau für den Einstufungstest: { A2: { richtig, gesamt }, … }
export function einstufungBilanz(e) {
  const b = {};
  for (const v of e.verlauf) { b[v.niveau] ??= { richtig: 0, gesamt: 0 }; b[v.niveau].gesamt++; if (v.ok) b[v.niveau].richtig++; }
  return b;
}
