// Kiez-Kart – ein Rennen: Spielschleife, Steuerung, HUD, Items, Bots und Abgleich übers Netz.
// rolle: 'solo' (gegen Bots), 'host' (Online-Gastgeber, rechnet auch die Bots), 'gast' (rechnet nur das eigene Kart).
import * as P from './physik.js?v=5';
import { ITEMS } from './strecken.js?v=5';
import { weltBauen } from './welt.js?v=5';
import { ton, musikStart, musikStop, musikTempo, motorStart, motorSetzen, motorStop, umschalten, istAn } from './klang.js?v=5';

const $ = (id) => document.getElementById(id);
const autopilot = new URLSearchParams(location.search).has('autopilot');   // Testhilfe: eigenes Kart fährt allein
const kompakt = (k) => ({ id: k.id, x: +k.x.toFixed(2), z: +k.z.toFixed(2), w: +k.w.toFixed(3), v: +k.v.toFixed(1), d: k.drift, l: k.ladung > 1.6 ? 2 : k.ladung > 0.75 ? 1 : 0,
  t: k.turbo > 0 ? 1 : 0, s: k.dreh > 0 ? 1 : 0, b: k.blase > 0 ? 1 : 0, r: k.runde, i: k.idx, f: k.fertig ? 1 : 0, zt: k.zeit, h: +(k.h || 0).toFixed(2), tk: k.trickZeit > 0 ? 1 : 0 });
const EMOJIS = Object.values(ITEMS).map((i) => i.emoji);

export function rennenStarten({ strecke, karts, meineId, rolle, senden = () => {}, beiEnde, musikNr = 0, titel = '' }) {
  const welt = weltBauen($('leinwand'), strecke);
  const ich = karts.find((k) => k.id === meineId);
  const lokal = (k) => k === ich || (rolle !== 'gast' && k.bot);   // diese Karts rechne ich selbst
  const boxen = P.boxenBauen(strecke), muenzen = P.muenzenBauen(strecke);
  const ruetteln = (ms) => { try { navigator.vibrate?.(ms); } catch { /* geht nicht überall */ } };
  let objekte = [], zaehler = 0, uhr = -3, laeuft = true, letztes = performance.now(), sendeTakt = 0, erstesZiel = null, ergebnisDa = false;
  let startDruck = null, roulette = 0, letzterPlatz = 0, platzPop = 0;
  const weg = new Set();
  karts.forEach((k) => { k.ziel = null; });
  welt.kameraSetzen(ich);
  $('countdown').textContent = '3'; ton('zaehl');
  musikStart(musikNr); motorStart();
  $('tonKnopf').textContent = istAn('ton') ? '🔊' : '🔇'; $('musikKnopf').textContent = istAn('musik') ? '🎵' : '🎵̸';
  $('tonKnopf').onclick = () => { const an = umschalten('ton'); $('tonKnopf').textContent = an ? '🔊' : '🔇'; if (an) motorStart(); };
  $('musikKnopf').onclick = () => { const an = umschalten('musik'); $('musikKnopf').textContent = an ? '🎵' : '🎵̸'; if (an) musikStart(musikNr); };
  $('startTipp').classList.remove('versteckt');

  // ---------- Steuerung ----------
  const taste = { links: false, rechts: false, drift: false };
  let itemWunsch = false;
  const halten = (id, feld) => {
    const el = $(id);
    const an = (e) => { e.preventDefault(); taste[feld] = true; el.classList.add('gedrueckt'); };
    const aus = (e) => { e.preventDefault(); taste[feld] = false; el.classList.remove('gedrueckt'); };
    el.onpointerdown = an; el.onpointerup = aus; el.onpointercancel = aus; el.onpointerleave = aus;
  };
  halten('driftKnopf', 'drift');
  // Lenk-Stick wie bei Handy-Spielen: Daumen links irgendwo hinlegen und seitlich wischen = stufenlos lenken
  let lenkTouch = null, lenkId = null, lenkStart = 0;
  const zone = $('lenkZone'), basis = $('lenkBasis'), knopf = $('lenkKnopf');
  const hochkant = () => matchMedia('(orientation: portrait)').matches;   // Spielseite ist dann um 90° gedreht
  const punkt = (e) => { const r = zone.getBoundingClientRect(); return hochkant() ? { x: e.clientY - r.top, y: r.right - e.clientX } : { x: e.clientX - r.left, y: e.clientY - r.top }; };
  zone.onpointerdown = (e) => {
    e.preventDefault(); if (lenkId !== null) return;
    lenkId = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch { /* egal */ }
    const p = punkt(e); lenkStart = p.x; lenkTouch = 0;
    basis.style.left = `${p.x}px`; basis.style.top = `${p.y}px`; knopf.style.transform = 'translate(-50%, -50%)'; basis.classList.add('da');
  };
  zone.onpointermove = (e) => {
    if (e.pointerId !== lenkId) return;
    const dx = punkt(e).x - lenkStart; lenkTouch = Math.max(-1, Math.min(1, dx / 55));
    knopf.style.transform = `translate(calc(-50% + ${lenkTouch * 42}px), -50%)`;
  };
  const lenkAus = (e) => { if (e.pointerId !== lenkId) return; lenkId = null; lenkTouch = null; basis.classList.remove('da'); };
  zone.onpointerup = lenkAus; zone.onpointercancel = lenkAus;
  $('itemKnopf').onpointerdown = (e) => { e.preventDefault(); itemWunsch = true; };
  const tasten = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift' };
  const runter = (e) => { if (tasten[e.code]) { taste[tasten[e.code]] = true; e.preventDefault(); } if (['KeyE', 'ArrowUp', 'Enter', 'KeyW'].includes(e.code)) itemWunsch = true; };
  const hoch = (e) => { if (tasten[e.code]) taste[tasten[e.code]] = false; };
  window.addEventListener('keydown', runter); window.addEventListener('keyup', hoch);

  // ---------- Minimap ----------
  const karte = $('minimap'), kg = karte.getContext('2d');
  const xs = strecke.punkte.map((q) => q.x), zs = strecke.punkte.map((q) => q.z);
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const massstab = Math.min((karte.width - 16) / (maxX - minX), (karte.height - 16) / (maxZ - minZ));
  const kx = (x) => karte.width - 8 - (x - minX) * massstab, kz = (z) => karte.height - 8 - (z - minZ) * massstab;
  function minimap() {
    kg.clearRect(0, 0, karte.width, karte.height);
    kg.strokeStyle = 'rgba(255,255,255,.75)'; kg.lineWidth = 5; kg.lineJoin = 'round'; kg.beginPath();
    strecke.punkte.forEach((q, i) => (i ? kg.lineTo(kx(q.x), kz(q.z)) : kg.moveTo(kx(q.x), kz(q.z)))); kg.closePath(); kg.stroke();
    for (const k of karts) { kg.fillStyle = `#${k.farbe.toString(16).padStart(6, '0')}`; kg.beginPath(); kg.arc(kx(k.x), kz(k.z), k === ich ? 6 : 4, 0, 7); kg.fill(); if (k === ich) { kg.strokeStyle = '#fff'; kg.lineWidth = 2; kg.stroke(); } }
  }

  // ---------- Meldungen ----------
  let meldungBis = 0;
  const meldung = (t, s = 1.2) => { $('meldung').textContent = t; $('meldung').classList.add('da'); meldungBis = performance.now() + s * 1000; };
  const zeitText = (s) => (s == null || s < 0 ? '0:00.0' : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`);

  // ---------- Objekte (Öl, Wasserbomben) ----------
  function objektNeu(o, von) {
    const neu = { ...o, oid: `${von}-${zaehler++}`, von, alter: 0 };
    objekte.push(neu); senden({ typ: 'objekt', o: neu });
  }
  function objektWeg(oid, weiterSagen = true) {
    const vorher = objekte.length; objekte = objekte.filter((o) => o.oid !== oid);
    if (weiterSagen && objekte.length !== vorher) senden({ typ: 'weg', oid });
  }
  function itemEinsetzen(k) {
    const r = P.itemBenutzen(k, karts); if (!r) return;
    if (k === ich) { ton({ turbo: 'turbo', welle: 'welle', wirbel: 'wirbel', blase: 'schutz' }[r.art] || 'item'); if (r.art === 'turbo') welt.wackeln(0.25); }
    if (!['turbo', 'blase'].includes(r.art)) objektNeu(r, k.id);
  }

  // ---------- Ende ----------
  function ergebnisListe() { return P.rangliste(karts).map((k) => ({ id: k.id, name: k.name, avatar: k.avatar, farbe: k.farbe, bot: k.bot, fertig: k.fertig, zeit: k.zeit })); }
  function endePruefen() {
    if (ergebnisDa || rolle === 'gast') return;
    const menschen = karts.filter((k) => !k.bot && !weg.has(k.id));
    const alleFertig = karts.every((k) => k.fertig || weg.has(k.id));
    const menschenFertig = menschen.every((k) => k.fertig);
    if (menschen.some((k) => k.fertig) && erstesZiel === null) erstesZiel = uhr;
    if (alleFertig || (menschenFertig && uhr - erstesZiel > 4) || (erstesZiel !== null && uhr - erstesZiel > 25)) {
      ergebnisDa = true; const liste = ergebnisListe(); senden({ typ: 'ergebnis', liste }); setTimeout(() => beiEnde(liste), 1200);
    }
  }

  // ---------- Schleife ----------
  function schritt(jetzt) {
    if (!laeuft) return;
    const dt = Math.min(0.05, (jetzt - letztes) / 1000); letztes = jetzt;
    const vorher = uhr; uhr += dt;
    if (uhr < 0) {
      const z = Math.ceil(-uhr);
      if (Math.ceil(-vorher) !== z) { $('countdown').textContent = z; ton('zaehl'); }
      if (taste.drift && startDruck === null) startDruck = uhr; else if (!taste.drift) startDruck = null;
    } else {
      if (vorher < 0) {
        $('countdown').textContent = 'LOS!'; ton('los'); setTimeout(() => { $('countdown').textContent = ''; }, 700); $('startTipp').classList.add('versteckt');
        // Raketenstart: Drift-Taste in der letzten Sekunde vor „LOS“ drücken und halten
        if (startDruck !== null && startDruck > -1.3) { ich.turbo = 1.4; meldung('🚀 RAKETENSTART!', 1.2); ton('start'); welt.wackeln(0.5); }
        else if (startDruck !== null) meldung('😅 Zu früh gedrückt!', 1);
        for (const k of karts) if (k.bot && lokal(k) && Math.random() < k.staerke * 0.7) k.turbo = 1.1;
      }
      const rang = P.rangliste(karts);
      if (rolle !== 'gast') P.gummiband(karts);
      roulette = Math.max(0, roulette - dt);
      for (const k of karts) {
        if (!lokal(k)) continue;
        const eingabe = k.bot || (k === ich && autopilot) ? P.botEingabe(k, strecke, karts) : { lenk: lenkTouch ?? (taste.rechts ? 1 : 0) - (taste.links ? 1 : 0), drift: taste.drift };
        const ereignisse = P.kartSchritt(k, eingabe, dt, strecke, uhr);
        P.schubsen(k, karts);
        const neu = P.boxenPruefen(k, boxen, uhr, rang.indexOf(k), karts.length);
        if (P.muenzenPruefen(k, muenzen, uhr) && k === ich) { ton('muenze'); $('muenzAnzeige').classList.remove('pop'); void $('muenzAnzeige').offsetWidth; $('muenzAnzeige').classList.add('pop'); }
        if (k === ich) {
          if (neu) { roulette = 0.9; setTimeout(() => { if (ich.item === neu) { ton('item'); meldung(`${ITEMS[neu].emoji} ${ITEMS[neu].name}!`, 0.9); } }, 900); }
          if (ereignisse.includes('sprung')) ton('sprung');
          if (ereignisse.includes('trick')) { ton('trick'); meldung('🤸 TRICK!', 0.6); }
          if (ereignisse.includes('trickturbo')) { ton('turbo'); welt.wackeln(0.3); }
          if (ereignisse.includes('landung')) { ton('landung'); welt.wackeln(0.35); }
          if (ereignisse.includes('boostfeld')) { ton('boost'); welt.wackeln(0.2); ruetteln(20); }
          if (ereignisse.includes('miniturbo')) { meldung('🔥 Mini-Turbo!', 0.8); ton('turbo'); }
          if (ereignisse.includes('superturbo')) { meldung('💙 Super-Turbo!', 0.9); ton('turbo'); }
          if (ereignisse.includes('runde') && k.runde === P.RUNDEN) { meldung('🏁 Letzte Runde!', 1.6); ton('runde'); musikTempo(1.15); }
          else if (ereignisse.includes('runde') && k.runde > 1 && k.runde <= P.RUNDEN) { meldung(`Runde ${k.runde}/${P.RUNDEN}`, 1.2); ton('runde'); }
          if (ereignisse.includes('ziel')) { meldung(`🏁 Ziel! Platz ${P.rangliste(karts).indexOf(k) + 1}`, 4); ton('los'); if (rolle === 'gast') senden({ typ: 'ziel', id: k.id, zeit: k.zeit }); }
          if (itemWunsch && roulette <= 0) itemEinsetzen(k);
        } else if (eingabe.item) itemEinsetzen(k);
        if (k === ich && autopilot && eingabe.item) itemEinsetzen(k);
      }
      itemWunsch = false;
      // Objekte bewegen und Treffer prüfen (nur gegen Karts, die ich selbst rechne)
      objekte = objekte.filter((o) => { o.alter += dt; return P.objektSchritt(o, dt, strecke, karts); });
      for (const o of [...objekte]) {
        for (const k of karts) {
          if (!lokal(k) || (o.von === k.id && (o.alter < 0.6 || o.art === 'welle')) || !P.trifft(o, k)) continue;
          if (o.art === 'welle') { o.getroffen ??= []; if (o.getroffen.includes(k.id)) continue; o.getroffen.push(k.id); }
          const gedreht = P.drehen(k);
          if (gedreht) welt.explosion(k.x, k.z, o.art === 'oel' ? 0x444444 : o.art === 'bombe' ? 0x3aa0ff : 0xffd23f, 14);
          if (k === ich) {
            meldung(gedreht ? { oel: '🛢️ Ausgerutscht!', bombe: '💦 Getroffen!', wirbel: '🌪️ Vom Wirbelsturm erwischt!', welle: '💥 Schockwelle!' }[o.art] : '🫧 Blase hat geschützt!', 1.2);
            ton(gedreht ? 'treffer' : 'schutz'); if (gedreht) { welt.wackeln(0.9); ruetteln(120); }
          }
          if (o.art !== 'welle') { objektWeg(o.oid); break; }
        }
      }
      // fremde Karts weich zum gemeldeten Stand ziehen
      for (const k of karts) {
        if (lokal(k) || !k.ziel) continue;
        const z = k.ziel, f = Math.min(1, dt * 12);
        if (Math.hypot(z.x - k.x, z.z - k.z) > 25) { k.x = z.x; k.z = z.z; } else { k.x += (z.x - k.x) * f; k.z += (z.z - k.z) * f; }
        let dw = z.w - k.w; dw = Math.atan2(Math.sin(dw), Math.cos(dw)); k.w += dw * f;
        Object.assign(k, { v: z.v, drift: z.d, ladung: [0, 1, 2][z.l] || 0, turbo: z.t, dreh: z.s, blase: z.b, runde: z.r, idx: z.i, h: z.h || 0, trickZeit: z.tk ? Math.max(k.trickZeit || 0, 0.01) : 0 });
        if (rolle !== 'host') Object.assign(k, { fertig: !!z.f, zeit: z.zt });
        else if (z.f && !k.fertig) Object.assign(k, { fertig: true, zeit: z.zt });
      }
      boxen.forEach((b) => { b.sichtbar = uhr >= b.wiederDa; });
      muenzen.forEach((m) => { m.sichtbar = uhr >= m.wiederDa; });
      sendeTakt += dt;
      if (sendeTakt > 1 / 15) {
        sendeTakt = 0;
        if (rolle === 'host') senden({ typ: 'zustand', karts: karts.map(kompakt) });
        else if (rolle === 'gast') senden({ typ: 'kart', k: kompakt(ich) });
      }
      endePruefen();
    }
    // HUD
    const rang = P.rangliste(karts), platz = rang.indexOf(ich) + 1;
    if (platz !== letzterPlatz) { if (letzterPlatz && uhr > 0) { $('platz').classList.remove('pop'); void $('platz').offsetWidth; $('platz').classList.add('pop'); } letzterPlatz = platz; }
    $('platz').innerHTML = `${platz}.<small>/${karts.length}</small>`;
    $('tacho').innerHTML = `${Math.round(ich.v * 4.2)}<small> km/h</small>`; $('tacho').style.visibility = uhr < 0 ? 'hidden' : '';
    $('falsch').classList.toggle('versteckt', !(ich.falsch > 1.2));
    tempoLinien(ich.turbo > 0 ? 1 : 0, dt);
    motorSetzen(uhr < 0 ? (taste.drift ? 22 : 4) : ich.v, ich.turbo > 0, (ich.h || 0) > 0);
    $('runde').textContent = `Runde ${Math.min(Math.max(ich.runde, 1), P.RUNDEN)}/${P.RUNDEN}`;
    $('zeitAnzeige').textContent = zeitText(ich.fertig ? ich.zeit : uhr);
    $('itemKnopf').textContent = roulette > 0 ? EMOJIS[Math.floor(performance.now() / 70) % EMOJIS.length] : ich.item ? ITEMS[ich.item].emoji : '–';
    if (roulette > 0 && Math.floor(performance.now() / 70) !== Math.floor((performance.now() - dt * 1000) / 70)) ton('roulette');
    $('itemKnopf').classList.toggle('voll', !!ich.item);
    $('driftKnopf').classList.toggle('lade1', ich.ladung > 0.75 && ich.ladung <= 1.6);
    $('driftKnopf').classList.toggle('lade2', ich.ladung > 1.6);
    if (performance.now() > meldungBis) $('meldung').classList.remove('da');
    minimap();
    $('muenzAnzeige').textContent = `🪙 ${ich.muenzen || 0}/${P.MUENZ_MAX}`;
    welt.aktualisieren(karts, objekte, boxen, ich, dt, muenzen);
    welt.render();
    requestAnimationFrame(schritt);
  }
  // Tempolinien bei Turbo (2D über dem 3D-Bild)
  const linien = $('tempoLinien'), lg = linien.getContext('2d'); let linienStaerke = 0;
  function tempoLinien(ziel, dt) {
    linienStaerke += (ziel - linienStaerke) * Math.min(1, dt * 6);
    const w = (linien.width = linien.clientWidth), h = (linien.height = linien.clientHeight);
    if (linienStaerke < 0.05) return;
    lg.strokeStyle = `rgba(255,255,255,${0.35 * linienStaerke})`; lg.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const wink = Math.random() * Math.PI * 2, r1 = Math.max(w, h) * (0.28 + Math.random() * 0.2), r2 = r1 + 60 + Math.random() * 120;
      lg.beginPath(); lg.moveTo(w / 2 + Math.cos(wink) * r1, h / 2 + Math.sin(wink) * r1); lg.lineTo(w / 2 + Math.cos(wink) * r2, h / 2 + Math.sin(wink) * r2); lg.stroke();
    }
  }
  $('aufgeben').onclick = () => { if (rolle === 'gast' || confirm('Rennen wirklich verlassen?')) { laeuft = false; aufhoeren(); beiEnde(null); } };
  function aufhoeren() { musikStop(); motorStop(); window.removeEventListener('keydown', runter); window.removeEventListener('keyup', hoch); }
  if (autopilot) window.kkTest = { karts, ich, strecke, seite: () => P.naechster(strecke, ich.x, ich.z, ich.idx).seite };
  if (titel) meldung(titel, 2.6);
  requestAnimationFrame((t) => { letztes = t; schritt(t); });

  return {
    empfangen(d) {
      if (!d || typeof d !== 'object') return;
      if (d.typ === 'zustand' && rolle === 'gast') {
        for (const z of d.karts || []) { const k = karts.find((x) => x.id === z.id); if (k && k !== ich) k.ziel = z; }
      } else if (d.typ === 'kart' && rolle === 'host') {
        const k = karts.find((x) => x.id === d.k?.id); if (k && !k.bot && k !== ich) k.ziel = d.k;
      } else if (d.typ === 'objekt' && d.o && !objekte.some((o) => o.oid === d.o.oid)) {
        objekte.push({ ...d.o, alter: 0 }); if (rolle === 'host') senden(d);
      } else if (d.typ === 'weg') { objektWeg(d.oid, false); if (rolle === 'host') senden(d); }
      else if (d.typ === 'ziel' && rolle === 'host') { const k = karts.find((x) => x.id === d.id); if (k && !k.fertig) Object.assign(k, { fertig: true, zeit: d.zeit }); }
      else if (d.typ === 'ergebnis' && rolle === 'gast' && !ergebnisDa) { ergebnisDa = true; setTimeout(() => beiEnde(d.liste), 1200); }
    },
    wegMarkieren(id) { weg.add(id); },
    stoppen() { laeuft = false; aufhoeren(); welt.entsorgen(); },
  };
}
