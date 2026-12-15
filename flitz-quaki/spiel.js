// Flitz & Quaki – ein Level spielen. modus: solo · lokal2 (zu zweit an einem Gerät) · host · gast (online zu zweit).
// Spielleiter (solo/lokal2/host) rechnet Gegner, Boss und Boxen; der Gast rechnet nur seine eigene Figur.
import { levelBauen, THEMA_NAME, HOEHE, BOSS_NAME, powerZiehen } from './level.js?v=7';
import * as P from './physik.js?v=7';
import { zeichner } from './zeichnen.js?v=7';
import { HELDEN, heldVon } from './figuren.js?v=7';
const heldEmoji = (s) => (HELDEN.find((h) => h.id === heldVon(s)) || HELDEN[0]).emoji;

const $ = (id) => document.getElementById(id);
const ruetteln = (muster) => { try { if (tonAn) navigator.vibrate?.(muster); } catch { /* kein Vibrieren */ } };
const KNALL = ['POW!', 'BAM!', 'BOING!', 'ZACK!', 'WUMMS!'];
const POWER_TEXT = { beere: '🍓 SCHUTZ!', schuhe: '👟 DOPPELSPRUNG!', funken: '✨ FUNKEN!', leben: '💚 +1 LEBEN!', magnet: '🧲 MAGNET!', stern: '⭐ UNBESIEGBAR!', blitz: '⚡ TURBO!', ballon: '🎈 BALLON!' };
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// ---------- Ton & eigene Melodie ----------
let audio = null, musikAn = lies('fq-musik') !== 'aus', tonAn = lies('fq-ton') !== 'aus', musikTimer = null;
const ctx = () => (audio ??= new (window.AudioContext || window.webkitAudioContext)());
export function ton(art) {
  if (!tonAn) return;
  try {
    const a = ctx(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    const [v, b, d, typ] = { sprung: [330, 660, 0.14, 'square'], doppelsprung: [500, 900, 0.14, 'square'], muenze: [988, 1319, 0.12, 'square'], stampf: [220, 110, 0.14, 'triangle'],
      kiste: [180, 260, 0.1, 'square'], power: [400, 1200, 0.4, 'triangle'], autsch: [300, 90, 0.4, 'sawtooth'], funke: [800, 400, 0.1, 'sawtooth'], boss: [120, 60, 0.5, 'sawtooth'],
      ziel: [523, 1046, 0.6, 'triangle'], kanone: [90, 60, 0.15, 'square'], bumm: [80, 40, 0.3, 'sawtooth'], stampfwelle: [70, 25, 0.7, 'sawtooth'], leben: [660, 1320, 0.5, 'triangle'] }[art] || [440, 440, 0.1, 'sine'];
    o.type = typ; o.frequency.setValueAtTime(v, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
  } catch { /* kein Ton */ }
}
const MELODIE = [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12, 9, 7, 9, 11, 12, 11, 9, 7, 4, 7, 9, 4, 2, 4, 7, 4, 2, 0, 2, -1];
const BASS = [0, 0, 7, 7, 5, 5, 7, 7];
function musikStart(thema) {
  musikStop(); if (!musikAn) return;
  try {
    const a = ctx(), grund = { wiese: 60, wueste: 62, eis: 64, wald: 57, hoehle: 55, wolken: 65, burg: 53 }[thema] || 60;
    const hz = (n) => 440 * 2 ** ((n - 69) / 12);
    let schritt = 0, naechste = a.currentTime + 0.1; const achtel = 60 / 150 / 2;
    const spiel = (f, start, dauer, laut, typ) => { const o = a.createOscillator(), g = a.createGain(); o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(laut, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dauer); o.connect(g).connect(a.destination); o.start(start); o.stop(start + dauer + 0.02); };
    musikTimer = setInterval(() => {
      while (naechste < a.currentTime + 0.3) {
        const m = MELODIE[schritt % MELODIE.length];
        if (m >= 0) spiel(hz(grund + 12 + m), naechste, achtel * 0.9, 0.025, 'square');
        if (schritt % 2 === 0) spiel(hz(grund - 12 + BASS[(schritt / 2) % BASS.length]), naechste, achtel * 1.8, 0.04, 'triangle');
        naechste += achtel; schritt++;
      }
    }, 100);
  } catch { /* kein Ton */ }
}
function musikStop() { clearInterval(musikTimer); musikTimer = null; }
export function tonUmschalten(art) {
  if (art === 'musik') { musikAn = !musikAn; try { localStorage.setItem('fq-musik', musikAn ? 'an' : 'aus'); } catch { /* egal */ } return musikAn; }
  tonAn = !tonAn; try { localStorage.setItem('fq-ton', tonAn ? 'an' : 'aus'); } catch { /* egal */ } return tonAn;
}

// ---------- Ein Level ----------
export function spielStarten({ nr, modus, senden = () => {}, beiEnde, leben: startLeben = 5, helden = [] }) {
  const level = levelBauen(nr), w = P.welt(level), z = zeichner($('leinwand'));
  const zwei = modus !== 'solo';
  const spieler = [P.spielerNeu(0, level.start.x, level.start.y)];
  if (zwei) spieler.push(P.spielerNeu(1, level.start.x + 1.2, level.start.y));
  spieler.forEach((s, i) => { if (HELDEN.some((h) => h.id === helden[i])) s.held = helden[i]; });
  const testStart = new URLSearchParams(location.search).get('startx');   // Testhilfe: ?startx=boss oder Kachel-Nummer
  if (testStart) { const tx = testStart === 'boss' && level.arena ? level.arena + 2 : Number(testStart); if (tx > 0) spieler.forEach((s, i) => { s.x = Math.min(level.breite - 8, tx + i); s.y = 2; }); }
  const testPower = new URLSearchParams(location.search).get('power');   // Testhilfe: ?power=stern|magnet|blitz|ballon
  if (P.POWER_DAUER[testPower]) spieler.forEach((s) => { s[testPower] = 60; });
  const ichNr = modus === 'gast' ? 1 : 0, ich = spieler[ichNr];
  const lokal = modus === 'lokal2' ? [0, 1] : [ichNr];
  const leiter = modus !== 'gast';
  let leben = startLeben, camX = 0, camY = null, camBoden = null, zoom = null, laeuft = true, ende = false, letztes = performance.now(), takt = 0, wackeln = 0, checkpoint = false, gesamtMuenzen = 0, itemZaehler = 0;
  let punkte = 0, tode = 0;
  musikStart(level.thema);
  $('hudLevel').textContent = `Level ${nr} · ${THEMA_NAME[level.thema]}`;
  z.banner(nr === 1000 ? 'ENDKAMPF!' : level.boss ? `BOSS · LEVEL ${nr}` : `LEVEL ${nr}`, level.boss ? BOSS_NAME[level.boss.typ].replace(/ – .*/, '') : `${THEMA_NAME[level.thema]} · Los geht's!`);

  // ---------- Eingabe ----------
  const tasten = new Set(), neu = new Set();
  const runter = (e) => { if (!tasten.has(e.code)) neu.add(e.code); tasten.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); };
  const hoch = (e) => tasten.delete(e.code);
  window.addEventListener('keydown', runter); window.addEventListener('keyup', hoch);
  const touch = { 0: {}, 1: {} }, touchNeu = { 0: new Set(), 1: new Set() };
  const hochkant = () => matchMedia('(orientation: portrait)').matches;   // Spielseite ist dann um 90° gedreht
  for (const p of [0, 1]) for (const f of ['sprung', 'aktion']) {
    const el = $(`p${p + 1}${f[0].toUpperCase()}${f.slice(1)}`); if (!el) continue;
    const an = (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* egal */ } if (!touch[p][f]) touchNeu[p].add(f); touch[p][f] = true; el.classList.add('gedrueckt'); };
    const aus = (e) => { e.preventDefault(); touch[p][f] = false; el.classList.remove('gedrueckt'); };
    el.onpointerdown = an; el.onpointerup = aus; el.onpointercancel = aus;
  }
  // Laufen: Daumen auf das Steuerfeld legen und nach links/rechts wischen – ohne abzusetzen die Richtung wechseln
  for (const p of [0, 1]) {
    const pad = $(`p${p + 1}Pad`); if (!pad) continue;
    const knopf = pad.querySelector('i'); let fingerId = null;
    const setzen = (e) => {
      const r = pad.getBoundingClientRect(), quer = !hochkant(), breite = quer ? r.width : r.height;
      const dx = quer ? e.clientX - (r.left + r.width / 2) : e.clientY - (r.top + r.height / 2), tot = breite * 0.07;
      const l = dx < -tot, re = dx > tot;
      if (l && !touch[p].links) touchNeu[p].add('links'); if (re && !touch[p].rechts) touchNeu[p].add('rechts');
      touch[p].links = l; touch[p].rechts = re;
      pad.classList.toggle('links', l); pad.classList.toggle('rechts', re);
      knopf.style.transform = `translateX(${Math.max(-1, Math.min(1, dx / (breite * 0.3))) * breite * 0.3}px)`;
    };
    pad.onpointerdown = (e) => { e.preventDefault(); fingerId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch { /* egal */ } setzen(e); };
    pad.onpointermove = (e) => { if (e.pointerId === fingerId) setzen(e); };
    const los = (e) => { if (e.pointerId !== fingerId) return; fingerId = null; touch[p].links = touch[p].rechts = false; pad.classList.remove('links', 'rechts'); knopf.style.transform = ''; };
    pad.onpointerup = los; pad.onpointercancel = los;
  }
  $('touch2').classList.toggle('versteckt', modus !== 'lokal2');
  function eingabe(p) {
    const k1 = { links: ['KeyA'], rechts: ['KeyD'], sprung: ['KeyW', 'Space'], aktion: ['KeyF', 'KeyS'] };
    const k2 = { links: ['ArrowLeft'], rechts: ['ArrowRight'], sprung: ['ArrowUp'], aktion: ['Enter', 'ArrowDown', 'KeyL'] };
    const karte = modus === 'lokal2' ? (p === 0 ? k1 : k2) : { links: [...k1.links, ...k2.links], rechts: [...k1.rechts, ...k2.rechts], sprung: [...k1.sprung, ...k2.sprung], aktion: [...k1.aktion, ...k2.aktion] };
    const tp = modus === 'lokal2' ? p : 0;
    const halt = (f) => karte[f].some((c) => tasten.has(c)) || !!touch[tp][f];
    const gedrueckt = (f) => karte[f].some((c) => neu.has(c)) || touchNeu[tp].has(f);
    return { links: halt('links'), rechts: halt('rechts'), sprung: halt('sprung'), sprungNeu: gedrueckt('sprung'), aktionNeu: gedrueckt('aktion') };
  }

  // ---------- Spielregeln ----------
  function hud() {
    $('hudLeben').textContent = `❤️ ${Math.max(0, leben)}   🏅 ${punkte.toLocaleString('de-DE')}`;
    $('p1Aktion').classList.toggle('aus', !(modus === 'lokal2' ? spieler[0] : ich).funken); $('p2Aktion').classList.toggle('aus', !spieler[1]?.funken);
    $('hudMuenzen').textContent = spieler.map((s) => `${heldEmoji(s)} ${s.muenzen}`).join('  ·  ') + '  🪙';
    $('hudPower').textContent = [ich.schild && '🍓', ich.schuhe && '👟', ich.funken && '✨', ...P.ZEIT_POWER.filter((k) => ich[k] > 0).map((k) => `${{ stern: '⭐', magnet: '🧲', blitz: '⚡', ballon: '🎈' }[k]}${Math.ceil(ich[k])}`)].filter(Boolean).join(' ');
    const b = w.boss;
    $('bossLeiste').classList.toggle('versteckt', !b || !b.lebt || ich.x < level.arena - 4);
    if (b) { $('bossName').textContent = nr === 1000 ? '☠️ BARON BLECHBART – Endkampf!' : b.muede > 0 ? '😵 König Kloß ist erschöpft – spring drauf!' : BOSS_NAME[b.typ]; $('bossHp').style.width = `${(b.hp / b.maxHp) * 100}%`; }
  }
  const lebenDazu = () => { leben++; ton('leben'); z.funkeln(ich.x, ich.y, '#6dff8a', 16); if (modus === 'host') senden({ typ: 'leben', leben }); };
  function muenzeFuer(s) { s.muenzen++; gesamtMuenzen++; punkte += 10; ton('muenze'); if (gesamtMuenzen % 100 === 0 && leiter) lebenDazu(); }
  function itemAnwenden(s, art) {
    ton('power'); z.funkeln(s.x + 0.35, s.y, '#ff7ce8', 14); punkte += 100; ruetteln(20);
    if (lokal.includes(s.nr)) z.text(s.x + s.w / 2, s.y - 1.2, POWER_TEXT[art] || '+100', art === 'stern' ? '#ffe14d' : '#ffffff', 0.62);
    if (art === 'beere') s.schild = true; else if (art === 'schuhe') { s.schuhe = true; s.doppelBereit = true; } else if (art === 'funken') s.funken = true; else if (art === 'leben' && leiter) lebenDazu();
    else if (P.POWER_DAUER[art]) s[art] = P.POWER_DAUER[art];
  }
  function kisteOeffnen(tx, ty, von, inhalt = level.inhalt[`${tx},${ty}`]) {
    if (w.kacheln[ty]?.[tx] !== 'G') return;
    w.kacheln[ty][tx] = 'X'; ton('kiste'); z.funkeln(tx + 0.5, ty, '#ffd23f', 8);
    if (lokal.includes(von)) { punkte += 50; z.text(tx + 0.5, ty - 0.4, '+50', '#ffd23f', 0.5); }
    let item = null;
    if (inhalt === 'muenze') { if (spieler[von] && lokal.includes(von)) muenzeFuer(spieler[von]); }
    else { item = { id: `i${itemZaehler++}`, art: inhalt, x: tx + 0.1, y: ty - 0.9, vx: 2.2, vy: -6, w: 0.8, h: 0.8 }; w.items.push(item); }
    if (modus === 'host') senden({ typ: 'kiste', x: tx, y: ty, inhalt, von, item });
  }
  // Besiegte Gegner lassen manchmal ein Power-up fallen (nur der Spielleiter entscheidet, der Gast bekommt es geschickt)
  function abwurf(e) {
    if (!leiter || Math.random() > 0.15) return;
    const item = { id: `i${itemZaehler++}`, art: powerZiehen(), x: e.x, y: e.y - 0.6, vx: Math.random() < 0.5 ? -1.6 : 1.6, vy: -8, w: 0.8, h: 0.8 };
    w.items.push(item); if (modus === 'host') senden({ typ: 'drop', item });
  }
  function besiegen(e) { if (!e.lebt) return; e.lebt = false; if (!String(e.id).startsWith('k') && !String(e.id).startsWith('b')) abwurf(e); }
  function schaden(s) {
    if (s.stern > 0) return;
    const r = P.verletzen(s);
    if (r === 'schild') { ton('autsch'); wackeln = 0.15; ruetteln(40); }
    if (r === 'tot') sterben(s);
  }
  function sterben(s, schnell = false) {
    if (s.tot && s.respawn > 0 && s.gemeldet) return;
    s.tot = true; s.respawn = schnell ? 0.9 : 1.6; s.gemeldet = true; s.vy = -12; s.zurueck = schnell; ton('autsch'); wackeln = 0.3; tode++; ruetteln([40, 40, 90]);
    if (modus === 'gast') { senden({ typ: 'tod' }); return; }
    leben--; if (modus === 'host') senden({ typ: 'leben', leben });
    if (leben < 0) beenden('gameover');
  }
  function wiederbeleben(s) {
    // Stacheln, Lava, Absturz: zurück an die letzte sichere Stelle. Sonst zum Partner oder zum Checkpoint.
    const partner = spieler.find((o) => o !== s && !o.tot);
    const pos = s.zurueck && s.sicher ? s.sicher : partner ? { x: partner.x, y: partner.y - 1.2 } : s.sicher || (checkpoint ? level.checkpoint : level.start);
    Object.assign(s, { x: pos.x, y: pos.y, vx: 0, vy: 0, tot: false, gemeldet: false, unverwundbar: 2, zurueck: false });
    z.funkeln(s.x + s.w / 2, s.y + s.h / 2, '#7cf2ff', 16);
  }
  function beenden(status) {
    if (ende) return; ende = true; ton(status === 'geschafft' ? 'ziel' : 'autsch');
    // Sterne: ⭐ geschafft · ⭐ mindestens 60 % der Münzen im Level · ⭐ kein Leben verloren
    const anteil = level.muenzen.length ? w.muenzen.filter((m) => !m.da).length / level.muenzen.length : 1;
    const sterne = status === 'geschafft' ? 1 + (anteil >= 0.6 ? 1 : 0) + (tode === 0 ? 1 : 0) : 0;
    const daten = { status, nr, muenzen: spieler.map((s) => s.muenzen), helden: spieler.map(heldVon), leben: Math.max(0, leben), punkte, sterne, anteil: Math.round(anteil * 100) };
    if (modus === 'host') senden({ typ: 'ende', ...daten });
    setTimeout(() => { stoppen(); beiEnde(daten); }, status === 'geschafft' ? 1300 : 900);
  }

  // ---------- Schleife ----------
  function schritt(jetzt) {
    if (!laeuft) return;
    const roh = jetzt - letztes, dt = Math.min(1 / 30, roh / 1000); letztes = jetzt;
    if (roh > 0 && roh < 250) { messZeit += roh; if (++messBilder >= 90) { if (messZeit / messBilder > 23 && pr > prMin) { pr = Math.max(prMin, pr - 0.25); groesse(); } messBilder = 0; messZeit = 0; } }
    w.zeit += dt; wackeln = Math.max(0, wackeln - dt);
    P.plattformenSchritt(w);
    for (const i of lokal) {
      const s = spieler[i];
      if (s.tot) { s.respawn -= dt; s.y += s.vy * dt; s.vy += P.G * dt; if (s.respawn <= 0 && !ende && leben >= 0) wiederbeleben(s); continue; }
      const funkenVorher = w.funken.length;
      for (const ev of P.spielerSchritt(w, s, eingabe(i), dt)) {
        if (ev === 'sprung' || ev === 'doppelsprung') ton(ev);
        else if (ev === 'funke') { ton('funke'); if (modus === 'gast') { senden({ typ: 'funke', f: w.funken.slice(funkenVorher)[0] }); w.funken.length = funkenVorher; } }
        else if (ev === 'stachel' || ev === 'absturz') { s.schild = false; sterben(s, true); }
        else if (ev.startsWith('kiste:')) { const [tx, ty] = ev.slice(6).split(',').map(Number); if (leiter) kisteOeffnen(tx, ty, i); else senden({ typ: 'kiste', x: tx, y: ty }); }
      }
      if (s.tot) continue;
      if (s.amBoden) s.combo = 0;
      if (!checkpoint && s.x > level.checkpoint.x) { checkpoint = true; z.funkeln(s.x, s.y, '#7cf2ff', 20); }
      if (s.magnet > 0) for (const m of w.muenzen) {   // 🧲 Münzen in der Nähe fliegen zu dir
        const dx = s.x + s.w / 2 - m.x, dy = s.y + s.h / 2 - m.y;
        if (m.da && dx * dx + dy * dy < 22) { m.x += dx * Math.min(1, dt * 9); m.y += dy * Math.min(1, dt * 9); }
      }
      w.muenzen.forEach((m, mi) => { if (m.da && Math.abs(m.x - (s.x + s.w / 2)) < 0.6 && Math.abs(m.y - (s.y + s.h / 2)) < 0.8) { m.da = false; muenzeFuer(s); if (modus !== 'solo' && modus !== 'lokal2') senden({ typ: 'muenze', i: mi }); } });
      for (const it of [...w.items]) if (P.ueberlappt(s, it)) { w.items = w.items.filter((x) => x !== it); itemAnwenden(s, it.art); if (modus === 'host' || modus === 'gast') senden({ typ: 'item', id: it.id, art: it.art }); }
      for (const e of [...w.gegner, ...w.kugeln]) {
        if (!e.lebt || e.typ === 'kanone' || !P.ueberlappt(s, e)) continue;
        if (s.stern > 0) {   // ⭐ unbesiegbar: alles, was man berührt, fliegt weg
          punkte += 200; ton('stampf'); z.knall(e.x + 0.4, e.y + 0.2, 'WUSCH!'); z.funkeln(e.x + 0.4, e.y + 0.4, '#ffe14d', 12);
          if (leiter) besiegen(e); else senden({ typ: 'stampf', id: e.id, kugel: !w.gegner.includes(e) });
          continue;
        }
        if (P.STAMPFBAR.has(e.typ) && s.vy > 0 && s.y + s.h - e.y < 0.6) {
          s.vy = -P.STAMPF; ton('stampf'); z.funkeln(e.x + 0.4, e.y + 0.4, '#fff', 10); ruetteln(15);
          s.combo = (s.combo || 0) + 1; const plus = Math.min(3200, 100 * 2 ** (s.combo - 1)); punkte += plus;
          z.knall(e.x + 0.4, e.y + 0.2, KNALL[(s.combo - 1) % KNALL.length]); z.text(e.x + 0.4, e.y - 0.8, `+${plus}`, '#ffd23f', 0.55);
          if (s.combo >= 2) z.text(s.x + s.w / 2, s.y - 1.5, `${s.combo}× COMBO!`, '#7cf2ff', 0.75);
          if (leiter) besiegen(e); else senden({ typ: 'stampf', id: e.id, kugel: !w.gegner.includes(e) });
        } else schaden(s);
      }
      const b = w.boss;
      if (b?.lebt && P.ueberlappt(s, b)) {
        if (s.vy > 0 && s.y + s.h - b.y < 0.9) {
          s.vy = -P.STAMPF * 1.15; wackeln = 0.35; ton('boss'); ruetteln(30);
          const traf = leiter ? P.bossTreffer(w) : (senden({ typ: 'bosstreffer' }), b.schutz <= 0);
          if (traf) { punkte += 1000; z.knall(b.x + b.w / 2, b.y + 0.3, 'BUMM!'); z.text(b.x + b.w / 2, b.y - 0.8, '+1000', '#ffd23f', 0.7); }
        }
        else schaden(s);   // mit ⭐ macht der Boss nichts (schaden() prüft das)
      }
      const zl = level.ziel;
      if (w.zielOffen && Math.abs(s.x + s.w / 2 - (zl.x + 0.5)) < 0.9 && s.y + s.h > zl.y && s.y < zl.y + 2.2) { if (leiter) beenden('geschafft'); else senden({ typ: 'ziel' }); }
    }
    // Items fallen und rutschen (auf allen Geräten gleich)
    for (const it of w.items) { if (it.schwebt) continue; it.vy = Math.min(P.MAX_FALL, it.vy + P.G * dt); const r = P.bewegen(w, it, dt); if (r.wand) it.vx = -it.vx; }
    w.items = w.items.filter((it) => it.y < 16);
    if (leiter) {
      P.gegnerSchritt(w, spieler, dt); P.funkenSchritt(w, dt);
      for (const f of w.funken) {
        for (const e of w.gegner) if (e.lebt && e.typ !== 'kanone' && P.ueberlappt(f, e)) { besiegen(e); f.leben = 0; ton('stampf'); z.funkeln(e.x + 0.4, e.y + 0.4, '#ffb03b', 10); if (lokal.includes(f.von)) { punkte += 100; z.knall(e.x + 0.4, e.y + 0.2, 'ZAP!'); } }
        if (w.boss?.lebt && f.leben > 0 && P.ueberlappt(f, w.boss)) { f.leben = 0; if (++w.boss.funkenTreffer % 3 === 0) { P.bossTreffer(w); ton('boss'); } }
      }
      for (const ev of w.ereignisse.splice(0)) { ton(ev); if (ev === 'bumm') wackeln = 0.12; if (ev === 'stampfwelle') wackeln = 0.6; }
      if (w.boss && !w.boss.lebt && !w.bossGefeiert) { w.bossGefeiert = true; wackeln = 0.8; z.funkeln(w.boss.x + 1, w.boss.y + 1, '#ffd23f', 50, 12); ton('ziel'); punkte += 5000; z.text(w.boss.x + w.boss.w / 2, w.boss.y, 'BOSS BESIEGT!', '#ffd23f', 1); ruetteln([60, 40, 120]); }
      takt += dt;
      if (modus === 'host' && takt > 1 / 15) {
        takt = 0;
        senden({ typ: 'welt', p: kurz(spieler[0]), g: w.gegner.map((e) => [e.x, e.y, e.lebt ? 1 : 0, e.vx]), k: w.kugeln.map((k) => ({ id: k.id, typ: k.typ, x: k.x, y: k.y, w: k.w, h: k.h })),
          f: w.funken.map((f) => [f.x, f.y]), b: w.boss && { x: w.boss.x, y: w.boss.y, h: w.boss.h, hp: w.boss.hp, lebt: w.boss.lebt, schutz: w.boss.schutz, wut: w.boss.wut, muede: w.boss.muede }, offen: w.zielOffen, leben });
      }
    } else {
      takt += dt;
      if (takt > 1 / 20) { takt = 0; senden({ typ: 'p', s: kurz(ich) }); }
    }
    // Kamera: allein/online folgt sie mir, zu zweit an einem Gerät beiden (keiner darf aus dem Bild)
    // Nah dran wie bei großen Jump-'n'-Runs: ca. 9,6 Kachelreihen sichtbar (zu zweit etwas mehr), Kamera folgt auch nach oben
    const c = $('leinwand'), lebende = spieler.filter((s, i) => lokal.includes(i) && !s.tot);
    // im Bosskampf weiter rauszoomen, damit der ganze Boss zu sehen ist
    const bossNah = w.boss?.lebt && level.arena != null && lebende.some((s) => s.x > level.arena - 3);
    const zielZeilen = bossNah ? 12.5 : modus === 'lokal2' ? 10 : 8;
    zoom = zoom === null ? zielZeilen : zoom + (zielZeilen - zoom) * Math.min(1, dt * 2);
    const T = Math.max(c.height / HOEHE, Math.min(c.height / zoom, c.width / (zoom * 0.95))), sicht = c.width / T, hoch = c.height / T;
    const mitte = lebende.length ? lebende.reduce((a, s) => a + s.x, 0) / lebende.length : ich.x;
    const fuesse = lebende.length ? lebende.reduce((a, s) => a + s.y + s.h, 0) / lebende.length : ich.y + ich.h;
    const zielX = Math.max(0, Math.min(level.breite - sicht, mitte - sicht * 0.42));
    // Kamera-Höhe richtet sich nach dem Boden, auf dem man zuletzt stand – bei normalen Sprüngen bleibt sie ruhig
    if (camBoden === null || lebende.some((s) => s.amBoden)) camBoden = fuesse;
    let zielY = camBoden - hoch * 0.64;   // Boden etwas höher, damit das Steuerfeld die Füße nicht verdeckt
    if (lebende.length) {
      const oben = Math.min(...lebende.map((s) => s.y)), unten = Math.max(...lebende.map((s) => s.y + s.h));
      if (oben - 1.3 < zielY) zielY = oben - 1.3;
      if (unten + 0.6 > zielY + hoch) zielY = unten + 0.6 - hoch;
    }
    zielY = Math.max(0, Math.min(HOEHE - hoch, zielY));
    camX += (zielX - camX) * Math.min(1, dt * 6);
    camY = camY === null ? zielY : camY + (zielY - camY) * Math.min(1, dt * 4);
    if (modus === 'lokal2') for (const s of spieler) if (!s.tot) s.x = Math.max(camX + 0.2, Math.min(camX + sicht - s.w - 0.2, s.x));
    neu.clear(); touchNeu[0].clear(); touchNeu[1].clear();
    hud();
    z.zeichnen(w, spieler, { x: camX, y: camY, T }, ich, dt, wackeln);
    requestAnimationFrame(schritt);
  }
  const kurz = (s) => ({ held: heldVon(s), x: +s.x.toFixed(3), y: +s.y.toFixed(3), vx: +s.vx.toFixed(2), vy: +s.vy.toFixed(2), blick: s.blick, tot: s.tot, schild: s.schild, schuhe: s.schuhe, funken: s.funken, amBoden: s.amBoden, lauf: +s.lauf.toFixed(2), muenzen: s.muenzen, unverwundbar: s.unverwundbar, stern: +s.stern.toFixed(1), magnet: +s.magnet.toFixed(1), blitz: +s.blitz.toFixed(1), ballon: +s.ballon.toFixed(1) });
  // Startet mit höchstens 1,5-facher Auflösung; ist das Handy zu langsam, wird sie schrittweise gesenkt
  const prMin = Math.min(1, window.devicePixelRatio || 1);
  let pr = Math.min(window.devicePixelRatio || 1, 1.5), messBilder = 0, messZeit = 0;
  function groesse() { const c = $('leinwand'); c.width = Math.floor(c.clientWidth * pr); c.height = Math.floor(c.clientHeight * pr); }
  groesse(); window.addEventListener('resize', groesse);
  requestAnimationFrame((t) => { letztes = t; schritt(t); });

  function stoppen() { laeuft = false; musikStop(); window.removeEventListener('keydown', runter); window.removeEventListener('keyup', hoch); window.removeEventListener('resize', groesse); }

  return {
    stoppen,
    empfangen(d) {
      if (!d || typeof d !== 'object' || ende) return;
      const andere = spieler[ichNr === 0 ? 1 : 0];
      if (d.typ === 'p' && modus === 'host' && andere) Object.assign(andere, d.s);
      else if (d.typ === 'welt' && modus === 'gast') {
        Object.assign(spieler[0], d.p);
        d.g.forEach(([x, y, lebt, vx], i) => { const e = w.gegner[i]; if (e) { e.x += (x - e.x) * 0.5; e.y += (y - e.y) * 0.5; e.lebt = !!lebt; e.vx = vx; } });
        w.kugeln = d.k.map((k) => ({ ...k, lebt: true })); w.funken = d.f.map(([x, y]) => ({ x, y, w: 0.4, h: 0.4 }));
        if (w.boss && d.b) Object.assign(w.boss, d.b);
        w.zielOffen = d.offen; leben = d.leben;
      } else if (d.typ === 'kiste') {
        if (modus === 'host') kisteOeffnen(d.x, d.y, 1);
        else { if (w.kacheln[d.y]?.[d.x] === 'G') { w.kacheln[d.y][d.x] = 'X'; ton('kiste'); } if (d.inhalt === 'muenze' && d.von === 1) muenzeFuer(ich); if (d.item) w.items.push({ ...d.item }); }
      } else if (d.typ === 'muenze') { const m = w.muenzen[d.i]; if (m?.da) { m.da = false; if (andere) { andere.muenzen++; gesamtMuenzen++; if (leiter && gesamtMuenzen % 100 === 0) lebenDazu(); } } }
      else if (d.typ === 'item') { const vorher = w.items.length; w.items = w.items.filter((i) => i.id !== d.id); if (leiter && vorher !== w.items.length && d.art === 'leben') lebenDazu(); }
      else if (d.typ === 'stampf' && leiter) { const e = d.kugel ? w.kugeln.find((k) => k.id === d.id) : w.gegner[d.id]; if (e) besiegen(e); }
      else if (d.typ === 'drop' && modus === 'gast' && d.item && typeof d.item === 'object') w.items.push({ ...d.item });
      else if (d.typ === 'bosstreffer' && leiter) { if (P.bossTreffer(w)) { ton('boss'); wackeln = 0.35; } }
      else if (d.typ === 'funke' && leiter && d.f) w.funken.push({ ...d.f });
      else if (d.typ === 'tod' && leiter) { leben--; tode++; senden({ typ: 'leben', leben }); if (leben < 0) beenden('gameover'); }
      else if (d.typ === 'ziel' && leiter && w.zielOffen) beenden('geschafft');
      else if (d.typ === 'leben' && modus === 'gast') leben = d.leben;
      else if (d.typ === 'ende' && modus === 'gast') { ende = true; ton(d.status === 'geschafft' ? 'ziel' : 'autsch'); setTimeout(() => { stoppen(); beiEnde({ ...d, punkte }); }, 1300); }
    },
  };
}
