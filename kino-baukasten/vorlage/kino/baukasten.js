// Macht aus einer Film-Datei (JSON) einen fertigen 3D-Film: Szenen, Figuren, Kamera, Licht und Geraeusch-Liste.
import * as THREE from 'three';
import { wackel, flacker, weich, misch, klemme, traege, kamera, stoss, zwischen } from './takt.js';
import { neu, kopie, haltung } from './figuren.js';
import { glueh } from './bau.js';
import { SCHAUPLAETZE } from './schauplaetze.js';
import { rein, stelle } from './regeln.js';

const STIL = { schatten: 'nebel', mensch: 'mensch', astronaut: 'anzug', taucher: 'taucher' }, ART = { steht: 'steh', geht: 'geh', sitzt: 'sitz', hockt: 'hock', klopft: 'klopf' };
const GROSS = { schatten: 1.12, mensch: 1, astronaut: 1, taucher: 1 }, PHASEN = 6, SPLITTER = new THREE.OctahedronGeometry(0.011, 0);

/** Kamerafahrten: q 0..1 in der Szene, z0 Startpunkt, a = Blickziel (Kopf der ersten Figur), D = Abstand */
const FAHRT = {
  ran: (q, t, z0, a, D) => ({ p: [wackel(t, 1) * 0.03, 1.52, z0 - D * 0.42 * traege(q)], z: a, f: misch(50, 44, q) }),
  weg: (q, t, z0, a, D) => ({ p: [wackel(t, 1) * 0.03, 1.50, z0 - D * 0.45 * (1 - traege(q))], z: a, f: misch(44, 50, q) }),
  ich: (q, t, z0, a, D) => ({ p: [Math.sin(t * 2.9) * 0.05, 1.56 + Math.abs(Math.sin(t * 2.9)) * 0.045, z0 - D * 0.50 * q], z: [a[0] * 0.6 + wackel(t, 4) * 0.16, a[1] - 0.05 + wackel(t, 6) * 0.08, a[2]], f: 60, roll: wackel(t, 5) * 0.025 }),
  seite: (q, t, z0, a, D, B) => ({ p: [misch(-B, B, traege(q)), 1.42, z0 - D * 0.28], z: a, f: 47 }),
  boden: (q, t, z0, a, D) => ({ p: [misch(-0.22, 0.05, q), 0.17, z0 - D * misch(0.28, 0.42, q)], z: [a[0], a[1] * 0.80, a[2]], f: 52, roll: misch(0.07, 0.02, q) }),
  oben: (q, t, z0, a, D, B, H) => ({ p: [misch(-0.3, 0.3, q), H, z0 - D * misch(0.34, 0.46, q)], z: [a[0], 0.55, a[2]], f: 54, roll: misch(-0.16, 0.10, q) }),
  nah: (q, t, z0, a) => ({ p: [a[0] + misch(0.20, 0.05, q), a[1] + 0.03, a[2] + misch(1.42, 0.98, traege(q))], z: [a[0], a[1] - 0.04, a[2]], f: 38, roll: misch(0.03, -0.02, q) }),
  drehen: (q, t, z0, a, D) => { const w = misch(1.9, 0, traege(klemme(q * 1.35))), p = [0, 1.54, z0 - D * 0.34], dx = a[0] - p[0], dz = a[2] - p[2]; return { p, z: [p[0] + dx * Math.cos(w) - dz * Math.sin(w), misch(1.4, a[1], 1 - w / 1.9), p[2] + dx * Math.sin(w) + dz * Math.cos(w)], f: 55, roll: wackel(t, 5) * 0.03 }; },
  fest: (q, t, z0, a, D) => ({ p: [wackel(t, 2) * 0.012, 1.50, z0 - D * 0.22], z: a, f: 46 }),
};

export function bauen({ b, h, worte, film }) {
  const liste = worte.map((w) => w[0]), zeitVon = (m) => { const i = stelle(liste, m); if (i < 0) throw new Error(`Das Wort "${m}" kommt im Text nicht vor.`); return worte[i]; };
  const k = kamera(b, h), orte = {}, netze = {}, ende = worte.at(-1)[2], dauer = ende + 2.5, vor = 0.14;
  const ort = (n) => (orte[n] ??= SCHAUPLAETZE[n]());
  const netz = (wer, art, w) => (netze[[wer, art, w.schritt, w.farbe].join()] ??= neu(STIL[wer], art, w, 0.016));
  const szenen = film.szenen.map((s, i) => ({ ...s, von: i ? zeitVon(s.ab)[1] - vor : 0, P: ort(s.ort) })); szenen.forEach((s, i) => { s.bis = szenen[i + 1]?.von ?? dauer; });

  for (const s of szenen) s.leute = (s.figuren ?? []).map((g, i) => {
    const art = ART[g.haltung || 'steht'], gr = new THREE.Group(), farbe = g.wer === 'mensch' ? [[0.10, 0.16, 0.24], [0.42, 0.13, 0.05], [0.12, 0.20, 0.13]][i % 3] : undefined, x = (s.P.mitte ?? 0) + Number(g.seite ?? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5) * s.P.breite, z = s.P.marken[g.platz || 'mitte'] - (g.seite === undefined ? Math.ceil(i / 2) * 0.8 : 0);
    const schritte = art === 'geh' ? Array.from({ length: PHASEN }, (_, n) => kopie(netz(g.wer, art, { schritt: n / PHASEN, farbe }))) : [kopie(netz(g.wer, art, { arm: 1, farbe }))]; schritte.forEach((m, n) => { m.visible = !n; gr.add(m); });
    const kopf = haltung(art, { arm: 1 }).kopf, m = GROSS[g.wer]; gr.scale.setScalar(m); gr.position.set(x, 0, z); gr.rotation.y = g.blick === 'weg' ? Math.PI : Math.atan2(-x, s.P.start - z);
    if (g.augen) for (const e of [-1, 1]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), glueh(9, 8.2, 6.4)); a.position.set(kopf[0] + e * 0.030, kopf[1] + 0.004, kopf[2] + (g.wer === 'schatten' ? 0.072 : g.wer === 'mensch' ? 0.094 : 0.20)); gr.add(a); }
    // Eigenes Zeichen des Schattenwesens: ein zerbrochener Kranz aus Lichtsplittern, der um den Kopf schwebt
    const kranz = new THREE.Group(); if (g.wer === 'schatten') { kranz.position.set(kopf[0], kopf[1] + 0.05, kopf[2] - 0.05); kranz.rotation.x = -0.32; for (let n = 0; n < 9; n++) { if (n === 3 || n === 7) continue; const w = (n / 9) * 6.283, m = new THREE.Mesh(SPLITTER, glueh(0.5, 3.0, 3.4)); m.position.set(Math.cos(w) * 0.235, 0.012 * Math.sin(n * 2.4), Math.sin(w) * 0.235); m.scale.set(0.7 + (n % 3) * 0.35, 1.6 + (n % 4) * 0.8, 0.7); m.rotation.set(0, -w, 0.35 * Math.sin(n * 1.7)); kranz.add(m); } gr.add(kranz); }
    const schein = g.augen ? new THREE.PointLight(0xfff0d0, 0.10, 1.1, 1.6) : null, augen = gr.children.filter((m) => m.geometry?.type === 'SphereGeometry'); if (schein) { schein.position.set(kopf[0], kopf[1] - 0.02, kopf[2] + 0.30); gr.add(schein); }
    gr.visible = false; s.P.szene.add(gr); return { g, gr, schritte, augen, kranz, kopf: [x, kopf[1] * m, z], z, da: g.erscheint ? zeitVon(g.erscheint)[1] - 0.05 : -1 };
  });

  // Geraeusche: eigene Liste plus tiefe Schlaege bei Schnitten, wenn jemand erscheint und am Schluss
  const letzte = szenen.at(-1), auftritte = szenen.flatMap((s) => s.leute.filter((l) => l.da > 0).map((l) => l.da)), bett = [film.klang ?? 'leere'].flat();
  const ereignisse = [...szenen.slice(1).map((s) => [s.von, 'tief', 0.20]), ...szenen.filter((s) => s.licht === 'blitz').map((s) => [s.von + 0.08, 'donner', 0.36]), ...szenen.filter((s) => s.tuer === 'geht auf').map((s) => [s.von + 0.2, 'knarz', 0.42]),
    ...auftritte.flatMap((z) => [[z, 'cluster', 0.20], [z, 'tief', 0.52]]), ...(film.toene ?? []).flatMap(({ bei, ton, laut }) => { const z = zeitVon(bei)[1] - 0.08, l = klemme(Number(laut ?? 0.55), 0.05, 1); return ton === 'klopf' || ton === 'tritt' ? [0, 0.42, 0.84].map((d, i) => [z + d, ton, l * (0.8 + i * 0.1), (i - 1) * 0.3]) : [[z, ton, l]]; }),
    ...(ende - letzte.von > 0.6 ? [[letzte.von, 'anlauf', 0.26, 0, ende - letzte.von]] : []), [ende + 0.45, 'tief', 0.68]].filter((e) => e[0] >= 0 && e[0] < dauer - 0.1).sort((a, c) => a[0] - c[0]);
  const klang = { bett: Object.fromEntries(bett.map((n) => [n, [[0, 0.85], [ende, 0.95], [ende + 0.5, 0.5], [dauer, 0.35]]])), steig: [[0, 0], [ende * 0.5, 0.3], [Math.max(ende * 0.5 + 0.1, letzte.von), 0.8], [ende, 1]], stille: [[Math.max(0, ende + 0.12), ende + 0.38]], ereignisse, herz: [ende * 0.55, ende] };

  const cover = auftritte.length ? Math.min(ende, auftritte.at(-1) + 0.45) : misch(letzte.von, ende, 0.6), kraft = new Set((film.betont ?? []).map((w) => String(w).toLowerCase()));
  return { dauer, cover, klang, kraft, schnitt: Object.fromEntries(szenen.map((s, i) => ['s' + i, s.von]).slice(1)), farben: {},
    bild(t, o) {
      const s = szenen.findLast((x) => t >= x.von) ?? szenen[0], P = s.P, i = szenen.indexOf(s), q = zwischen(s.von, Math.min(s.bis, ende + 1), t); Object.assign(o, P.farben);
      for (const x of szenen) for (const l of x.leute) l.gr.visible = x === s && t >= l.da;
      for (const l of s.leute) {                               // wer kommt, naehert sich; wer geht, bewegt die Beine
        const lauf = Math.max(0, t - Math.max(s.von, l.da)); l.gr.position.z = l.g.kommt ? misch(l.z, Math.max(l.z, misch(l.z, P.start, 0.52)), klemme(lauf / Math.max(1.2, s.bis - Math.max(s.von, l.da)))) : l.z; l.kopf[2] = l.gr.position.z;
        const n = l.schritte.length > 1 && l.g.kommt !== false ? Math.floor(lauf * 6.5) % PHASEN : 0; l.schritte.forEach((m, j) => { m.visible = j === n; }); l.gr.rotation.z = l.g.wer === 'schatten' ? 0.02 * Math.sin(t * 1.3 + l.z) : 0;
      }
      const da = s.leute.find((l) => l.gr.visible) ?? s.leute[0], a = da ? [...da.kopf] : [...(P.leer ?? [P.mitte ?? 0, 1.32, P.marken.mitte])]; if (da) a[1] *= 0.94;
      const v = FAHRT[s.kamera || 'ran'](q, t, P.start, a, P.start - a[2], P.breite * 0.8, P.hoehe), ruck = Math.max(0, ...s.leute.map((l) => (l.da > 0 ? stoss(l.da, t, 6) : 0)));
      if (ruck > 0.01) { v.p = v.p.map((x, n) => misch(x, v.z[n], 0.10 * ruck)); v.roll = (v.roll ?? 0) + 0.03 * Math.sin(t * 60) * ruck; }
      k.steh(v.p, v.z, v.f, v.roll ?? 0); k.updateMatrixWorld();
      const art = s.licht || 'an', w = art === 'aus' ? 0.10 : art === 'flackern' ? flacker(t, i + 3, 0.34) : art === 'blitz' ? 0.8 : 1; P.tuer?.(s.tuer === 'offen' ? 1 : s.tuer === 'geht auf' ? traege(klemme((t - s.von - 0.25) / Math.max(1, (s.bis - s.von) * 0.75))) : 0); const weit = Math.hypot(...v.p.map((x, n) => x - a[n])); P.tick(t, k, w, weit);
      for (const l of s.leute) { const hell = klemme(weit / 5, 0.16, 1); for (const e of l.augen) e.material.color.setRGB(9, 8.2, 6.4).multiplyScalar(hell); l.kranz.rotation.y = t * 0.55; l.kranz.children.forEach((e, n) => { e.material.color.setRGB(0.5, 3.0, 3.4).multiplyScalar(hell * (0.75 + 0.35 * Math.sin(t * 5 + n * 1.9))); e.position.y = 0.022 * Math.sin(t * 1.6 + n * 2.4); }); }
      if (art === 'rot') { o.schatten = [1.75, 0.55, 0.50]; o.lichter = [0.10, 0, 0]; o.kalt = 0.2; } if (art === 'blitz') o.blitz += 0.55 * Math.max(stoss(s.von + 0.06, t, 10), 0.7 * stoss(s.von + 0.34, t, 12));
      o.fokus = Math.max(0.6, weit); o.blende = s.kamera === 'nah' ? 0.42 : 0.24; o.schein = 1.08; o.dunkel = weich(ende + 0.30, ende + 0.62, t);
      return { szene: P.szene, kam: k, extra: { zahl: s.zahl || 0, schluss: t > ende + 0.75 ? String(film.schluss || film.titel).toUpperCase().slice(0, 18) : '', schlussFarbe: '#ff5a2c' } };
    } };
}
export { rein };
