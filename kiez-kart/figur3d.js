// Kiez-Kart – Fahrer als 3D-Figur im Kart: großer Kopf (Comic-Stil), Körper, Arme am Lenkrad, Kopfbedeckung je Fahrer.
// Blick nach +z (Fahrtrichtung des Karts). Aussehen kommt aus FAHRER in strecken.js.
import * as THREE from './three.module.min.js';
import { verschmelzen, material } from './verschmelzen.js?v=6';

const mat = (farbe, extra = {}) => material('MeshStandardMaterial', farbe, { roughness: 0.6, metalness: 0.05, ...extra });
const kugel = (r, farbe, x, y, z, teil = null) => {
  const geo = teil ? new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, teil[0], teil[1]) : new THREE.SphereGeometry(r, 20, 14);
  const m = new THREE.Mesh(geo, mat(farbe)); m.position.set(x, y, z); return m;
};
// Stab zwischen zwei Punkten (Arme)
function stab(von, bis, r, farbe) {
  const a = new THREE.Vector3(...von), b = new THREE.Vector3(...bis), l = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 10), mat(farbe));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

export function fahrerFigur(f) {
  const g = new THREE.Group(), KY = 2.15, KZ = -0.35, R = 0.62;
  const hautDunkel = new THREE.Color(f.haut).multiplyScalar(0.82).getHex();
  // Körper, Arme, Hände, Lenkrad
  const koerper = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.35, 6, 12), mat(f.jacke)); koerper.position.set(0, 1.3, -0.4); koerper.rotation.x = -0.15; g.add(koerper);
  for (const s of [-1, 1]) {
    g.add(stab([s * 0.5, 1.55, -0.35], [s * 0.27, 1.22, 0.36], 0.16, f.jacke));
    g.add(kugel(0.17, f.haut, s * 0.27, 1.22, 0.38));
  }
  const lenkrad = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 22), mat(0x15161b)); lenkrad.position.set(0, 1.2, 0.45); lenkrad.rotation.x = -0.45; g.add(lenkrad);
  // Kopf mit Ohren, Augen, Nase
  g.add(kugel(R, f.haut, 0, KY, KZ));
  for (const s of [-1, 1]) g.add(kugel(0.14, f.haut, s * 0.6, KY - 0.05, KZ));
  if (f.kopf !== 'vollhelm') {
    for (const s of [-1, 1]) {
      const auge = kugel(0.14, 0xffffff, s * 0.22, KY + 0.08, KZ + 0.5); auge.scale.set(0.85, 1.15, 0.6); g.add(auge);
      g.add(kugel(0.075, 0x1a1420, s * 0.22, KY + 0.06, KZ + 0.6));
    }
    const nase = kugel(0.13, hautDunkel, 0, KY - 0.08, KZ + 0.62); nase.scale.set(1, 0.85, 0.8); g.add(nase);
  }
  // Haare und Kopfbedeckung
  const kappe = (farbe, r = R + 0.04, bis = 0.5) => { const m = kugel(r, farbe, 0, KY, KZ, [0, Math.PI * bis]); m.rotation.x = -0.35; return m; };
  if (f.kopf !== 'vollhelm' && f.kopf !== 'glatze') g.add(kappe(f.haare, R + 0.02, 0.55));
  if (f.kopf === 'tuch') {
    g.add(kappe(f.hut, R + 0.06, 0.42));
    for (const s of [-1, 1]) { const ende = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.42), mat(f.hut)); ende.position.set(s * 0.12, KY + 0.25, KZ - 0.78); ende.rotation.set(0.5, s * 0.4, 0); g.add(ende); }
  } else if (f.kopf === 'helm') {
    g.add(kappe(f.hut, R + 0.1, 0.42));
    const schirm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.3), mat(f.hut)); schirm.position.set(0, KY + 0.42, KZ + 0.6); schirm.rotation.x = 0.25; g.add(schirm);
    const streifen = kappe(0xffffff, R + 0.11, 0.08); g.add(streifen);
  } else if (f.kopf === 'muetze') {
    g.add(kappe(f.hut, R + 0.07, 0.48));
    g.add(kugel(0.2, 0xffffff, 0, KY + 0.72, KZ - 0.2));
  } else if (f.kopf === 'dutt') {
    for (const s of [-1, 1]) g.add(kugel(0.26, f.haare, s * 0.42, KY + 0.55, KZ - 0.1));
  } else if (f.kopf === 'vollhelm') {
    g.add(kugel(R + 0.12, f.hut, 0, KY, KZ));
    const visier = new THREE.Mesh(new THREE.SphereGeometry(R + 0.14, 20, 10, Math.PI / 2 - 0.9, 1.8, Math.PI * 0.36, Math.PI * 0.22), mat(0x111827, { roughness: 0.15, metalness: 0.4 }));
    visier.position.set(0, KY, KZ); g.add(visier);
    const streifen = new THREE.Mesh(new THREE.TorusGeometry(R + 0.13, 0.04, 6, 30, Math.PI), mat(0xffffff)); streifen.position.set(0, KY, KZ); streifen.rotation.y = Math.PI / 2; g.add(streifen);
  } else if (f.kopf === 'glatze') {
    for (const s of [-1, 1]) g.add(kugel(0.26, f.haare, s * 0.52, KY + 0.05, KZ - 0.25));
  } else if (f.kopf === 'igel') {
    for (let i = 0; i < 7; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 8), mat(f.haare)); const a = (i - 3) * 0.35;
      sp.position.set(Math.sin(a) * 0.35, KY + 0.62, KZ - 0.15 - Math.abs(a) * 0.1); sp.rotation.set(-0.5, 0, -a * 0.6); g.add(sp);
    }
  } else if (f.kopf === 'kappe') {
    g.add(kappe(f.hut, R + 0.06, 0.4));
    const schirm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.45), mat(f.hut)); schirm.position.set(0, KY + 0.36, KZ - 0.78); schirm.rotation.x = -0.25; g.add(schirm);
  }
  if (f.bart) { const bart = kugel(0.52, f.haare, 0, KY - 0.18, KZ + 0.12, [Math.PI * 0.45, Math.PI * 0.55]); bart.scale.set(1.1, 0.95, 1.05); g.add(bart); }
  if (f.zopf) { const zopf = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.45, 6, 10), mat(f.haare)); zopf.position.set(0, KY + 0.05, KZ - 0.85); zopf.rotation.x = 0.9; g.add(zopf); }
  if (f.brille) {
    for (const s of [-1, 1]) { const glas = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 18), mat(0x222222)); glas.position.set(s * 0.22, KY + 0.07, KZ + 0.6); g.add(glas); }
  }
  g.scale.setScalar(f.gross ? 1.65 : 1.5); g.position.y = -0.12;   // große Comic-Figuren wie bei den bekannten Kart-Spielen
  return verschmelzen(g);   // ~30 Teile -> eine Handvoll Meshes
}
