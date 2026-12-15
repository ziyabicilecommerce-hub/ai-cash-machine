// Kiez-Kart – Fahrphysik, Strecke, Items und Bots ohne Grafik (auch in Node testbar).
// Arcade-Physik: Kart fährt automatisch Gas, Lenken, Driften lädt einen Mini-Turbo, Gras bremst.
export const RUNDEN = 3;
export const PROBEN = 600;              // Punkte auf der Mittellinie (gleichmäßig verteilt)
export const MAX = 30, MAX_GRAS = 13, MAX_TURBO = 43;
export const KART_RADIUS = 1.6;

// ---------- Strecke ----------
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

export function streckeBauen(def) {
  const p = def.punkte, n = p.length, dicht = [];
  for (let i = 0; i < n; i++) for (let s = 0; s < 24; s++) dicht.push(catmull(p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n], s / 24));
  const kum = [0];
  for (let i = 1; i <= dicht.length; i++) { const a = dicht[i - 1], b = dicht[i % dicht.length]; kum.push(kum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const laenge = kum[kum.length - 1];
  const punkte = []; let j = 0;
  for (let i = 0; i < PROBEN; i++) {
    const ziel = (i / PROBEN) * laenge;
    while (kum[j + 1] < ziel) j++;
    const a = dicht[j], b = dicht[(j + 1) % dicht.length], t = (ziel - kum[j]) / (kum[j + 1] - kum[j] || 1);
    punkte.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t });
  }
  punkte.forEach((q, i) => {
    const v = punkte[(i + 1) % PROBEN], h = punkte[(i - 1 + PROBEN) % PROBEN];
    const dx = v.x - h.x, dz = v.z - h.z, l = Math.hypot(dx, dz) || 1;
    Object.assign(q, { tx: dx / l, tz: dz / l, nx: dz / l, nz: -dx / l });   // n = rechte Seite in Fahrtrichtung
  });
  const strecke = { def, punkte, laenge, breite: def.breite, schritt: laenge / PROBEN };
  strecke.naechster = (x, z, hinweis) => naechster(strecke, x, z, hinweis);
  return strecke;
}

// Nächster Punkt der Mittellinie; mit Hinweis wird nur in der Nähe gesucht (schnell)
export function naechster(strecke, x, z, hinweis) {
  const P = strecke.punkte; let best = 0, bd = Infinity;
  const pruefen = (i) => { const q = P[i], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = i; } };
  if (Number.isInteger(hinweis)) for (let k = -40; k <= 40; k++) pruefen((hinweis + k + PROBEN) % PROBEN);
  else for (let i = 0; i < PROBEN; i++) pruefen(i);
  const q = P[best];
  return { i: best, abstand: Math.sqrt(bd), seite: (x - q.x) * q.nx + (z - q.z) * q.nz };
}

// ---------- Kart ----------
export function neuerKart({ id, name, avatar, farbe, bot = false, staerke = 0.8 }) {
  return { id, name, avatar, farbe, bot, staerke, x: 0, z: 0, w: 0, v: 0, drift: 0, ladung: 0, turbo: 0, dreh: 0, blase: 0,
    item: null, runde: 0, idx: 0, letzterIdx: 0, fertig: false, zeit: null, gras: false };
}

export function startAufstellen(karts, strecke) {
  karts.forEach((k, j) => {
    const i = (PROBEN - 5 - Math.floor(j / 2) * 5) % PROBEN, q = strecke.punkte[i], seite = j % 2 ? 3.6 : -3.6;
    Object.assign(k, { x: q.x + q.nx * seite, z: q.z + q.nz * seite, w: Math.atan2(q.tx, q.tz), v: 0, idx: i, letzterIdx: i, runde: 0, fertig: false, zeit: null, item: null, turbo: 0, dreh: 0, blase: 0, drift: 0, ladung: 0 });
  });
}

export const fortschritt = (k) => k.runde * PROBEN + k.idx;

// eingabe: { lenk: -1..1, drift: bool }. Gibt Ereignisse zurück (z. B. 'miniturbo', 'runde', 'ziel').
export function kartSchritt(k, eingabe, dt, strecke, uhr = 0) {
  const ereignisse = [];
  if (k.fertig) { k.v *= Math.pow(0.4, dt); bewegen(k, dt); return ereignisse; }
  k.turbo = Math.max(0, k.turbo - dt); k.blase = Math.max(0, k.blase - dt);
  const pos = naechster(strecke, k.x, k.z, k.idx);
  const rand = strecke.breite / 2;
  k.gras = Math.abs(pos.seite) > rand;
  if (k.dreh > 0) {
    k.dreh = Math.max(0, k.dreh - dt); k.w += 11 * dt; k.v *= Math.pow(0.25, dt); k.drift = 0; k.ladung = 0;
  } else {
    const ziel = k.turbo > 0 ? MAX_TURBO : k.gras ? MAX_GRAS : MAX;
    k.v += (ziel - k.v) * Math.min(1, dt * (k.v > ziel ? 3 : 1.15));
    const lenk = Math.max(-1, Math.min(1, eingabe.lenk || 0));
    if (eingabe.drift && !k.drift && lenk && k.v > 14) k.drift = Math.sign(lenk);
    if (!eingabe.drift && k.drift) {
      if (k.ladung > 1.6) { k.turbo = Math.max(k.turbo, 1.3); ereignisse.push('superturbo'); }
      else if (k.ladung > 0.75) { k.turbo = Math.max(k.turbo, 0.8); ereignisse.push('miniturbo'); }
      k.drift = 0; k.ladung = 0;
    }
    const griff = Math.min(1, k.v / 12);
    let drehrate = lenk * 1.9 * griff;
    if (k.drift) { drehrate = (k.drift * 1.25 + lenk * 0.75) * griff; k.ladung += dt * (Math.sign(lenk) === k.drift ? 1.25 : 0.6); }
    k.w -= drehrate * dt;   // positive Lenkung = nach rechts
  }
  bewegen(k, dt);
  // Leitplanke: zu weit draußen → zurückschieben und abbremsen
  const danach = naechster(strecke, k.x, k.z, pos.i);
  const wand = rand + 7;
  if (Math.abs(danach.seite) > wand) {
    const q = strecke.punkte[danach.i], zu = Math.abs(danach.seite) - wand, s = Math.sign(danach.seite);
    k.x -= q.nx * s * zu; k.z -= q.nz * s * zu; k.v *= 0.82;
  }
  k.letzterIdx = k.idx; k.idx = danach.i;
  if (k.letzterIdx > PROBEN * 0.75 && k.idx < PROBEN * 0.25) { k.runde++; ereignisse.push('runde'); }
  else if (k.letzterIdx < PROBEN * 0.25 && k.idx > PROBEN * 0.75) k.runde--;
  if (k.runde > RUNDEN && !k.fertig) { k.fertig = true; k.zeit = uhr; k.item = null; ereignisse.push('ziel'); }
  return ereignisse;
}

function bewegen(k, dt) { k.x += Math.sin(k.w) * k.v * dt; k.z += Math.cos(k.w) * k.v * dt; }

// Karts schubsen sich gegenseitig weg (nur der eigene Kart wird bewegt)
export function schubsen(k, andere) {
  for (const o of andere) {
    if (o === k) continue;
    const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz), min = KART_RADIUS * 2;
    if (d > 0 && d < min) { const f = (min - d) / d; k.x += dx * f * 0.6; k.z += dz * f * 0.6; k.v *= 0.97; }
  }
}

export function drehen(k) {
  if (k.blase > 0) { k.blase = 0; return false; }   // die Blase fängt einen Treffer ab
  if (k.dreh > 0 || k.fertig) return false;
  k.dreh = 1.15; return true;
}

// ---------- Items ----------
export function boxenBauen(strecke) {
  const boxen = [];
  for (const anteil of [0.28, 0.62, 0.88]) {
    const q = strecke.punkte[Math.floor(PROBEN * anteil)];
    for (const s of [-5.4, -1.8, 1.8, 5.4]) boxen.push({ x: q.x + q.nx * s, z: q.z + q.nz * s, wiederDa: 0 });
  }
  return boxen;
}

// Hinten liegende Karts bekommen öfter Turbo/Bomben, vorne eher Öl und Blase
export function itemZiehen(platz, anzahl, rnd = Math.random) {
  const hinten = anzahl > 1 ? platz / (anzahl - 1) : 0;
  const gewichte = { turbo: 1 + 2.5 * hinten, bombe: 1 + 1.5 * hinten, oel: 2 - hinten, blase: 1.2 - 0.6 * hinten };
  let r = rnd() * Object.values(gewichte).reduce((a, b) => a + b, 0);
  for (const [item, g] of Object.entries(gewichte)) { if ((r -= g) <= 0) return item; }
  return 'turbo';
}

export function boxenPruefen(k, boxen, uhr, platz, anzahl, rnd = Math.random) {
  for (const b of boxen) {
    if (uhr < b.wiederDa || Math.hypot(k.x - b.x, k.z - b.z) > 2.6) continue;
    b.wiederDa = uhr + 4;
    if (!k.item && !k.fertig) { k.item = itemZiehen(platz, anzahl, rnd); return k.item; }
  }
  return null;
}

// Item einsetzen: Turbo/Blase wirken sofort, Öl und Bombe werden zu Objekten auf der Strecke
export function itemBenutzen(k) {
  const item = k.item; if (!item || k.dreh > 0) return null;
  k.item = null;
  if (item === 'turbo') { k.turbo = Math.max(k.turbo, 1.6); return { art: 'turbo' }; }
  if (item === 'blase') { k.blase = 8; return { art: 'blase' }; }
  if (item === 'oel') return { art: 'oel', x: k.x - Math.sin(k.w) * 3.4, z: k.z - Math.cos(k.w) * 3.4, leben: 25 };
  return { art: 'bombe', x: k.x + Math.sin(k.w) * 3, z: k.z + Math.cos(k.w) * 3, w: k.w, v: Math.max(k.v, MAX) + 26, leben: 2.4 };
}

export function objektSchritt(o, dt) {
  o.leben -= dt;
  if (o.art === 'bombe') { o.x += Math.sin(o.w) * o.v * dt; o.z += Math.cos(o.w) * o.v * dt; }
  return o.leben > 0;
}

export const trifft = (o, k) => Math.hypot(o.x - k.x, o.z - k.z) < (o.art === 'bombe' ? 2.3 : 2.1);

// ---------- Rangliste ----------
export function rangliste(karts) {
  return [...karts].sort((a, b) => (a.fertig && b.fertig ? a.zeit - b.zeit : a.fertig ? -1 : b.fertig ? 1 : fortschritt(b) - fortschritt(a)));
}

// ---------- Bots ----------
export function botEingabe(k, strecke, karts, rnd = Math.random) {
  const P = strecke.punkte;
  const vor = Math.round(7 + k.v * 0.22);
  const q = P[(k.idx + vor) % PROBEN];
  const versatz = ((k.id.charCodeAt(k.id.length - 1) % 5) - 2) * 1.6;
  const zx = q.x + q.nx * versatz, zz = q.z + q.nz * versatz;
  let diff = Math.atan2(zx - k.x, zz - k.z) - k.w;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const lenk = Math.max(-1, Math.min(1, -diff * 2.4)) * (0.85 + 0.15 * k.staerke);
  // vor scharfen Kurven driften
  const weiter = P[(k.idx + 40) % PROBEN], jetzt = P[k.idx];
  const kurve = Math.abs(Math.atan2(jetzt.tx * weiter.tz - jetzt.tz * weiter.tx, jetzt.tx * weiter.tx + jetzt.tz * weiter.tz));
  const drift = k.staerke > 0.5 && kurve > 0.7 && Math.abs(lenk) > 0.35;
  let item = false;
  if (k.item === 'turbo' || k.item === 'blase') item = kurve < 0.3;
  else if (k.item === 'oel') item = karts.some((o) => o !== k && fortschritt(k) - fortschritt(o) > 0 && fortschritt(k) - fortschritt(o) < 25);
  else if (k.item === 'bombe') item = karts.some((o) => o !== k && fortschritt(o) - fortschritt(k) > 3 && fortschritt(o) - fortschritt(k) < 30);
  if (item && rnd() < 0.5) item = false;   // nicht sofort – wirkt menschlicher
  return { lenk, drift, item };
}
