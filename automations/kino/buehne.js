// Buehne: haelt Linse, Untertitel und Schnittblitz zusammen. Ein Film liefert nur noch Szenen, Kamera und Klangliste.
import { Linse } from './linse.js';
import { Schrift } from './schrift.js';
import { weich } from './haut.js';

/** Dieselben Schlaege wie in klang.py: werden schneller und staerker */
export function herzschlaege([a, e]) { const l = []; for (let z = a; z < e;) { const q = (z - a) / (e - a); l.push([z, 0.4 + 0.6 * q]); z += 0.92 - 0.42 * q; } return l; }
/** Spannung fuer jeden Film: Bild pulst mit dem Herz, die Kamera zuckt bei f.schreck = [[zeit, staerke], ...] */
function spannung(f, puls, t, kam, o) {
  let zoom = 1; for (const [z, s] of puls) if (t >= z && t < z + 0.6) { const w = s * Math.exp(-(t - z) * 8); zoom -= 0.022 * w; o.dunkel = Math.max(o.dunkel, 0.16 * w); }
  for (const [z, s = 1] of f.schreck || []) if (t >= z && t < z + 0.9) { const w = s * Math.exp(-(t - z) * 6.5); zoom -= 0.05 * w; kam.rotateX(0.020 * w * Math.sin(t * 97)); kam.rotateY(0.018 * w * Math.sin(t * 83 + 1)); kam.rotateZ(0.030 * w * Math.sin(t * 71 + 2)); }
  if (zoom !== 1) { kam.fov *= zoom; kam.updateProjectionMatrix(); }
}

export function aufbauen(renderer, b, h, worte, film) {
  const linse = new Linse(renderer, b, h, null), text = new Schrift(b, h, worte), f = film.bauen({ b, h, worte, renderer });
  linse.mE.uniforms.schrift.value = text.textur; const schnitte = Object.values(f.schnitt), puls = herzschlaege(f.klang.herz);
  return { dauer: f.dauer, schnitt: f.schnitt, marken: f.marken || {}, klang: f.klang, cover: f.cover, bild(t) {
    const o = { t, schein: 1, korn: 0.05, fokus: 20, blende: 0, regen: 0, blitz: 0, dunkel: 0, schwelle: 0.75, ...f.farben }, { szene, kam, extra } = f.bild(t, o);
    for (const z of schnitte) if (t >= z && t < z + 0.1) o.blitz += (f.schnittblitz ?? 0.14) * (1 - (t - z) / 0.1);
    spannung(f, puls, t, kam, o); o.dunkel = Math.max(o.dunkel, 1 - weich(0, 0.12, t)); text.zeichnen(t, { kraft: f.kraft, ...extra }); linse.bild(szene, kam, o);
  } };
}
