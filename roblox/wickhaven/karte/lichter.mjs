// Wickhaven – verteilt die Sammel-Lichter auf geprüfte, erreichbare Stellen.
import { zufall } from './teile.mjs';
import { ZONEN } from './plan.mjs';
import { netz, zoneBei, feld } from './pruefer.mjs';

export const JE_ZONE = 52, IM_HAFEN = 18;

export function verteile(karte, n = netz(karte)) {
  const s = karte.punkte.start[0].p, start = n.bei(s[0], s[1], s[2], 3);
  if (start < 0) throw new Error('Startpunkt hat keinen Boden');
  const gehbar = n.lauf([start], false), q = zufall(77), nach = {};
  n.K.forEach((k, i) => { if (!gehbar[i] || k.frei < 8) return; const z = zoneBei(k.x, k.z); if (z < 0) return; (nach[z] ||= []).push(i); });
  const eben = (k) => { for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]]) { const l = n.an.get(feld(k.x + dx, k.z + dz)) || []; if (!l.some((j) => Math.abs(n.K[j].y - k.y) < 1.3)) return false; } return true; };
  const liste = {};
  for (const [z, kn] of Object.entries(nach)) {
    const soll = +z === 0 ? IM_HAFEN : JE_ZONE, aus = [], m = +z === 0 ? { x: 0, z: 0 } : ZONEN[z - 1], weitW = +z === 0 ? [24, 46] : [12, 999];
    for (let weit = 11; aus.length < soll && weit > 4; weit -= 0.5) for (let v = 0; v < 1500 && aus.length < soll; v++) {
      const k = n.K[kn[Math.floor(q() * kn.length)]], d = Math.hypot(k.x - m.x, k.z - m.z);
      if (d < weitW[0] || d > weitW[1] || !eben(k) || aus.some((a) => Math.hypot(a[0] - k.x, a[2] - k.z) < weit)) continue;
      aus.push([k.x, Math.round((k.y + 2.6) * 100) / 100, k.z]);
    }
    liste[z] = aus;
  }
  return { liste, gehbar, start, n };
}
