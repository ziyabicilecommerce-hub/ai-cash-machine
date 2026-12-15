// Flitz & Quaki – Welt zeichnen: Hintergrund mit 4 Ebenen je Welt, Kacheln mit Details, Münzen, Items, Portal, Partikel.
// Kamera: x/y in Kacheln, T = Pixel pro Kachel. Figuren kommen aus figuren.js.
// Schnell auch auf dem Handy: Berge, Wolken, Bäume und alle festen Kacheln werden einmal in Zwischenbilder gemalt
// und danach nur noch kopiert. Jedes Bild neu gezeichnet werden nur bewegte Dinge (Kisten, Lava, Figuren, Effekte).
import { HOEHE } from './level.js?v=7';
import { figurenZeichner, HELDEN, heldVon } from './figuren.js?v=7';
const heldName = (s) => (HELDEN.find((h) => h.id === heldVon(s)) || HELDEN[0]).name;

export const LOOK = {
  wiese: { himmel: ['#5ab8ff', '#d4f0ff'], berge: '#8fc9a0', huegel: '#5fbf6d', nah: '#3f9b4c', boden: '#8a5a32', boden2: '#6f4524', oben: '#5fd34f', oben2: '#3fae35', stein: '#c98a52', sonne: '#fff3a0', deko: 'baum' },
  wueste: { himmel: ['#ff9a5a', '#ffe7b0'], berge: '#e9b97c', huegel: '#dba25c', nah: '#c9843f', boden: '#d49a52', boden2: '#b77c38', oben: '#f6d68a', oben2: '#e2b864', stein: '#c27f3e', sonne: '#fff1b8', deko: 'kaktus' },
  eis: { himmel: ['#7fb0ff', '#eaf4ff'], berge: '#c9ddf7', huegel: '#a7c7ee', nah: '#86aee0', boden: '#6f90b8', boden2: '#58779e', oben: '#ffffff', oben2: '#d6e8ff', stein: '#94b8de', sonne: '#ffffff', deko: 'tanne' },
  wald: { himmel: ['#2c5a48', '#a6d0ac'], berge: '#3e7058', huegel: '#2f5d47', nah: '#244a38', boden: '#5a3e26', boden2: '#45301c', oben: '#46a84f', oben2: '#2f8a3a', stein: '#7a6650', sonne: '#fdf6c8', deko: 'waldbaum' },
  hoehle: { himmel: ['#160f2a', '#3b2c63'], berge: '#2b2148', huegel: '#3a2d61', nah: '#4a3a7a', boden: '#463b62', boden2: '#352c4c', oben: '#8f7bf0', oben2: '#6c58d0', stein: '#6a5e94', sonne: null, deko: 'kristall' },
  wolken: { himmel: ['#ff96d0', '#ffe8f6'], berge: '#ffffff', huegel: '#ffe3f3', nah: '#ffd0ea', boden: '#f0c2e2', boden2: '#e0a6cf', oben: '#ffffff', oben2: '#ffe0f2', stein: '#eab0da', sonne: '#fffbe0', deko: 'wolke' },
  burg: { himmel: ['#250d10', '#6b1f1f'], berge: '#3a1a1d', huegel: '#4a2024', nah: '#2e1316', boden: '#55505e', boden2: '#433f4c', oben: '#7a7288', oben2: '#615a70', stein: '#6b6575', sonne: '#ff6a4a', deko: 'turm' },
};
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const T0 = 80;          // Pixel pro Kachel in den Zwischenbildern von Wolken und Bäumen
const N = 12;           // Kacheln pro Stück im Kachel-Zwischenspeicher
const T_MAX = 120;      // größere Kacheln werden hochskaliert, damit der Speicher klein bleibt
const neueLeinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const ITEM_EMOJI = { beere: '🍓', schuhe: '👟', funken: '✨', leben: '💚', magnet: '🧲', stern: '⭐', blitz: '⚡', ballon: '🎈' };
const LEBEN = { baum: 'falter', kaktus: 'sand', tanne: 'schnee', waldbaum: 'blatt', kristall: 'glitzer', wolke: 'herz', turm: 'glut' };
const ANZAHL = { falter: 8, sand: 18, schnee: 40, blatt: 16, glitzer: 22, herz: 12, glut: 28 };

export function zeichner(canvas) {
  const haupt = canvas.getContext('2d'), F = figurenZeichner(haupt);
  let g = haupt, t = 0;
  const malen = (c, f) => { const alt = g; g = c.getContext('2d'); try { f(); } finally { g = alt; } return c; };
  const partikel = [], texte = [], merk = new Map(), muenzStand = new Map();
  const kreis = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const rund = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const umriss = (breite, farbe = 'rgba(30,18,12,.75)') => { g.lineWidth = breite; g.strokeStyle = farbe; g.lineJoin = 'round'; g.stroke(); };
  const stern = (x, y, r, f, n = 8, innen = 0.35) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = i % 2 ? r * innen : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
  // Licht oben, Schatten unten – nur auf schon Gemaltes (gibt Bäumen und Bergen Tiefe)
  const schattieren = (x, y0, y1, breite, staerke = 1) => {
    const v = g.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, `rgba(255,255,255,${0.22 * staerke})`); v.addColorStop(0.45, 'rgba(255,255,255,0)'); v.addColorStop(1, `rgba(0,0,0,${0.28 * staerke})`);
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = v; g.fillRect(x - breite / 2, y0, breite, y1 - y0); g.restore();
  };

  // ---------- Hintergrund (einmal gemalt, dann nur kopiert) ----------
  function landschaft(look, x, boden, T, s) {
    const d = look.deko;
    if (d === 'baum') {
      rund(x - T * 0.12, boden - T * 1.4, T * 0.24, T * 1.4, T * 0.08, '#5a3a22');
      kreis(x, boden - T * 1.7, T * 0.75 * s, look.nah); kreis(x - T * 0.45, boden - T * 1.35, T * 0.5 * s, look.nah); kreis(x + T * 0.45, boden - T * 1.35, T * 0.5 * s, look.nah);
      for (let i = 0; i < 4; i++) kreis(x + (i - 1.5) * T * 0.34, boden - T * (1.45 + (i % 2) * 0.4), T * 0.07, ['#ff6b6b', '#fff', '#ffd23f', '#ff8fc8'][i]);
    } else if (d === 'kaktus') {
      rund(x - T * 0.22, boden - T * 1.8 * s, T * 0.44, T * 1.8 * s, T * 0.22, look.nah); rund(x - T * 0.7, boden - T * 1.3 * s, T * 0.3, T * 0.7, T * 0.15, look.nah); rund(x + T * 0.4, boden - T * 1.5 * s, T * 0.3, T * 0.8, T * 0.15, look.nah);
      rund(x - T * 0.5, boden - T * 0.85 * s, T * 0.3, T * 0.18, T * 0.09, look.nah); rund(x + T * 0.2, boden - T * 0.95 * s, T * 0.3, T * 0.18, T * 0.09, look.nah);
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = -1; i <= 1; i++) g.fillRect(x + i * T * 0.1 - 1, boden - T * 1.65 * s, 2, T * 1.5 * s);
      kreis(x, boden - T * 1.8 * s, T * 0.09, '#ff5c8a');
    } else if (d === 'tanne' || d === 'waldbaum') {
      const h = T * (d === 'waldbaum' ? 3.2 : 2.2) * s;
      rund(x - T * 0.1, boden - h * 0.28, T * 0.2, h * 0.28, 2, '#3a2a1a');
      for (let i = 0; i < 3; i++) { g.fillStyle = look.nah; g.beginPath(); g.moveTo(x - T * (0.9 - i * 0.2) * s, boden - h * (0.25 + i * 0.25)); g.lineTo(x, boden - h * (0.65 + i * 0.12)); g.lineTo(x + T * (0.9 - i * 0.2) * s, boden - h * (0.25 + i * 0.25)); g.fill(); }
      if (d === 'tanne') for (let i = 0; i < 3; i++) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - T * (0.35 - i * 0.06) * s, boden - h * (0.47 + i * 0.25)); g.lineTo(x, boden - h * (0.65 + i * 0.12)); g.lineTo(x + T * (0.35 - i * 0.06) * s, boden - h * (0.47 + i * 0.25)); g.fill(); }
    } else if (d === 'kristall') {
      for (let i = -1; i <= 1; i++) { const h = T * (1.2 + (i === 0 ? 0.8 : 0)) * s; g.fillStyle = i ? '#7d5cff' : '#b48cff'; g.beginPath(); g.moveTo(x + i * T * 0.4 - T * 0.25, boden); g.lineTo(x + i * T * 0.45, boden - h); g.lineTo(x + i * T * 0.4 + T * 0.25, boden); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(x + i * T * 0.4 - T * 0.1, boden); g.lineTo(x + i * T * 0.45, boden - h); g.lineTo(x + i * T * 0.4, boden); g.fill(); }
    } else if (d === 'wolke') { for (let i = 0; i < 4; i++) kreis(x + (i - 1.5) * T * 0.5, boden - T * (0.5 + (i % 2) * 0.35) * s, T * 0.55 * s, look.nah); }
    else if (d === 'turm') {
      const h = T * 3.4 * s; rund(x - T * 0.6, boden - h, T * 1.2, h, 2, look.nah);
      g.fillStyle = look.nah; for (let i = 0; i < 3; i++) g.fillRect(x - T * 0.6 + i * T * 0.45, boden - h - T * 0.3, T * 0.3, T * 0.3);
      g.fillStyle = 'rgba(255,190,90,.85)'; g.fillRect(x - T * 0.12, boden - h * 0.7, T * 0.24, T * 0.4); g.fillRect(x - T * 0.12, boden - h * 0.35, T * 0.24, T * 0.3);
      g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(x, boden - h - T * 0.3); g.lineTo(x, boden - h - T * 1.1); g.lineTo(x + T * 0.5, boden - h - T * 0.9); g.lineTo(x, boden - h - T * 0.7); g.fill();
    }
    schattieren(x, boden - T * 4.6, boden, T * 3.4, look.deko === 'kristall' ? 0.6 : 1);
  }
  // Berg-Streifen, der sich nahtlos wiederholt (Wellen mit ganzzahliger Periode)
  function schicht(farbe, H, spitz, k1, k2, hoehe, deckkraft = 1) {
    const L = Math.round(H * 2.4), c = neueLeinwand(L, H * 1.3);
    return malen(c, () => {
      const y = (px) => { const u = (px / L) * Math.PI * 2, form = spitz ? Math.abs(Math.sin(u * k1)) * 1.3 - 0.3 : Math.sin(u * k1); return H * hoehe - form * H * 0.1 - Math.sin(u * k2) * H * 0.03; };
      g.globalAlpha = deckkraft; g.fillStyle = farbe; g.beginPath(); g.moveTo(0, c.height);
      for (let px = 0; px <= L; px += 4) g.lineTo(px, y(px));
      g.lineTo(L, c.height); g.fill(); g.globalAlpha = 1;
      g.save(); g.globalCompositeOperation = 'source-atop';
      const v = g.createLinearGradient(0, H * (hoehe - 0.14), 0, H * 1.1); v.addColorStop(0, 'rgba(255,255,255,.18)'); v.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = v; g.fillRect(0, 0, L, c.height);
      g.restore();
      if (deckkraft === 1) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(2, H * 0.006); g.beginPath(); for (let px = 0; px <= L; px += 4) g.lineTo(px, y(px) + g.lineWidth); g.stroke(); }
    });
  }
  function wolkeBauen(look) {
    const T = T0, cx = 1.5 * T, cy = 0.85 * T, dunkel = look.deko === 'turm', f = dunkel ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.9)';
    return malen(neueLeinwand(3.2 * T, 1.9 * T), () => {
      kreis(cx, cy + T * 0.15, T * 0.75, dunkel ? 'rgba(255,255,255,.05)' : 'rgba(170,200,240,.35)');
      kreis(cx, cy, T * 0.8, f); kreis(cx + T * 0.9, cy + T * 0.2, T * 0.6, f); kreis(cx - T * 0.85, cy + T * 0.25, T * 0.55, f); rund(cx - T * 1.3, cy + T * 0.1, T * 2.8, T * 0.6, T * 0.3, f);
      if (!dunkel) kreis(cx - T * 0.25, cy - T * 0.3, T * 0.28, 'rgba(255,255,255,.7)');
    });
  }
  const bg = { look: null, H: 0 };
  function hintergrund(look, cam, W, H) {
    const T = cam.T;
    if (bg.look !== look || bg.H !== H) {
      Object.assign(bg, { look, H, fern: schicht(look.berge, H, true, 2, 9, 0.42, 0.45), berge: schicht(look.berge, H, true, 3, 8, 0.5), huegel: schicht(look.huegel, H, false, 4, 11, 0.66),
        wolke: look.deko === 'kristall' ? null : wolkeBauen(look), deko: [0.85, 1.05, 1.25].map((s) => malen(neueLeinwand(3.4 * T0, 5 * T0), () => landschaft(look, 1.7 * T0, 4.7 * T0, T0, s))) });
      bg.himmel = g.createLinearGradient(0, 0, 0, H); bg.himmel.addColorStop(0, look.himmel[0]); bg.himmel.addColorStop(1, look.himmel[1]);
    }
    g.fillStyle = bg.himmel; g.fillRect(0, 0, W, H);
    const yv = -cam.y * T * 0.25;   // leichte vertikale Parallaxe
    if (look.sonne) {
      const sx = W * 0.78, sy = H * 0.2 + yv * 0.3;
      if (look.deko !== 'turm') { g.save(); g.translate(sx, sy); g.rotate(t * 0.15); g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(T * 4.5, -T * 0.45); g.lineTo(T * 4.5, T * 0.45); g.fill(); } g.restore(); }
      kreis(sx, sy, T * 1.6, 'rgba(255,255,255,.18)'); kreis(sx, sy, T * 1.1, look.sonne);
    }
    if (look.deko === 'kristall') for (let i = 0; i < 14; i++) { const x = ((i * 211 - cam.x * T * 0.2) % (W + 200) + W + 200) % (W + 200) - 100; g.fillStyle = 'rgba(180,140,255,.25)'; g.beginPath(); g.moveTo(x - T * 0.4, 0); g.lineTo(x, T * (1 + (i % 3))); g.lineTo(x + T * 0.4, 0); g.fill(); }
    if (bg.wolke) for (let i = 0; i < 7; i++) {
      const breite = W + T * 8, cx = ((i * 431 - cam.x * T * 0.1 - t * T * 0.15) % breite + breite) % breite - T * 4, cy = H * (0.08 + (i % 3) * 0.09) + yv * 0.5, s = 0.8 + (i % 3) * 0.2;
      g.drawImage(bg.wolke, cx - 1.5 * T * s, cy - 0.85 * T * s, 3.2 * T * s, 1.9 * T * s);
    }
    for (const [bild, faktor] of [[bg.fern, 0.06], [bg.berge, 0.12], [bg.huegel, 0.3]]) {
      const L = bild.width, dy = Math.round(yv * faktor * 3);
      for (let x = -((((cam.x * T * faktor) % L) + L) % L); x < W; x += L) g.drawImage(bild, Math.round(x), dy);
    }
    // nahe Landschaft (Bäume, Kakteen, Tannen, Kristalle, Wolkentürme, Burgtürme)
    const faktor = 0.55, abstand = T * 4.2, start = Math.floor((cam.x * T * faktor) / abstand) - 1, boden = H * 0.82 + yv * 0.8;
    for (let i = start; i < start + W / abstand + 3; i++) {
      const x = i * abstand - cam.x * T * faktor + hash(i, 7) * T * 2;
      g.drawImage(bg.deko[Math.floor(hash(i, 3) * 3)], x - 1.7 * T, boden - 4.7 * T, 3.4 * T, 5 * T);
    }
  }

  // ---------- Feste Kacheln (in Stücken zu je N Kacheln zwischengespeichert) ----------
  function bodenKachel(w, look, tx, ty, x, y, T) {
    const k = w.kacheln, oben = k[ty - 1]?.[tx] !== '#', links = k[ty]?.[tx - 1] !== '#' && tx > 0, rechts = k[ty]?.[tx + 1] !== '#';
    g.fillStyle = look.boden; g.fillRect(x, y, T + 1, T + 1);
    let tiefe = 0; while (tiefe < 3 && k[ty - tiefe - 1]?.[tx] === '#') tiefe++;
    if (tiefe) { g.fillStyle = `rgba(0,0,0,${0.07 * tiefe})`; g.fillRect(x, y, T + 1, T + 1); }
    g.fillStyle = look.boden2; g.globalAlpha = 0.5; g.fillRect(x, y + T * 0.9, T + 1, T * 0.1 + 1); g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const h = hash(tx * 3 + i, ty); if (h < 0.55) { const sx = x + T * (0.1 + hash(tx, ty * 7 + i) * 0.7), sy = y + T * (0.3 + hash(ty, tx + i) * 0.5); rund(sx, sy, T * 0.14, T * 0.09, T * 0.05, look.boden2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(sx + T * 0.02, sy + 1, T * 0.06, Math.max(1, T * 0.02)); } }
    if (links) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, T * 0.08, T + 1); }
    if (rechts) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + T * 0.92, y, T * 0.08, T + 1); }
    if (!oben) return;
    // Decke: Gras / Sand / Schnee / Moos mit gewelltem Rand und Halmen
    const cap = T * 0.32;
    g.fillStyle = look.oben2; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + T + 1, y); g.lineTo(x + T + 1, y + cap + T * 0.06);
    for (let i = 4; i > 0; i--) g.quadraticCurveTo(x + (i - 0.5) * T / 4, y + cap + T * 0.16, x + (i - 1) * T / 4, y + cap + T * 0.06);
    g.fill();
    g.fillStyle = look.oben; g.beginPath(); g.moveTo(x, y); g.lineTo(x + T + 1, y); g.lineTo(x + T + 1, y + cap);
    for (let i = 4; i > 0; i--) g.quadraticCurveTo(x + (i - 0.5) * T / 4, y + cap + T * 0.1, x + (i - 1) * T / 4, y + cap);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y + T * 0.04, T + 1, T * 0.05);
    g.fillStyle = 'rgba(20,40,10,.55)'; g.fillRect(x, y - 1, T + 1, T * 0.05);
    if (look.deko === 'baum' || look.deko === 'waldbaum') {
      g.fillStyle = look.oben2;
      for (let i = 0; i < 3; i++) { const hx = x + T * (0.15 + i * 0.32 + hash(tx, i) * 0.1); g.beginPath(); g.moveTo(hx - T * 0.05, y); g.lineTo(hx + T * 0.02, y - T * (0.14 + hash(i, tx) * 0.1)); g.lineTo(hx + T * 0.05, y); g.fill(); }
      if (hash(tx, 99) < 0.18 && k[ty - 1]?.[tx] === '.') { const fx = x + T * 0.6, fy = y - T * 0.2, farbe = ['#ff5c8a', '#ffd23f', '#ffffff', '#7cc4ff'][Math.floor(hash(tx, 5) * 4)]; g.fillStyle = '#2f8a3a'; g.fillRect(fx - 1, fy, 2, T * 0.2); for (let i = 0; i < 5; i++) kreis(fx + Math.cos(i * 1.26) * T * 0.08, fy + Math.sin(i * 1.26) * T * 0.08, T * 0.06, farbe); kreis(fx, fy, T * 0.045, '#ffb300'); }
    } else if (look.deko === 'tanne') { g.fillStyle = '#d6ecff'; for (let i = 0; i < 3; i++) { const ix = x + T * (0.2 + i * 0.3); g.beginPath(); g.moveTo(ix - T * 0.05, y + cap); g.lineTo(ix, y + cap + T * (0.12 + hash(tx, i) * 0.12)); g.lineTo(ix + T * 0.05, y + cap); g.fill(); } }
    else if (look.deko === 'kristall' && hash(tx, 42) < 0.2) { g.fillStyle = '#c7a8ff'; g.beginPath(); g.moveTo(x + T * 0.4, y); g.lineTo(x + T * 0.5, y - T * 0.35); g.lineTo(x + T * 0.6, y); g.fill(); }
    else if (look.deko === 'kaktus' && hash(tx, 31) < 0.15 && k[ty - 1]?.[tx] === '.') { kreis(x + T * 0.5, y - T * 0.02, T * 0.12, '#b77c38'); kreis(x + T * 0.46, y - T * 0.06, T * 0.05, 'rgba(255,255,255,.35)'); }
  }
  function festeKachel(w, look, tx, ty, x, y, T) {
    const c = w.kacheln[ty][tx];
    if (c === '#') bodenKachel(w, look, tx, ty, x, y, T);
    else if (c === 'B') {
      rund(x + 1, y + 1, T - 2, T - 2, T * 0.1, look.stein);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 3, y + 3, T - 6, T * 0.08);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 3, y + T * 0.86, T - 6, T * 0.1);
      g.strokeStyle = 'rgba(40,20,10,.45)'; g.lineWidth = Math.max(1, T * 0.04); g.beginPath();
      g.moveTo(x + 2, y + T / 2); g.lineTo(x + T - 2, y + T / 2); g.moveTo(x + T / 2, y + 2); g.lineTo(x + T / 2, y + T / 2); g.moveTo(x + T * 0.25, y + T / 2); g.lineTo(x + T * 0.25, y + T - 2); g.moveTo(x + T * 0.75, y + T / 2); g.lineTo(x + T * 0.75, y + T - 2); g.stroke();
      g.beginPath(); g.roundRect(x + 1, y + 1, T - 2, T - 2, T * 0.1); umriss(Math.max(1.5, T * 0.05));
    } else if (c === 'S') {
      rund(x, y + T * 0.8, T, T * 0.2, 2, '#4a4f5c');
      for (let i = 0; i < 3; i++) {
        const sx = x + i * T / 3; const grad = g.createLinearGradient(sx, 0, sx + T / 3, 0); grad.addColorStop(0, '#f4f6fb'); grad.addColorStop(1, '#8d94a6');
        g.fillStyle = grad; g.beginPath(); g.moveTo(sx + 1, y + T * 0.82); g.lineTo(sx + T / 6, y + T * 0.2); g.lineTo(sx + T / 3 - 1, y + T * 0.82); g.closePath(); g.fill(); umriss(Math.max(1, T * 0.035));
      }
    } else if (c === '=') {
      if (look.deko === 'wolke') { for (let i = 0; i < 3; i++) kreis(x + T * (0.2 + i * 0.3), y + T * 0.18, T * 0.22, '#ffffff'); }
      else { rund(x, y, T + 1, T * 0.34, T * 0.08, '#a8693a'); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y + 2, T - 3, T * 0.06); g.fillStyle = '#6b3f1d'; g.fillRect(x + T * 0.48, y + 2, 2, T * 0.3); kreis(x + T * 0.2, y + T * 0.17, T * 0.04, '#e6c27a'); kreis(x + T * 0.8, y + T * 0.17, T * 0.04, '#e6c27a'); g.beginPath(); g.roundRect(x, y, T + 1, T * 0.34, T * 0.08); umriss(Math.max(1, T * 0.035)); }
    } else if (c === 'K') {
      rund(x + T * 0.12, y + T * 0.6, T * 0.76, T * 0.4, T * 0.08, '#4a3a2a');
      const grad = g.createLinearGradient(0, y, 0, y + T * 0.7); grad.addColorStop(0, '#55526a'); grad.addColorStop(1, '#25232f');
      g.fillStyle = grad; g.beginPath(); g.roundRect(x + 2, y + T * 0.1, T - 4, T * 0.62, T * 0.18); g.fill(); umriss(Math.max(1.5, T * 0.05));
      g.fillStyle = '#ffd23f'; g.fillRect(x + T * 0.3, y + T * 0.1, T * 0.08, T * 0.62); g.fillRect(x + T * 0.62, y + T * 0.1, T * 0.08, T * 0.62);
      kreis(x + T / 2, y + T * 0.41, T * 0.13, '#111');
    }
  }
  const stuecke = new Map();
  let stueckLevel = null, lebendig = [];
  function stueck(w, look, i, T, behalten) {
    let s = stuecke.get(i);
    const Tr = Math.max(8, Math.round(Math.min(T, T_MAX)));
    if (!s || Math.abs(Tr / s.T - 1) > 0.08) {
      const c = s?.c || neueLeinwand(1, 1); c.width = (N + 2) * Tr; c.height = HOEHE * Tr;
      malen(c, () => { for (let ty = 0; ty < HOEHE; ty++) for (let tx = i * N - 1; tx <= (i + 1) * N; tx++) if (tx >= 0 && tx < w.level.breite) festeKachel(w, look, tx, ty, (tx - i * N + 1) * Tr, ty * Tr, Tr); });
      s = { c, T: Tr };
    }
    stuecke.delete(i); stuecke.set(i, s);   // zuletzt benutzt nach hinten
    while (stuecke.size > behalten) stuecke.delete(stuecke.keys().next().value);
    return s;
  }
  // Kisten, Lava und Kanonen-Licht bewegen sich – die werden jedes Bild gemalt
  function lebendeKachel(c, tx, x, y, T) {
    if (c === 'G') {
      const hupf = Math.sin(t * 4 + tx) * T * 0.04, by = y + hupf;
      const grad = g.createLinearGradient(0, by, 0, by + T); grad.addColorStop(0, '#b56bff'); grad.addColorStop(1, '#7a2fd6');
      g.fillStyle = grad; g.beginPath(); g.roundRect(x + 2, by + 2, T - 4, T - 4, T * 0.14); g.fill(); umriss(Math.max(1.5, T * 0.05));
      g.fillStyle = '#ffd23f'; g.fillRect(x + T * 0.42, by + 3, T * 0.16, T - 6); g.fillRect(x + 3, by + T * 0.42, T - 6, T * 0.16);
      kreis(x + T * 0.38, by + T * 0.14, T * 0.12, '#ffe680'); kreis(x + T * 0.62, by + T * 0.14, T * 0.12, '#ffe680');
      const glanzX = ((t * 0.7 + tx * 0.13) % 2.2) - 0.6;
      if (glanzX > 0 && glanzX < 1) { g.save(); g.beginPath(); g.roundRect(x + 2, by + 2, T - 4, T - 4, T * 0.14); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x + glanzX * T, by); g.lineTo(x + glanzX * T + T * 0.2, by); g.lineTo(x + glanzX * T - T * 0.2, by + T); g.lineTo(x + glanzX * T - T * 0.4, by + T); g.fill(); g.restore(); }
      stern(x + T * 0.5, by + T * 0.5, T * 0.16, '#fff');
    } else if (c === 'X') {
      rund(x + 2, y + 2, T - 4, T - 4, T * 0.12, '#8d7a62'); g.beginPath(); g.roundRect(x + 2, y + 2, T - 4, T - 4, T * 0.12); umriss(Math.max(1.5, T * 0.05));
      for (const [a, b] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) kreis(x + T * a, y + T * b, T * 0.06, '#5e4f3d');
    } else if (c === 'L') {
      const grad = g.createLinearGradient(0, y, 0, y + T); grad.addColorStop(0, '#ffb020'); grad.addColorStop(0.4, '#ff5a1f'); grad.addColorStop(1, '#b3200c');
      g.fillStyle = grad; g.beginPath(); g.moveTo(x, y + T + 1);
      for (let i = 0; i <= 4; i++) g.lineTo(x + i * T / 4, y + T * 0.22 + Math.sin(t * 4 + tx * 2 + i) * T * 0.06);
      g.lineTo(x + T + 1, y + T + 1); g.fill();
      const blase = (t * 0.8 + hash(tx, 1)) % 1; if (hash(tx, 2) < 0.5) kreis(x + T * (0.3 + hash(tx, 3) * 0.4), y + T * (0.8 - blase * 0.6), T * 0.06 * (1 - blase) + 1, '#ffd36a');
    } else if (c === 'K') kreis(x + T / 2, y + T * 0.41, T * 0.06 + Math.sin(t * 6) * T * 0.02, '#ff4f4f');
  }
  function kacheln(w, look, cam, W, H) {
    if (stueckLevel !== w.level) {
      stueckLevel = w.level; stuecke.clear(); lebendig = [];
      w.level.kacheln.forEach((r, ty) => r.forEach((c, tx) => { if ('GXLK'.includes(c)) lebendig.push([tx, ty]); }));
    }
    const T = cam.T, von = Math.max(0, Math.floor(cam.x / N)), bis = Math.min(Math.floor((w.level.breite - 1) / N), Math.floor((cam.x + W / T) / N));
    const y0 = Math.round(-cam.y * T), hoehe = Math.round(HOEHE * T);
    for (let i = von; i <= bis; i++) {
      const s = stueck(w, look, i, T, bis - von + 2), x0 = Math.round((i * N - cam.x) * T), x1 = Math.round(((i + 1) * N - cam.x) * T);
      g.drawImage(s.c, s.T, 0, N * s.T, HOEHE * s.T, x0, y0, x1 - x0, hoehe);
    }
    const links = cam.x - 1, rechts = cam.x + W / T + 1;
    for (const [tx, ty] of lebendig) if (tx >= links && tx <= rechts) lebendeKachel(w.kacheln[ty][tx], tx, (tx - cam.x) * T, (ty - cam.y) * T, T);
    for (const p of w.plattformen) {
      const x = (p.px - cam.x) * T, y = (p.py - cam.y) * T;
      rund(x, y, p.b * T, T * 0.42, T * 0.12, '#8c5a2e'); g.fillStyle = '#c88a4a'; g.fillRect(x + 3, y + 3, p.b * T - 6, T * 0.1);
      for (let i = 0; i < p.b; i++) { kreis(x + (i + 0.2) * T, y + T * 0.24, T * 0.05, '#ffd23f'); kreis(x + (i + 0.8) * T, y + T * 0.24, T * 0.05, '#ffd23f'); }
      g.beginPath(); g.roundRect(x, y, p.b * T, T * 0.42, T * 0.12); umriss(Math.max(1.5, T * 0.045));
    }
  }

  // ---------- Leben in der Welt: Schmetterlinge, Sand, Schnee, Blätter, Glühwürmchen, Glitzer, Herzchen, Glut ----------
  let amb = [], ambKey = '';
  function umgebung(look, cam, W, H, dt) {
    const art = LEBEN[look.deko], T = cam.T, key = `${art}|${W}|${H}`;
    if (key !== ambKey) { ambKey = key; amb = Array.from({ length: ANZAHL[art] || 0 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 7, s: 0.6 + Math.random() * 0.8, i })); }
    const k = T / 60, bw = W + 60, bh = H + 60;
    for (const a of amb) {
      a.p += dt;
      const licht = art === 'blatt' && a.i % 2;   // im Nebelwald: halb Blätter, halb Glühwürmchen
      let vx = 0, vy = 0;
      if (art === 'falter') { vx = Math.cos(a.p * 0.7 + a.i) * 45; vy = Math.sin(a.p * 1.3 + a.i) * 28; }
      else if (art === 'sand') { vx = 280 * a.s; vy = Math.sin(a.p * 2) * 12; }
      else if (art === 'schnee') { vx = Math.sin(a.p + a.i) * 22 - 8; vy = 48 * a.s; }
      else if (art === 'blatt') { if (licht) { vx = Math.cos(a.p * 0.6 + a.i) * 18; vy = Math.sin(a.p * 0.9 + a.i) * 14; } else { vx = Math.sin(a.p * 1.5 + a.i) * 40; vy = 34 * a.s; } }
      else if (art === 'glitzer') { vx = Math.sin(a.p * 0.3 + a.i) * 6; vy = -6; }
      else if (art === 'herz') { vx = Math.sin(a.p + a.i) * 14; vy = -18 * a.s; }
      else if (art === 'glut') { vx = Math.sin(a.p * 2 + a.i) * 22; vy = -62 * a.s; }
      a.x += vx * dt * k; a.y += vy * dt * k;
      const x = (((a.x - cam.x * T * 0.7) % bw) + bw) % bw - 30, y = ((a.y % bh) + bh) % bh - 30;
      if (art === 'falter') {
        const f = ['#ff7ce8', '#ffd23f', '#7cc4ff', '#ffffff'][a.i % 4], flug = Math.abs(Math.sin(a.p * 11)) * 0.65 + 0.35, r = T * 0.17 * a.s;
        g.save(); g.translate(x, y); g.fillStyle = f;
        for (const seite of [-1, 1]) { g.beginPath(); g.ellipse(seite * r * 0.55 * flug, -r * 0.25, r * 0.6 * flug, r * 0.5, seite * 0.5, 0, Math.PI * 2); g.ellipse(seite * r * 0.4 * flug, r * 0.35, r * 0.38 * flug, r * 0.32, -seite * 0.4, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.55)'; kreis(-r * 0.55 * flug, -r * 0.3, r * 0.14 * flug, 'rgba(255,255,255,.55)'); kreis(r * 0.55 * flug, -r * 0.3, r * 0.14 * flug, 'rgba(255,255,255,.55)');
        g.fillStyle = '#3a2a1a'; g.fillRect(-1.5, -r * 0.55, 3, r * 1.1); g.restore();
      } else if (art === 'sand') { g.fillStyle = 'rgba(255,241,200,.4)'; g.fillRect(x, y, T * 0.35 * a.s, Math.max(1, T * 0.025)); }
      else if (art === 'schnee') kreis(x, y, T * 0.045 * a.s + 1, 'rgba(255,255,255,.85)');
      else if (licht) { const an = Math.sin(a.p * 3 + a.i) * 0.5 + 0.5; kreis(x, y, T * 0.18, `rgba(220,255,120,${0.18 * an})`); kreis(x, y, T * 0.04 + 1, `rgba(240,255,170,${0.5 + an * 0.5})`); }
      else if (art === 'blatt') { g.save(); g.translate(x, y); g.rotate(a.p * 2 + a.i); g.fillStyle = ['#e8a33d', '#c9662a', '#8fbf4a'][a.i % 3]; g.beginPath(); g.ellipse(0, 0, T * 0.1, T * 0.05, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      else if (art === 'glitzer') { const an = Math.max(0, Math.sin(a.p * 2.5 + a.i)); if (an > 0.05) { g.globalAlpha = an; stern(x, y, T * 0.12 * a.s, a.i % 3 ? '#c7a8ff' : '#ffffff', 8, 0.25); g.globalAlpha = 1; } }
      else if (art === 'herz') { g.globalAlpha = 0.7; g.fillStyle = a.i % 2 ? '#ff7cc0' : '#ffffff'; const r = T * 0.07 * a.s; g.beginPath(); g.arc(x - r, y, r, Math.PI, 0); g.arc(x + r, y, r, Math.PI, 0); g.lineTo(x, y + r * 2.2); g.fill(); g.globalAlpha = 1; }
      else if (art === 'glut') { const an = Math.sin(a.p * 9 + a.i) * 0.3 + 0.7; kreis(x, y, T * 0.05 * a.s + 1, a.i % 3 ? `rgba(255,150,40,${an})` : `rgba(255,230,120,${an})`); }
    }
  }

  function muenze(m, i, cam) {
    const T = cam.T, x = (m.x - cam.x) * T, y = (m.y - cam.y) * T, sx = Math.abs(Math.cos(t * 3 + m.x * 0.7)) * 0.85 + 0.15;
    g.fillStyle = '#c98a00'; g.beginPath(); g.ellipse(x, y, T * 0.3 * sx, T * 0.36, 0, 0, Math.PI * 2); g.fill(); umriss(Math.max(1, T * 0.035));
    g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, y, T * 0.22 * sx, T * 0.28, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff3a6'; g.fillRect(x - T * 0.04 * sx, y - T * 0.16, T * 0.08 * sx + 1, T * 0.32);
    if (((t + i * 0.37) % 2.5) < 0.25) stern(x + T * 0.18, y - T * 0.22, T * 0.12, '#fff');
  }

  function portal(w, cam) {
    const T = cam.T, z = w.level.ziel, x = (z.x + 0.5 - cam.x) * T, y = (z.y + 0.6 - cam.y) * T;
    if (w.zielOffen) { const leuchten = g.createRadialGradient(x, y, 0, x, y, T * 1.8); leuchten.addColorStop(0, 'rgba(180,240,255,.55)'); leuchten.addColorStop(1, 'rgba(180,240,255,0)'); g.fillStyle = leuchten; g.fillRect(x - T * 2, y - T * 2, T * 4, T * 4); }
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = w.zielOffen ? ['#7cf2ff', '#b47cff', '#ff7ce8', '#ffffff'][i] : 'rgba(150,150,150,.6)'; g.lineWidth = T * 0.12;
      g.beginPath(); g.ellipse(x, y, T * (0.9 - i * 0.18), T * (1.4 - i * 0.25), Math.sin(t * 2 + i) * 0.3, t * (i % 2 ? -3 : 3), t * (i % 2 ? -3 : 3) + Math.PI * 1.6); g.stroke();
    }
    if (w.zielOffen) for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.256; stern(x + Math.cos(a) * T * 1.1, y + Math.sin(a) * T * 1.5, T * 0.1, '#fff'); }
    else { g.fillStyle = '#fff'; g.font = `bold ${Math.round(T * 0.6)}px Inter`; g.textAlign = 'center'; g.fillText('🔒', x, y + T * 0.2); }
  }

  // Staub beim Laufen/Landen, Funkeln beim Münzensammeln (nur Optik, aus dem Zustand abgeleitet)
  function effekte(w, spieler, dt) {
    for (const s of spieler) {
      const m = merk.get(s.nr) || { boden: true, landung: 0, takt: 0 };
      m.landung = Math.max(0, m.landung - dt * 5);
      if (s.amBoden && !m.boden && !s.tot) { m.landung = 0.22; for (let i = 0; i < 6; i++) partikel.push({ art: 'staub', x: s.x + s.w / 2 + (i - 2.5) * 0.12, y: s.y + s.h, vx: (i - 2.5) * 0.8, vy: -0.6, leben: 0.45, max: 0.45 }); }
      m.takt -= dt;
      if (s.amBoden && Math.abs(s.vx) > 6 && m.takt <= 0) { m.takt = 0.2; partikel.push({ art: 'staub', x: s.x + s.w / 2 - Math.sign(s.vx) * 0.3, y: s.y + s.h, vx: -Math.sign(s.vx) * 0.8, vy: -0.8, leben: 0.35, max: 0.35 }); }
      m.boden = s.amBoden; merk.set(s.nr, m);
    }
    w.muenzen.forEach((mu, i) => {
      const vorher = muenzStand.get(i); muenzStand.set(i, mu.da);
      if (vorher && !mu.da) for (let k = 0; k < 6; k++) partikel.push({ art: 'stern', x: mu.x, y: mu.y, vx: Math.cos(k) * 3, vy: Math.sin(k) * 3 - 1, leben: 0.5, max: 0.5 });
    });
  }

  // Comic-Schriften (+100, POW!, COMBO) und Level-Banner
  const schrift = (px) => `${Math.round(px)}px "Lilita One", Inter, sans-serif`;
  function texteZeichnen(cam, dt) {
    const T = cam.T;
    for (const s of texte) {
      s.leben -= dt; s.y -= dt * (s.knall ? 0.3 : 1.4);
      const p = 1 - s.leben / s.max, gross = p < 0.15 ? 0.4 + (p / 0.15) * 0.9 : 1.3 - Math.min(0.3, (p - 0.15) * 1.2), x = (s.x - cam.x) * T, y = (s.y - cam.y) * T;
      g.globalAlpha = Math.min(1, s.leben / (s.max * 0.35));
      if (s.knall) { g.save(); g.translate(x, y); g.rotate(s.dreh); stern(0, 0, T * 0.85 * gross, '#ffffff', 16, 0.62); g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (i % 2 ? 0.62 : 1) * T * 0.85 * gross; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); umriss(Math.max(2, T * 0.06), '#2a1206'); stern(0, 0, T * 0.6 * gross, '#ffd23f', 16, 0.65); g.restore(); }
      g.font = schrift(T * s.groesse * gross); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = Math.max(3, T * 0.13 * s.groesse); g.strokeStyle = '#2a1206'; g.lineJoin = 'round'; g.strokeText(s.txt, x, y); g.fillStyle = s.farbe; g.fillText(s.txt, x, y);
      g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
    }
    for (let i = texte.length - 1; i >= 0; i--) if (texte[i].leben <= 0) texte.splice(i, 1);
  }
  let banner = null;
  function bannerZeichnen(W, H, dt) {
    banner.zeit += dt; const z = banner.zeit;
    if (z > 2.3) { banner = null; return; }
    const rein = 1 - (1 - Math.min(1, z / 0.4)) ** 3, raus = z > 1.8 ? ((z - 1.8) / 0.5) ** 2 : 0;
    const h = H * 0.17, x = W / 2 - (1 - rein) * W + raus * W, y = H * 0.34;
    g.save(); g.globalAlpha = 1 - raus * 0.6; g.translate(x, y); g.rotate(-0.04);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.roundRect(-W * 0.36 + 6, -h / 2 + 8, W * 0.72, h, h * 0.3); g.fill();
    const v = g.createLinearGradient(0, -h / 2, 0, h / 2); v.addColorStop(0, '#ffe680'); v.addColorStop(1, '#ffb020');
    g.fillStyle = v; g.beginPath(); g.roundRect(-W * 0.36, -h / 2, W * 0.72, h, h * 0.3); g.fill(); umriss(Math.max(3, h * 0.06), '#2a1206');
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = schrift(h * 0.46); g.lineWidth = h * 0.08; g.strokeStyle = '#fff'; g.strokeText(banner.titel, 0, -h * 0.08); g.fillStyle = '#5a1e00'; g.fillText(banner.titel, 0, -h * 0.08);
    g.font = `800 ${Math.round(h * 0.2)}px Inter, sans-serif`; g.fillStyle = '#5a1e00'; g.fillText(banner.unter, 0, h * 0.3);
    g.restore(); g.textBaseline = 'alphabetic';
  }
  let vignette = null;
  function rand(look, W, H) {
    const staerke = look.deko === 'kristall' || look.deko === 'turm' ? 0.5 : 0.26;
    if (!vignette || vignette.width !== W || vignette.height !== H || vignette.staerke !== staerke) {
      vignette = malen(neueLeinwand(W, H), () => { const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${staerke})`); g.fillStyle = v; g.fillRect(0, 0, W, H); });
      vignette.staerke = staerke;
    }
    g.drawImage(vignette, 0, 0);
  }

  return {
    funkeln(x, y, farbe = '#ffe14d', n = 10, kraft = 6) { for (let i = 0; i < n; i++) partikel.push({ art: 'punkt', x, y, vx: (Math.random() - 0.5) * kraft, vy: (Math.random() - 0.9) * kraft, leben: 0.6 + Math.random() * 0.4, max: 1, farbe }); },
    text(x, y, txt, farbe = '#ffffff', groesse = 0.6) { texte.push({ x, y, txt, farbe, groesse, leben: 0.95, max: 0.95 }); },
    knall(x, y, txt = 'POW!') { texte.push({ x, y, txt, farbe: '#e8202a', groesse: 0.42, leben: 0.45, max: 0.45, knall: true, dreh: (Math.random() - 0.5) * 0.5 }); },
    banner(titel, unter) { banner = { titel, unter, zeit: 0 }; },
    zeichnen(w, spieler, cam, ich, dt, wackeln = 0) {
      t += dt;
      const W = canvas.width, H = canvas.height, T = cam.T, look = LOOK[w.level.thema] || LOOK.wiese;
      const wx = wackeln ? (Math.random() - 0.5) * wackeln * T : 0, wy = wackeln ? (Math.random() - 0.5) * wackeln * T * 0.6 : 0;
      effekte(w, spieler, dt);
      g.save(); g.translate(wx, wy);
      hintergrund(look, cam, W, H);
      kacheln(w, look, cam, W, H);
      umgebung(look, cam, W, H, dt);
      portal(w, cam);
      w.muenzen.forEach((m, i) => { if (m.da) muenze(m, i, cam); });
      const sx = (x) => (x - cam.x) * T, sy = (y) => (y - cam.y) * T;
      for (const it of w.items) {
        const x = sx(it.x + 0.4), y = sy(it.y + 0.55) + Math.sin(t * 4 + it.x) * T * 0.08;
        g.save(); g.translate(x, y); g.rotate(t * 1.5); g.fillStyle = 'rgba(255,240,150,.35)'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(T * 0.8, -T * 0.12); g.lineTo(T * 0.8, T * 0.12); g.fill(); } g.restore();
        kreis(x, y, T * 0.5, 'rgba(255,255,255,.4)');
        g.font = `${Math.round(T * 0.85)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ITEM_EMOJI[it.art] || '🎁', x, y); g.textBaseline = 'alphabetic';
      }
      for (const e of w.gegner) if (e.lebt) F.gegner(e, sx(e.x), sy(e.y), e.w * T, e.h * T, t);
      for (const k of w.kugeln) F.kugel(k, sx(k.x), sy(k.y), k.w * T, t);
      for (const f of w.funken) { kreis(sx(f.x), sy(f.y), T * 0.24, 'rgba(255,225,77,.35)'); stern(sx(f.x), sy(f.y), T * 0.2, Math.floor(t * 20) % 2 ? '#ffe14d' : '#ff8a00'); }
      if (w.boss?.lebt && !(w.boss.schutz > 0 && Math.floor(t * 16) % 2)) F.boss(w.boss, sx(w.boss.x), sy(w.boss.y), w.boss.w * T, w.boss.h * T, t);
      for (const s of spieler) {
        if ((s.tot && s.respawn < 0) || (s.unverwundbar > 0 && Math.floor(t * 14) % 2)) continue;
        const mx = sx(s.x + s.w / 2), my = sy(s.y + s.h / 2);
        if (s.stern > 0 && !s.tot) { kreis(mx, my, T * (0.95 + Math.sin(t * 12) * 0.08), `hsla(${(t * 540) % 360},100%,62%,.45)`); if (Math.random() < 0.5) partikel.push({ art: 'stern', x: s.x + Math.random() * s.w, y: s.y + Math.random() * s.h, vx: 0, vy: -1, leben: 0.4, max: 0.4 }); }
        if (s.magnet > 0 && !s.tot) { g.strokeStyle = `rgba(255,90,90,${0.25 + Math.sin(t * 8) * 0.15})`; g.lineWidth = Math.max(2, T * 0.05); g.beginPath(); g.arc(mx, my, T * (1.6 + ((t * 1.5) % 1) * 0.8), 0, Math.PI * 2); g.stroke(); }
        if (s.blitz > 0 && !s.tot && Math.abs(s.vx) > 6) partikel.push({ art: 'blitz', x: s.x + s.w / 2 - Math.sign(s.vx) * 0.4, y: s.y + 0.2 + Math.random() * s.h * 0.7, vx: -Math.sign(s.vx) * 4, vy: 0, leben: 0.25, max: 0.25 });
        if (s.ballon > 0 && !s.tot) {   // 🎈 Ballon über dem Kopf
          const bx = mx + Math.sin(t * 3) * T * 0.15, by = sy(s.y) - T * 1.1;
          g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, T * 0.025); g.beginPath(); g.moveTo(mx, sy(s.y) - T * 0.1); g.quadraticCurveTo(mx - T * 0.15, by + T * 0.6, bx, by + T * 0.42); g.stroke();
          g.fillStyle = '#ff3b5c'; g.beginPath(); g.ellipse(bx, by, T * 0.34, T * 0.42, 0, 0, Math.PI * 2); g.fill(); umriss(Math.max(1.5, T * 0.04));
          kreis(bx - T * 0.11, by - T * 0.14, T * 0.08, 'rgba(255,255,255,.7)');
        }
        F.held(s, sx(s.x), sy(s.y), s.w * T, s.h * T, t + s.nr * 1.7, merk.get(s.nr)?.landung || 0);
        if (spieler.length > 1 && s !== ich) { g.font = `800 ${Math.round(T * 0.32)}px Inter, sans-serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(heldName(s), sx(s.x + s.w / 2) + 1, sy(s.y) - T * 0.45 + 1); g.fillStyle = '#fff'; g.fillText(heldName(s), sx(s.x + s.w / 2), sy(s.y) - T * 0.45); }
      }
      for (const p of partikel) {
        p.leben -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.art === 'staub' ? 0 : 20) * dt;
        const a = Math.max(0, p.leben / p.max); g.globalAlpha = a;
        if (p.art === 'staub') kreis(sx(p.x), sy(p.y), T * (0.1 + (1 - a) * 0.16), 'rgba(255,255,255,.55)');
        else if (p.art === 'stern') stern(sx(p.x), sy(p.y), T * 0.16, '#fff6b0');
        else if (p.art === 'blitz') { g.fillStyle = '#ffe14d'; g.fillRect(sx(p.x) - T * 0.3, sy(p.y), T * 0.6 * a, Math.max(2, T * 0.05)); }
        else kreis(sx(p.x), sy(p.y), T * 0.09, p.farbe);
      }
      g.globalAlpha = 1;
      for (let i = partikel.length - 1; i >= 0; i--) if (partikel[i].leben <= 0) partikel.splice(i, 1);
      texteZeichnen(cam, dt);
      g.restore();
      rand(look, W, H);
      if (banner) bannerZeichnen(W, H, dt);
    },
  };
}
