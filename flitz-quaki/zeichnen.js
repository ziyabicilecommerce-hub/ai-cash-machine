// Flitz & Quaki – Zeichnen auf Canvas: eigene Figuren (Fuchs Flitz, Frosch Quaki, Baron Blechbart), Welten, Effekte.
import { HOEHE } from './level.js?v=1';

export const LOOK = {
  wiese: { himmel: ['#6ec6ff', '#d9f2ff'], berge: '#9fd7a8', huegel: '#6cc27a', boden: '#7a4b26', oben: '#57c84d', stein: '#b07a4a' },
  wueste: { himmel: ['#ffb36b', '#ffe8b8'], berge: '#e7b77a', huegel: '#d99a52', boden: '#c98b45', oben: '#f2d07a', stein: '#b9773a' },
  eis: { himmel: ['#8ab8ff', '#eaf4ff'], berge: '#c7dcf5', huegel: '#a9c8ee', boden: '#6f8fb5', oben: '#ffffff', stein: '#8fb3d9' },
  wald: { himmel: ['#2f5a4a', '#9cc7a4'], berge: '#3e7058', huegel: '#2f5d47', boden: '#4a3424', oben: '#3f9b4c', stein: '#6b5a48' },
  hoehle: { himmel: ['#1b1530', '#3b2c63'], berge: '#2b2148', huegel: '#3a2d61', boden: '#3b3352', oben: '#7d6bd6', stein: '#5a4f80' },
  wolken: { himmel: ['#ff9ad5', '#ffe3f4'], berge: '#ffffff', huegel: '#ffeaf6', boden: '#f2c9e6', oben: '#ffffff', stein: '#e7b6dc' },
  burg: { himmel: ['#2a0f12', '#6b1f1f'], berge: '#3a1a1d', huegel: '#4a2024', boden: '#4b4550', oben: '#6c6478', stein: '#5b5563' },
};

export function zeichner(canvas) {
  const g = canvas.getContext('2d');
  let t = 0;
  const partikel = [];
  const kreis = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const rund = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  function hintergrund(look, camX, T, W, H) {
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, look.himmel[0]); grad.addColorStop(1, look.himmel[1]);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (const [faktor, farbe, hoehe, welle] of [[0.15, look.berge, 0.55, 0.011], [0.35, look.huegel, 0.68, 0.019]]) {
      g.fillStyle = farbe; g.beginPath(); g.moveTo(0, H);
      for (let px = 0; px <= W; px += 8) { const wx = px + camX * T * faktor; g.lineTo(px, H * hoehe - Math.sin(wx * welle) * H * 0.08 - Math.sin(wx * welle * 2.7) * H * 0.04); }
      g.lineTo(W, H); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 6; i++) { const cx = ((i * 337 - camX * T * 0.08) % (W + 300) + W + 300) % (W + 300) - 150, cy = H * (0.1 + (i % 3) * 0.08); kreis(cx, cy, T * 0.9, g.fillStyle); kreis(cx + T, cy + 4, T * 0.7, g.fillStyle); kreis(cx - T, cy + 6, T * 0.6, g.fillStyle); }
  }

  function kacheln(w, look, camX, T, W) {
    const von = Math.max(0, Math.floor(camX) - 1), bis = Math.min(w.level.breite - 1, Math.ceil(camX + W / T) + 1);
    for (let ty = 0; ty < HOEHE; ty++) for (let tx = von; tx <= bis; tx++) {
      const c = w.kacheln[ty][tx]; if (c === '.') continue;
      const x = (tx - camX) * T, y = ty * T;
      if (c === '#') {
        g.fillStyle = look.boden; g.fillRect(x, y, T + 1, T + 1);
        g.fillStyle = 'rgba(0,0,0,.08)'; if ((tx + ty) % 2) g.fillRect(x + T * 0.2, y + T * 0.3, T * 0.25, T * 0.2);
        if (w.kacheln[ty - 1]?.[tx] !== '#') { g.fillStyle = look.oben; g.fillRect(x, y, T + 1, T * 0.28); g.fillRect(x + T * 0.15, y + T * 0.26, T * 0.2, T * 0.1); }
      } else if (c === 'B') {
        rund(x + 1, y + 1, T - 2, T - 2, T * 0.12, look.stein);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, T - 8, T - 8);
      } else if (c === 'G') {
        const hupf = Math.sin(t * 4 + tx) * T * 0.04;
        rund(x + 2, y + 2 + hupf, T - 4, T - 4, T * 0.15, '#a64dff');
        g.fillStyle = '#ffd23f'; g.fillRect(x + T * 0.42, y + 2 + hupf, T * 0.16, T - 4); g.fillRect(x + 2, y + T * 0.42 + hupf, T - 4, T * 0.16);
        kreis(x + T * 0.5, y + T * 0.2 + hupf, T * 0.12, '#fff3a6');
      } else if (c === 'X') rund(x + 2, y + 2, T - 4, T - 4, T * 0.15, '#7d7690');
      else if (c === 'S') {
        g.fillStyle = '#d9dde8';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + i * T / 3, y + T); g.lineTo(x + i * T / 3 + T / 6, y + T * 0.25); g.lineTo(x + (i + 1) * T / 3, y + T); g.fill(); }
      } else if (c === 'L') {
        g.fillStyle = '#ff5a1f'; g.fillRect(x, y + T * 0.2, T + 1, T * 0.8);
        g.fillStyle = '#ffc23f'; g.fillRect(x, y + T * 0.2 + Math.sin(t * 5 + tx) * T * 0.08, T + 1, T * 0.12);
      } else if (c === '=') {
        rund(x, y, T, T * 0.35, T * 0.1, look.stein); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y + 2, T - 4, T * 0.08);
      } else if (c === 'K') {
        rund(x + 2, y + T * 0.15, T - 4, T * 0.85, T * 0.2, '#2c2a33'); kreis(x + T / 2, y + T * 0.5, T * 0.22, '#111'); kreis(x + T / 2, y + T * 0.5, T * 0.1, '#ff4f4f');
      }
    }
    for (const p of w.plattformen) { const x = (p.px - camX) * T, y = p.py * T; rund(x, y, p.b * T, T * 0.4, T * 0.15, '#8c5a2e'); g.fillStyle = '#c88a4a'; g.fillRect(x + 3, y + 3, p.b * T - 6, T * 0.1); }
  }

  // Held: Fuchs (nr 0, orange) oder Frosch (nr 1, grün) – eigene, einfache Figuren
  function held(s, camX, T, istIch) {
    if (s.tot && s.respawn < 0) return;
    if (s.unverwundbar > 0 && Math.floor(t * 14) % 2) return;
    const x = (s.x - camX) * T, y = s.y * T, w = s.w * T, h = s.h * T, b = s.blick;
    const fuchs = s.nr === 0, haupt = fuchs ? '#ff7a1a' : '#3ccf5b', hell = fuchs ? '#fff1e0' : '#c8f7a8';
    g.save(); g.translate(x + w / 2, y + h);
    if (s.tot) g.rotate(Math.PI);
    const schritt = s.amBoden && Math.abs(s.vx) > 0.5 ? Math.sin(s.lauf * 2.4) : 0;
    const quetsch = s.amBoden ? 1 : s.vy < 0 ? 1.08 : 0.94;
    g.scale(b, 1);
    if (s.schild) kreis(0, -h * 0.5, h * 0.85, 'rgba(120,220,255,.28)');
    g.fillStyle = '#222'; g.fillRect(-w * 0.32 + schritt * w * 0.12, -h * 0.18, w * 0.22, h * 0.18); g.fillRect(w * 0.1 - schritt * w * 0.12, -h * 0.18, w * 0.22, h * 0.18);
    if (s.schuhe) { g.fillStyle = '#ff2fa8'; g.fillRect(-w * 0.36 + schritt * w * 0.12, -h * 0.08, w * 0.3, h * 0.1); g.fillRect(w * 0.06 - schritt * w * 0.12, -h * 0.08, w * 0.3, h * 0.1); }
    rund(-w * 0.45, -h * 0.85 * quetsch, w * 0.9, h * 0.7 * quetsch, w * 0.3, haupt);
    rund(-w * 0.28, -h * 0.62 * quetsch, w * 0.56, h * 0.42 * quetsch, w * 0.2, hell);
    if (fuchs) {
      g.fillStyle = haupt; g.beginPath(); g.moveTo(-w * 0.45, -h * 0.5); g.quadraticCurveTo(-w * 1.1, -h * 0.55, -w * 0.9, -h * 0.95); g.quadraticCurveTo(-w * 0.75, -h * 0.6, -w * 0.4, -h * 0.4); g.fill();
      kreis(-w * 0.88, -h * 0.9, w * 0.13, '#fff');
      g.beginPath(); g.moveTo(-w * 0.32, -h * 0.82 * quetsch); g.lineTo(-w * 0.18, -h * 1.12 * quetsch); g.lineTo(-w * 0.02, -h * 0.84 * quetsch); g.fill();
      g.beginPath(); g.moveTo(w * 0.08, -h * 0.84 * quetsch); g.lineTo(w * 0.24, -h * 1.12 * quetsch); g.lineTo(w * 0.38, -h * 0.82 * quetsch); g.fill();
    } else {
      kreis(-w * 0.18, -h * 0.85 * quetsch, w * 0.2, haupt); kreis(w * 0.22, -h * 0.85 * quetsch, w * 0.2, haupt);
      kreis(-w * 0.18, -h * 0.87 * quetsch, w * 0.12, '#fff'); kreis(w * 0.22, -h * 0.87 * quetsch, w * 0.12, '#fff');
    }
    kreis(w * 0.2, -h * (fuchs ? 0.66 : 0.86) * quetsch, w * 0.07, '#111');
    if (fuchs) kreis(w * 0.45, -h * 0.55 * quetsch, w * 0.07, '#111');
    else { g.strokeStyle = '#1d6b2a'; g.lineWidth = 2; g.beginPath(); g.arc(w * 0.12, -h * 0.58 * quetsch, w * 0.18, 0.2, 1.4); g.stroke(); }
    if (s.funken) kreis(w * 0.5, -h * 0.35, w * 0.12 + Math.sin(t * 12) * w * 0.03, '#ffe14d');
    g.restore();
    if (istIch === false) { g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `bold ${Math.round(T * 0.35)}px Inter, sans-serif`; g.textAlign = 'center'; g.fillText(fuchs ? 'Flitz' : 'Quaki', x + w / 2, y - T * 0.35); }
  }

  function gegner(e, camX, T) {
    if (!e.lebt) return;
    const x = (e.x - camX) * T, y = e.y * T, w = e.w * T, h = e.h * T;
    const r = e.vx > 0 ? 1 : -1;
    if (e.typ === 'mampfer') { rund(x, y + h * 0.15, w, h * 0.85, w * 0.35, '#8e4dff'); kreis(x + w * (0.5 + r * 0.2), y + h * 0.4, w * 0.14, '#fff'); kreis(x + w * (0.5 + r * 0.24), y + h * 0.42, w * 0.07, '#111'); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) g.fillRect(x + w * (0.25 + i * 0.18), y + h * 0.68, w * 0.1, h * 0.12); }
    else if (e.typ === 'igel') { g.fillStyle = '#5a3a24'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + w * i / 5, y + h * 0.5); g.lineTo(x + w * (i + 0.5) / 5, y - h * 0.1); g.lineTo(x + w * (i + 1) / 5, y + h * 0.5); g.fill(); } rund(x, y + h * 0.35, w, h * 0.65, w * 0.3, '#8b5e3c'); kreis(x + w * (0.5 + r * 0.32), y + h * 0.62, w * 0.08, '#111'); }
    else if (e.typ === 'springer') { const q = e.amBoden ? 0.85 : 1.1; rund(x, y + h * (1 - q), w, h * q, w * 0.45, '#26c6da'); kreis(x + w * 0.35, y + h * (1.05 - q * 0.6), w * 0.1, '#fff'); kreis(x + w * 0.65, y + h * (1.05 - q * 0.6), w * 0.1, '#fff'); }
    else if (e.typ === 'flatter') { const f = Math.sin(t * 18) * h * 0.5; g.fillStyle = '#3d2a5c'; g.beginPath(); g.moveTo(x + w / 2, y + h / 2); g.lineTo(x - w * 0.3, y + f); g.lineTo(x + w * 0.2, y + h * 0.8); g.fill(); g.beginPath(); g.moveTo(x + w / 2, y + h / 2); g.lineTo(x + w * 1.3, y + f); g.lineTo(x + w * 0.8, y + h * 0.8); g.fill(); kreis(x + w / 2, y + h / 2, w * 0.3, '#5b3f86'); kreis(x + w * 0.42, y + h * 0.45, w * 0.06, '#ffeb3b'); kreis(x + w * 0.58, y + h * 0.45, w * 0.06, '#ffeb3b'); }
  }

  function kugel(k, camX, T) {
    const x = (k.x - camX) * T, y = k.y * T, r = k.w * T / 2;
    kreis(x + r, y + r, r, k.typ === 'bombe' ? '#222' : '#3a3542');
    if (k.typ === 'bombe') { kreis(x + r * 1.3, y + r * 0.2, r * 0.25, Math.floor(t * 10) % 2 ? '#ff5a1f' : '#ffd23f'); }
    else { kreis(x + r * 0.7, y + r * 0.8, r * 0.18, '#fff'); kreis(x + r * 1.3, y + r * 0.8, r * 0.18, '#fff'); }
  }

  function boss(b, camX, T) {
    if (!b?.lebt) return;
    if (b.schutz > 0 && Math.floor(t * 16) % 2) return;
    const x = (b.x - camX) * T, y = b.y * T, w = b.w * T, h = b.h * T;
    if (b.typ === 'baron') {
      rund(x - w * 0.1, y + h * 0.6, w * 1.2, h * 0.45, w * 0.2, '#6b4423');                       // Dampf-Fass
      g.fillStyle = '#3d2614'; g.fillRect(x - w * 0.1, y + h * 0.75, w * 1.2, h * 0.06);
      for (let i = 0; i < 3; i++) kreis(x + w * (0.2 + i * 0.3), y + h * 1.12 + Math.sin(t * 9 + i) * 4, w * 0.1, 'rgba(230,230,230,.6)');
      rund(x + w * 0.15, y + h * 0.05, w * 0.7, h * 0.6, w * 0.15, '#8d96a6');                    // Blech-Kopf
      g.fillStyle = '#5c6372'; for (let i = 0; i < 6; i++) g.fillRect(x + w * (0.18 + i * 0.11), y + h * 0.4, w * 0.08, h * (0.28 + (i % 2) * 0.1)); // Eisenbart
      kreis(x + w * 0.38, y + h * 0.25, w * 0.08, '#ff3b3b'); kreis(x + w * 0.62, y + h * 0.25, w * 0.08, '#ff3b3b');
      g.fillStyle = '#1a1a22'; g.beginPath(); g.moveTo(x + w * 0.05, y + h * 0.08); g.lineTo(x + w * 0.5, y - h * 0.3); g.lineTo(x + w * 0.95, y + h * 0.08); g.fill(); // Dreispitz
      kreis(x + w * 0.5, y - h * 0.08, w * 0.07, '#ffd23f');
    } else {
      rund(x, y + h * 0.25, w, h * 0.75, w * 0.18, '#6d7686'); rund(x + w * 0.15, y, w * 0.7, h * 0.4, w * 0.12, '#8d96a6');
      kreis(x + w * 0.5, y + h * 0.18, w * 0.11, b.wut > 1 ? '#ff3b3b' : '#ffb03b');
      g.fillStyle = '#4b5260'; g.fillRect(x - w * 0.12, y + h * 0.4, w * 0.16, h * 0.4); g.fillRect(x + w * 0.96, y + h * 0.4, w * 0.16, h * 0.4);
    }
  }

  function portal(w, camX, T) {
    const z = w.level.ziel, x = (z.x + 0.5 - camX) * T, y = (z.y + 0.6) * T;
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = w.zielOffen ? ['#7cf2ff', '#b47cff', '#ff7ce8', '#ffffff'][i] : 'rgba(150,150,150,.6)'; g.lineWidth = T * 0.12;
      g.beginPath(); g.ellipse(x, y, T * (0.9 - i * 0.18), T * (1.4 - i * 0.25), Math.sin(t * 2 + i) * 0.3, t * (i % 2 ? -3 : 3), t * (i % 2 ? -3 : 3) + Math.PI * 1.6); g.stroke();
    }
    if (!w.zielOffen) { g.fillStyle = '#fff'; g.font = `bold ${Math.round(T * 0.6)}px Inter`; g.textAlign = 'center'; g.fillText('🔒', x, y + T * 0.2); }
  }

  return {
    funkeln(x, y, farbe = '#ffe14d', n = 10, kraft = 6) { for (let i = 0; i < n; i++) partikel.push({ x, y, vx: (Math.random() - 0.5) * kraft, vy: (Math.random() - 0.9) * kraft, leben: 0.6 + Math.random() * 0.4, farbe }); },
    zeichnen(w, spieler, camX, ich, dt, wackeln = 0) {
      t += dt;
      const W = canvas.width, H = canvas.height, T = H / HOEHE, look = LOOK[w.level.thema] || LOOK.wiese;
      const wx = wackeln ? (Math.random() - 0.5) * wackeln * T : 0;
      g.save(); g.translate(wx, 0);
      hintergrund(look, camX, T, W, H);
      kacheln(w, look, camX, T, W);
      portal(w, camX, T);
      for (const m of w.muenzen) if (m.da) { const sx = Math.abs(Math.cos(t * 4 + m.x)); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse((m.x - camX) * T, m.y * T, T * 0.28 * sx + 1, T * 0.32, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff6b0'; g.fillRect((m.x - camX) * T - 1, m.y * T - T * 0.18, 2, T * 0.36); }
      for (const it of w.items) { g.font = `${Math.round(T * 0.85)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.fillText({ beere: '🍓', schuhe: '👟', funken: '✨', leben: '💚' }[it.art], (it.x + 0.4 - camX) * T, (it.y + 0.85) * T); }
      for (const e of w.gegner) gegner(e, camX, T);
      for (const k of w.kugeln) kugel(k, camX, T);
      for (const f of w.funken) kreis((f.x - camX) * T, f.y * T, T * 0.18, Math.floor(t * 20) % 2 ? '#ffe14d' : '#ff8a00');
      boss(w.boss, camX, T);
      spieler.forEach((s) => held(s, camX, T, spieler.length > 1 ? s === ich : null));
      for (const p of partikel) { p.leben -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 20 * dt; g.globalAlpha = Math.max(0, p.leben); kreis((p.x - camX) * T, p.y * T, T * 0.09, p.farbe); }
      g.globalAlpha = 1;
      for (let i = partikel.length - 1; i >= 0; i--) if (partikel[i].leben <= 0) partikel.splice(i, 1);
      g.restore();
    },
  };
}
