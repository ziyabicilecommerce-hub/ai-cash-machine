// Wickhaven – setzt Hafen, Inseln, Brücken und den Himmel zusammen.
import { Karte, lage, ry, rx, rz, mal, zufall, ton } from './teile.mjs';
import { HAFEN, ZONEN } from './plan.mjs';
import { bruecke, kristall as stein } from './bausteine.mjs';
import { hafen } from './hafen.mjs';
import * as Z1 from './zonen1.mjs';
import * as Z2 from './zonen2.mjs';

const BAU = { wiese: Z1.wiese, wald: Z1.wald, kristall: Z1.kristall, frost: Z2.frost, glut: Z2.glut, sterne: Z2.sterne };

export function baueWelt() {
  const k = new Karte();
  hafen(k);
  for (const z of ZONEN) {
    k.gruppe('Zone' + z.nr, () => k.in(lage(z.x, z.y, z.z, ry(z.w + Math.PI)), () => BAU[z.id](k, z)));
    const r = [Math.sin(z.w), Math.cos(z.w)], a = HAFEN.R - 2.5, b = Math.hypot(z.x, z.z) - z.R + (z.id === 'glut' ? -10 : 2.5);
    k.gruppe('Bruecken', () => k.gruppe('Bruecke' + z.nr, () => bruecke(k, [r[0] * a, HAFEN.y, r[1] * a], [r[0] * b, z.y, r[1] * b], { stil: z.stil, breite: 12 })));
  }
  k.gruppe('Ferne', () => { // Nebelmeer und Felsnadeln am Horizont
    const q = zufall(909), o = { fest: false, schatten: false };
    k.block([2000, 2, 2000], [0, -74, 0], '#1d1a3c', 'SmoothPlastic', { ...o, name: 'Nebel' });
    k.block([2000, 1, 2000], [0, -52, 0], '#3b3470', 'SmoothPlastic', { ...o, trans: 0.45, name: 'Nebel' });
    k.block([2000, 1, 2000], [0, -38, 0], '#5d4f9c', 'SmoothPlastic', { ...o, trans: 0.72, name: 'Nebel' });
    for (let i = 0; i < 22; i++) { const w = i / 22 * 6.283 + q.zw(-0.1, 0.1), d = q.zw(470, 640), h = q.zw(90, 200), x = Math.sin(w) * d, z = Math.cos(w) * d, f = q.aus(['#2f2a58', '#38316a', '#29254d']);
      k.in(lage(x, -70, z, ry(q() * 6)), () => { // Felsnadel: schiefe Brocken, nach oben schmaler
      let bx = 0, bz = 0; for (let s = 0; s < 5; s++) { const b = h * (0.42 - s * 0.075), hh = h * 0.27; k.block([b, hh, b * q.zw(0.75, 1)], [bx, h * (0.11 + s * 0.2), bz], ton(f, 0.85 + s * 0.09), 'Rock', { ...o, r: mal(ry(s * 0.7 + i), mal(rx(q.zw(-0.16, 0.16)), rz(q.zw(-0.16, 0.16)))) }); bx += q.zw(-0.05, 0.05) * h; bz += q.zw(-0.05, 0.05) * h; }
      k.keil([h * 0.1, h * 0.22, h * 0.11], [bx, h * 1.08, bz], ton(f, 1.25), 'Rock', { ...o, r: ry(i) }); }); }
  });
  return k;
}
