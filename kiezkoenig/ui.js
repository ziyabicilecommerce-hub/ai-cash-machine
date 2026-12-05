// Kiezkönig – Oberfläche: Brett zeichnen, Züge auslösen, Computer-Gegner takten, Online-Spiel (PeerJS, direkt
// von Handy zu Handy, ohne Server/Anmeldung). Der Gastgeber rechnet das Spiel, Gäste schicken nur ihre Aktionen.
import { FELDER, GRUPPEN, MIET_FAKTOR } from './daten.js';
import * as S from './spiel.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WUERFEL = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ICON = { start: '🏁', funkloch: '📵', park: '🌳', kontrolle: '🚨', karte: '🎡', steuer: '💸', linie: '🚋', werk: '⚡' };
const speicher = { lesen(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, schreiben(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } } };

let st = null, modus = 'lokal', ich = null, takt = null;
let peer = null, verbindungen = [], gastConn = null, plaetze = [];

// ---------- Startseite ----------
const lokalePlaetze = [{ name: 'Spieler 1', mensch: true }, { name: 'Spieler 2', mensch: true }, { name: 'Computer 1', mensch: false }, { name: 'Computer 2', mensch: false }];
function lokalFormular() {
  $('lokalePlaetze').innerHTML = lokalePlaetze.map((p, i) => `<div class="zeile">
    <span class="figur" style="background:${S.FARBEN[i]}"></span>
    <input type="text" data-i="${i}" value="${esc(p.name)}" maxlength="14">
    <select data-i="${i}"><option value="m"${p.mensch ? ' selected' : ''}>Mensch</option><option value="c"${p.mensch ? '' : ' selected'}>Computer</option>${i > 1 ? '<option value="x">frei</option>' : ''}</select></div>`).join('');
}
lokalFormular();
if (speicher.lesen('kiezkoenig-spiel')?.sieger === null) $('weiter').classList.remove('versteckt');
const code = new URLSearchParams(location.search).get('raum');
if (code) { $('raumCode').value = code.toUpperCase(); $('onlineStatus').textContent = 'Du wurdest eingeladen – Name eingeben und „Beitreten“ tippen.'; }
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
function ort(i) {  // 0 = unten rechts, gegen den Uhrzeigersinn
  if (i <= 8) return [9, 9 - i];
  if (i <= 16) return [9 - (i - 8), 1];
  if (i <= 24) return [1, 1 + (i - 16)];
  return [1 + (i - 24), 9];
}
function brettBauen() {
  const brett = $('brett');
  brett.querySelectorAll('.feld').forEach((e) => e.remove());
  FELDER.forEach((f, i) => {
    const d = document.createElement('div');
    const [r, c] = ort(i);
    d.className = `feld${i % 8 === 0 ? ' ecke' : ''}`; d.id = `f${i}`;
    d.style.gridRow = r; d.style.gridColumn = c;
    const band = f.gruppe ? `<div class="band" style="background:${GRUPPEN[f.gruppe].farbe}"></div>` : '';
    const ico = ICON[f.typ] && f.typ !== 'strasse' ? `<div class="ico">${ICON[f.typ]}</div>` : '';
    d.innerHTML = `${band}${ico}<div class="nm">${f.name}</div>${f.preis ? `<div class="pr">${f.preis}</div>` : ''}<div class="haeuser"></div><div class="figuren"></div>`;
    d.onclick = () => detail(i);
    brett.append(d);
  });
}

function meinZug() {
  if (!st || st.sieger !== null) return false;
  const p = st.spieler[st.dran];
  if (modus === 'gast') return st.dran === ich && !$('auto').checked;
  if (modus === 'host') return st.dran === 0 && !$('auto').checked;
  return !p.bot && !$('auto').checked;
}
const istComputerZug = () => {
  const p = st.spieler[st.dran];
  if (modus === 'gast') return false;
  if (modus === 'host') return p.bot || (st.dran === 0 && $('auto').checked);
  return p.bot || $('auto').checked;
};

function zeichnen() {
  if (!st) return;
  FELDER.forEach((f, i) => {
    const d = $(`f${i}`), b = st.besitz[i];
    d.style.borderBottom = b ? `4px solid ${S.FARBEN[b.von]}` : '';
    d.querySelector('.haeuser').textContent = b?.stufe === 5 ? '🏢' : '■'.repeat(b?.stufe || 0);
    d.querySelector('.figuren').innerHTML = st.spieler.map((p, n) => (!p.pleite && p.pos === i ? `<span class="figur" style="background:${p.farbe}"></span>` : '')).join('');
    d.classList.toggle('dran', st.spieler[st.dran].pos === i && st.sieger === null);
  });
  const p = st.spieler[st.dran];
  $('wuerfel').textContent = st.wurf[0] ? `${WUERFEL[st.wurf[0]]}${WUERFEL[st.wurf[1]]}` : '🎲';
  $('wer').innerHTML = st.sieger !== null ? `👑 ${esc(st.spieler[st.sieger].name)} ist Kiezkönig!` : `<span class="figur" style="background:${p.farbe};display:inline-block;vertical-align:middle"></span> ${esc(p.name)} ist dran${p.funkloch ? ' (im Funkloch)' : ''}`;
  $('kartenText').textContent = st.karte || ''; $('kartenText').classList.toggle('versteckt', !st.karte);
  knoepfe();
  $('spielerListe').innerHTML = st.spieler.map((sp, i) => {
    const anz = Object.values(st.besitz).filter((b) => b.von === i).length;
    return `<div class="spielerZeile${sp.pleite ? ' pleite' : ''}${i === st.dran ? ' jetzt' : ''}"><span class="figur" style="background:${sp.farbe}"></span>${esc(sp.name)}${sp.bot ? ' 🤖' : ''}${modus !== 'lokal' && i === ich ? ' (du)' : ''}<span class="hinweis">${anz} Straßen${sp.freikarte ? ' · 🔋' : ''}</span><span class="geld">${sp.geld} €</span></div>`;
  }).join('');
  $('log').innerHTML = st.log.slice(0, 40).map((l) => `<li>${esc(l)}</li>`).join('');
  const banner = modus === 'lokal' && meinZug() && st.spieler.filter((x) => !x.bot).length > 1;
  $('banner').classList.toggle('versteckt', !banner);
  if (banner) { $('banner').textContent = `📱 Handy an ${p.name} geben`; $('banner').style.background = p.farbe; }
}

function knoepfe() {
  const k = $('knoepfe'); k.innerHTML = '';
  const knopf = (text, fn, zweit = false) => { const b = document.createElement('button'); b.textContent = text; if (zweit) b.className = 'zweit'; b.onclick = fn; k.append(b); return b; };
  if (st.sieger !== null) { knopf('Neues Spiel', neuesSpiel); return; }
  if (!meinZug()) { k.innerHTML = `<span class="hinweis">${istComputerZug() ? 'Computer überlegt …' : 'Warte auf den Zug …'}</span>`; return; }
  const p = st.spieler[st.dran];
  if (st.phase === 'wuerfeln') {
    knopf('🎲 Würfeln', () => aktion('wuerfeln'));
    if (p.funkloch) knopf(p.freikarte ? 'Freikarte nutzen' : 'Freikaufen (50)', () => aktion('freikaufen'), true);
  } else if (st.phase === 'kaufen') {
    const f = FELDER[st.angebot];
    knopf(`Kaufen (${f.preis})`, () => aktion('kaufen')).disabled = p.geld < f.preis;
    knopf('Liegen lassen', () => aktion('ablehnen'), true);
  } else if (st.phase === 'fertig') {
    knopf(st.pasch > 0 && !p.funkloch ? 'Pasch! Nochmal' : 'Zug beenden', () => aktion('beenden'));
  }
}

function detail(i) {
  const f = FELDER[i], b = st?.besitz[i];
  $('detailBand').style.background = f.gruppe ? GRUPPEN[f.gruppe].farbe : 'var(--rand)';
  $('detailName').textContent = `${ICON[f.typ] || ''} ${f.name}`;
  let html = '';
  if (f.typ === 'strasse') {
    const haus = GRUPPEN[f.gruppe].haus;
    html = `<p class="hinweis">Kiez ${GRUPPEN[f.gruppe].name} · Preis ${f.preis} · Haus ${haus}</p><table>${MIET_FAKTOR.map((m, s) => `<tr><td>${s === 0 ? 'Miete' : s === 5 ? 'mit Turm' : `mit ${s} Haus`}</td><td>${f.miete * m}</td></tr>`).join('')}</table><p class="hinweis">Ganzer Kiez ohne Häuser: doppelte Miete.</p>`;
  } else if (f.typ === 'linie') html = '<p>Miete 25 / 50 / 100 – je nachdem, wie viele Trams der Besitzer hat.</p>';
  else if (f.typ === 'werk') html = '<p>Miete: Augen × 4, mit beiden Werken Augen × 10.</p>';
  else if (f.typ === 'steuer') html = `<p>Kostet ${f.betrag}.</p>`;
  else html = { start: `<p>Über Start: +200.</p>`, funkloch: '<p>Kein Netz! Mit Pasch, Freikarte oder 50 € raus.</p>', park: '<p>Einfach entspannen.</p>', kontrolle: '<p>Direkt ins Funkloch.</p>', karte: '<p>Zieh eine Glücksrad-Karte.</p>' }[f.typ];
  if (b && st) html += `<p>Besitzer: <b>${esc(st.spieler[b.von].name)}</b>${b.stufe ? ` · ${b.stufe === 5 ? 'Turm' : `${b.stufe} Haus`}` : ''}</p>`;
  $('detailInhalt').innerHTML = html;
  const bauBar = st && meinZug() && S.kannBauen(st, st.dran, i);
  $('detailBauen').classList.toggle('versteckt', !bauBar);
  if (bauBar) { $('detailBauen').textContent = `Bauen (${GRUPPEN[f.gruppe].haus})`; $('detailBauen').onclick = () => { aktion('bauen', i); $('detail').close(); }; }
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
  $('spielSeite').classList.remove('versteckt');
  brettBauen(); nachher();
}
function neuesSpiel() {
  clearTimeout(takt);
  if (modus === 'host' && st) { st = S.neuesSpiel(plaetze.map((p) => p.name), { bots: plaetze.map((p) => p.bot) }); nachher(); return; }
  if (modus === 'gast') return;
  $('spielSeite').classList.add('versteckt'); $('startSeite').classList.remove('versteckt'); st = null;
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
function lobbyListe(namen) { $('lobbyListe').innerHTML = namen.map((n, i) => `<li><span class="figur" style="background:${S.FARBEN[i]};display:inline-block"></span> ${esc(n)}</li>`).join(''); }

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
      if (st) { st.spieler[i].bot = true; st.log.unshift(`📴 ${st.spieler[i].name} ist weg – der Computer übernimmt`); nachher(); } else { plaetze.splice(i, 1); lobbyListe(plaetze.map((p) => p.name)); senden({ typ: 'lobby', namen: plaetze.map((p) => p.name) }); }
    });
  });
};
$('botDazu').onclick = () => { if (plaetze.length < 4) { plaetze.push({ name: `Computer ${plaetze.length}`, bot: true, conn: null }); lobbyListe(plaetze.map((p) => p.name)); senden({ typ: 'lobby', namen: plaetze.map((p) => p.name) }); } };
$('onlineStart').onclick = () => {
  if (plaetze.length < 2) { $('lobbyText').textContent = 'Mindestens 2 Spieler – lad Freunde ein oder nimm einen Computer dazu.'; return; }
  st = S.neuesSpiel(plaetze.map((p) => p.name), { bots: plaetze.map((p) => p.bot) });
  zeigeSpiel();
};
function hostEmpfang(conn, d) {
  if (d?.typ === 'hallo') {
    const zurueck = plaetze.findIndex((p) => p.name === d.name && !p.bot && !p.conn && p !== plaetze[0]);
    if (zurueck > 0 && st) { plaetze[zurueck].conn = conn; st.spieler[zurueck].bot = false; conn.platz = zurueck; }
    else if (!st && plaetze.length < 4) { plaetze.push({ name: String(d.name).slice(0, 14), bot: false, conn }); conn.platz = plaetze.length - 1; }
    else { conn.send({ typ: 'voll' }); return; }
    verbindungen.push(conn);
    conn.send({ typ: 'willkommen', platz: conn.platz });
    senden({ typ: 'lobby', namen: plaetze.map((p) => p.name) }); lobbyListe(plaetze.map((p) => p.name));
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
      else if (d.typ === 'zustand') { const erstes = !st; st = d.st; if (erstes || $('spielSeite').classList.contains('versteckt')) zeigeSpiel(); else zeichnen(); }
    });
    gastConn.on('close', () => { $('banner').textContent = '📴 Verbindung zum Gastgeber verloren'; $('banner').classList.remove('versteckt'); });
  });
};
