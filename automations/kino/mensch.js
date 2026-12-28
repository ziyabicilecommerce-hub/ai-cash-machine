// Der Mensch: aus weich verschmolzenen Formen berechnet (Distanzfeld) und als Netz ausgegeben. Eigene Figur, kein fremdes Modell.
import * as THREE from 'three';
import { klemme, misch } from './haut.js';

const v = (x, y, z) => [x, y, z];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const glatt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// Kegel-Kapsel von a nach b mit Radius r1 -> r2
function kapsel(p, a, b, r1, r2, flach = 1) {
  const pa = minus(p, a), ba = minus(b, a);
  const t = klemme((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2 || 1));
  return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t, (pa[2] - ba[2] * t) / flach) * Math.min(1, flach) - misch(r1, r2, t) * Math.min(1, flach);
}
function ei(p, m, r) {
  const d = minus(p, m), k = Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]);
  return k < 1e-4 ? -Math.min(...r) : (k - 1) * Math.min(...r) * misch(1, k, 0.35);
}
const dreh = (p, m, w) => { const c = Math.cos(w), s = Math.sin(w), x = p[0] - m[0], y = p[1] - m[1]; return [m[0] + x * c - y * s, m[1] + x * s + y * c, p[2]]; };

// Armgelenke: s = -1/1, a = 0 haengt, 1 = Hand offen neben dem Kopf
const SCH = 0.205;
function gelenke(s, a) {
  const schulter = v(s * SCH, 1.41, 0), w1 = misch(0.12, 0.62, a), w2 = misch(0.05, 2.86, a);
  const ell = v(schulter[0] + s * Math.sin(w1) * 0.29, schulter[1] - Math.cos(w1) * 0.29, misch(0.0, 0.13, a));
  const hand = v(ell[0] + s * Math.sin(w2) * 0.25, ell[1] - Math.cos(w2) * 0.25, misch(0.05, 0.20, a));
  const n = Math.hypot(...minus(hand, ell)), e = minus(hand, ell).map((x) => x / n);
  return { schulter, ell, hand, e, m: v(hand[0] + e[0] * 0.055, hand[1] + e[1] * 0.055, hand[2] + e[2] * 0.055) };
}
function finger(p, g, s, a) {
  const { m, e } = g; let k = ei(p, m, [0.040, 0.050, 0.022]); const quer = [-e[1], e[0], 0];
  for (let f = 0; f < 4; f++) {
    const o = (f - 1.5) * 0.0205, f1 = v(m[0] + quer[0] * o + e[0] * 0.035, m[1] + quer[1] * o + e[1] * 0.035, m[2]), sp = o * misch(0.4, 1.9, a), len = 0.072 - Math.abs(f - 1.4) * 0.008;
    k = glatt(k, kapsel(p, f1, v(f1[0] + e[0] * len + quer[0] * sp, f1[1] + e[1] * len + quer[1] * sp, m[2] + 0.004), 0.0098, 0.0076), 0.010);
  }
  const dq = -s; return glatt(k, kapsel(p, v(m[0] + quer[0] * 0.026 * dq, m[1] + quer[1] * 0.026 * dq, m[2]), v(m[0] + quer[0] * 0.066 * dq + e[0] * 0.036, m[1] + quer[1] * 0.066 * dq + e[1] * 0.036, m[2] + 0.008), 0.0115, 0.0088), 0.014);
}
function kopfForm(o) {                                        // Schaedel, Brauen, Augenhoehlen, Nase, Mund
  let c = ei(o, v(0, 1.690, -0.002), [0.075, 0.097, 0.094]);
  c = glatt(c, ei(o, v(0, 1.622, 0.026), [0.055, 0.066, 0.066]), 0.045);
  c = glatt(c, kapsel(o, v(-0.034, 1.692, 0.080), v(0.034, 1.692, 0.080), 0.012, 0.012), 0.022);
  for (const s of [-1, 1]) { c = -glatt(-c, ei(o, v(s * 0.031, 1.668, 0.100), [0.020, 0.013, 0.020]), 0.020); c = glatt(c, ei(o, v(s * 0.077, 1.655, -0.006), [0.011, 0.029, 0.018]), 0.012); }
  c = glatt(c, kapsel(o, v(0, 1.678, 0.086), v(0, 1.643, 0.101), 0.007, 0.0115), 0.016);
  return -glatt(-c, kapsel(o, v(-0.019, 1.606, 0.094), v(0.019, 1.606, 0.094), 0.0035, 0.0035), 0.010);
}
const haarForm = (o) => Math.max(ei(o, v(0, 1.714, -0.014), [0.088, 0.094, 0.103]) + 0.006 * Math.sin(o[0] * 120 + o[2] * 50) * Math.sin(o[2] * 90 + o[1] * 60), o[2] - 0.052 - (o[1] - 1.735) * 0.55, 1.625 - o[1] - o[2] * 0.4);

/** Der Erzaehler im Kapuzenpulli. pose: { arm, arm2: 0..1 (rechte/linke Hand heben), kopf: Neigung } */
export function erzaehler(p, q) {
  const hals = v(0, 1.50, 0);
  let d = kapsel(p, v(0, 1.00, 0), v(0, 1.34, -0.005), 0.168, 0.186, 0.70);
  d = glatt(d, kapsel(p, v(-SCH + 0.02, 1.405, -0.01), v(SCH - 0.02, 1.405, -0.01), 0.078, 0.078), 0.11);
  d = glatt(d, kapsel(p, v(-0.055, 1.475, -0.045), v(0.055, 1.475, -0.045), 0.074, 0.074), 0.05);              // Kapuze im Nacken
  for (const s of [-1, 1]) d = glatt(d, kapsel(p, v(s * 0.085, 1.485, -0.02), v(s * 0.028, 1.405, 0.105), 0.030, 0.020), 0.030);
  d += 0.0055 * Math.sin(p[1] * 44 + Math.sin(p[0] * 13) * 2.4) * klemme((1.32 - p[1]) * 3) + 0.004 * Math.sin(p[0] * 60 + p[1] * 25);
  d = glatt(d, kapsel(p, v(0, 0.95, 0), v(0, 0.90, 0), 0.150, 0.146, 0.70), 0.03);
  for (const s of [-1, 1]) {
    d = glatt(d, kapsel(p, v(s * 0.088, 0.90, 0), v(s * 0.10, 0.50, 0.01), 0.092, 0.072), 0.03);
    d = glatt(d, kapsel(p, v(s * 0.10, 0.50, 0.01), v(s * 0.105, 0.09, -0.01), 0.070, 0.066), 0.03);
    d = glatt(d, kapsel(p, v(s * 0.105, 0.045, -0.03), v(s * 0.115, 0.04, 0.14), 0.050, 0.044), 0.03);
    if (s * p[0] < -0.05) continue;
    const a = (s < 0 ? q.arm : q.arm2) || 0, g = gelenke(s, a);
    let k = glatt(kapsel(p, g.schulter, g.ell, 0.080, 0.066), kapsel(p, g.ell, g.hand, 0.066, 0.052), 0.03) + 0.005 * Math.sin((p[0] * 0.8 + p[1]) * 70);
    k = glatt(k, kapsel(p, g.hand, v(g.hand[0] + g.e[0] * 0.012, g.hand[1] + g.e[1] * 0.012, g.hand[2]), 0.046, 0.044), 0.008);
    d = glatt(d, glatt(k, finger(p, g, s, a), 0.012), 0.035);
  }
  if (p[1] > 1.40) { const o = dreh(p, hals, q.kopf || 0); d = glatt(d, kapsel(o, v(0, 1.44, -0.005), v(0, 1.60, 0.0), 0.056, 0.052), 0.018); d = glatt(d, Math.min(kopfForm(o), haarForm(o)), 0.016); }
  return d;
}
function farbeErzaehler(p, q) {
  const o = dreh(p, v(0, 1.50, 0), q.kopf || 0), kopf = kopfForm(o), haar = haarForm(o);
  if (p[1] > 1.47 && Math.min(kopf, haar) < 0.012) return haar < kopf ? [0.045, 0.032, 0.025] : [0.62, 0.42, 0.32];
  if (p[1] > 1.45 && p[1] < 1.6 && Math.hypot(p[0], p[2]) < 0.062) return [0.55, 0.37, 0.28];
  for (const s of [-1, 1]) { const g = gelenke(s, (s < 0 ? q.arm : q.arm2) || 0); if (Math.hypot(...minus(p, v(g.m[0] + g.e[0] * 0.03, g.m[1] + g.e[1] * 0.03, g.m[2]))) < 0.098) return [0.62, 0.42, 0.32]; }
  return p[1] < 0.88 ? [0.045, 0.055, 0.085] : p[1] < 0.1 ? [0.3, 0.3, 0.3] : [0.13, 0.17, 0.20];
}

/** Der Lichtsammler: ein gebeugter Umhang ohne Gesicht. In ihm haengen die Lichter, die er ausgemacht hat. */
export const LICHTER = [[-0.10, 1.63], [0.09, 1.55], [-0.02, 1.42], [0.15, 1.36], [-0.15, 1.32], [0.05, 1.22], [-0.09, 1.10], [0.16, 1.08], [0.01, 0.96], [-0.17, 0.90], [0.10, 0.80], [-0.03, 1.80]];
const wirbel = (p) => Math.atan2(p[0], p[2] + 0.02);
export function sammler(p, q) {
  const n = q.neig || 0, z = 0.10 + n * 0.12, y = 2.02 - n * 0.16, w = wirbel(p), tief = klemme((1.75 - p[1]) * 0.75);
  let d = kapsel(p, v(0, 0.10, -0.05), v(0, 1.45, -0.02), 0.40, 0.235, 0.80);
  d = glatt(d, kapsel(p, v(-0.20, 1.55, -0.02), v(0.20, 1.60, -0.02), 0.13, 0.12), 0.20);                       // schiefe Schultern
  d = glatt(d, kapsel(p, v(0, 1.62, -0.03), v(0.03 * n, y - 0.06, z), 0.13, 0.115), 0.14);
  d = glatt(d, ei(p, v(0.03 * n, y, z), [0.135, 0.205, 0.155]), 0.09);
  d = glatt(d, kapsel(p, v(0.02 * n, y + 0.12, z - 0.05), v(-0.03, y + 0.26, z - 0.20), 0.055, 0.012), 0.10);   // schlaffe Spitze der Kapuze
  d += (0.017 * Math.sin(w * 11 + Math.sin(p[1] * 3.1) * 1.6) + 0.009 * Math.sin(w * 23 + p[1] * 5)) * tief;
  return -glatt(-d, ei(p, v(0.03 * n, y - 0.02, z + 0.155), [0.088, 0.150, 0.125]), 0.035);                      // leeres Dunkel statt Gesicht
}
/** Vier lange Finger, die sich ueber eine Schulter legen: griff 0..1 */
export function griff(p, q) {
  let d = 9; const g = q.griff;
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.034, l = [0.10, 0.128, 0.122, 0.095][i] * misch(0.35, 1, g), a = v(x, 0, -0.10), b = v(x * 1.15, 0.036, -0.045 + 0.05 * g), c = v(x * 1.3, 0.036 - l * 0.42, 0.012 + 0.05 * g), e = v(x * 1.35, 0.036 - l * 1.25, 0.022 + 0.045 * g);
    d = Math.min(d, glatt(glatt(kapsel(p, a, b, 0.0135, 0.0125), kapsel(p, b, c, 0.0125, 0.0105), 0.008), kapsel(p, c, e, 0.0108, 0.0048), 0.006)); }
  return glatt(d, ei(p, v(0, -0.012, -0.12), [0.062, 0.026, 0.05]), 0.02);
}

// Netz aus dem Distanzfeld (Surface Nets): glatt, ohne sichtbare Kanten zwischen den Koerperteilen
export function netz(abstand, q, zelle, kasten, farbe) {
  const [a, b] = kasten, n = a.map((x, i) => Math.ceil((b[i] - x) / zelle) + 1), [nx, ny, nz] = n;
  const f = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z), grob = 4;
  for (let z = 0; z < nz; z += grob) for (let y = 0; y < ny; y += grob) for (let x = 0; x < nx; x += grob) {  // leere Bloecke ueberspringen
    const m = abstand([a[0] + (x + 1.5) * zelle, a[1] + (y + 1.5) * zelle, a[2] + (z + 1.5) * zelle], q), leer = Math.abs(m) > zelle * 5.5;
    for (let k = z; k < Math.min(nz, z + grob); k++) for (let j = y; j < Math.min(ny, y + grob); j++) for (let i = x; i < Math.min(nx, x + grob); i++)
      f[id(i, j, k)] = leer ? m : abstand([a[0] + i * zelle, a[1] + j * zelle, a[2] + k * zelle], q);
  }
  const punkte = [], nummer = new Int32Array(nx * ny * nz).fill(-1), flaechen = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let s = [0, 0, 0], c = 0, maske = 0; const g = [];
    for (let i = 0; i < 8; i++) { const w = f[id(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; g.push(w); if (w < 0) maske |= 1 << i; }
    if (maske === 0 || maske === 255) continue;
    for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) { const j = i | bit; if (j === i || (g[i] < 0) === (g[j] < 0)) continue;
      const t = g[i] / (g[i] - g[j]); s[0] += misch(i & 1, j & 1, t); s[1] += misch((i >> 1) & 1, (j >> 1) & 1, t); s[2] += misch(i >> 2, j >> 2, t); c++; }
    nummer[id(x, y, z)] = punkte.length / 3;
    punkte.push(a[0] + (x + s[0] / c) * zelle, a[1] + (y + s[1] / c) * zelle, a[2] + (z + s[2] / c) * zelle);
  }
  const eins = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = id(x, y, z);
    for (let k = 0; k < 3; k++) { if ((f[i] < 0) === (f[i + eins[k]] < 0)) continue;
      const u = eins[(k + 1) % 3], w = eins[(k + 2) % 3], e = [nummer[i], nummer[i - u], nummer[i - u - w], nummer[i - w]];
      if (e.includes(-1)) continue;
      if (f[i] < 0) flaechen.push(e[0], e[1], e[2], e[0], e[2], e[3]); else flaechen.push(e[0], e[2], e[1], e[0], e[3], e[2]); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(punkte, 3)); geo.setIndex(flaechen); geo.computeVertexNormals();
  if (farbe) { const c = new Float32Array(punkte.length); for (let i = 0; i < punkte.length; i += 3) c.set(farbe([punkte[i], punkte[i + 1], punkte[i + 2]], q), i); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  return geo;
}

export { v, minus, glatt, kapsel, ei };
export const ARTEN = {
  erzaehler: { form: erzaehler, farbe: farbeErzaehler, kasten: [[-0.60, -0.02, -0.26], [0.60, 1.90, 0.32]], stoff: { roughness: 0.82, vertexColors: true } },
  sammler: { form: sammler, kasten: [[-0.52, -0.02, -0.48], [0.52, 2.38, 0.50]], stoff: { roughness: 0.62, color: 0x0b0c10 } },
  griff: { form: griff, kasten: [[-0.10, -0.16, -0.19], [0.10, 0.07, 0.13]], stoff: { roughness: 0.45, color: 0x8b8f88 } },
};
// Figur mit Pose-Speicher: neu berechnet wird nur, wenn sich die Haltung sichtbar aendert
export class Mensch extends THREE.Mesh {
  constructor(art, pose, zelle) {
    const a = ARTEN[art]; super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ metalness: 0, ...a.stoff }));
    this.art = a; this.zelle = zelle; this.castShadow = this.receiveShadow = true; this.frustumCulled = false; this.pose(pose);
    if (art === 'sammler') {                                  // jedes Licht ein winziges Fenster im Stoff
      this.funken = LICHTER.map(([x, y], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.030 + (i % 3) * 0.006, 0.040 + (i % 2) * 0.008), new THREE.MeshBasicMaterial({ color: 0 })); this.add(m); return { m, x, y }; });
      this.schein = new THREE.PointLight(0xffa050, 0, 2.2, 1.8); this.schein.position.set(0.1, 1.1, 0.95); this.add(this.schein); this.leuchten(0, 0);
    }
  }
  pose(q) {
    const s = JSON.stringify(q, (k, x) => (typeof x === 'number' ? Math.round(x * 300) / 300 : x));
    if (s === this.stand) return; this.stand = s; this.q = q; this.geometry.dispose(); this.geometry = netz(this.art.form, q, this.zelle, this.art.kasten, this.art.farbe);
  }
  leuchten(n, t) {                                            // n Lichter an, leicht flackernd
    this.funken.forEach((f, i) => { const w = klemme(n - i) * (0.8 + 0.2 * Math.sin(t * (7 + i) + i * 2)); let z = 0.6; while (z > 0 && sammler([f.x, f.y, z], this.q) > 0.004) z -= 0.006;
      f.m.position.set(f.x, f.y, z + 0.012); f.m.visible = w > 0.01; f.m.material.color.setRGB(5.2 * w, 2.5 * w, 0.8 * w); });
    this.schein.intensity = 0.030 * n;
  }
}
