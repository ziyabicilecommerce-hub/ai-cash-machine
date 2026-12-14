// Deutsch-Arena – Oberfläche. Modi: training (allein, ohne Zeit), bots (1 vs 1 vs 1 gegen 2 Bots),
// host (Online-Gastgeber = Spielleiter), gast (online, schickt nur Antworten), einstufung (Niveau-Test A2 → C2).
// Bei jeder Änderung ?v= in ALLEN Imports und in index.html hochzählen (sonst mischt das Handy alte und neue Dateien).
import * as S from './spiel.js?v=1';
import { raumOeffnen, raumBeitreten, neuerCode } from './netz.js?v=1';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AVATARE = ['🦊', '🐼', '🐸', '🐯', '🦁', '🐨', '🐙', '🦄'];
const speicher = {
  lesen: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};
const NIVEAU_TEXT = {
  A1: 'Du verstehst einfache Wörter und Sätze. A2 ist schon ganz nah – trainier weiter!',
  A2: 'Du kommst im Alltag gut zurecht: einkaufen, Termine machen, einfache Gespräche.',
  B1: 'Du sprichst über Erfahrungen, Pläne und Meinungen und verstehst das Wichtigste in klaren Texten.',
  B2: 'Du verstehst auch anspruchsvolle Texte und unterhältst dich spontan und fließend.',
  C1: 'Du drückst dich flüssig und präzise aus – auch im Studium und im Beruf.',
  C2: 'Du verstehst praktisch alles und triffst feinste Bedeutungsunterschiede – fast wie Muttersprache.',
};

let modus = null;            // training | bots | host | gast | einstufung
let ich = 0;                 // mein Platz im Spiel
let st = null;               // Spielzustand – nur beim Spielleiter (training, bots, host)
let raum = null;             // host: offener Raum · gast: Verbindung zum Gastgeber
let raumCode = '';
let plaetze = [];            // Lobby des Gastgebers: { name, avatar, bot, conn }
let einstellung = { niveau: 'leiter', anzahl: 10, dauer: 20000 };
let timer = null, uhr = null, frageStart = 0, ankunft = 0;
let aktuell = null, meineWahl = null, ein = null;
let avatar = speicher.lesen('arena-avatar') || AVATARE[0];
let tonAn = speicher.lesen('arena-ton') !== 'aus';

// ---------- Seiten, Name, Avatar ----------
const SEITEN = ['startSeite', 'optionenSeite', 'lobbySeite', 'spielSeite', 'endeSeite', 'einstufungSeite'];
function zeige(id) { SEITEN.forEach((s) => $(s).classList.toggle('versteckt', s !== id)); window.scrollTo(0, 0); }
const sichtbar = (id) => !$(id).classList.contains('versteckt');
const hinweis = (t) => { $('hinweis').textContent = t; };
function banner(t) { $('banner').textContent = t; $('banner').classList.remove('versteckt'); }

$('name').value = speicher.lesen('arena-name') || '';
function avatareZeichnen() { $('avatare').innerHTML = AVATARE.map((a) => `<button class="ava ${a === avatar ? 'an' : ''}" data-a="${a}">${a}</button>`).join(''); }
$('avatare').onclick = (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { avatar = a; speicher.schreiben('arena-avatar', a); avatareZeichnen(); } };
avatareZeichnen();
function meinName() {
  const n = $('name').value.trim().slice(0, 14);
  if (!n) { hinweis('Bitte zuerst oben deinen Namen eingeben.'); $('name').focus(); return null; }
  speicher.schreiben('arena-name', n); return n;
}
function niveauAnzeigen() {
  const n = speicher.lesen('arena-niveau');
  $('meinNiveau').classList.toggle('versteckt', !n);
  if (n) $('meinNiveau').innerHTML = `Dein letzter Einstufungstest: <span class="badge n-${esc(n)}">${esc(n)}</span>`;
}
niveauAnzeigen();
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('code').value = einladung.toUpperCase().slice(0, 5); hinweis('Du wurdest eingeladen! Namen eingeben und „Beitreten“ tippen.'); }

$('tonKnopf').textContent = tonAn ? '🔊' : '🔇';
$('tonKnopf').onclick = () => { tonAn = !tonAn; speicher.schreiben('arena-ton', tonAn ? 'an' : 'aus'); $('tonKnopf').textContent = tonAn ? '🔊' : '🔇'; };
let audio = null;
function ton(gut) {
  if (!tonAn) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(); const g = audio.createGain(); const t = audio.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(gut ? 660 : 220, t); o.frequency.exponentialRampToValueAtTime(gut ? 990 : 150, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.4);
  } catch { /* kein Ton möglich */ }
}
function konfetti() {
  const farben = ['#ff5d73', '#4d7cff', '#ffb627', '#19c39a', '#ff4fd8', '#fff'];
  $('konfetti').innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${farben[Math.floor(Math.random() * farben.length)]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('konfetti').innerHTML = ''; }, 4800);
}

// ---------- Einstellungen ----------
const NIVEAU_CHIPS = [['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1'], ['C2', 'C2'], ['leiter', '🪜 Leiter A2→C2']];
function chips(id, werte, schluessel) {
  $(id).innerHTML = werte.map(([w, t]) => `<button class="chip ${einstellung[schluessel] === w ? 'an' : ''}" data-w="${w}">${t}</button>`).join('');
  $(id).onclick = (e) => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    einstellung[schluessel] = typeof einstellung[schluessel] === 'number' ? Number(b.dataset.w) : b.dataset.w;
    chips(id, werte, schluessel);
  };
}
function optionenZeigen(titel) {
  $('optTitel').textContent = titel;
  chips('chipNiveau', NIVEAU_CHIPS, 'niveau');
  chips('chipAnzahl', [[10, '10'], [15, '15'], [20, '20']], 'anzahl');
  chips('chipZeit', [[15000, '15 s'], [20000, '20 s'], [30000, '30 s']], 'dauer');
  $('zeitWahl').classList.toggle('versteckt', modus === 'training');
  zeige('optionenSeite');
}
$('btnHost').onclick = () => { if (meinName()) { modus = 'host'; optionenZeigen('⚔️ Online-Duell erstellen'); } };
$('btnBots').onclick = () => { if (meinName()) { modus = 'bots'; optionenZeigen('🤖 Gegen 2 Bots'); } };
$('btnTraining').onclick = () => { if (meinName()) { modus = 'training'; optionenZeigen('🎯 Training'); } };
$('btnEinstufung').onclick = () => einstufungStarten();
$('btnBeitreten').onclick = () => beitreten();
$('optZurueck').onclick = () => zeige('startSeite');
$('optWeiter').onclick = () => (modus === 'host' ? raumErstellen() : lokalStarten());
$('zurStart').onclick = () => { aufraeumen(); zeige('startSeite'); };
$('einstufungStart').onclick = () => { niveauAnzeigen(); zeige('startSeite'); };
$('einstufungTraining').onclick = () => {
  const n = ein?.ergebnis; einstellung.niveau = S.NIVEAUS.includes(n) ? S.NIVEAUS[Math.min(S.NIVEAUS.indexOf(n) + 1, 4)] : 'A2';
  modus = 'training'; if (meinName()) optionenZeigen('🎯 Training');
};
function aufraeumen() { clearTimeout(timer); clearInterval(uhr); raum?.schliessen(); raum = null; st = null; modus = null; aktuell = null; }

// ---------- Spielleiter: Training, Bots, Online-Gastgeber ----------
function lokalStarten() {
  const n = meinName(); if (!n) return;
  const spieler = [S.neuerSpieler(n, avatar)];
  if (modus === 'bots') S.BOT_NAMEN.slice(0, 2).forEach(([bn, ba], i) => spieler.push(S.neuerSpieler(bn, ba, true, [0.85, 0.72][i])));
  ich = 0; spielStarten(spieler);
}
function spielStarten(spieler) {
  st = S.neuesSpiel(spieler, { ...einstellung, dauer: modus === 'training' ? 0 : einstellung.dauer });
  frageStarten();
}
const kurz = () => st.spieler.map((s, i) => ({ name: s.name, avatar: s.avatar, punkte: s.punkte, serie: s.serie, bot: s.bot, weg: s.weg, fertig: !!st.antworten[i] }));
function oeffentlich() {
  const f = st.fragen[st.nr];
  return { typ: 'frage', nr: st.nr, gesamt: st.fragen.length, niveau: f.niveau, art: f.typ, text: f.text || '', frage: f.frage, optionen: f.optionen, dauer: st.dauer, spieler: kurz() };
}
const senden = (m) => { if (modus === 'host') raum?.alle(m); };

function frageStarten() {
  const m = oeffentlich();
  frageStart = performance.now();
  senden(m); frageZeigen(m);
  const f = st.fragen[st.nr];
  st.spieler.forEach((s, i) => {
    if (!s.bot) return;
    const b = S.botAntwort(s, f, st.dauer || 10000);
    setTimeout(() => eingang(i, b.wahl, b.ms, m.nr), b.ms);
  });
  clearTimeout(timer);
  if (st.dauer) timer = setTimeout(aufloesenJetzt, st.dauer + 700);
}
function eingang(platz, wahl, ms, nr) {
  if (!st || st.phase !== 'frage' || nr !== st.nr) return;
  const vergangen = performance.now() - frageStart;
  const zeit = Math.min(Number.isFinite(Number(ms)) ? Number(ms) : vergangen, vergangen);
  if (!S.antworten(st, platz, Number(wahl), zeit)) return;
  senden({ typ: 'stand', spieler: kurz() }); leiste(kurz());
  if (S.alleGeantwortet(st)) aufloesenJetzt();
}
function aufloesenJetzt() {
  if (!st || st.phase !== 'frage') return;
  clearTimeout(timer);
  const erg = S.aufloesen(st); const f = st.fragen[st.nr];
  const m = { typ: 'aufloesung', nr: st.nr, richtig: f.richtig, erklaerung: f.erklaerung, erg, spieler: kurz(), letzte: st.nr === st.fragen.length - 1 };
  senden(m); aufloesungZeigen(m);
  if (modus === 'training') $('weiter').classList.remove('versteckt');
  else timer = setTimeout(naechste, 5500);
}
function naechste() {
  if (!st) return;
  clearTimeout(timer);
  if (S.weiter(st) === 'ende') {
    const m = { typ: 'ende', gesamt: st.fragen.length, rangliste: S.rangliste(st).map(({ name, avatar: a, punkte, richtig, besteSerie, platz }) => ({ name, avatar: a, punkte, richtig, besteSerie, platz })) };
    senden(m); endeZeigen(m);
  } else frageStarten();
}
$('weiter').onclick = () => {
  $('weiter').classList.add('versteckt');
  if (modus === 'einstufung') { if (ein.fertig) einstufungErgebnis(); else einstufungFrage(); } else naechste();
};
$('nochmal').onclick = () => {
  if (modus === 'host') { st = null; plaetze = plaetze.filter((p) => p.bot || p.conn || plaetze.indexOf(p) === 0); plaetze.forEach((p, i) => { if (p.conn) { p.conn.platz = i; raum.an(p.conn, { typ: 'willkommen', platz: i, code: raumCode }); } }); lobbyZeigen(true); lobbySenden(); }
  else if (modus === 'gast') zeige('lobbySeite');
  else optionenZeigen($('optTitel').textContent);
};

// ---------- Anzeige (gleich für Spielleiter und Gäste) ----------
function leiste(spieler, erg) {
  $('leiste').classList.toggle('versteckt', !spieler?.length);
  $('leiste').innerHTML = (spieler || []).map((s, i) => `<div class="sp ${i === ich ? 'ich' : ''} ${s.weg ? 'weg' : ''}">
    <span class="ava2">${esc(s.avatar)}</span> <span class="n">${esc(s.name)}${s.serie > 1 ? ` 🔥${s.serie}` : ''}</span><b>${s.punkte}</b>
    ${erg ? `<span class="ok">${erg[i]?.ok ? '✅' : erg[i]?.wahl === null ? '⏰' : '❌'}</span>${erg[i]?.p ? `<span class="plus">+${erg[i].p}</span>` : ''}` : (s.fertig ? '<span class="ok">✔️</span>' : '')}
  </div>`).join('');
}
function frageZeigen(m) {
  aktuell = m; meineWahl = null; ankunft = performance.now();
  $('banner').classList.add('versteckt');
  zeige('spielSeite');
  $('fortschritt').textContent = `Frage ${m.nr + 1}/${m.gesamt}`;
  $('niveau').textContent = m.niveau; $('niveau').className = `badge n-${m.niveau}`;
  $('art').textContent = S.TYP_NAME[m.art] || m.art;
  $('lesetext').classList.toggle('versteckt', !m.text); $('lesetext').textContent = m.text;
  $('frage').textContent = m.frage;
  $('antworten').classList.remove('gesperrt');
  $('antworten').innerHTML = m.optionen.map((o, i) => `<button class="antwort f${i}" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('');
  $('erklaerung').classList.add('versteckt'); $('weiter').classList.add('versteckt'); $('gleich').textContent = '';
  leiste(m.spieler);
  uhrStarten(m.dauer);
}
function uhrStarten(dauer) {
  clearInterval(uhr);
  $('zeitbox').classList.toggle('versteckt', !dauer);
  if (!dauer) return;
  const start = performance.now();
  const takt = () => {
    const rest = Math.max(0, dauer - (performance.now() - start));
    $('zeit').style.width = `${(rest / dauer) * 100}%`;
    $('zeit').classList.toggle('knapp', rest < 5000);
    if (!rest) { clearInterval(uhr); $('antworten').classList.add('gesperrt'); }
  };
  takt(); uhr = setInterval(takt, 100);
}
$('antworten').onclick = (e) => {
  const b = e.target.closest('[data-i]');
  if (!b || meineWahl !== null || !aktuell || $('antworten').classList.contains('gesperrt')) return;
  meineWahl = Number(b.dataset.i);
  b.classList.add('gewaehlt'); $('antworten').classList.add('gesperrt');
  const ms = performance.now() - ankunft;
  if (modus === 'gast') raum?.senden({ typ: 'antwort', nr: aktuell.nr, wahl: meineWahl, ms });
  else if (modus === 'einstufung') einstufungAntwort(meineWahl);
  else eingang(ich, meineWahl, ms, aktuell.nr);
};
function aufloesungZeigen(m) {
  clearInterval(uhr); $('antworten').classList.add('gesperrt');
  const knoepfe = [...$('antworten').children];
  const meine = m.erg?.[ich];
  const gewaehlt = meine ? meine.wahl : meineWahl;
  knoepfe.forEach((b, i) => {
    b.classList.toggle('richtig', i === m.richtig);
    b.classList.toggle('falsch', i === gewaehlt && i !== m.richtig);
    b.classList.toggle('blass', i !== m.richtig && i !== gewaehlt);
  });
  (m.erg || []).forEach((r, p) => {
    if (r.wahl !== null && knoepfe[r.wahl] && m.spieler?.[p]) knoepfe[r.wahl].insertAdjacentHTML('beforeend', `<i class="wer">${esc(m.spieler[p].avatar)}</i>`);
  });
  const serie = m.spieler?.[ich]?.serie || 0;
  $('ergebnis').innerHTML = meine?.ok ? `✅ Richtig!${meine.p ? ` <span style="color:#6dffb6">+${meine.p}</span>` : ''}${serie > 1 ? ` · 🔥 ${serie} in Folge` : ''}`
    : meine && meine.wahl === null ? '⏰ Zeit abgelaufen!' : '❌ Leider falsch';
  $('erklaerungText').textContent = m.erklaerung;
  $('erklaerung').classList.remove('versteckt');
  requestAnimationFrame(() => $('erklaerung').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  if (m.spieler?.length) leiste(m.spieler, m.erg);
  if (modus !== 'training' && modus !== 'einstufung') $('gleich').textContent = m.letzte ? 'Gleich kommt das Ergebnis …' : 'Gleich geht es weiter …';
  ton(!!meine?.ok);
}
function endeZeigen(m) {
  clearInterval(uhr); zeige('endeSeite');
  const r = m.rangliste; const plaetzeText = ['🥇', '🥈', '🥉'];
  const reihenfolge = [r[1], r[0], r[2]].map((s, k) => (s ? { s, stufe: [2, 1, 3][k] } : null)).filter(Boolean);
  $('podest').innerHTML = reihenfolge.map(({ s, stufe }) => `<div class="stufe p${stufe}"><div class="a">${esc(s.avatar)}</div><div class="nm">${esc(s.name)}</div><div class="pk">${s.punkte} Punkte</div><div class="koerper">${stufe}</div></div>`).join('');
  $('endeListe').innerHTML = r.slice(3).map((s, i) => `<div class="lobby"><li>${i + 4}. ${esc(s.avatar)} ${esc(s.name)} – ${s.punkte}</li></div>`).join('');
  const meinPlatz = r.findIndex((s) => s.platz === ich); const mich = r[meinPlatz];
  $('endeTitel').textContent = r.length === 1 ? '🏁 Training geschafft!' : meinPlatz === 0 ? '🏆 Du hast gewonnen!' : `${plaetzeText[meinPlatz] || '🎮'} Platz ${meinPlatz + 1}`;
  if (mich) $('endeStatistik').textContent = `Du: ${mich.richtig} von ${m.gesamt} richtig · beste Serie ${mich.besteSerie} · ${mich.punkte} Punkte`;
  $('nochmal').classList.toggle('versteckt', modus === 'gast');
  if (meinPlatz === 0) konfetti();
}

// ---------- Online: Gastgeber ----------
const lobbyListe = (liste) => { $('lobbyListe').innerHTML = liste.map((p, i) => `<li>${esc(p.avatar)} ${esc(p.name)}${p.bot ? ' <small>· Bot</small>' : ''}${i === 0 ? ' <small>· 👑 Gastgeber</small>' : ''}</li>`).join(''); };
const einstellungText = (e) => `${e.niveau === 'leiter' ? '🪜 Leiter A2→C2' : `Niveau ${e.niveau}`} · ${e.anzahl} Fragen · ${e.dauer / 1000} s pro Frage`;
function lobbyZeigen(gastgeber, e = einstellung) {
  zeige('lobbySeite');
  $('lobbyCode').textContent = raumCode;
  $('hostKnoepfe').classList.toggle('versteckt', !gastgeber);
  $('lobbyInfo').textContent = gastgeber ? `Schick den Link an deine Freunde (bis zu ${S.MAX_SPIELER - 1}). ${einstellungText(e)}` : `Du bist drin! Warte, bis der Gastgeber startet. ${einstellungText(e)}`;
}
function lobbySenden() {
  const liste = plaetze.map(({ name, avatar: a, bot }) => ({ name, avatar: a, bot }));
  lobbyListe(liste); raum?.alle({ typ: 'lobby', liste, einstellung });
}
$('teilen').onclick = async () => {
  const url = `${location.origin}${location.pathname}?raum=${raumCode}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Deutsch-Arena', text: `Deutsch-Duell gegen mich! Raum ${raumCode}`, url });
    else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert ✓'; }
  } catch { /* abgebrochen */ }
};
async function raumErstellen() {
  const n = meinName(); if (!n) return;
  zeige('startSeite'); hinweis('Raum wird erstellt …');
  raumCode = neuerCode();
  try {
    raum = await raumOeffnen(raumCode, {
      offen: () => { hinweis(''); ich = 0; plaetze = [{ name: n, avatar, bot: false, conn: null }]; lobbyZeigen(true); lobbySenden(); },
      hallo: gastHallo,
      daten: (conn, d) => { if (d?.typ === 'antwort' && Number.isInteger(conn.platz)) eingang(conn.platz, d.wahl, d.ms, d.nr); },
      weg: gastWeg,
      fehler: (e) => hinweis(e?.type === 'unavailable-id' ? 'Code schon vergeben – bitte nochmal versuchen.' : `Online-Fehler: ${e?.type || e}`),
    });
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
}
function gastHallo(conn, d) {
  const name = String(d.name || 'Gast').slice(0, 14); const ava = AVATARE.includes(d.avatar) ? d.avatar : '🙂';
  const zurueck = st ? st.spieler.findIndex((s, i) => i > 0 && s.weg && s.name === name) : -1;
  if (zurueck > 0) { conn.platz = zurueck; plaetze[zurueck].conn = conn; st.spieler[zurueck].weg = false; }
  else if (!st && plaetze.length < S.MAX_SPIELER) { plaetze.push({ name, avatar: ava, bot: false, conn }); conn.platz = plaetze.length - 1; }
  else { raum.an(conn, { typ: 'voll' }); return; }
  raum.aufnehmen(conn);
  raum.an(conn, { typ: 'willkommen', platz: conn.platz, code: raumCode });
  if (st && st.phase === 'frage') raum.an(conn, oeffentlich()); else lobbySenden();
}
function gastWeg(conn) {
  const p = conn.platz; if (!Number.isInteger(p) || plaetze[p]?.conn !== conn) return;
  if (st) {
    plaetze[p].conn = null; st.spieler[p].weg = true;
    senden({ typ: 'stand', spieler: kurz() }); leiste(kurz());
    if (st.phase === 'frage' && S.alleGeantwortet(st)) aufloesenJetzt();
  } else {
    plaetze.splice(p, 1);
    plaetze.forEach((x, i) => { if (x.conn) { x.conn.platz = i; raum.an(x.conn, { typ: 'willkommen', platz: i, code: raumCode }); } });
    lobbySenden();
  }
}
$('botDazu').onclick = () => {
  if (plaetze.length >= S.MAX_SPIELER) return;
  const [bn, ba] = S.BOT_NAMEN[plaetze.filter((p) => p.bot).length % S.BOT_NAMEN.length];
  plaetze.push({ name: bn, avatar: ba, bot: true, conn: null }); lobbySenden();
};
$('losGehts').onclick = () => {
  if (plaetze.length < 2) { $('lobbyInfo').textContent = 'Mindestens 2 Spieler – lad Freunde ein oder nimm einen Bot dazu.'; return; }
  spielStarten(plaetze.map((p) => S.neuerSpieler(p.name, p.avatar, p.bot, 0.8)));
};

// ---------- Online: Gast ----------
async function beitreten() {
  const n = meinName(); if (!n) return;
  const code = $('code').value.trim().toUpperCase();
  if (code.length !== 5) { hinweis('Bitte den 5-stelligen Raum-Code eingeben.'); return; }
  hinweis('Verbinde …');
  try {
    raum = await raumBeitreten(code, { name: n, avatar }, {
      daten: gastDaten,
      weg: () => banner('📴 Verbindung zum Gastgeber verloren'),
      fehler: (e) => hinweis(e?.type === 'peer-unavailable' ? 'Raum nicht gefunden – Code prüfen oder Gastgeber fragen.' : `Online-Fehler: ${e?.type || e}`),
    });
    modus = 'gast'; raumCode = code;
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
}
function gastDaten(d) {
  if (!d || typeof d !== 'object') return;
  if (d.typ === 'willkommen') { ich = d.platz; if (sichtbar('startSeite')) { hinweis(''); lobbyZeigen(false); } }
  else if (d.typ === 'lobby') { lobbyListe(d.liste || []); if (!sichtbar('spielSeite')) lobbyZeigen(false, d.einstellung || einstellung); }
  else if (d.typ === 'frage') frageZeigen(d);
  else if (d.typ === 'stand') leiste(d.spieler);
  else if (d.typ === 'aufloesung') aufloesungZeigen(d);
  else if (d.typ === 'ende') endeZeigen(d);
  else if (d.typ === 'voll') hinweis('Der Raum ist voll oder das Spiel läuft schon.');
}

// ---------- Einstufungstest ----------
function einstufungStarten() {
  aufraeumen(); modus = 'einstufung'; ich = 0; ein = S.einstufungStart();
  einstufungFrage();
}
function einstufungFrage() {
  const f = ein.fragen[ein.i];
  frageZeigen({ nr: 0, gesamt: 1, niveau: f.niveau, art: f.typ, text: f.text || '', frage: f.frage, optionen: f.optionen, dauer: 0, spieler: [] });
  $('fortschritt').textContent = `📊 Einstufung · Stufe ${f.niveau} · Frage ${ein.i + 1}/${S.EINSTUFUNG_PRO_STUFE}`;
}
function einstufungAntwort(wahl) {
  const f = ein.fragen[ein.i]; const ok = wahl === f.richtig;
  aufloesungZeigen({ richtig: f.richtig, erklaerung: f.erklaerung, erg: [{ wahl, ok, p: 0 }], spieler: [] });
  S.einstufungAntwort(ein, ok);
  $('weiter').textContent = ein.fertig ? 'Ergebnis ▶' : 'Weiter ▶';
  $('weiter').classList.remove('versteckt');
}
function einstufungErgebnis() {
  $('weiter').textContent = 'Weiter ▶';
  const n = ein.ergebnis; speicher.schreiben('arena-niveau', n);
  zeige('einstufungSeite');
  $('einstufungNiveau').innerHTML = `<span class="badge n-${esc(n)}" style="font-size:inherit;padding:6px 26px;border-radius:28px">${esc(n)}</span>`;
  $('einstufungText').textContent = NIVEAU_TEXT[n] || '';
  const bilanz = S.einstufungBilanz(ein);
  $('einstufungBalken').innerHTML = S.NIVEAUS.filter((x) => bilanz[x]).map((x) => {
    const b = bilanz[x];
    return `<div class="balken"><span class="badge n-${x}">${x}</span><div class="spur"><div class="voll" style="width:${(b.richtig / b.gesamt) * 100}%"></div></div><span>${b.richtig}/${b.gesamt}</span></div>`;
  }).join('');
  if (S.NIVEAUS.indexOf(n) >= 2) konfetti();
}
