// Wickhaven – Inseln 1 bis 3: Glühwiese, Bernsteinwald, Kristallsenke. Eingang liegt bei +Z.
import { lage, ry, rx, rz, mal, grad, ton, zufall } from './teile.mjs';
import * as B from './bausteine.mjs';
const DEKO = { fest: false, schatten: false };
const streu = (q, n, rMin, rMax, fn) => { for (let i = 0; i < n; i++) { const w = q() * 6.283, d = Math.sqrt(q()) * (rMax - rMin) + rMin; fn(Math.sin(w) * d, Math.cos(w) * d, i); } };

export function wiese(k, Z) {
  const q = zufall(101); B.insel(k, { R: Z.R, saat: 11, oben: Z.oben, obenMat: Z.obenMat, erde: Z.erde, fels: Z.fels });
  B.weg(k, [[0, 66], [0, 30], [0, 10]], 8, '#c7a877', 'Ground'); B.weg(k, [[0, 22], [-20, 4], [-27, -4]], 6, '#c7a877', 'Ground'); B.lichtturm(k, { zone: 1, farbe: Z.farbe, dach: '#8c4a3c' });
  k.gruppe('Muehle', () => {
    B.terrasse(k, { x: -33, z: -30, r: 23, h: 6, farbe: '#79b960', mat: 'Grass', kante: '#8b6a52', winkel: grad(18), breite: 9 });
    B.terrasse(k, { x: -37, z: -34, r: 13, y: 6, h: 5, farbe: '#86c568', mat: 'Grass', kante: '#8b6a52', winkel: grad(75), breite: 8 });
    k.in(lage(-38, 11, -35, ry(grad(40))), () => {
      for (let i = 0; i < 4; i++) k.saeule(6 - i * 0.75, 6, [0, 3 + i * 6, 0], i % 2 ? '#efe2ca' : '#e2d0b2', 'SmoothPlastic');
      for (let i = 0; i < 4; i++) k.saeule(4.6 - i * 1.1, 1.5, [0, 24.6 + i * 1.4, 0], ton('#b5533f', 0.9 + i * 0.1), 'WoodPlanks', { fest: false });
      k.block([3.2, 5.4, 0.6], [0, 2.7, 5.9], '#5b4257', 'WoodPlanks', { schatten: false }); k.block([2, 2.6, 0.5], [0, 12, 5], B.WARM, 'Neon', DEKO);
      k.gruppe('Fluegel', () => { k.saeule(1, 3, [0, 21, 5.6], '#5b4257', 'Wood', { ...DEKO, r: rx(Math.PI / 2) });
        for (let i = 0; i < 4; i++) k.in(lage(0, 21, 6.6, rz(i * Math.PI / 2 + 0.3)), () => { k.block([0.7, 15, 0.5], [0, 8, 0], '#6b4a3a', 'Wood', { ...DEKO, name: 'Fluegel', marken: ['Dreh'] }); k.block([3.4, 11, 0.25], [1.9, 9, 0], '#fff2d8', 'Fabric', { ...DEKO, name: 'Fluegel', marken: ['Dreh'] }); }); });
      k.merke('dreh', 0, 21, 6.6, { art: 'muehle' }); k.merke('dreh', 0, 21, 7.6, { art: 'muehleVorn' });
    });
    k.merke('gross', -47, 13.5, -24); 
  });
  k.gruppe('Teich', () => { k.saeule(14, 0.5, [34, 0.02, -26], '#d8c79a', 'Sand', { schatten: false }); k.saeule(12.4, 0.5, [34, 0.1, -26], '#4fb7c9', 'Glass', { schatten: false, spiegel: 0.15 });
    for (const [x, z, r] of [[29, -23, 2], [37, -31, 2.4], [39, -22, 1.7]]) { k.saeule(r, 0.3, [x, 0.45, z], '#5fae6a', 'SmoothPlastic', { schatten: false }); k.kugel(1, [x + 0.5, 1, z], '#ff9fc4', 'SmoothPlastic', DEKO); }
    for (let i = 0; i < 9; i++) { const w = i * 0.7 + 1; k.block([0.3, 4.4, 0.3], [34 + Math.sin(w) * 13.2, 2.1, -26 + Math.cos(w) * 13.2], '#4f8a4c', 'SmoothPlastic', DEKO); k.saeule(0.35, 1.3, [34 + Math.sin(w) * 13.2, 4.6, -26 + Math.cos(w) * 13.2], '#7a4f38', 'SmoothPlastic', DEKO); } });
  k.gruppe('Heu', () => { // Kletterweg über Heuballen zum großen Licht
    for (const [x, z, h] of [[40, 16, 3.4], [46, 11, 6.8], [41, 4, 10.2], [48, -1, 13.6]]) { for (let y = 0; y < h - 0.1; y += 3.4) k.block([6.4, 3.4, 5.4], [x, y + 1.7, z], y % 6.8 ? '#e0b95a' : '#d3a94b', 'Fabric', { r: ry(y * 0.13 + x), schatten: true }); }
    k.merke('gross', 48, 16.6, -1); });
  k.gruppe('Hof', () => { B.haus(k, 27, 34, { b: 13, t: 11, h: 8, dach: '#a5483c', dreh: grad(215) }); B.zaun(k, [44, 46], [50, 26]); B.zaun(k, [12, 52], [34, 52]); B.fass(k, 18.5, 38); B.kiste(k, 17, 31, 2.8, { dreh: 0.4 }); });
  k.gruppe('Felder', () => { for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = -50 + i * 2.9, z = 14 + r * 5; k.block([2.3, 2 + (i * 7 + r * 3) % 4 * 0.35, 0.8], [x, 1.2, z], ['#f0c75e', '#e3b64c', '#f6d57a'][(i + r) % 3], 'SmoothPlastic', { ...DEKO, r: ry(0.1 * (i % 3)) }); } B.zaun(k, [-54, 11], [-24, 11]); });
  k.gruppe('Pflanzen', () => {
    for (const [x, z, h] of [[-14, 50, 13], [-36, 46, 15], [16, -50, 14], [-6, -52, 12], [56, 20, 13], [54, -14, 15], [-58, 4, 12]]) B.baum(k, x, z, { h, blatt: q.aus(['#6fb35c', '#86c06a', '#5a9f62']), saat: x + 90 });
    streu(q, 46, 14, 62, (x, z, i) => i % 3 ? B.gras(k, x, z, '#7fc267', { saat: i }) : B.blume(k, x, z, q.aus(['#fff0a8', '#ffb3c7', '#c9b6ff', '#ffffff']), { leuchtet: i % 6 === 0 }));
    for (const [x, z] of [[-11, 30], [11, 30], [-16, -14], [18, -8]]) B.laterne(k, x, z, { farbe: Z.farbe, dreh: x > 0 ? -1.57 : 1.57 }); });
  // Verstecktes Irrlicht hinter der Mühle
  k.gruppe('Versteck', () => { k.saeule(3.2, 0.4, [-36, 0.2, -58], '#b9f2c9', 'Neon', { schatten: false }); B.pilz(k, -42, -56, 3.2, 2, '#e77a6a', { fest: false }); B.fels(k, -29, -59, 4, '#8b6a52', { saat: 8 }); k.merke('versteck', -36, 2.6, -58); });
}

export function wald(k, Z) {
  const q = zufall(202); B.insel(k, { R: Z.R, saat: 23, oben: Z.oben, obenMat: Z.obenMat, erde: Z.erde, fels: Z.fels });
  B.weg(k, [[0, 68], [0, 26], [0, 10]], 8, '#7d5a3e', 'Ground'); B.weg(k, [[0, 20], [20, 2], [24, -14]], 6, '#7d5a3e', 'Ground'); B.lichtturm(k, { zone: 2, farbe: Z.farbe, dach: '#5a3a2c' });
  k.gruppe('Riesenbaum', () => k.in(lage(28, 0, -32), () => {
    k.saeule(8, 54, [0, 27, 0], '#5f4032', 'Wood'); k.saeule(9.4, 6, [0, 3, 0], '#553828', 'Wood');
    for (let i = 0; i < 7; i++) { const w = i / 7 * 6.283 + 0.3; k.balken([Math.sin(w) * 7, 5, Math.cos(w) * 7], [Math.sin(w) * 14, 0.2, Math.cos(w) * 14], 2.6, 2.6, '#553828', 'Wood', { schatten: false }); }
    // Wendeltreppe: 46 Stufen bis zur Plattform
    for (let i = 0; i < 46; i++) { const w = 0.5 + i * 0.235, y = 1 + i * 0.72; k.in(lage(0, y, 0, ry(w)), () => { k.block([3.1, 0.6, 6.4], [0, 0, 11], i % 2 ? '#a9784e' : '#94683f', 'WoodPlanks', { schatten: i % 3 === 0 }); if (i % 4 === 2) { k.block([0.4, 3.6, 0.4], [0, 1.9, 13.9], '#5f4032', 'Wood', DEKO); k.kugel(1, [0, 4, 13.9], Z.farbe, 'Neon', DEKO); } }); }
    const ende = 0.5 + 46 * 0.235; k.saeule(17, 1, [0, 34, 0], '#94683f', 'WoodPlanks'); k.saeule(17.5, 0.5, [0, 33.6, 0], '#5f4032', 'Wood', { schatten: false });
    k.in(lage(0, 34.5, 0, ry(ende + 2.6)), () => B.haus(k, 0, 12.2, { b: 7, t: 6, h: 6, dach: '#8c4a3c', wand: '#e8cfa4', dreh: 0 }));
    for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283; k.kugel(q.zw(20, 27), [Math.sin(w) * 15, q.zw(52, 60), Math.cos(w) * 15], q.aus(['#e0862f', '#f09a3c', '#cf6f2a', '#f4b04c']), 'LeafyGrass', { fest: false, schatten: i % 3 === 0 }); }
    k.kugel(32, [0, 66, 0], '#f0a040', 'LeafyGrass', { fest: false }); k.in(lage(0, 34.5, 0, ry(ende + 1.1)), () => k.merke('gross', 0, 2.6, 13)); }));
  k.gruppe('Riesenpilze', () => { // Sprungweg von Hut zu Hut
    for (const [x, z, h, r, f] of [[-26, 18, 4, 6, '#d9573f'], [-35, 12, 8.4, 5.4, '#e8803c'], [-44, 18, 12.6, 5.6, '#c94a58'], [-48, 7, 16.8, 5.8, '#e39a3a'], [-40, -1, 21, 6.4, '#d9573f']]) B.pilz(k, x, z, h, r, f);
    k.merke('gross', -40, 25.4, -1); });
  k.gruppe('Bernstein', () => { for (const [x, z, h, n, d] of [[-30, -34, 12, 0.25, 0.4], [-26, -39, 8, -0.3, 1.4], [-36, -38, 9, 0.35, 2.6], [46, 20, 9, 0.2, 1], [50, 15, 6, -0.3, 2], [-6, -52, 7, 0.2, 0.2]]) B.kristall(k, x, z, h, '#ffae3d', { neigung: n, dreh: d, glas: true, schein: h > 8 }); });
  k.gruppe('Stamm', () => { // hohler Baumstamm: Durchgang mit verstecktem Irrlicht
    k.in(lage(40, 0, 36, ry(0.7)), () => { for (const [x, y, w] of [[-4.6, 3.6, 0], [4.6, 3.6, 0]]) k.block([1.4, 8, 20], [x, y, 0], '#6b4a3a', 'Wood', { r: rz(w) }); k.block([10.6, 1.4, 20], [0, 8.2, 0], '#5f4032', 'Wood'); k.block([10.8, 0.6, 18], [0, 9.1, 0], '#8fa04a', 'LeafyGrass', { schatten: false }); k.block([7.8, 0.3, 19], [0, 0.2, 0], '#4a3328', 'Wood', { schatten: false }); k.kugel(1.2, [3.2, 6.6, 4], Z.farbe, 'Neon', { ...DEKO, licht: { farbe: Z.farbe, weite: 14, staerke: 1.2 } }); k.merke('versteck', 0, 2.8, -4); }); });
  k.gruppe('Pflanzen', () => {
    for (const [x, z, h] of [[-14, 46, 17], [14, 50, 19], [-34, 40, 18], [-54, 28, 16], [-56, -12, 18], [-48, -30, 17], [-14, -40, 16], [4, -58, 18], [56, -12, 17], [58, 6, 18], [26, 54, 16], [-26, 56, 15], [-16, -20, 15], [50, -36, 15]]) B.baum(k, x, z, { h, blatt: q.aus(['#e0862f', '#cf6a2c', '#f0a040', '#b9502e']), saat: x + 99, stamm: '#57392c' });
    streu(q, 34, 14, 64, (x, z, i) => i % 4 ? k.block([0.9, 0.12, 0.9], [x, 0.12, z], q.aus(['#f0a040', '#d9652c', '#f6c35a']), 'SmoothPlastic', { ...DEKO, r: ry(i) }) : B.pilz(k, x, z, 1.4, 0.9, '#e8803c', { leuchtet: false, fest: false }));
    for (const [x, z] of [[-11, 30], [11, 34], [14, 4], [-15, 4]]) B.laterne(k, x, z, { farbe: Z.farbe, holz: '#4a3328', dreh: x > 0 ? -1.57 : 1.57 }); for (const [x, z, g] of [[-20, 30, 4], [34, 12, 5], [-8, -30, 4.6], [-58, 10, 5]]) B.fels(k, x, z, g, '#6a5a66', { saat: g * 9 + x }); });
}

export function kristall(k, Z) {
  const q = zufall(303); B.insel(k, { R: Z.R, saat: 37, oben: Z.oben, obenMat: Z.obenMat, erde: Z.erde, fels: Z.fels });
  B.weg(k, [[0, 66], [0, 30], [0, 10]], 8, '#8f80bd', 'Pebble'); B.weg(k, [[0, 18], [-22, 0], [-26, -16]], 6, '#8f80bd', 'Pebble'); B.lichtturm(k, { zone: 3, farbe: Z.farbe, dach: '#40307a', stein: '#dcd2f2' });
  k.gruppe('Krone', () => { B.terrasse(k, { x: -30, z: -34, r: 20, h: 5, farbe: '#7a67ab', mat: 'Slate', kante: '#4d4180', winkel: grad(15), breite: 9 });
    k.in(lage(-32, 5, -37), () => { B.kristall(k, 0, 0, 42, '#a35cff', { schein: true }); for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283, h = q.zw(13, 24); B.kristall(k, Math.sin(w) * 7.4, Math.cos(w) * 7.4, h, q.aus(['#c58bff', '#8f7bff', '#ff8ae0']), { dreh: w, neigung: 0.34, glas: i % 2 === 1 }); } });
    k.merke('gross', -16, 7.8, -42); });
  k.gruppe('Schwebesteine', () => { for (const [x, y, z, r] of [[24, 3.6, 6, 4.6], [33, 7.4, 2, 4.2], [41, 11.2, -5, 4.2], [42, 15, -16, 4.4], [34, 18.8, -24, 6.4]]) { k.saeule(r, 1.6, [x, y - 0.8, z], '#8a78c4', 'Slate'); k.saeule(r * 0.66, 2.4, [x, y - 2.7, z], '#5c4d90', 'Rock', { schatten: false }); k.saeule(r * 0.3, 2.4, [x, y - 5, z], Z.farbe, 'Neon', DEKO); }
    B.kristall(k, 37, -26.5, 6, '#ff8ae0', { y: 18.8, schein: true }); k.merke('gross', 32, 21.4, -24); });
  k.gruppe('Bogen', () => { for (const [x, z, d, s] of [[0, 46, 0, 1], [-38, 18, 1.1, 1.15], [34, 34, -0.7, 0.9]]) k.in(lage(x, 0, z, ry(d)), () => { for (const e of [-1, 1]) { k.block([5 * s, 15 * s, 5 * s], [e * 9.5 * s, 7 * s, 0], '#54478a', 'Rock', { r: rz(e * 0.12) }); k.block([6.4 * s, 4, 6 * s], [e * 10.4 * s, 1.4, 0], '#4a3e7c', 'Rock', { schatten: false }); B.kristall(k, e * 12.4 * s, 2.6, 6 * s, '#c58bff', { neigung: 0.3, dreh: e, glas: true, fest: false }); } k.block([22 * s, 4.4 * s, 5 * s], [0, 15.6 * s, 0], '#5d5096', 'Rock', { r: rz(0.05) }); for (let i = -2; i <= 2; i++) k.keil([1, 3 + (i & 1) * 1.6, 1], [i * 3.1 * s, 12.2 * s, 0], Z.farbe, 'Neon', { ...DEKO, r: rx(Math.PI) }); }); });
  k.gruppe('Grotte', () => { k.in(lage(48, 0, 12, ry(-1.2)), () => { k.block([3, 12, 16], [-7, 6, 0], '#4d4180', 'Rock'); k.block([3, 12, 16], [7, 6, 0], '#4d4180', 'Rock'); k.block([17, 3, 17], [0, 13, 0], '#5d5096', 'Rock'); k.block([17, 12, 3], [0, 6, -8], '#43397a', 'Rock'); k.saeule(4, 0.4, [0, 0.2, -1.5], '#b9f2c9', 'Neon', { schatten: false }); for (const [x, z, h] of [[-4.4, -5, 6], [4.2, -5.4, 7.4], [-4.8, 1, 4]]) B.kristall(k, x, z, h, '#ff8ae0', { neigung: 0.2, dreh: x, fest: false, schein: x > 0 }); k.merke('versteck', 0, 2.8, -1.5); }); });
  k.gruppe('Streu', () => { for (const [x, z, h] of [[-50, -8, 11], [-54, 2, 8], [14, -46, 13], [20, -50, 9], [6, -54, 7], [54, -22, 10], [-20, 52, 9], [22, 54, 8], [-46, 36, 9], [16, 22, 5], [-16, 26, 5], [58, 30, 6]]) B.kristall(k, x, z, h, q.aus(['#c58bff', '#8f7bff', '#ff8ae0', '#7fd4ff']), { dreh: q() * 6, neigung: q.zw(-0.3, 0.3), glas: q() > 0.5, schein: h > 9 });
    for (const [x, z, g] of [[-22, 36, 5], [30, -44, 6], [-58, 18, 5], [44, 46, 5], [-8, -36, 4]]) B.fels(k, x, z, g, '#4d4180', { saat: x + 70 }); streu(q, 30, 14, 60, (x, z, i) => k.keil([0.6, q.zw(0.8, 2), 0.6], [x, 0.6, z], q.aus(['#c58bff', '#9a8aff', '#ff9fe6']), 'Neon', { ...DEKO, r: ry(i) })); for (const [x, z] of [[-10, 32], [10, 32], [18, -10], [-14, -12]]) B.laterne(k, x, z, { farbe: Z.farbe, holz: '#3c3168', dreh: x > 0 ? -1.57 : 1.57 }); });
}
