// Wickhaven – baut die Karte und die Ortsliste: node karte/baue.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefe } from './pruefe.mjs';
import { alsXml } from './teile.mjs';
import { HAFEN, ZONEN, STURZ, LAVA } from './plan.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url)), WURZEL = path.join(HIER, '..');
const v = (p) => `Vector3.new(${p.map((n) => Math.round(n * 100) / 100).join(', ')})`;

export function punkteLuau({ k, L }) {
  const P = k.punkte, gr = {}, weg = (x, z) => ZONEN.find((q) => Math.hypot(x - q.x, z - q.z) < q.R + 12)?.nr;
  for (const g of P.gross) (gr[weg(g.p[0], g.p[2])] ||= []).push(g.p);
  const ver = {}; for (const g of P.versteck) ver[weg(g.p[0], g.p[2])] = g.p;
  const abg = [...P.abgabe].sort((a, b) => a.zone - b.zone), glut = ZONEN[LAVA.zone - 1];
  return `-- Wickhaven – Orte auf der Karte. Automatisch erzeugt von karte/baue.mjs, nicht von Hand ändern.
return {
	sturz = ${STURZ},
	hafenRadius = ${HAFEN.R},
	lava = { zone = ${LAVA.zone}, hoehe = ${glut.y + LAVA.ueber + 1.4}, radius = ${glut.R - 4} },
	start = ${v(P.start[0].p)},
	herz = ${v(P.herz[0].p)},
	mitte = {
${ZONEN.map((z) => `\t\t[${z.nr}] = { x = ${Math.round(z.x * 100) / 100}, y = ${z.y}, z = ${Math.round(z.z * 100) / 100}, r = ${z.R}, farbe = Color3.fromHex("${z.farbe.slice(1)}") },`).join('\n')}
	},
	abgabe = {
${abg.map((a) => `\t\t[${a.zone}] = { p = ${v(a.p)}, r = ${a.r} },`).join('\n')}
	},
	tor = {
${P.tor.map((a) => `\t\t[${a.zone}] = ${v(a.p)},`).join('\n')}
	},
	platz = {
${P.platz.map((a) => `\t\t${a.art} = ${v(a.p)},`).join('\n')}
	},
	dreh = {
${P.dreh.map((a) => `\t\t${a.art} = ${v(a.p)},`).join('\n')}
	},
	versteck = {
${Object.entries(ver).map(([n, p]) => `\t\t[${n}] = ${v(p)},`).join('\n')}
	},
	gross = {
${Object.entries(gr).map(([n, l]) => `\t\t[${n}] = { ${l.map(v).join(', ')} },`).join('\n')}
	},
	lichter = {
${Object.entries(L.liste).map(([n, l]) => `\t\t[${n}] = {\n${l.map((p) => '\t\t\t' + v(p) + ',').join('\n')}\n\t\t},`).join('\n')}
	},
}
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = pruefe();
  if (r.fehler.length) { console.error('Die Karte hat Fehler:\n' + r.fehler.join('\n')); process.exit(1); }
  fs.mkdirSync(path.join(WURZEL, 'gebaut'), { recursive: true });
  fs.writeFileSync(path.join(WURZEL, 'gebaut/Karte.rbxmx'), alsXml(r.k));
  fs.writeFileSync(path.join(WURZEL, 'src/shared/Punkte.luau'), punkteLuau(r));
  console.log(`Karte fertig: ${r.k.teile.length} Teile, ${Object.values(r.L.liste).flat().length} Lichter, keine Fehler`);
}
