// Kiez-Kart – gezeichnete Porträts der Fahrer (Menü, Lobby, Siegerpodest). Gleiches Aussehen wie das 3D-Modell.
import { FAHRER } from './strecken.js?v=6';

const css = (f) => `#${Number(f).toString(16).padStart(6, '0')}`;
const dunkler = (f, k = 0.8) => { const n = Number(f); return css((Math.round(((n >> 16) & 255) * k) << 16) | (Math.round(((n >> 8) & 255) * k) << 8) | Math.round((n & 255) * k)); };
const cache = new Map();

export function portraet(f, groesse = 128) {
  const schluessel = `${f.avatar}-${groesse}`;
  if (cache.has(schluessel)) return cache.get(schluessel);
  const c = document.createElement('canvas'); c.width = c.height = groesse;
  const g = c.getContext('2d'); g.scale(groesse / 100, groesse / 100);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const form = (fuell, baue, rand = true) => { g.beginPath(); baue(); g.fillStyle = fuell; g.fill(); if (rand) { g.lineWidth = 3; g.strokeStyle = '#24160f'; g.stroke(); } };
  const kreis = (x, y, r, fuell, rand = true) => form(fuell, () => g.arc(x, y, r, 0, Math.PI * 2), rand);
  const haut = css(f.haut), haare = css(f.haare), hut = css(f.hut);
  // Schultern
  form(css(f.jacke), () => { g.moveTo(14, 100); g.quadraticCurveTo(16, 78, 50, 76); g.quadraticCurveTo(84, 78, 86, 100); g.closePath(); });
  if (f.zopf) form(haare, () => { g.moveTo(66, 30); g.quadraticCurveTo(92, 34, 86, 70); g.quadraticCurveTo(78, 54, 68, 46); g.closePath(); });
  if (f.kopf === 'dutt') { kreis(28, 22, 11, haare); kreis(72, 22, 11, haare); }
  // Ohren und Kopf
  kreis(22, 52, 6, haut); kreis(78, 52, 6, haut);
  kreis(50, 50, 28, haut);
  // Haare / Kopfbedeckung
  const deckel = (farbe, tief = 44) => form(farbe, () => { g.moveTo(21, tief); g.bezierCurveTo(20, 12, 80, 12, 79, tief); g.quadraticCurveTo(50, tief - 10, 21, tief); g.closePath(); });
  if (!['vollhelm', 'glatze'].includes(f.kopf)) deckel(haare, 46);
  if (f.kopf === 'tuch') { deckel(hut, 40); kreis(22, 40, 4, hut); for (const [x, y] of [[36, 26], [50, 22], [64, 26], [44, 34], [58, 34]]) kreis(x, y, 1.8, '#fff', false); }
  else if (f.kopf === 'helm') { deckel(hut, 40); form('#fff', () => { g.moveTo(44, 19); g.lineTo(56, 19); g.lineTo(55, 34); g.lineTo(45, 34); g.closePath(); }, false); form(dunkler(f.hut), () => g.roundRect(30, 38, 40, 6, 3)); }
  else if (f.kopf === 'muetze') { deckel(hut, 42); form(dunkler(f.hut, 1.25), () => g.roundRect(22, 36, 56, 9, 4)); kreis(50, 14, 7, '#fff'); }
  else if (f.kopf === 'kappe') { deckel(hut, 40); kreis(50, 20, 3, dunkler(f.hut)); }
  else if (f.kopf === 'igel') for (let i = 0; i < 5; i++) form(haare, () => { const x = 28 + i * 11; g.moveTo(x - 7, 34); g.lineTo(x, 10 + Math.abs(i - 2) * 5); g.lineTo(x + 7, 34); g.closePath(); });
  else if (f.kopf === 'glatze') { kreis(25, 44, 8, haare); kreis(75, 44, 8, haare); }
  else if (f.kopf === 'vollhelm') {
    kreis(50, 50, 32, hut);
    form('#111827', () => g.roundRect(26, 40, 48, 20, 10));
    form('rgba(255,255,255,.35)', () => g.roundRect(32, 43, 16, 5, 3), false);
    form('#fff', () => g.roundRect(46, 18, 8, 20, 4), false);
  }
  if (f.kopf !== 'vollhelm') {
    // Augen, Brauen, Nase, Mund
    for (const x of [40, 60]) { form('#fff', () => g.ellipse(x, 52, 5.5, 7, 0, 0, Math.PI * 2)); kreis(x + 0.5, 53, 3, '#1a1420', false); kreis(x + 1.8, 51, 1.1, '#fff', false); }
    g.lineWidth = 3; g.strokeStyle = f.kopf === 'glatze' ? '#bbb' : dunkler(f.haare, 0.9);
    g.beginPath(); g.moveTo(34, 43); g.lineTo(45, 42); g.moveTo(55, 42); g.lineTo(66, 43); g.stroke();
    form(dunkler(f.haut), () => g.ellipse(50, 61, 5, 4, 0, 0, Math.PI * 2));
    if (f.bart) form(haare, () => { g.moveTo(26, 58); g.quadraticCurveTo(28, 84, 50, 84); g.quadraticCurveTo(72, 84, 74, 58); g.quadraticCurveTo(62, 66, 50, 66); g.quadraticCurveTo(38, 66, 26, 58); g.closePath(); });
    g.lineWidth = 2.6; g.strokeStyle = '#24160f'; g.beginPath(); g.arc(50, 66, 7, 0.25, Math.PI - 0.25); g.stroke();
    if (f.sommersprossen) for (const [x, y] of [[34, 60], [37, 63], [63, 60], [66, 63]]) kreis(x, y, 1.1, dunkler(f.haut, 0.65), false);
    if (f.brille) { g.lineWidth = 2.4; g.strokeStyle = '#222'; for (const x of [40, 60]) { g.beginPath(); g.arc(x, 52, 8, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(48, 52); g.lineTo(52, 52); g.stroke(); }
  }
  const url = c.toDataURL();
  cache.set(schluessel, url);
  return url;
}

// <img> für ein Avatar-Emoji (Fallback: das Emoji selbst als Text)
export function kopfBild(avatar, klasse = 'mini') {
  const f = FAHRER.find((x) => x.avatar === avatar);
  if (!f) return String(avatar ?? '').replace(/[&<>"']/g, '');
  return `<img class="${klasse}" src="${portraet(f)}" alt="">`;
}
