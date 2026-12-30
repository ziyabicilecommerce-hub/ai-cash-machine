// Baut den Kino-Baukasten zum Weitergeben: Technik aus automations/kino + Vorlage + Werkstatt-Seite + ZIP.
// node scripts/kino-baukasten.mjs <zielordner>
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..'), kern = join(wurzel, 'automations/kino'), quelle = join(wurzel, 'kino-baukasten');
// Nur die allgemeine Technik; die eigenen Filme und Geschichten bleiben hier.
export const TECHNIK = ['bau.js', 'buehne.js', 'figuren.js', 'haut.js', 'klang.py', 'linse.js', 'mensch.js', 'orte.js', 'schrift.js', 'stimme.py', 'takt.js', 'ton.py', 'archivo.woff2', 'ARCHIVO-LIZENZ.txt'];

export function bauen(ziel) {
  rmSync(ziel, { recursive: true, force: true }); mkdirSync(join(ziel, 'kino'), { recursive: true });
  for (const f of TECHNIK) cpSync(join(kern, f), join(ziel, 'kino', f));
  for (const f of ['three.module.min.js', 'THREE-LICENSE.txt']) cpSync(join(wurzel, 'kiez-kart', f), join(ziel, 'kino', f));
  let r = readFileSync(join(kern, 'rendern.mjs'), 'utf8');
  for (const [a, b] of [["'../..'", "'..'"], ['/automations/kino/film.html', '/kino/film.html'], ["|| 'das-letzte-fenster'", "|| 'zweimal'"], ["'.woff2': 'font/woff2'", "'.woff2': 'font/woff2', '.json': 'application/json'"]]) { if (r.split(a).length !== 2) throw new Error(`rendern.mjs hat sich geändert: ${a}`); r = r.replace(a, b); }
  writeFileSync(join(ziel, 'kino/rendern.mjs'), r);
  cpSync(join(quelle, 'vorlage'), ziel, { recursive: true });
  execFileSync('zip', ['-qrX', 'kino-baukasten.zip', 'kino', 'filme', 'ANLEITUNG.md', 'CLAUDE.md', '.gitignore'], { cwd: ziel });
  for (const f of ['index.html', 'werkstatt.js', 'beispiel.jpg']) cpSync(join(quelle, f), join(ziel, f));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { bauen(resolve(process.argv[2] || '_site/kino-baukasten')); console.log('Kino-Baukasten gebaut'); }
