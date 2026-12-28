// Baukasten fuer alle Filme: Leuchtanzeige, Lichtkegel, Sterne, Himmel, Nebelschwaden, Schwebeteilchen.
import * as THREE from 'three';
import { zufall, klemme, RAUSCHEN } from './haut.js';
import { Q, stoff, kachel, viele, teil, rund } from './orte.js';
export { Q, stoff, kachel, viele, teil, rund };
const VS = 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export const schatten = (fragmentShader, uniforms = {}, mehr = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 u; varying vec3 w; ${RAUSCHEN}\n${fragmentShader}`, uniforms, ...mehr });
export const glueh = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

/** Leuchtanzeige aus einzelnen Punkten */
export function led(breit, hoch, sp, ze) {
  const c = document.createElement('canvas'); c.width = sp; c.height = ze; const x = c.getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(breit, hoch), schatten('uniform sampler2D b; uniform vec2 n; uniform vec3 f; uniform float an; void main(){ vec2 g=u*n, z=fract(g)-.5; float k=texture2D(b,(floor(g)+.5)/n).r; float p=smoothstep(.46,.30,length(z)); gl_FragColor=vec4(f*(k*an*3.2+.018)*p+vec3(.004),1.); }', { b: { value: t }, n: { value: new THREE.Vector2(sp, ze) }, f: { value: new THREE.Color(1, 0.42, 0.05) }, an: { value: 1 } }));
  let stand = ''; m.zeige = (text, farbe = [1, 0.42, 0.05], an = 1) => { m.material.uniforms.an.value = an; m.material.uniforms.f.value.setRGB(...farbe); if (text === stand) return; stand = text; x.fillStyle = '#000'; x.fillRect(0, 0, sp, ze); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let g = ze * 0.98; do { x.font = `750 ${g}px KinoSchrift`; g *= 0.96; } while (x.measureText(text).width > sp * 0.94); x.fillText(text, sp / 2, ze * 0.54); const d = x.getImageData(0, 0, sp, ze); for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i] > 105 ? 255 : 0; x.putImageData(d, 0, 0); t.needsUpdate = true; };
  return m;
}
/** Sichtbarer Lichtkegel entlang -y der Gruppe; Spitze im Ursprung */
export function kegel(laenge, radius, farbe, st = 0.5) {
  const g = new THREE.CylinderGeometry(radius * 0.06, radius, laenge, 40, 1, true); g.translate(0, -laenge / 2, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: new THREE.Color(...farbe) }, st: { value: st }, t: { value: 0 } },
    vertexShader: 'varying vec2 u; varying vec3 n, p, w; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); p=-q.xyz; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec2 u; varying vec3 n, p, w; uniform vec3 f; uniform float st, t; ${RAUSCHEN} void main(){ float r=pow(abs(dot(normalize(n),normalize(p))),1.6); float s=.65+.6*fbm(w.xy*.9+vec2(t*.12,w.z*.7)); gl_FragColor=vec4(f*st*r*s*pow(u.y,1.5),1.); }` })); m.frustumCulled = false; return m;
}
export function sterne(n, radius, hell = 1) {
  const r = zufall(404), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), h = (0.12 + r() ** 6 * 2.4) * hell; p.set([radius * q * Math.cos(a), radius * z, radius * q * Math.sin(a)], i * 3); c.set([h, h * (0.88 + r() * 0.12), h * (0.85 + r() * 0.3)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, map: rund(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; return m;
}
/** Himmelskuppel; koerper: GLSL, setzt vec3 c aus Richtung p und Zeit t */
export function himmel(koerper, mehr = {}, radius = 300) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, ...mehr }, vertexShader: 'varying vec3 pr; void main(){ pr=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 pr; uniform float t; ${RAUSCHEN} ${Object.keys(mehr).map((k) => `uniform float ${k};`).join(' ')} void main(){ vec3 p=normalize(pr), c=vec3(0); ${koerper} gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; return m;
}
/** Nebelschwade: stehende oder liegende Flaeche mit ziehendem Rauschen */
export function schwade(breit, hoch, farbe, st, tempo = 0.1, mass = [6, 2.5]) {
  return new THREE.Mesh(new THREE.PlaneGeometry(breit, hoch), schatten('uniform float t,st,v; uniform vec3 f; uniform vec2 m; void main(){ vec2 q=u*m+vec2(t*v,v*17.); float k=smoothstep(.34,.80,fbm(q+fbm(q*1.7-t*v*.6)*.9)); float r=smoothstep(0.,.22,u.y)*smoothstep(1.,.55,u.y)*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x); gl_FragColor=vec4(f*k*r*st,1.); }', { t: { value: 0 }, st: { value: st }, v: { value: tempo }, f: { value: new THREE.Color(...farbe) }, m: { value: new THREE.Vector2(...mass) } }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
}
export function teilchen(n, kasten, groesse, farbe, st = 0.6) {
  const r = zufall(88), p = Float32Array.from({ length: n * 3 }, (_, i) => (r() - 0.5) * kasten[i % 3]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: rund(), color: farbe, size: groesse, transparent: true, opacity: st, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; return m;
}
/** Text oder Zeichnung auf eine Flaeche: malen(ctx, b, h) */
export function bildflaeche(breit, hoch, b, h, malen, mehr = {}) {
  const c = document.createElement('canvas'); c.width = b; c.height = h; malen(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(breit, hoch), stoff({ map: t, ...mehr }));
}
/** Halme oder Wasserpflanzen: schmale, gebogene Streifen. orte: [x, z, hoehe, platt] ; platt 1 = liegt, sobald u.platt an ist */
export function halme(orte, o = {}) {
  const n = 5, pos = [], idx = []; for (let i = 0; i <= n; i++) { pos.push(-0.5, i / n, 0, 0.5, i / n, 0); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const r = zufall(55); g.setAttribute('ort', new THREE.InstancedBufferAttribute(Float32Array.from(orte.flatMap(([x, z, h, p = 0, y = 0]) => [x, y, z, h])), 4)); g.setAttribute('art', new THREE.InstancedBufferAttribute(Float32Array.from(orte.flatMap(([, , , p = 0]) => [r() * 6.283, r(), p])), 3)); g.instanceCount = orte.length;
  const V3 = (x) => ({ value: new THREE.Vector3(...x) }), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, wind: { value: o.wind ?? 0.12 }, tempo: { value: o.tempo ?? 1.6 }, breit: { value: o.breit ?? 0.012 }, aehre: { value: o.aehre ?? 1 }, platt: { value: 0 }, unten: V3(o.unten || [0.05, 0.03, 0.01]), oben: V3(o.oben || [0.9, 0.55, 0.2]), dunst: V3(o.dunst || [0.3, 0.2, 0.15]), dichte: { value: o.dichte ?? 0.03 } },
    vertexShader: 'attribute vec4 ort; attribute vec3 art; uniform float t,wind,tempo,breit,aehre,platt; varying float h,d,z; void main(){ h=position.y; z=art.y; float l=ort.w*(.8+.4*art.y); float w=breit*mix(1.-h*.7,mix(.35,2.6,smoothstep(.70,.82,h))*smoothstep(1.02,.9,h),aehre); vec2 q=vec2(cos(art.x),sin(art.x)); float b=(wind*(sin(t*tempo+ort.x*.45+ort.z*.3)+.5*sin(t*tempo*1.9+art.x))+.10*(art.y-.5))*h*h; float p=platt*art.z; vec3 v=vec3(ort.x+q.x*position.x*w+b*l,ort.y+h*l,ort.z+q.y*position.x*w+b*l*.4); v=mix(v,vec3(ort.x+q.x*position.x*w+(art.y-.5)*l*h*.9,ort.y+.03+.05*h*art.y,ort.z+h*l*.9),p); vec4 c=modelViewMatrix*vec4(v,1.); d=-c.z; gl_Position=projectionMatrix*c; }',
    fragmentShader: 'uniform vec3 unten,oben,dunst; uniform float dichte; varying float h,d,z; void main(){ vec3 c=mix(unten,oben,h*h*(.55+.7*z)); c=mix(dunst,c,exp(-d*d*dichte*dichte)); gl_FragColor=vec4(c,1.); }' })); m.frustumCulled = false; m.farbe = (u, ob, du, di) => { const q = m.material.uniforms; q.unten.value.set(...u); q.oben.value.set(...ob); q.dunst.value.set(...du); q.dichte.value = di; }; return m;
}
export const zeit = (t, ...m) => m.flat().forEach((x) => { if (x.material?.uniforms?.t) x.material.uniforms.t.value = t; });
export { klemme };
