// Was man in einer Film-Datei auswaehlen kann, dazu Pruefung und Wort-Suche. Laeuft im Browser und in Node.
export const ORTE = { wald: '🌲 Wald bei Nacht', flur: '🚪 Leerer Flur', zimmer: '🛏️ Schlafzimmer', strasse: '🌧️ Straße im Regen' };
export const KAMERA = { ran: 'fährt langsam ran', weg: 'fährt langsam weg', ich: 'du läufst selbst', seite: 'gleitet zur Seite', boden: 'liegt am Boden', oben: 'schaut von oben', nah: 'ganz nah ans Gesicht', drehen: 'dreht sich um', fest: 'steht still' };
export const LICHT = { an: 'normal', flackern: 'flackert', aus: 'fast aus', rot: 'rot', blitz: 'Blitz am Anfang' };
export const FIGUREN = { schatten: 'Schattenwesen mit Lichtkranz', mensch: 'Mensch', astronaut: 'Astronaut', taucher: 'Taucher' };
export const HALTUNG = { steht: 'steht', geht: 'geht', sitzt: 'sitzt', hockt: 'hockt', klopft: 'klopft' };
export const PLATZ = { weit: 'weit hinten', mitte: 'in der Mitte', nah: 'direkt vor dir' };
export const TUER = { zu: 'zu', offen: 'offen', 'geht auf': 'geht langsam auf' };
export const BETT = { wind: 'Wind', regen: 'Regen', leere: 'tiefe Stille', brumm: 'Neonröhre', grillen: 'Grillen', wasser: 'Wasser', funk: 'Funkrauschen', motor: 'Motor' };
export const TOENE = { klopf: 'Klopfen', tritt: 'Schritt', knarz: 'Knarzen', schalter: 'Lichtschalter', donner: 'Donner', atem: 'Atem', gong: 'Gong', knirsch: 'Knirschen', schlag: 'Schlag', zisch: 'Zischen', piep: 'Piepen', tief: 'tiefer Schlag' };
export const SPRACHEN = { de: 'Deutsch', tr: 'Türkisch', en: 'Englisch' };

export const rein = (w) => String(w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** Text in gesprochene Woerter teilen; [Regieanweisungen] fallen weg */
export const woerter = (text) => String(text || '').replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter((w) => rein(w));
/** "Tür" = das erste "Tür", "Tür#2" = das zweite. Liefert die Nummer des Wortes oder -1 */
export function stelle(liste, marke) {
  const [w, n = '1'] = String(marke || '').split('#'), ziel = rein(w); let z = 0;
  return ziel ? liste.findIndex((x) => rein(x) === ziel && ++z === Number(n)) : -1;
}
/** Wort-Zeiten [wort, an, aus] schaetzen: nur fuer die Vorschau, im echten Film kommen sie von der Stimme */
export function schaetzen(text) {
  let t = 0; return woerter(text).map((x) => { const d = 0.10 + rein(x).length * 0.043, w = [x, +t.toFixed(3), +(t + d).toFixed(3)]; t += d + (/[.!?:]$/.test(x) ? 0.36 : 0.075); return w; });
}

const eins = (wert, auswahl, was, fehler, pflicht = false) => {
  if (wert === undefined || wert === '') { if (pflicht) fehler.push(`${was} fehlt.`); return; }
  if (!Object.hasOwn(auswahl, wert)) fehler.push(`${was}: "${wert}" gibt es nicht. Möglich: ${Object.keys(auswahl).join(', ')}.`);
};
/** Alle Fehler einer Film-Datei in klaren Saetzen; leere Liste = alles gut */
export function pruefen(film) {
  const f = []; if (!film || typeof film !== 'object' || Array.isArray(film)) return ['Die Datei ist kein Film.'];
  const liste = woerter(film.text), wort = (m, was) => { if (m && stelle(liste, m) < 0) f.push(`${was}: Das Wort "${m}" kommt im Text nicht (so oft) vor.`); };
  if (!String(film.titel || '').trim()) f.push('Der Titel fehlt.');
  if (!String(film.beschreibung || '').trim()) f.push('Die Beschreibung für den Post fehlt.');
  if (liste.length < 12) f.push('Der Text ist zu kurz: mindestens 12 Wörter.');
  if (String(film.text || '').length > 900) f.push('Der Text ist zu lang: höchstens 900 Zeichen (etwa eine Minute).');
  if (String(film.schluss || '').length > 18) f.push('Der Schluss-Text ist zu lang: höchstens 18 Zeichen.');
  eins(film.sprache, SPRACHEN, 'Sprache', f);
  const bett = [film.klang ?? []].flat(); bett.forEach((x) => eins(x, BETT, 'Klang', f, true));
  if (!Array.isArray(film.toene ?? [])) f.push('"toene" muss eine Liste sein.');
  else (film.toene ?? []).forEach((x, i) => { eins(x?.ton, TOENE, `Geräusch ${i + 1}`, f, true); if (!x?.bei) f.push(`Geräusch ${i + 1}: "bei" fehlt.`); wort(x?.bei, `Geräusch ${i + 1}`); });
  if (!Array.isArray(film.szenen) || !film.szenen.length) return [...f, 'Es gibt noch keine Szene.'];
  if (film.szenen.length > 14) f.push('Höchstens 14 Szenen.');
  let davor = -1;
  film.szenen.forEach((s, i) => {
    const n = `Szene ${i + 1}`; eins(s.ort, ORTE, `${n}, Ort`, f, true); eins(s.kamera, KAMERA, `${n}, Kamera`, f); eins(s.licht, LICHT, `${n}, Licht`, f); eins(s.tuer, TUER, `${n}, Tür`, f);
    if (i) { const p = stelle(liste, s.ab); if (!s.ab) f.push(`${n}: Es fehlt, ab welchem Wort sie beginnt.`); else if (p < 0) wort(s.ab, n); else if (p <= davor) f.push(`${n} beginnt vor der Szene davor.`); else davor = p; }
    if (!Array.isArray(s.figuren ?? [])) { f.push(`${n}: "figuren" muss eine Liste sein.`); return; }
    if ((s.figuren ?? []).length > 5) f.push(`${n}: höchstens 5 Figuren.`);
    (s.figuren ?? []).forEach((g, j) => { const m = `${n}, Figur ${j + 1}`; eins(g?.wer, FIGUREN, m, f, true); eins(g?.haltung, HALTUNG, `${m}, Haltung`, f); eins(g?.platz, PLATZ, `${m}, Platz`, f); wort(g?.erscheint, m); if (g?.seite !== undefined && !(Math.abs(Number(g.seite)) <= 1)) f.push(`${m}: "seite" geht von -1 bis 1.`); });
  });
  return f;
}
