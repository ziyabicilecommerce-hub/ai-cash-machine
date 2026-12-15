// Kiez-Kart – Menü, Fahrer- und Streckenwahl, Online-Lobby und Ergebnis.
// Bei jeder Änderung ?v= in ALLEN Imports und in index.html hochzählen (sonst mischt das Handy alte und neue Dateien).
import * as P from './physik.js?v=1';
import { STRECKEN, FAHRER } from './strecken.js?v=1';
import { rennenStarten, ton } from './rennen.js?v=1';
import { raumOeffnen, raumBeitreten, neuerCode } from './netz.js?v=1';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const speicher = {
  lesen: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};
const farbeCss = (f) => `#${Number(f).toString(16).padStart(6, '0')}`;
const zeitText = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`);

let modus = null;          // solo | host | gast
let raum = null, raumCode = '';
let plaetze = [];          // Gastgeber: { id, name, avatar, farbe, bot, conn }
let rennen = null;
let meineId = 'p0';
let fahrerNr = Math.min(FAHRER.length - 1, Number(speicher.lesen('kk-fahrer')) || 0);
let streckeId = speicher.lesen('kk-strecke') || STRECKEN[0].id;

// ---------- Seiten ----------
const SEITEN = ['startSeite', 'lobbySeite', 'ergebnisSeite'];
function zeige(id) {
  const imRennen = id === 'rennSeite';
  $('menue').classList.toggle('versteckt', imRennen); $('rennSeite').classList.toggle('versteckt', !imRennen);
  document.body.classList.toggle('rennt', imRennen);
  SEITEN.forEach((s) => $(s).classList.toggle('versteckt', s !== id)); window.scrollTo(0, 0);
}
const hinweis = (t) => { $('hinweis').textContent = t; };
const sichtbar = (id) => !$(id).classList.contains('versteckt');

$('name').value = speicher.lesen('kk-name') || '';
function fahrerZeichnen() {
  $('fahrer').innerHTML = FAHRER.map((f, i) => `<button class="${i === fahrerNr ? 'an' : ''}" data-i="${i}"><span>${f.avatar}</span>${esc(f.name)}<i style="background:${farbeCss(f.farbe)}"></i></button>`).join('');
}
$('fahrer').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { fahrerNr = Number(b.dataset.i); speicher.schreiben('kk-fahrer', fahrerNr); fahrerZeichnen(); } };
function streckenZeichnen() {
  $('strecken').innerHTML = STRECKEN.map((s) => `<button class="strecke ${s.id === streckeId ? 'an' : ''}" data-s="${s.id}"><big>${s.emoji} ${esc(s.name)}</big><span>${esc(s.beschreibung)}</span></button>`).join('');
}
$('strecken').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { streckeId = b.dataset.s; speicher.schreiben('kk-strecke', streckeId); streckenZeichnen(); if (modus === 'host') lobbySenden(); } };
fahrerZeichnen(); streckenZeichnen();
function meinName() {
  const n = $('name').value.trim().slice(0, 14);
  if (!n) { hinweis('Bitte zuerst oben deinen Namen eingeben.'); $('name').focus(); return null; }
  speicher.schreiben('kk-name', n); return n;
}
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('code').value = einladung.toUpperCase().slice(0, 5); hinweis('Du wurdest eingeladen! Namen eingeben, Fahrer wählen und „Beitreten“ tippen.'); }

function konfetti() {
  const farben = ['#ffd23f', '#ff4f8b', '#3ad0ff', '#3ccf5b', '#fff'];
  $('konfetti').innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${farben[Math.floor(Math.random() * farben.length)]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('konfetti').innerHTML = ''; }, 4800);
}
function aufraeumen() { rennen?.stoppen(); rennen = null; raum?.schliessen(); raum = null; modus = null; }
$('zurStart').onclick = () => { aufraeumen(); zeige('startSeite'); };

// ---------- Rennen starten ----------
function bots(anzahl, belegt) {
  const frei = FAHRER.filter((f) => !belegt.includes(f.avatar));
  return Array.from({ length: anzahl }, (_, i) => { const f = frei[i % frei.length]; return { id: `bot${i}`, name: f.name, avatar: f.avatar, farbe: f.farbe, bot: true }; });
}
function kartsBauen(liste, strecke) {
  const karts = liste.map((p, i) => P.neuerKart({ ...p, staerke: p.bot ? [0.92, 0.82, 0.74, 0.66, 0.6, 0.55, 0.5][i % 7] : 1 }));
  P.startAufstellen(karts, strecke);
  return karts;
}
function rennenLos(liste, sid, rolle, senden) {
  const def = STRECKEN.find((s) => s.id === sid) || STRECKEN[0];
  const strecke = P.streckeBauen(def);
  const karts = kartsBauen(liste, strecke);
  rennen?.stoppen();
  zeige('rennSeite');
  rennen = rennenStarten({ strecke, karts, meineId, rolle, senden, beiEnde: ergebnisZeigen });
}
$('btnBots').onclick = () => {
  const n = meinName(); if (!n) return;
  aufraeumen(); modus = 'solo'; meineId = 'p0';
  const f = FAHRER[fahrerNr];
  rennenLos([{ id: 'p0', name: n, avatar: f.avatar, farbe: f.farbe, bot: false }, ...bots(3, [f.avatar])], streckeId, 'solo');
};

// ---------- Ergebnis ----------
function ergebnisZeigen(liste) {
  rennen?.stoppen(); rennen = null;
  zeige('ergebnisSeite');
  const reihe = [liste[1], liste[0], liste[2]].map((s, k) => (s ? { s, stufe: [2, 1, 3][k] } : null)).filter(Boolean);
  $('podest').innerHTML = reihe.map(({ s, stufe }) => `<div class="stufe p${stufe}"><div class="a">${esc(s.avatar)}</div><div class="nm">${esc(s.name)}</div><div class="pk">${s.fertig ? zeitText(s.zeit) : 'nicht im Ziel'}</div><div class="koerper">${stufe}</div></div>`).join('');
  $('ergebnisListe').innerHTML = liste.map((s, i) => `<li><span>${i + 1}.</span> ${esc(s.avatar)} ${esc(s.name)}${s.bot ? ' 🤖' : ''}<small>${s.fertig ? zeitText(s.zeit) : 'nicht im Ziel'}</small></li>`).join('');
  const platz = liste.findIndex((s) => s.id === meineId);
  $('ergebnisTitel').textContent = platz === 0 ? '🏆 Du hast gewonnen!' : `🏁 Platz ${platz + 1}`;
  $('nochmal').classList.toggle('versteckt', modus === 'gast');
  if (platz === 0) { konfetti(); ton('los'); }
}
$('nochmal').onclick = () => {
  if (modus === 'solo') $('btnBots').onclick();
  else if (modus === 'host') { plaetze = plaetze.filter((p, i) => i === 0 || p.bot || p.conn); lobbyZeigen(true); lobbySenden(); }
};

// ---------- Online: Gastgeber ----------
const lobbyListe = (liste) => { $('lobbyListe').innerHTML = liste.map((p, i) => `<li>${esc(p.avatar)} ${esc(p.name)}<i style="width:22px;height:6px;border-radius:3px;background:${farbeCss(p.farbe)}"></i><small>${p.bot ? 'Bot' : i === 0 ? '👑 Gastgeber' : ''}</small></li>`).join(''); };
function lobbyZeigen(gastgeber, sid = streckeId) {
  zeige('lobbySeite'); $('lobbyCode').textContent = raumCode;
  $('hostKnoepfe').classList.toggle('versteckt', !gastgeber);
  const s = STRECKEN.find((x) => x.id === sid) || STRECKEN[0];
  $('lobbyInfo').textContent = `${gastgeber ? `Schick den Link an deine Freunde (bis zu 8 Fahrer). ` : 'Du bist drin! Warte auf den Start. '}Strecke: ${s.emoji} ${s.name} · ${P.RUNDEN} Runden`;
}
function lobbySenden() {
  const liste = plaetze.map(({ id, name, avatar, farbe, bot }) => ({ id, name, avatar, farbe, bot }));
  lobbyListe(liste); raum?.alle({ typ: 'lobby', liste, strecke: streckeId });
  if (sichtbar('lobbySeite')) lobbyZeigen(true);
}
$('teilen').onclick = async () => {
  const url = `${location.origin}${location.pathname}?raum=${raumCode}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Kiez-Kart', text: `Fahr mit mir Kiez-Kart! Raum ${raumCode}`, url });
    else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert ✓'; }
  } catch { /* abgebrochen */ }
};
$('btnHost').onclick = async () => {
  const n = meinName(); if (!n) return;
  aufraeumen(); modus = 'host'; meineId = 'p0'; raumCode = neuerCode(); hinweis('Raum wird erstellt …');
  const f = FAHRER[fahrerNr];
  try {
    raum = await raumOeffnen(raumCode, {
      offen: () => { hinweis(''); plaetze = [{ id: 'p0', name: n, avatar: f.avatar, farbe: f.farbe, bot: false, conn: null }]; lobbyZeigen(true); lobbySenden(); },
      hallo: gastHallo,
      daten: (conn, d) => { if (d?.typ && conn.kid) rennen?.empfangen(d.typ === 'kart' ? { ...d, k: { ...d.k, id: conn.kid } } : d.typ === 'ziel' ? { ...d, id: conn.kid } : d); },
      weg: (conn) => {
        const i = plaetze.findIndex((p) => p.conn === conn); if (i < 0) return;
        if (rennen) { plaetze[i].conn = null; rennen.wegMarkieren(plaetze[i].id); } else { plaetze.splice(i, 1); lobbySenden(); }
      },
      fehler: (e) => hinweis(e?.type === 'unavailable-id' ? 'Code schon vergeben – bitte nochmal tippen.' : `Online-Fehler: ${e?.type || e}`),
    });
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
};
let gastZaehler = 1;
function gastHallo(conn, d) {
  if (rennen || plaetze.length >= 8) { raum.an(conn, { typ: 'voll' }); return; }
  const f = FAHRER[Number(d.fahrer)] || FAHRER[0];
  const id = `p${gastZaehler++}`; conn.kid = id;
  plaetze.push({ id, name: String(d.name || 'Gast').slice(0, 14), avatar: f.avatar, farbe: f.farbe, bot: false, conn });
  raum.aufnehmen(conn); raum.an(conn, { typ: 'willkommen', id, code: raumCode }); lobbySenden();
}
$('botDazu').onclick = () => {
  if (plaetze.length >= 8) return;
  const [b] = bots(1, plaetze.map((p) => p.avatar));
  plaetze.push({ ...b, id: `bot${plaetze.length}`, conn: null }); lobbySenden();
};
$('losGehts').onclick = () => {
  if (plaetze.length < 2) { $('lobbyInfo').textContent = 'Mindestens 2 Fahrer – lad Freunde ein oder nimm einen Bot dazu.'; return; }
  const liste = plaetze.map(({ id, name, avatar, farbe, bot }) => ({ id, name, avatar, farbe, bot }));
  raum.alle({ typ: 'start', liste, strecke: streckeId });
  rennenLos(liste, streckeId, 'host', (m) => raum?.alle(m));
};

// ---------- Online: Gast ----------
$('btnBeitreten').onclick = async () => {
  const n = meinName(); if (!n) return;
  const code = $('code').value.trim().toUpperCase();
  if (code.length !== 5) { hinweis('Bitte den 5-stelligen Raum-Code eingeben.'); return; }
  aufraeumen(); hinweis('Verbinde …');
  try {
    raum = await raumBeitreten(code, { name: n, fahrer: fahrerNr }, {
      daten: gastDaten,
      weg: () => { $('banner').textContent = '📴 Verbindung zum Gastgeber verloren'; $('banner').classList.remove('versteckt'); },
      fehler: (e) => hinweis(e?.type === 'peer-unavailable' ? 'Raum nicht gefunden – Code prüfen oder Gastgeber fragen.' : `Online-Fehler: ${e?.type || e}`),
    });
    modus = 'gast'; raumCode = code;
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
};
function gastDaten(d) {
  if (!d || typeof d !== 'object') return;
  if (d.typ === 'willkommen') { meineId = d.id; hinweis(''); lobbyZeigen(false); }
  else if (d.typ === 'lobby') { lobbyListe(d.liste || []); if (!rennen) lobbyZeigen(false, d.strecke); }
  else if (d.typ === 'start') rennenLos(d.liste, d.strecke, 'gast', (m) => raum?.senden(m));
  else if (d.typ === 'voll') hinweis('Der Raum ist voll oder das Rennen läuft schon.');
  else rennen?.empfangen(d);
}
