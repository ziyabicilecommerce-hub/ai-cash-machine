// Kiez-Kart – 3D-Welt mit three.js (Fahrbahn, Deko, Karts, Item-Kristalle, Effekte, Verfolger-Kamera).
import * as THREE from './three.module.min.js';
import { PROBEN } from './physik.js?v=1';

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
  return { g, flamme, funken, blase, schild };
}

function deko(szene, strecke, look) {
  const P = strecke.punkte, rnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(look.himmel % 99991 + 7);
  const frei = (x, z) => P.every((q, i) => i % 6 || Math.hypot(q.x - x, q.z - z) > strecke.breite / 2 + 12);
  for (let n = 0; n < 170; n++) {
    const q = P[Math.floor(rnd() * PROBEN)], s = (rnd() < 0.5 ? -1 : 1) * (strecke.breite / 2 + 14 + rnd() * 45);
    const x = q.x + q.nx * s, z = q.z + q.nz * s; if (!frei(x, z)) continue;
    let m;
    if (look.deko === 'berg') {
      m = new THREE.Group();
      const h = 6 + rnd() * 8;
      const tanne = new THREE.Mesh(new THREE.ConeGeometry(h * 0.35, h, 8), new THREE.MeshLambertMaterial({ color: 0x2f6b3a })); tanne.position.y = h / 2 + 1;
      const schnee = new THREE.Mesh(new THREE.ConeGeometry(h * 0.16, h * 0.32, 8), new THREE.MeshLambertMaterial({ color: 0xffffff })); schnee.position.y = h * 0.86 + 1;
      const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 2, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2b })); stamm.position.y = 1;
      m.add(tanne, schnee, stamm);
    } else if (look.deko === 'neon') {
      const h = 10 + rnd() * 34, b = 7 + rnd() * 8;
      m = new THREE.Mesh(new THREE.BoxGeometry(b, h, b), new THREE.MeshLambertMaterial({ color: 0x1d1b33, emissive: [0xff4fd8, 0x30e3ff, 0xffe14d][n % 3], emissiveIntensity: 0.12 }));
      m.position.y = h / 2;
      const leiste = new THREE.Mesh(new THREE.BoxGeometry(b + 0.2, 0.6, b + 0.2), new THREE.MeshBasicMaterial({ color: [0xff4fd8, 0x30e3ff, 0xffe14d][n % 3] })); leiste.position.y = h * (0.3 + rnd() * 0.5) - h / 2; m.add(leiste);
    } else {
      const farben = [0xe63946, 0x2a9d8f, 0xf4a261, 0x3a86ff, 0xffbe0b];
      m = new THREE.Group();
      for (let s2 = 0; s2 < 1 + Math.floor(rnd() * 3); s2++) { const c = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.6), new THREE.MeshLambertMaterial({ color: farben[Math.floor(rnd() * farben.length)] })); c.position.y = 1.3 + s2 * 2.6; m.add(c); }
    }
    m.position.x = x; m.position.z = z; m.rotation.y = rnd() * Math.PI; szene.add(m);
  }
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
  deko(szene, strecke, look);

  const kamera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
  const karts = new Map(), kristalle = [], objekte = new Map();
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
      const m = karts.get(k.id);
      m.g.position.set(k.x, k.dreh > 0 ? 0.35 : 0, k.z);
      m.g.rotation.y = k.w + (k.drift || 0) * 0.32;
      m.flamme.visible = k.turbo > 0; m.flamme.scale.setScalar(0.8 + Math.random() * 0.5);
      const stufe = k.ladung > 1.6 ? 0x6aa8ff : k.ladung > 0.75 ? 0xff8a00 : 0xffe066;
      m.funken.forEach((f) => { f.visible = !!k.drift; f.material.color.setHex(stufe); f.scale.setScalar(0.6 + Math.random() * 0.9); });
      m.blase.visible = k.blase > 0;
    }
    while (kristalle.length < boxen.length) { const m = new THREE.Mesh(kristallGeo, kristallMat); szene.add(m); kristalle.push(m); }
    boxen.forEach((b, i) => { const m = kristalle[i]; m.visible = b.sichtbar !== false; m.position.set(b.x, 1.6 + Math.sin(zeit * 3 + i) * 0.25, b.z); m.rotation.y = zeit * 1.6 + i; });
    const da = new Set();
    for (const o of objektListe) {
      da.add(o.oid);
      if (!objekte.has(o.oid)) {
        const m = o.art === 'oel' ? new THREE.Mesh(new THREE.CircleGeometry(2, 20), new THREE.MeshBasicMaterial({ color: 0x14121a, transparent: true, opacity: 0.85 }))
          : new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshStandardMaterial({ color: 0x3aa0ff, emissive: 0x1144aa, emissiveIntensity: 0.4, roughness: 0.15 }));
        if (o.art === 'oel') m.rotation.x = -Math.PI / 2;
        objekte.set(o.oid, m); szene.add(m);
      }
      objekte.get(o.oid).position.set(o.x, o.art === 'oel' ? 0.07 : 1 + Math.abs(Math.sin(zeit * 9)) * 0.6, o.z);
    }
    for (const [oid, m] of objekte) if (!da.has(oid)) { szene.remove(m); objekte.delete(oid); }
    if (ich) {
      const vx = Math.sin(ich.w), vz = Math.cos(ich.w);
      const ziel = new THREE.Vector3(ich.x - vx * 9.5, 4.6, ich.z - vz * 9.5);
      kamera.position.lerp(ziel, Math.min(1, dt * 6));
      kamera.lookAt(ich.x + vx * 6, 1.2, ich.z + vz * 6);
      const fov = ich.turbo > 0 ? 82 : 70; kamera.fov += (fov - kamera.fov) * Math.min(1, dt * 4); kamera.updateProjectionMatrix();
    }
  }

  function kameraSetzen(k) { const vx = Math.sin(k.w), vz = Math.cos(k.w); kamera.position.set(k.x - vx * 9.5, 4.6, k.z - vz * 9.5); kamera.lookAt(k.x + vx * 6, 1.2, k.z + vz * 6); }

  return {
    aktualisieren, kameraSetzen,
    render: () => { groesse(); renderer.render(szene, kamera); },
    entsorgen: () => { renderer.dispose(); },
  };
}
