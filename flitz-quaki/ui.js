// Flitz & Quaki – Menüs: Modus, Weltkarte (100 Welten × 10 Level), Online-Lobby, Ergebnis.
// Bei jeder Änderung ?v= in ALLEN Imports und in index.html hochzählen (sonst mischt das Handy alte und neue Dateien).
import { spielStarten, tonUmschalten } from './spiel.js?v=5';
import { LEVEL_MAX, THEMA_NAME, istBossLevel, istBaronLevel, istRiesenLevel, themaVon } from './level.js?v=5';
import { figurenZeichner, HELDEN } from './figuren.js?v=5';
import { raumOeffnen, raumBeitreten, neuerCode } from './netz.js?v=5';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const speicher = {
  lesen: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } },
};
const THEMA_EMOJI = { wiese: '🌼', wueste: '🌵', eis: '❄️', wald: '🌲', hoehle: '💎', wolken: '☁️', burg: '🏰' };

let modus = null, spiel = null, raum = null, raumCode = '', partner = null, letzteNr = 1;
let maxLevel = Math.max(1, Math.min(LEVEL_MAX, Number(speicher.lesen('fq-max')) || 1));
let weltSeite = Math.ceil(maxLevel / 10);

// ---------- Seiten ----------
const SEITEN = ['startSeite', 'karteSeite', 'lobbySeite', 'ergebnisSeite'];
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
  const imSpiel = id === 'spielSeite';
  if (imSpiel) querformat(); else if (id === 'startSeite') querformatFrei();
  $('menue').classList.toggle('versteckt', imSpiel); $('spielSeite').classList.toggle('versteckt', !imSpiel);
  document.body.classList.toggle('spielt', imSpiel);
  SEITEN.forEach((s) => $(s).classList.toggle('versteckt', s !== id)); window.scrollTo(0, 0);
}
const hinweis = (t) => { $('hinweis').textContent = t; };
$('name').value = speicher.lesen('fq-name') || '';
const meinName = () => { const n = $('name').value.trim().slice(0, 14) || 'Spieler'; speicher.schreiben('fq-name', n); return n; };
const einladung = new URLSearchParams(location.search).get('raum');
if (einladung) { $('code').value = einladung.toUpperCase().slice(0, 5); hinweis('Du wurdest eingeladen! Tipp auf „Beitreten“.'); }

// Ton-Schalter unter den Modus-Knöpfen
const tonReihe = document.createElement('div'); tonReihe.className = 'reihe'; tonReihe.style.cssText = 'justify-content:center;margin-bottom:14px';
tonReihe.innerHTML = '<button id="musikKnopf" class="zweit"></button><button id="tonKnopf" class="zweit"></button>';
$('startSeite').querySelector('.modi').after(tonReihe);
const tonText = () => { $('musikKnopf').textContent = speicher.lesen('fq-musik') === 'aus' ? '🎵 Musik: aus' : '🎵 Musik: an'; $('tonKnopf').textContent = speicher.lesen('fq-ton') === 'aus' ? '🔇 Töne: aus' : '🔊 Töne: an'; };
$('musikKnopf').onclick = () => { tonUmschalten('musik'); tonText(); };
$('tonKnopf').onclick = () => { tonUmschalten('ton'); tonText(); };
tonText();

// ---------- Heldenwahl (Spieler 1 = du, Spieler 2 = zweiter Spieler am selben Gerät) ----------
const heldOk = (id, ersatz) => (HELDEN.some((h) => h.id === id) ? id : ersatz);
const wahl = [heldOk(speicher.lesen('fq-held1'), 'flitz'), heldOk(speicher.lesen('fq-held2'), 'quaki')];
const heldName = (id) => (HELDEN.find((h) => h.id === id) || HELDEN[0]).name;
function heldenZeichnen() {
  [0, 1].forEach((nr) => {
    $(`held${nr + 1}`).innerHTML = HELDEN.map((h) => `<button class="${wahl[nr] === h.id ? 'an' : ''}" data-h="${h.id}"><canvas width="144" height="144"></canvas>${esc(h.name)}</button>`).join('');
    $(`held${nr + 1}`).querySelectorAll('canvas').forEach((c, i) => {
      const g = c.getContext('2d'), F = figurenZeichner(g);
      F.held({ amBoden: true, vx: 0, vy: 0, lauf: 0, blick: 1, nr, held: HELDEN[i].id }, 72 - 30, 138 - 80, 60, 80, 0.6 + i);
    });
  });
  $('soloText').textContent = `Du spielst ${heldName(wahl[0])}`;
  $('lokalText').textContent = `${heldName(wahl[0])} + ${heldName(wahl[1])} · Handy quer oder Tastatur (WASD + Pfeile)`;
}
[0, 1].forEach((nr) => { $(`held${nr + 1}`).onclick = (e) => { const b = e.target.closest('[data-h]'); if (!b) return; wahl[nr] = b.dataset.h; speicher.schreiben(`fq-held${nr + 1}`, wahl[nr]); heldenZeichnen(); }; });
heldenZeichnen();

function konfetti() {
  const farben = ['#ffd23f', '#ff7a1a', '#3ccf5b', '#a64dff', '#fff'];
  $('konfetti').innerHTML = Array.from({ length: 80 }, () => `<i style="left:${Math.random() * 100}%;background:${farben[Math.floor(Math.random() * farben.length)]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('konfetti').innerHTML = ''; }, 4800);
}
function aufraeumen() { spiel?.stoppen(); spiel = null; raum?.schliessen(); raum = null; partner = null; modus = null; }

// Sterne je Level (bestes Ergebnis) – nur auf diesem Gerät gespeichert
const sterneLesen = () => { try { const o = JSON.parse(speicher.lesen('fq-sterne') || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };

// ---------- Weltkarte ----------
function karteZeigen() {
  zeige('karteSeite');
  const w = weltSeite, thema = themaVon(w * 10 - 1);
  $('weltTitel').textContent = `${THEMA_EMOJI[thema]} Welt ${w} · ${THEMA_NAME[thema]}`;
  const sterne = sterneLesen();
  $('levelRaster').innerHTML = Array.from({ length: 10 }, (_, i) => {
    const nr = (w - 1) * 10 + i + 1, zu = nr > maxLevel, st = Math.max(nr < maxLevel ? 1 : 0, Math.min(3, Number(sterne[nr]) || 0));
    const art = istBaronLevel(nr) ? 'baron' : istRiesenLevel(nr) ? 'riese' : istBossLevel(nr) ? 'boss' : '';
    return `<button class="${art} ${zu ? 'zu' : ''} ${nr < maxLevel ? 'geschafft' : ''}" data-nr="${nr}" ${zu ? 'disabled' : ''}>${zu ? '🔒' : art === 'riese' ? `👑${nr}` : nr}${st ? `<small>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</small>` : ''}</button>`;
  }).join('');
  const summe = Object.values(sterne).reduce((a, b) => a + (Number(b) || 0), 0);
  $('karteInfo').textContent = `⭐ ${summe} Sterne gesammelt · Freigeschaltet: Level ${maxLevel} von ${LEVEL_MAX} · rot = Boss · 👑 alle 25 Level: Riesen-Boss König Kloß · ☠️ alle 100: Baron Blechbart`;
  $('weiterSpielen').textContent = `▶ Weiter bei Level ${maxLevel}`;
  $('weltZurueck').disabled = w <= 1; $('weltVor').disabled = w >= LEVEL_MAX / 10;
}
$('weltZurueck').onclick = () => { weltSeite = Math.max(1, weltSeite - 1); karteZeigen(); };
$('weltVor').onclick = () => { weltSeite = Math.min(LEVEL_MAX / 10, weltSeite + 1); karteZeigen(); };
$('levelRaster').onclick = (e) => { const b = e.target.closest('[data-nr]'); if (b && !b.disabled) starten(Number(b.dataset.nr)); };
$('weiterSpielen').onclick = () => starten(maxLevel);
$('karteZurueck').onclick = () => { if (modus === 'host') lobbyZeigen(); else { aufraeumen(); zeige('startSeite'); } };

// Testhilfe: ?level=N&modus=solo|lokal2 startet ein freigeschaltetes Level direkt
const testLevel = Number(new URLSearchParams(location.search).get('level'));
if (testLevel >= 1 && testLevel <= maxLevel) setTimeout(() => { modus = new URLSearchParams(location.search).get('modus') === 'lokal2' ? 'lokal2' : 'solo'; spielLos(testLevel, modus); }, 0);
$('btnSolo').onclick = () => { aufraeumen(); modus = 'solo'; weltSeite = Math.ceil(maxLevel / 10); karteZeigen(); };
$('btnLokal').onclick = () => { aufraeumen(); modus = 'lokal2'; weltSeite = Math.ceil(maxLevel / 10); karteZeigen(); };

// ---------- Spielen ----------
function starten(nr) {
  if (modus === 'host') { if (!partner) { lobbyZeigen('Warte noch auf deinen Freund …'); return; } raum.alle({ typ: 'start', nr }); }
  spielLos(nr, modus);
}
function spielLos(nr, m) {
  letzteNr = nr; spiel?.stoppen();
  document.body.classList.toggle('zuzweit', m === 'lokal2');
  zeige('spielSeite');
  const helden = m === 'gast' ? ['flitz', wahl[0]] : m === 'host' ? [wahl[0], 'quaki'] : [wahl[0], wahl[1]];
  spiel = spielStarten({ nr, modus: m, helden, senden: (d) => (m === 'host' ? raum?.alle(d) : m === 'gast' ? raum?.senden(d) : null), beiEnde: ergebnis });
}
$('pause').onclick = () => {
  spiel?.stoppen(); spiel = null;
  if (modus === 'host') { raum?.alle({ typ: 'abbruch' }); karteZeigen(); }
  else if (modus === 'gast') lobbyZeigen();
  else karteZeigen();
};
function ergebnis(d) {
  spiel = null; zeige('ergebnisSeite');
  const geschafft = d.status === 'geschafft';
  if (geschafft && d.nr + 1 > maxLevel) { maxLevel = Math.min(LEVEL_MAX, d.nr + 1); speicher.schreiben('fq-max', maxLevel); }
  weltSeite = Math.ceil(Math.min(maxLevel, d.nr + (geschafft ? 1 : 0)) / 10);
  const ende = geschafft && d.nr === LEVEL_MAX;
  $('ergebnisEmoji').textContent = ende ? '👑' : geschafft ? (istBossLevel(d.nr) ? '🏆' : '🏁') : '💥';
  $('ergebnisTitel').textContent = ende ? 'Baron Blechbart ist besiegt! Ihr habt alle 1000 Level geschafft!' : geschafft ? (istBossLevel(d.nr) ? `Boss besiegt – Level ${d.nr} geschafft!` : `Level ${d.nr} geschafft!`) : 'Game Over';
  const namen = Array.isArray(d.helden) ? d.helden : [];
  const sterne = geschafft ? Math.max(1, Math.min(3, Number(d.sterne) || 1)) : 0;
  if (geschafft) { const alle = sterneLesen(); if (sterne > (Number(alle[d.nr]) || 0)) { alle[d.nr] = sterne; speicher.schreiben('fq-sterne', JSON.stringify(alle)); } }
  $('ergebnisSterne').innerHTML = geschafft ? [0, 1, 2].map((i) => `<span class="${i < sterne ? '' : 'leer'}" style="animation-delay:${0.3 + i * 0.3}s">⭐</span>`).join('') : '';
  $('ergebnisPunkte').textContent = `🏅 ${(Number(d.punkte) || 0).toLocaleString('de-DE')} Punkte`;
  $('ergebnisText').textContent = `${(d.muenzen || []).map((m, i) => `${(HELDEN.find((h) => h.id === namen[i]) || HELDEN[i] || HELDEN[0]).emoji} ${heldName(namen[i] || HELDEN[i]?.id)}: ${Number(m) || 0} Münzen`).join(' · ')}${geschafft ? ` · ${Number(d.anteil) || 0} % der Level-Münzen${sterne < 3 ? ' · ⭐ für 60 % Münzen, ⭐ für kein verlorenes Leben' : ' · Alle 3 Sterne!'}` : ' – probier es gleich nochmal!'}`;
  $('naechstes').classList.toggle('versteckt', !geschafft || ende || modus === 'gast');
  $('nochmal').classList.toggle('versteckt', modus === 'gast');
  $('zurKarte').textContent = modus === 'gast' ? '⏳ Warte auf den Gastgeber' : '🗺️ Karte';
  $('zurKarte').disabled = modus === 'gast';
  if (geschafft) konfetti();
}
$('naechstes').onclick = () => starten(Math.min(LEVEL_MAX, letzteNr + 1));
$('nochmal').onclick = () => starten(letzteNr);
$('zurKarte').onclick = () => karteZeigen();

// ---------- Online ----------
function lobbyZeigen(text) {
  zeige('lobbySeite'); $('lobbyCode').textContent = raumCode;
  const host = modus === 'host';
  $('levelWaehlen').classList.toggle('versteckt', !host || !partner);
  $('lobbyListe').innerHTML = `<li>🦊 Flitz – ${esc(host ? meinName() : partner || 'Gastgeber')}</li><li>🐸 Quaki – ${esc(host ? partner || '… wartet auf deinen Freund' : meinName())}</li>`;
  $('lobbyInfo').textContent = text || (host ? (partner ? 'Ihr seid zu zweit! Wähl ein Level.' : 'Schick den Link an deinen Freund.') : 'Du bist drin! Der Gastgeber wählt das Level.');
}
$('teilen').onclick = async () => {
  const url = `${location.origin}${location.pathname}?raum=${raumCode}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Flitz & Quaki', text: `Spiel mit mir Flitz & Quaki! Raum ${raumCode}`, url });
    else { await navigator.clipboard.writeText(url); $('teilen').textContent = 'Link kopiert ✓'; }
  } catch { /* abgebrochen */ }
};
$('levelWaehlen').onclick = () => { weltSeite = Math.ceil(maxLevel / 10); karteZeigen(); };
$('lobbyZurueck').onclick = () => { aufraeumen(); zeige('startSeite'); };
$('btnOnline').onclick = async () => {
  aufraeumen(); modus = 'host'; raumCode = neuerCode(); hinweis('Raum wird erstellt …');
  try {
    raum = await raumOeffnen(raumCode, {
      offen: () => { hinweis(''); lobbyZeigen(); },
      hallo: (conn, d) => {
        if (partner) { raum.an(conn, { typ: 'voll' }); return; }
        partner = String(d.name || 'Freund').slice(0, 14); conn.istPartner = true; raum.aufnehmen(conn);
        raum.an(conn, { typ: 'willkommen', code: raumCode, gastgeber: meinName() });
        if (!spiel) lobbyZeigen();
      },
      daten: (conn, d) => { if (conn.istPartner) spiel?.empfangen(d); },
      weg: (conn) => { if (!conn.istPartner) return; partner = null; $('banner').textContent = '📴 Dein Freund ist weg'; $('banner').classList.remove('versteckt'); setTimeout(() => $('banner').classList.add('versteckt'), 3000); if (!spiel) lobbyZeigen(); },
      fehler: (e) => hinweis(e?.type === 'unavailable-id' ? 'Code schon vergeben – bitte nochmal tippen.' : `Online-Fehler: ${e?.type || e}`),
    });
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
};
$('btnBeitreten').onclick = async () => {
  const code = $('code').value.trim().toUpperCase();
  if (code.length !== 5) { hinweis('Bitte den 5-stelligen Raum-Code eingeben.'); return; }
  aufraeumen(); hinweis('Verbinde …');
  try {
    raum = await raumBeitreten(code, { name: meinName() }, {
      daten: (d) => {
        if (d?.typ === 'willkommen') { modus = 'gast'; raumCode = code; partner = d.gastgeber; hinweis(''); lobbyZeigen(); }
        else if (d?.typ === 'start') spielLos(Number(d.nr), 'gast');
        else if (d?.typ === 'abbruch') { spiel?.stoppen(); spiel = null; lobbyZeigen('Der Gastgeber wählt ein neues Level …'); }
        else if (d?.typ === 'voll') hinweis('Der Raum ist schon voll.');
        else spiel?.empfangen(d);
      },
      weg: () => { $('banner').textContent = '📴 Verbindung zum Gastgeber verloren'; $('banner').classList.remove('versteckt'); },
      fehler: (e) => hinweis(e?.type === 'peer-unavailable' ? 'Raum nicht gefunden – Code prüfen.' : `Online-Fehler: ${e?.type || e}`),
    });
  } catch { hinweis('Online-Modus konnte nicht laden – prüf dein Internet.'); }
};
