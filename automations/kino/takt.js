// Takt: Woerter als Zeitmarken, dazu kleine Bewegungs-Helfer.
import * as THREE from 'three';
import { zufall, weich, misch, klemme, traege } from './haut.js';

const rein = (w) => w.toLowerCase().replace(/[^a-zäöüß]/g, '');
/** wo('hand', 2) = Zeiten des zweiten "Hand"; -1 = das letzte */
export function marker(worte) {
  return (wort, n = 1) => { const t = worte.filter((x) => rein(x[0]) === wort), w = n < 0 ? t[t.length + n] : t[n - 1]; if (!w) throw new Error(`Wort fehlt: ${wort} (${n})`); return { an: w[1], aus: w[2] }; };
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const wackel = (t, s) => (Math.sin(t * 1.7 + s) + Math.sin(t * 2.9 + s * 2.3) * 0.6 + Math.sin(t * 5.3 + s * 4.1) * 0.25) / 1.85;
export const flacker = (t, s, hart = 0.5) => { const r = zufall(Math.floor(t * 24) * 131 + s * 977)(); return r < hart ? 0.25 + r : 1; };
export const zwischen = (a, b, t) => klemme((t - a) / (b - a));
export const stoss = (z, t, tempo = 9) => (t < z ? 0 : Math.exp(-(t - z) * tempo));
export { weich, misch, klemme, traege, zufall };

export function kamera(b, h) {
  const k = new THREE.PerspectiveCamera(40, b / h, 0.05, 400);
  k.steh = (p, z, fov, roll = 0) => { k.position.set(...p); k.up.set(Math.sin(roll), Math.cos(roll), 0); k.lookAt(...z); k.fov = fov; k.updateProjectionMatrix(); };
  return k;
}
