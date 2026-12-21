// Koran – App: Surenliste, Juz, Lesezeichen, Lesen mit Übersetzung, Rezitation mit Mitlesen, Suche, Einstellungen.
import * as D from './daten.js?v=1';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const speicher = {
  lesen(k, n) { try { const v = localStorage.getItem(k); return v == null ? n : JSON.parse(v); } catch { return n; } },
  schreiben(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } },
};

// ---------- Zustand ----------
const STANDARD = { uebersetzung: 'de.aburida', rezitator: 'ar.alafasy', laut: false, ar: 30, tr: 17, nacht: 'auto', folgen: true };
const einst = { ...STANDARD, ...speicher.lesen('koran-einst', {}) };
if (!D.UEBERSETZUNGEN.some((u) => u.id === einst.uebersetzung)) einst.uebersetzung = STANDARD.uebersetzung;
if (!D.REZITATOREN.some((r) => r.id === einst.rezitator)) einst.rezitator = STANDARD.rezitator;
let lesezeichen = speicher.lesen('koran-lesezeichen', []);
if (!Array.isArray(lesezeichen)) lesezeichen = [];
let zuletzt = speicher.lesen('koran-zuletzt', null);
let surenDaten = [], aktuell = null, tab = 'suren';
const audio = { liste: null, sureNr: 0, rez: '', index: -1, wiederholen: 'aus', gezaehlt: 0 };
const player = new Audio();
player.preload = 'auto';

// ---------- Hilfen ----------
let hinweisTimer = null;
function hinweis(text) { const h = $('hinweis'); h.textContent = text; h.classList.remove('versteckt'); clearTimeout(hinweisTimer); hinweisTimer = setTimeout(() => h.classList.add('versteckt'), 3500); }
const laden = (an) => $('laden').classList.toggle('versteckt', !an);
const kopf = (titel, unter, zurueck) => { $('kopfTitel').textContent = titel; $('kopfUnter').textContent = unter; $('zurueck').classList.toggle('versteckt', !zurueck); };
function zeige(seite) { for (const s of ['start', 'lese', 'such']) $(`${s}Seite`).classList.toggle('versteckt', s !== seite); }
const sureInfo = (nr) => surenDaten.find((s) => s.nr === nr);
const sureName = (nr) => sureInfo(nr)?.name || `Sure ${nr}`;

function design() {
  const dunkel = einst.nacht === 'an' || (einst.nacht === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dunkel ? 'dunkel' : 'hell';
  document.documentElement.style.setProperty('--ar', `${einst.ar}px`);
  document.documentElement.style.setProperty('--tr', `${einst.tr}px`);
  document.querySelector('meta[name=theme-color]').content = dunkel ? '#143a2c' : '#1f6f54';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', design);

// ---------- Start: Suren, Juz, Lesezeichen ----------
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-'`’ʿʾ\s]/g, '');
function weiterKarte() {
  const w = $('weiter');
  if (!zuletzt?.sure) { w.classList.add('versteckt'); return; }
  w.href = `#/sure/${Number(zuletzt.sure)}/${Number(zuletzt.vers) || 1}`;
  $('weiterText').textContent = `${sureName(zuletzt.sure)} (${zuletzt.sure}) · Vers ${zuletzt.vers || 1}`;
  w.classList.remove('versteckt');
}
function surenZeichnen() {
  const f = $('filter').value.trim();
  const treffer = surenDaten.filter((s) => !f || String(s.nr) === f || norm(s.name).includes(norm(f)) || norm(s.bedeutung).includes(norm(f)) || s.arabisch.includes(f));
  $('surenListe').innerHTML = treffer.map((s) => `<a class="zeile" href="#/sure/${s.nr}"><span class="nr"><i>${s.nr}</i></span>
    <span class="mitte"><b>${esc(s.name)}</b><small>${esc(s.bedeutung)} · ${s.verse} Verse${s.ort ? ` · ${s.ort}` : ''}</small></span><span class="arname">${esc(s.arabisch)}</span></a>`).join('')
    || `<p class="leise">${surenDaten.length ? 'Keine Sure gefunden.' : 'Suren werden geladen …'}</p>`;
}
function juzZeichnen() { $('juzListe').innerHTML = Array.from({ length: 30 }, (_, i) => `<button data-juz="${i + 1}">${i + 1}<small>Juz</small></button>`).join(''); }
function lesezeichenZeichnen() {
  $('lzListe').innerHTML = lesezeichen.length ? lesezeichen.map((l, i) => `<div class="zeile"><a class="mitte" href="#/sure/${Number(l.sure)}/${Number(l.vers)}"><b>🔖 ${esc(sureName(Number(l.sure)))} ${Number(l.sure)}:${Number(l.vers)}</b><small>${esc(l.text || '')}</small></a><button class="weg" data-weg="${i}" aria-label="Entfernen">✕</button></div>`).join('')
    : '<p class="leise">Noch keine Lesezeichen. Tippe beim Lesen auf ☆ neben einem Vers.</p>';
}
function tabZeigen(t) {
  tab = t;
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('an', b.dataset.tab === t));
  $('surenListe').classList.toggle('versteckt', t !== 'suren'); $('filter').classList.toggle('versteckt', t !== 'suren');
  $('juzListe').classList.toggle('versteckt', t !== 'juz'); $('lzListe').classList.toggle('versteckt', t !== 'lesezeichen');
  if (t === 'lesezeichen') lesezeichenZeichnen();
}
async function surenLaden() {
  if (surenDaten.length) return;
  try { surenDaten = await D.suren(); } catch (e) { hinweis(e.message); }
}
async function startZeigen() {
  zeige('start'); kopf('Koran', 'Lesen · Hören · Lernen', false);
  weiterKarte(); surenZeichnen();
  if (!surenDaten.length) { laden(true); await surenLaden(); laden(false); surenZeichnen(); weiterKarte(); if (tab === 'lesezeichen') lesezeichenZeichnen(); }
}

// ---------- Lesen ----------
function sureZeichnen() {
  const s = aktuell, info = [s.bedeutung, s.ort, `${s.anzahl} Verse`].filter(Boolean).join(' · ');
  $('sureKopf').innerHTML = `<p class="arname">${esc(s.arabisch)}</p><h1>${s.nr}. ${esc(s.name)}</h1><p>${esc(info)}</p>`;
  let juz = 0;
  $('verse').innerHTML = s.verse.map((v, i) => {
    const trenner = v.juz && v.juz !== juz ? `<div class="trenner">✦ JUZ ${v.juz} ✦</div>` : '';
    juz = v.juz || juz;
    const gemerkt = lesezeichen.some((l) => l.sure === s.nr && l.vers === v.nr);
    return `${i && trenner ? trenner : ''}<article class="vers" id="v${v.nr}" data-i="${i}">
      <div class="vkopf"><span class="vnr">${s.nr}:${v.nr}</span><span class="aktionen">
        <button data-a="spielen" aria-label="Ab hier anhören">▶</button><button data-a="merken" class="${gemerkt ? 'an' : ''}" aria-label="Lesezeichen">${gemerkt ? '★' : '☆'}</button><button data-a="teilen" aria-label="Teilen">↗</button></span></div>
      <p class="ar" lang="ar">${esc(v.arabisch)} <span class="ende">﴿${D.arabischeZahl(v.nr)}﴾</span></p>
      ${einst.laut && v.laut ? `<p class="laut">${esc(v.laut)}</p>` : ''}
      ${v.uebersetzung ? `<p class="tr">${esc(v.uebersetzung)}</p>` : ''}
      ${v.sajda ? '<span class="sajda">۩ Niederwerfung (Sajda)</span>' : ''}</article>`;
  }).join('');
  $('vorigeSure').disabled = s.nr <= 1; $('naechsteSure').disabled = s.nr >= 114;
}
async function sureZeigen(nr, vers) {
  if (!(nr >= 1 && nr <= 114)) { location.hash = '#/'; return; }
  zeige('lese');
  const neu = !aktuell || aktuell.nr !== nr || aktuell.ue !== einst.uebersetzung || aktuell.mitLaut !== einst.laut;
  if (neu) {
    if (audio.sureNr && audio.sureNr !== nr) audioStopp();
    kopf(sureName(nr), 'Lädt …', true); laden(true);
    $('sureKopf').innerHTML = ''; $('verse').innerHTML = '';
    try {
      aktuell = await D.sure(nr, einst.uebersetzung, einst.laut);
      Object.assign(aktuell, { ue: einst.uebersetzung, mitLaut: einst.laut });
    } catch (e) {
      laden(false); aktuell = null;
      $('verse').innerHTML = `<div class="karte fehler"><p>${esc(e.message)}</p><button class="knopf" id="nochmal">Nochmal versuchen</button></div>`;
      $('nochmal').onclick = () => sureZeigen(nr, vers);
      return;
    }
    laden(false); sureZeichnen();
  }
  kopf(`${aktuell.nr}. ${aktuell.name}`, [aktuell.bedeutung, `${aktuell.anzahl} Verse`].filter(Boolean).join(' · '), true);
  if (vers > 1) requestAnimationFrame(() => $(`v${vers}`)?.scrollIntoView({ block: 'start' }));
  else if (neu) window.scrollTo(0, 0);
  zuletztMerken(nr, vers || 1);
  if (audio.sureNr === nr && audio.index >= 0) markieren(false);
}
function zuletztMerken(sure, vers) { zuletzt = { sure, vers }; speicher.schreiben('koran-zuletzt', zuletzt); }
// beim Scrollen den obersten sichtbaren Vers als "zuletzt gelesen" merken
let scrollPlan = 0;
window.addEventListener('scroll', () => {
  if (!aktuell || $('leseSeite').classList.contains('versteckt') || scrollPlan) return;
  scrollPlan = setTimeout(() => {
    scrollPlan = 0;
    const oben = [...document.querySelectorAll('.vers')].find((el) => el.getBoundingClientRect().bottom > 110);
    if (oben) zuletztMerken(aktuell.nr, aktuell.verse[Number(oben.dataset.i)].nr);
  }, 500);
}, { passive: true });

function merken(i, knopf) {
  const v = aktuell.verse[i], pos = lesezeichen.findIndex((l) => l.sure === aktuell.nr && l.vers === v.nr);
  if (pos >= 0) { lesezeichen.splice(pos, 1); hinweis('Lesezeichen entfernt'); }
  else { lesezeichen.unshift({ sure: aktuell.nr, vers: v.nr, text: v.uebersetzung.slice(0, 90), zeit: Date.now() }); hinweis(`Gemerkt: ${aktuell.name} ${aktuell.nr}:${v.nr}`); }
  lesezeichen = lesezeichen.slice(0, 200); speicher.schreiben('koran-lesezeichen', lesezeichen);
  knopf.classList.toggle('an', pos < 0); knopf.textContent = pos < 0 ? '★' : '☆';
}
async function teilen(i) {
  const v = aktuell.verse[i], text = `${v.arabisch}\n\n${v.uebersetzung}\n— ${aktuell.name} ${aktuell.nr}:${v.nr}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); hinweis('Vers kopiert'); }
  } catch { /* abgebrochen */ }
}
$('verse').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]'); if (!b || !aktuell) return;
  const i = Number(b.closest('.vers').dataset.i);
  if (b.dataset.a === 'spielen') audioStart(i);
  else if (b.dataset.a === 'merken') merken(i, b);
  else teilen(i);
});
$('vorigeSure').onclick = () => { if (aktuell?.nr > 1) location.hash = `#/sure/${aktuell.nr - 1}`; };
$('naechsteSure').onclick = () => { if (aktuell?.nr < 114) location.hash = `#/sure/${aktuell.nr + 1}`; };

// ---------- Rezitation ----------
const rezName = () => (D.REZITATOREN.find((r) => r.id === einst.rezitator) || D.REZITATOREN[0]).name;
async function audioStart(index) {
  if (!aktuell) return;
  if (!audio.liste || audio.sureNr !== aktuell.nr || audio.rez !== einst.rezitator) {
    laden(true);
    try { audio.liste = await D.rezitation(aktuell.nr, einst.rezitator); Object.assign(audio, { sureNr: aktuell.nr, rez: einst.rezitator }); }
    catch (e) { laden(false); hinweis(e.message); return; }
    laden(false);
  }
  audio.index = Math.max(0, Math.min(index, audio.liste.length - 1)); audio.gezaehlt = 0;
  abspielen();
}
function abspielen(ersatz = false) {
  const e = audio.liste?.[audio.index];
  if (!e?.url) { hinweis('Für diesen Vers gibt es keine Aufnahme.'); return; }
  player.src = ersatz && e.ersatz ? e.ersatz : e.url;
  player.play().catch(() => hinweis('Tippe auf ▶, um die Rezitation zu starten.'));
  markieren(true); spielerZeigen();
}
function markieren(scrollen) {
  document.querySelectorAll('.vers.aktiv').forEach((el) => el.classList.remove('aktiv'));
  const nr = audio.liste?.[audio.index]?.nr, el = nr && aktuell?.nr === audio.sureNr ? $(`v${nr}`) : null;
  if (!el) return;
  el.classList.add('aktiv');
  if (scrollen && einst.folgen) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function spielerZeigen() {
  const nr = audio.liste?.[audio.index]?.nr;
  $('spieler').classList.remove('versteckt');
  $('spTitel').textContent = `${sureName(audio.sureNr)} ${audio.sureNr}:${nr}`;
  $('spRezitator').textContent = `${rezName()}${audio.wiederholen !== 'aus' ? ` · Wiederholen: ${audio.wiederholen === '3' ? '3×' : 'endlos'}` : ''}`;
  $('spWdh').classList.toggle('an', audio.wiederholen !== 'aus');
  if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${sureName(audio.sureNr)} ${audio.sureNr}:${nr}`, artist: rezName(), album: 'Koran' });
  }
}
function audioStopp() { player.pause(); player.removeAttribute('src'); audio.index = -1; $('spieler').classList.add('versteckt'); document.querySelectorAll('.vers.aktiv').forEach((el) => el.classList.remove('aktiv')); }
const schritt = (d) => { if (!audio.liste) return; const n = audio.index + d; if (n >= 0 && n < audio.liste.length) { audio.index = n; audio.gezaehlt = 0; abspielen(); } };
player.addEventListener('play', () => { $('spPlay').textContent = '⏸'; });
player.addEventListener('pause', () => { $('spPlay').textContent = '▶'; });
player.addEventListener('timeupdate', () => { $('fortschritt').style.width = `${player.duration ? (player.currentTime / player.duration) * 100 : 0}%`; });
player.addEventListener('error', () => { if (player.src && audio.liste?.[audio.index]?.ersatz && !player.src.includes(audio.liste[audio.index].ersatz)) abspielen(true); });
player.addEventListener('ended', () => {
  audio.gezaehlt++;
  if (audio.wiederholen === 'endlos' || (audio.wiederholen === '3' && audio.gezaehlt < 3)) { player.currentTime = 0; player.play().catch(() => {}); return; }
  audio.gezaehlt = 0;
  if (audio.index + 1 < audio.liste.length) { audio.index++; abspielen(); }
  else { $('spPlay').textContent = '▶'; hinweis(`${sureName(audio.sureNr)} ist zu Ende.`); }
});
$('spPlay').onclick = () => { if (player.paused) { if (!player.src) abspielen(); else player.play().catch(() => {}); } else player.pause(); };
$('spVor').onclick = () => schritt(1);
$('spZurueck').onclick = () => schritt(-1);
$('spZu').onclick = audioStopp;
$('spWdh').onclick = () => { audio.wiederholen = { aus: '3', 3: 'endlos', endlos: 'aus' }[audio.wiederholen]; audio.gezaehlt = 0; spielerZeigen(); hinweis(audio.wiederholen === 'aus' ? 'Wiederholen aus' : `Jeder Vers ${audio.wiederholen === '3' ? '3×' : 'endlos'} – gut zum Auswendiglernen`); };
if ('mediaSession' in navigator) {
  for (const [a, f] of [['play', () => player.play()], ['pause', () => player.pause()], ['nexttrack', () => schritt(1)], ['previoustrack', () => schritt(-1)]]) {
    try { navigator.mediaSession.setActionHandler(a, f); } catch { /* nicht unterstützt */ }
  }
}

// ---------- Suche ----------
async function sucheZeigen() { zeige('such'); kopf('Suche', `In der Übersetzung: ${(D.UEBERSETZUNGEN.find((u) => u.id === einst.uebersetzung) || {}).name || ''}`, true); setTimeout(() => $('suchFeld').focus(), 50); }
$('suchForm').onsubmit = async (e) => {
  e.preventDefault();
  const wort = $('suchFeld').value.trim();
  if (wort.length < 2) { hinweis('Bitte mindestens 2 Buchstaben eingeben.'); return; }
  laden(true); $('suchInfo').textContent = ''; $('suchListe').innerHTML = '';
  let treffer = [];
  try { treffer = await D.suche(wort, einst.uebersetzung); await surenLaden(); } catch (err) { laden(false); hinweis(err.message); return; }
  laden(false);
  const muster = new RegExp(esc(wort).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  $('suchInfo').textContent = treffer.length ? `${treffer.length}${treffer.length >= 60 ? '+' : ''} Treffer für „${wort}“` : `Keine Treffer für „${wort}“.`;
  $('suchListe').innerHTML = treffer.map((t) => `<a class="zeile" href="#/sure/${t.sure}/${t.vers}"><span class="nr"><i>${t.sure}</i></span><span class="mitte"><b>${esc(t.sureName || sureName(t.sure))} ${t.sure}:${t.vers}</b><small style="white-space:normal">${esc(t.text).replace(muster, (m) => `<mark>${m}</mark>`)}</small></span></a>`).join('');
};

// ---------- Einstellungen ----------
function einstFuellen() {
  $('eUebersetzung').innerHTML = D.UEBERSETZUNGEN.map((u) => `<option value="${u.id}">${esc(u.sprache)} – ${esc(u.name)}</option>`).join('');
  $('eRezitator').innerHTML = D.REZITATOREN.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  Object.assign($('eUebersetzung'), { value: einst.uebersetzung }); $('eRezitator').value = einst.rezitator;
  $('eLaut').checked = einst.laut; $('eFolgen').checked = einst.folgen; $('eAr').value = einst.ar; $('eTr').value = einst.tr; $('eNacht').value = einst.nacht;
  $('eArWert').textContent = `${einst.ar} px`; $('eTrWert').textContent = `${einst.tr} px`;
}
$('einstKnopf').onclick = () => { einstFuellen(); $('einst').showModal(); };
$('einst').addEventListener('input', () => {
  Object.assign(einst, { uebersetzung: $('eUebersetzung').value, rezitator: $('eRezitator').value, laut: $('eLaut').checked, folgen: $('eFolgen').checked, ar: Number($('eAr').value), tr: Number($('eTr').value), nacht: $('eNacht').value });
  $('eArWert').textContent = `${einst.ar} px`; $('eTrWert').textContent = `${einst.tr} px`;
  speicher.schreiben('koran-einst', einst); design();
});
$('einst').addEventListener('close', () => {
  if (aktuell && !$('leseSeite').classList.contains('versteckt') && (aktuell.ue !== einst.uebersetzung || aktuell.mitLaut !== einst.laut)) sureZeigen(aktuell.nr, zuletzt?.sure === aktuell.nr ? zuletzt.vers : 1);
  if (audio.rez && audio.rez !== einst.rezitator && audio.index >= 0) { const i = audio.index; audio.liste = null; audioStart(i); }
});

// ---------- Navigation ----------
async function route() {
  const t = location.hash.replace(/^#\/?/, '').split('/');
  if (t[0] === 'sure') { await surenLaden(); await sureZeigen(Number(t[1]), Number(t[2]) || 0); }
  else if (t[0] === 'suche') sucheZeigen();
  else startZeigen();
}
window.addEventListener('hashchange', route);
$('zurueck').onclick = () => { location.hash = '#/'; };
$('sucheKnopf').onclick = () => { location.hash = '#/suche'; };
$('filter').addEventListener('input', surenZeichnen);
document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) tabZeigen(b.dataset.tab); });
$('lzListe').addEventListener('click', (e) => {
  const b = e.target.closest('[data-weg]'); if (!b) return;
  lesezeichen.splice(Number(b.dataset.weg), 1); speicher.schreiben('koran-lesezeichen', lesezeichen); lesezeichenZeichnen();
});
$('juzListe').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-juz]'); if (!b) return;
  laden(true);
  try { const s = await D.juz(Number(b.dataset.juz)); laden(false); if (s) location.hash = `#/sure/${s.sure}/${s.vers}`; }
  catch (err) { laden(false); hinweis(err.message); }
});

design(); juzZeichnen(); route();
