// Kiez-Kart – Klänge: Effekte, Motor und eine eigene Renn-Melodie (alles mit WebAudio erzeugt, keine Musikdateien).
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const merke = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } };
let audio = null, musikAn = lies('kk-musik') !== 'aus', tonAn = lies('kk-ton') !== 'aus';
let musikTimer = null, tempo = 1, grundTon = 57, motor = null;

function ctx() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
}

const EFFEKTE = {
  zaehl: [440, 440, 0.15, 'square'], los: [880, 880, 0.4, 'square'], item: [520, 1040, 0.2, 'triangle'], turbo: [200, 700, 0.4, 'sawtooth'],
  treffer: [300, 70, 0.5, 'sawtooth'], runde: [660, 990, 0.3, 'triangle'], sprung: [250, 520, 0.25, 'triangle'], trick: [700, 1400, 0.18, 'square'],
  boost: [300, 900, 0.3, 'sawtooth'], welle: [160, 40, 0.6, 'sawtooth'], wirbel: [600, 200, 0.5, 'triangle'], roulette: [900, 900, 0.04, 'square'],
  landung: [140, 90, 0.12, 'triangle'], muenze: [988, 1568, 0.12, 'square'], schutz: [900, 1300, 0.25, 'sine'], start: [440, 1320, 0.6, 'sawtooth'],
};
export function ton(art) {
  if (!tonAn) return;
  try {
    const a = ctx(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    const [von, bis, dauer, typ] = EFFEKTE[art] || [440, 440, 0.1, 'sine'];
    o.type = typ; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dauer + 0.05);
  } catch { /* kein Ton */ }
}

// Eigene Melodie (Moll, treibender Achtel-Bass) – pro Strecke eine andere Tonart, letzte Runde schneller
const MELODIE = [0, -1, 7, -1, 10, 7, 12, -1, 10, 7, 5, -1, 7, -1, 3, 5, 0, -1, 7, -1, 10, 12, 15, -1, 14, 12, 10, -1, 12, -1, -1, -1,
  3, -1, 5, 7, 10, -1, 7, 5, 3, -1, 5, -1, 7, 10, 12, -1, 15, -1, 14, 12, 10, -1, 7, -1, 5, 7, 3, -1, 0, -1, -1, -1];
const BASS = [0, 0, 12, 0, 0, 12, 0, 12, -4, -4, 8, -4, -4, 8, -4, 8, -2, -2, 10, -2, -2, 10, -2, 10, 3, 3, 15, 3, -5, -5, 7, -5];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

function note(a, f, start, dauer, laut, typ) {
  const o = a.createOscillator(), g = a.createGain(); o.type = typ; o.frequency.value = f;
  g.gain.setValueAtTime(laut, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
  o.connect(g).connect(a.destination); o.start(start); o.stop(start + dauer + 0.02);
}
function trommel(a, start, hoch) {
  const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle';
  o.frequency.setValueAtTime(hoch ? 220 : 120, start); o.frequency.exponentialRampToValueAtTime(hoch ? 120 : 45, start + 0.12);
  g.gain.setValueAtTime(hoch ? 0.05 : 0.09, start); g.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
  o.connect(g).connect(a.destination); o.start(start); o.stop(start + 0.16);
}

export function musikStart(nr = 0) {
  musikStop(); grundTon = [57, 60, 55, 62, 52, 64][nr % 6]; tempo = 1; if (!musikAn) return;
  try {
    const a = ctx(); let schritt = 0, naechste = a.currentTime + 0.1;
    musikTimer = setInterval(() => {
      const achtel = 60 / (148 * tempo) / 2;
      while (naechste < a.currentTime + 0.25) {
        const m = MELODIE[schritt % MELODIE.length];
        if (m >= 0) note(a, hz(grundTon + 12 + m), naechste, achtel * 0.85, 0.022, 'square');
        note(a, hz(grundTon - 12 + BASS[schritt % BASS.length]), naechste, achtel * 0.9, 0.035, 'sawtooth');
        if (schritt % 4 === 0) trommel(a, naechste, false); else if (schritt % 4 === 2) trommel(a, naechste, true);
        naechste += achtel; schritt++;
      }
    }, 60);
  } catch { /* kein Ton */ }
}
export function musikTempo(t) { tempo = t; }
export function musikStop() { clearInterval(musikTimer); musikTimer = null; }

// Motor: Sägezahn durch einen Tiefpass, Tonhöhe folgt dem Tempo
export function motorStart() {
  motorStop(); if (!tonAn) return;
  try {
    const a = ctx(), o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 50; o2.frequency.value = 25;
    f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.0001;
    o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start();
    motor = { o, o2, f, g, a };
  } catch { motor = null; }
}
export function motorSetzen(v, turbo, luft) {
  if (!motor) return;
  const t = motor.a.currentTime, basis = 48 + v * 3.2 + (turbo ? 40 : 0) + (luft ? 30 : 0);
  motor.o.frequency.setTargetAtTime(basis, t, 0.08); motor.o2.frequency.setTargetAtTime(basis / 2, t, 0.08);
  motor.f.frequency.setTargetAtTime(380 + v * 22, t, 0.1); motor.g.gain.setTargetAtTime(0.022 + Math.min(v, 45) / 45 * 0.02, t, 0.1);
}
export function motorStop() {
  if (!motor) return;
  try { const t = motor.a.currentTime; motor.g.gain.setTargetAtTime(0.0001, t, 0.05); motor.o.stop(t + 0.3); motor.o2.stop(t + 0.3); } catch { /* schon aus */ }
  motor = null;
}

export const istAn = (art) => (art === 'musik' ? musikAn : tonAn);
export function umschalten(art) {
  if (art === 'musik') { musikAn = !musikAn; merke('kk-musik', musikAn ? 'an' : 'aus'); if (!musikAn) musikStop(); return musikAn; }
  tonAn = !tonAn; merke('kk-ton', tonAn ? 'an' : 'aus'); if (!tonAn) motorStop(); return tonAn;
}
