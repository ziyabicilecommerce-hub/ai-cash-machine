// Wickhaven – Kartenprüfung mit Klartext-Ausgabe: node pruefe.mjs
import { baueWelt } from './welt.mjs';
import { netz, zoneBei } from './pruefer.mjs';
import { verteile } from './lichter.mjs';
import { ZONEN } from './plan.mjs';

export function pruefe(k = baueWelt()) {
  const n = netz(k), L = verteile(k, n), sprung = n.lauf([L.start], true), fehler = [], info = { knoten: n.K.length, gehbar: L.gehbar.reduce((a, b) => a + b, 0), springbar: sprung.reduce((a, b) => a + b, 0) };
  const muss = (art, l, netzArt, name) => { for (const p of l || []) { const j = n.bei(...p.p, art === 'gross' ? 3 : 2); if (j < 0 || !netzArt[j]) fehler.push(`${name} ${p.zone ?? p.art ?? ''} bei ${p.p} nicht erreichbar (${j < 0 ? 'kein Boden' : 'kein Weg, Boden ' + n.K[j].y.toFixed(1)})`); } };
  muss('tor', k.punkte.tor, L.gehbar, 'Tor'); muss('platz', k.punkte.platz, L.gehbar, 'Platz'); muss('versteck', k.punkte.versteck, sprung, 'Versteck'); muss('gross', k.punkte.gross, sprung, 'Großes Licht');
  for (const a of k.punkte.abgabe) { let ok = 0; for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283, r = a.r - 1.5, j = n.bei(a.p[0] + Math.sin(w) * r, a.p[1] + 1, a.p[2] + Math.cos(w) * r, 1); if (j >= 0 && L.gehbar[j]) ok++; } if (ok < 18) fehler.push(`Abgabe ${a.zone}: nur ${ok}/24 Stellen begehbar`); }
  for (const z of ZONEN) if ((L.liste[z.nr] || []).length < 40) fehler.push(`Zone ${z.nr}: nur ${(L.liste[z.nr] || []).length} Lichter`);
  const heim = n.zurueck(L.start, true, sprung), fest = []; for (let i = 0; i < n.K.length; i++) if (sprung[i] && !heim[i]) fest.push(n.K[i]);
  const ecken = []; for (const f of fest) { const g = ecken.find((e) => Math.hypot(e.x - f.x, e.z - f.z) < 8 && Math.abs(e.y - f.y) < 8); if (g) g.n++; else ecken.push({ ...f, n: 1 }); }
  for (const e of ecken) fehler.push(`Sackgasse Zone ${zoneBei(e.x, e.z)} bei ${e.x},${e.y.toFixed(1)},${e.z} (${e.n} Felder)`);
  return { fehler, info, L, k };
}
if (process.argv[1]?.endsWith('pruefe.mjs')) { const t = Date.now(), r = pruefe(); console.log(r.info, Object.fromEntries(Object.entries(r.L.liste).map(([z, l]) => [z, l.length])), (Date.now() - t) + ' ms'); console.log(r.fehler.length ? r.fehler.slice(0, 40).join('\n') : 'Keine Fehler'); }
