// Untertitel und Uhr: grosse, breite Schrift, immer nur ein kurzer Satzteil, das gesprochene Wort leuchtet.
import * as THREE from 'three';

const KRAFT = new Set(['licht', 'aus', 'nie', 'zwölf', 'niemand', 'jemand', 'nachbar', 'hinter', 'einer', 'drei']);
export function teilen(worte, max = 16) {                    // Satzteile: Punkt trennt, sonst nach Laenge
  const z = []; let a = [];
  for (const w of worte) { if (a.length && [...a, w].map((x) => x[0]).join(' ').length > max) { z.push(a); a = []; } a.push(w); if (/[.!?]$/.test(w[0])) { z.push(a); a = []; } }
  if (a.length) z.push(a); return z.map((x) => ({ an: x[0][1], aus: x[x.length - 1][2], worte: x }));
}
export class Schrift {
  constructor(b, h, worte) {
    this.c = document.createElement('canvas'); this.c.width = b; this.c.height = h; this.x = this.c.getContext('2d'); this.f = b / 1080; this.teile = teilen(worte);
    this.textur = new THREE.CanvasTexture(this.c); this.textur.minFilter = THREE.LinearFilter; this.textur.generateMipmaps = false; this.textur.premultiplyAlpha = false; this.stand = '';
  }
  /** extra: { zahl, zahlRot, schluss: Text am Ende, schlussFarbe, kraft: Set betonter Woerter } */
  zeichnen(t, extra = {}) {
    const i = this.teile.findIndex((p, k) => t >= p.an - 0.06 && t < Math.min(p.aus + 0.28, this.teile[k + 1]?.an - 0.06 || 1e9)), p = this.teile[i], j = p ? p.worte.filter((w) => t >= w[1] - 0.04).length : 0;
    const auf = p ? Math.min(1, Math.round(Math.max(0, t - p.an + 0.06) / 0.16 * 6) / 6) : 0, uhr = extra.schluss || '', kraft = extra.kraft || KRAFT;
    const zahl = extra.zahl || 0, s = [i, j, auf, uhr, zahl].join(); if (s === this.stand) return; this.stand = s;
    const { x, c, f } = this; x.clearRect(0, 0, c.width, c.height); x.textAlign = 'left'; x.textBaseline = 'middle';
    if (uhr) { x.textAlign = 'center'; x.font = `640 ${190 * f}px KinoSchrift`; x.fontStretch = 'expanded'; x.fillStyle = x.shadowColor = extra.schlussFarbe || '#ff3b22'; x.shadowBlur = 60 * f; for (let g = 190; x.measureText(uhr).width > c.width * 0.86; g *= 0.95) x.font = `640 ${g * f}px KinoSchrift`; x.fillText(uhr, c.width / 2, c.height * 0.47); x.shadowBlur = 0; this.textur.needsUpdate = true; return; }
    if (zahl) { x.textAlign = 'center'; x.font = `200 ${330 * f}px KinoSchrift`; x.fontStretch = 'normal'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 40 * f; x.fillStyle = (extra.zahlRot ?? zahl === 1) ? '#ff4a26' : 'rgba(255,240,220,.94)'; for (let g = 330; x.measureText(String(zahl)).width > c.width * 0.8; g *= 0.95) x.font = `200 ${g * f}px KinoSchrift`; x.fillText(String(zahl), c.width / 2, c.height * 0.235); x.shadowBlur = 0; x.textAlign = 'left'; }
    if (p) {
      const y = c.height * 0.685 + (1 - auf) * 26 * f; let g = 92 * f; const satz = p.worte.map((w) => w[0].replace(/[.…]+$/, '').toUpperCase());
      const setze = () => { x.font = `850 ${g}px KinoSchrift`; x.fontStretch = 'semi-expanded'; }; setze(); const luecke = () => g * 0.27, breite = () => satz.reduce((a, w) => a + x.measureText(w).width, 0) + luecke() * (satz.length - 1);
      while (breite() > c.width * 0.84) { g *= 0.95; setze(); }
      let l = (c.width - breite()) / 2; x.globalAlpha = auf;
      satz.forEach((w, k) => { const da = k < j, kern = kraft.has(w.toLowerCase()), jetzt = k === j - 1;
        x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 26 * f; x.shadowOffsetY = 4 * f; x.fillStyle = da ? (jetzt ? (kern ? '#ff4a26' : '#ffc46b') : '#f4f1ea') : 'rgba(244,241,234,.34)';
        x.lineJoin = 'round'; x.lineWidth = 13 * f; x.strokeStyle = 'rgba(0,0,0,.62)'; x.strokeText(w, l, y); x.shadowBlur = 8 * f; x.fillText(w, l, y);   // dunkler Rand: lesbar auch auf Schnee und Weizen
         l += x.measureText(w).width + luecke(); });
      x.globalAlpha = 1; x.shadowBlur = 0; x.shadowOffsetY = 0;
    }
    this.textur.needsUpdate = true;
  }
}
