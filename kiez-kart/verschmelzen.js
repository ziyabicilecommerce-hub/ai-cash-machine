// Kiez-Kart – viele unbewegte Teile zu wenigen Meshes zusammenfassen (ein Mesh pro Material-Art und Farbe).
// Spart auf dem Handy hunderte Zeichenaufrufe pro Bild – der Hauptgrund fürs Ruckeln.
import * as THREE from './three.module.min.js';

export function verschmelzen(gruppe) {
  gruppe.updateMatrixWorld(true);
  const innen = gruppe.matrixWorld.clone().invert();
  const toepfe = new Map(), weg = [];
  gruppe.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.map || o.material.transparent || o.userData.bewegt) return;
    const m = o.material;
    const schluessel = `${m.type}|${m.color.getHex()}|${m.emissive ? m.emissive.getHex() : ''}|${m.emissiveIntensity ?? ''}|${m.side}|${m.roughness ?? ''}|${m.metalness ?? ''}`;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(innen.clone().multiply(o.matrixWorld));
    if (!toepfe.has(schluessel)) toepfe.set(schluessel, { mat: m, teile: [] });
    toepfe.get(schluessel).teile.push(geo); weg.push(o);
  });
  for (const o of weg) o.parent.remove(o);
  for (const { mat, teile } of toepfe.values()) {
    const n = teile.reduce((a, t) => a + t.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let off = 0;
    for (const t of teile) { pos.set(t.attributes.position.array, off * 3); nor.set(t.attributes.normal.array, off * 3); off += t.attributes.position.count; t.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.computeBoundingSphere();
    gruppe.add(new THREE.Mesh(geo, mat));
  }
  return gruppe;
}

// Gleiche Farbe = gleiches Material (spart Shader-Wechsel)
const lager = new Map();
export function material(art, farbe, extra = {}) {
  const schluessel = `${art}|${farbe}|${JSON.stringify(extra)}`;
  if (!lager.has(schluessel)) lager.set(schluessel, new THREE[art]({ color: farbe, ...extra }));
  return lager.get(schluessel);
}
