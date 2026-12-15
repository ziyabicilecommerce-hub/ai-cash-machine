// Kiez-Kart – eigene Strecken (Kontrollpunkte einer geschlossenen Kurve in der x/z-Ebene), Cups, Klassen und Items.
// Die Fahrbahn wird daraus als glatte Catmull-Rom-Kurve gebaut (siehe physik.js).
// Turbo-Felder und Sprungrampen setzt physik.js automatisch auf die geradesten Stücke.
export const STRECKEN = [
  {
    id: 'hafen', name: 'Hafenrunde', emoji: '⚓', breite: 17,
    beschreibung: 'Kräne, Container und eine fiese Schikane am Kai.',
    punkte: [[0, 0], [0, 110], [18, 165], [70, 190], [130, 182], [162, 140], [150, 92], [112, 66], [122, 16], [172, -6], [196, -64], [164, -114], [100, -126], [40, -106], [10, -62]],
    look: { himmel: 0x8fd3ff, nebel: 0xbfe6ff, boden: 0x4f8f5a, strasse: 0x3a3f4a, rand: [0xffffff, 0xe63946], deko: 'hafen' },
  },
  {
    id: 'neon', name: 'Neon-Kiez', emoji: '🌃', breite: 17,
    beschreibung: 'Nachtrennen zwischen Leuchtreklamen – mit Haarnadelkurve.',
    punkte: [[0, 0], [0, 200], [30, 244], [80, 244], [104, 200], [92, 140], [140, 106], [204, 124], [236, 86], [228, 18], [174, -24], [104, -14], [62, -54], [22, -62]],
    look: { himmel: 0x140a2e, nebel: 0x2a1450, boden: 0x1c1a2e, strasse: 0x2b2d3a, rand: [0xff4fd8, 0x30e3ff], deko: 'neon' },
  },
  {
    id: 'gipfel', name: 'Gipfelpass', emoji: '🏔️', breite: 16,
    beschreibung: 'Kurvige Bergstraße mit Tannen und Schnee.',
    punkte: [[0, 0], [-22, 80], [8, 150], [70, 172], [112, 132], [92, 82], [132, 50], [192, 70], [222, 130], [272, 122], [284, 40], [234, -30], [152, -52], [62, -62], [18, -40]],
    look: { himmel: 0xcfe8ff, nebel: 0xe8f3ff, boden: 0xe9f1f7, strasse: 0x4a4f5c, rand: [0xffffff, 0x2f80ed], deko: 'berg' },
  },
  {
    id: 'strand', name: 'Palmenstrand', emoji: '🌴', breite: 17,
    beschreibung: 'Sonne, Sand und Palmen – Vollgas an der Küste.',
    punkte: [[0, 0], [0, 140], [40, 192], [110, 202], [152, 160], [140, 100], [190, 70], [252, 90], [284, 48], [262, -22], [200, -52], [130, -30], [90, -72], [30, -62]],
    look: { himmel: 0x5ec8ff, nebel: 0xbfefff, boden: 0xf1d79a, strasse: 0x56505a, rand: [0xffffff, 0x00b4d8], deko: 'strand' },
  },
  {
    id: 'vulkan', name: 'Vulkankrater', emoji: '🌋', breite: 17,
    beschreibung: 'Glühende Lava links und rechts – bloß nicht abfliegen!',
    punkte: [[0, 0], [0, 120], [-30, 180], [10, 232], [80, 244], [124, 204], [112, 150], [160, 118], [222, 150], [266, 110], [254, 40], [200, 4], [196, -60], [146, -104], [80, -92], [40, -44]],
    look: { himmel: 0x2a0d12, nebel: 0x4a1a12, boden: 0x2b1d1f, strasse: 0x3a3236, rand: [0xffd23f, 0xff3d00], deko: 'vulkan' },
  },
  {
    id: 'wolken', name: 'Wolkenbahn', emoji: '🌈', breite: 18,
    beschreibung: 'Regenbogen-Rennen hoch über den Wolken.',
    punkte: [[0, 0], [20, 90], [-10, 170], [40, 240], [120, 252], [172, 204], [150, 142], [202, 92], [272, 102], [304, 40], [262, -32], [182, -42], [120, -92], [50, -82]],
    look: { himmel: 0x9ec9ff, nebel: 0xf3e8ff, boden: 0xfdf7ff, strasse: 0x7b6fd6, rand: [0xff5fa2, 0xffe14d], deko: 'wolken' },
  },
];

// Grand Prix: drei Rennen hintereinander, Punkte pro Platz
export const CUPS = [
  { id: 'kiez', name: 'Kiez-Cup', emoji: '🥉', strecken: ['hafen', 'neon', 'gipfel'] },
  { id: 'turbo', name: 'Turbo-Cup', emoji: '🥈', strecken: ['strand', 'vulkan', 'wolken'] },
  { id: 'mega', name: 'Mega-Cup', emoji: '🏆', strecken: ['hafen', 'strand', 'neon', 'vulkan', 'gipfel', 'wolken'] },
];
export const PUNKTE = [15, 12, 10, 8, 6, 4, 2, 1];

// Klassen: Tempo aller Karts und Stärke der Bots
export const KLASSEN = [
  { id: 'gemuetlich', name: '🐢 Gemütlich', faktor: 0.85, bots: 0.8 },
  { id: 'schnell', name: '🔥 Schnell', faktor: 1, bots: 1 },
  { id: 'wahnsinn', name: '💀 Wahnsinn', faktor: 1.18, bots: 1.15 },
];

export const FAHRER = [
  { avatar: '🦊', farbe: 0xff7a1a, name: 'Flitz' },
  { avatar: '🐼', farbe: 0x2b2b2b, name: 'Bambus' },
  { avatar: '🐸', farbe: 0x3ccf5b, name: 'Quaki' },
  { avatar: '🐯', farbe: 0xffb627, name: 'Tigra' },
  { avatar: '🐧', farbe: 0x3a86ff, name: 'Pingo' },
  { avatar: '🦄', farbe: 0xd65cff, name: 'Glitzi' },
  { avatar: '🐨', farbe: 0x9aa3b5, name: 'Kuschel' },
  { avatar: '🐙', farbe: 0xff4f6d, name: 'Tenta' },
];

// Items – eigene Ideen: Turbo-Dose, Ölfleck (nach hinten), Wasserbombe (nach vorne), Schutzblase,
// Wirbelsturm (jagt den Kart vor dir die Strecke entlang), Schockwelle (dreht alle in deiner Nähe)
export const ITEMS = {
  turbo: { emoji: '🚀', name: 'Turbo' },
  oel: { emoji: '🛢️', name: 'Ölfleck' },
  bombe: { emoji: '💧', name: 'Wasserbombe' },
  blase: { emoji: '🫧', name: 'Schutzblase' },
  wirbel: { emoji: '🌪️', name: 'Wirbelsturm' },
  welle: { emoji: '💥', name: 'Schockwelle' },
};
