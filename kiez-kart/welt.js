// Kiez-Kart – 3D-Welt mit three.js (Fahrbahn, Deko, Turbo-Felder, Rampen, Karts, Items, Partikel, Verfolger-Kamera).
import * as THREE from './three.module.min.js';
import { PROBEN } from './physik.js?v=2';
import { dekoBauen, felderZeichnen } from './deko.js?v=2';

function emojiTextur(text, groesse = 128) {
  const c = document.createElement('canvas'); c.width = c.height = groesse;
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(groesse * 0.78)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.fillText(text, groesse / 2, groesse / 2 + groesse * 0.05);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function schildTextur(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(8, 8, 240, 48, 20); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 30px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text.slice(0, 14), 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Band entlang der Mittellinie zwischen zwei seitlichen Abständen (auf Höhe y, optional senkrecht als Wand)
function band(strecke, innen, aussen, y, farbe, { wand = 0, streifen = null } = {}) {
  const P = strecke.punkte, pos = [], col = [], idx = [];
  const c1 = new THREE.Color(farbe), c2 = new THREE.Color(streifen ?? farbe);
  for (let i = 0; i <= PROBEN; i++) {
    const q = P[i % PROBEN], c = Math.floor(i / 4) % 2 ? c2 : c1;
    if (wand) pos.push(q.x + q.nx * innen, y, q.z + q.nz * innen, q.x + q.nx * innen, y + wand, q.z + q.nz * innen);
    else pos.push(q.x + q.nx * innen, y, q.z + q.nz * innen, q.x + q.nx * aussen, y, q.z + q.nz * aussen);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < PROBEN) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

function kartModell(kart) {
  const g = new THREE.Group();
  const lack = new THREE.MeshStandardMaterial({ color: kart.farbe, roughness: 0.45, metalness: 0.2 });
  const schwarz = new THREE.MeshLambertMaterial({ color: 0x15161b });
  const koerper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 2.8), lack); koerper.position.y = 0.55; g.add(koerper);
  const nase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.9), lack); nase.position.set(0, 0.5, 1.75); g.add(nase);
  const sitz = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.4), schwarz); sitz.position.set(0, 1.05, -0.75); g.add(sitz);
  const fluegel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.5), lack); fluegel.position.set(0, 1.25, -1.35); g.add(fluegel);
  const rad = new THREE.CylinderGeometry(0.45, 0.45, 0.42, 14); rad.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1.05, 0.95], [1.05, 0.95], [-1.05, -0.95], [1.05, -0.95]]) { const r = new THREE.Mesh(rad, schwarz); r.position.set(x, 0.45, z); g.add(r); }
  const kopf = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTextur(kart.avatar), depthWrite: false })); kopf.scale.set(1.7, 1.7, 1); kopf.position.set(0, 1.75, -0.25); g.add(kopf);
  const schild = new THREE.Sprite(new THREE.SpriteMaterial({ map: schildTextur(kart.name), depthWrite: false, transparent: true })); schild.scale.set(3.2, 0.8, 1); schild.position.set(0, 3.05, 0); g.add(schild);
  const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 10), new THREE.MeshBasicMaterial({ color: 0xff8a00 })); flamme.rotation.x = -Math.PI / 2; flamme.position.set(0, 0.6, -2.05); g.add(flamme);
  const funken = [-0.9, 0.9].map((x) => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 })); f.position.set(x, 0.25, -1.4); g.add(f); return f; });
  const blase = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.28, roughness: 0.1 })); blase.position.y = 1; g.add(blase);
  const schatten = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })); schatten.rotation.x = -Math.PI / 2; schatten.position.y = 0.03; g.add(schatten);
  return { g, flamme, funken, blase, schild, schatten };
}

function objektModell(art) {
  if (art === 'oel') { const m = new THREE.Mesh(new THREE.CircleGeometry(2, 20), new THREE.MeshBasicMaterial({ color: 0x14121a, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; return m; }
  if (art === 'welle') {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2;
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    kuppel.scale.y = 0.35; g.add(ring, kuppel); return g;
  }
  if (art === 'wirbel') {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.25, 4.2 - i * 0.6, 14, 1, true), new THREE.MeshStandardMaterial({ color: [0xb7c6dd, 0x8fa3c4, 0xdfe7f3][i], transparent: true, opacity: 0.6, side: THREE.DoubleSide })); t.rotation.x = Math.PI; t.position.y = 2.1; t.rotation.z = i * 0.2; g.add(t); }
    return g;
  }
  return new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshStandardMaterial({ color: 0x3aa0ff, emissive: 0x1144aa, emissiveIntensity: 0.4, roughness: 0.15 }));
}

export function weltBauen(canvas, strecke) {
  const look = strecke.def.look;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  const szene = new THREE.Scene();
  szene.background = new THREE.Color(look.himmel); szene.fog = new THREE.Fog(look.nebel, 70, 330);
  szene.add(new THREE.HemisphereLight(0xffffff, look.boden, 1.1));
  const sonne = new THREE.DirectionalLight(0xffffff, 1.4); sonne.position.set(80, 140, 40); szene.add(sonne);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshLambertMaterial({ color: look.boden })); boden.rotation.x = -Math.PI / 2; boden.position.y = -0.05; szene.add(boden);
  const b = strecke.breite / 2;
  szene.add(band(strecke, -b, b, 0.02, look.strasse));
  szene.add(band(strecke, b, b + 1.3, 0.04, look.rand[0], { streifen: look.rand[1] }));
  szene.add(band(strecke, -b - 1.3, -b, 0.04, look.rand[0], { streifen: look.rand[1] }));
  szene.add(band(strecke, b + 7, 0, 0, look.rand[1], { wand: 1.1, streifen: look.rand[0] }));
  szene.add(band(strecke, -b - 7, 0, 0, look.rand[1], { wand: 1.1, streifen: look.rand[0] }));
  // Start/Ziel: Schachbrett quer über die Fahrbahn
  const s0 = strecke.punkte[0], schach = document.createElement('canvas'); schach.width = 128; schach.height = 16;
  const sg = schach.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { sg.fillStyle = (i + j) % 2 ? '#111' : '#fff'; sg.fillRect(i * 8, j * 8, 8, 8); }
  const liniengeo = new THREE.PlaneGeometry(strecke.breite, 2.4); liniengeo.rotateX(-Math.PI / 2);
  const linie = new THREE.Mesh(liniengeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(schach) }));
  linie.rotation.y = Math.atan2(s0.tx, s0.tz); linie.position.set(s0.x, 0.06, s0.z); szene.add(linie);
  dekoBauen(szene, strecke, look);
  const felder = felderZeichnen(szene, strecke);

  const kamera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
  const karts = new Map(), kristalle = [], objekte = new Map();
  // Partikel: ein fester Vorrat an Sprites (Rauch, Funken, Staub, Sterne)
  const rauchTextur = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const v = g.createRadialGradient(32, 32, 2, 32, 32, 30); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const teilchen = Array.from({ length: 220 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: rauchTextur, transparent: true, depthWrite: false })); sp.visible = false; szene.add(sp); return { sp, leben: 0, max: 1, vx: 0, vy: 0, vz: 0, wachs: 1 }; });
  let teilchenNr = 0, wackelStaerke = 0;
  function partikel(x, y, z, farbe, groesse, leben, vx = 0, vy = 1, vz = 0, wachs = 1.5) {
    const t = teilchen[teilchenNr++ % teilchen.length];
    Object.assign(t, { leben, max: leben, vx, vy, vz, wachs, groesse }); t.sp.position.set(x, y, z); t.sp.material.color.setHex(farbe); t.sp.scale.setScalar(groesse); t.sp.visible = true;
  }
  function wackeln(staerke) { wackelStaerke = Math.max(wackelStaerke, staerke); }
  function explosion(x, z, farbe = 0xffd23f, anzahl = 18) {
    for (let i = 0; i < anzahl; i++) { const w = Math.random() * 6.3, v = 4 + Math.random() * 8; partikel(x, 1, z, farbe, 0.8 + Math.random() * 0.8, 0.6 + Math.random() * 0.4, Math.cos(w) * v, 3 + Math.random() * 6, Math.sin(w) * v, 0.5); }
  }
  const kristallGeo = new THREE.OctahedronGeometry(1.1);
  const kristallMat = new THREE.MeshStandardMaterial({ color: 0x7cf2ff, emissive: 0x3a6dff, emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0.85 });
  let zeit = 0;

  function groesse() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); }
  }

  function aktualisieren(liste, objektListe, boxen, ich, dt) {
    zeit += dt;
    for (const k of liste) {
      if (!karts.has(k.id)) { const m = kartModell(k); karts.set(k.id, m); szene.add(m.g); m.schild.visible = k.id !== ich?.id; }
      const m = karts.get(k.id), h = k.h || 0;
      m.g.position.set(k.x, h + (k.dreh > 0 ? 0.35 : 0), k.z);
      m.g.rotation.y = k.w + (k.drift || 0) * 0.32;
      m.g.rotation.x = h > 0 ? Math.max(-0.35, Math.min(0.35, -(k.hv || 0) * 0.025)) : 0;
      m.g.rotation.z = k.trickZeit > 0 ? (1 - k.trickZeit / 0.45) * Math.PI * 2 : 0;
      m.schatten.position.y = 0.03 - h; m.schatten.scale.setScalar(Math.max(0.4, 1 - h * 0.15));
      m.flamme.visible = k.turbo > 0; m.flamme.scale.setScalar(0.8 + Math.random() * 0.5);
      const stufe = k.ladung > 1.6 ? 0x6aa8ff : k.ladung > 0.75 ? 0xff8a00 : 0xffe066;
      m.funken.forEach((f) => { f.visible = !!k.drift; f.material.color.setHex(stufe); f.scale.setScalar(0.6 + Math.random() * 0.9); });
      m.blase.visible = k.blase > 0;
      // Partikel nur für Karts in Kameranähe
      if (ich && Math.hypot(k.x - ich.x, k.z - ich.z) < 70 && Math.random() < 0.7) {
        const hx = k.x - Math.sin(k.w) * 1.6, hz = k.z - Math.cos(k.w) * 1.6, quer = (Math.random() - 0.5) * 1.6;
        const qx = Math.cos(k.w) * quer, qz = -Math.sin(k.w) * quer;
        if (k.drift && h === 0) { partikel(hx + qx, 0.4, hz + qz, 0xdddddd, 0.9, 0.5, 0, 1.2, 0, 2.2); if (k.ladung > 0.75) partikel(hx + qx, 0.3, hz + qz, stufe, 0.45, 0.3, (Math.random() - 0.5) * 5, 3, (Math.random() - 0.5) * 5, 0.3); }
        if (k.turbo > 0) partikel(hx, 0.7 + h, hz, Math.random() < 0.5 ? 0xff6a00 : 0xffd23f, 0.7, 0.3, 0, 0.5, 0, 0.8);
        if (k.gras && k.v > 8) partikel(hx + qx, 0.3, hz + qz, look.deko === 'wolken' ? 0xffffff : look.deko === 'strand' ? 0xe8c77e : 0x8a6a3a, 0.8, 0.5, 0, 1.5, 0, 1.8);
        if (k.dreh > 0) partikel(k.x, 2 + Math.random(), k.z, 0xffe14d, 0.35, 0.4, (Math.random() - 0.5) * 6, 2, (Math.random() - 0.5) * 6, 0.2);
      }
    }
    felder.aktualisieren(zeit);
    while (kristalle.length < boxen.length) { const m = new THREE.Mesh(kristallGeo, kristallMat); szene.add(m); kristalle.push(m); }
    boxen.forEach((b, i) => { const m = kristalle[i]; m.visible = b.sichtbar !== false; m.position.set(b.x, 1.6 + Math.sin(zeit * 3 + i) * 0.25, b.z); m.rotation.y = zeit * 1.6 + i; });
    const da = new Set();
    for (const o of objektListe) {
      da.add(o.oid);
      if (!objekte.has(o.oid)) { const m = objektModell(o.art); objekte.set(o.oid, m); szene.add(m); if (o.art === 'welle') { explosion(o.x, o.z, 0xff8a00, 26); if (ich && Math.hypot(o.x - ich.x, o.z - ich.z) < 40) wackeln(0.8); } }
      const m = objekte.get(o.oid);
      if (o.art === 'oel') m.position.set(o.x, 0.07, o.z);
      else if (o.art === 'welle') { m.position.set(o.x, 0.6, o.z); m.scale.setScalar(Math.max(0.1, o.r || 0)); m.children.forEach((c) => { c.material.opacity = Math.max(0, (o.leben || 0) * 1.6); }); }
      else if (o.art === 'wirbel') { m.position.set(o.x, 0, o.z); m.rotation.y = zeit * 14; if (Math.random() < 0.6) partikel(o.x + (Math.random() - 0.5) * 2, 0.5, o.z + (Math.random() - 0.5) * 2, 0xc9d6ea, 0.9, 0.5, 0, 2.5, 0, 1.5); }
      else m.position.set(o.x, 1 + Math.abs(Math.sin(zeit * 9)) * 0.6, o.z);
    }
    for (const [oid, m] of objekte) if (!da.has(oid)) { szene.remove(m); objekte.delete(oid); }
    for (const t of teilchen) {
      if (t.leben <= 0) continue;
      t.leben -= dt; if (t.leben <= 0) { t.sp.visible = false; continue; }
      t.sp.position.x += t.vx * dt; t.sp.position.y += t.vy * dt; t.sp.position.z += t.vz * dt;
      const a = t.leben / t.max; t.sp.material.opacity = a * 0.85; t.sp.scale.setScalar(t.groesse * (1 + (1 - a) * t.wachs));
    }
    if (ich) {
      const vx = Math.sin(ich.w), vz = Math.cos(ich.w), h = ich.h || 0;
      const ziel = new THREE.Vector3(ich.x - vx * 9.5, 4.6 + h * 0.6, ich.z - vz * 9.5);
      kamera.position.lerp(ziel, Math.min(1, dt * 6));
      wackelStaerke = Math.max(0, wackelStaerke - dt * 2.2);
      if (wackelStaerke > 0) kamera.position.add(new THREE.Vector3((Math.random() - 0.5) * wackelStaerke, (Math.random() - 0.5) * wackelStaerke, (Math.random() - 0.5) * wackelStaerke));
      kamera.lookAt(ich.x + vx * 6, 1.2 + h * 0.7, ich.z + vz * 6);
      const fov = ich.turbo > 0 ? 84 : 70 + Math.min(4, Math.max(0, ich.v - 25) * 0.3); kamera.fov += (fov - kamera.fov) * Math.min(1, dt * 4); kamera.updateProjectionMatrix();
    }
  }

  function kameraSetzen(k) { const vx = Math.sin(k.w), vz = Math.cos(k.w); kamera.position.set(k.x - vx * 9.5, 4.6, k.z - vz * 9.5); kamera.lookAt(k.x + vx * 6, 1.2, k.z + vz * 6); }

  return {
    aktualisieren, kameraSetzen, wackeln, explosion,
    render: () => { groesse(); renderer.render(szene, kamera); },
    entsorgen: () => { renderer.dispose(); },
  };
}
