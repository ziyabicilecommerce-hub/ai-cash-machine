// Flitz & Quaki – Level-Generator: 1000 Level aus handgebauten Bausteinen, je Levelnummer immer gleich (Seed).
// Kacheln: '.' frei · '#' Boden · 'B' Stein · 'G' Geschenkbox · 'X' leere Box · 'S' Stacheln · 'L' Lava · '=' Brett (nur von oben) · 'K' Kanone
export const HOEHE = 15;
export const LEVEL_MAX = 1000;
export const THEMEN = ['wiese', 'wueste', 'eis', 'wald', 'hoehle', 'wolken'];
export const THEMA_NAME = { wiese: 'Blumenwiese', wueste: 'Sandsturm-Wüste', eis: 'Frostgipfel', wald: 'Nebelwald', hoehle: 'Kristallhöhle', wolken: 'Wolkenreich', burg: 'Blechburg' };

export function zufall(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Bosse: alle 10 Level abwechselnd Blech-Wächter und Panzer-Krabbe, alle 25 Level der Riesen-Boss König Kloß,
// alle 100 Level Baron Blechbart (Level 1000 = Endkampf).
export const istBossLevel = (nr) => nr % 10 === 0 || nr % 25 === 0;
export const istBaronLevel = (nr) => nr % 100 === 0;
export const istRiesenLevel = (nr) => nr % 25 === 0 && nr % 100 !== 0;
export const bossTyp = (nr) => (istBaronLevel(nr) ? 'baron' : istRiesenLevel(nr) ? 'koloss' : !istBossLevel(nr) ? null : (nr / 10) % 2 === 1 ? 'waechter' : 'krabbe');
export const BOSS_GROESSE = { waechter: [2.2, 2.6], baron: [2.6, 2.4], krabbe: [3.2, 2], koloss: [4.6, 4.4] };
export const BOSS_NAME = { waechter: '🤖 Blech-Wächter', krabbe: '🦀 Panzer-Krabbe', koloss: '👑 König Kloß – Riesen-Boss!', baron: '☠️ Baron Blechbart' };
export const welt = (nr) => Math.ceil(nr / 10);
export const themaVon = (nr) => (istBossLevel(nr) ? 'burg' : THEMEN[(welt(nr) - 1) % THEMEN.length]);
export const schwierigkeit = (nr) => Math.min(1, (nr - 1) / 350);
// Power-ups mit Gewicht: 🍓 Schutz · 👟 Doppelsprung · ✨ Funken · 💚 Leben · 🧲 Magnet · ⭐ Unbesiegbar · ⚡ Turbo · 🎈 Ballon
export const POWER = [['beere', 2], ['schuhe', 1.4], ['funken', 1.6], ['leben', 0.45], ['magnet', 1.2], ['stern', 0.8], ['blitz', 1.2], ['ballon', 1]];
export const powerZiehen = (rnd = Math.random) => { let r = rnd() * POWER.reduce((a, [, g]) => a + g, 0); for (const [art, g] of POWER) if ((r -= g) <= 0) return art; return POWER[0][0]; };

export function levelBauen(nr) {
  nr = Math.max(1, Math.min(LEVEL_MAX, Math.floor(nr)));
  const rnd = zufall(nr * 9973 + 17);
  const d = schwierigkeit(nr);
  const thema = themaVon(nr);
  const lauflaenge = Math.floor(94 + Math.min(nr, 500) * 0.12 + rnd() * 20);
  const schluss = istBossLevel(nr) ? 34 : 16;
  let breite = lauflaenge + schluss + 40;   // Puffer: der letzte Baustein darf überstehen, wird am Ende zugeschnitten
  const k = Array.from({ length: HOEHE }, () => Array(breite).fill('.'));
  const gegner = [], muenzen = [], plattformen = [], inhalt = {}, items = [];
  const setze = (x, y, c) => { if (x >= 0 && x < breite && y >= 0 && y < HOEHE) k[y][x] = c; };
  const boden = (x, gy) => { for (let y = gy; y < HOEHE; y++) setze(x, y, '#'); };
  const muenze = (x, y) => muenzen.push({ x: x + 0.5, y: y + 0.5 });
  const ziehe = (gewichte) => { let r = rnd() * gewichte.reduce((a, [, g]) => a + g, 0); for (const [w, g] of gewichte) if ((r -= g) <= 0) return w; return gewichte[0][0]; };
  const feind = (x, gy) => {
    const typ = ziehe([['mampfer', 3], ['igel', d > 0.08 ? 1.5 : 0], ['springer', d > 0.2 ? 1.2 : 0], ['flatter', d > 0.15 ? 1 : 0]]);
    gegner.push({ typ, x: x + 0.1, y: typ === 'flatter' ? gy - 4 : gy - 1 });
  };
  const box = (x, y) => {
    setze(x, y, 'G');
    inhalt[`${x},${y}`] = rnd() < 0.3 ? 'muenze' : powerZiehen(rnd);   // meistens ein Power-up
  };
  const gabe = (x, y) => items.push({ art: powerZiehen(rnd), x: x + 0.1, y: y + 0.1 });   // frei schwebendes Power-up

  let x = 0, gy = 12;
  const flach = (n, mitFeinden = true) => {
    for (let i = 0; i < n; i++, x++) {
      boden(x, gy);
      if (mitFeinden && i > 1 && i < n - 1 && x > 16 && rnd() < 0.075 + 0.13 * d) feind(x, gy);
    }
  };
  flach(12, false);
  gabe(8, gy - 3);   // gleich am Anfang ein Power-up

  const bausteine = {
    flach: () => {
      const s = x, n = 5 + Math.floor(rnd() * 7); flach(n);
      if (n >= 7 && rnd() < 0.3) box(s + 3, gy - 4);
      if (n >= 6 && rnd() < 0.6) { const hoch = rnd() < 0.5 ? 2 : 3; for (let i = 1; i < Math.min(n - 1, 6); i++) muenze(s + i, gy - hoch); }   // Münzreihe zum Springen
    },
    luecke: () => {
      flach(2, false);
      const w = 2 + Math.floor(rnd() * (1.4 + 2 * d));
      if (rnd() < 0.5) for (let i = 0; i < w; i++) muenze(x + i, gy - 3 - (i === 0 || i === w - 1 ? 0 : 1));
      for (let i = 0; i < w; i++, x++) if (thema === 'burg') setze(x, HOEHE - 1, 'L');
      flach(3, false);
    },
    stufe: () => { gy = Math.max(8, Math.min(12, gy + (rnd() < 0.5 ? -1 : 1) * (1 + Math.floor(rnd() * 2)))); flach(4 + Math.floor(rnd() * 4)); },
    treppe: () => {
      const hoch = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i <= hoch; i++, x++) { boden(x, gy); for (let j = 1; j <= i; j++) setze(x, gy - j, 'B'); }
      for (let i = hoch; i >= 0; i--, x++) { boden(x, gy); for (let j = 1; j <= i; j++) setze(x, gy - j, 'B'); }
      flach(2, false);
    },
    kisten: () => {
      const start = x; flach(9);
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) { const bx = start + 2 + i; if (rnd() < 0.7) box(bx, gy - 4); else setze(bx, gy - 4, 'B'); muenze(bx, gy - 5); }
    },
    schweben: () => {
      flach(2, false);
      const w = 7 + Math.floor(rnd() * 3), anz = 2 + Math.floor(rnd() * 2);
      for (let p = 0; p < anz; p++) {
        const px = x + 1 + Math.floor((p * w) / anz), py = gy - 1 - Math.floor(rnd() * 3);
        for (let i = 0; i < 2; i++) { setze(px + i, py, '='); if (i === 1 && rnd() < 0.25) gabe(px + i, py - 2); else muenze(px + i, py - 1); }
      }
      x += w; flach(3, false);
    },
    beweglich: () => {
      flach(2, false);
      const w = 8 + Math.floor(rnd() * 3);
      plattformen.push({ x: x + 1, y: gy - 1, b: 3, achse: 'x', weite: w - 5, tempo: 1.6 + d * 1.2, phase: rnd() * 6 });
      x += w; flach(3, false);
    },
    aufzug: () => {
      flach(3, false);
      plattformen.push({ x, y: gy - 1, b: 3, achse: 'y', weite: 4, tempo: 1.4 + d, phase: rnd() * 6 });
      x += 3; const alt = gy; gy = Math.max(7, gy - 4);
      for (let i = 0; i < 3; i++) muenze(x - 2 + i, gy - 2);
      flach(5); if (rnd() < 0.5) { gy = alt; flach(2, false); }
    },
    stacheln: () => {
      flach(3, false);
      const n = 1 + Math.floor(rnd() * (1 + d * 1.6));
      for (let i = 0; i < n; i++, x++) { boden(x, gy); setze(x, gy - 1, 'S'); muenze(x, gy - 4); }
      flach(3, false);
    },
    kanone: () => { flach(3, false); boden(x, gy); setze(x, gy - 1, 'K'); gegner.push({ typ: 'kanone', x, y: gy - 1 }); x++; flach(5); },
    flieger: () => { flach(8, false); for (let i = 0; i < 1 + Math.floor(rnd() * 2); i++) gegner.push({ typ: 'flatter', x: x - 3 - i * 3, y: gy - 3 - Math.floor(rnd() * 2) }); },
    bogen: () => { const s = x, mitGabe = rnd() < 0.35; flach(7, false); for (let i = 0; i < 5; i++) if (i === 2 && mitGabe) gabe(s + 3, gy - 5); else muenze(s + 1 + i, gy - 2 - [0, 1, 2, 1, 0][i]); },
  };
  const gewichte = [['flach', 3], ['luecke', 2 + d * 1.5], ['stufe', 2], ['treppe', 1], ['kisten', 3.2], ['schweben', 1 + d], ['bogen', 1.8],
    ['stacheln', d > 0.05 ? 1.2 + d : 0], ['beweglich', d > 0.12 ? 1 + d : 0], ['aufzug', d > 0.25 ? 0.8 : 0], ['kanone', d > 0.2 ? 0.8 + d : 0], ['flieger', d > 0.15 ? 0.8 : 0]];
  const ende = lauflaenge;
  let checkpoint = null;
  while (x < ende) {
    bausteine[ziehe(gewichte)]();
    if (!checkpoint && x > breite * 0.45) { checkpoint = { x: x - 1.5, y: gy - 1.6 }; }
  }
  // Schluss: flache Zielgerade (bzw. Boss-Arena mit Wand aus Stein) direkt nach dem letzten Baustein
  breite = x + schluss;
  for (const zeile of k) zeile.length = breite;
  if (istBossLevel(nr)) { gy = 12; while (x < breite) { boden(x, gy); x++; } for (let y = 0; y < gy; y++) setze(breite - 1, y, 'B'); }
  else while (x < breite) { boden(x, gy); x++; }
  const zielX = breite - 6;
  const zielGy = (() => { for (let y = 0; y < HOEHE; y++) if (k[y][zielX] === '#') return y; return 12; })();
  const arena = istBossLevel(nr) ? breite - 32 : null;
  const typ = bossTyp(nr);
  const boss = typ ? { typ, x: breite - 6 - BOSS_GROESSE[typ][0], y: typ === 'baron' ? 3 : zielGy - BOSS_GROESSE[typ][1] - 0.05,
    hp: typ === 'baron' ? (nr === LEVEL_MAX ? 10 : 5 + Math.floor(nr / 250)) : typ === 'koloss' ? 5 + Math.floor(nr / 200) : 3 + Math.floor(nr / 300) } : null;
  return {
    nr, breite, hoehe: HOEHE, thema, kacheln: k, gegner, muenzen, plattformen, inhalt, items: items.filter((it) => it.x < breite - 8), boss, arena,
    start: { x: 2, y: 12 - 1.6 }, checkpoint: checkpoint || { x: 2, y: 10.4 }, ziel: { x: zielX, y: zielGy - 2 },
  };
}
