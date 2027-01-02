// Wickhaven – Hafendorf in der Mitte: großer Leuchtturm, Werkstatt, Irrlicht-Haus, Schrein, Markt, Tore.
import { lage, ry, rx, mal, grad, ton, zufall } from './teile.mjs';
import * as B from './bausteine.mjs';
import { HAFEN, ZONEN } from './plan.mjs';

const TUERKIS = '#2f7f86', CREME = '#f4e6cf', MESSING = '#d9a84e', DUNKEL = '#332a4d';
const DEKO = { fest: false, schatten: false };

function grosserTurm(k) {
  k.gruppe('Leuchtturm', () => {
    k.saeule(22, 0.5, [0, 0.1, 0], '#8f89a3', 'Cobblestone', { schatten: false });
    k.saeule(20.6, 0.32, [0, 0.34, 0], B.WARM, 'Neon', { schatten: false, name: 'Ring0', marken: ['Abgabe'] });
    k.saeule(19.6, 0.36, [0, 0.4, 0], '#a7a1b8', 'Cobblestone', { schatten: false });
    k.saeule(13, 3, [0, 1.6, 0], '#6d6787', 'Brick');
    k.saeule(12.2, 1, [0, 3.4, 0], MESSING, 'Metal', { schatten: false });
    const n = 9, H = 76;
    for (let i = 0; i < n; i++) k.saeule(10.6 - i * 0.52, H / n + 0.02, [0, 3.9 + H / n * (i + 0.5), 0], i % 2 ? TUERKIS : CREME, 'SmoothPlastic');
    for (let i = 0; i < 12; i++) { const w = i * 1.05, y = 12 + i * 5.4, r = 10.6 - (y - 4) / H * 4.7;
      k.in(lage(Math.sin(w) * r, y, Math.cos(w) * r, ry(w)), () => { k.block([2.2, 3.4, 0.6], [0, 0, 0], B.WARM, 'Neon', DEKO); k.block([2.8, 0.5, 1], [0, -1.9, 0.1], DUNKEL, 'SmoothPlastic', DEKO); k.block([2.8, 0.5, 1], [0, 1.9, 0.1], DUNKEL, 'SmoothPlastic', DEKO); }); }
    k.saeule(9.6, 1.4, [0, 80.4, 0], DUNKEL, 'SmoothPlastic'); k.saeule(10.4, 0.5, [0, 81.3, 0], MESSING, 'Metal', { schatten: false });
    for (let i = 0; i < 16; i++) { const w = i / 16 * 6.283; k.block([0.4, 3, 0.4], [Math.sin(w) * 9.8, 83, Math.cos(w) * 9.8], MESSING, 'Metal', DEKO); k.in(lage(0, 84.4, 0, ry(w)), () => k.block([4.1, 0.35, 0.35], [0, 0, 9.8], MESSING, 'Metal', DEKO)); }
    k.saeule(4.2, 9, [0, 86, 0], B.WARM, 'Neon', { ...DEKO, name: 'Herz', marken: ['Herz'], licht: { farbe: B.WARM, weite: 60, staerke: 2 } });
    k.saeule(6.1, 9, [0, 86, 0], '#cfe9f2', 'Glass', { ...DEKO, trans: 0.7 });
    for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; k.block([0.6, 9, 0.6], [Math.sin(w) * 6.2, 86, Math.cos(w) * 6.2], DUNKEL, 'SmoothPlastic', DEKO); }
    for (let i = 0; i < 6; i++) k.saeule(7.6 - i * 1.18, 1.5, [0, 91.3 + i * 1.45, 0], ton(TUERKIS, 0.8 + i * 0.1), 'SmoothPlastic', { fest: false, schatten: i === 0 });
    k.saeule(0.35, 6, [0, 102.5, 0], MESSING, 'Metal', DEKO); k.kugel(2, [0, 105.5, 0], B.WARM, 'Neon', DEKO);
    k.block([5, 7.4, 1], [0, 5.6, 12.6], DUNKEL, 'WoodPlanks', { schatten: false }); k.block([6.4, 1, 1.6], [0, 9.8, 12.6], MESSING, 'Metal', DEKO);
  });
  k.merke('abgabe', 0, 0, 0, { zone: 0, r: 20 }); k.merke('herz', 0, 86, 0);
}

/** Tor zu einer Insel; die Sperre öffnet sich pro Spieler. */
function tor(k, z) {
  k.gruppe('Tor' + z.nr, () => {
    for (const s of [-1, 1]) {
      k.block([4, 2, 4], [s * 9, 1, 0], '#77708f', 'Cobblestone', { schatten: false });
      k.block([3, 13, 3], [s * 9, 8, 0], ton(z.stil.farbe, 0.95), z.stil.mat);
      k.block([3.8, 1, 3.8], [s * 9, 14.8, 0], z.stil.pfosten, 'SmoothPlastic', { schatten: false });
      k.kugel(3, [s * 9, 16.9, 0], z.farbe, 'Neon', { ...DEKO, licht: { farbe: z.farbe, weite: 20, staerke: 1.4 } });
    }
    k.block([21, 2, 2.6], [0, 13.6, 0], ton(z.stil.farbe, 0.85), z.stil.mat);
    B.tafel(k, 0, 17.6, 0, 15, 4.4, 'zone' + z.nr, z.stil.pfosten, { dreh: Math.PI });
    if (z.nr > 1) k.block([15, 12.4, 0.8], [0, 6.4, 0], z.farbe, 'SmoothPlastic', { trans: 0.55, schatten: false, name: 'Tor' + z.nr, marken: ['Tor'] });
  });
  k.merke('tor', 0, 0, -6, { zone: z.nr });
}

export function hafen(k) {
  const q = zufall(41);
  k.in(lage(0, HAFEN.y, 0), () => k.gruppe('Hafen', () => {
    B.insel(k, { R: HAFEN.R, saat: 7, oben: '#5f9a62', obenMat: 'Grass', erde: '#7a5a4a', fels: '#57506e', buchten: 9 });
    k.saeule(36, 0.9, [0, -0.3, 0], '#9b94ac', 'Cobblestone', { schatten: false });
    k.saeule(37.4, 0.7, [0, -0.28, 0], '#6f6886', 'Brick', { schatten: false });
    grosserTurm(k);
    for (const z of ZONEN) k.in(lage(0, 0, 0, ry(z.w)), () => {
      B.weg(k, [[0, 34], [0, 76]], 11, '#a59db4'); k.in(lage(0, 0, 73), () => tor(k, z));
      for (const s of [-1, 1]) B.laterne(k, s * 8, 50, { farbe: z.farbe, dreh: s > 0 ? -Math.PI / 2 : Math.PI / 2, schein: s > 0 });
    });
    plaetze(k, q); rand(k, q); steg(k);
  }));
}

/** Sechs Plätze zwischen den Wegen. */
function plaetze(k, q) {
  const platz = (grad0, name, fn) => k.in(lage(0, 0, 0, ry(grad(grad0))), () => k.gruppe(name, fn));
  const kreis = (x, z, art, farbe) => { k.saeule(4.6, 0.3, [x, 0.22, z], farbe, 'Neon', { schatten: false }); k.saeule(4, 0.34, [x, 0.26, z], '#4a4366', 'Cobblestone', { schatten: false }); k.merke('platz', x, 0, z, { art, r: 5 }); };
  platz(30, 'Werkstatt', () => {
    B.haus(k, 0, 58, { b: 18, t: 13, h: 10, dreh: Math.PI, dach: '#b5533f', schild: 'werkstatt' }); kreis(0, 43, 'werkstatt', '#ffb347');
    B.fass(k, 12, 52); B.fass(k, 14.6, 54); B.kiste(k, -12, 52, 3.2, { dreh: 0.3 }); B.kiste(k, -12.2, 52.2, 2.2, { y: 3.2, dreh: 0.8 }); B.kiste(k, -15, 55, 2.6, { dreh: 1 });
    k.block([5, 2.6, 2.6], [8.5, 1.5, 46], '#4b4760', 'Metal', { schatten: false }); k.block([6.4, 1, 3], [8.5, 3.2, 46], '#68637f', 'Metal', { schatten: false });
  });
  platz(90, 'Irrlichthaus', () => {
    B.haus(k, 0, 59, { b: 16, t: 13, h: 9, wand: '#d8e6d2', dach: '#4f8a63', dreh: Math.PI, schild: 'irrlichter', fenster: '#b8ffd9' }); kreis(0, 44, 'irrlichter', '#8dffc4');
    for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8; k.block([0.5, 5, 0.5], [x, 2.5, 50], '#5b4257', 'Wood', { schatten: false }); k.kugel(1.7, [x, 5.9, 50], ['#ffd764', '#ff9d4a', '#c58bff', '#7fe6ff', '#ff6a3d', '#9fb4ff'][i], 'Neon', DEKO); }
  });
  platz(150, 'Ankunft', () => {
    B.terrasse(k, { z: 60, r: 12, h: 3, farbe: '#a7a1b8', mat: 'Cobblestone', kante: '#6d6787', winkel: Math.PI, breite: 10, lang: 11 });
    k.teil('Block', [9, 0.4, 9], [0, 3.1, 61], '#ffe2a6', 'SmoothPlastic', { r: EIN, klasse: 'SpawnLocation', name: 'Start', schatten: false });
    k.saeule(6.6, 0.2, [0, 3.14, 61], B.WARM, 'Neon', DEKO);
    for (const s of [-1, 1]) { B.laterne(k, s * 10, 67, { y: 3, dreh: Math.PI }); B.baum(k, s * 18, 58, { blatt: '#6fb07a', saat: 5 + s, h: 12 }); }
    k.merke('start', 0, 3.3, 61);
  });
  platz(210, 'Ehrentafel', () => {
    k.block([20, 1.4, 5], [0, 0.7, 60], '#77708f', 'Cobblestone'); k.block([17, 15, 1.4], [0, 8.6, 60.4], DUNKEL, 'Wood');
    k.block([15.4, 13, 0.4], [0, 8.8, 59.5], '#2a2340', 'SmoothPlastic', { ...DEKO, name: 'Ehrentafel', marken: ['Schild'] });
    for (const s of [-1, 1]) { k.saeule(1.1, 17, [s * 9.2, 8.5, 60.2], MESSING, 'Metal'); k.kugel(2.6, [s * 9.2, 18, 60.2], B.WARM, 'Neon', { ...DEKO, licht: { farbe: B.WARM, weite: 16, staerke: 1.2 } }); }
    k.in(lage(16, 0, 46, ry(-0.5)), () => { k.block([5, 2.6, 3.4], [0, 1.5, 0], '#9a5b3a', 'WoodPlanks'); k.block([5.2, 1.3, 3.6], [0, 3.4, 0], '#b9733f', 'WoodPlanks', { name: 'Truhe', marken: ['Truhe'] }); k.block([1, 1.3, 0.3], [0, 2.9, -1.85], MESSING, 'Metal', DEKO); }); kreis(13.4, 41, 'tag', '#ffe27a');
  });
  platz(270, 'Schrein', () => {
    for (const [r, y, h] of [[13, 0, 1.2], [10.4, 1.2, 1.2], [7.8, 2.4, 1.2]]) k.saeule(r, h, [0, y + h / 2, 57], ton('#837b9b', 1 + y * 0.06), 'Cobblestone', { schatten: y === 0 });
    k.saeule(2.6, 2.4, [0, 4.8, 57], DUNKEL, 'Basalt'); k.saeule(3.3, 0.8, [0, 6.2, 57], MESSING, 'Metal', { schatten: false });
    for (const [d, y] of [[3.6, 8], [2.6, 10.2], [1.6, 12]]) k.kugel(d, [0, y, 57], '#ff8a4d', 'Neon', { ...DEKO, name: 'Glut', marken: ['Schweben'], licht: d > 3 ? { farbe: '#ff8a4d', weite: 24, staerke: 1.6 } : null });
    for (let i = 0; i < 6; i++) { const w = i / 6 * 6.283; k.block([1.6, 9 + (i % 2) * 2, 1.6], [Math.sin(w) * 11.2, 5.5, 57 + Math.cos(w) * 11.2], '#5f577c', 'Slate'); }
    B.tafel(k, 0, 14.5, 66, 11, 3, 'schrein', '#5b4257', { dreh: Math.PI, pfosten: 11 }); kreis(0, 42, 'glut', '#ff8a4d');
  });
  platz(330, 'Markt', () => {
    [['#e0705a', '#f6ead6', -9], ['#4f9aa8', '#f6ead6', 9]].forEach(([f1, f2, x], n) => k.in(lage(x, 0, 56), () => {
      k.block([12, 3.2, 3], [0, 1.6, -2], '#a9784e', 'WoodPlanks'); for (const s of [-1, 1]) for (const t of [-1, 1]) k.block([0.6, 9, 0.6], [s * 5.7, 4.5, t * 3.3], '#6b4a3a', 'Wood', { schatten: false });
      for (let i = 0; i < 6; i++) k.block([2.05, 0.4, 8.6], [-5.1 + i * 2.04, 9.2, 0], i % 2 ? f1 : f2, 'Fabric', { r: rx(grad(-10)), schatten: true });
      for (let i = 0; i < 5; i++) k.kugel(1.3, [-4.4 + i * 2.2, 3.9, -2], ['#ffd764', '#ff9d4a', '#c58bff', '#7fe6ff', '#ff8a8a'][(i + n) % 5], 'Neon', DEKO);
    })); B.kiste(k, 18, 54, 3, { dreh: 0.5 }); B.kiste(k, -18, 53, 2.6, { dreh: 1.1 }); B.fass(k, -18.4, 57);
    B.tafel(k, 0, 12.4, 53, 9, 2.6, 'markt', '#5b4257', { dreh: Math.PI }); kreis(0, 43, 'markt', '#7fe6ff');
  });
}
const EIN = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Bäume, Blumen und niedrige Felsen am Rand. */
function rand(k, q) {
  k.gruppe('Rand', () => {
    for (let i = 0; i < 48; i++) { const w = i / 48 * 6.283 + q.zw(-0.04, 0.04), g = (w * 180 / Math.PI + 360) % 60; if (g < 13 || g > 47) continue;
      B.fels(k, Math.sin(w) * 77, Math.cos(w) * 77, q.zw(3.4, 5.6), '#6d6787', { saat: i + 5 }); if (i % 2) B.blume(k, Math.sin(w) * 72, Math.cos(w) * 72, q.aus(['#ffd764', '#ff9fb0', '#b9a5ff'])); }
    for (let i = 0; i < 12; i++) { const w = grad(30 + Math.floor(i / 2) * 60 + (i % 2 ? 13 : -13)), d = 66 + (i % 3) * 2; if (Math.floor(i / 2) === 2) continue; B.baum(k, Math.sin(w) * d, Math.cos(w) * d, { blatt: q.aus(['#5f9f6c', '#77b268', '#4f8f74']), saat: i + 20, h: q.zw(11, 15) }); }
    for (let i = 0; i < 60; i++) { const w = q() * 6.283, d = q.zw(40, 72), g = (w * 180 / Math.PI + 360) % 60; if (g < 12 || g > 48) continue; B.gras(k, Math.sin(w) * d, Math.cos(w) * d, '#6fb064', { saat: i }); }
  });
}

/** Kleiner Steg mit zwei Booten, die im Nebel schweben. */
function steg(k) {
  k.gruppe('Steg', () => k.in(lage(0, 0, 0, ry(grad(90))), () => {
    for (let i = 0; i < 9; i++) k.block([9, 0.8, 2.6], [0, -0.45, 74 + i * 2.8], i % 2 ? '#a77a55' : '#946a49', 'WoodPlanks', { schatten: false });
    for (const s of [-1, 1]) for (const zz of [78, 88, 96]) { k.block([1, 12, 1], [s * 4.6, -3, zz], '#6b4a3a', 'Wood', { schatten: false }); if (zz !== 88) B.lampion(k, [s * 4.6, 3.8, zz], B.WARM, s > 0); }
    for (const [x, zz, d, f] of [[11, 84, 0.2, '#c9604c'], [-12, 92, -0.3, '#3f8890']]) k.in(lage(x, -2.4, zz, ry(d)), () => {
      k.block([5, 2, 10], [0, 0, 0], f, 'WoodPlanks'); k.block([3.8, 0.5, 8.6], [0, 1.1, 0], '#d9b98a', 'WoodPlanks', { schatten: false });
      k.keil([5, 2, 3.4], [0, 0, 6.7], f, 'WoodPlanks', { r: mal(ry(Math.PI), rx(0)) }); k.block([0.5, 8, 0.5], [0, 5, 0.5], '#6b4a3a', 'Wood', DEKO); B.lampion(k, [0, 9.4, 0.5], B.WARM); });
  }));
}
