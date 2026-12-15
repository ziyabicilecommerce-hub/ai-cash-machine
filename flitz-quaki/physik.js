// Flitz & Quaki – Physik ohne Grafik (auch in Node testbar). Einheiten: Kacheln, Sekunden; y wächst nach unten.
import { HOEHE, schwierigkeit, BOSS_GROESSE } from './level.js?v=7';

export const G = 52, SPRUNG = 19.5, LAUF = 8.2, BESCHL = 60, BREMS = 48, MAX_FALL = 24, STAMPF = 13;
const FEST = new Set(['#', 'B', 'G', 'X', 'K']);

export function welt(level) {
  return { level, kacheln: level.kacheln.map((r) => [...r]), gegner: level.gegner.map((g, i) => gegnerNeu(g, i, level)),
    muenzen: level.muenzen.map((m) => ({ ...m, da: true })), items: (level.items || []).map((it, i) => ({ id: `l${i}`, art: it.art, x: it.x, y: it.y, vx: 0, vy: 0, w: 0.8, h: 0.8, schwebt: true })), kugeln: [], funken: [], plattformen: level.plattformen.map((p) => ({ ...p, px: p.x, py: p.y, dx: 0, dy: 0 })),
    boss: level.boss ? bossNeu(level.boss) : null, zielOffen: !level.boss, zeit: 0, ereignisse: [] };
}

export function gegnerNeu(g, i, level) {
  const d = schwierigkeit(level.nr);
  const basis = { id: i, typ: g.typ, x: g.x, y: g.y, vx: 0, vy: 0, w: 0.8, h: 0.8, lebt: true, richtung: -1, takt: (i * 0.37) % 2, startY: g.y };
  if (g.typ === 'mampfer') return { ...basis, vx: -(1.8 + d * 1.6) };
  if (g.typ === 'igel') return { ...basis, vx: -(1.2 + d * 1.2) };
  if (g.typ === 'springer') return { ...basis, vx: -(1.5 + d) };
  if (g.typ === 'flatter') return { ...basis, w: 0.9, h: 0.6, vx: -(1.6 + d), startX: g.x };
  if (g.typ === 'kanone') return { ...basis, w: 1, h: 1, takt: 1 + (i % 3) * 0.5 };
  return basis;
}

export function bossNeu(b) { const [w, h] = BOSS_GROESSE[b.typ] || BOSS_GROESSE.waechter; return { ...b, maxHp: b.hp, vx: -3, vy: 0, w, h, hVoll: h, schutz: 0, takt: 2, lebt: true, funkenTreffer: 0, startY: b.y, wut: 0, muede: 0, spruenge: 0 }; }

export function spielerNeu(nr, x, y) {
  return { nr, x, y, vx: 0, vy: 0, w: 0.82, h: 1.1, amBoden: false, blick: 1, coyote: 0, puffer: 0, doppelBereit: false,
    schild: false, schuhe: false, funken: false, unverwundbar: 0, tot: false, respawn: 0, muenzen: 0, lauf: 0, imZiel: false,
    stern: 0, magnet: 0, blitz: 0, ballon: 0, sicher: { x, y } };   // Zeit-Power-ups in Sekunden · sicher = letzter fester Stand
}

export const fest = (w, tx, ty) => (tx < 0 ? true : ty < 0 || ty >= HOEHE || tx >= w.level.breite ? false : FEST.has(w.kacheln[ty][tx]));
const kachel = (w, tx, ty) => (ty >= 0 && ty < HOEHE && tx >= 0 && tx < w.level.breite ? w.kacheln[ty][tx] : '.');

// Bewegt einen Körper mit Kachel-Kollision. Gibt { boden, decke: [tx,ty]|null, wand } zurück.
export function bewegen(w, k, dt, { einweg = true } = {}) {
  const r = { boden: false, decke: null, wand: false };
  k.x += k.vx * dt;
  const oben = Math.floor(k.y + 0.05), unten = Math.floor(k.y + k.h - 0.05);
  if (k.vx > 0) { const tx = Math.floor(k.x + k.w); for (let ty = oben; ty <= unten; ty++) if (fest(w, tx, ty)) { k.x = tx - k.w - 0.001; k.vx = 0; r.wand = true; break; } }
  else if (k.vx < 0) { const tx = Math.floor(k.x); for (let ty = oben; ty <= unten; ty++) if (fest(w, tx, ty)) { k.x = tx + 1.001; k.vx = 0; r.wand = true; break; } }
  const altUnten = k.y + k.h;
  k.y += k.vy * dt;
  const links = Math.floor(k.x + 0.05), rechts = Math.floor(k.x + k.w - 0.05);
  if (k.vy > 0) {
    const ty = Math.floor(k.y + k.h);
    for (let tx = links; tx <= rechts; tx++) {
      const c = kachel(w, tx, ty);
      if (fest(w, tx, ty) || (einweg && c === '=' && altUnten <= ty + 0.05)) { k.y = ty - k.h; k.vy = 0; r.boden = true; break; }
    }
    if (!r.boden && einweg) for (const p of w.plattformen) {
      if (k.x + k.w > p.px && k.x < p.px + p.b && altUnten <= p.py + 0.1 && k.y + k.h >= p.py) { k.y = p.py - k.h; k.vy = 0; r.boden = true; r.plattform = p; break; }
    }
  } else if (k.vy < 0) {
    const ty = Math.floor(k.y);
    for (let tx = links; tx <= rechts; tx++) if (fest(w, tx, ty)) { k.y = ty + 1.001; k.vy = 0; r.decke = [tx, ty]; break; }
  }
  return r;
}

export function plattformenSchritt(w) {
  for (const p of w.plattformen) {
    const off = (Math.sin(w.zeit * p.tempo * 2 / Math.max(1, p.weite) + p.phase) * 0.5 + 0.5) * p.weite;
    const nx = p.achse === 'x' ? p.x + off : p.x, ny = p.achse === 'y' ? p.y - off : p.y;
    p.dx = nx - p.px; p.dy = ny - p.py; p.px = nx; p.py = ny;
  }
}

// Eingabe: { links, rechts, sprung (gehalten), sprungNeu (gerade gedrückt), aktionNeu }
export function spielerSchritt(w, s, e, dt) {
  const ev = [];
  if (s.tot) { s.respawn -= dt; return ev; }
  s.unverwundbar = Math.max(0, s.unverwundbar - dt);
  for (const k of ZEIT_POWER) if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
  const ziel = ((e.rechts ? 1 : 0) - (e.links ? 1 : 0)) * LAUF * (s.blitz > 0 ? 1.45 : 1);
  if (ziel) s.blick = Math.sign(ziel);
  // Richtungswechsel greift schneller (fühlt sich direkter an)
  const a = !ziel ? BREMS : s.vx && Math.sign(ziel) !== Math.sign(s.vx) ? BESCHL * 1.8 : BESCHL;
  s.vx += Math.sign(ziel - s.vx) * Math.min(Math.abs(ziel - s.vx), a * dt);
  s.coyote = s.amBoden ? 0.1 : Math.max(0, s.coyote - dt);
  s.puffer = e.sprungNeu ? 0.12 : Math.max(0, s.puffer - dt);
  if (s.puffer > 0 && (s.amBoden || s.coyote > 0)) { s.vy = -SPRUNG; s.puffer = 0; s.coyote = 0; s.amBoden = false; s.doppelBereit = s.schuhe; ev.push('sprung'); }
  else if (e.sprungNeu && s.doppelBereit && !s.amBoden) { s.vy = -SPRUNG * 0.85; s.doppelBereit = false; ev.push('doppelsprung'); }
  if (!e.sprung && s.vy < -6) s.vy = -6;   // kurz tippen = kleiner Sprung
  // am höchsten Punkt kurz schweben, solange Springen gehalten wird
  s.vy = Math.min(MAX_FALL, s.vy + G * (e.sprung && Math.abs(s.vy) < 4 ? 0.65 : 1) * dt);
  if (s.ballon > 0 && e.sprung && s.vy > 2.5) s.vy = 2.5;   // 🎈 Sprung halten = langsam schweben
  const r = bewegen(w, s, dt);
  s.amBoden = r.boden;
  if (r.plattform) { s.x += r.plattform.dx; s.y += r.plattform.dy; }
  if (r.decke) ev.push(`kiste:${r.decke[0]},${r.decke[1]}`);
  if (s.amBoden) s.doppelBereit = s.schuhe;
  s.lauf += Math.abs(s.vx) * dt;
  // Gefahren: Stacheln und Lava unter irgendeinem Fuß -> sofort zurück zur letzten sicheren Stelle; Absturz genauso
  const fuss = Math.floor(s.y + s.h - 0.1), links = Math.floor(s.x + 0.15), rechts = Math.floor(s.x + s.w - 0.15);
  let gefahr = false;
  for (let tx = links; tx <= rechts; tx++) { const c = kachel(w, tx, fuss); if (c === 'S' || c === 'L') gefahr = true; }
  if (gefahr && !(s.stern > 0)) ev.push('stachel');
  if (s.y > HOEHE + 1) ev.push('absturz');
  // sichere Stelle merken: fest auf echtem Boden (nicht auf beweglicher Plattform) und keine Gefahr daneben
  if (s.amBoden && !r.plattform && !gefahr) {
    const unten = Math.floor(s.y + s.h + 0.05);
    let ok = true;
    for (let tx = links - 1; tx <= rechts + 1 && ok; tx++) { const c = kachel(w, tx, fuss); if (c === 'S' || c === 'L') ok = false; }
    for (let tx = links; tx <= rechts && ok; tx++) if (!fest(w, tx, unten)) ok = false;
    if (ok) s.sicher = { x: s.x, y: s.y };
  }
  if (e.aktionNeu && s.funken) { w.funken.push({ x: s.x + s.w / 2, y: s.y + 0.3, vx: s.blick * 13, vy: 2, leben: 1.6, von: s.nr }); ev.push('funke'); }
  return ev;
}

// Treffer am Spieler: erst Schild weg, sonst tot. Gibt 'schild' | 'tot' | null zurück.
export function verletzen(s) {
  if (s.tot || s.unverwundbar > 0) return null;
  if (s.schild) { s.schild = false; s.unverwundbar = 1.6; return 'schild'; }
  s.tot = true; s.respawn = 1.6; s.vy = -12; s.funken = false; s.schuhe = false; return 'tot';
}

export const ZEIT_POWER = ['stern', 'magnet', 'blitz', 'ballon'];
export const POWER_DAUER = { stern: 10, magnet: 15, blitz: 12, ballon: 15 };
export const ueberlappt = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const STAMPFBAR = new Set(['mampfer', 'springer', 'flatter', 'kugel', 'blase']);   // Stampfwellen muss man überspringen

// Gegner, Kanonenkugeln, Funken und Boss bewegen (nur beim Spielleiter bzw. allein)
export function gegnerSchritt(w, spieler, dt) {
  const d = schwierigkeit(w.level.nr);
  for (const g of w.gegner) {
    if (!g.lebt) continue;
    g.takt -= dt;
    if (g.typ === 'kanone') {
      const nah = spieler.find((s) => !s.tot && Math.abs(s.x - g.x) < 15);
      if (nah && g.takt <= 0) { g.takt = 2.6 - d; const r = Math.sign(nah.x - g.x) || -1; w.kugeln.push({ id: `k${w.zeit.toFixed(2)}${g.id}`, typ: 'kugel', x: g.x + (r > 0 ? 1 : -0.7), y: g.y + 0.15, w: 0.7, h: 0.7, vx: r * (4 + d * 3), leben: 6, lebt: true }); w.ereignisse.push('kanone'); }
      continue;
    }
    if (g.typ === 'flatter') { g.x += g.vx * dt; g.y = g.startY + Math.sin(w.zeit * 2.5 + g.id) * 1.3; if (Math.abs(g.x - g.startX) > 4) { g.vx = -g.vx; g.x += g.vx * dt * 2; } continue; }
    if (g.typ === 'springer' && g.takt <= 0 && g.amBoden) { g.vy = -13; g.takt = 1.4 + (g.id % 3) * 0.4; }
    g.vy = Math.min(MAX_FALL, g.vy + G * dt);
    const vorher = g.vx;
    const r = bewegen(w, g, dt, { einweg: true });
    g.amBoden = r.boden;
    if (r.wand) g.vx = -vorher;
    else if (g.amBoden && g.typ !== 'springer') {   // an Kanten umdrehen
      const vorne = Math.floor(g.vx > 0 ? g.x + g.w + 0.05 : g.x - 0.05), unter = Math.floor(g.y + g.h + 0.1);
      if (!fest(w, vorne, unter) && w.kacheln[unter]?.[vorne] !== '=') g.vx = -g.vx;
    }
    if (g.y > HOEHE + 2) g.lebt = false;
  }
  for (const k of w.kugeln) { k.x += k.vx * dt; k.leben -= dt; if (k.leben <= 0 || fest(w, Math.floor(k.x + 0.35), Math.floor(k.y + 0.35))) k.lebt = false; }
  w.kugeln = w.kugeln.filter((k) => k.lebt);
  if (w.boss?.lebt) bossSchritt(w, spieler, dt);
}

function bossSchritt(w, spieler, dt) {
  const b = w.boss, ziel = spieler.find((s) => !s.tot) || spieler[0];
  b.schutz = Math.max(0, b.schutz - dt); b.takt -= dt;
  const tempo = 3 + b.wut * 0.9 + (b.maxHp - b.hp) * 0.5;
  if (b.typ === 'waechter' || b.typ === 'krabbe') {
    const krabbe = b.typ === 'krabbe';
    b.vx = Math.sign((ziel.x - b.x) || 1) * tempo * (krabbe ? 1.3 : 1);
    if (b.takt <= 0 && b.amBoden) {
      if (krabbe) {   // Panzer-Krabbe spuckt zwei Blasen und hüpft, wenn sie wütend ist
        b.takt = 2.5 - Math.min(1.2, b.wut * 0.2);
        for (const r of [-1, 1]) w.kugeln.push({ id: `bl${w.zeit.toFixed(2)}${r}`, typ: 'blase', x: b.x + b.w / 2 - 0.35 + r * 1.3, y: b.y + 0.1, w: 0.7, h: 0.7, vx: r * 3.4, startY: b.y + 0.1, leben: 5, lebt: true });
        w.ereignisse.push('kanone');
        if (b.wut > 1) b.vy = -10;
      } else { b.vy = -15; b.takt = 2.2 - Math.min(1.2, b.wut * 0.2); }
    }
    b.vy = Math.min(MAX_FALL, b.vy + G * dt);
    const r = bewegen(w, b, dt, { einweg: false }); b.amBoden = r.boden;
    b.x = Math.max(w.level.arena, Math.min(w.level.breite - 1 - b.w, b.x));
  } else if (b.typ === 'koloss') {
    // König Kloß: stapft, springt hoch und landet mit Stampfwellen; nach jedem 2. Sprung sitzt er erschöpft da (draufspringen!)
    if (b.muede > 0) {
      b.muede -= dt; b.vx = 0;
      if (b.muede <= 0) { b.y -= b.hVoll - b.h; b.h = b.hVoll; b.takt = 1.1; }
    } else {
      b.vx = Math.sign((ziel.x + ziel.w / 2 - b.x - b.w / 2) || 1) * (1.6 + b.wut * 0.35);
      if (b.takt <= 0 && b.amBoden && !b.springt) { b.vy = -17; b.springt = true; }
    }
    b.vy = Math.min(MAX_FALL, b.vy + G * dt);
    const r = bewegen(w, b, dt, { einweg: false }); b.amBoden = r.boden;
    if (b.springt && r.boden) {
      b.springt = false; b.spruenge++; w.ereignisse.push('bumm', 'stampfwelle');
      const boden = b.y + b.h;
      for (const rr of [-1, 1]) w.kugeln.push({ id: `sw${w.zeit.toFixed(2)}${rr}`, typ: 'welle', x: rr < 0 ? b.x - 0.95 : b.x + b.w + 0.05, y: boden - 0.7, w: 0.9, h: 0.7, vx: rr * (6.5 + b.wut * 0.5), leben: 4, lebt: true });
      if (b.spruenge % 2 === 0) { b.muede = Math.max(1.4, 2.4 - b.wut * 0.15); b.y += b.hVoll * 0.45; b.h = b.hVoll * 0.55; }
      else b.takt = Math.max(0.5, 1.2 - b.wut * 0.1);
    }
    b.x = Math.max(w.level.arena, Math.min(w.level.breite - 1 - b.w, b.x));
  } else {
    // Baron Blechbart schwebt auf seinem Dampf-Fass, wirft Bomben und stößt regelmäßig herab
    const tief = b.takt < 1.1;
    const zy = tief ? 12 - b.h - 0.05 : b.startY + Math.sin(w.zeit * 1.7) * 0.8;
    b.y += (zy - b.y) * Math.min(1, dt * (tief ? 5 : 2));
    b.x += Math.sign((ziel.x - b.x) || 1) * tempo * 0.7 * dt;
    b.x = Math.max(w.level.arena, Math.min(w.level.breite - 1 - b.w, b.x));
    if (b.takt <= 0) { b.takt = 4.2 - Math.min(2, b.wut * 0.3); }
    b.bombenTakt = (b.bombenTakt ?? 1) - dt;
    if (!tief && b.bombenTakt <= 0) { b.bombenTakt = Math.max(0.5, 1.4 - b.wut * 0.15); w.kugeln.push({ id: `b${w.zeit.toFixed(2)}`, typ: 'bombe', x: b.x + b.w / 2 - 0.35, y: b.y + b.h, w: 0.7, h: 0.7, vx: (ziel.x - b.x) * 0.35, vy: 0, leben: 4, lebt: true }); }
  }
  for (const k of w.kugeln) if (k.typ === 'blase') k.y = k.startY + Math.sin((5 - k.leben) * 4) * 0.5;
  for (const k of w.kugeln) if (k.typ === 'bombe') { k.vy = (k.vy || 0) + G * 0.5 * dt; k.y += k.vy * dt; if (fest(w, Math.floor(k.x + 0.35), Math.floor(k.y + 0.7))) { k.lebt = false; w.ereignisse.push('bumm'); } }
}

// Boss trifft man durch Draufspringen (oder 3 Funken = 1 Treffer)
export function bossTreffer(w) {
  const b = w.boss; if (!b?.lebt || b.schutz > 0) return false;
  b.hp--; b.schutz = 1.3; b.wut++; b.takt = 1.5;
  if (b.typ === 'koloss') b.muede = Math.min(b.muede, 0.5);   // nach dem Treffer steht er wütend auf
  if (b.hp <= 0) { b.lebt = false; w.zielOffen = true; }
  return true;
}

export function funkenSchritt(w, dt) {
  for (const f of w.funken) {
    f.vy = Math.min(16, f.vy + G * 0.6 * dt); f.leben -= dt;
    const vx = f.vx; f.w = f.h = 0.4;
    const r = bewegen(w, f, dt, { einweg: true });
    if (r.boden) f.vy = -9;
    if (r.wand) { f.leben = 0; f.vx = vx; }
  }
  w.funken = w.funken.filter((f) => f.leben > 0);
}
