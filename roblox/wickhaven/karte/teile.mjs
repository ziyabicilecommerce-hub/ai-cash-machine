// Wickhaven – Grundlage der Karte: Teile sammeln, drehen, schieben, als Roblox-XML schreiben.
// Alle Maße in Studs, Y zeigt nach oben. Eine Lage ist { p:[x,y,z], r:[9 Zahlen, zeilenweise] }.
export const MAT = { SmoothPlastic: 272, Neon: 288, Wood: 512, WoodPlanks: 528, Marble: 784, Basalt: 788, Slate: 800, CrackedLava: 804,
  Concrete: 816, Limestone: 820, Granite: 832, Brick: 848, Pebble: 864, Cobblestone: 880, Rock: 896, Metal: 1088, Grass: 1280, LeafyGrass: 1284,
  Sand: 1296, Fabric: 1312, Snow: 1328, Ground: 1360, Ice: 1536, Glacier: 1552, Glass: 1568 };
export const FORM = { Ball: 0, Block: 1, Cylinder: 2 };

export const EINS = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mal = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return o; };
export const drehe = (r, v) => [r[0] * v[0] + r[1] * v[1] + r[2] * v[2], r[3] * v[0] + r[4] * v[1] + r[5] * v[2], r[6] * v[0] + r[7] * v[1] + r[8] * v[2]];
export const rx = (w) => { const c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const ry = (w) => { const c = Math.cos(w), s = Math.sin(w); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const rz = (w) => { const c = Math.cos(w), s = Math.sin(w); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const lage = (x = 0, y = 0, z = 0, r = EINS) => ({ p: [x, y, z], r });
export const mit = (A, B) => { const v = drehe(A.r, B.p); return { p: [A.p[0] + v[0], A.p[1] + v[1], A.p[2] + v[2]], r: mal(A.r, B.r) }; };
export const grad = (g) => g * Math.PI / 180;

export function zufall(saat) { let a = saat >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.zw = (a1, b1) => a1 + (b1 - a1) * f(); f.aus = (l) => l[Math.floor(f() * l.length)]; return f; }

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
/** Farbe leicht heller/dunkler machen (f um 1). */
export const ton = (h, f) => '#' + hex(h).map((c) => Math.max(0, Math.min(255, Math.round(c * f))).toString(16).padStart(2, '0')).join('');

export class Karte {
  constructor() { this.teile = []; this.stapel = [lage()]; this.ordner = ['Karte']; this.punkte = {}; }
  get jetzt() { return this.stapel[this.stapel.length - 1]; }
  /** Alles in fn wird relativ zu dieser Lage gebaut. */
  in(l, fn) { this.stapel.push(mit(this.jetzt, l)); try { return fn(this); } finally { this.stapel.pop(); } }
  gruppe(name, fn) { this.ordner.push(name); try { return fn(this); } finally { this.ordner.pop(); } }
  welt(x, y, z) { return mit(this.jetzt, lage(x, y, z)).p; }
  merke(art, x, y, z, mehr = {}) { (this.punkte[art] ||= []).push({ p: this.welt(x, y, z).map((v) => Math.round(v * 100) / 100), ...mehr }); }
  /** o: fest (Kollision), schatten, trans, spiegel, name, marken[], licht{farbe,weite,staerke}, r (Drehung) */
  teil(art, [sx, sy, sz], [x, y, z], farbe, material = 'SmoothPlastic', o = {}) {
    if (!(material in MAT)) throw new Error('Material unbekannt: ' + material);
    if (!(sx > 0 && sy > 0 && sz > 0)) throw new Error('Größe ungültig: ' + [sx, sy, sz]);
    const l = mit(this.jetzt, lage(x, y, z, o.r || EINS));
    const klein = Math.max(sx, sy, sz) < 5;
    const t = { art, g: [sx, sy, sz], l, farbe, material, fest: o.fest ?? true, schatten: o.schatten ?? !klein, trans: o.trans || 0, spiegel: o.spiegel || 0,
      name: o.name || art, marken: o.marken || [], licht: o.licht || null, ordner: this.ordner.slice(), klasse: art === 'Wedge' ? 'WedgePart' : o.klasse || 'Part' };
    this.teile.push(t); return t;
  }
  block(g, p, f, m, o) { return this.teil('Block', g, p, f, m, o); }
  keil(g, p, f, m, o) { return this.teil('Wedge', g, p, f, m, o); }
  kugel(d, p, f, m, o) { return this.teil('Ball', [d, d, d], p, f, m, o); }
  /** Stehende Säule: Radius r, Höhe h, Mitte bei p. */
  saeule(r, h, p, f, m, o = {}) { return this.teil('Cylinder', [h, r * 2, r * 2], p, f, m, { ...o, r: mal(o.r || EINS, rz(Math.PI / 2)) }); }
  /** Balken von a nach b, Querschnitt w×h. */
  balken(a, b, w, h, f, m, o = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), gier = Math.atan2(d[0], d[2]), nick = -Math.asin(d[1] / len);
    return this.block([w, h, len], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], f, m, { ...o, r: mal(ry(gier), rx(nick)) });
  }
}

/* ---------- Ausgabe als Roblox-Modell (.rbxmx) ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const z = (v) => { const n = Math.round(v * 1e5) / 1e5; return Object.is(n, -0) ? '0' : String(n); };
const c8 = (h) => { const [r, g, b] = hex(h); return (0xFF000000 + r * 65536 + g * 256 + b) >>> 0; };

function teilXml(t, nr) {
  const e = [`<string name="Name">${esc(t.name)}</string>`, '<bool name="Anchored">true</bool>',
    `<bool name="CanCollide">${t.fest}</bool>`, '<bool name="CanTouch">false</bool>', `<bool name="CanQuery">${t.fest}</bool>`, `<bool name="CastShadow">${t.schatten}</bool>`,
    `<CoordinateFrame name="CFrame"><X>${z(t.l.p[0])}</X><Y>${z(t.l.p[1])}</Y><Z>${z(t.l.p[2])}</Z>${t.l.r.map((v, i) => `<R${Math.floor(i / 3)}${i % 3}>${z(v)}</R${Math.floor(i / 3)}${i % 3}>`).join('')}</CoordinateFrame>`,
    `<Color3uint8 name="Color3uint8">${c8(t.farbe)}</Color3uint8>`, `<token name="Material">${MAT[t.material]}</token>`, `<float name="Transparency">${z(t.trans)}</float>`, `<float name="Reflectance">${z(t.spiegel)}</float>`,
    '<token name="TopSurface">0</token>', '<token name="BottomSurface">0</token>', `<Vector3 name="size"><X>${z(t.g[0])}</X><Y>${z(t.g[1])}</Y><Z>${z(t.g[2])}</Z></Vector3>`];
  if (t.klasse !== 'WedgePart') e.push(`<token name="shape">${FORM[t.art]}</token>`);
  if (t.klasse === 'SpawnLocation') e.push('<bool name="Neutral">true</bool>', '<int name="Duration">0</int>');
  if (t.marken.length) e.push(`<BinaryString name="Tags">${Buffer.from(t.marken.join('\0')).toString('base64')}</BinaryString>`);
  const kind = t.licht ? `<Item class="PointLight" referent="L${nr}"><Properties><string name="Name">Schein</string><Color3 name="Color">${hex(t.licht.farbe).map((v, i) => `<${'RGB'[i]}>${z(v / 255)}</${'RGB'[i]}>`).join('')}</Color3><float name="Range">${t.licht.weite}</float><float name="Brightness">${t.licht.staerke ?? 1.4}</float><bool name="Shadows">false</bool></Properties></Item>` : '';
  return `<Item class="${t.klasse}" referent="P${nr}"><Properties>${e.join('')}</Properties>${kind}</Item>`;
}

export function alsXml(karte) {
  const baum = { kinder: new Map(), teile: [] };
  karte.teile.forEach((t, i) => { let k = baum; for (const o of t.ordner) { if (!k.kinder.has(o)) k.kinder.set(o, { kinder: new Map(), teile: [] }); k = k.kinder.get(o); } k.teile.push(teilXml(t, i)); });
  let nr = 0;
  const schreibe = (name, k, tiefe) => `<Item class="${tiefe >= 2 ? 'Model' : 'Folder'}" referent="O${nr++}"><Properties><string name="Name">${esc(name)}</string></Properties>${[...k.kinder].map(([n, q]) => schreibe(n, q, tiefe + 1)).join('\n')}${k.teile.join('\n')}</Item>`;
  return `<roblox version="4">\n${[...baum.kinder].map(([n, q]) => schreibe(n, q, 0)).join('\n')}\n</roblox>\n`;
}
