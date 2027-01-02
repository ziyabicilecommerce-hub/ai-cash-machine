// Wickhaven – läuft die Karte ab: Wo kann man stehen, was ist erreichbar, wo steckt man fest?
// Raster 1 Stud. Pro Feld werden alle festen Teile senkrecht geschnitten.
import { HAFEN, ZONEN, LAVA } from './plan.mjs';

const HALB = 330, N = HALB * 2 + 1, KOPF = 5.2;
export const feld = (x, z) => (Math.round(z) + HALB) * N + Math.round(x) + HALB;
const ort = (f) => [f % N - HALB, Math.floor(f / N) - HALB];

/** Schnitt der Senkrechten durch (x,z) mit einem Teil: [unten, oben] oder null. */
export function schnitt(t, x, z) {
  const { p, r } = t.l, [sx, sy, sz] = t.g, dx = x - p[0], dz = z - p[2];
  const o = [r[0] * dx + r[6] * dz, r[1] * dx + r[7] * dz, r[2] * dx + r[8] * dz], d = [r[3], r[4], r[5]];
  let a = -1e9, b = 1e9;
  const halb = (n, c) => { const nd = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], no = c - (n[0] * o[0] + n[1] * o[1] + n[2] * o[2]); if (Math.abs(nd) < 1e-9) { if (no < 0) a = 1e9; } else if (nd > 0) b = Math.min(b, no / nd); else a = Math.max(a, no / nd); };
  const rund = (i, j, R) => { const A = d[i] * d[i] + d[j] * d[j], B = o[i] * d[i] + o[j] * d[j], C = o[i] * o[i] + o[j] * o[j] - R * R; if (A < 1e-9) { if (C > 0) a = 1e9; return; } const q = B * B - A * C; if (q < 0) { a = 1e9; return; } const w = Math.sqrt(q); a = Math.max(a, (-B - w) / A); b = Math.min(b, (-B + w) / A); };
  if (t.art === 'Ball') { const R = sx / 2, B = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], C = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - R * R, q = B * B - C; if (q < 0) return null; a = -B - Math.sqrt(q); b = -B + Math.sqrt(q); }
  else if (t.art === 'Cylinder') { halb([1, 0, 0], sx / 2); halb([-1, 0, 0], sx / 2); rund(1, 2, sy / 2); }
  else { halb([1, 0, 0], sx / 2); halb([-1, 0, 0], sx / 2); halb([0, -1, 0], sy / 2); halb([0, 0, 1], sz / 2);
    if (t.art === 'Wedge') { const l = Math.hypot(sy, sz); halb([0, sz / l, -sy / l], 0); } else { halb([0, 1, 0], sy / 2); halb([0, 0, -1], sz / 2); } }
  return a < b ? [p[1] + a, p[1] + b] : null;
}

export function raster(karte) {
  const sp = new Map();
  for (const t of karte.teile) {
    if (!t.fest) continue;
    const { p, r } = t.l, g = t.g, hx = (Math.abs(r[0]) * g[0] + Math.abs(r[1]) * g[1] + Math.abs(r[2]) * g[2]) / 2, hz = (Math.abs(r[6]) * g[0] + Math.abs(r[7]) * g[1] + Math.abs(r[8]) * g[2]) / 2;
    for (let z = Math.max(-HALB, Math.floor(p[2] - hz)); z <= Math.min(HALB, Math.ceil(p[2] + hz)); z++) for (let x = Math.max(-HALB, Math.floor(p[0] - hx)); x <= Math.min(HALB, Math.ceil(p[0] + hx)); x++) {
      const s = schnitt(t, x, z); if (!s) continue; const f = feld(x, z); let l = sp.get(f); if (!l) sp.set(f, l = []); l.push(s); }
  }
  // Standflächen: Oberkanten mit genug Platz darüber
  const stand = new Map();
  for (const [f, l] of sp) { l.sort((a, b) => a[0] - b[0]); const m = []; for (const s of l) { const u = m[m.length - 1]; if (u && s[0] <= u[1] + 0.05) u[1] = Math.max(u[1], s[1]); else m.push(s.slice()); }
    const o = []; for (let i = 0; i < m.length; i++) { const frei = (m[i + 1]?.[0] ?? 1e9) - m[i][1]; if (frei >= KOPF) o.push({ y: m[i][1], frei }); } if (o.length) stand.set(f, o); }
  return { sp, stand };
}

const lavaHoehe = (x, z) => { const q = ZONEN[LAVA.zone - 1]; return Math.hypot(x - q.x, z - q.z) < q.R + 4 ? q.y + LAVA.ueber : -1e9; };

/** Knoten = Standflächen; Kanten = gehen (≤ 2,2 hoch) oder springen (≤ 6 hoch, ≤ 7 weit). */
export function netz(karte) {
  const { stand } = raster(karte), id = new Map(), K = [];
  for (const [f, l] of stand) { const [x, z] = ort(f), lv = lavaHoehe(x, z); l.forEach((s, i) => { if (s.y < lv) return; id.set(f + ':' + i, K.length); K.push({ f, x, z, y: s.y, frei: s.frei }); }); }
  const nach = (f) => { const l = stand.get(f); if (!l) return []; return l.map((_, i) => id.get(f + ':' + i)).filter((v) => v !== undefined); };
  const an = new Map(); for (const [f] of stand) an.set(f, nach(f));
  const geh = [[1, 0], [-1, 0], [0, 1], [0, -1]], spr = []; for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z); if (d > 0 && d <= 7.1) spr.push([x, z, d]); }
  const kanten = (i, springen) => { const a = K[i], o = [];
    for (const [dx, dz] of geh) for (const j of an.get(feld(a.x + dx, a.z + dz)) || []) { const dy = K[j].y - a.y; if (dy <= 2.2 && dy >= -60 && a.y + KOPF - 0.2 <= K[j].y + K[j].frei && K[j].y + KOPF <= a.y + a.frei + Math.max(0, dy) + 0.2) o.push(j); }
    if (springen) for (const [dx, dz, d] of spr) for (const j of an.get(feld(a.x + dx, a.z + dz)) || []) { const dy = K[j].y - a.y; if (dy <= 6 && dy > -30 && d <= (dy > 4 ? 5 : dy > 2 ? 6 : 7.1)) o.push(j); }
    return o; };
  const lauf = (starts, springen) => { const da = new Uint8Array(K.length), q = [...starts]; for (const s of q) da[s] = 1; for (let n = 0; n < q.length; n++) for (const j of kanten(q[n], springen)) if (!da[j]) { da[j] = 1; q.push(j); } return da; };
  const bei = (x, y, z, r = 2, h = 6) => { let b = -1, bd = 1e9; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (const j of an.get(feld(x + dx, z + dz)) || []) { const dy = y - K[j].y, d = Math.hypot(dx, dz) + Math.abs(dy) * 0.5; if (dy > -1.5 && dy < h && d < bd) { bd = d; b = j; } } return b; };
  const zurueck = (ziel, springen, nur) => { const re = new Map(); for (let i = 0; i < K.length; i++) if (nur[i]) for (const j of kanten(i, springen)) { let l = re.get(j); if (!l) re.set(j, l = []); l.push(i); } const da = new Uint8Array(K.length), q = [ziel]; da[ziel] = 1; for (let n = 0; n < q.length; n++) for (const i of re.get(q[n]) || []) if (!da[i]) { da[i] = 1; q.push(i); } return da; };
  return { K, an, lauf, bei, zurueck };
}

/** Zone an einem Punkt: 0 = Hafen, 1–6 = Insel, -1 = Brücke. */
export const zoneBei = (x, z) => { if (Math.hypot(x, z) < HAFEN.R + 4) return 0; for (const q of ZONEN) if (Math.hypot(x - q.x, z - q.z) < q.R + 4) return q.nr; return -1; };
