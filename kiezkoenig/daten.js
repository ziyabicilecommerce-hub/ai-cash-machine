// Kiezkönig – eigenes Straßen-Handelsspiel (05.12., Nutzer: "bau ne App, voll automatisiert").
// Eigene Stadt, eigene Straßen, eigene Farben, eigene Karten: 32 Felder (9x9-Brett), 6 Kieze à 3 Straßen.

export const START_GELD = 1500;
export const START_BONUS = 200;
export const FUNKLOCH_GEBUEHR = 50;
export const MAX_RUNDEN = 80;          // danach gewinnt, wer am meisten wert ist (Bot-Spiele enden sicher)
export const MIET_FAKTOR = [1, 5, 14, 32, 45, 58];  // Stufe 0-4 Häuser, 5 = Turm

export const GRUPPEN = {
  hafen:   { name: 'Hafen',     farbe: '#4fb3a9', haus: 50 },
  markt:   { name: 'Markt',     farbe: '#9b8cd6', haus: 50 },
  uni:     { name: 'Uni-Kiez',  farbe: '#ef7c6b', haus: 100 },
  altbau:  { name: 'Altbau',    farbe: '#d9a93c', haus: 100 },
  ufer:    { name: 'Ufer',      farbe: '#2f7d8c', haus: 150 },
  villen:  { name: 'Villenhang', farbe: '#8e3b6e', haus: 150 },
};

const s = (name, gruppe, preis) => ({ typ: 'strasse', name, gruppe, preis, miete: Math.round(preis / 10) });
const linie = (name) => ({ typ: 'linie', name, preis: 200 });
const werk = (name) => ({ typ: 'werk', name, preis: 150 });

export const FELDER = [
  { typ: 'start', name: 'Start' },
  s('Kaimauer', 'hafen', 60), { typ: 'karte', name: 'Glücksrad' }, s('Fischgasse', 'hafen', 60), s('Netzweg', 'hafen', 80),
  { typ: 'steuer', name: 'Kiez-Abgabe', betrag: 100 }, linie('Tram 1'), s('Kistenmarkt', 'markt', 100),
  { typ: 'funkloch', name: 'Funkloch' },
  s('Gewürzgang', 'markt', 100), werk('Stromwerk'), s('Krämerplatz', 'markt', 120), s('Bücherweg', 'uni', 140),
  { typ: 'karte', name: 'Glücksrad' }, s('Mensaplatz', 'uni', 140), s('Campusring', 'uni', 160),
  { typ: 'park', name: 'Stadtpark' },
  s('Stuckgasse', 'altbau', 180), { typ: 'karte', name: 'Glücksrad' }, s('Dielenweg', 'altbau', 180), s('Erkerstraße', 'altbau', 200),
  linie('Tram 2'), s('Promenade', 'ufer', 220), s('Bootssteg', 'ufer', 220),
  { typ: 'kontrolle', name: 'Kontrolle!' },
  s('Leuchtturmweg', 'ufer', 240), werk('Wasserwerk'), s('Rosenhang', 'villen', 280), linie('Tram 3'),
  s('Panoramaweg', 'villen', 280), { typ: 'steuer', name: 'Luxus-Abgabe', betrag: 75 }, s('Gipfelallee', 'villen', 320),
];

export const FUNKLOCH = FELDER.findIndex((f) => f.typ === 'funkloch');

// Glücksrad: art = geld | ziel | zurueck | funkloch | freikarte | alleZahlen | reparatur | naechsteLinie
export const KARTEN = [
  { text: 'Dein Food-Truck läuft super: +80', art: 'geld', wert: 80 },
  { text: 'Strafzettel fürs Falschparken: -40', art: 'geld', wert: -40 },
  { text: 'Erbschaft von Tante Hilde: +120', art: 'geld', wert: 120 },
  { text: 'Zahnarztrechnung: -60', art: 'geld', wert: -60 },
  { text: 'Rubbellos gewonnen: +50', art: 'geld', wert: 50 },
  { text: 'Handy-Display kaputt: -30', art: 'geld', wert: -30 },
  { text: 'Fahr direkt zum Start', art: 'ziel', wert: 0 },
  { text: 'Ab zur Gipfelallee', art: 'ziel', wert: 31 },
  { text: 'Geh 3 Felder zurück', art: 'zurueck', wert: 3 },
  { text: 'Akku leer – ab ins Funkloch!', art: 'funkloch' },
  { text: 'Powerbank gefunden: Freikarte fürs Funkloch', art: 'freikarte' },
  { text: 'Kiezfest! Jeder zahlt dir 20', art: 'alleZahlen', wert: 20 },
  { text: 'Fassaden-Check: 25 pro Haus, 80 pro Turm', art: 'reparatur', haus: 25, turm: 80 },
  { text: 'Steig in die nächste Tram', art: 'naechsteLinie' },
];
