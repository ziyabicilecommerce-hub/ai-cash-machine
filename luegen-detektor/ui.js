// Lügen-Detektor – Oberfläche. Der Gastgeber ist Spielleiter (kennt alle Lügen), Gäste schicken nur Sätze und Tipps.
// Bei jeder Änderung ?v= in ALLEN Imports und in index.html hochzählen (sonst mischt das Handy alte und neue Dateien).
import * as S from './spiel.js?v=1';
import { IDEEN, BOT_NAMEN } from './inhalte.js?v=1';
import { raumOeffnen, raumBeitreten, neuerCode } from './netz.js?v=1';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AVATARE = ['🦊', '🐼', '🐸', '🐯', '🦁', '🐨', '🐙', '🦄', '🐵', '🐧'];
const speicher = {
  lesen: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};

let modus = null;          // host | gast
let ich = 0;
let st = null;             // nur beim Gastgeber
let raum = null;
let raumCode = '';
let plaetze = [];          // Gastgeber-Lobby: { name, avatar, bot, conn }
let einstellung = { dauer: 30000 };
let entwurf = null;        // meine abgegebenen Sätze { saetze, luege }
let timer = null, uhr = null, rundeStart = 0, ankunft = 0, aktuell = null, meinTipp = null;
let avatar = speicher.lesen('ld-avatar') || AVATARE[0];
let tonAn = speicher.lesen('ld-ton') !== 'aus';

// ---------- Allgemeines ----------
const SEITEN = ['startSeite', 'lobbySeite', 'schreibSeite', 'ratenSeite', 'endeSeite'];
function zeige(id) { SEITEN.forEach((s) => $(s).classList.toggle('versteckt', s !== id)); window.scrollTo(0, 0); }
const sichtbar = (id) => !$(id).classList.contains('versteckt');
const hinweis = (t) => { $('hinweis').textContent = t; };
function banner(t) { $('banner').textContent = t; $('banner').classList.remove('versteckt'); }

$('name').value = speicher.lesen('ld-name') || '';
function avatareZeichnen() { $('avatare').innerHTML = AVATARE.map((a) => `<button class="ava ${a === avatar ? 'an' : ''}" data-a="${a}">${a}</button>`).join(''); }
$('avatare').onclick = (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { avatar = a; speicher.schreiben('ld-avatar', a); avatareZeichnen(); } };
avatareZeichnen();
function meinName() {
  const n = $('name').value.trim().slice(0, 14);
  if (!n) { hinweis('Bitte zuerst oben deinen Namen eingeben.'); $('name').focus(); return null; }
  speicher.schreiben('ld-name', n); return n;
}
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('code').value = einladung.toUpperCase().slice(0, 5); hinweis('Du wurdest eingeladen! Namen eingeben und „Beitreten“ tippen.'); }

$('tonKnopf').textContent = tonAn ? '🔊' : '🔇';
$('tonKnopf').onclick = () => { tonAn = !tonAn; speicher.schreiben('ld-ton', tonAn ? 'an' : 'aus'); $('tonKnopf').textContent = tonAn ? '🔊' : '🔇'; };
let audio = null;
function ton(art) {
  if (!tonAn) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime; const o = audio.createOscillator(); const g = audio.createGain();
    const [von, bis, typ] = art === 'gut' ? [660, 990, 'triangle'] : art === 'luege' ? [140, 90, 'sawtooth'] : [300, 300, 'square'];
    o.type = typ; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(art === 'klack' ? 0.06 : 0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (art === 'klack' ? 0.08 : 0.4));
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.45);
  } catch { /* kein Ton */ }
}
function konfetti() {
  const farben = ['#ffd400', '#ff3b3b', '#26d07c', '#fff6dc', '#6aa8ff'];
  $('konfetti').innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${farben[Math.floor(Math.random() * farben.length)]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('konfetti').innerHTML = ''; }, 4800);
}
function aufraeumen() { clearTimeout(timer); clearInterval(uhr); raum?.schliessen(); raum = null; st = null; modus = null; entwurf = null; aktuell = null; }
$('zurStart').onclick = () => { aufraeumen(); zeige('startSeite'); };

// ---------- Lobby ----------
const lobbyListe = (liste) => { $('lobbyListe').innerHTML = liste.map((p, i) => `<li>${esc(p.avatar)} ${esc(p.name)}${p.bot ? ' <small>Bot</small>' : i === 0 ? ' <small>👑 Gastgeber</small>' : ''}</li>`).join(''); };
function lobbyZeigen(gastgeber) {
  zeige('lobbySeite');
  $('lobbyCode').textContent = raumCode;
  $('hostKnoepfe').classList.toggle('versteckt', !gastgeber);
  $('hostOptionen').classList.toggle('versteckt', !gastgeber);
  $('lobbyInfo').textContent = gastgeber ? `Schick den Link an deine Freunde (2 bis ${S.MAX_SPIELER} Spieler). Am lustigsten ab 3.` : 'Du bist drin! Warte, bis der Gastgeber startet.';
  if (gastgeber) zeitChips();
}
function zeitChips() {
  $('chipZeit').innerHTML = [[20000, '20 s'], [30000, '30 s'], [45000, '45 s']].map(([w, t]) => `<button class="chip ${einstellung.dauer === w ? 'an' : ''}" data-w="${w}">${t}</button>`).join('');
}
$('chipZeit').onclick = (e) => { const b = e.target.closest('[data-w]'); if (b) { einstellung.dauer = Number(b.dataset.w); zeitChips(); } };
function lobbySenden() {
  const liste = plaetze.map(({ name, avatar: a, bot }) => ({ name, avatar: a, bot }));
  lobbyListe(liste); raum?.alle({ typ: 'lobby', liste });
}
$('teilen').onclick = async () => {
  const url = `${location.origin}${location.pathname}?raum=${raumCode}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Lügen-Detektor', text: `2 Wahrheiten, 1 Lüge – spiel mit! Raum ${raumCode}`, url });
    else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert ✓'; }
  } catch { /* abgebrochen */ }
};
$('btnHost').onclick = async () => {
  const n = meinName(); if (!n) return;
  hinweis('Raum wird erstellt …'); modus = 'host'; raumCode = neuerCode();
  try {
    raum = await raumOeffnen(raumCode, {
      offen: () => { hinweis(''); ich = 0; plaetze = [{ name: n, avatar, bot: false, conn: null }]; lobbyZeigen(true); lobbySenden(); },
      hallo: gastHallo,
      daten: gastNachricht,
      weg: gastWeg,
      fehler: (e) => hinweis(e?.type === 'unavailable-id' ? 'Code schon vergeben – bitte nochmal tippen.' : `Online-Fehler: ${e?.type || e}`),
    });
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
};
$('btnProbe').onclick = () => {
  const n = meinName(); if (!n) return;
  aufraeumen(); modus = 'host'; ich = 0; raumCode = '';
  plaetze = [{ name: n, avatar, bot: false, conn: null }, ...BOT_NAMEN.slice(0, 3).map(([bn, ba]) => ({ name: bn, avatar: ba, bot: true, conn: null }))];
  neuesSpielStarten();
};
$('botDazu').onclick = () => {
  if (plaetze.length >= S.MAX_SPIELER) return;
  const [bn, ba] = BOT_NAMEN[plaetze.filter((p) => p.bot).length % BOT_NAMEN.length];
  plaetze.push({ name: bn, avatar: ba, bot: true, conn: null }); lobbySenden();
};
$('losGehts').onclick = () => {
  if (plaetze.length < 2) { $('lobbyInfo').textContent = 'Mindestens 2 Spieler – lad Freunde ein oder nimm einen Bot dazu.'; return; }
  neuesSpielStarten();
};
function neuesSpielStarten() {
  st = S.neuesSpiel(plaetze.map((p) => S.neuerSpieler(p.name, p.avatar, p.bot)), { dauer: einstellung.dauer });
  entwurf = null;
  senden({ typ: 'schreiben' });
  formularZeigen(); bereitSenden();
}

// ---------- Gastgeber: Nachrichten der Gäste ----------
const senden = (m) => { if (modus === 'host') raum?.alle(m); };
const kurz = () => st.spieler.map((s, i) => ({ name: s.name, avatar: s.avatar, punkte: s.punkte, bot: s.bot, weg: s.weg, bereit: s.bereit, geraten: !!st.stimmen[i] }));
function gastHallo(conn, d) {
  const name = String(d.name || 'Gast').slice(0, 14); const ava = AVATARE.includes(d.avatar) ? d.avatar : '🙂';
  const zurueck = st ? st.spieler.findIndex((s, i) => i > 0 && s.weg && s.name === name) : -1;
  if (zurueck > 0) { conn.platz = zurueck; plaetze[zurueck].conn = conn; st.spieler[zurueck].weg = false; }
  else if (!st && plaetze.length < S.MAX_SPIELER) { plaetze.push({ name, avatar: ava, bot: false, conn }); conn.platz = plaetze.length - 1; }
  else { raum.an(conn, { typ: 'voll' }); return; }
  raum.aufnehmen(conn);
  raum.an(conn, { typ: 'willkommen', platz: conn.platz, code: raumCode });
  if (!st) { lobbySenden(); return; }
  if (st.phase === 'schreiben') { raum.an(conn, { typ: 'schreiben', bereit: st.spieler[conn.platz].bereit }); bereitSenden(); }
  else if (st.phase === 'raten') raum.an(conn, rundenNachricht());
}
function gastNachricht(conn, d) {
  const p = conn.platz; if (!Number.isInteger(p) || !st) return;
  if (d?.typ === 'saetze') {
    const fehler = S.einreichen(st, p, d.saetze, d.luege);
    raum.an(conn, fehler ? { typ: 'fehler', text: fehler } : { typ: 'angenommen' });
    if (!fehler) bereitSenden();
  } else if (d?.typ === 'aendern' && st.phase === 'schreiben') { st.spieler[p].bereit = false; bereitSenden(); }
  else if (d?.typ === 'tipp') eingang(p, Number(d.wahl), d.ms, d.nr);
}
function gastWeg(conn) {
  const p = conn.platz; if (!Number.isInteger(p) || plaetze[p]?.conn !== conn) return;
  if (!st) {
    plaetze.splice(p, 1);
    plaetze.forEach((x, i) => { if (x.conn) { x.conn.platz = i; raum.an(x.conn, { typ: 'willkommen', platz: i, code: raumCode }); } });
    lobbySenden(); return;
  }
  plaetze[p].conn = null; st.spieler[p].weg = true;
  if (st.phase === 'schreiben') bereitSenden();
  else if (st.phase === 'raten') { senden({ typ: 'stand', spieler: kurz() }); leiste(kurz()); if (S.alleGeraten(st)) aufloesenJetzt(); }
}

// ---------- Schreiben ----------
const BEISPIELE = ['z. B. Ich war schon mal in Japan.', 'z. B. Ich kann mit den Ohren wackeln.', 'z. B. Ich habe Angst vor Tauben.'];
function formularZeigen() {
  zeige('schreibSeite');
  $('schreibBox').classList.remove('versteckt'); $('warteBox').classList.add('versteckt'); $('schreibHinweis').textContent = '';
  $('saetze').innerHTML = [0, 1, 2].map((i) => `<div class="satz" id="feld${i}"><span class="nr">${i + 1}</span>
    <textarea id="satz${i}" maxlength="${S.MAX_ZEICHEN}" rows="2" placeholder="${BEISPIELE[i]}">${esc(entwurf?.saetze[i] || '')}</textarea>
    <label><input type="radio" name="luege" value="${i}" ${entwurf?.luege === i ? 'checked' : ''}> 🤥 Das ist die Lüge</label></div>`).join('');
  luegeMarkieren(); ideenZeigen();
}
function luegeMarkieren() { [0, 1, 2].forEach((i) => $(`feld${i}`).classList.toggle('luege', document.querySelector(`input[name=luege][value="${i}"]`).checked)); }
$('saetze').onchange = luegeMarkieren;
function ideenZeigen() { $('ideen').innerHTML = S.mischen(IDEEN).slice(0, 6).map((t) => `<button class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join(''); }
$('neueIdeen').onclick = ideenZeigen;
$('ideen').onclick = (e) => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  const feld = [0, 1, 2].map((i) => $(`satz${i}`)).find((f) => !f.value.trim()) || $('satz2');
  const t = b.dataset.t;
  feld.value = t.endsWith('…') ? t.slice(0, -1) : t;
  feld.focus();
  const stelle = feld.value.indexOf('…');
  if (stelle >= 0) feld.setSelectionRange(stelle, stelle + 1); else feld.setSelectionRange(feld.value.length, feld.value.length);
};
$('abgeben').onclick = () => {
  const saetze = [0, 1, 2].map((i) => $(`satz${i}`).value);
  const luege = Number(document.querySelector('input[name=luege]:checked')?.value ?? -1);
  const fehler = S.einreichen({ phase: 'schreiben', spieler: [S.neuerSpieler('', '')] }, 0, saetze, luege);
  if (fehler) { $('schreibHinweis').textContent = fehler; return; }
  entwurf = { saetze: saetze.map((t) => t.replace(/\s+/g, ' ').trim()), luege };
  if (modus === 'host') { S.einreichen(st, 0, entwurf.saetze, luege); bereitSenden(); }
  else raum?.senden({ typ: 'saetze', saetze: entwurf.saetze, luege });
  warteZeigen();
};
$('aendern').onclick = () => {
  if (modus === 'host') { if (st?.phase !== 'schreiben') return; st.spieler[0].bereit = false; bereitSenden(); }
  else raum?.senden({ typ: 'aendern' });
  formularZeigen();
};
function warteZeigen() { zeige('schreibSeite'); $('schreibBox').classList.add('versteckt'); $('warteBox').classList.remove('versteckt'); }
function bereitListe(liste) {
  $('bereitListe').innerHTML = liste.map((s) => `<li>${esc(s.avatar)} ${esc(s.name)} <small>${s.weg ? '📴 weg' : s.bereit ? '✅ fertig' : '✍️ schreibt …'}</small></li>`).join('');
  const fertig = liste.filter((s) => s.bereit).length;
  $('jetztStarten').classList.toggle('versteckt', modus !== 'host' || fertig < 2);
  $('jetztStarten').textContent = `▶ Jetzt starten (${fertig} fertig)`;
}
function bereitSenden() {
  const liste = kurz(); senden({ typ: 'bereit', liste }); bereitListe(liste);
  if (S.alleBereit(st) && st.spieler.filter((s) => s.bereit).length >= 2) { clearTimeout(timer); timer = setTimeout(() => { if (st && S.alleBereit(st)) rundenBeginnen(); }, 1200); }
}
$('jetztStarten').onclick = () => rundenBeginnen();
function rundenBeginnen() {
  if (!st || st.phase !== 'schreiben') return;
  clearTimeout(timer);
  if (S.rundenStarten(st)) rundeStarten();
}

// ---------- Raten (Spielleiter) ----------
function rundenNachricht() {
  const r = S.oeffentlicheRunde(st); const a = st.spieler[st.autor];
  return { typ: 'runde', ...r, autorName: a.name, autorAvatar: a.avatar, spieler: kurz() };
}
function rundeStarten() {
  const m = rundenNachricht();
  rundeStart = performance.now();
  senden(m); rundeZeigen(m);
  st.spieler.forEach((s, i) => {
    if (!s.bot || i === st.autor) return;
    const t = S.botTipp(st.dauer);
    setTimeout(() => eingang(i, t.wahl, t.ms, m.nr), t.ms);
  });
  clearTimeout(timer); timer = setTimeout(aufloesenJetzt, st.dauer + 700);
  if (S.alleGeraten(st)) aufloesenJetzt();
}
function eingang(platz, wahl, ms, nr) {
  if (!st || st.phase !== 'raten' || nr !== st.runde) return;
  const vergangen = performance.now() - rundeStart;
  const zeit = Math.min(Number.isFinite(Number(ms)) ? Number(ms) : vergangen, vergangen);
  if (!S.raten(st, platz, wahl, zeit)) return;
  senden({ typ: 'stand', spieler: kurz() }); leiste(kurz());
  if (S.alleGeraten(st)) aufloesenJetzt();
}
function aufloesenJetzt() {
  if (!st || st.phase !== 'raten') return;
  clearTimeout(timer);
  const l = S.aufloesen(st);
  const m = { typ: 'aufloesung', nr: st.runde, luege: l.luege, erg: l.erg, getaeuscht: l.getaeuscht, spieler: kurz(), letzte: st.runde === st.reihenfolge.length - 1 };
  senden(m); aufloesungZeigen(m);
  timer = setTimeout(naechste, 8500);
}
function naechste() {
  if (!st) return;
  if (S.weiter(st) === 'ende') {
    const t = S.titel(st);
    const m = { typ: 'ende', rangliste: S.rangliste(st).map(({ name, avatar: a, punkte, getaeuscht, erkannt, platz }) => ({ name, avatar: a, punkte, getaeuscht, erkannt, platz })), titel: t };
    senden(m); endeZeigen(m);
  } else rundeStarten();
}
$('nochmal').onclick = () => {
  if (modus !== 'host') return;
  plaetze = plaetze.filter((p, i) => i === 0 || p.bot || p.conn);
  plaetze.forEach((p, i) => { if (p.conn) { p.conn.platz = i; raum.an(p.conn, { typ: 'willkommen', platz: i, code: raumCode }); } });
  neuesSpielStarten();
};

// ---------- Anzeige (Gastgeber und Gäste) ----------
function leiste(spieler, erg, autor = aktuell?.autor) {
  $('leiste').innerHTML = (spieler || []).map((s, i) => {
    const e = erg?.[i];
    const zeichen = erg ? (i === autor ? (e?.p ? `<span class="plus">+${e.p}</span>` : '') : `<span class="ok">${e?.ok ? '🔍' : e?.wahl === null ? '⏰' : '🤥'}</span>${e?.p ? `<span class="plus">+${e.p}</span>` : ''}`)
      : (i === autor ? '<span class="ok">🎭</span>' : s.geraten ? '<span class="ok">✔️</span>' : '');
    return `<div class="sp ${i === ich ? 'ich' : ''} ${i === autor ? 'autor' : ''} ${s.weg ? 'weg' : ''}"><span class="a">${esc(s.avatar)}</span><span class="n">${esc(s.name)}</span><b>${s.punkte}</b>${zeichen}</div>`;
  }).join('');
}
function rundeZeigen(m) {
  aktuell = m; meinTipp = null; ankunft = performance.now();
  $('banner').classList.add('versteckt'); zeige('ratenSeite');
  const binIchDran = m.autor === ich;
  $('rundeText').textContent = `Fall ${m.nr + 1} von ${m.gesamt}`;
  $('autorBild').textContent = m.autorAvatar; $('autorName').textContent = binIchDran ? 'Du bist dran!' : m.autorName;
  $('aufgabe').textContent = binIchDran ? 'Pokerface 😐 – die anderen raten deine Lüge.' : 'Welcher Satz ist gelogen? Tipp auf den Zettel.';
  const meineLuege = binIchDran && entwurf ? entwurf.saetze[entwurf.luege] : null;
  $('zettel').innerHTML = m.saetze.map((t, i) => `<button class="notiz ${meineLuege === t ? 'eigene' : ''}" data-i="${i}"><b>${'ABC'[i]}</b>${esc(t)}<span class="stempel"></span><span class="stimmen"></span></button>`).join('');
  $('zettel').classList.toggle('gesperrt', binIchDran);
  $('ergebnis').textContent = '';
  leiste(m.spieler, null, m.autor);
  uhrStarten(m.dauer);
}
function uhrStarten(dauer) {
  clearInterval(uhr);
  const start = performance.now();
  const takt = () => {
    const rest = Math.max(0, dauer - (performance.now() - start));
    $('zeit').style.width = `${(rest / dauer) * 100}%`; $('zeit').classList.toggle('knapp', rest < 6000);
    $('zeitText').textContent = `⏱ ${Math.ceil(rest / 1000)} s`;
    if (!rest) { clearInterval(uhr); $('zettel').classList.add('gesperrt'); }
  };
  takt(); uhr = setInterval(takt, 100);
}
$('zettel').onclick = (e) => {
  const b = e.target.closest('[data-i]');
  if (!b || !aktuell || meinTipp !== null || $('zettel').classList.contains('gesperrt')) return;
  meinTipp = Number(b.dataset.i); b.classList.add('gewaehlt'); $('zettel').classList.add('gesperrt'); ton('klack');
  const ms = performance.now() - ankunft;
  if (modus === 'host') eingang(ich, meinTipp, ms, aktuell.nr); else raum?.senden({ typ: 'tipp', nr: aktuell.nr, wahl: meinTipp, ms });
};
function aufloesungZeigen(m) {
  clearInterval(uhr); $('zettel').classList.add('gesperrt'); $('zeitText').textContent = '';
  const zettel = [...$('zettel').children];
  m.erg.forEach((r, p) => { if (Number.isInteger(r.wahl) && zettel[r.wahl] && m.spieler[p]) zettel[r.wahl].querySelector('.stimmen').insertAdjacentHTML('beforeend', `<i>${esc(m.spieler[p].avatar)}</i>`); });
  // Spannung: erst die Wahrheiten abstempeln, dann die Lüge
  const wahre = [0, 1, 2].filter((i) => i !== m.luege);
  wahre.forEach((i, k) => setTimeout(() => { const s = zettel[i]?.querySelector('.stempel'); if (s) { s.textContent = 'WAHR'; s.className = 'stempel wahr da'; ton('klack'); } }, 700 + k * 800));
  setTimeout(() => {
    const z = zettel[m.luege]; const s = z?.querySelector('.stempel');
    if (s) { s.textContent = 'LÜGE!'; s.className = 'stempel luege da'; z.classList.add('ist-luege'); }
    const meins = m.erg[ich]; const autorName = aktuell?.autorName || 'der Verdächtige';
    if (m.erg[ich]?.autor) { $('ergebnis').textContent = m.getaeuscht ? `😈 Du hast ${m.getaeuscht} reingelegt! +${meins.p}` : '😬 Alle haben dich durchschaut!'; ton(m.getaeuscht ? 'gut' : 'luege'); }
    else if (meins?.ok) { $('ergebnis').textContent = `🔍 Durchschaut! +${meins.p}`; ton('gut'); }
    else if (meins && meins.wahl === null) { $('ergebnis').textContent = '⏰ Zu spät getippt!'; ton('luege'); }
    else { $('ergebnis').textContent = `🤥 ${autorName} hat dich reingelegt!`; ton('luege'); }
    leiste(m.spieler, m.erg, aktuell?.autor);
    requestAnimationFrame(() => $('ergebnis').scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, 700 + wahre.length * 800 + 400);
}
function endeZeigen(m) {
  clearInterval(uhr); zeige('endeSeite');
  const r = m.rangliste;
  const reihe = [r[1], r[0], r[2]].map((s, k) => (s ? { s, stufe: [2, 1, 3][k] } : null)).filter(Boolean);
  $('podest').innerHTML = reihe.map(({ s, stufe }) => `<div class="stufe p${stufe}"><div class="a">${esc(s.avatar)}</div><div class="nm">${esc(s.name)}</div><div class="pk">${s.punkte} Punkte</div><div class="koerper">${stufe}</div></div>`).join('');
  const namen = (plaetzeListe) => plaetzeListe.map((p) => r.find((s) => s.platz === p)).filter(Boolean);
  const l = namen(m.titel.luegner); const d = namen(m.titel.detektiv);
  $('titel').innerHTML = (l.length ? `<div><big>🤥 Meister-Lügner</big>${l.map((s) => `${esc(s.avatar)} ${esc(s.name)}`).join(', ')} – hat ${l[0].getaeuscht}× getäuscht</div>` : '')
    + (d.length ? `<div><big>🔍 Lügen-Detektor</big>${d.map((s) => `${esc(s.avatar)} ${esc(s.name)}`).join(', ')} – hat ${d[0].erkannt}× durchschaut</div>` : '');
  $('endeListe').innerHTML = r.slice(3).map((s, i) => `<li>${i + 4}. ${esc(s.avatar)} ${esc(s.name)} <small>${s.punkte}</small></li>`).join('');
  const meinPlatz = r.findIndex((s) => s.platz === ich);
  $('endeTitel').textContent = meinPlatz === 0 ? '🏆 Du hast gewonnen!' : meinPlatz > 0 ? `Platz ${meinPlatz + 1} – Fall abgeschlossen` : '🏁 Fall abgeschlossen';
  $('nochmal').classList.toggle('versteckt', modus !== 'host');
  if (meinPlatz === 0) konfetti();
}

// ---------- Gast ----------
$('btnBeitreten').onclick = async () => {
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
};
function gastDaten(d) {
  if (!d || typeof d !== 'object') return;
  if (d.typ === 'willkommen') { ich = d.platz; if (sichtbar('startSeite')) { hinweis(''); lobbyZeigen(false); } }
  else if (d.typ === 'lobby') { lobbyListe(d.liste || []); if (sichtbar('startSeite') || sichtbar('endeSeite')) lobbyZeigen(false); }
  else if (d.typ === 'schreiben') { entwurf = d.bereit ? entwurf : null; if (d.bereit && entwurf) warteZeigen(); else formularZeigen(); }
  else if (d.typ === 'bereit') bereitListe(d.liste || []);
  else if (d.typ === 'fehler') { formularZeigen(); $('schreibHinweis').textContent = d.text; }
  else if (d.typ === 'runde') rundeZeigen(d);
  else if (d.typ === 'stand') leiste(d.spieler, null, aktuell?.autor);
  else if (d.typ === 'aufloesung') aufloesungZeigen(d);
  else if (d.typ === 'ende') endeZeigen(d);
  else if (d.typ === 'voll') hinweis('Der Raum ist voll oder das Spiel läuft schon.');
}
