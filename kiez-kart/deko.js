// Kiez-Kart – Landschaft neben der Strecke (pro Strecke ein eigener Look) und die Turbo-Felder und Rampen auf der Fahrbahn.
import * as THREE from './three.module.min.js';
import { PROBEN } from './physik.js?v=5';
import { verschmelzen } from './verschmelzen.js?v=5';

const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

function tanne(rnd) {
  const m = new THREE.Group(), h = 6 + rnd() * 8;
  const krone = new THREE.Mesh(new THREE.ConeGeometry(h * 0.35, h, 8), lambert(0x2f6b3a)); krone.position.y = h / 2 + 1;
  const schnee = new THREE.Mesh(new THREE.ConeGeometry(h * 0.16, h * 0.32, 8), lambert(0xffffff)); schnee.position.y = h * 0.86 + 1;
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2, 6), lambert(0x6b4a2b)); stamm.position.y = 1;
  m.add(krone, schnee, stamm); return m;
}
function hochhaus(rnd, n) {
  const h = 10 + rnd() * 34, b = 7 + rnd() * 8, farbe = [0xff4fd8, 0x30e3ff, 0xffe14d][n % 3];
  const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, b), lambert(0x1d1b33, { emissive: farbe, emissiveIntensity: 0.12 })); m.position.y = h / 2;
  const leiste = new THREE.Mesh(new THREE.BoxGeometry(b + 0.2, 0.6, b + 0.2), new THREE.MeshBasicMaterial({ color: farbe })); leiste.position.y = h * (0.3 + rnd() * 0.5) - h / 2; m.add(leiste);
  return m;
}
function container(rnd) {
  const farben = [0xe63946, 0x2a9d8f, 0xf4a261, 0x3a86ff, 0xffbe0b], m = new THREE.Group();
  for (let s = 0; s < 1 + Math.floor(rnd() * 3); s++) { const c = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.6), lambert(farben[Math.floor(rnd() * farben.length)])); c.position.y = 1.3 + s * 2.6; m.add(c); }
  return m;
}
function palme(rnd) {
  const m = new THREE.Group(), h = 7 + rnd() * 5, neig = (rnd() - 0.5) * 0.5;
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, h, 7), lambert(0x9b6b3d)); stamm.position.y = h / 2; stamm.rotation.z = neig; m.add(stamm);
  const kopf = new THREE.Group(); kopf.position.set(-Math.sin(neig) * h, h * Math.cos(neig), 0);
  for (let i = 0; i < 6; i++) {
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 5), lambert(i % 2 ? 0x2f9e44 : 0x40c057));
    blatt.position.set(Math.sin(i) * 2, -0.6, Math.cos(i) * 2); blatt.rotation.y = i; blatt.rotation.x = 0.35; kopf.add(blatt);
  }
  m.add(kopf);
  if (rnd() < 0.3) { const schirm = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1, 10), lambert([0xff6b6b, 0xffd43b, 0x4dabf7][Math.floor(rnd() * 3)])); schirm.position.set(4, 2.6, 0); m.add(schirm); }
  return m;
}
function vulkanFels(rnd) {
  const m = new THREE.Group(), h = 4 + rnd() * 10, r = h * (0.5 + rnd() * 0.3);
  const fels = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), lambert(0x3b2b2b)); fels.position.y = h / 2; m.add(fels);
  const glut = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, h * 0.25, 7), new THREE.MeshBasicMaterial({ color: 0xff5a1f })); glut.position.y = h * 0.89; m.add(glut);
  if (rnd() < 0.5) { const see = new THREE.Mesh(new THREE.CircleGeometry(2 + rnd() * 3, 16), new THREE.MeshBasicMaterial({ color: 0xff7a00 })); see.rotation.x = -Math.PI / 2; see.position.set(r + 3, 0.05, 0); m.add(see); }
  return m;
}
function wolke(rnd) {
  const m = new THREE.Group(), weiss = lambert(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let i = 0; i < 4 + Math.floor(rnd() * 3); i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 2.5, 10, 8), weiss); k.position.set((rnd() - 0.5) * 9, 1 + rnd() * 2, (rnd() - 0.5) * 6); m.add(k); }
  m.position.y = rnd() < 0.4 ? 6 + rnd() * 14 : 0;
  return m;
}
function regenbogen(rnd) {
  const m = new THREE.Group(), r = 10 + rnd() * 8;
  [0xff4d4d, 0xff9f1c, 0xffe14d, 0x3ccf5b, 0x3a86ff, 0x9b5de5].forEach((c, i) => {
    const bogen = new THREE.Mesh(new THREE.TorusGeometry(r - i * 0.9, 0.45, 6, 32, Math.PI), new THREE.MeshBasicMaterial({ color: c })); m.add(bogen);
  });
  return m;
}

export function dekoBauen(szene, strecke, look) {
  const gruppe = new THREE.Group();
  const P = strecke.punkte, rnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(look.himmel % 99991 + 7);
  const frei = (x, z, rand = 12) => P.every((q, i) => i % 6 || Math.hypot(q.x - x, q.z - z) > strecke.breite / 2 + rand);
  for (let n = 0; n < 170; n++) {
    const q = P[Math.floor(rnd() * PROBEN)], s = (rnd() < 0.5 ? -1 : 1) * (strecke.breite / 2 + 14 + rnd() * 45);
    const x = q.x + q.nx * s, z = q.z + q.nz * s; if (!frei(x, z)) continue;
    const m = { berg: () => tanne(rnd), neon: () => hochhaus(rnd, n), strand: () => palme(rnd), vulkan: () => vulkanFels(rnd),
      wolken: () => (n % 7 === 0 ? regenbogen(rnd) : wolke(rnd)) }[look.deko]?.() ?? container(rnd);
    m.position.x = x; m.position.z = z; m.rotation.y = rnd() * Math.PI; gruppe.add(m);
  }
  // Besonderes je Strecke: Meer am Strand, großer Vulkan in der Mitte
  if (look.deko === 'strand') {
    const meer = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), lambert(0x1fa3d6, { emissive: 0x0b4f7a, emissiveIntensity: 0.3 }));
    meer.rotation.x = -Math.PI / 2; meer.position.set(1840, -0.03, 0); gruppe.add(meer);
  }
  if (look.deko === 'vulkan') {
    const xs = P.map((q) => q.x), zs = P.map((q) => q.z);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2 + 330;
    const berg = new THREE.Mesh(new THREE.ConeGeometry(110, 120, 12, 1, true), lambert(0x2a1c1c)); berg.position.set(mx, 60, mz); gruppe.add(berg);
    const krater = new THREE.Mesh(new THREE.CircleGeometry(22, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1f })); krater.rotation.x = -Math.PI / 2; krater.position.set(mx, 99, mz); gruppe.add(krater);
  }
  rennstreckenKram(gruppe, strecke, look, frei);
  szene.add(verschmelzen(gruppe));
}

// Reifenstapel und Fahnen entlang der Leitplanke, Tribüne mit Zuschauern an der Startgeraden
function rennstreckenKram(gruppe, strecke, look, frei) {
  const P = strecke.punkte, b = strecke.breite / 2;
  const reifenGeo = new THREE.TorusGeometry(0.62, 0.3, 6, 12), stangeGeo = new THREE.CylinderGeometry(0.08, 0.08, 6, 6);
  for (let i = 14, n = 0; i < PROBEN - 30; i += 21, n++) {
    const q = P[i], s = n % 2 ? 1 : -1, d = b + 8.6, x = q.x + q.nx * s * d, z = q.z + q.nz * s * d;
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(reifenGeo, lambert(k === 1 ? look.rand[1] : 0x1d1d22)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.3 + k * 0.55, z); gruppe.add(r); }
    if (n % 2 === 0) {
      const fx = q.x - q.nx * s * (d + 1.4), fz = q.z - q.nz * s * (d + 1.4);
      const stange = new THREE.Mesh(stangeGeo, lambert(0xdddddd)); stange.position.set(fx, 3, fz); gruppe.add(stange);
      const fahne = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 1.8), lambert([look.rand[0], look.rand[1], 0xffd23f][n % 3])); fahne.position.set(fx, 5.3, fz + 0.9); gruppe.add(fahne);
    }
  }
  // Tribüne links der Startgeraden
  const leute = [0xff4d4d, 0x3a86ff, 0xffd23f, 0x3ccf5b, 0xff6fb5, 0xffffff, 0x9b5de5, 0xff8a00];
  for (let i = 10; i < 70; i += 5) {
    const q = P[i], d = b + 13, x = q.x - q.nx * d, z = q.z - q.nz * d;
    if (!frei(x, z, 9)) continue;
    const w = Math.atan2(q.tx, q.tz);
    for (let stufe = 0; stufe < 3; stufe++) {
      const ox = -q.nx * stufe * 1.6, oz = -q.nz * stufe * 1.6;
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1 + stufe * 1.1, 9.2), lambert(stufe % 2 ? 0x8d96a6 : 0x6d7686));
      block.position.set(x + ox, (1 + stufe * 1.1) / 2, z + oz); block.rotation.y = w; gruppe.add(block);
      for (let p = -3; p <= 3; p++) {
        const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), lambert(leute[(i + stufe * 3 + p + 8) % leute.length]));
        kopf.position.set(x + ox + q.tx * p * 1.25, 1.5 + stufe * 1.1, z + oz + q.tz * p * 1.25); gruppe.add(kopf);
      }
    }
  }
}

// Pfeil-Textur für Turbo-Felder (Spitzen zeigen in Fahrtrichtung, Textur läuft mit)
function pfeilTextur() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#2b0f4a'; g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 2; i++) {
    const y = i * 64; g.fillStyle = i ? '#ffd23f' : '#ff8a00';
    g.beginPath(); g.moveTo(6, y + 14); g.lineTo(32, y + 46); g.lineTo(58, y + 14); g.lineTo(58, y + 30); g.lineTo(32, y + 62); g.lineTo(6, y + 30); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function streifenTextur() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#111' : '#ffd23f'; g.fillRect(i * 8, 0, 8, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function felderZeichnen(szene, strecke) {
  const P = strecke.punkte, textur = pfeilTextur();
  const padMat = new THREE.MeshBasicMaterial({ map: textur, transparent: true, opacity: 0.95 });
  for (const b of strecke.felder.boost) {
    const q = P[b.i], geo = new THREE.PlaneGeometry(4.6, 8); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, padMat); m.rotation.y = Math.atan2(q.tx, q.tz);
    m.position.set(q.x + q.nx * b.seite, 0.08, q.z + q.nz * b.seite); szene.add(m);
  }
  const W = strecke.breite / 2 + 1, L = 3, H = 1.1, V = 1.5;   // Rampe beginnt 3 vor dem Absprungpunkt und endet 1,5 dahinter
  const rampMat = new THREE.MeshLambertMaterial({ map: streifenTextur(), side: THREE.DoubleSide });
  for (const r of strecke.felder.rampen) {
    const q = P[r.i];
    const A = [-W, 0, -L], B = [W, 0, -L], C = [-W, H, V], D = [W, H, V], E = [-W, 0, V], F = [W, 0, V];
    const tri = [A, B, D, A, D, C, C, D, F, C, F, E, A, C, E, B, F, D];
    const uv = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, ...Array(24).fill(0)];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rampMat); m.rotation.y = Math.atan2(q.tx, q.tz); m.position.set(q.x, 0.02, q.z); szene.add(m);
  }
  return { aktualisieren: (zeit) => { textur.offset.y = zeit * 1.6; } };
}
