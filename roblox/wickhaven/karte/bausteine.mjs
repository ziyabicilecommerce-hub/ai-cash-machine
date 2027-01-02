// Wickhaven – wiederverwendbare Bausteine: Inseln, Brücken, Häuser, Bäume, Laternen.
import { lage, ry, rx, rz, mal, grad, ton, zufall } from './teile.mjs';

const DEKO = { fest: false, schatten: false };
export const WARM = '#ffc46b';

/** Insel: runde Hauptfläche plus Buchten, darunter Erde und Fels. Oberkante bei y = 0. */
export function insel(k, { R, saat, oben, obenMat, erde, fels, buchten = 8 }) {
  const z = zufall(saat);
  k.gruppe('Insel', () => {
    k.saeule(R, 4, [0, -2, 0], oben, obenMat, { schatten: false });
    for (let i = 0; i < buchten; i++) {
      const w = (i + z.zw(-0.25, 0.25)) / buchten * Math.PI * 2, r = z.zw(R * 0.26, R * 0.42), d = R - r * 0.45;
      k.saeule(r, 3.6, [Math.sin(w) * d, -1.84 - 0.05 * (i + 1), Math.cos(w) * d], oben, obenMat, { schatten: false });
      k.saeule(r * 0.9, 9, [Math.sin(w) * d, -7.5, Math.cos(w) * d], erde, 'Ground', DEKO);
      k.saeule(r * 0.62, 14, [Math.sin(w) * (d - 4), -18, Math.cos(w) * (d - 4)], fels, 'Rock', DEKO);
    }
    k.saeule(R * 0.97, 8, [0, -7, 0], erde, 'Ground', DEKO);
    for (const [f, y, h] of [[0.84, -16, 12], [0.62, -28, 14], [0.4, -41, 14], [0.2, -54, 14]]) k.saeule(R * f, h, [z.zw(-3, 3), y, z.zw(-3, 3)], ton(fels, 0.8 + f * 0.3), 'Rock', DEKO);
  });
}

/** Runde Terrasse mit Rampe. winkel: Richtung der Rampe (0 = +Z). */
export function terrasse(k, { x = 0, z = 0, r, y = 0, h, farbe, mat, kante, winkel = 0, breite = 9, lang }) {
  const L = lang ?? h * 2.6;
  k.saeule(r, h, [x, y + h / 2, z], kante, 'Rock', { schatten: true });
  k.saeule(r + 0.5, 0.8, [x, y + h - 0.35, z], farbe, mat, { schatten: false });
  k.in(lage(x, y, z, ry(winkel)), () => k.keil([breite, h + 0.05, L], [0, (h + 0.05) / 2, r - 0.9 + L / 2], farbe, mat, { r: ry(Math.PI), schatten: false }));
}

/** Brücke von a nach b (Weltlage der Karte), Stil bestimmt das Aussehen. */
export function bruecke(k, a, b, { breite = 12, stil }) {
  const dx = b[0] - a[0], dz = b[2] - a[2], lang = Math.hypot(dx, dz), gier = Math.atan2(dx, dz), n = Math.round(lang / 3);
  const hoehe = (t) => a[1] + (b[1] - a[1]) * (t * t * (3 - 2 * t)) + Math.sin(Math.PI * t) * 3.2;
  k.in(lage(a[0], 0, a[2], ry(gier)), () => {
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, y0 = hoehe(t0), y1 = hoehe(t1), dz1 = lang / n, nick = -Math.atan2(y1 - y0, dz1), f = i % 2 ? stil.farbe : ton(stil.farbe, 0.9);
      k.block([breite - (i % 2 ? 0 : 0.5), 1, Math.hypot(dz1, y1 - y0) + 0.12], [0, (y0 + y1) / 2 - 0.5, (t0 + t1) / 2 * lang], f, stil.mat, { r: rx(nick), schatten: i % 3 === 0 });
    }
    const m = Math.max(3, Math.round(lang / 12));
    for (const s of [-1, 1]) {
      let vor = null;
      for (let i = 0; i <= m; i++) {
        const t = i / m, y = hoehe(t), x = s * (breite / 2 - 0.3), zz = t * lang;
        k.block([0.9, 4.4, 0.9], [x, y + 1.6, zz], stil.pfosten, stil.pfostenMat || stil.mat, { schatten: false });
        if (i % 2 === 1) lampion(k, [x, y + 4.4, zz], stil.licht, i % 4 === 1);
        if (vor) k.balken([x, vor[0] + 2.9, vor[1]], [x, y + 2.9, zz], 0.35, 0.35, stil.seil || stil.pfosten, 'SmoothPlastic', { schatten: false });
        vor = [y, zz];
      }
    }
  });
}

/** Kleine Leuchtkugel auf einem Pfosten. */
export function lampion(k, [x, y, z], farbe = WARM, schein = false) {
  k.kugel(1.5, [x, y, z], farbe, 'Neon', { ...DEKO, licht: schein ? { farbe, weite: 15, staerke: 1.1 } : null });
  k.block([0.7, 0.3, 0.7], [x, y + 0.8, z], '#2b2540', 'SmoothPlastic', DEKO);
}

/** Straßenlaterne mit Haken. */
export function laterne(k, x, z, { y = 0, h = 9, farbe = WARM, holz = '#3a3150', dreh = 0, schein = true } = {}) {
  k.in(lage(x, y, z, ry(dreh)), () => {
    k.saeule(0.9, 0.8, [0, 0.4, 0], holz, 'SmoothPlastic', { schatten: false });
    k.block([0.7, h, 0.7], [0, h / 2, 0], holz, 'SmoothPlastic', { schatten: true });
    k.block([0.5, 0.5, 2.8], [0, h - 0.4, 1.2], holz, 'SmoothPlastic', DEKO);
    k.block([1.3, 1.7, 1.3], [0, h - 1.9, 2.2], farbe, 'Neon', { ...DEKO, licht: schein ? { farbe, weite: 18, staerke: 1.3 } : null });
    k.block([1.7, 0.35, 1.7], [0, h - 0.95, 2.2], holz, 'SmoothPlastic', DEKO);
    k.block([1.7, 0.25, 1.7], [0, h - 2.85, 2.2], holz, 'SmoothPlastic', DEKO);
  });
}

/** Laubbaum aus Kugeln. */
export function baum(k, x, z, { y = 0, h = 11, blatt, stamm = '#6b4a3a', saat = 1, kugeln = 4 } = {}) {
  const q = zufall(saat);
  k.saeule(h * 0.085, h * 0.7, [x, y + h * 0.35, z], stamm, 'Wood');
  k.kugel(h * 0.62, [x, y + h * 0.82, z], blatt, 'LeafyGrass', { fest: false, schatten: true });
  for (let i = 0; i < kugeln - 1; i++) { const w = i / (kugeln - 1) * 6.28 + q() * 1.2, d = h * 0.24; k.kugel(h * q.zw(0.36, 0.46), [x + Math.sin(w) * d, y + h * q.zw(0.62, 0.86), z + Math.cos(w) * d], ton(blatt, q.zw(0.84, 1.14)), 'LeafyGrass', DEKO); }
}

/** Tanne aus Scheiben. */
export function tanne(k, x, z, { y = 0, h = 13, blatt = '#2f7d6d', schnee = null, stamm = '#5a4038' } = {}) {
  k.saeule(h * 0.06, h * 0.25, [x, y + h * 0.12, z], stamm, 'Wood');
  for (let i = 0; i < 5; i++) { const r = h * (0.27 - i * 0.052), yy = y + h * (0.27 + i * 0.16);
    k.saeule(r, h * 0.12, [x, yy, z], ton(blatt, 0.88 + i * 0.07), 'LeafyGrass', { fest: false, schatten: i === 0 });
    if (schnee) k.saeule(r * 0.82, h * 0.05, [x, yy + h * 0.075, z], schnee, 'Snow', DEKO); }
  k.saeule(h * 0.02, h * 0.14, [x, y + h * 1.02, z], schnee || ton(blatt, 1.2), 'LeafyGrass', DEKO);
}

export function fels(k, x, z, g, farbe, { y = 0, saat = 1, mat = 'Rock', fest = true } = {}) {
  const q = zufall(saat), r = mal(ry(q() * 6.3), mal(rx(q.zw(-0.25, 0.25)), rz(q.zw(-0.25, 0.25))));
  k.block([g * q.zw(0.9, 1.25), g * q.zw(0.6, 0.9), g * q.zw(0.8, 1.1)], [x, y + g * 0.24, z], farbe, mat, { r, fest, schatten: g > 3 });
  if (g > 2.4) k.block([g * 0.55, g * 0.42, g * 0.5], [x + g * 0.55, y + g * 0.14, z + g * 0.3], ton(farbe, 0.9), mat, { r: ry(q() * 6), fest, schatten: false });
}

/** Blumen- und Grasbüschel, reine Deko. */
export function blume(k, x, z, farbe, { y = 0, h = 1.6, leuchtet = false } = {}) {
  k.block([0.2, h, 0.2], [x, y + h / 2, z], '#3f8a4c', 'SmoothPlastic', DEKO);
  k.kugel(0.85, [x, y + h + 0.2, z], farbe, leuchtet ? 'Neon' : 'SmoothPlastic', DEKO);
}
export function gras(k, x, z, farbe, { y = 0, saat = 1 } = {}) {
  const q = zufall(saat);
  for (let i = 0; i < 2; i++) k.keil([0.25, q.zw(1, 1.9), 0.5], [x + q.zw(-0.5, 0.5), y + 0.6, z + q.zw(-0.5, 0.5)], ton(farbe, q.zw(0.9, 1.2)), 'SmoothPlastic', { ...DEKO, r: ry(q() * 6.3) });
}

/** Leuchtpilz; fest: auf dem Hut kann man stehen. */
export function pilz(k, x, z, h, r, farbe, { y = 0, leuchtet = true, fest = true } = {}) {
  k.saeule(r * 0.26, h, [x, y + h / 2, z], '#f0dfc6', 'SmoothPlastic', { schatten: h > 4 });
  k.saeule(r, h * 0.13 + 0.5, [x, y + h, z], farbe, 'SmoothPlastic', { fest, schatten: h > 4 });
  k.saeule(r * 0.72, 0.5, [x, y + h + h * 0.065 + 0.42, z], ton(farbe, 1.15), 'SmoothPlastic', { fest, schatten: false });
  if (leuchtet) k.saeule(r * 0.8, 0.3, [x, y + h - h * 0.065 - 0.35, z], '#ffe2a0', 'Neon', DEKO);
  const q = zufall(Math.round(x * 7 + z * 13 + 99));
  for (let i = 0; i < 4; i++) { const w = i * 1.6 + q(), d = r * 0.78; k.kugel(r * 0.2, [x + Math.sin(w) * d, y + h + h * 0.065 + 0.2, z + Math.cos(w) * d], '#fff3da', 'SmoothPlastic', DEKO); }
}

/** Kristallgruppe; Spitzen aus zwei Keilen. */
export function kristall(k, x, z, h, farbe, { y = 0, neigung = 0, dreh = 0, glas = false, fest = true, schein = false } = {}) {
  k.in(lage(x, y, z, mal(ry(dreh), rx(neigung))), () => {
    const b = h * 0.24, o = { fest, trans: glas ? 0.25 : 0, schatten: h > 6 };
    k.block([b, h * 0.8, b], [0, h * 0.34, 0], farbe, glas ? 'Glass' : 'Neon', { ...o, r: ry(grad(45)), licht: schein ? { farbe, weite: 18, staerke: 1.5 } : null });
    k.block([b * 0.72, h * 0.86, b * 0.72], [0, h * 0.42, 0], ton(farbe, 1.18), glas ? 'Neon' : 'SmoothPlastic', { ...o, fest: false, schatten: false });
    for (const s of [0, 1]) k.keil([b, h * 0.2, b / 2], [0, h * 0.84, s ? -b / 4 : b / 4], ton(farbe, 1.1), 'SmoothPlastic', { ...o, schatten: false, r: ry(s ? 0 : Math.PI) });
  });
}

/** Haus mit Satteldach. Tür zeigt nach +Z. Im Haus ist es massiv, man kann nicht hineinfallen. */
export function haus(k, x, z, { b = 14, t = 12, h = 9, wand = '#efe0c8', dach = '#3f6b7a', holz = '#5b4257', dreh = 0, schild = null, y = 0, fenster = WARM } = {}) {
  k.in(lage(x, y, z, ry(dreh)), () => {
    k.block([b + 1, 1.2, t + 1], [0, 0.6, 0], '#8d879c', 'Cobblestone', { schatten: false });
    k.block([b, h, t], [0, 1.2 + h / 2, 0], wand, 'SmoothPlastic');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.block([0.9, h, 0.9], [sx * (b / 2 - 0.2), 1.2 + h / 2, sz * (t / 2 - 0.2)], holz, 'Wood', { schatten: false });
    k.block([b + 0.5, 0.8, t + 0.5], [0, 1.2 + h, 0], holz, 'Wood', { schatten: false });
    const dh = b * 0.42;
    for (const s of [-1, 1]) {
      k.keil([t + 2.4, dh, b / 2 + 1.2], [s * (b / 4 + 0.6), 1.6 + h + dh / 2, 0], dach, 'WoodPlanks', { r: ry(s > 0 ? -Math.PI / 2 : Math.PI / 2) });
    }
    k.block([1, 0.8, t + 2.8], [0, 1.7 + h + dh, 0], ton(dach, 0.75), 'Wood', { schatten: false });
    k.block([1.8, 5, 1.8], [b * 0.28, 1.6 + h + dh * 0.9, -t * 0.22], '#8a6f76', 'Brick', { schatten: false });
    k.block([3.4, 6, 0.5], [0, 4.2, t / 2 + 0.1], holz, 'WoodPlanks', { schatten: false });
    k.kugel(0.5, [1.1, 4.2, t / 2 + 0.5], WARM, 'Neon', DEKO);
    for (const s of [-1, 1]) for (const tz of [1, -1]) { const fx = s * b * 0.32;
      k.block([2.5, 2.9, 0.4], [fx, 6.2, tz * (t / 2 + 0.05)], fenster, 'Neon', DEKO);
      k.block([0.25, 2.9, 0.6], [fx, 6.2, tz * (t / 2 + 0.1)], holz, 'Wood', DEKO); k.block([2.5, 0.25, 0.6], [fx, 6.2, tz * (t / 2 + 0.1)], holz, 'Wood', DEKO);
      k.block([3, 0.5, 1], [fx, 4.5, tz * (t / 2 + 0.3)], holz, 'Wood', DEKO); }
    lampion(k, [-2.9, 8.2, t / 2 + 1], WARM, true);
    if (schild) tafel(k, 0, 11.6, t / 2 + 1.5, 9, 2.6, schild, holz);
  });
}

/** Schild; der Text kommt später im Spiel in der Sprache des Spielers darauf. */
export function tafel(k, x, y, z, b, h, text, holz = '#5b4257', { dreh = 0, pfosten = 0 } = {}) {
  k.in(lage(x, y, z, ry(dreh)), () => {
    k.block([b + 0.7, h + 0.7, 0.35], [0, 0, 0], holz, 'Wood', DEKO);
    k.block([b, h, 0.35], [0, 0, 0.18], '#2a2340', 'SmoothPlastic', { ...DEKO, klasse: 'Part', r: ry(Math.PI), name: text, marken: ['Schild'] });
    if (pfosten) for (const s of [-1, 1]) k.block([0.7, pfosten, 0.7], [s * (b / 2 - 0.4), -h / 2 - pfosten / 2 + 0.4, -0.1], holz, 'Wood', { schatten: false });
  });
}

export function kiste(k, x, z, g, { y = 0, dreh = 0, farbe = '#9a6f4a' } = {}) {
  k.in(lage(x, y, z, ry(dreh)), () => { k.block([g, g, g], [0, g / 2, 0], farbe, 'WoodPlanks', { schatten: g > 2.5 });
    for (const s of [-1, 1]) k.block([g + 0.15, g * 0.16, g + 0.15], [0, g / 2 + s * g * 0.42, 0], ton(farbe, 0.72), 'Wood', DEKO); });
}
export function fass(k, x, z, { y = 0, farbe = '#8a5b3c' } = {}) {
  k.saeule(1.25, 3, [x, y + 1.5, z], farbe, 'WoodPlanks', { schatten: false });
  for (const s of [-1, 1]) k.saeule(1.32, 0.3, [x, y + 1.5 + s * 0.9, z], '#4a4358', 'Metal', DEKO);
}
export function zaun(k, a, b, farbe = '#a98258', y = 0) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
  for (let i = 0; i <= n; i++) { const t = i / n; k.block([0.6, 3, 0.6], [a[0] + (b[0] - a[0]) * t, y + 1.5, a[1] + (b[1] - a[1]) * t], farbe, 'Wood', { schatten: false }); }
  for (const h of [1.1, 2.3]) k.balken([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.3, 0.45, ton(farbe, 0.9), 'Wood', { schatten: false });
}

/** Weg aus Platten, liegt knapp über dem Boden. */
export function weg(k, punkte, breite, farbe, mat = 'Cobblestone', y = 0.12) {
  for (let i = 1; i < punkte.length; i++) { const a = punkte[i - 1], b = punkte[i];
    k.balken([a[0], y - 0.3, a[1]], [b[0], y - 0.3, b[1]], breite, 0.7, farbe, mat, { schatten: false }); k.saeule(breite / 2, 0.68, [b[0], y - 0.3, b[1]], farbe, mat, { schatten: false }); }
}

/** Kleiner Leuchtturm: hier gibt man das Licht ab. Der Ring zeigt die Fläche. */
export function lichtturm(k, { zone, farbe, stein = '#e9dfd2', dach = '#3c3360', h = 22 }) {
  k.gruppe('Lichtturm', () => {
    k.saeule(8.6, 0.5, [0, 0.1, 0], '#8d879c', 'Cobblestone', { schatten: false });
    k.saeule(8, 0.3, [0, 0.32, 0], farbe, 'Neon', { schatten: false, name: 'Ring' + zone, marken: ['Abgabe'] });
    k.saeule(7.1, 0.34, [0, 0.36, 0], '#a59fb5', 'Cobblestone', { schatten: false });
    for (let i = 0; i < 4; i++) k.saeule(3.1 - i * 0.28, h / 4, [0, 0.5 + h / 8 + i * h / 4, 0], i % 2 ? ton(farbe, 0.72) : stein, 'SmoothPlastic', { schatten: true });
    k.saeule(3.5, 0.8, [0, h + 0.9, 0], dach, 'SmoothPlastic', { schatten: false });
    k.saeule(1.8, 3.4, [0, h + 3, 0], farbe, 'Neon', { ...DEKO, name: 'Lampe' + zone, marken: ['Lampe'], licht: { farbe, weite: 32, staerke: 1.6 } });
    for (let i = 0; i < 6; i++) { const w = i / 6 * 6.283; k.block([0.35, 3.6, 0.35], [Math.sin(w) * 2.3, h + 3, Math.cos(w) * 2.3], dach, 'SmoothPlastic', DEKO); }
    for (let i = 0; i < 4; i++) k.saeule(3 - i * 0.78, 0.9, [0, h + 5.2 + i * 0.85, 0], ton(dach, 1 + i * 0.12), 'SmoothPlastic', { fest: false, schatten: i === 0 });
    k.kugel(0.9, [0, h + 9, 0], farbe, 'Neon', DEKO);
    k.block([2.4, 4, 0.5], [0, 2.4, 3], '#4a3a4f', 'WoodPlanks', DEKO);
  });
  k.merke('abgabe', 0, 0, 0, { zone, r: 8 });
}
