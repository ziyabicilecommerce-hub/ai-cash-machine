// Flitz & Quaki – eigene Figuren als Vektorgrafik mit Umriss: Fuchs Flitz, Frosch Quaki, Gegner und Bosse.
// Jede Figur wird in einem 100er-Raster gezeichnet: Ursprung = Mitte unten (Füße), y nach oben negativ, Blick nach rechts.
const RAND = '#24160f';
export const HELDEN = [
  { id: 'flitz', name: 'Flitz', emoji: '🦊' }, { id: 'quaki', name: 'Quaki', emoji: '🐸' },
  { id: 'rocco', name: 'Rocco', emoji: '🧔' }, { id: 'mila', name: 'Mila', emoji: '👧' },
];
export const heldVon = (s) => s.held || (s.nr ? 'quaki' : 'flitz');

export function figurenZeichner(g) {
  const lw = (n = 4.4) => { g.lineWidth = n; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = RAND; };
  const form = (fuell, baue, rand = true, breite = 4.4) => { g.beginPath(); baue(); g.fillStyle = fuell; g.fill(); if (rand) { lw(breite); g.stroke(); } };
  const ellipse = (x, y, rx, ry, fuell, rand = true, w = 0) => form(fuell, () => g.ellipse(x, y, rx, ry, w, 0, Math.PI * 2), rand);
  const kreis = (x, y, r, fuell, rand = true) => ellipse(x, y, r, r, fuell, rand);
  const glanz = (x, y, r) => { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  // Glied (Bein/Arm) als abgerundeter Stab um ein Gelenk gedreht
  const glied = (x, y, winkel, laenge, dicke, farbe, ende) => {
    g.save(); g.translate(x, y); g.rotate(winkel);
    form(farbe, () => g.roundRect(-dicke / 2, -dicke / 2, dicke, laenge + dicke / 2, dicke / 2));
    if (ende) ende(laenge);
    g.restore();
  };
  // Auge mit Iris, Glanzpunkt und Blinzeln
  const auge = (x, y, rx, ry, blinzeln, iris = '#2b1b5a', blickX = 1.5) => {
    if (blinzeln) { lw(3.2); g.beginPath(); g.moveTo(x - rx, y + 1); g.quadraticCurveTo(x, y + ry * 0.5, x + rx, y + 1); g.stroke(); return; }
    ellipse(x, y, rx, ry, '#fff');
    ellipse(x + blickX, y + 0.5, rx * 0.62, ry * 0.7, iris, false);
    ellipse(x + blickX, y + 1, rx * 0.32, ry * 0.36, '#0b0b12', false);
    glanz(x + blickX + rx * 0.25, y - ry * 0.3, rx * 0.24);
  };

  // Pose aus dem Spielerzustand
  function pose(s, zeit) {
    const rennt = s.amBoden && Math.abs(s.vx) > 0.5, phase = s.lauf * 2.4;
    return {
      rennt, luft: !s.amBoden, hoch: !s.amBoden && s.vy < 0, phase, zeit,
      schwung: rennt ? Math.sin(phase) : 0,
      wippen: rennt ? -Math.abs(Math.sin(phase)) * 4 : Math.sin(zeit * 3) * 1.2,
      blinzeln: (zeit % 3.2) < 0.12,
      tempo: Math.min(1, Math.abs(s.vx) / 8),
    };
  }
  function beine(p, farbe, socke, schuh, schuhe, x1, x2, huefte, laenge) {
    const [a1, a2] = p.luft ? (p.hoch ? [-0.7, 0.6] : [-0.25, 0.35]) : [p.schwung * 0.75, -p.schwung * 0.75];
    const fuss = (farbeFuss) => (l) => { ellipse(5, l + 1, 9, 5.5, farbeFuss); if (schuhe) { form('#fff', () => g.ellipse(-4, l - 5, 6, 3, -0.5, 0, Math.PI * 2)); } };
    glied(x2, huefte, a2, laenge, 9, socke, fuss(schuhe ? '#e8358f' : schuh));   // hinteres Bein
    glied(x1, huefte, a1, laenge, 10, farbe === socke ? socke : socke, fuss(schuhe ? '#ff4fa8' : schuh));
  }

  // ---------- Flitz, der Fuchs ----------
  function fuchs(s, zeit) {
    const p = pose(s, zeit), O = '#ff7a1a', OD = '#d85a0a', W = '#fff4e6', S = '#3a2418';
    g.save(); g.translate(0, p.wippen);
    // Schwanz (hinten), wedelt
    g.save(); g.translate(-14, -30); g.rotate(-0.35 + Math.sin(zeit * (p.rennt ? 14 : 6)) * 0.22 + (p.luft ? -0.35 : 0) - p.tempo * 0.3); g.scale(0.8, 0.8);
    form(O, () => { g.moveTo(2, 0); g.bezierCurveTo(-14, 6, -36, 0, -42, -18); g.bezierCurveTo(-46, -32, -30, -40, -20, -30); g.bezierCurveTo(-12, -20, -6, -14, 4, -10); g.closePath(); });
    form(W, () => { g.moveTo(-36, -10); g.bezierCurveTo(-46, -20, -38, -38, -22, -32); g.bezierCurveTo(-28, -24, -30, -16, -36, -10); g.closePath(); });
    g.restore();
    // hinterer Arm
    glied(-2, -42, 0.3 - p.schwung * 0.8 + (p.luft ? -1.4 : 0), 13, 8, OD, (l) => kreis(0, l + 1, 5, S));
    beine(p, O, S, S, s.schuhe, 7, -6, -22, 18);
    // Körper mit Bauch
    ellipse(0, -36, 19, 17, O);
    ellipse(5, -33, 11, 12, W, false);
    // Schal mit wehendem Ende
    const flattern = Math.sin(zeit * 12) * 3, wind = 6 + p.tempo * 10;
    form('#2f80ed', () => { g.moveTo(-8, -50); g.bezierCurveTo(-16 - wind, -50 + flattern, -22 - wind, -40 - flattern, -26 - wind, -44 + flattern); g.lineTo(-22 - wind * 0.8, -36 + flattern); g.bezierCurveTo(-16, -40, -12, -42, -6, -44); g.closePath(); });
    form('#2f80ed', () => g.roundRect(-15, -54, 32, 10, 5));
    g.fillStyle = '#9cc9ff'; g.fillRect(-10, -52, 4, 6); g.fillRect(2, -52, 4, 6);
    // Kopf
    form(O, () => { g.moveTo(8, -88); g.bezierCurveTo(30, -90, 40, -70, 40, -64); g.bezierCurveTo(40, -56, 30, -50, 16, -50); g.bezierCurveTo(-4, -48, -18, -56, -18, -70); g.bezierCurveTo(-18, -82, -6, -88, 8, -88); g.closePath(); });
    // Ohren
    for (const [x, neig] of [[-9, -0.25], [11, 0.15]]) {
      g.save(); g.translate(x, -84); g.rotate(neig + Math.sin(zeit * 2 + x) * 0.04);
      form(O, () => { g.moveTo(-9, 4); g.lineTo(-2, -20); g.lineTo(9, 3); g.closePath(); });
      form(S, () => { g.moveTo(-5.5, -9); g.lineTo(-2, -20); g.lineTo(4.5, -9); g.closePath(); }, false);
      form('#ffd8b8', () => { g.moveTo(-4, 2); g.lineTo(-1.5, -8); g.lineTo(4, 2); g.closePath(); }, false);
      g.restore();
    }
    // Schnauze, Wangen, Nase
    form(W, () => { g.moveTo(10, -62); g.bezierCurveTo(20, -66, 34, -66, 40, -62); g.bezierCurveTo(40, -54, 28, -50, 16, -50); g.bezierCurveTo(6, -50, 2, -56, 10, -62); g.closePath(); }, false);
    kreis(40, -63, 4.5, '#1c1210');
    glanz(41, -64.5, 1.4);
    lw(2.6); g.beginPath(); g.moveTo(30, -56); g.quadraticCurveTo(26, -52, 22, -55); g.stroke();
    ellipse(4, -58, 4.5, 2.8, 'rgba(255,120,120,.45)', false);
    auge(18, -72, 6.5, 8.5, p.blinzeln);
    lw(2.6); g.beginPath(); g.moveTo(12, -83); g.quadraticCurveTo(18, -86, 24, -82); g.stroke();
    // vorderer Arm
    glied(6, -42, -0.55 + p.schwung * 0.8 + (p.luft ? (p.hoch ? -2.4 : -1.6) : 0), 13, 8.5, O, (l) => kreis(0, l + 1, 5.5, S));
    if (s.funken) { g.fillStyle = `rgba(255,225,77,${0.5 + Math.sin(zeit * 14) * 0.3})`; g.beginPath(); g.arc(20, -30, 9, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // ---------- Quaki, der Frosch ----------
  function frosch(s, zeit) {
    const p = pose(s, zeit), G = '#3ccf5b', GD = '#24a53f', B = '#e9ffc8';
    const hopp = p.rennt ? -Math.abs(Math.sin(p.phase)) * 4 : 0;
    g.save(); g.translate(0, p.wippen + hopp);
    // hinterer Arm
    glied(-10, -40, 0.8 - p.schwung * 0.6 + (p.luft ? -1.3 : 0), 12, 8, GD, (l) => ellipse(1, l + 1, 6, 4, B));
    // Beine: dicke Froschschenkel mit Schwimmfüßen
    const [a1, a2] = p.luft ? (p.hoch ? [-0.9, 0.8] : [-0.3, 0.4]) : [p.schwung * 0.7, -p.schwung * 0.7];
    const schwimmfuss = (farbe) => (l) => form(farbe, () => { g.moveTo(-5, l - 2); g.lineTo(14, l + 2); g.lineTo(10, l + 6); g.lineTo(4, l + 4); g.lineTo(-2, l + 6); g.lineTo(-6, l + 2); g.closePath(); });
    glied(-8, -20, a2, 16, 11, GD, schwimmfuss(s.schuhe ? '#e8358f' : '#ffb347'));
    glied(8, -20, a1, 16, 12, G, schwimmfuss(s.schuhe ? '#ff4fa8' : '#ffc46b'));
    // Körper + Kopf in einem
    form(G, () => { g.moveTo(-26, -30); g.bezierCurveTo(-28, -56, -18, -70, 4, -70); g.bezierCurveTo(26, -70, 34, -56, 32, -36); g.bezierCurveTo(30, -18, 18, -14, 2, -14); g.bezierCurveTo(-16, -14, -26, -18, -26, -30); g.closePath(); });
    ellipse(6, -30, 17, 14, B, false);
    for (let i = 0; i < 3; i++) ellipse(-14 + i * 6, -50 + (i % 2) * 6, 2.6, 2, GD, false);
    // Glupschaugen oben
    for (const [x, r, hinten] of [[-8, 11, true], [16, 12, false]]) {
      kreis(x, -72, r, hinten ? GD : G);
      auge(x + 1, -73, r * 0.7, r * 0.74, p.blinzeln, '#3b2a12', 2);
    }
    // Mund und Bäckchen
    lw(3); g.beginPath(); g.moveTo(0, -52); g.quadraticCurveTo(16, -42, 30, -52); g.stroke();
    ellipse(28, -48, 4.5, 3, 'rgba(255,110,140,.55)', false); ellipse(-4, -49, 4, 2.6, 'rgba(255,110,140,.45)', false);
    // vorderer Arm
    glied(14, -38, -0.9 + p.schwung * 0.6 + (p.luft ? (p.hoch ? -2.5 : -1.7) : 0), 12, 8.5, G, (l) => ellipse(1, l + 1, 6.5, 4.5, B));
    if (s.funken) { g.fillStyle = `rgba(255,225,77,${0.5 + Math.sin(zeit * 14) * 0.3})`; g.beginPath(); g.arc(22, -26, 9, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // ---------- Menschen: Rocco (Bandana, Bart, Kapuzenpulli) und Mila (Fahrradhelm, Pferdeschwanz, gelbe Jacke) ----------
  function menschBeine(p, s, hose, hose2, schuh, schuh2, streifen) {
    const [a1, a2] = p.luft ? (p.hoch ? [-0.7, 0.6] : [-0.25, 0.35]) : [p.schwung * 0.75, -p.schwung * 0.75];
    const fuss = (f) => (l) => { ellipse(5, l + 2, 10, 6, s.schuhe ? '#ff4fa8' : f); form(streifen, () => g.roundRect(-3, l + 3, 15, 3, 1.5), false); };
    glied(-5, -24, a2, 18, 11, hose2, fuss(schuh2));
    glied(6, -24, a1, 18, 12, hose, fuss(schuh));
  }
  function rocco(s, zeit) {
    const p = pose(s, zeit), H = '#e8b48a', H2 = '#cf9468', PULLI = '#1fa39a', PULLI2 = '#157f78', BART = '#4a2e1c', TUCH = '#ff7a1a';
    g.save(); g.translate(0, p.wippen);
    const wind = 6 + p.tempo * 12, fl = Math.sin(zeit * 14) * 3;
    form(TUCH, () => { g.moveTo(-15, -84); g.quadraticCurveTo(-26 - wind, -86 + fl, -32 - wind, -78 + fl); g.lineTo(-27 - wind * 0.8, -74 + fl); g.quadraticCurveTo(-22, -78, -15, -78); g.closePath(); });
    glied(-6, -48, 0.3 - p.schwung * 0.8 + (p.luft ? -1.4 : 0), 15, 10, PULLI2, (l) => kreis(0, l + 2, 6, H2));
    menschBeine(p, s, '#7a5a3a', '#5e4329', '#e03a3a', '#b8302a', '#fff');
    form(PULLI, () => g.roundRect(-18, -56, 36, 36, 12));
    form(PULLI2, () => g.roundRect(-7, -36, 22, 10, 4), false);
    lw(2.2); g.beginPath(); g.moveTo(8, -54); g.lineTo(9, -45); g.moveTo(14, -54); g.lineTo(15, -47); g.stroke();
    form('#7a5a3a', () => g.roundRect(-17, -26, 34, 7, 3));
    kreis(-9, -70, 5, H);
    kreis(4, -72, 21, H);
    form(BART, () => { g.moveTo(-9, -68); g.quadraticCurveTo(-8, -50, 10, -50); g.quadraticCurveTo(28, -50, 27, -66); g.quadraticCurveTo(18, -61, 10, -61); g.quadraticCurveTo(0, -61, -9, -68); g.closePath(); });
    form(BART, () => { g.moveTo(-16, -80); g.lineTo(-23, -74); g.lineTo(-15, -73); g.lineTo(-20, -66); g.lineTo(-11, -69); g.closePath(); });
    form(TUCH, () => { g.moveTo(-19, -74); g.bezierCurveTo(-20, -103, 28, -103, 26, -77); g.quadraticCurveTo(4, -84, -19, -74); g.closePath(); });
    for (const [px, py] of [[-8, -88], [4, -94], [14, -88], [-2, -80], [18, -80]]) kreis(px, py, 1.8, '#fff', false);
    kreis(-17, -79, 4, TUCH);
    auge(14, -73, 5, 6.5, p.blinzeln, '#3a2414', 1.2);
    lw(4); g.beginPath(); g.moveTo(8, -82); g.quadraticCurveTo(14, -85, 21, -81); g.stroke();
    ellipse(26, -66, 7, 6, H2);
    lw(2.6); g.beginPath(); g.arc(16, -58, 5, 0.3, Math.PI - 0.5); g.stroke();
    glied(8, -48, -0.55 + p.schwung * 0.8 + (p.luft ? (p.hoch ? -2.4 : -1.6) : 0), 15, 10.5, PULLI, (l) => kreis(0, l + 2, 6.5, H));
    if (s.funken) { g.fillStyle = `rgba(255,225,77,${0.5 + Math.sin(zeit * 14) * 0.3})`; g.beginPath(); g.arc(22, -30, 9, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  function mila(s, zeit) {
    const p = pose(s, zeit), H = '#b97a52', H2 = '#9c6340', HAAR = '#2b1a12', JACKE = '#ffc83d', JACKE2 = '#e0a020', HELM = '#9b4dff';
    g.save(); g.translate(0, p.wippen);
    g.save(); g.translate(-15, -82); g.rotate(0.15 + Math.sin(zeit * (p.rennt ? 12 : 3)) * 0.2 + (p.luft ? 0.3 : 0) + p.tempo * 0.45); g.scale(0.8, 0.8);
    form(HAAR, () => { g.moveTo(0, -4); g.bezierCurveTo(-14, 0, -20, 18, -12, 34); g.bezierCurveTo(-6, 22, 0, 12, 6, 4); g.closePath(); });
    kreis(0, 0, 4.5, '#ff4fa8');
    g.restore();
    glied(-6, -48, 0.3 - p.schwung * 0.8 + (p.luft ? -1.4 : 0), 15, 9.5, JACKE2, (l) => kreis(0, l + 2, 5.5, H2));
    menschBeine(p, s, '#2d3a8c', '#222c6e', '#ffffff', '#e6e6ee', '#ff4fa8');
    form(JACKE, () => g.roundRect(-16, -55, 32, 33, 11));
    lw(2.4); g.beginPath(); g.moveTo(4, -54); g.lineTo(4, -24); g.stroke();
    form(JACKE2, () => { g.moveTo(-10, -56); g.lineTo(4, -48); g.lineTo(18, -56); g.lineTo(12, -58); g.lineTo(4, -52); g.lineTo(-4, -58); g.closePath(); });
    kreis(-9, -70, 4.5, H);
    kreis(4, -72, 20, H);
    form(HAAR, () => { g.moveTo(-18, -78); g.quadraticCurveTo(4, -86, 24, -80); g.lineTo(22, -75); g.lineTo(17, -78); g.lineTo(13, -74); g.lineTo(8, -78); g.lineTo(3, -75); g.lineTo(-2, -79); g.lineTo(-10, -74); g.closePath(); });
    form(HELM, () => { g.moveTo(-21, -76); g.bezierCurveTo(-22, -104, 28, -104, 26, -79); g.quadraticCurveTo(2, -86, -21, -76); g.closePath(); });
    form('#fff', () => { g.moveTo(-4, -98); g.quadraticCurveTo(8, -100, 16, -95); g.lineTo(15, -92); g.quadraticCurveTo(8, -96, -3, -95); g.closePath(); }, false);
    form('#6f2fd0', () => { g.moveTo(18, -82); g.lineTo(34, -80); g.lineTo(32, -76); g.lineTo(19, -78); g.closePath(); });
    auge(14, -70, 5, 6.5, p.blinzeln, '#3a2414', 1.2);
    if (!p.blinzeln) { lw(2); g.beginPath(); g.moveTo(17, -77); g.lineTo(20, -80); g.moveTo(19, -75); g.lineTo(22, -77); g.stroke(); }
    for (const [fx, fy] of [[6, -63], [10, -61], [8, -59]]) kreis(fx, fy, 1, '#7a4a2a', false);
    ellipse(23, -66, 3.5, 3, H2);
    lw(2.6); g.beginPath(); g.arc(16, -60, 4.5, 0.3, Math.PI - 0.4); g.stroke();
    glied(8, -48, -0.55 + p.schwung * 0.8 + (p.luft ? (p.hoch ? -2.4 : -1.6) : 0), 15, 10, JACKE, (l) => kreis(0, l + 2, 6, H));
    if (s.funken) { g.fillStyle = `rgba(255,225,77,${0.5 + Math.sin(zeit * 14) * 0.3})`; g.beginPath(); g.arc(22, -30, 9, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // Held an Weltposition zeichnen (größer als die Trefferbox, Füße auf der Box-Unterkante)
  function held(s, x, y, w, h, zeit, landung = 0) {
    const u = h * 1.42;
    g.save(); g.translate(x + w / 2, y + h);
    if (s.tot) { g.translate(0, -h / 2); g.rotate(Math.PI); g.translate(0, h / 2); }
    // Quetschen beim Landen / Strecken beim Springen
    const st = landung > 0 ? 1 - landung * 0.9 : !s.amBoden ? (s.vy < 0 ? 1.07 : 0.97) : 1;
    g.scale((s.blick || 1) * u / 100 * (2 - st) * 1.1, u / 100 * st);   // etwas breiter = knuffiger
    if (s.schild) { g.fillStyle = 'rgba(120,220,255,.25)'; g.strokeStyle = 'rgba(160,240,255,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(4, -48, 52, 56, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    ({ flitz: fuchs, quaki: frosch, rocco, mila }[heldVon(s)] || fuchs)(s, zeit);
    g.restore();
  }

  // ---------- Gegner ----------
  function gegner(e, x, y, w, h, zeit) {
    const u = h * 1.4, r = e.vx > 0 ? 1 : -1, schritt = Math.sin(zeit * 10 + e.id);
    g.save(); g.translate(x + w / 2, y + h); g.scale(r * u / 100, u / 100);
    if (e.typ === 'mampfer') {
      for (const [fx, ph] of [[-14, 0], [14, Math.PI]]) ellipse(fx + Math.sin(zeit * 10 + ph) * 4, -6, 13, 7, '#4a2a7a');
      form('#8e4dff', () => { g.moveTo(-40, -30); g.bezierCurveTo(-40, -82, 40, -82, 40, -30); g.bezierCurveTo(40, -10, -40, -10, -40, -30); g.closePath(); });
      form('#b48cff', () => g.ellipse(-10, -60, 14, 8, -0.4, 0, Math.PI * 2), false);
      form('#3a0d18', () => { g.moveTo(-6, -36); g.lineTo(40, -38); g.quadraticCurveTo(30, -12, 8, -18); g.closePath(); });
      g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-2 + i * 10, -37); g.lineTo(3 + i * 10, -29); g.lineTo(8 + i * 10, -37); g.fill(); }
      auge(18, -58, 9, 10, false, '#7a1010', 3);
      lw(4); g.beginPath(); g.moveTo(6, -72); g.lineTo(28, -66); g.stroke();
    } else if (e.typ === 'igel') {
      for (const [fx, ph] of [[-16, 0], [10, Math.PI]]) ellipse(fx + Math.sin(zeit * 10 + ph) * 4, -5, 9, 5, '#3a2418');
      form('#5a3a24', () => { g.moveTo(-42, -12); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI * 0.95; g.lineTo(Math.cos(a) * 44 - 2 + (i % 2 ? 0 : Math.cos(a) * 12), -14 + Math.sin(a) * 44 + (i % 2 ? 0 : Math.sin(a) * 12)); } g.closePath(); });
      ellipse(-2, -26, 34, 20, '#8b5e3c');
      ellipse(22, -24, 18, 14, '#f2d3a8');
      kreis(39, -26, 5, '#1c1210'); auge(22, -32, 5, 6, false, '#2b1b14', 1.5);
    } else if (e.typ === 'springer') {
      const q = e.amBoden === false ? 1.15 : 0.9 + Math.abs(Math.sin(zeit * 5)) * 0.1;
      g.scale(1 / q, q);
      form('#26c6da', () => { g.moveTo(-40, -8); g.bezierCurveTo(-46, -70, 46, -70, 40, -8); g.quadraticCurveTo(0, 2, -40, -8); g.closePath(); });
      form('rgba(255,255,255,.55)', () => g.ellipse(-16, -44, 9, 14, -0.4, 0, Math.PI * 2), false);
      auge(-6, -34, 7, 9, false, '#10414a', 2); auge(18, -34, 7, 9, false, '#10414a', 2);
      lw(3); g.beginPath(); g.arc(6, -22, 7, 0.2, Math.PI - 0.2); g.stroke();
    } else if (e.typ === 'flatter') {
      const f = Math.sin(zeit * 18) * 22;
      for (const seite of [-1, 1]) form('#3d2a5c', () => { g.moveTo(seite * 12, -44); g.quadraticCurveTo(seite * 40, -70 + f, seite * 62, -50 + f); g.lineTo(seite * 50, -40 + f * 0.5); g.lineTo(seite * 40, -46 + f * 0.6); g.lineTo(seite * 30, -36 + f * 0.4); g.quadraticCurveTo(seite * 20, -30, seite * 10, -34); g.closePath(); });
      kreis(0, -42, 20, '#5b3f86');
      form('#5b3f86', () => { g.moveTo(-14, -56); g.lineTo(-10, -72); g.lineTo(-2, -60); g.closePath(); }); form('#5b3f86', () => { g.moveTo(14, -56); g.lineTo(10, -72); g.lineTo(2, -60); g.closePath(); });
      kreis(-7, -44, 5, '#ffeb3b'); kreis(7, -44, 5, '#ffeb3b'); kreis(-6, -44, 2.2, '#111', false); kreis(8, -44, 2.2, '#111', false);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-5, -34); g.lineTo(-3, -28); g.lineTo(-1, -34); g.fill(); g.beginPath(); g.moveTo(1, -34); g.lineTo(3, -28); g.lineTo(5, -34); g.fill();
    }
    g.restore();
  }

  function kugel(k, x, y, w, zeit) {
    const r = w / 2;
    g.save(); g.translate(x + r, y + r); g.scale(r / 40, r / 40);
    if (k.typ === 'blase') {
      g.fillStyle = 'rgba(150,230,255,.35)'; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fill();
      lw(3); g.strokeStyle = 'rgba(40,120,170,.9)'; g.stroke();
      glanz(-12, -14, 9); glanz(10, 12, 3);
    } else if (k.typ === 'welle') {
      // Stampfwelle: Staub und Steinchen, die über den Boden rollen
      const z = Math.sin(zeit * 30) * 3;
      for (let i = 0; i < 5; i++) kreis(-28 + i * 14, 22 - Math.sin((i / 4) * Math.PI) * 34 + z * (i % 2 ? 1 : -1), 14 - Math.abs(i - 2) * 2, i % 2 ? '#e8d2a8' : '#c9a36b');
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) g.fillRect(-46 - i * 10, -10 + i * 14, 18, 4);
    } else if (k.typ === 'bombe') {
      kreis(0, 0, 38, '#26232e'); form('rgba(255,255,255,.3)', () => g.ellipse(-14, -14, 10, 7, -0.6, 0, Math.PI * 2), false);
      form('#8d6e3f', () => g.roundRect(-6, -48, 12, 12, 3));
      lw(3); g.strokeStyle = '#6b4a2b'; g.beginPath(); g.moveTo(0, -48); g.quadraticCurveTo(10, -60, 18, -54); g.stroke();
      kreis(18, -55, 6 + Math.sin(zeit * 30) * 2, Math.floor(zeit * 12) % 2 ? '#ff5a1f' : '#ffd23f', false);
    } else {
      kreis(0, 0, 38, '#3a3542'); form('rgba(255,255,255,.25)', () => g.ellipse(-14, -16, 10, 6, -0.6, 0, Math.PI * 2), false);
      auge(-12, -4, 8, 9, false, '#c0392b', 2); auge(12, -4, 8, 9, false, '#c0392b', 2);
      lw(4); g.beginPath(); g.moveTo(-22, -18); g.lineTo(-4, -12); g.moveTo(22, -18); g.lineTo(4, -12); g.stroke();
    }
    g.restore();
  }

  // ---------- Bosse ----------
  function boss(b, x, y, w, h, zeit) {
    g.save(); g.translate(x + w / 2, y + h); g.scale(w / 100, h / 100);
    if (b.typ === 'koloss') koloss(b, zeit);
    else if (b.typ === 'krabbe') krabbe(b, zeit);
    else if (b.typ === 'baron') {
      // Dampf-Fass mit Propeller-Dampf
      for (let i = 0; i < 3; i++) kreis(-28 + i * 28, 6 + Math.sin(zeit * 9 + i) * 3, 8 + Math.sin(zeit * 7 + i) * 2, 'rgba(235,235,240,.75)', false);
      form('#7a4a24', () => g.roundRect(-52, -40, 104, 40, 14));
      g.fillStyle = '#4a2c14'; g.fillRect(-52, -30, 104, 5); g.fillRect(-52, -14, 104, 5);
      for (const rx of [-44, -20, 20, 44]) kreis(rx, -20, 2.6, '#d4a64a', false);
      // Mantel und Arme
      form('#4b1d6b', () => { g.moveTo(-34, -40); g.lineTo(-30, -72); g.lineTo(30, -72); g.lineTo(34, -40); g.closePath(); });
      g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -66 + i * 9, 2.6, 0, Math.PI * 2); g.fill(); }
      const fuchtel = Math.sin(zeit * 4) * 0.4;
      glied(-30, -66, 0.9 + fuchtel, 22, 10, '#4b1d6b', (l) => kreis(0, l + 2, 7, '#8d96a6'));
      glied(30, -66, -0.9 - fuchtel, 22, 10, '#4b1d6b', (l) => kreis(0, l + 2, 7, '#8d96a6'));
      // Blechkopf mit Eisenbart, Monokel und roten Augen
      form('#9aa3b3', () => g.roundRect(-26, -104, 52, 36, 10));
      form('#c9d0db', () => g.roundRect(-20, -100, 14, 6, 3), false);
      g.fillStyle = '#5c6372'; for (let i = 0; i < 6; i++) { g.beginPath(); g.roundRect(-24 + i * 8.4, -82, 6.4, 14 + (i % 2) * 8 + Math.sin(zeit * 6 + i) * 2, 3); g.fill(); g.stroke(); }
      const glut = b.wut > 1 ? '#ff2020' : '#ff6a3b';
      kreis(-10, -92, 6, '#1a1a22'); kreis(10, -92, 6, '#1a1a22');
      kreis(-10, -92, 3.6 + Math.sin(zeit * 8) * 0.8, glut, false); kreis(10, -92, 3.6 + Math.sin(zeit * 8) * 0.8, glut, false);
      lw(2.4); g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(10, -92, 8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(18, -90); g.lineTo(24, -76); g.stroke();
      // Dreispitz mit Zahnrad
      form('#1a1a22', () => { g.moveTo(-40, -100); g.quadraticCurveTo(0, -92, 40, -100); g.lineTo(22, -122); g.quadraticCurveTo(0, -134, -22, -122); g.closePath(); });
      lw(3); g.strokeStyle = '#ffd23f'; g.beginPath(); g.moveTo(-36, -101); g.quadraticCurveTo(0, -93, 36, -101); g.stroke();
      g.save(); g.translate(0, -114); g.rotate(zeit * 1.5); kreis(0, 0, 6, '#ffd23f'); g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillRect(-2, -9, 4, 4); } kreis(0, 0, 2.4, '#1a1a22', false); g.restore();
    } else {
      // Blech-Wächter: Ritter-Roboter
      const stampf = Math.sin(zeit * 6);
      glied(-18, -34, stampf * 0.25, 28, 14, '#5c6372', (l) => form('#3d434f', () => g.roundRect(-12, l - 2, 26, 9, 4)));
      glied(18, -34, -stampf * 0.25, 28, 14, '#5c6372', (l) => form('#3d434f', () => g.roundRect(-12, l - 2, 26, 9, 4)));
      form('#7d8696', () => g.roundRect(-34, -80, 68, 50, 12));
      form('#a7b0bf', () => g.roundRect(-26, -74, 52, 10, 5), false);
      for (const rx of [-26, 26]) for (const ry of [-56, -40]) kreis(rx, ry, 2.6, '#c9d0db', false);
      form('#ffd23f', () => { g.moveTo(0, -60); g.lineTo(8, -52); g.lineTo(0, -44); g.lineTo(-8, -52); g.closePath(); });
      glied(-38, -74, 0.25 + stampf * 0.2, 24, 12, '#6d7686', (l) => kreis(0, l + 3, 9, '#4b5260'));
      glied(38, -74, -0.25 - stampf * 0.2, 24, 12, '#6d7686', (l) => kreis(0, l + 3, 9, '#4b5260'));
      form('#8d96a6', () => { g.moveTo(-24, -80); g.lineTo(-24, -104); g.quadraticCurveTo(0, -118, 24, -104); g.lineTo(24, -80); g.closePath(); });
      form('#1a1a22', () => g.roundRect(-18, -98, 36, 8, 4));
      const blick = Math.sin(zeit * 2) * 10;
      kreis(blick, -94, 4.5, b.wut > 1 ? '#ff2020' : '#ffb03b', false);
      form('#d64545', () => { g.moveTo(-4, -112); g.quadraticCurveTo(10, -132 + Math.sin(zeit * 8) * 3, 20, -124); g.quadraticCurveTo(8, -118, 4, -112); g.closePath(); });
    }
    g.restore();
  }

  // König Kloß: riesiger, dicker Kloß-König mit Krone, Umhang und Stummelbeinen
  function koloss(b, zeit) {
    const muede = b.muede > 0, stampf = b.amBoden && !muede ? Math.sin(zeit * 6) * 4 : 0;
    form('#c0392b', () => { g.moveTo(-40, -78); g.quadraticCurveTo(-70, -30, -58, -6); g.lineTo(58, -6); g.quadraticCurveTo(70, -30, 40, -78); g.closePath(); });
    ellipse(-26 + stampf, -6, 17, 8, '#3a2a5e'); ellipse(26 - stampf, -6, 17, 8, '#3a2a5e');
    ellipse(0, -48, 50, 45, '#5b7cfa');
    ellipse(0, -36, 33, 27, '#c9d6ff', false);
    lw(3); g.beginPath(); g.arc(0, -30, 4, 0.3, Math.PI - 0.3); g.stroke();
    form('rgba(255,255,255,.3)', () => g.ellipse(-24, -74, 12, 7, -0.5, 0, Math.PI * 2), false);
    const winken = muede ? 0.2 : Math.sin(zeit * 5) * 0.35;
    glied(-46, -56, 0.9 + winken, 16, 13, '#5b7cfa', (l) => kreis(0, l + 3, 9, '#4a63d6'));
    glied(46, -56, -0.9 - winken, 16, 13, '#5b7cfa', (l) => kreis(0, l + 3, 9, '#4a63d6'));
    if (muede) {
      // erschöpft: Spiralaugen, Zunge raus, Sterne kreisen
      for (const ax of [-16, 16]) { kreis(ax, -66, 9, '#fff'); lw(2.4); g.beginPath(); for (let a = 0; a < 12; a += 0.4) g.lineTo(ax + Math.cos(a + zeit * 8) * a * 0.6, -66 + Math.sin(a + zeit * 8) * a * 0.6); g.stroke(); }
      ellipse(0, -48, 14, 7, '#3a0d18'); ellipse(4, -42, 7, 6, '#ff7a9a');
      for (let i = 0; i < 3; i++) { const a = zeit * 4 + i * 2.1; g.fillStyle = '#ffe14d'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, aa = (k / 10) * Math.PI * 2; g.lineTo(Math.cos(a) * 30 + Math.cos(aa) * r, -104 + Math.sin(a) * 8 + Math.sin(aa) * r); } g.fill(); }
    } else {
      auge(-16, -66, 9, 10, false, '#7a1010', 2); auge(16, -66, 9, 10, false, '#7a1010', 2);
      lw(5); g.beginPath(); g.moveTo(-28, -82); g.lineTo(-6, -74); g.moveTo(28, -82); g.lineTo(6, -74); g.stroke();
      form('#3a0d18', () => g.ellipse(0, -48, 20, 9 + Math.abs(Math.sin(zeit * 3)) * 3, 0, 0, Math.PI * 2));
      form('#fff', () => { g.moveTo(-12, -42); g.lineTo(-8, -52); g.lineTo(-4, -42); g.closePath(); }); form('#fff', () => { g.moveTo(4, -42); g.lineTo(8, -52); g.lineTo(12, -42); g.closePath(); });
    }
    ellipse(-32, -54, 6, 4, 'rgba(255,120,150,.5)', false); ellipse(32, -54, 6, 4, 'rgba(255,120,150,.5)', false);
    // Krone
    form('#ffd23f', () => { g.moveTo(-22, -88); g.lineTo(-24, -106); g.lineTo(-12, -96); g.lineTo(0, -110); g.lineTo(12, -96); g.lineTo(24, -106); g.lineTo(22, -88); g.closePath(); });
    kreis(0, -97, 3.5, '#ff3b5c', false); kreis(-14, -94, 2.5, '#3ad0ff', false); kreis(14, -94, 2.5, '#3ccf5b', false);
  }

  // Panzer-Krabbe: gepanzerter Krabbenpanzer mit Nieten, Stielaugen und schnappenden Scheren
  function krabbe(b, zeit) {
    const schnapp = Math.abs(Math.sin(zeit * 6)) * 0.5, lauf = Math.sin(zeit * 14);
    for (const seite of [-1, 1]) for (let i = 0; i < 3; i++) {
      const bx = seite * (16 + i * 10), phase = (i % 2 ? lauf : -lauf) * 4;
      lw(5); g.beginPath(); g.moveTo(bx, -24); g.lineTo(bx + seite * 14, -14 + phase); g.lineTo(bx + seite * 18, 0); g.stroke();
    }
    for (const seite of [-1, 1]) {
      glied(seite * 34, -46, seite * -1.2, 18, 12, '#c63b2b');
      g.save(); g.translate(seite * 60, -64); g.scale(seite * 1.3, 1.3);
      form('#e5533d', () => { g.moveTo(0, 0); g.arc(0, 0, 16, -0.4 - schnapp, Math.PI * 1.5); g.closePath(); });
      form('#e5533d', () => { g.moveTo(0, 0); g.arc(0, 0, 16, Math.PI * 1.5 + 0.3, Math.PI * 2 - 0.2 + schnapp * 0.3); g.closePath(); });
      g.restore();
    }
    form('#e5533d', () => { g.moveTo(-48, -20); g.bezierCurveTo(-50, -70, 50, -70, 48, -20); g.quadraticCurveTo(0, -8, -48, -20); g.closePath(); });
    form('#ff8a6b', () => { g.moveTo(-36, -30); g.bezierCurveTo(-36, -58, 36, -58, 36, -30); g.quadraticCurveTo(0, -24, -36, -30); g.closePath(); }, false);
    for (let i = 0; i < 5; i++) kreis(-28 + i * 14, -36 - Math.sin((i / 4) * Math.PI) * 10, 2.6, '#ffd23f', false);
    for (const ax of [-12, 12]) { lw(4); g.beginPath(); g.moveTo(ax, -54); g.lineTo(ax * 1.2, -74); g.stroke(); auge(ax * 1.2, -78, 7, 8, false, '#2b1b14', 1); }
    lw(4); g.beginPath(); g.moveTo(-14, -88); g.lineTo(-4, -84); g.moveTo(14, -88); g.lineTo(4, -84); g.stroke();
    lw(3); g.beginPath(); g.moveTo(-8, -26); g.quadraticCurveTo(0, -30, 8, -26); g.stroke();
  }

  return { held, gegner, kugel, boss };
}
