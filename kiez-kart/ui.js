// Kiez-Kart – Menü, Fahrer-, Strecken-, Cup- und Klassenwahl, Grand Prix, Online-Lobby und Ergebnis.
// Bei jeder Änderung ?v= in ALLEN Imports und in index.html hochzählen (sonst mischt das Handy alte und neue Dateien).
import * as P from './physik.js?v=5';
import { STRECKEN, FAHRER, CUPS, KLASSEN, PUNKTE } from './strecken.js?v=5';
import { rennenStarten } from './rennen.js?v=5';
import { portraet, kopfBild } from './gesichter.js?v=5';
import { ton } from './klang.js?v=5';
import { raumOeffnen, raumBeitreten, neuerCode } from './netz.js?v=5';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const speicher = {
  lesen: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};
const farbeCss = (f) => `#${Number(f).toString(16).padStart(6, '0')}`;
const zeitText = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`);
const strecke = (id) => STRECKEN.find((s) => s.id === id) || STRECKEN[0];
const cup = (id) => CUPS.find((c) => c.id === id);
const klasse = (id) => KLASSEN.find((k) => k.id === id) || KLASSEN[1];

let modus = null;          // solo | host | gast
let raum = null, raumCode = '';
let plaetze = [];          // Gastgeber: { id, name, avatar, farbe, bot, conn }
let rennen = null;
let meineId = 'p0';
let gp = null;             // Grand Prix: { cupId, nr, punkte: {id: n}, teilnehmer }
let gastGp = null;         // Gast: zuletzt empfangener Zwischenstand
let fahrerNr = Math.min(FAHRER.length - 1, Number(speicher.lesen('kk-fahrer')) || 0);
let auswahl = speicher.lesen('kk-auswahl') || 'cup:kiez';     // 'cup:<id>' oder 'strecke:<id>'
let klasseId = speicher.lesen('kk-klasse') || 'schnell';
if (!/^(cup|strecke):/.test(auswahl) || (auswahl.startsWith('cup:') && !cup(auswahl.slice(4)))) auswahl = 'cup:kiez';

// ---------- Seiten ----------
const SEITEN = ['startSeite', 'lobbySeite', 'ergebnisSeite'];
// Querformat wie bei Handy-Spielen (Brawl-Stars-Art): beim Spielstart Vollbild + Querformat sperren (Android/Chrome).
// Wo das nicht geht (iPhone/Safari), dreht das CSS das Spielbild, solange das Handy hochkant gehalten wird.
function querformat() {
  try {
    const sperren = () => screen.orientation?.lock?.('landscape').catch(() => {});
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(sperren, () => {});
    else sperren();
  } catch { /* kein Vollbild möglich - CSS übernimmt */ }
}
function querformatFrei() {
  try { screen.orientation?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch { /* egal */ }
}
function zeige(id) {
  const imRennen = id === 'rennSeite';
  if (imRennen) querformat(); else if (id === 'startSeite') querformatFrei();
  $('menue').classList.toggle('versteckt', imRennen); $('rennSeite').classList.toggle('versteckt', !imRennen);
  document.body.classList.toggle('rennt', imRennen);
  SEITEN.forEach((s) => $(s).classList.toggle('versteckt', s !== id)); window.scrollTo(0, 0);
}
const hinweis = (t) => { $('hinweis').textContent = t; };
const sichtbar = (id) => !$(id).classList.contains('versteckt');

$('name').value = speicher.lesen('kk-name') || '';
function fahrerZeichnen() {
  $('fahrer').innerHTML = FAHRER.map((f, i) => `<button class="${i === fahrerNr ? 'an' : ''}" data-i="${i}"><img src="${portraet(f)}" alt="">${esc(f.name)}<i style="background:${farbeCss(f.farbe)}"></i></button>`).join('');
}
$('fahrer').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { fahrerNr = Number(b.dataset.i); speicher.schreiben('kk-fahrer', fahrerNr); fahrerZeichnen(); } };

// Auswahl (Cup oder Einzelstrecke) und Klasse – auf der Startseite und in der Lobby des Gastgebers
function auswahlHtml(klein) {
  const cups = CUPS.map((c) => `<button class="strecke cupk ${auswahl === `cup:${c.id}` ? 'an' : ''}" data-a="cup:${c.id}"><big>${c.emoji} ${esc(c.name)}</big>${klein ? '' : `<span>Grand Prix · ${c.strecken.length} Rennen: ${c.strecken.map((s) => strecke(s).emoji).join(' ')}</span>`}</button>`).join('');
  const strecken = STRECKEN.map((s) => `<button class="strecke ${auswahl === `strecke:${s.id}` ? 'an' : ''}" data-a="strecke:${s.id}"><big>${s.emoji} ${esc(s.name)}</big>${klein ? '' : `<span>${esc(s.beschreibung)}</span>`}</button>`).join('');
  const klassen = KLASSEN.map((k) => `<button class="klasse ${k.id === klasseId ? 'an' : ''}" data-k="${k.id}">${k.name}</button>`).join('');
  return `<p class="unterkopf">🏆 Grand Prix</p><div class="raster">${cups}</div><p class="unterkopf">🏁 Einzelrennen</p><div class="raster">${strecken}</div><p class="unterkopf">⚡ Tempo</p><div class="klassen">${klassen}</div>`;
}
function auswahlZeichnen() { $('auswahl').innerHTML = auswahlHtml(false); if (modus === 'host') $('lobbyAuswahl').innerHTML = auswahlHtml(true); }
function auswahlKlick(e) {
  const a = e.target.closest('[data-a]'), k = e.target.closest('[data-k]');
  if (a) { auswahl = a.dataset.a; speicher.schreiben('kk-auswahl', auswahl); }
  if (k) { klasseId = k.dataset.k; speicher.schreiben('kk-klasse', klasseId); }
  if (a || k) { auswahlZeichnen(); if (modus === 'host') lobbySenden(); }
}
$('auswahl').onclick = auswahlKlick; $('lobbyAuswahl').onclick = auswahlKlick;
const auswahlText = (a = auswahl, kid = klasseId) => {
  const k = klasse(kid).name;
  if (a.startsWith('cup:')) { const c = cup(a.slice(4)) || CUPS[0]; return `${c.emoji} ${c.name} (${c.strecken.length} Rennen) · ${k}`; }
  const s = strecke(a.slice(8)); return `${s.emoji} ${s.name} · ${k}`;
};
fahrerZeichnen(); auswahlZeichnen();

function meinName() {
  const n = $('name').value.trim().slice(0, 14);
  if (!n) { hinweis('Bitte zuerst oben deinen Namen eingeben.'); $('name').focus(); window.scrollTo(0, 0); return null; }
  speicher.schreiben('kk-name', n); return n;
}
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('code').value = einladung.toUpperCase().slice(0, 5); hinweis('Du wurdest eingeladen! Namen eingeben, Fahrer wählen und „Beitreten“ tippen.'); }

function konfetti() {
  const farben = ['#ffd23f', '#ff4f8b', '#3ad0ff', '#3ccf5b', '#fff'];
  $('konfetti').innerHTML = Array.from({ length: 90 }, () => `<i style="left:${Math.random() * 100}%;background:${farben[Math.floor(Math.random() * farben.length)]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('konfetti').innerHTML = ''; }, 4800);
}
function aufraeumen() { rennen?.stoppen(); rennen = null; raum?.schliessen(); raum = null; modus = null; gp = null; gastGp = null; }
$('zurStart').onclick = () => { aufraeumen(); auswahlZeichnen(); zeige('startSeite'); };

// ---------- Rennen starten ----------
function bots(anzahl, belegt) {
  const frei = FAHRER.filter((f) => !belegt.includes(f.avatar));
  return Array.from({ length: anzahl }, (_, i) => { const f = frei[i % frei.length]; return { id: `bot${i}`, name: f.name, avatar: f.avatar, farbe: f.farbe, bot: true }; });
}
function kartsBauen(liste, str, kid) {
  const kl = klasse(kid);
  const karts = liste.map((p, i) => P.neuerKart({ ...p, staerke: p.bot ? Math.min(1, [0.95, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58][i % 7] * kl.bots) : 1 }));
  karts.forEach((k) => { k.faktor = kl.faktor; });
  P.startAufstellen(karts, str);
  return karts;
}
function rennenLos(liste, sid, rolle, senden, kid, titel = '') {
  const def = strecke(sid);
  const str = P.streckeBauen(def);
  const karts = kartsBauen(liste, str, kid);
  rennen?.stoppen();
  zeige('rennSeite');
  rennen = rennenStarten({ strecke: str, karts, meineId, rolle, senden, beiEnde: ergebnisZeigen, musikNr: STRECKEN.indexOf(def), titel });
}
const gpTitel = () => { const c = cup(gp.cupId), s = strecke(c.strecken[gp.nr]); return `${c.emoji} Rennen ${gp.nr + 1}/${c.strecken.length} · ${s.emoji} ${s.name}`; };
function soloLos() {
  if (gp) { rennenLos(gp.teilnehmer, cup(gp.cupId).strecken[gp.nr], 'solo', undefined, klasseId, gpTitel()); return; }
  const sid = auswahl.slice(8);
  rennenLos(plaetzeSolo, sid, 'solo', undefined, klasseId, `${strecke(sid).emoji} ${strecke(sid).name}`);
}
let plaetzeSolo = [];
$('btnBots').onclick = () => {
  const n = meinName(); if (!n) return;
  aufraeumen(); modus = 'solo'; meineId = 'p0';
  const f = FAHRER[fahrerNr];
  plaetzeSolo = [...bots(7, [f.avatar]), { id: 'p0', name: n, avatar: f.avatar, farbe: f.farbe, bot: false }];   // du startest von hinten
  if (auswahl.startsWith('cup:')) gp = { cupId: auswahl.slice(4), nr: 0, punkte: {}, teilnehmer: plaetzeSolo };
  soloLos();
};

// ---------- Ergebnis und Grand-Prix-Wertung ----------
function gpWerten(liste) {
  const c = cup(gp.cupId), plus = {};
  liste.forEach((s, i) => { plus[s.id] = PUNKTE[i] || 0; gp.punkte[s.id] = (gp.punkte[s.id] || 0) + plus[s.id]; });
  gp.nr++;
  const stand = gp.teilnehmer.map((t) => ({ id: t.id, name: t.name, avatar: t.avatar, bot: t.bot, punkte: gp.punkte[t.id] || 0, plus: plus[t.id] || 0 }))
    .sort((a, b) => b.punkte - a.punkte);
  return { titel: `${c.emoji} ${c.name}`, nr: gp.nr, von: c.strecken.length, fertig: gp.nr >= c.strecken.length, stand,
    naechste: gp.nr < c.strecken.length ? strecke(c.strecken[gp.nr]) : null };
}
function gpZeichnen(w) {
  if (!w) { $('gpBox').classList.add('versteckt'); return; }
  $('gpBox').classList.remove('versteckt');
  $('gpTitel').textContent = w.fertig ? `${w.titel} – Endstand` : `${w.titel} – Wertung nach Rennen ${w.nr}/${w.von}`;
  $('gpListe').innerHTML = w.stand.map((s, i) => `<li class="${s.id === meineId ? 'ich' : ''}"><span>${i + 1}.</span> ${kopfBild(s.avatar)} ${esc(s.name)}${s.bot ? ' 🤖' : ''}<small>+${Number(s.plus) || 0} · <b>${Number(s.punkte) || 0} P</b></small></li>`).join('');
  const platz = w.stand.findIndex((s) => s.id === meineId);
  $('pokal').classList.toggle('versteckt', !w.fertig);
  if (w.fertig) {
    $('pokal').innerHTML = platz < 3 ? `<div class="pokalBild">${['🏆', '🥈', '🥉'][platz]}</div><b>${['GOLD-POKAL! Du hast den Cup gewonnen!', 'Silber! Starker 2. Platz im Cup!', 'Bronze! Platz 3 im Cup!'][platz]}</b>`
      : `<div class="pokalBild">🏅</div><b>Platz ${platz + 1} im Cup – nächstes Mal holst du den Pokal!</b>`;
    if (platz < 3) { konfetti(); ton('start'); }
  }
  const kn = $('nochmal');
  if (modus === 'gast') return;
  kn.textContent = w.fertig ? '🔁 Neuer Grand Prix' : `▶ Nächstes Rennen: ${w.naechste.emoji} ${w.naechste.name}`;
}
function ergebnisZeigen(liste) {
  rennen?.stoppen(); rennen = null;
  if (!liste) { if (modus === 'host' || modus === 'gast') aufraeumen(); gp = null; auswahlZeichnen(); zeige('startSeite'); return; }
  zeige('ergebnisSeite');
  const reihe = [liste[1], liste[0], liste[2]].map((s, k) => (s ? { s, stufe: [2, 1, 3][k] } : null)).filter(Boolean);
  $('podest').innerHTML = reihe.map(({ s, stufe }) => `<div class="stufe p${stufe}"><div class="a">${kopfBild(s.avatar, 'gross')}</div><div class="nm">${esc(s.name)}</div><div class="pk">${s.fertig ? zeitText(s.zeit) : 'nicht im Ziel'}</div><div class="koerper">${stufe}</div></div>`).join('');
  $('ergebnisListe').innerHTML = liste.map((s, i) => `<li class="${s.id === meineId ? 'ich' : ''}"><span>${i + 1}.</span> ${kopfBild(s.avatar)} ${esc(s.name)}${s.bot ? ' 🤖' : ''}<small>${s.fertig ? zeitText(s.zeit) : 'nicht im Ziel'}</small></li>`).join('');
  const platz = liste.findIndex((s) => s.id === meineId);
  $('ergebnisTitel').textContent = platz === 0 ? '🏆 Du hast gewonnen!' : `🏁 Platz ${platz + 1}`;
  $('nochmal').classList.toggle('versteckt', modus === 'gast');
  $('nochmal').textContent = '🔁 Nochmal';
  if (platz === 0) { konfetti(); ton('los'); }
  if (gp && modus !== 'gast') {
    const w = gpWerten(liste); gpZeichnen(w);
    if (modus === 'host') raum?.alle({ typ: 'gpstand', w });
    if (w.fertig) gp = null;
  } else gpZeichnen(modus === 'gast' ? gastGp : null);
}
$('nochmal').onclick = () => {
  if (modus === 'solo') { if (gp) soloLos(); else $('btnBots').onclick(); }
  else if (modus === 'host') {
    plaetze = plaetze.filter((p, i) => i === 0 || p.bot || p.conn);
    if (gp) rennenHostStarten(); else { lobbyZeigen(true); lobbySenden(); }
  }
};

// ---------- Online: Gastgeber ----------
const lobbyListe = (liste) => { $('lobbyListe').innerHTML = liste.map((p, i) => `<li>${kopfBild(p.avatar)} ${esc(p.name)}<i style="width:22px;height:6px;border-radius:3px;background:${farbeCss(p.farbe)}"></i><small>${p.bot ? 'Bot' : i === 0 ? '👑 Gastgeber' : ''}</small></li>`).join(''); };
function lobbyZeigen(gastgeber, a = auswahl, kid = klasseId) {
  zeige('lobbySeite'); $('lobbyCode').textContent = raumCode;
  $('hostKnoepfe').classList.toggle('versteckt', !gastgeber); $('lobbyAuswahl').classList.toggle('versteckt', !gastgeber);
  if (gastgeber) $('lobbyAuswahl').innerHTML = auswahlHtml(true);
  $('lobbyInfo').textContent = `${gastgeber ? 'Schick den Link an deine Freunde (bis zu 8 Fahrer). ' : 'Du bist drin! Warte auf den Start. '}${auswahlText(a, kid)} · ${P.RUNDEN} Runden`;
}
function lobbySenden() {
  const liste = plaetze.map(({ id, name, avatar, farbe, bot }) => ({ id, name, avatar, farbe, bot }));
  lobbyListe(liste); raum?.alle({ typ: 'lobby', liste, auswahl, klasse: klasseId });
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
  if (rennen || gp || plaetze.length >= 8) { raum.an(conn, { typ: 'voll' }); return; }
  const f = FAHRER[Number(d.fahrer)] || FAHRER[0];
  const id = `p${gastZaehler++}`; conn.kid = id;
  plaetze.push({ id, name: String(d.name || 'Gast').slice(0, 14), avatar: f.avatar, farbe: f.farbe, bot: false, conn });
  raum.aufnehmen(conn); raum.an(conn, { typ: 'willkommen', id, code: raumCode }); lobbySenden();
}
function botDazu() { const [b] = bots(1, plaetze.map((p) => p.avatar)); plaetze.push({ ...b, id: `bot${plaetze.length}`, conn: null }); }
$('botDazu').onclick = () => { if (plaetze.length < 8) { botDazu(); lobbySenden(); } };
$('auffuellen').onclick = () => { while (plaetze.length < 8) botDazu(); lobbySenden(); };
function rennenHostStarten() {
  const liste = plaetze.map(({ id, name, avatar, farbe, bot }) => ({ id, name, avatar, farbe, bot }));
  const sid = gp ? cup(gp.cupId).strecken[gp.nr] : auswahl.slice(8);
  const titel = gp ? gpTitel() : `${strecke(sid).emoji} ${strecke(sid).name}`;
  raum.alle({ typ: 'start', liste, strecke: sid, klasse: klasseId, titel });
  rennenLos(liste, sid, 'host', (m) => raum?.alle(m), klasseId, titel);
}
$('losGehts').onclick = () => {
  if (plaetze.length < 2) { $('lobbyInfo').textContent = 'Mindestens 2 Fahrer – lad Freunde ein oder nimm Bots dazu.'; return; }
  gp = auswahl.startsWith('cup:') ? { cupId: auswahl.slice(4), nr: 0, punkte: {}, teilnehmer: plaetze.map(({ id, name, avatar, bot }) => ({ id, name, avatar, bot })) } : null;
  rennenHostStarten();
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
  else if (d.typ === 'lobby') { lobbyListe(d.liste || []); if (!rennen) lobbyZeigen(false, String(d.auswahl || ''), String(d.klasse || '')); }
  else if (d.typ === 'start') { gastGp = null; rennenLos(d.liste, String(d.strecke), 'gast', (m) => raum?.senden(m), String(d.klasse), String(d.titel || '').slice(0, 80)); }
  else if (d.typ === 'gpstand' && d.w && Array.isArray(d.w.stand)) { gastGp = d.w; if (sichtbar('ergebnisSeite')) gpZeichnen(gastGp); }
  else if (d.typ === 'voll') hinweis('Der Raum ist voll oder das Rennen läuft schon.');
  else rennen?.empfangen(d);
}
