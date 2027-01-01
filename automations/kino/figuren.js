// Figuren aus Gelenkpunkten: Fahrgast, Raumanzug, Taucher, Nebelwesen, Vogelscheuche. Alles eigene Formen als Distanzfeld.
import * as THREE from 'three';
import { Mensch, ARTEN, v, minus, glatt, kapsel, ei } from './mensch.js';
import { klemme, misch } from './haut.js';

const plus = (a, b) => a.map((x, i) => x + b[i]), mal = (a, k) => a.map((x) => x * k);
const kurz = (a) => Math.hypot(...a);
const norm = (a) => mal(a, 1 / (kurz(a) || 1));
// Radien je Stil: Rumpf unten/oben, Schulter, Oberarm, Unterarm, Handgelenk, Oberschenkel, Knie, Fuss, Kopf
const STIL = {
  mensch: { r: [0.155, 0.175, 0.078, 0.072, 0.060, 0.044, 0.090, 0.068, 0.054], kopf: 1 },
  anzug: { r: [0.215, 0.235, 0.125, 0.118, 0.108, 0.092, 0.135, 0.120, 0.112], kopf: 0 },
  taucher: { r: [0.150, 0.178, 0.076, 0.062, 0.050, 0.040, 0.086, 0.060, 0.044], kopf: 1 },
  nebel: { r: [0.085, 0.120, 0.048, 0.032, 0.026, 0.018, 0.044, 0.032, 0.022], kopf: 0.86 },
};

/** Gelenke fuer Standardhaltungen; alles in Metern, Blick nach +z */
export function haltung(art, w = {}) {
  const a = w.arm ?? 0, steh = { becken: [0, 0.96, 0], brust: [0, 1.36, 0], hals: [0, 1.50, 0.01], kopf: [0, 1.66, 0.02], schulter: 0.20,
    el: [-0.27, 1.14, 0.02], er: [0.27, 1.14, 0.02], hl: [-0.29, 0.88, 0.08], hr: [0.29, 0.88, 0.08], kl: [-0.11, 0.52, 0.02], kr: [0.11, 0.52, 0.02], fl: [-0.12, 0.08, -0.01], fr: [0.12, 0.08, -0.01] };
  if (art === 'sitz') return { ...steh, becken: [0, 0.52, -0.05], brust: [0, 0.94, -0.02], hals: [0, 1.08, 0.0], kopf: [0, 1.24, 0.03], el: [-0.25, 0.74, 0.08], er: [0.25, 0.74, 0.08], hl: [-0.12, 0.62, 0.32], hr: [0.12, 0.62, 0.32], kl: [-0.12, 0.52, 0.42], kr: [0.12, 0.52, 0.42], fl: [-0.12, 0.08, 0.44], fr: [0.12, 0.08, 0.44] };
  if (art === 'geh') { const s = Math.sin((w.schritt ?? 0) * Math.PI * 2), c = Math.max(0, Math.cos((w.schritt ?? 0) * Math.PI * 2)), d = Math.max(0, -Math.cos((w.schritt ?? 0) * Math.PI * 2));
    return { ...steh, el: [-0.33, 1.16, -0.10 * s], er: [0.33, 1.16, 0.10 * s], hl: [-0.36, 0.94, 0.12 - 0.20 * s], hr: [0.36, 0.94, 0.12 + 0.20 * s], kl: [-0.13, 0.54 + 0.05 * c, 0.16 * s + 0.08], kr: [0.13, 0.54 + 0.05 * d, -0.16 * s + 0.08], fl: [-0.14, 0.10 + 0.14 * c, 0.30 * s], fr: [0.14, 0.10 + 0.14 * d, -0.30 * s] }; }
  if (art === 'hock') return { ...steh, becken: [0, 0.42, -0.18], brust: [0, 0.72, 0.10], hals: [0, 0.82, 0.22], kopf: [0.03, 0.86, 0.36], schulter: 0.17, el: [-0.36, 0.50, 0.24], er: [0.38, 0.52, 0.22], hl: [-0.26, 0.05, 0.42], hr: [0.28, 0.05, 0.40], kl: [-0.30, 0.62, 0.16], kr: [0.30, 0.60, 0.18], fl: [-0.20, 0.05, -0.08], fr: [0.20, 0.05, -0.10] };
  if (art === 'schwimm') { const s = Math.sin((w.schlag ?? 0) * Math.PI * 2); return { ...steh, becken: [0, 0.96, -0.02], brust: [0, 1.36, 0], el: [-0.30, 1.20, 0.18], er: [0.24, 1.52, 0.22], hl: [-0.24, 1.18, 0.40], hr: [0.16, 1.70, 0.40], kl: [-0.10, 0.52, 0.10 * s - 0.02], kr: [0.10, 0.52, -0.10 * s - 0.02], fl: [-0.11, 0.10, 0.22 * s - 0.10], fr: [0.11, 0.10, -0.22 * s - 0.10] }; }
  if (art === 'leucht') return { ...steh, kopf: [0, steh.kopf[1], steh.kopf[2] - 0.04], er: [0.33, 1.63, 0.05], hr: [0.27, 1.93, 0.12] };
  if (art === 'klopf') return { ...steh, er: [0.34, 1.34, 0.18], hr: [misch(0.26, 0.20, a), misch(1.50, 1.56, a), 0.44], el: [-0.32, 1.30, 0.16], hl: [-0.24, 1.44, 0.42] };
  return steh;
}

function finger(p, h, e, lang) {
  const dick = lang > 1.5 ? 1.45 : 1;
  let k = ei(p, plus(h, mal(e, 0.045)), [0.036, 0.042, 0.030]); const q = Math.abs(e[1]) > 0.85 ? [1, 0, 0] : norm([e[1], -e[0], 0.001]);
  for (let f = 0; f < 4; f++) { const o = (f - 1.5) * 0.020 * dick, a = plus(plus(h, mal(e, 0.07)), mal(q, o)), b = plus(plus(a, mal(e, 0.075 * lang)), mal(q, o * 0.8)); k = glatt(k, kapsel(p, a, b, 0.0100 * dick, 0.0070 * dick * dick), 0.010); }
  return k;
}
export function figur(p, q) {
  const { g, stil } = q, S = STIL[stil], r = S.r, nah = (a, w) => Math.abs(p[0] - a[0]) < w && Math.abs(p[1] - a[1]) < w && Math.abs(p[2] - a[2]) < w;
  let d = kapsel(p, g.becken, g.brust, r[0], r[1]);
  d = glatt(d, kapsel(p, plus(g.brust, [-g.schulter + 0.02, 0.045, 0]), plus(g.brust, [g.schulter - 0.02, 0.045, 0]), r[2], r[2]), 0.10);
  d = glatt(d, kapsel(p, g.brust, g.hals, r[2] * 0.95, r[2] * 0.72), 0.06);
  for (const s of ['l', 'r']) {
    const k = s === 'l' ? -1 : 1, sch = plus(g.brust, [k * g.schulter, 0.045, 0]), e = g['e' + s], h = g['h' + s], hu = plus(g.becken, [k * 0.09, -0.04, 0]), kn = g['k' + s], fu = g['f' + s];
    d = glatt(d, glatt(kapsel(p, sch, e, r[3], r[4]), kapsel(p, e, h, r[4], r[5]), 0.03), 0.04);
    d = glatt(d, glatt(kapsel(p, hu, kn, r[6], r[7]), kapsel(p, kn, fu, r[7], r[8]), 0.03), 0.04);
    if (nah(h, 0.32)) { const ri = norm(minus(h, e)); d = stil === 'anzug' ? glatt(d, ei(p, plus(h, mal(ri, 0.07)), [0.085, 0.090, 0.080]), 0.02) : glatt(d, finger(p, h, ri, stil === 'nebel' ? 2.1 : 1), 0.014); }
    const ri = norm(minus(fu, kn));
    if (stil === 'taucher') { const spitze = plus(fu, plus(mal(ri, 0.40), [0, 0, -0.10])); d = glatt(d, Math.max(kapsel(p, fu, spitze, 0.050, 0.115), Math.abs((p[2] - fu[2]) - (p[1] - fu[1]) * ((spitze[2] - fu[2]) / (spitze[1] - fu[1] || 1))) - 0.014), 0.02); }
    else d = glatt(d, kapsel(p, plus(fu, [0, -0.03, -0.02]), plus(fu, [0, -0.035, stil === 'nebel' ? 0.17 : 0.13]), r[8] * 0.95, r[8] * 0.85), 0.03);
  }
  const ko = g.kopf, o = [p[0] - ko[0], p[1] - ko[1], p[2] - ko[2]], k = S.kopf;
  if (stil === 'anzug') {
    d += 0.0026 * Math.sin(p[1] * 50 + Math.sin(p[0] * 16)) * klemme((1.42 - p[1]) * 4);                                             // Falten im Anzug
    d = glatt(d, kapsel(p, plus(g.brust, [0, -0.28, -0.27]), plus(g.brust, [0, 0.20, -0.27]), 0.17, 0.17), 0.03); // Rucksack
    d = glatt(d, ei(o, v(0, 0.02, 0.01), [0.185, 0.195, 0.190]), 0.02);
    return glatt(d, Math.abs(Math.hypot(o[0], o[2]) - 0.150) + Math.abs(o[1] + 0.155) * 0.8 - 0.028, 0.012);    // Halsring
  }
  let c = glatt(ei(o, v(0, 0.030, -0.01), [0.076 * k, 0.098, 0.095 * k]), ei(o, v(0, -0.036, 0.016), [0.054 * k, 0.068, 0.064 * k]), 0.045);
  if (stil === 'mensch') { c = glatt(c, kapsel(o, v(0, 0.02, 0.080), v(0, -0.015, 0.098), 0.007, 0.012), 0.014); for (const s of [-1, 1]) c = -glatt(-c, ei(o, v(s * 0.031, 0.008, 0.094), [0.019, 0.013, 0.020]), 0.020);
    c = Math.min(c, Math.max(ei(o, v(0, 0.055, -0.022), [0.088, 0.096, 0.104]), o[2] - 0.045 - (o[1] - 0.07) * 0.5)); }
  if (stil === 'nebel') for (const s of [-1, 1]) c = -glatt(-c, ei(o, v(s * 0.030, 0.0, 0.082), [0.022, 0.032, 0.030]), 0.018);
  if (stil === 'taucher') { c = glatt(c, kapsel(o, v(-0.045, 0.012, 0.088), v(0.045, 0.012, 0.088), 0.036, 0.036), 0.010); c = glatt(c, ei(o, v(0, -0.055, 0.110), [0.034, 0.028, 0.034]), 0.01);
    d = Math.min(d, kapsel(p, plus(g.brust, [0, -0.36, -0.24]), plus(g.brust, [0, 0.12, -0.24]), 0.098, 0.098)); }
  return glatt(d, c, stil === 'nebel' ? 0.05 : 0.02);
}
function farbeFigur(p, q) {
  const { g, stil } = q, o = minus(p, g.kopf), f = q.farbe || [0.10, 0.12, 0.15];
  if (stil === 'anzug') { const vis = o[2] > 0.10 && Math.abs(o[1] - 0.02) < 0.070 && Math.abs(o[0]) < 0.090; return vis ? [0.010, 0.009, 0.007] : p[2] < g.brust[2] - 0.2 ? [0.42, 0.42, 0.43] : [0.66, 0.65, 0.62]; }
  if (stil === 'taucher') return o[2] > 0.085 && Math.abs(o[1] - 0.012) < 0.030 ? [0.085, 0.13, 0.15] : p[2] < g.brust[2] - 0.17 && p[1] < 1.6 ? [0.46, 0.17, 0.05] : [0.028, 0.032, 0.040];
  if (stil === 'nebel') return Math.hypot(...o) < 0.15 && o[2] > 0.02 ? [0.10, 0.115, 0.13] : [0.022, 0.028, 0.038];
  if (Math.hypot(...o) < 0.16 && p[1] > g.hals[1]) { const w = klemme((p[1] - g.hals[1]) / 0.045); return o[1] > 0.055 + o[2] * 0.4 || o[2] < -0.02 ? [0.05, 0.04, 0.035] : [0.46, 0.36, 0.31].map((x, i) => misch(f[i], x, w * w)); }   // weicher Kragen statt Zacken
  for (const [e, h] of [[g.el, g.hl], [g.er, g.hr]]) if (Math.hypot(...minus(p, h)) < 0.10 || (h[1] > e[1] + 0.05 && kapsel(p, h, plus(h, mal(norm(minus(h, e)), 0.17)), 0.07, 0.07) < 0)) return [0.46, 0.36, 0.31];   // gehobene Hand: auch die Fingerspitzen
  const arm = Math.min(kapsel(p, g.el, g.hl, 0.05, 0.05), kapsel(p, g.er, g.hr, 0.05, 0.05)), bein = Math.min(kapsel(p, g.kl, g.fl, 0.07, 0.07), kapsel(p, g.kr, g.fr, 0.07, 0.07), kapsel(p, g.becken, g.kl, 0.08, 0.08), kapsel(p, g.becken, g.kr, 0.08, 0.08));
  return p[1] < g.becken[1] - 0.02 && bein < arm ? [0.05, 0.05, 0.065] : f;       // tief gehaltene Ärmel bleiben Jacke
}

/** Vogelscheuche: Sackkopf, Hut, zerfranster Mantel an der Stange. atem 0..1 hebt die Brust */
export function scheuche(p, q) {
  const a = q.atem || 0, n = q.neig || 0; let d = kapsel(p, v(0, 0, 0), v(0, 1.75, 0), 0.030, 0.028);
  d = Math.min(d, kapsel(p, v(-0.78, 1.42, 0), v(0.78, 1.46, 0), 0.026, 0.024));
  const saum = 0.018 * Math.sin(Math.atan2(p[0], p[2]) * 13 + p[1] * 4) * klemme((1.2 - p[1]) * 1.6);
  let m = kapsel(p, v(0, 0.70, 0), v(0, 1.34, 0.01), 0.215, 0.165 + 0.022 * a, 0.72) + saum; m = Math.max(m, 0.62 + 0.05 * Math.sin(p[0] * 37) - p[1]);
  m = glatt(m, kapsel(p, v(-0.60, 1.42, 0), v(0.60, 1.45, 0), 0.088, 0.088) + 0.010 * Math.sin(p[0] * 24), 0.08);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) d = Math.min(d, kapsel(p, v(s * 0.66, 1.44, 0), v(s * (0.80 + 0.02 * (i % 3)), 1.44 + (i - 2.5) * 0.040, (i % 2 - 0.5) * 0.07), 0.008, 0.003)); // Strohhaende
  const o = [p[0] - 0.05 * n, p[1] - 1.66 + 0.03 * Math.abs(n), p[2] - 0.03], w = n * 0.35, x = o[0] * Math.cos(w) - o[1] * Math.sin(w), y = o[0] * Math.sin(w) + o[1] * Math.cos(w), k = [x, y, o[2]];
  let c = ei(k, v(0, 0, 0), [0.128, 0.155, 0.125]) + 0.005 * Math.sin(x * 60) * Math.sin(y * 48); c = glatt(c, kapsel(k, v(0, -0.15, 0), v(0, -0.21, 0), 0.055, 0.085), 0.03);
  let h = Math.max(Math.hypot(x, k[2]) - 0.265, Math.abs(y - 0.095 - 0.03 * Math.sin(x * 9)) - 0.010); h = glatt(h, kapsel(k, v(0, 0.10, 0), v(0.015, 0.25, -0.02), 0.125, 0.085), 0.03);
  return Math.min(d, glatt(m, Math.min(c, h), 0.02));
}
function farbeScheuche(p, q) {
  const n = q.neig || 0, o = [p[0] - 0.05 * n, p[1] - 1.66, p[2]]; const r = Math.hypot(o[0], o[2]);
  if (o[1] > 0.075 && r < 0.30) return [0.115, 0.075, 0.045];
  if (o[1] > -0.17 && r < 0.17) return [0.27, 0.205, 0.125];
  if (Math.abs(p[0]) > 0.64) return [0.50, 0.38, 0.15];
  return p[1] < 0.6 ? [0.16, 0.11, 0.07] : (q.farbe || [0.12, 0.10, 0.11]);
}

let MASKE;
/** Naeht der Vogelscheuche ihr Gesicht auf: ein Knopfauge, ein Kreuzstich, eine schiefe Mundnaht */
export function gesicht(f, neig = 0) {
  if (!MASKE) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let z = 7; const r = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++) { const l = ((i + j) % 2 ? 0.20 : 0.27) + r() * 0.09; x.fillStyle = `rgb(${l * 255 * 1.28 | 0},${l * 255 * 0.98 | 0},${l * 255 * 0.60 | 0})`; x.fillRect(i * 4, j * 4, 4, 4); }
    for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(18,10,5,.34)'); g.addColorStop(1, 'rgba(18,10,5,0)'); x.save(); x.translate(r() * 512, r() * 512); x.scale(20 + r() * 80, 20 + r() * 60); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
    const naht = (p, n, l, b) => { x.strokeStyle = '#120b07'; x.lineWidth = b; x.lineCap = 'round'; x.beginPath(); p.forEach(([a, e], i) => (i ? x.lineTo(a, e) : x.moveTo(a, e))); x.stroke(); for (let i = 0; i < n; i++) { const q = (i + 0.5) / n * (p.length - 1), k = Math.floor(q), a = p[k], e = p[k + 1], m = [a[0] + (e[0] - a[0]) * (q - k), a[1] + (e[1] - a[1]) * (q - k)], w = Math.atan2(e[1] - a[1], e[0] - a[0]) + 1.57 + (r() - 0.5) * 0.5; x.beginPath(); x.moveTo(m[0] - Math.cos(w) * l, m[1] - Math.sin(w) * l); x.lineTo(m[0] + Math.cos(w) * l, m[1] + Math.sin(w) * l); x.stroke(); } };
    naht([[262, 0], [270, 70], [255, 140], [266, 205]], 9, 13, 5); naht([[92, 306], [150, 352], [232, 366], [318, 350], [392, 296], [428, 236]], 13, 21, 8);
    x.fillStyle = '#050403'; x.beginPath(); x.arc(158, 206, 45, 0, 7); x.fill(); x.strokeStyle = '#2c2621'; x.lineWidth = 7; x.beginPath(); x.arc(158, 206, 37, 0, 7); x.stroke(); x.fillStyle = '#6b5a42'; for (const [a, e] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.arc(158 + a * 10, 206 + e * 10, 5, 0, 7); x.fill(); }
    x.strokeStyle = '#0d0805'; x.lineWidth = 13; for (const e of [-1, 1]) { x.beginPath(); x.moveTo(334, 204 - e * 36); x.lineTo(396, 204 + e * 36); x.stroke(); }
    x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(256, 256, 150, 256, 256, 256); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; MASKE = { geo: new THREE.SphereGeometry(1, 40, 30, 0.42, Math.PI - 0.84, 0.72, 1.70), mat: new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(1.9, 1.9, 1.9), transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }) };
  }
  const m = new THREE.Mesh(MASKE.geo, MASKE.mat); m.scale.set(0.1345, 0.1615, 0.1315); m.frustumCulled = false; m.receiveShadow = true; f.add(m); m.neigen = (n) => { m.position.set(0.05 * n, 1.66 - 0.03 * Math.abs(n), 0.03); m.rotation.z = -n * 0.35; }; m.neigen(neig); return m;
}

ARTEN.figur = { form: figur, farbe: farbeFigur, kasten: [[-0.62, -0.34, -0.52], [0.62, 1.98, 0.62]], stoff: { roughness: 0.8, vertexColors: true } };
ARTEN.scheuche = { form: scheuche, farbe: farbeScheuche, kasten: [[-0.92, -0.02, -0.34], [0.92, 2.02, 0.34]], stoff: { roughness: 0.95, vertexColors: true } };
export const neu = (stil, art, w = {}, zelle = 0.018) => new Mensch('figur', { stil, g: haltung(art, w), farbe: w.farbe }, zelle);
/** Kopie mit gleichem Netz: viele Figuren, einmal gerechnet */
export function kopie(f) { const m = new THREE.Mesh(f.geometry, f.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
export { Mensch };
