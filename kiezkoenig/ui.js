// Kiezkönig – Oberfläche: Neon-Brett, hüpfende Figuren, rollende Würfel, Kauf-Karte, Computer-Takt und Online-Spiel
// (PeerJS, direkt von Handy zu Handy, ohne Server/Anmeldung). Der Gastgeber rechnet, Gäste schicken nur Aktionen.
// ?v= bei jeder Änderung an kiezkoenig/ erhöhen (index.html, ui.js, spiel.js) - sonst mischt der Browser alte und neue Dateien
import { FELDER, GRUPPEN, MIET_FAKTOR } from './daten.js?v=7';
import * as S from './spiel.js?v=7';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AVATAR = ['🦊', '🐼', '🐸', '🐯'];
const ICON = { start: '🏁', funkloch: '📵', park: '🌳', kontrolle: '🚨', karte: '🎡', steuer: '💸', linie: '🚋', werk: '⚡' };
const AUGEN = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const speicher = { lesen(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, schreiben(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } } };

let st = null, modus = 'lokal', ich = null, takt = null, letzterLog = null;
let peer = null, verbindungen = [], gastConn = null, plaetze = [];
const angezeigt = [], laeuft = [];
const avatar = (i, farbe) => `<span class="avatar" style="background:${farbe}">${AVATAR[i]}</span>`;

// ---------- Startseite ----------
const lokalePlaetze = [{ name: 'Spieler 1', mensch: true }, { name: 'Spieler 2', mensch: true }, { name: 'Computer 1', mensch: false }, { name: 'Computer 2', mensch: false }];
$('lokalePlaetze').innerHTML = lokalePlaetze.map((p, i) => `<div class="zeile">${avatar(i, S.FARBEN[i])}
  <input type="text" value="${esc(p.name)}" maxlength="14">
  <select><option value="m"${p.mensch ? ' selected' : ''}>Mensch</option><option value="c"${p.mensch ? '' : ' selected'}>Computer</option>${i > 1 ? '<option value="x">frei</option>' : ''}</select></div>`).join('');
if (speicher.lesen('kiezkoenig-spiel')?.sieger === null) $('weiter').classList.remove('versteckt');
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('raumCode').value = einladung.toUpperCase(); $('onlineStatus').textContent = 'Du wurdest eingeladen – Name eingeben und „Beitreten“ tippen.'; }
$('meinName').value = speicher.lesen('kiezkoenig-name') || '';

$('lokalStart').onclick = () => {
  const namen = [], bots = [];
  document.querySelectorAll('#lokalePlaetze .zeile').forEach((z, i) => {
    const art = z.querySelector('select').value;
    if (art === 'x') return;
    namen.push(z.querySelector('input').value.trim() || `Spieler ${i + 1}`); bots.push(art === 'c');
  });
  modus = 'lokal'; ich = null; st = S.neuesSpiel(namen, { bots });
  zeigeSpiel();
};
$('weiter').onclick = () => { modus = 'lokal'; ich = null; st = speicher.lesen('kiezkoenig-spiel'); zeigeSpiel(); };

// ---------- Brett ----------
function ort(i) {  // 11x11-Brett, 0 = unten rechts, gegen den Uhrzeigersinn
  if (i <= 10) return [11, 11 - i];
  if (i <= 20) return [11 - (i - 10), 1];
  if (i <= 30) return [1, 1 + (i - 20)];
  return [1 + (i - 30), 11];
}
function brettBauen() {
  const brett = $('brett');
  brett.querySelectorAll('.feld').forEach((e) => e.remove());
  FELDER.forEach((f, i) => {
    const d = document.createElement('div'), [r, c] = ort(i);
    d.className = `feld s${Math.floor(i / 10) % 4}${i % 10 === 0 ? ' ecke' : ''}`; d.id = `f${i}`;
    d.style.gridRow = r; d.style.gridColumn = c;
    const band = f.gruppe ? `<div class="band" style="background:${GRUPPEN[f.gruppe].farbe};color:${GRUPPEN[f.gruppe].farbe}"></div>` : '';
    d.innerHTML = `${band}<div class="haeuser"></div><div class="inhalt">${ICON[f.typ] ? `<span class="ico">${ICON[f.typ]}</span>` : ''}<span class="nm">${f.name}</span>${f.preis ? `<span class="pr">${f.preis}</span>` : ''}</div><span class="marke versteckt"></span>`;
    d.onclick = () => detail(i);
    brett.insertBefore(d, $('figuren'));
  });
  $('figuren').innerHTML = st.spieler.map((p, i) => `<div class="spielfigur" id="fig${i}" style="background:${p.farbe}">${AVATAR[i]}</div>`).join('');
  st.spieler.forEach((p, i) => { angezeigt[i] = p.pos; setzeFigur(i, p.pos); });
}
function mittelpunkt(feld, i) {
  const e = $(`f${feld}`), versatz = [[-0.24, 0.26], [0.24, 0.26], [-0.08, 0.34], [0.08, 0.34]][i];  // unten im Feld, Name bleibt lesbar
  return [e.offsetLeft + e.offsetWidth * (0.5 + versatz[0]), e.offsetTop + e.offsetHeight * (0.5 + versatz[1])];
}
function setzeFigur(i, feld) { const [x, y] = mittelpunkt(feld, i); $(`fig${i}`).style.transform = `translate(${x}px, ${y}px)`; }
function bewegeFigur(i, ziel) {
  const von = angezeigt[i], weg = (ziel - von + FELDER.length) % FELDER.length;
  if (!weg) return;
  const nr = (laeuft[i] || 0) + 1; laeuft[i] = nr;
  const schritt = Number($('tempo').value) >= 800 ? 140 : 60;
  if (weg > 12) { angezeigt[i] = ziel; setzeFigur(i, ziel); return; }  // Sprung (z. B. ins Funkloch / Karte)
  let n = 0;
  const hop = () => {
    if (laeuft[i] !== nr) return;
    n++; angezeigt[i] = (von + n) % FELDER.length;
    const fig = $(`fig${i}`); fig.classList.remove('huepft'); void fig.offsetWidth; fig.classList.add('huepft');
    setzeFigur(i, angezeigt[i]);
    if (n < weg) setTimeout(hop, schritt);
  };
  hop();
}
window.addEventListener('resize', () => st && st.spieler.forEach((_, i) => $(`fig${i}`) && setzeFigur(i, angezeigt[i])));

function wuerfelZeigen(w, rollen) {
  ['w1', 'w2'].forEach((id, k) => {
    const el = $(id), augen = AUGEN[w[k]] || [];
    el.innerHTML = Array.from({ length: 9 }, (_, n) => `<i style="visibility:${augen.includes(n) ? 'visible' : 'hidden'}"></i>`).join('');
    if (rollen) { el.classList.remove('rollt'); void el.offsetWidth; el.classList.add('rollt'); }
  });
}

function meinZug() {
  if (!st || st.sieger !== null || $('auto').checked) return false;
  if (modus === 'gast') return st.dran === ich;
  if (modus === 'host') return st.dran === 0;
  return !st.spieler[st.dran].bot;
}
function istComputerZug() {
  const p = st.spieler[st.dran];
  if (modus === 'gast') return false;
  if (modus === 'host') return p.bot || (st.dran === 0 && $('auto').checked);
  return p.bot || $('auto').checked;
}

function zeichnen() {
  if (!st) return;
  // neue Protokoll-Einträge -> Würfel rollen, Ereignis einblenden
  const idx = letzterLog === null ? 1 : st.log.indexOf(letzterLog);
  const neu = idx < 0 ? st.log.slice(0, 3) : st.log.slice(0, idx);
  letzterLog = st.log[0];
  wuerfelZeigen(st.wurf[0] ? st.wurf : [6, 6], neu.some((l) => l.startsWith('🎲')));
  const wichtig = neu.find((l) => !l.startsWith('🎲')) || neu[0];
  if (wichtig) { const e = $('ereignis'); e.textContent = st.karte && neu.some((l) => l.startsWith('🎡')) ? `🎡 ${st.karte}` : wichtig; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }

  FELDER.forEach((f, i) => {
    const d = $(`f${i}`), b = st.besitz[i];
    d.classList.toggle('besetzt', !!b);
    d.style.setProperty('--besitzer', b ? S.FARBEN[b.von] : 'transparent');
    d.querySelector('.marke').classList.toggle('versteckt', !b);
    d.querySelector('.haeuser').textContent = b?.stufe === 5 ? '🏢' : '🏠'.repeat(b?.stufe || 0);
  });
  st.spieler.forEach((p, i) => {
    const fig = $(`fig${i}`);
    fig.style.display = p.pleite ? 'none' : '';
    fig.classList.toggle('aktiv', i === st.dran && st.sieger === null);
    bewegeFigur(i, p.pos);
  });
  const p = st.spieler[st.dran];
  $('wer').innerHTML = st.sieger !== null ? `${avatar(st.sieger, st.spieler[st.sieger].farbe)} 👑 ${esc(st.spieler[st.sieger].name)} regiert den Kiez!`
    : `${avatar(st.dran, p.farbe)} ${esc(p.name)} ist dran${p.funkloch ? ' · 📵' : ''}`;
  knoepfe();
  $('spielerListe').innerHTML = st.spieler.map((sp, i) => {
    const anz = Object.values(st.besitz).filter((b) => b.von === i).length;
    return `<div class="spielerZeile${sp.pleite ? ' pleite' : ''}${i === st.dran ? ' jetzt' : ''}">${avatar(i, sp.farbe)}<span class="nm">${esc(sp.name)}${sp.bot ? ' 🤖' : ''}${modus !== 'lokal' && i === ich ? ' (du)' : ''}<span class="klein">${anz} Straßen${sp.freikarte ? ' · 🔋 Freikarte' : ''}${sp.funkloch ? ' · im Funkloch' : ''}</span></span><span class="geld">${sp.geld} €</span></div>`;
  }).join('');
  $('log').innerHTML = st.log.slice(0, 40).map((l) => `<li>${esc(l)}</li>`).join('');
  const banner = modus === 'lokal' && meinZug() && st.spieler.filter((x) => !x.bot).length > 1;
  $('banner').classList.toggle('versteckt', !banner);
  if (banner) { $('banner').textContent = `📱 Handy an ${p.name} geben`; $('banner').style.background = p.farbe; }
}

function knoepfe() {
  const k = $('knoepfe'); k.innerHTML = '';
  $('mitte').classList.toggle('kauft', st.phase === 'kaufen' && meinZug());
  const knopf = (text, fn, zweit = false, ziel = k) => { const b = document.createElement('button'); b.textContent = text; if (zweit) b.className = 'zweit'; b.onclick = fn; ziel.append(b); return b; };
  if (st.sieger !== null) { if (modus !== 'gast') knopf('Neues Spiel', neuesSpiel); return; }
  if (!meinZug()) { k.innerHTML = `<span class="warte">${istComputerZug() ? '🤖 überlegt …' : '⏳ wartet auf den Zug …'}</span>`; return; }
  const p = st.spieler[st.dran];
  if (st.phase === 'wuerfeln') {
    knopf('🎲 Würfeln', () => aktion('wuerfeln'));
    if (p.funkloch) knopf(p.freikarte ? '🔋 Freikarte' : 'Freikaufen 50', () => aktion('freikaufen'), true);
  } else if (st.phase === 'kaufen') {
    const f = FELDER[st.angebot], farbe = f.gruppe ? GRUPPEN[f.gruppe].farbe : '#3a4470';
    const karte = document.createElement('div'); karte.className = 'strassenkarte';
    karte.innerHTML = `<div class="kopf" style="background:${farbe}"><small>${f.gruppe ? GRUPPEN[f.gruppe].name : f.typ === 'linie' ? 'Tram' : 'Werk'}</small>${f.name}</div><div class="koerper"><div class="preis">${f.preis} €</div><div>${f.typ === 'strasse' ? `Miete ${f.miete} € · Kiez komplett ${f.miete * 2} €` : f.typ === 'linie' ? 'Miete 25 – 200 €' : 'Miete Augen × 4 / × 10'}</div><div class="knoepfe"></div></div>`;
    k.append(karte);
    const ziel = karte.querySelector('.knoepfe');
    knopf('Kaufen', () => aktion('kaufen'), false, ziel).disabled = p.geld < f.preis;
    knopf('Passen', () => aktion('ablehnen'), true, ziel);
  } else if (st.phase === 'fertig') {
    knopf(st.pasch > 0 && !p.funkloch ? '🎲 Pasch – nochmal!' : 'Zug beenden ➜', () => aktion('beenden'));
  }
}

function detail(i) {
  const f = FELDER[i], b = st?.besitz[i];
  $('detailKopf').style.background = f.gruppe ? GRUPPEN[f.gruppe].farbe : '#2c3660';
  $('detailKopf').innerHTML = `<small>${f.gruppe ? `Kiez ${GRUPPEN[f.gruppe].name}` : 'Feld'}</small>${ICON[f.typ] || ''} ${f.name}`;
  let html = '';
  if (f.typ === 'strasse') {
    const haus = GRUPPEN[f.gruppe].haus;
    html = `<table>${MIET_FAKTOR.map((m, s) => `<tr><td>${s === 0 ? 'Miete' : s === 5 ? 'mit Turm 🏢' : `mit ${s} 🏠`}</td><td>${f.miete * m} €</td></tr>`).join('')}</table><p>Preis ${f.preis} € · Haus ${haus} €<br><small>Ganzer Kiez ohne Häuser: doppelte Miete.</small></p>`;
  } else if (f.typ === 'linie') html = '<p>Miete 25 / 50 / 100 / 200 € – je nachdem, wie viele Trams der Besitzer hat.</p>';
  else if (f.typ === 'werk') html = '<p>Miete: Augen × 4, mit beiden Werken Augen × 10.</p>';
  else if (f.typ === 'steuer') html = `<p>Kostet ${f.betrag} €.</p>`;
  else html = { start: '<p>Über Start: +200 €.</p>', funkloch: '<p>Kein Netz! Mit Pasch, Freikarte oder 50 € raus.</p>', park: '<p>Einfach entspannen.</p>', kontrolle: '<p>Direkt ins Funkloch.</p>', karte: '<p>Zieh eine Glücksrad-Karte.</p>' }[f.typ];
  if (b && st) html += `<p>Besitzer: <b>${esc(st.spieler[b.von].name)}</b>${b.stufe ? ` · ${b.stufe === 5 ? 'Turm' : `${b.stufe} Haus`}` : ''}</p>`;
  $('detailInhalt').innerHTML = html;
  const bauBar = st && meinZug() && S.kannBauen(st, st.dran, i);
  $('detailBauen').classList.toggle('versteckt', !bauBar);
  if (bauBar) { $('detailBauen').textContent = `🏠 Bauen (${GRUPPEN[f.gruppe].haus} €)`; $('detailBauen').onclick = () => { aktion('bauen', i); $('detail').close(); }; }
  $('detail').showModal();
}
$('detailZu').onclick = () => $('detail').close();

// ---------- Aktionen & Takt ----------
function anwenden(a, feld) {
  if (a === 'wuerfeln') S.wuerfeln(st); else if (a === 'kaufen') S.kaufen(st); else if (a === 'ablehnen') S.ablehnen(st);
  else if (a === 'beenden') S.zugBeenden(st); else if (a === 'freikaufen') S.freikaufen(st); else if (a === 'bauen') S.bauen(st, feld);
}
function aktion(a, feld) {
  if (modus === 'gast') { gastConn?.send({ typ: 'aktion', a, feld }); return; }
  anwenden(a, feld); nachher();
}
function nachher() {
  zeichnen();
  if (modus === 'lokal') speicher.schreiben('kiezkoenig-spiel', st);
  if (modus === 'host') senden({ typ: 'zustand', st });
  clearTimeout(takt);
  if (st.sieger === null && istComputerZug()) takt = setTimeout(() => { S.botSchritt(st); nachher(); }, Number($('tempo').value));
}
$('auto').onchange = () => nachher();

function zeigeSpiel() {
  ['startSeite', 'lobby'].forEach((id) => $(id).classList.add('versteckt'));
  document.querySelector('header').classList.add('versteckt');
  $('spielSeite').classList.remove('versteckt');
  letzterLog = null; brettBauen(); nachher();
}
function neuesSpiel() {
  clearTimeout(takt);
  if (modus === 'host' && st) { st = S.neuesSpiel(plaetze.map((p) => p.name), { bots: plaetze.map((p) => p.bot) }); letzterLog = null; brettBauen(); nachher(); return; }
  if (modus === 'gast') return;
  $('spielSeite').classList.add('versteckt'); $('startSeite').classList.remove('versteckt'); document.querySelector('header').classList.remove('versteckt'); st = null;
}
$('neu').onclick = () => { if (confirm('Wirklich ein neues Spiel starten?')) neuesSpiel(); };

// ---------- Online (PeerJS: direkte Verbindung zwischen den Handys) ----------
async function peerLaden() {
  if (window.Peer) return;
  await new Promise((ok, fehler) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = fehler; document.head.append(s); });
}
const raumId = (c) => `kiezkoenig-raum-${c}`;
const status = (t) => { $('onlineStatus').textContent = t; };
const senden = (nachricht) => verbindungen.forEach((c) => c.open && c.send(nachricht));
function name() {
  const n = $('meinName').value.trim();
  if (!n) { status('Bitte zuerst deinen Namen eingeben.'); $('meinName').focus(); return null; }
  speicher.schreiben('kiezkoenig-name', n); return n;
}
function lobbyZeigen(c, gastgeber) {
  $('startSeite').classList.add('versteckt'); $('lobby').classList.remove('versteckt');
  $('lobbyCode').textContent = c;
  $('hostKnoepfe').classList.toggle('versteckt', !gastgeber);
  if (!gastgeber) $('lobbyText').textContent = 'Du bist drin! Warte, bis der Gastgeber startet.';
}
const lobbyListe = (namen) => { $('lobbyListe').innerHTML = namen.map((n, i) => `<li>${avatar(i, S.FARBEN[i])} ${esc(n)}</li>`).join(''); };
const lobbySenden = () => { lobbyListe(plaetze.map((p) => p.name)); senden({ typ: 'lobby', namen: plaetze.map((p) => p.name) }); };

$('raumNeu').onclick = async () => {
  const n = name(); if (!n) return;
  status('Raum wird erstellt …');
  try { await peerLaden(); } catch { status('Online-Modus konnte nicht laden – prüf dein Internet.'); return; }
  const c = Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  peer = new window.Peer(raumId(c));
  peer.on('error', (e) => status(`Fehler: ${e.type}`));
  peer.on('open', () => {
    modus = 'host'; ich = 0; plaetze = [{ name: n, bot: false, conn: null }];
    lobbyZeigen(c, true); lobbyListe([n]);
    $('teilen').onclick = async () => {
      const url = `${location.origin}${location.pathname}?raum=${c}`;
      try { if (navigator.share) await navigator.share({ title: 'Kiezkönig', text: `Spiel mit mir Kiezkönig! Raum ${c}`, url }); else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert ✓'; } } catch { /* abgebrochen */ }
    };
  });
  peer.on('connection', (conn) => {
    conn.on('data', (d) => hostEmpfang(conn, d));
    conn.on('close', () => {
      verbindungen = verbindungen.filter((x) => x !== conn);
      const i = plaetze.findIndex((p) => p.conn === conn);
      if (i < 0) return;
      plaetze[i].conn = null;
      if (st) { st.spieler[i].bot = true; st.log.unshift(`📴 ${st.spieler[i].name} ist weg – der Computer übernimmt`); nachher(); } else { plaetze.splice(i, 1); lobbySenden(); }
    });
  });
};
$('botDazu').onclick = () => { if (plaetze.length < 4) { plaetze.push({ name: `Computer ${plaetze.length}`, bot: true, conn: null }); lobbySenden(); } };
$('onlineStart').onclick = () => {
  if (plaetze.length < 2) { $('lobbyText').textContent = 'Mindestens 2 Spieler – lad Freunde ein oder nimm einen Computer dazu.'; return; }
  st = S.neuesSpiel(plaetze.map((p) => p.name), { bots: plaetze.map((p) => p.bot) });
  zeigeSpiel();
};
function hostEmpfang(conn, d) {
  if (d?.typ === 'hallo') {
    const zurueck = plaetze.findIndex((p, i) => i > 0 && p.name === d.name && !p.bot && !p.conn);
    if (zurueck > 0 && st) { plaetze[zurueck].conn = conn; st.spieler[zurueck].bot = false; conn.platz = zurueck; }
    else if (!st && plaetze.length < 4) { plaetze.push({ name: String(d.name).slice(0, 14), bot: false, conn }); conn.platz = plaetze.length - 1; }
    else { conn.send({ typ: 'voll' }); return; }
    verbindungen.push(conn);
    conn.send({ typ: 'willkommen', platz: conn.platz });
    lobbySenden();
    if (st) nachher();
  } else if (d?.typ === 'aktion' && st && conn.platz === st.dran && !st.spieler[st.dran].bot) {
    anwenden(d.a, d.feld); nachher();
  }
}

$('beitreten').onclick = async () => {
  const n = name(); const c = $('raumCode').value.trim().toUpperCase(); if (!n) return;
  if (c.length < 5) { status('Bitte den Raum-Code eingeben.'); return; }
  status('Verbinde …');
  try { await peerLaden(); } catch { status('Online-Modus konnte nicht laden – prüf dein Internet.'); return; }
  peer = new window.Peer();
  peer.on('error', (e) => status(e.type === 'peer-unavailable' ? 'Raum nicht gefunden – Code prüfen oder Gastgeber fragen.' : `Fehler: ${e.type}`));
  peer.on('open', () => {
    gastConn = peer.connect(raumId(c), { reliable: true });
    gastConn.on('open', () => gastConn.send({ typ: 'hallo', name: n }));
    gastConn.on('data', (d) => {
      if (d.typ === 'willkommen') { modus = 'gast'; ich = d.platz; lobbyZeigen(c, false); }
      else if (d.typ === 'lobby') lobbyListe(d.namen);
      else if (d.typ === 'voll') status('Der Raum ist voll oder das Spiel läuft schon.');
      else if (d.typ === 'zustand') {
        const neuesBrett = !st || st.spieler.length !== d.st.spieler.length || $('spielSeite').classList.contains('versteckt');
        st = d.st;
        if (neuesBrett) zeigeSpiel(); else zeichnen();
      }
    });
    gastConn.on('close', () => { $('banner').textContent = '📴 Verbindung zum Gastgeber verloren'; $('banner').style.background = '#7a1f2b'; $('banner').classList.remove('versteckt'); });
  });
};
