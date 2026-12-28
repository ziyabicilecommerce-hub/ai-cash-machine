// "Das letzte Fenster" - eigener Kurzfilm. Schnitt und Bewegung haengen an den gesprochenen Woertern.
import * as THREE from 'three';
import { Linse } from './linse.js';
import { weich, misch, klemme, traege, zufall } from './haut.js';
import { hochhaus, flur, zimmerDavor } from './orte.js';
import { Schrift } from './schrift.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wackel = (t, s) => (Math.sin(t * 1.7 + s) + Math.sin(t * 2.9 + s * 2.3) * 0.6 + Math.sin(t * 5.3 + s * 4.1) * 0.25) / 1.85;
const flacker = (t, s, hart = 0.5) => { const r = zufall(Math.floor(t * 24) * 131 + s * 977)(); return r < hart ? 0.25 + r : 1; };

export function filmBauen(renderer, b, h, worte) {
  const wo = (w, n = 1) => { const t = worte.filter((x) => x[0].toLowerCase().replace(/[^a-zäöüß]/g, '') === w)[n - 1]; if (!t) throw new Error('Wort fehlt: ' + w); return { an: t[1], aus: t[2] }; };
  const m = { aus: wo('aus'), und: wo('und'), nie: wo('nie'), am: wo('am'), zwoelf: wo('zwölf'), gez: wo('mitgezählt'), rief: wo('rief'), da: wo('da'), mehr: wo('mehr'), heute: wo('heute'), darin: wo('darin'), jemand: wo('jemand'),
    hebe: wo('hebe'), hand1: wo('hand'), er: wo('er'), hebt: wo('hebt'), hand2: wo('hand', 2), kein: wo('kein'), nachbar: wo('nachbar'), bin: wo('bin'), ich: wo('ich', worte.filter((x) => /^ich\W*$/i.test(x[0])).length), hinter: wo('hinter'), steht: wo('steht', 2), einer: wo('einer'), uhr: wo('uhr'), es: wo('es', 2) };
  const ende = m.uhr.aus + 1.7, vor = 0.14;
  const schnitt = { nah: m.und.an - vor, zaehlen: m.am.an - vor, flur: m.rief.an - 0.3, letztes: m.heute.an - vor, schulter: m.hebe.an - 0.35, gesicht: m.kein.an - 0.45, hinter: m.hinter.an - 0.3, schluss: m.es.an - 0.1 };
  const haus = hochhaus(), gang = flur(), hier = zimmerDavor(haus), linse = new Linse(renderer, b, h, null), text = new Schrift(b, h, worte); linse.mE.uniforms.schrift.value = text.textur;
  const kam = new THREE.PerspectiveCamera(40, b / h, 0.08, 260), [hx, hy] = haus.held, ziel = V(0, 0, 0);
  const steh = (p, z, fov, roll = 0) => { kam.position.copy(p); kam.up.set(Math.sin(roll), Math.cos(roll), 0); ziel.copy(z); kam.lookAt(ziel); kam.fov = fov; kam.updateProjectionMatrix(); };
  const erstes = haus.lichter[3];

  return { dauer: ende, schnitt, marken: m, bild(t) {
    const o = { t, schein: 1, korn: 0.055, fokus: 30, blende: 0.0, regen: 0, blitz: 0, dunkel: 0, schwelle: 0.75 };
    let szene = haus.szene; hier.gruppe.visible = false; haus.er.visible = haus.hand.visible = false; haus.kante.intensity = 0; haus.hell(1); haus.regen.visible = true;
    haus.himmel.material.uniforms.t.value = t; haus.nebel.forEach((n) => { n.material.uniforms.t.value = t; n.visible = t < schnitt.gesicht; }); haus.regen.material.uniforms.t.value = t + 20;
    // Lichter drueben: erst eins, dann alle bis auf das letzte
    let an = 1;
    haus.lichter.forEach((l, i) => {
      l.spuk(0); if (t < schnitt.zaehlen) { const f = m.aus.an + 0.05; l.an(i !== 3 ? 1 : t > f ? 0.3 * Math.exp(-(t - f) * 16) : t > f - 0.5 ? flacker(t, 3, 0.45) : 1); return; }
      const f = misch(m.zwoelf.aus + 0.1, m.gez.aus - 0.1, ((i * 4) % 11) / 10); if (t < f) an++; l.an(t < f ? 1 : 0.4 * Math.exp(-(t - f) * 14));
    }); const zahl = t > schnitt.zaehlen + 0.1 && t < schnitt.flur ? an : 0;
    const blitz = (z) => (t < z ? 0 : Math.max(Math.exp(-(t - z) * 9), t > z + 0.13 ? 0.8 * Math.exp(-(t - z - 0.13) * 5) : 0));
    const bl = Math.max(blitz(0.18) * 0.7, blitz(m.nie.an - 0.1) * 0.8, blitz(m.jemand.an - 0.05)); haus.himmel.material.uniforms.blitz.value = bl; const innen = t >= schnitt.gesicht; haus.mond.intensity = innen ? 0.10 : 1.7 + bl * 2.6; haus.himmelslicht.intensity = innen ? 0.22 : t >= schnitt.schulter ? 0.8 : 1.7; o.blitz = bl * 0.2;

    if (t < schnitt.nah) {                                   // Kamerafahrt an der Fassade hoch
      const q = traege(klemme(t / (schnitt.nah + 0.4)));
      steh(V(misch(-7.5, erstes.x - 1.6, q) + wackel(t, 1) * 0.05, misch(7, erstes.y - 1.2, q), misch(17, 12.5, q)), V(misch(1.5, erstes.x, q), misch(21, erstes.y + 0.1, q), 0), misch(56, 44, q), misch(0.10, 0.0, q)); o.fokus = 15; o.blende = 0.35;
    } else if (t < schnitt.zaehlen) {                        // das tote Fenster
      const q = klemme((t - schnitt.nah) / (schnitt.zaehlen - schnitt.nah));
      erstes.spuk(Math.max(blitz(m.nie.an - 0.1), 0.9 * blitz(m.nie.an + 0.32)) * 1.1); steh(V(erstes.x + 0.7 + wackel(t, 4) * 0.02, erstes.y - 0.25, misch(5.6, 4.2, q)), V(erstes.x + 0.05, erstes.y, 0), 38, -0.03); o.fokus = misch(5.6, 4.3, q); o.blende = 0.6; o.regen = 0.7;
    } else if (t < schnitt.flur) {                           // das ganze Haus, ein Licht nach dem anderen
      const q = klemme((t - schnitt.zaehlen) / (schnitt.flur - schnitt.zaehlen));
      steh(V(misch(-5, 3.5, q), misch(17, 19.5, q), misch(46, 38, q)), V(0, 20.4, 0), 50, misch(-0.03, 0.03, q)); o.fokus = 40; o.schein = 1.25;
    } else if (t < schnitt.letztes) {                        // der leere Flur
      const q = klemme((t - schnitt.flur) / (schnitt.letztes - schnitt.flur)); szene = gang.szene;
      steh(V(wackel(t, 2) * 0.05, 1.42 + Math.abs(Math.sin(t * 5.2)) * 0.025, misch(-0.4, -8.2, q)), V(wackel(t, 7) * 0.12, 1.32, -24), 62, wackel(t, 9) * 0.02);
      const tot = m.mehr.an - 0.1; gang.lampen.forEach((l) => l.an(t > tot + 0.32 * 0 && l.i === 0 ? 0 : t > tot && l.i === 1 ? 0.04 * flacker(t, 5, 0.8) : [0.75, 0.9, 1][l.i] * flacker(t, l.i + 1, l.i === 2 ? 0.35 : 0.16)));
      gang.er.visible = t > m.da.an + 0.5; gang.er.leuchten(11, t); gang.er.position.z = -21.5; gang.staub.position.set(Math.sin(t * 0.5) * 0.1, t * 0.03 % 0.4, 0); o.fokus = 9; o.blende = 0.35; o.kalt = 1.2; o.schwelle = 0.9;
    } else if (t < schnitt.schulter) {                       // Zufahrt auf das letzte Licht
      const q = traege(klemme((t - schnitt.letztes) / (schnitt.schulter - schnitt.letztes) * 0.94));
      haus.ich.pose({ arm2: 0 }); steh(V(hx + misch(3.2, 0.2, q) + wackel(t, 3) * 0.03, hy + misch(-3, 0.0, q), misch(34, 6.2, q)), V(hx, hy + misch(1.2, 0.02, q), 0), misch(46, 30, q), misch(0.05, 0, q));
      o.fokus = misch(34, 6.4, q); o.blende = 0.45; o.regen = weich(0.0, 0.25, q) * 0.85; o.schein = 1.15;
    } else if (t < schnitt.gesicht) {                        // ueber die Schulter: beide heben die Hand
      const q = klemme((t - schnitt.schulter) / (schnitt.gesicht - schnitt.schulter)); hier.gruppe.visible = true;
      const a = weich(m.hebe.an - 0.1, m.hand1.an + 0.25, t), c = weich(m.hebt.an - 0.1, m.hand2.an + 0.2, t); hier.ich.pose({ arm: a, kopf: 0.02 }); haus.ich.pose({ arm2: c });
      const f = weich(m.er.an - 0.2, m.er.an + 0.25, t), d = misch(4.1, 3.7, traege(q));
      steh(V(hx + 0.02, haus.zimmerY + 1.60, 23 + d), V(hx + 0.02, haus.zimmerY + 1.52, 23), misch(24, 21.5, traege(q)), 0); o.fokus = misch(d - 0.7, 24 + d, f); o.blende = 0.7; o.schein = 1.1;
    } else if (t < schnitt.hinter) {                         // nah: das bin ich
      const q = klemme((t - schnitt.gesicht) / (schnitt.hinter - schnitt.gesicht)); haus.ich.pose({ arm2: 1 }); haus.kante.intensity = 0.8; haus.regen.visible = false;
      steh(V(hx + misch(-0.75, -0.42, q) + wackel(t, 6) * 0.012, hy + 0.0, misch(2.9, 1.7, traege(q))), V(hx - 0.06, hy + 0.02, -0.6), 34, misch(-0.04, 0.01, q)); o.fokus = misch(3.5, 2.3, traege(q)); o.blende = 0.45; o.regen = 0.4;
    } else if (t < schnitt.schluss) {                        // hinter mir steht noch einer
      const q = klemme((t - schnitt.hinter) / (schnitt.schluss - schnitt.hinter)), k = weich(m.steht.an - 0.35, m.einer.an, t), fass = weich(m.einer.an - 0.05, m.einer.aus, t); haus.ich.pose({ arm2: misch(1, 0.80, q) }); haus.kante.intensity = 0.6;
      haus.er.visible = true; haus.er.pose({ neig: misch(0.1, 0.9, k) }); haus.er.position.set(misch(0.5, 0.24, k), 0.05, misch(-3.6, -1.22, k)); haus.er.leuchten(11 * weich(0.15, 0.9, k), t); haus.hell(misch(0.9, 0.22, k) * (t > m.steht.an - 0.35 && t < m.einer.an ? flacker(t, 8, 0.42) : 1));
      haus.hand.visible = fass > 0; haus.hand.pose({ griff: fass }); haus.hand.position.set(-0.12 + 0.16, 1.535, -0.655);
      steh(V(hx - 0.30 + wackel(t, 6) * 0.02, hy + 0.06, misch(1.75, 1.25, traege(q))), V(hx + misch(-0.04, 0.08, k), hy + misch(0.02, 0.16, k), -1), 41, 0.02); o.fokus = misch(2.3, 2.45, k); o.blende = 0.42; o.regen = 0.2; haus.regen.visible = false;
    } else {                                                 // drei Uhr: das zwoelfte Licht wechselt den Besitzer
      const q = klemme((t - schnitt.schluss) / (ende - schnitt.schluss)), aus = m.uhr.an + 0.05; haus.er.visible = true; haus.er.pose({ neig: 0.9 }); haus.er.position.set(0.24, 0.05, -1.22); haus.ich.pose({ arm2: 0.80 });
      haus.hell(t < aus ? 0.55 * flacker(t, 12, 0.3) : 0.3 * Math.exp(-(t - aus) * 18)); haus.er.leuchten(11 + weich(aus + 0.15, aus + 0.35, t), t); haus.hand.visible = true; haus.hand.pose({ griff: 1 }); haus.hand.position.set(0.04, 1.535, -0.655); haus.kante.intensity = t < aus ? 0.8 : 0.25;
      haus.er.schein.intensity *= t < aus ? 1 : 2.2; steh(V(hx + 0.08, hy + 0.05, misch(3.2, 4.6, traege(q))), V(hx + 0.10, hy + 0.10, -0.9), 31, 0); o.fokus = misch(4.2, 5.6, traege(q)); o.blende = 0.35; o.regen = 0.45; o.dunkel = weich(m.uhr.aus + 0.25, m.uhr.aus + 0.6, t);
    }
    for (const z of Object.values(schnitt)) if (t >= z && t < z + 0.1) o.blitz += 0.18 * (1 - (t - z) / 0.1);
    o.dunkel = Math.max(o.dunkel, 1 - weich(0, 0.12, t)); text.zeichnen(t, { zahl, schluss: t > m.uhr.aus + 0.6 ? '03:00' : '' }); linse.bild(szene, kam, o);
  } };
}
