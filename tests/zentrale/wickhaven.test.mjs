// Wickhaven (Roblox): Karte begehbar, Dateien vollständig, Shop fair und ohne echte Nummern im öffentlichen Projekt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefe } from '../../roblox/wickhaven/karte/pruefe.mjs';

const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../roblox/wickhaven');
const alle = fs.readdirSync(W, { recursive: true }).map(String).filter((f) => /\.(luau|mjs)$/.test(f));
const lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');

test('Karte: alle Lichter, Tore, Plätze und Verstecke sind zu Fuß erreichbar', () => {
  const r = pruefe();
  assert.deepEqual(r.fehler, []);
  assert.ok(r.k.teile.length > 2500 && r.k.teile.length < 5000, `Teile: ${r.k.teile.length}`);
  assert.equal(Object.values(r.L.liste).reduce((n, l) => n + l.length, 0), 330);
});

test('Dateien: unter 500 Zeilen und alle geladenen Module sind da', () => {
  for (const f of alle) assert.ok(lies(f).split('\n').length <= 501, `${f} ist zu lang`);
  for (const f of alle.filter((n) => n.startsWith('src'))) {
    for (const [, name] of lies(f).matchAll(/require\((?:script(?:\.Parent)?|ReplicatedStorage\.Wickhaven)[.:](?:WaitForChild\(")?(\w+)/g)) {
      const ordner = /ReplicatedStorage\.Wickhaven/.test(lies(f).match(new RegExp(`require\\([^\\n]*${name}`))[0]) ? 'src/shared' : path.dirname(f);
      assert.ok(fs.existsSync(path.join(W, ordner, `${name}.luau`)), `${f}: ${name} fehlt`);
    }
  }
});

test('Texte: jeder Eintrag hat Deutsch und Englisch mit denselben Platzhaltern', () => {
  const eintraege = [...lies('src/shared/Texte.luau').matchAll(/^\t(\w+) = \{ "(.*)", "(.*)" \},$/gm)];
  assert.ok(eintraege.length > 80, `nur ${eintraege.length} Texte`);
  const plaetze = (s) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join();
  for (const [, name, de, en] of eintraege) {
    assert.ok(de && en, name);
    assert.equal(plaetze(de), plaetze(en), name);
  }
});

test('Shop: keine bezahlten Zufallskäufe, Nummern trägt der Besitzer selbst ein', () => {
  const werte = lies('src/shared/Werte.luau');
  const block = werte.slice(werte.indexOf('Werte.PASS'), werte.indexOf('Werte.MUSIK'));
  assert.equal([...block.matchAll(/= 0, -- Vorschlag \d+ Robux/g)].length, 11);
  assert.doesNotMatch(lies('src/server/Shop.luau'), /math\.random|Random\.new/);
});
