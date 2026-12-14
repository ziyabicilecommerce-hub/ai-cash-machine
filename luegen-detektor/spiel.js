// Lügen-Detektor – Spiel-Logik ohne Oberfläche (auch in Node testbar).
// Jeder schreibt 2 Wahrheiten und 1 Lüge über sich. Reihum ist einer dran, die anderen raten die Lüge.
// Punkte: Lüge erkannt = 100 + Tempo-Bonus bis 50 · Autor bekommt 75 für jeden, den er getäuscht hat.
// Imports mit ?v=1 (Cache-Bremse: bei jeder Änderung in ALLEN Dateien hochzählen).
import { BOT_SAETZE } from './inhalte.js?v=1';

export const MAX_SPIELER = 8;
export const MAX_ZEICHEN = 120;
export const PUNKTE_ERKANNT = 100;
export const TEMPO_BONUS = 50;
export const PUNKTE_GETAEUSCHT = 75;

export function mischen(liste, rnd = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function neuerSpieler(name, avatar, bot = false) {
  return { name, avatar, bot, punkte: 0, getaeuscht: 0, erkannt: 0, weg: false, saetze: null, luege: null, bereit: false };
}

export function neuesSpiel(spieler, { dauer = 30000 } = {}, rnd = Math.random) {
  const st = { spieler, dauer, phase: 'schreiben', reihenfolge: [], runde: 0, autor: null, anzeige: null, stimmen: {}, letztes: null };
  // Bots nehmen sich je einen eigenen, zufälligen Satz-Block
  const bloecke = mischen(BOT_SAETZE.map((_, i) => i), rnd);
  spieler.forEach((s) => { if (s.bot) { const b = BOT_SAETZE[bloecke.pop() ?? 0]; einreichen(st, spieler.indexOf(s), b.saetze, b.luege); } });
  return st;
}

// Sätze prüfen und speichern. Gibt einen Fehlertext zurück oder '' wenn alles passt.
export function einreichen(st, platz, saetze, luege) {
  const s = st.spieler[platz];
  if (!s || st.phase !== 'schreiben') return 'Gerade kann man nichts abgeben.';
  if (!Array.isArray(saetze) || saetze.length !== 3) return 'Bitte genau 3 Sätze.';
  const sauber = saetze.map((t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_ZEICHEN));
  if (sauber.some((t) => t.length < 3)) return 'Jeder Satz braucht mindestens 3 Zeichen.';
  if (new Set(sauber.map((t) => t.toLowerCase())).size !== 3) return 'Die 3 Sätze müssen verschieden sein.';
  if (![0, 1, 2].includes(Number(luege))) return 'Markier, welcher Satz gelogen ist.';
  Object.assign(s, { saetze: sauber, luege: Number(luege), bereit: true });
  return '';
}

// Alle (noch verbundenen) Spieler haben abgegeben
export const alleBereit = (st) => st.spieler.every((s) => s.weg || s.bereit);

// Rate-Runden starten: jeder, der abgegeben hat, ist einmal dran – in zufälliger Reihenfolge
export function rundenStarten(st, rnd = Math.random) {
  st.reihenfolge = mischen(st.spieler.map((s, i) => (s.bereit ? i : -1)).filter((i) => i >= 0), rnd);
  if (st.reihenfolge.length < 2) return false;
  st.runde = 0;
  rundeVorbereiten(st, rnd);
  return true;
}

function rundeVorbereiten(st, rnd) {
  st.autor = st.reihenfolge[st.runde];
  st.anzeige = mischen([0, 1, 2], rnd); // Anzeige-Reihenfolge der Sätze, damit die Lüge nicht immer gleich steht
  st.stimmen = {};
  st.phase = 'raten';
}

// Was alle sehen dürfen: die 3 Sätze in Anzeige-Reihenfolge, ohne Lösung
export function oeffentlicheRunde(st) {
  const a = st.spieler[st.autor];
  return { nr: st.runde, gesamt: st.reihenfolge.length, autor: st.autor, saetze: st.anzeige.map((i) => a.saetze[i]), dauer: st.dauer };
}

export const luegeAngezeigt = (st) => st.anzeige.indexOf(st.spieler[st.autor].luege);

export function raten(st, platz, wahl, ms) {
  if (st.phase !== 'raten' || platz === st.autor || !st.spieler[platz] || st.stimmen[platz]) return false;
  if (![0, 1, 2].includes(wahl)) return false;
  st.stimmen[platz] = { wahl, ms: Math.max(0, Math.min(st.dauer, Number(ms) || 0)) };
  return true;
}

export const alleGeraten = (st) => st.spieler.every((s, i) => i === st.autor || s.weg || st.stimmen[i]);

export function aufloesen(st) {
  const luege = luegeAngezeigt(st);
  const autor = st.spieler[st.autor];
  const erg = st.spieler.map((s, i) => {
    if (i === st.autor) return { autor: true, p: 0 };
    const v = st.stimmen[i];
    if (!v) return { wahl: null, ok: false, p: 0 };
    const ok = v.wahl === luege;
    const p = ok ? PUNKTE_ERKANNT + Math.round(TEMPO_BONUS * (st.dauer ? 1 - v.ms / st.dauer : 1)) : 0;
    if (ok) s.erkannt++; else { autor.getaeuscht++; autor.punkte += PUNKTE_GETAEUSCHT; }
    s.punkte += p;
    return { wahl: v.wahl, ok, p };
  });
  const getaeuscht = erg.filter((e) => e.wahl !== undefined && e.wahl !== null && !e.ok).length;
  erg[st.autor].p = getaeuscht * PUNKTE_GETAEUSCHT;
  st.letztes = { luege, erg, getaeuscht };
  st.phase = 'aufloesung';
  return st.letztes;
}

export function weiter(st, rnd = Math.random) {
  st.runde++;
  if (st.runde >= st.reihenfolge.length) { st.phase = 'ende'; return 'ende'; }
  rundeVorbereiten(st, rnd);
  return 'raten';
}

export function rangliste(st) {
  return st.spieler.map((s, platz) => ({ ...s, platz })).filter((s) => s.bereit)
    .sort((a, b) => b.punkte - a.punkte || b.erkannt - a.erkannt || a.platz - b.platz);
}

// Ehrentitel am Ende: wer am meisten getäuscht und wer am meisten erkannt hat (nur wenn > 0)
export function titel(st) {
  const beste = (feld) => {
    const max = Math.max(0, ...st.spieler.map((s) => s[feld]));
    return max > 0 ? st.spieler.map((s, i) => (s[feld] === max ? i : -1)).filter((i) => i >= 0) : [];
  };
  return { luegner: beste('getaeuscht'), detektiv: beste('erkannt') };
}

// Bot rät: zufällig, antwortet nach 30–80 % der Zeit
export function botTipp(dauer, rnd = Math.random) {
  return { wahl: Math.floor(rnd() * 3), ms: Math.round((dauer || 10000) * (0.3 + 0.5 * rnd())) };
}
