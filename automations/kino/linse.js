// Die Kamera-Linse: Schaerfentiefe, Regen auf der Scheibe, Lichtschein, Farbstimmung, Filmkorn, Untertitel.
import * as THREE from 'three';
import { RAUSCHEN } from './haut.js';

const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const SCHAERFE = /* glsl */`
varying vec2 u; uniform sampler2D bild, tiefe; uniform vec2 px; uniform float nah, fern, fokus, blende, regen, t;
${RAUSCHEN}
float dist(vec2 p){ float z=texture2D(tiefe,p).x*2.-1.; return 2.*nah*fern/(fern+nah-z*(fern-nah)); }
float unschaerfe(float d){ return clamp(blende*abs(d-fokus)/max(d,.05),0.,1.)*0.034; }
// Tropfen: ruhende Perlen und laufende Bahnen; xy = Lichtbrechung, z = Maske
vec3 perlen(vec2 p,float n,float s){ vec2 g=p*n, i=floor(g), f=fract(g)-.5; float h=hash21(i+s), h2=hash21(i*1.7+s+3.1);
  vec2 m=(vec2(h,fract(h2*31.))-.5)*.44; float r=(.07+.17*fract(h*17.))*step(.62,h2); vec2 d=f-m; d.y*=.82;
  float k=smoothstep(r,r*.45,length(d))*step(.001,r); return vec3(d*k*(12./n),k); }
vec3 bahnen(vec2 p,float n,float s){ vec2 g=vec2(p.x*n,p.y*n*.22); float i=floor(g.x), h=hash21(vec2(i,s)); float x=fract(g.x)-.5-(h-.5)*.5;
  float da=step(.62,h); x+=sin(p.y*17.+h*30.)*.05; float lauf=fract(p.y*.42+t*(.06+.12*h)+h*9.); float y=(lauf-.12)/.42*n;
  float kopf=smoothstep(.16,.07,length(vec2(x,y*.7)))*da; float spur=smoothstep(.06,.02,abs(x))*smoothstep(.12,.16,lauf)*smoothstep(.62,.16,lauf)*da;
  float k=max(kopf,spur*.4); return vec3(x*k*.75,y*kopf*.5,k); }
void main(){
  vec2 p=u, v=vec2(u.x*px.y/px.x,u.y); float klar=0.; vec2 b=vec2(0);
  if(regen>0.){ vec3 a=perlen(v,15.,1.)+perlen(v+7.3,29.,2.)+perlen(v+3.1,58.,3.)*.7+bahnen(v,9.,5.); b=a.xy*regen; klar=clamp(a.z,0.,1.)*regen; p=clamp(u-b*.16,.001,.999); }
  float d=dist(p), r=max(unschaerfe(d), regen*.0022)*(1.-klar*.85);
  vec3 s=texture2D(bild,p).rgb; float w=1.; float dreh=hash21(u*px)*6.283;
  if(r>.0006) for(int i=0;i<30;i++){ float a=float(i)*2.39996+dreh, q=sqrt((float(i)+.5)/30.); vec2 o=vec2(cos(a),sin(a))*q*r*vec2(px.x>px.y?1.:px.y/px.x*.62,.62);
    float d2=dist(p+o), r2=max(unschaerfe(d2),regen*.0022*(1.-klar)); float g=(d2<d-.4)?smoothstep(.2,1.,r2/(q*r+1e-5)):1.;
    vec3 c=texture2D(bild,clamp(p+o,.001,.999)).rgb; g*=1.+dot(c,vec3(.6))*.9; s+=c*g; w+=g; }
  s/=w; if(regen>0.) s=mix(s,s*1.15+vec3(.010,.014,.020),klar*.6);
  gl_FragColor=vec4(s,1.);
}`;
const HELL = 'varying vec2 u; uniform sampler2D bild; uniform vec2 px; uniform float schwelle; void main(){ vec3 s=vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture2D(bild,u+vec2(x,y)/px).rgb; s/=9.; float l=max(s.r,max(s.g,s.b)); gl_FragColor=vec4(s*smoothstep(schwelle,schwelle+.9,l),1.); }';
const WEICH = 'varying vec2 u; uniform sampler2D bild; uniform vec2 px, r; void main(){ vec3 s=texture2D(bild,u).rgb*.19; float g[5]; g[0]=.17;g[1]=.12;g[2]=.07;g[3]=.03;g[4]=.015; for(int i=0;i<5;i++){ vec2 o=r*float(i+1)/px; s+=(texture2D(bild,u+o).rgb+texture2D(bild,u-o).rgb)*g[i]; } gl_FragColor=vec4(s,1.); }';
const ENDE = /* glsl */`
varying vec2 u; uniform sampler2D bild, g1, g2, g3, strahl, schrift; uniform vec2 px; uniform float t, schein, korn, dunkel, blitz, kalt; uniform vec3 schatten, lichter;
${RAUSCHEN}
vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 m=u-.5; float e=dot(m,m); vec2 k=m*e*.010;
  vec3 c=vec3(texture2D(bild,u+k).r,texture2D(bild,u).g,texture2D(bild,u-k).b);
  c+=schein*(texture2D(g1,u).rgb*.55+texture2D(g2,u).rgb*.60+texture2D(g3,u).rgb*vec3(.80,.62,.55)) + texture2D(strahl,u).rgb*vec3(.30,.52,1.)*.5*schein;
  c*=mix(1.,smoothstep(.62,.06,e),.72); c+=blitz*vec3(.55,.68,.9)*.35;
  c=film(c*1.28); float l=dot(c,vec3(.25,.65,.10));
  c=mix(c,c*schatten+(schatten-1.)*.03+vec3(.004,.004,.006),(1.-smoothstep(.0,.42,l))*kalt);          // Schatten kalt
  c=mix(vec3(l),c,1.12); c+=lichter*smoothstep(.35,.9,l);                             // Lichter warm
  c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.35);
  float n=hash21(u*px+fract(t*7.13)*917.)+hash21(u*px*.5+fract(t*3.7)*311.)-1.; c+=n*korn*(1.-.6*l);
  c*=1.-dunkel; vec4 s=texture2D(schrift,u); c=mix(c,s.rgb,s.a);
  gl_FragColor=vec4(c,1.);
}`;

export class Linse {
  constructor(renderer, b, h, schrift) {
    this.r = renderer; this.b = b; this.h = h;
    const ziel = (f, mehr = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(b * f)), Math.max(2, Math.round(h * f)), { type: THREE.HalfFloatType, depthBuffer: false, ...mehr });
    this.szene = ziel(1, { depthBuffer: true, samples: 4 }); this.szene.depthTexture = new THREE.DepthTexture(b, h, THREE.UnsignedIntType);
    this.scharf = ziel(1); this.stufen = [0.5, 0.25, 0.125, 0.0625].map((f) => [ziel(f), ziel(f)]); this.strahl = [ziel(0.25), ziel(0.25)];
    const stoff = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    const px = { value: new THREE.Vector2(b, h) }, W = (value) => ({ value });
    this.mS = stoff(SCHAERFE, { bild: W(null), tiefe: W(null), px, nah: W(0.05), fern: W(200), fokus: W(10), blende: W(0), regen: W(0), t: W(0) });
    this.mH = stoff(HELL, { bild: W(null), px: W(new THREE.Vector2()), schwelle: W(0.9) });
    this.mW = stoff(WEICH, { bild: W(null), px: W(new THREE.Vector2()), r: W(new THREE.Vector2()) });
    this.mE = stoff(ENDE, { bild: W(null), g1: W(null), g2: W(null), g3: W(null), strahl: W(null), schrift: W(schrift), px, t: W(0), schein: W(1), korn: W(0.05), dunkel: W(0), blitz: W(0), kalt: W(1), schatten: W(new THREE.Vector3(0.80, 1.0, 1.16)), lichter: W(new THREE.Vector3(0.030, 0.013, 0)) });
    this.flaeche = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.flaeche.frustumCulled = false; this.buehne = new THREE.Scene(); this.buehne.add(this.flaeche); this.auge = new THREE.Camera();
  }
  lauf(stoff, ziel) { this.flaeche.material = stoff; this.r.setRenderTarget(ziel); this.r.render(this.buehne, this.auge); }
  weich(von, a, b, weite) {
    const u = this.mW.uniforms; u.px.value.set(a.width, a.height);
    u.bild.value = von.texture; u.r.value.set(weite, 0); this.lauf(this.mW, b); u.bild.value = b.texture; u.r.value.set(0, weite); this.lauf(this.mW, a);
  }
  bild(szene, kamera, o) {
    const r = this.r, s = this.mS.uniforms, e = this.mE.uniforms;
    r.setRenderTarget(this.szene); r.render(szene, kamera);
    Object.assign(s.bild, { value: this.szene.texture }); s.tiefe.value = this.szene.depthTexture; s.nah.value = kamera.near; s.fern.value = kamera.far;
    s.fokus.value = o.fokus ?? 10; s.blende.value = o.blende ?? 0; s.regen.value = o.regen ?? 0; s.t.value = o.t; this.lauf(this.mS, this.scharf);
    const [a, b, c, d] = this.stufen; this.mH.uniforms.bild.value = this.scharf.texture; this.mH.uniforms.px.value.set(this.b, this.h); this.mH.uniforms.schwelle.value = o.schwelle ?? 0.8;
    this.lauf(this.mH, a[0]); this.weich(a[0], a[0], a[1], 1.2); this.weich(a[0], b[0], b[1], 1.4); this.weich(b[0], c[0], c[1], 1.6); this.weich(c[0], d[0], d[1], 2.2);
    const w = this.mW.uniforms, q = this.strahl; w.px.value.set(q[0].width, q[0].height); w.bild.value = b[0].texture; w.r.value.set(6, 0); this.lauf(this.mW, q[0]); w.bild.value = q[0].texture; w.r.value.set(11, 0); this.lauf(this.mW, q[1]);
    e.bild.value = this.scharf.texture; e.g1.value = b[0].texture; e.g2.value = c[0].texture; e.g3.value = d[0].texture; e.strahl.value = q[1].texture;
    e.t.value = o.t; e.schein.value = o.schein ?? 1; e.korn.value = o.korn ?? 0.05; e.dunkel.value = o.dunkel ?? 0; e.blitz.value = o.blitz ?? 0; e.kalt.value = o.kalt ?? 1; if (o.schatten) e.schatten.value.fromArray(o.schatten); if (o.lichter) e.lichter.value.fromArray(o.lichter);
    this.lauf(this.mE, null);
  }
}
