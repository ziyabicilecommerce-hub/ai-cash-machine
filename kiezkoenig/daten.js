// Kiezkönig – eigenes Straßen-Handelsspiel (05.12., Nutzer: "bau ne App, voll automatisiert", dann "mehr Felder").
// Eigene Stadt, eigene Straßen, eigene Farben, eigene Karten: 40 Felder (11x11-Brett), 8 Kieze mit 22 Straßen.

export const START_GELD = 1500;
export const START_BONUS = 200;
export const FUNKLOCH_GEBUEHR = 50;
export const MAX_RUNDEN = 90;          // danach gewinnt, wer am meisten wert ist (Bot-Spiele enden sicher)
export const MIET_FAKTOR = [1, 5, 14, 32, 45, 58];  // Stufe 0-4 Häuser, 5 = Turm

export const GRUPPEN = {
  hafen:  { name: 'Hafen',      farbe: '#3aa6a0', haus: 50 },
  markt:  { name: 'Markt',      farbe: '#8f7fd1', haus: 50 },
  uni:    { name: 'Uni-Kiez',   farbe: '#e8735f', haus: 100 },
  altbau: { name: 'Altbau',     farbe: '#c9a227', haus: 100 },
  szene:  { name: 'Szene',      farbe: '#7d8f3a', haus: 150 },
  ufer:   { name: 'Ufer',       farbe: '#2a7489', haus: 150 },
  villen: { name: 'Villenhang', farbe: '#7b2f5e', haus: 200 },
  gipfel: { name: 'Gipfel',     farbe: '#3b3f4a', haus: 200 },
};

const s = (name, gruppe, preis) => ({ typ: 'strasse', name, gruppe, preis, miete: Math.round(preis / 10) });
const linie = (name) => ({ typ: 'linie', name, preis: 200 });
const werk = (name) => ({ typ: 'werk', name, preis: 150 });
const rad = { typ: 'karte', name: 'Glücksrad' };

export const FELDER = [
  { typ: 'start', name: 'Start' },
  s('Kaimauer', 'hafen', 60), rad, s('Fischgasse', 'hafen', 60), { typ: 'steuer', name: 'Kiez-Abgabe', betrag: 100 },
  linie('Tram 1'), s('Kistenmarkt', 'markt', 100), rad, s('Gewürzgang', 'markt', 100), s('Krämerplatz', 'markt', 120),
  { typ: 'funkloch', name: 'Funkloch' },
  s('Bücherweg', 'uni', 140), werk('Stromwerk'), s('Mensaplatz', 'uni', 140), s('Campusring', 'uni', 160),
  linie('Tram 2'), s('Stuckgasse', 'altbau', 180), rad, s('Dielenweg', 'altbau', 180), s('Erkerstraße', 'altbau', 200),
  { typ: 'park', name: 'Stadtpark' },
  s('Neonpassage', 'szene', 220), rad, s('Clubstraße', 'szene', 220), s('Graffitiweg', 'szene', 240),
  linie('Tram 3'), s('Promenade', 'ufer', 260), s('Bootssteg', 'ufer', 260), werk('Wasserwerk'), s('Leuchtturmweg', 'ufer', 280),
  { typ: 'kontrolle', name: 'Kontrolle!' },
  s('Rosenhang', 'villen', 300), s('Panoramaweg', 'villen', 300), rad, s('Sonnenterrasse', 'villen', 320),
  linie('Tram 4'), rad, s('Skyline-Allee', 'gipfel', 350), { typ: 'steuer', name: 'Luxus-Abgabe', betrag: 100 }, s('Gipfelallee', 'gipfel', 400),
];

export const FUNKLOCH = FELDER.findIndex((f) => f.typ === 'funkloch');
const GIPFEL = FELDER.findIndex((f) => f.name === 'Gipfelallee');
const PARK = FELDER.findIndex((f) => f.typ === 'park');

// Glücksrad: art = geld | ziel | zurueck | funkloch | freikarte | alleZahlen | reparatur | naechsteLinie
export const KARTEN = [
  { text: 'Dein Food-Truck läuft super: +80', art: 'geld', wert: 80 },
  { text: 'Strafzettel fürs Falschparken: -40', art: 'geld', wert: -40 },
  { text: 'Erbschaft von Tante Hilde: +120', art: 'geld', wert: 120 },
  { text: 'Zahnarztrechnung: -60', art: 'geld', wert: -60 },
  { text: 'Rubbellos gewonnen: +50', art: 'geld', wert: 50 },
  { text: 'Handy-Display kaputt: -30', art: 'geld', wert: -30 },
  { text: 'Dein Flohmarktstand: +40', art: 'geld', wert: 40 },
  { text: 'Fahr direkt zum Start', art: 'ziel', wert: 0 },
  { text: 'Ab zur Gipfelallee', art: 'ziel', wert: GIPFEL },
  { text: 'Picknick im Stadtpark', art: 'ziel', wert: PARK },
  { text: 'Geh 3 Felder zurück', art: 'zurueck', wert: 3 },
  { text: 'Akku leer – ab ins Funkloch!', art: 'funkloch' },
  { text: 'Powerbank gefunden: Freikarte fürs Funkloch', art: 'freikarte' },
  { text: 'Kiezfest! Jeder zahlt dir 20', art: 'alleZahlen', wert: 20 },
  { text: 'Fassaden-Check: 25 pro Haus, 80 pro Turm', art: 'reparatur', haus: 25, turm: 80 },
  { text: 'Steig in die nächste Tram', art: 'naechsteLinie' },
];
