// Kiez-Kart – eigene Strecken (Kontrollpunkte einer geschlossenen Kurve in der x/z-Ebene) und ihr Look.
// Die Fahrbahn wird daraus als glatte Catmull-Rom-Kurve gebaut (siehe physik.js).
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

// Items – eigene Ideen: Turbo-Dose, Ölfleck (nach hinten), Wasserbombe (nach vorne), Schutzblase
export const ITEMS = {
  turbo: { emoji: '🚀', name: 'Turbo' },
  oel: { emoji: '🛢️', name: 'Ölfleck' },
  bombe: { emoji: '💧', name: 'Wasserbombe' },
  blase: { emoji: '🫧', name: 'Schutzblase' },
};
