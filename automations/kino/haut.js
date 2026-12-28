// Oberflächen für die Kino-Szenen: alles berechnet, keine fremden Bilder.
import * as THREE from 'three';

// Fester Zufall: jedes Bild muss bei jedem Lauf gleich aussehen, sonst flackert der Film.
export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const klemme = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const misch = (a, b, t) => a + (b - a) * t;
export const traege = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const RAUSCHEN = /* glsl */`
float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rausch(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;

function rauschfeld(n, saat, oktaven = 5) {
  const feld = new Float32Array(n * n);
  let staerke = 0.5, g = 4;
  for (let o = 0; o < oktaven; o++, g *= 2, staerke *= 0.5) {
    const r = zufall(saat + o * 71), werte = Float32Array.from({ length: g * g }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * g, fy = (y / n) * g, ix = Math.floor(fx), iy = Math.floor(fy);
      const u = weich(0, 1, fx - ix), v = weich(0, 1, fy - iy), w = (a, b) => werte[(b % g) * g + (a % g)];
      feld[y * n + x] += staerke * misch(misch(w(ix, iy), w(ix + 1, iy), u), misch(w(ix, iy + 1), w(ix + 1, iy + 1), u), v);
    }
  }
  return feld;
}

// farbe(h, x, y, r) -> [r,g,b] 0..1; liefert Farb- und Höhenkarte
export function oberflaeche(n, saat, farbe, hoehe = (h) => h) {
  const feld = rauschfeld(n, saat), r = zufall(saat + 999), c = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n, y = Math.floor(i / n) / n, h = feld[i], f = farbe(h, x, y, r()), z = klemme(hoehe(h, x, y)) * 255;
    for (let k = 0; k < 3; k++) { c[i * 4 + k] = klemme(f[k]) * 255; b[i * 4 + k] = z; }
    c[i * 4 + 3] = b[i * 4 + 3] = 255;
  }
  const karte = (d, srgb) => {
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  return { map: karte(c, true), bumpMap: karte(b, false) };
}

export const beton = () => oberflaeche(512, 7, (h, x, y, r) => {
  const streif = weich(0.45, 0.8, h) * weich(0.2, 1, Math.abs(Math.sin(x * 40 + h * 9))), g = 0.30 + h * 0.22 + (r - 0.5) * 0.05 - streif * 0.10;
  return [g * 1.0, g * 0.98, g * 0.94];
}, (h, x, y) => h * 0.8 + 0.2 * Math.abs(Math.sin(x * 90 + h * 20)));

export const tapete = () => oberflaeche(512, 31, (h, x, y, r) => {
  const streifen = Math.sin(x * Math.PI * 24) > 0 ? 0.06 : 0, fleck = weich(0.52, 0.72, h), schmutz = weich(0.75, 1, 1 - y) * 0.12;
  const g = 0.36 + streifen + (r - 0.5) * 0.03 - fleck * 0.16 - schmutz;
  return [g * 0.98, g * 0.90, g * 0.70];
}, (h, x) => 0.5 + h * 0.3 + (Math.sin(x * Math.PI * 24) > 0 ? 0.06 : 0));

export const dielen = () => oberflaeche(512, 53, (h, x, y, r) => {
  const b = Math.floor(x * 7), fuge = Math.abs(x * 7 - b - 0.5) > 0.475 ? 0.12 : 1, ton = 0.8 + 0.35 * Math.abs(Math.sin(b * 12.9)), maser = Math.sin((y * 6 + h * 5 + b) * 20) * 0.03;
  const g = (0.20 + h * 0.12 + maser + (r - 0.5) * 0.02) * ton * fuge;
  return [g * 1.25, g * 0.86, g * 0.58];
}, (h, x) => { const b = Math.floor(x * 7); return Math.abs(x * 7 - b - 0.5) > 0.475 ? 0 : 0.6 + h * 0.3; });

export const asphalt = () => oberflaeche(512, 91, (h, x, y, r) => { const g = 0.05 + h * 0.05 + r * 0.035; return [g, g, g * 1.08]; }, (h, x, y) => h);
