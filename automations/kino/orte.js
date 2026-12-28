// Die Drehorte: Hochhaus bei Regen, leerer Flur, dunkles Zimmer. Alles selbst gebaut, nichts geladen.
import * as THREE from 'three';
import { zufall, misch, klemme, beton, tapete, dielen, asphalt, RAUSCHEN } from './haut.js';
import { Mensch } from './mensch.js';

const Q = (b, h, t) => new THREE.BoxGeometry(b, h, t);
const stoff = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
const kachel = (k, x, y) => { const n = {}; for (const [s, t] of Object.entries(k)) { n[s] = t.clone(); n[s].repeat.set(x, y); n[s].needsUpdate = true; } return n; };
function viele(geo, mat, orte) {
  const m = new THREE.InstancedMesh(geo, mat, orte.length), o = new THREE.Object3D();
  orte.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = ry; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; return m;
}
const teil = (eltern, geo, mat, x, y, z, schatten = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = schatten; eltern.add(m); return m; };

export const SPALTEN = 7, STOCKE = 13, FB = 3.4, FH = 2.9, HELD = [3, 6];
export const fensterOrt = (s, e) => [(s - (SPALTEN - 1) / 2) * FB, e * FH + 1.75];

/** Hochhaus gegenueber, Front bei z = 0, Blick aus +z */
export function hochhaus() {
  const s = new THREE.Scene(); s.fog = new THREE.FogExp2(0x0b1420, 0.0135); s.background = new THREE.Color(0x060b13);
  const r = zufall(5), b = SPALTEN * FB, h = STOCKE * FH, bt = beton();
  const wand = stoff({ ...kachel(bt, 0.5, 0.4), bumpScale: 2.2, color: 0x8f9aa8 }), dunkel = stoff({ color: 0x10141b, roughness: 0.6 }), metall = stoff({ color: 0x2b323c, roughness: 0.45, metalness: 0.6 });
  const pfeiler = [], bruest = [], decken = [], rahmen = [], glas = [], balkon = [], gitter = [];
  for (let i = 0; i <= SPALTEN; i++) pfeiler.push([(i - SPALTEN / 2) * FB, h / 2, 0, 0.95, h, 0.7]);
  for (let e = 0; e < STOCKE; e++) {
    decken.push([0, e * FH, 0.10, b + 0.6, 0.26, 0.95]);
    for (let i = 0; i < SPALTEN; i++) {
      const [x, y] = fensterOrt(i, e), held = i === HELD[0] && e === HELD[1];
      bruest.push([x, e * FH + 0.56, 0, FB - 0.9, 0.92, 0.5]);
      for (const k of held ? [-1, 1] : [-1, 0.12, 1]) rahmen.push([x + k * 1.2, y, -0.1, 0.07, 1.62, 0.09]);
      for (const k of [-1, 1]) rahmen.push([x, y + k * 0.8, -0.1, 2.46, 0.07, 0.09]);
      if (!held) glas.push([x, y, -0.14, 2.4, 1.6, 1]);
      if (i % 3 === 1 && !held) { balkon.push([x, e * FH + 0.08, 0.95, FB - 0.7, 0.16, 1.3]); for (let g = 0; g < 14; g++) gitter.push([x - 1.25 + g * 0.193, e * FH + 0.62, 1.56, 0.028, 0.95, 0.028]); gitter.push([x, e * FH + 1.1, 1.56, 2.6, 0.05, 0.06]); }
    }
  }
  const einer = Q(1, 1, 1);
  for (const [m, o] of [[wand, pfeiler], [wand, bruest], [wand, decken], [wand, balkon], [metall, rahmen], [metall, gitter]]) s.add(viele(einer, m, o));
  s.add(viele(new THREE.PlaneGeometry(1, 1), stoff({ color: 0x0a1018, roughness: 0.12, metalness: 0.85 }), glas));
  teil(s, Q(b + 1.4, 0.9, 6), wand, 0, h + 0.3, -2.4); teil(s, Q(5, 2.6, 4), wand, 4, h + 2, -3);
  for (let i = 0; i < 7; i++) teil(s, Q(0.05, 2 + r() * 3.5, 0.05), metall, -9 + i * 3 + r(), h + 2.2, -1 - r() * 2);
  for (const x of [-b / 2 - 0.2, b / 2 + 0.2]) teil(s, Q(1.2, h, 6), wand, x, h / 2, -2.8);
  // Beleuchtete Fenster: Vorhang, Lampe, Bewohner-Kram als Schatten
  const lichtStoff = (saat, warm) => new THREE.ShaderMaterial({ uniforms: { an: { value: 1 }, spuk: { value: 0 }, saat: { value: saat }, warm: { value: warm } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform float an,saat,spuk; uniform vec3 warm; ${RAUSCHEN}
    void main(){ float o=fract(saat*.37), v=.18+.22*o; float vor=smoothstep(v,v-.03,u.x)+smoothstep(1.-v*.8,1.-v*.8+.03,u.x); float falten=.62+.38*sin(u.x*95.+sin(u.y*5.+saat)*1.5);
      float lampe=exp(-14.*length((u-vec2(.35+.3*o,.86))*vec2(1.,.75))); float wand=.34+.5*u.y+.12*fbm(u*7.+saat); float kram=step(u.y,.10+.16*step(.5,hash21(vec2(floor(u.x*9.),saat)))*hash21(vec2(floor(u.x*9.),saat+2.)));
      vec3 c=warm*(wand+lampe*2.4); c=mix(c,warm*.55*falten*(.5+.6*u.y),clamp(vor,0.,1.)*.92); c*=1.-kram*.85; vec2 q=(u-vec2(.58,.0))*vec2(1.5,1.); q.x+=.035*sin(q.y*3.2); float br=.30-.10*smoothstep(.0,.5,q.y)-.115*smoothstep(.36,.60,q.y)+.022*smoothstep(.56,.68,q.y)-.095*smoothstep(.70,.95,q.y)+.004*sin(q.y*47.)*step(q.y,.4); float leib=smoothstep(.022,-.022,abs(q.x)-br)*smoothstep(.95,.90,q.y+q.x*.9);
      vec3 b=vec3(.34,.46,.62)*(.55+.45*falten*clamp(vor,0.,1.)+.25*fbm(u*9.)); b=mix(b,vec3(.004,.005,.008),leib); gl_FragColor=vec4(c*an*1.35+vec3(.004,.007,.012)+b*spuk,1.); }` });
  const lichter = [[1, 9], [5, 10], [2, 4], [5, 8], [0, 7], [5, 5], [2, 11], [6, 9], [4, 3], [1, 5], [4, 9]].map(([i, e], n) => {
    const [x, y] = fensterOrt(i, e), m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), lichtStoff(n * 3.7 + 1, n % 5 === 1 ? new THREE.Color(0.30, 0.46, 0.62) : new THREE.Color().setHSL(0.068 + 0.028 * r(), 0.82, 0.47))); m.position.set(x, y, -0.13); s.add(m);
    return { x, y, an: (w) => { m.material.uniforms.an.value = w; }, spuk: (w) => { m.material.uniforms.spuk.value = w; } };
  });
  // Das letzte Fenster: ein echtes Zimmer mit zwei Gestalten
  const [hx, hy] = fensterOrt(...HELD), zi = new THREE.Group(); zi.position.set(hx, HELD[1] * FH + 0.13, 0); s.add(zi);
  const tp = tapete(), wt = stoff({ ...kachel(tp, 1.2, 1), bumpScale: 0.8 });
  teil(zi, Q(3.3, 2.75, 0.1), wt, 0, 1.37, -4.3); for (const k of [-1, 1]) teil(zi, Q(0.1, 2.75, 4.2), wt, k * 1.62, 1.37, -2.3);
  teil(zi, Q(3.3, 0.1, 4.2), stoff({ ...kachel(dielen(), 1, 1.2) }), 0, 0, -2.3); teil(zi, Q(3.3, 0.1, 4.2), stoff({ color: 0x8c8473 }), 0, 2.72, -2.3);
  teil(zi, Q(0.98, 2.08, 0.06), stoff({ color: 0x3a2a1d, roughness: 0.6 }), 0.55, 1.05, -4.22); const spalt = teil(zi, Q(0.86, 2.0, 0.05), new THREE.MeshBasicMaterial({ color: 0x010101 }), 0.55, 1.03, -4.19); spalt.castShadow = false;
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) teil(zi, new THREE.CylinderGeometry(0.052, 0.06, 2.3, 8), stoff({ color: 0x5b4632 }), k * (1.40 - i * 0.052), 1.4, -0.42 - (i % 2) * 0.05);
  teil(zi, new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), dunkel, 0, 2.5, -1.75, false);
  const birne = teil(zi, new THREE.SphereGeometry(0.062, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc27a }), 0, 2.25, -1.75, false); birne.receiveShadow = false;
  const licht = new THREE.SpotLight(0xffbe84, 60, 9, 1.35, 0.7, 1.6); licht.position.set(0, 2.35, -1.75); licht.target.position.set(0, 0, -1.7); licht.castShadow = true; licht.shadow.mapSize.set(1024, 1024); licht.shadow.bias = -0.002; licht.shadow.camera.near = 0.15; zi.add(licht, licht.target);
  const fuell = new THREE.PointLight(0xff9a4d, 7, 7, 1.7); fuell.position.set(0, 1.9, -2.4); zi.add(fuell);
  const ich = new Mensch('erzaehler', { arm2: 0 }, 0.0125); ich.position.set(-0.12, 0.05, -0.62); zi.add(ich);
  const er = new Mensch('sammler', { neig: 0.5 }, 0.016); er.position.set(0.42, 0.05, -3.7); zi.add(er);
  const kante = new THREE.PointLight(0x9db6d8, 0, 5, 1.5); kante.position.set(-1.5, 2.1, 0.9); zi.add(kante);
  const hand = new Mensch('griff', { griff: 0 }, 0.0058); hand.visible = false; zi.add(hand);
  // Strasse, Laterne, Nachbarhaeuser, Himmel
  const str = teil(s, new THREE.PlaneGeometry(160, 120), stoff({ ...kachel(asphalt(), 30, 24), roughness: 0.28, metalness: 0.35, bumpScale: 1.2 }), 0, 0, 20); str.rotation.x = -Math.PI / 2;
  const block = []; for (let i = 0; i < 16; i++) block.push([(i - 8) * 13 + r() * 5, 0, -45 - r() * 40, 9 + r() * 6, 30 + r() * 60, 9]); s.add(viele(Q(1, 1, 1), stoff({ color: 0x141c28 }), block));
  const himmelslicht = new THREE.HemisphereLight(0x4a6c9c, 0x1a120c, 1.7); s.add(himmelslicht); const mond = new THREE.DirectionalLight(0x86a8dc, 1.7); mond.position.set(-30, 45, 38); s.add(mond);
  const lampen = []; for (const x of [-11, 9]) { const l = new THREE.PointLight(0xff9a50, 120, 26, 1.8); l.position.set(x, 6.3, 7); s.add(l); lampen.push(l); teil(s, Q(0.12, 6.2, 0.12), metall, x, 3.1, 7); teil(s, new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.9) }), x, 6.25, 7, false); }
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, blitz: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; uniform float t,blitz; ${RAUSCHEN} void main(){ vec2 q=p.xz/(abs(p.y)+.25)*1.6; float w=fbm(q+t*.02), k=fbm(q*2.3-t*.03+w*2.); vec3 c=mix(vec3(.010,.017,.032),vec3(.050,.070,.105),smoothstep(.35,.85,w*.6+k*.5)); c+=vec3(.070,.040,.020)*smoothstep(.35,-.05,p.y); c+=vec3(.5,.62,.85)*blitz*smoothstep(.3,.9,k+w*.4); gl_FragColor=vec4(c,1.); }` })); s.add(himmel);
  const nebel = [[4, 5, 0.30], [10, 9, 0.22], [17, 15, 0.16]].map(([z, y, st], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, st: { value: st }, n: { value: i * 7.3 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform float t,st,n; ${RAUSCHEN} void main(){ vec2 q=u*vec2(7.,2.6)+vec2(t*(.10+n*.01),n); float w=smoothstep(.38,.82,fbm(q+fbm(q*1.7-t*.05)*.8)); float r=smoothstep(0.,.25,u.y)*smoothstep(1.,.35,u.y)*smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x); vec3 c=mix(vec3(.55,.30,.15),vec3(.16,.24,.38),smoothstep(.1,.6,u.y)); gl_FragColor=vec4(c*w*r*st,1.); }` })); m.position.set(0, y, z); s.add(m); return m; });
  const reg = regen(3600, 30, 48, 30); reg.position.set(0, 0, 3); s.add(reg);
  return { szene: s, lichter, licht, fuell, birne, kante, ich, er, hand, mond, himmelslicht, nebel, himmel, regen: reg, held: [hx, hy], zimmerY: zi.position.y,
    hell(w) { licht.intensity = 52 * w; fuell.intensity = 4.2 * w; birne.material.color.setRGB(7 * w + 0.02, 4.1 * w + 0.015, 1.7 * w + 0.01); } };
}

/** Regen als duenne Striche; laeuft endlos und immer gleich */
export function regen(n, breit, hoch, tief) {
  const r = zufall(77), geo = new THREE.InstancedBufferGeometry(); const p = new THREE.PlaneGeometry(1, 1); geo.index = p.index; geo.setAttribute('position', p.attributes.position);
  geo.setAttribute('ort', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => [(r() - 0.5) * breit, r() * hoch, r() * tief, 0.7 + r() * 0.6][i % 4]), 4)); geo.instanceCount = n;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, hoch: { value: hoch }, staerke: { value: 0.75 } },
    vertexShader: 'attribute vec4 ort; uniform float t,hoch; varying float a; void main(){ float y=mod(ort.y-t*19.*ort.w,hoch); vec4 v=modelViewMatrix*vec4(ort.x+y*.035,y,ort.z,1.); float d=-v.z; v.x+=position.x*(.006+d*.0007); v.y+=position.y*.85*ort.w; a=smoothstep(1.,5.,d)*smoothstep(46.,14.,d)*(.5-abs(position.y))*2.; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'varying float a; uniform float staerke; void main(){ gl_FragColor=vec4(vec3(.62,.75,.95)*a*staerke,1.); }' })); m.frustumCulled = false; return m;
}

function rund() { const n = 16, d = new Uint8Array(n * n * 4).map((_, i) => (i % 4 < 3 ? 255 : 255 * klemme(1.1 - Math.hypot(((i >> 2) % n) - 7.5, Math.floor((i >> 2) / n) - 7.5) / 7))), t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; return t; }

/** Der verlassene Flur drueben */
export function flur() {
  const s = new THREE.Scene(); s.fog = new THREE.FogExp2(0x05080a, 0.085); s.background = new THREE.Color(0x020304);
  const r = zufall(21), L = 26, w = stoff({ ...kachel(tapete(), 9, 1), bumpScale: 1.4, color: 0xa9b3a2 }), holz = stoff({ color: 0x33261b, roughness: 0.55 }), papier = stoff({ color: 0xb5b0a0, side: THREE.DoubleSide });
  for (const k of [-1, 1]) { const m = teil(s, new THREE.PlaneGeometry(L, 2.7), w, k * 1.05, 1.35, -L / 2); m.rotation.y = -k * Math.PI / 2; teil(s, Q(0.03, 0.14, L), holz, k * 1.03, 0.07, -L / 2); }
  const bo = teil(s, new THREE.PlaneGeometry(2.1, L), stoff({ ...kachel(dielen(), 1, 10), roughness: 0.5, bumpScale: 1.5 }), 0, 0, -L / 2); bo.rotation.x = -Math.PI / 2;
  const de = teil(s, new THREE.PlaneGeometry(2.1, L), stoff({ ...kachel(beton(), 1, 9), color: 0x9a9a90 }), 0, 2.7, -L / 2); de.rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const z = -2 - i * 3.4 - (k > 0 ? 1.5 : 0), auf = (i * 2 + (k > 0 ? 1 : 0)) % 5 === 2;
    teil(s, Q(0.10, 2.14, 1.06), holz, k * 1.02, 1.07, z); teil(s, Q(0.11, 2.02, 0.92), auf ? new THREE.MeshBasicMaterial({ color: 0 }) : stoff({ color: 0x4a3a2b, roughness: 0.5 }), k * 1.0, 1.02, z);
    if (auf) { const t = teil(s, Q(0.86, 2.0, 0.05), stoff({ color: 0x4a3a2b, roughness: 0.5 }), k * 0.68, 1.02, z - 0.62); t.rotation.y = k * 0.5; } else teil(s, new THREE.SphereGeometry(0.035, 12, 8), stoff({ color: 0xb08d4a, metalness: 0.8, roughness: 0.3 }), k * 0.93, 1.0, z + 0.36); }
  for (let i = 0; i < 46; i++) { const p = teil(s, new THREE.PlaneGeometry(0.21, 0.29), papier, (r() - 0.5) * 1.7, 0.012 + i * 0.0004, -1 - r() * 20); p.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.08, 0, r() * 6); }
  const lampen = [-4.5, -11.5, -18.5].map((z, i) => { const l = new THREE.PointLight(0xbfe0c8, 12, 9, 1.6); l.position.set(0, 2.45, z); s.add(l); const roehre = teil(s, Q(0.09, 0.05, 1.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 2.66, z, false);
    return { an(w) { l.intensity = 13 * w; roehre.material.color.setRGB(3.1 * w + 0.02, 3.8 * w + 0.03, 3.2 * w + 0.025); }, i }; });
  const er = new Mensch('sammler', { neig: 0.2 }, 0.022); er.position.set(0.1, 0, -21.5); s.add(er); s.add(new THREE.AmbientLight(0x23303a, 0.7));
  const st = new Float32Array(600 * 3).map((_, i) => [(r() - 0.5) * 2, r() * 2.6, -r() * 16][i % 3]), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(st, 3)); const staub = new THREE.Points(sg, new THREE.PointsMaterial({ map: rund(), color: 0x9fb5a5, size: 0.010, transparent: true, opacity: 0.55, depthWrite: false })); s.add(staub);
  return { szene: s, lampen, er, staub };
}

/** Das eigene Zimmer: steht vor dem Hochhaus, Blick ueber die Schulter */
export function zimmerDavor(haus, z = 23) {
  const g = new THREE.Group(); g.position.set(haus.held[0], haus.zimmerY, z); haus.szene.add(g);
  const wand = stoff({ color: 0x1b2230 }), holz = stoff({ color: 0x3a4454, roughness: 0.4 }), tuch = stoff({ color: 0x2a2530 });
  for (const k of [-1, 1]) { teil(g, Q(1.6, 3, 0.2), wand, k * 1.34, 1.4, 0); teil(g, Q(0.055, 1.7, 0.09), holz, k * 0.52, 1.62, 0.06); for (let i = 0; i < 4; i++) teil(g, new THREE.CylinderGeometry(0.030, 0.036, 2.2, 8), tuch, k * (0.60 - i * 0.05), 1.5, 0.2 + (i % 2) * 0.03); }
  teil(g, Q(3, 0.9, 0.24), wand, 0, 0.38, 0); teil(g, Q(3, 0.9, 0.2), wand, 0, 2.92, 0); for (const y of [0.85, 2.45]) teil(g, Q(1.1, 0.06, 0.12), holz, 0, y, 0.06); teil(g, Q(1.3, 0.04, 0.34), holz, 0, 0.88, 0.2);
  const ich = new Mensch('erzaehler', { arm: 0 }, 0.0125); ich.rotation.y = Math.PI; ich.position.set(-0.17, 0.05, 0.70); g.add(ich);
  const rand = new THREE.PointLight(0x9fc0f0, 9, 5, 1.6); rand.position.set(0.55, 2.2, -0.5); g.add(rand); const warm = new THREE.PointLight(0xffa766, 2.6, 4, 1.6); warm.position.set(-0.5, 1.75, -0.6); g.add(warm);
  return { gruppe: g, ich, rand, warm };
}
export { misch, klemme, Q, stoff, kachel, viele, teil, rund };
