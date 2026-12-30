// Vier Schauplaetze, alle gleich gebaut: Kamera steht bei z = start und schaut nach -z, Boden bei y = 0.
// marken: Plaetze fuer Figuren; breite: wie weit man zur Seite kann; hoehe: hoechste Kamera; licht(w): 0..1; tick(t, kamera, w)
import * as THREE from 'three';
import { Q, stoff, kachel, viele, teil, himmel, sterne, schwade, teilchen, halme, kegel, glueh, zeit } from './bau.js';
import { flur as flurBauen, regen } from './orte.js';
import { zufall, oberflaeche, tapete, dielen, asphalt } from './haut.js';

/** Taschenlampe: klebt an der Kamera und zittert ein wenig mit */
function taschenlampe(s, staerke, farbe = 0xffe3b8) {
  const l = new THREE.SpotLight(farbe, staerke, 30, 0.42, 0.75, 1.25); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.camera.near = 0.3; s.add(l, l.target); const r = new THREE.Vector3();
  return (t, k, w, weit = 6) => { k.getWorldDirection(r); l.position.copy(k.position).add(new THREE.Vector3(0.22, -0.20, 0)); l.target.position.copy(k.position).addScaledVector(r, 6).add(new THREE.Vector3(Math.sin(t * 1.9) * 0.10, Math.sin(t * 2.6) * 0.07 - 0.15, 0)); l.target.updateMatrixWorld(); l.intensity = staerke * w * Math.min(1, Math.max(0.035, (weit / 7) ** 1.7)); };   // nah dran weniger Licht, sonst wird das Gesicht weiss
}

function wald() {
  const s = new THREE.Scene(), r = zufall(61); s.fog = new THREE.FogExp2(0x3a4c59, 0.040);
  const hi = himmel('vec3 l=normalize(vec3(-.12,.30,-1.)); float d=max(dot(p,l),0.); c=mix(vec3(.052,.085,.115),vec3(.006,.011,.022),smoothstep(-.05,.55,p.y)); c+=vec3(.20,.27,.33)*pow(d,30.)*.7; c=mix(c,vec3(1.5,1.55,1.45)*(.7+.4*fbm(p.xy*30.)),smoothstep(.052,.049,acos(min(d,1.)))); c=mix(c,vec3(.08,.11,.14),smoothstep(.5,.8,fbm(vec2(p.x*4.+t*.01,p.y*11.)))*.6);'); s.add(hi, sterne(700, 280, 0.35));
  const laub = oberflaeche(512, 23, (h, x, y, q) => { const g = 0.030 + h * 0.055 + (q > 0.86 ? 0.05 : 0); return [g * 1.25, g * 0.95, g * 0.55]; }), rinde = oberflaeche(256, 47, (h, x) => { const g = 0.045 + 0.05 * h + 0.03 * Math.sin(x * 0.35); return [g * 1.05, g * 0.92, g * 0.80]; });
  const bo = teil(s, new THREE.PlaneGeometry(90, 90), stoff({ ...kachel(laub, 34, 34), bumpScale: 3 }), 0, 0, -20); bo.rotation.x = -Math.PI / 2;
  const orte = []; for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 38, z = 4 - r() * 44, g = 0.7 + r() * 0.8; if (Math.abs(x + 0.5 * Math.sin(z * 0.3)) > 1.75 + g * 0.35) orte.push([x, 13, z, g, 1, g, r() * 6]); }
  const st = viele(new THREE.CylinderGeometry(0.03, 0.27, 27, 9), stoff({ ...kachel(rinde, 2, 18), bumpScale: 4 }), orte); st.castShadow = st.receiveShadow = true; s.add(st);
  const aeste = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.045, 1.9, 5), stoff({ color: 0x15110d }), 420), o = new THREE.Object3D();
  for (let i = 0; i < 420; i++) { const a = orte[Math.floor(r() * orte.length)], w = r() * 6.28; o.position.set(a[0] + Math.cos(w) * 0.75, 1.9 + r() * 6, a[2] + Math.sin(w) * 0.75); o.rotation.set(Math.sin(w) * 1.15, 0, -Math.cos(w) * 1.15); o.updateMatrix(); aeste.setMatrixAt(i, o.matrix); } aeste.castShadow = true; aeste.frustumCulled = false; s.add(aeste);
  const gras = []; for (let i = 0; i < 2600; i++) { const x = (r() - 0.5) * 16, z = 3 - r() * 24; if (Math.abs(x + 0.5 * Math.sin(z * 0.3)) > 0.75 + r() * 0.6) gras.push([x, z, 0.22 + r() * 0.42]); }
  const halm = halme(gras, { aehre: 0, breit: 0.016, wind: 0.10, unten: [0.010, 0.016, 0.010], oben: [0.075, 0.105, 0.070], dunst: [0.042, 0.072, 0.100], dichte: 0.042 }); s.add(halm);
  const mond = new THREE.DirectionalLight(0xa9c4e6, 2.5); mond.position.set(-7, 15, -34); mond.target.position.set(0, 0, -6); mond.castShadow = true; mond.shadow.mapSize.set(2048, 2048); Object.assign(mond.shadow.camera, { left: -16, right: 16, top: 18, bottom: -12, near: 4, far: 80 }); mond.shadow.bias = -0.002; s.add(mond, mond.target, new THREE.HemisphereLight(0x4a6a86, 0x10130f, 0.62));
  const nebel = [[-4, 0.34], [-9, 0.46], [-16, 0.55]].map(([z, w], i) => { const m = schwade(40, 7, [0.34, 0.44, 0.54], w, 0.05 + i * 0.02); m.position.set(0, 3.2, z); s.add(m); return m; }), staub = teilchen(260, [7, 3.4, 12], 0.013, 0xcfe0ea, 0.5); staub.position.set(0, 1.6, -4); s.add(staub);
  const lampe = taschenlampe(s, 26);
  return { szene: s, start: 1.6, marken: { weit: -13, mitte: -7, nah: -2.6 }, breite: 1.4, hoehe: 3.6, tick(t, k, w, weit) { zeit(t, hi, nebel, halm); lampe(t, k, w, weit); }, farben: { schatten: [0.84, 0.99, 1.16], lichter: [0.022, 0.012, 0], kalt: 0.95 } };
}

function flur() {
  const F = flurBauen(); F.er.visible = false;
  return { szene: F.szene, start: -0.4, marken: { weit: -14.5, mitte: -8, nah: -3.4 }, breite: 0.62, hoehe: 2.45, tick(t, k, w) { F.lampen.forEach((l, i) => l.an(w * (i === 1 ? 1 : 0.86))); }, farben: { schatten: [0.88, 1.06, 0.98], lichter: [0.018, 0.016, 0], kalt: 0.7 } };
}

function zimmer() {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x010203); s.fog = new THREE.FogExp2(0x06090d, 0.03);
  const wt = stoff({ ...kachel(tapete(), 3, 1), bumpScale: 1.0, color: 0x9aa7ad }), holz = stoff({ color: 0x3b2a1d, roughness: 0.55 }), hell = stoff({ color: 0x8f8a7e }), dunkel = stoff({ color: 0x17120e, roughness: 0.6 });
  const bo = teil(s, new THREE.PlaneGeometry(4.2, 7.4), stoff({ ...kachel(dielen(), 1.6, 3), roughness: 0.5, bumpScale: 1.2, color: 0x7f8d9c }), 0, 0, -0.4); bo.rotation.x = -Math.PI / 2; teil(s, Q(4.2, 0.1, 7.4), hell, 0, 2.72, -0.4);
  // Linke Wand ganz, rechte Wand mit Fenster, hinten eine Tuer
  teil(s, Q(0.1, 2.7, 7.4), wt, -2.1, 1.35, -0.4); for (const [y, z, h, l] of [[1.35, 1.75, 2.7, 3.1], [1.35, -2.95, 2.7, 2.3], [0.45, -0.8, 0.9, 2.0], [2.5, -0.8, 0.4, 2.0]]) teil(s, Q(0.1, h, l), wt, 2.1, y, z);
  for (const [x, b] of [[-1.05, 2.1], [1.65, 0.9]]) teil(s, Q(b, 2.7, 0.1), wt, x, 1.35, -4.05); teil(s, Q(1.2, 0.62, 0.1), wt, 0.6, 2.41, -4.05); teil(s, Q(4.2, 2.7, 0.1), wt, 0, 1.35, 3.3);
  for (const x of [0.02, 1.18]) teil(s, Q(0.09, 2.14, 0.18), holz, x, 1.07, -4.02); teil(s, Q(1.25, 0.09, 0.18), holz, 0.6, 2.12, -4.02);
  const D = new THREE.Group(); D.position.set(0.06, 0, -4.0); s.add(D); const db = stoff({ color: 0x5a432e, roughness: 0.5 }); teil(D, Q(1.08, 2.08, 0.05), db, 0.54, 1.04, 0); for (const [y, h] of [[0.52, 0.72], [1.50, 0.86]]) teil(D, Q(0.78, h, 0.02), holz, 0.54, y, 0.03); teil(D, new THREE.SphereGeometry(0.035, 14, 10), stoff({ color: 0xc39a4e, metalness: 0.8, roughness: 0.3 }), 0.98, 1.0, 0.06);
  const gang = teil(s, Q(1.6, 2.6, 0.05), new THREE.MeshBasicMaterial({ color: 0x050a0f }), 0.6, 1.3, -7.0, false); gang.receiveShadow = false; const gb = teil(s, Q(1.5, 0.04, 3), dunkel, 0.6, -0.02, -5.5); gb.castShadow = false; const gl = new THREE.PointLight(0x8fb4d8, 0, 6, 1.4); gl.position.set(0.6, 2.0, -5.9); s.add(gl);
  // Bett, Schrank, Nachttisch, Vorhaenge
  teil(s, Q(1.25, 0.34, 2.25), holz, -1.42, 0.20, -1.6); teil(s, Q(1.20, 0.22, 2.15), stoff({ color: 0x8d97a6 }), -1.42, 0.46, -1.6); teil(s, Q(1.24, 0.14, 1.45), stoff({ color: 0x33475e }), -1.42, 0.58, -1.28); teil(s, Q(0.78, 0.16, 0.42), stoff({ color: 0xaab0b8 }), -1.42, 0.62, -2.42); teil(s, Q(1.30, 0.95, 0.08), holz, -1.42, 0.55, -2.74);
  teil(s, Q(0.58, 2.1, 1.3), holz, 1.78, 1.05, -3.2); for (const z of [-3.52, -2.88]) teil(s, Q(0.02, 1.9, 0.58), db, 1.48, 1.05, z); teil(s, Q(0.42, 0.5, 0.42), holz, -0.52, 0.25, -2.45);
  for (const z of [-1.86, 0.26]) for (let i = 0; i < 6; i++) teil(s, new THREE.CylinderGeometry(0.055, 0.065, 2.2, 8), stoff({ color: 0x39424f }), 1.97, 1.42, z + (z < -1 ? 1 : -1) * i * 0.075); for (const y of [0.92, 1.62, 2.28]) teil(s, Q(0.06, 0.05, 2.0), hell, 2.08, y, -0.8); teil(s, Q(0.06, 1.4, 0.05), hell, 2.08, 1.6, -0.8);
  const mond = new THREE.SpotLight(0x9dbfec, 150, 16, 0.42, 0.5, 1.4); mond.position.set(7.5, 5.0, 0.6); mond.target.position.set(-1.0, 0.3, -1.6); mond.castShadow = true; mond.shadow.mapSize.set(1024, 1024); mond.shadow.bias = -0.002; s.add(mond, mond.target, new THREE.HemisphereLight(0x5a7096, 0x1d1712, 0.95));
  teil(s, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), dunkel, 0.85, 2.45, -1.7, false); const birne = teil(s, new THREE.SphereGeometry(0.055, 16, 12), glueh(3.4, 2.1, 1.0), 0.85, 2.17, -1.7, false), li = new THREE.PointLight(0xffb877, 9, 9, 1.5); li.position.set(0.85, 2.06, -1.7); li.castShadow = true; li.shadow.mapSize.set(512, 512); li.shadow.bias = -0.004; s.add(li);
  const staub = teilchen(220, [3.6, 2.4, 6], 0.008, 0xbfd2e8, 0.45); staub.position.set(0, 1.3, -0.6); s.add(staub);
  return { szene: s, start: 2.5, marken: { weit: -3.75, mitte: -2.5, nah: -0.7 }, breite: 0.9, hoehe: 2.3, mitte: 0.35, leer: [-0.75, 0.75, -1.9], tuer(q) { D.rotation.y = q * 1.75; gl.intensity = 5 * q; gang.material.color.setRGB(0.012 + 0.02 * q, 0.022 + 0.035 * q, 0.034 + 0.05 * q); }, tick(t, k, w) { li.intensity = 9 * w; birne.material.color.setRGB(3.4 * w + 0.02, 2.1 * w + 0.015, 1.0 * w + 0.01); }, farben: { schatten: [0.84, 0.98, 1.18], lichter: [0.03, 0.014, 0], kalt: 0.9 } };
}

function strasse() {
  const s = new THREE.Scene(), r = zufall(19); s.fog = new THREE.FogExp2(0x3d3b3e, 0.026);
  const hi = himmel('c=mix(vec3(.060,.052,.050),vec3(.010,.014,.024),smoothstep(-.02,.45,p.y)); c+=vec3(.05,.045,.05)*smoothstep(.42,.80,fbm(p.xz/(abs(p.y)+.22)*1.5+t*.02));'); s.add(hi);
  const bo = teil(s, new THREE.PlaneGeometry(60, 90), stoff({ ...kachel(asphalt(), 22, 34), roughness: 0.26, metalness: 0.35, bumpScale: 1.3 }), 0, 0, -28); bo.rotation.x = -Math.PI / 2; const stein = stoff({ color: 0x3c4046, roughness: 0.55 }), dunkel = stoff({ color: 0x0f1216, roughness: 0.5, metalness: 0.4 });
  for (const k of [-1, 1]) { teil(s, Q(2.4, 0.16, 90), stein, k * 4.3, 0.08, -28); } const strich = []; for (let i = 0; i < 16; i++) strich.push([0, 0.012, 2 - i * 4, 0.13, 0.012, 1.7]); s.add(viele(Q(1, 1, 1), stoff({ color: 0xa9a48f, roughness: 0.5 }), strich));
  const haus = [], dach = [], fenster = [], licht = []; for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const h = 5.2 + r() * 3.4, z = 3 - i * 7.2, x = k * (9.2 + r()); haus.push([x, h / 2, z, 7, h, 6.4]); dach.push([x, h + 0.12, z, 7.4, 0.28, 6.8]); for (let e = 0; e < Math.floor(h / 2.7); e++) for (const v of [-1.7, 0, 1.7]) (r() < 0.10 && z < -9 ? licht : fenster).push([x - k * 3.52, 1.6 + e * 2.6, z + v, 0.05, 1.25, 0.95]); }
  s.add(viele(Q(1, 1, 1), stoff({ color: 0x2b2e35 }), haus), viele(Q(1, 1, 1), dunkel, dach), viele(Q(1, 1, 1), stoff({ color: 0x0a0e14, roughness: 0.12, metalness: 0.8 }), fenster), viele(Q(1, 1, 1), glueh(1.5, 0.80, 0.30), licht));
  const lampen = [-2.5, -12.5, -22.5, -32.5].map((z, i) => { const k = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(k * 3.5, 0, z); s.add(g); teil(g, new THREE.CylinderGeometry(0.05, 0.08, 5, 10), dunkel, 0, 2.5, 0); teil(g, Q(1.3, 0.06, 0.08), dunkel, -k * 0.6, 4.95, 0); const m = teil(g, Q(0.44, 0.07, 0.18), glueh(8, 4.6, 2), -k * 1.15, 4.88, 0, false), c = kegel(4.8, 1.9, [1, 0.62, 0.30], 0.10); c.position.set(-k * 1.15, 4.84, 0); g.add(c); const l = new THREE.SpotLight(0xffa659, 95, 12, 0.80, 0.8, 1.5); l.position.set(-k * 1.15, 4.8, 0); l.target.position.set(-k * 1.25, 0, 0); l.castShadow = i < 3; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.003; g.add(l, l.target); return { m, c, l }; });
  s.add(new THREE.HemisphereLight(0x3d4d66, 0x14100c, 0.75)); const mond = new THREE.DirectionalLight(0x8aa6cf, 0.55); mond.position.set(6, 14, -20); s.add(mond);
  const re = regen(2400, 16, 12, 26); re.position.set(0, 0, -22); s.add(re); const nebel = [[-7, 0.24], [-15, 0.34]].map(([z, w], i) => { const m = schwade(34, 6, [0.44, 0.38, 0.36], w, 0.06 + i * 0.02); m.position.set(0, 2.8, z); s.add(m); return m; });
  return { szene: s, start: 1.5, marken: { weit: -16, mitte: -8.5, nah: -2.9 }, breite: 1.6, hoehe: 4.2, tick(t, k, w) { zeit(t, hi, nebel); re.material.uniforms.t.value = t + 7; lampen.forEach(({ m, c, l }) => { m.material.color.setRGB(8 * w + 0.03, 4.6 * w + 0.02, 2 * w + 0.01); l.intensity = 95 * w; c.material.uniforms.t.value = t; c.material.uniforms.st.value = 0.10 * w; }); }, farben: { schatten: [0.90, 0.98, 1.14], lichter: [0.030, 0.013, 0], kalt: 0.8, regen: 0.5 } };
}

export const SCHAUPLAETZE = { wald, flur, zimmer, strasse };
