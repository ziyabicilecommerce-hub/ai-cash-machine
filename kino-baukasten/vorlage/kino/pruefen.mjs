// Prueft eine Film-Datei, bevor gerendert wird: node pruefen.mjs filme/name.json
import { readFileSync } from 'node:fs';
import { pruefen } from './regeln.js';

let film; try { film = JSON.parse(readFileSync(process.argv[2], 'utf8')); } catch (e) { console.log(`❌ ${process.argv[2]} lässt sich nicht lesen: ${e.message}`); process.exit(1); }
const fehler = pruefen(film);
if (fehler.length) { console.log(`❌ ${fehler.length} Fehler in ${process.argv[2]}:\n- ${fehler.join('\n- ')}`); process.exit(1); }
console.log(`✅ "${film.titel}" ist in Ordnung: ${film.szenen.length} Szenen.`);
