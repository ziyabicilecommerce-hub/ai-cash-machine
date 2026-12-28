// Buehne: haelt Linse, Untertitel und Schnittblitz zusammen. Ein Film liefert nur noch Szenen, Kamera und Klangliste.
import { Linse } from './linse.js';
import { Schrift } from './schrift.js';
import { weich } from './haut.js';

export function aufbauen(renderer, b, h, worte, film) {
  const linse = new Linse(renderer, b, h, null), text = new Schrift(b, h, worte), f = film.bauen({ b, h, worte, renderer });
  linse.mE.uniforms.schrift.value = text.textur; const schnitte = Object.values(f.schnitt);
  return { dauer: f.dauer, schnitt: f.schnitt, marken: f.marken || {}, klang: f.klang, cover: f.cover, bild(t) {
    const o = { t, schein: 1, korn: 0.05, fokus: 20, blende: 0, regen: 0, blitz: 0, dunkel: 0, schwelle: 0.75, ...f.farben }, { szene, kam, extra } = f.bild(t, o);
    for (const z of schnitte) if (t >= z && t < z + 0.1) o.blitz += (f.schnittblitz ?? 0.14) * (1 - (t - z) / 0.1);
    o.dunkel = Math.max(o.dunkel, 1 - weich(0, 0.12, t)); text.zeichnen(t, { kraft: f.kraft, ...extra }); linse.bild(szene, kam, o);
  } };
}
