// Werkstatt: Geschichte schreiben, Szenen auswaehlen, sofort ansehen, Datei in das eigene GitHub legen.
import { ORTE, KAMERA, LICHT, FIGUREN, HALTUNG, PLATZ, TUER, BETT, TOENE, SPRACHEN, rein, woerter, stelle, schaetzen, pruefen } from './kino/regeln.js';

const $ = (s) => document.querySelector(s), LAGER = 'kino-werkstatt', KONTO = 'kino-werkstatt-konto';
const text = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } };
let film, spieler = null;

/** Jedes Wort als Auswahl: "Tür" oder "Tür#2" */
function wortListe() { const z = {}; return woerter(film.text).map((w, i) => { const r = rein(w); z[r] = (z[r] || 0) + 1; const roh = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''); return [z[r] > 1 ? `${roh}#${z[r]}` : roh, `${i + 1}. ${w}`]; }); }
const auswahl = (feld, liste, wert, leer) => `<select data-feld="${feld}">${leer !== undefined ? `<option value="">${leer}</option>` : ''}${liste.map(([k, n]) => `<option value="${text(k)}"${k === wert ? ' selected' : ''}>${text(n)}</option>`).join('')}</select>`;
const paare = (o) => Object.entries(o);
/** Wort-Marken vereinheitlichen, damit die Auswahl sie wiederfindet */
function ordnen() { const w = wortListe(), m = (x) => (x && stelle(woerter(film.text), x) >= 0 ? w[stelle(woerter(film.text), x)][0] : x); film.szenen.forEach((s, i) => { if (i) s.ab = m(s.ab); else delete s.ab; (s.figuren ?? []).forEach((g) => { if (g.erscheint) g.erscheint = m(g.erscheint); }); }); (film.toene ?? []).forEach((t) => { t.bei = m(t.bei); }); }

function szeneHtml(s, i, w) {
  const f = (s.figuren ?? []).map((g, j) => `<div class="figur" data-figur="${j}"><div class="reihe">${auswahl('wer', paare(FIGUREN), g.wer)}<button type="button" class="weg" data-tat="figur-weg" aria-label="Figur löschen">✕</button></div>
    <div class="reihe"><label>Haltung${auswahl('haltung', paare(HALTUNG), g.haltung || 'steht')}</label><label>Platz${auswahl('platz', paare(PLATZ), g.platz || 'mitte')}</label></div><label>Taucht auf beim Wort${auswahl('erscheint', w, g.erscheint, 'sofort da')}</label>
    <label class="hake"><input type="checkbox" data-feld="kommt"${g.kommt ? ' checked' : ''}> kommt näher</label><label class="hake"><input type="checkbox" data-feld="augen"${g.augen ? ' checked' : ''}> leuchtende Augen</label><label class="hake"><input type="checkbox" data-feld="weg"${g.blick === 'weg' ? ' checked' : ''}> schaut weg</label></div>`).join('');
  return `<article class="szene" data-szene="${i}"><header><b>Szene ${i + 1}</b><span><button type="button" data-tat="zeigen">▶ ansehen</button>${i ? '<button type="button" class="weg" data-tat="szene-weg" aria-label="Szene löschen">✕</button>' : ''}</span></header>
    ${i ? `<label>Beginnt beim Wort${auswahl('ab', w, s.ab, 'Wort wählen')}</label>` : '<p class="klein">Beginnt mit dem ersten Wort.</p>'}
    <div class="reihe"><label>Ort${auswahl('ort', paare(ORTE), s.ort)}</label><label>Kamera${auswahl('kamera', paare(KAMERA), s.kamera || 'ran')}</label></div>
    <div class="reihe"><label>Licht${auswahl('licht', paare(LICHT), s.licht || 'an')}</label>${s.ort === 'zimmer' ? `<label>Tür${auswahl('tuer', paare(TUER), s.tuer || 'zu')}</label>` : ''}</div>${f}
    <button type="button" class="leise" data-tat="figur-neu">+ Figur</button></article>`;
}
function malen() {
  ordnen(); const w = wortListe(); for (const k of ['titel', 'text', 'beschreibung', 'schluss']) $(`#${k}`).value = film[k] ?? '';
  $('#sprache').innerHTML = paare(SPRACHEN).map(([k, n]) => `<option value="${k}"${k === (film.sprache || 'de') ? ' selected' : ''}>${n}</option>`).join('');
  $('#klang').innerHTML = paare(BETT).map(([k, n]) => `<label class="hake"><input type="checkbox" value="${k}"${[film.klang ?? []].flat().includes(k) ? ' checked' : ''}> ${n}</label>`).join('');
  $('#szenen').innerHTML = film.szenen.map((s, i) => szeneHtml(s, i, w)).join('');
  $('#toene').innerHTML = (film.toene ?? []).map((t, i) => `<div class="reihe" data-ton="${i}">${auswahl('ton', paare(TOENE), t.ton)}${auswahl('bei', w, t.bei, 'Wort wählen')}<button type="button" class="weg" data-tat="ton-weg" aria-label="Geräusch löschen">✕</button></div>`).join(''); stand();
}
const dateiName = () => (film.titel || 'mein-film').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mein-film';
const alsText = () => JSON.stringify(film, null, 2);
function stand() {
  const f = pruefen(film), sek = schaetzen(film.text).at(-1)?.[2] ?? 0; merke(LAGER, film);
  $('#fehler').innerHTML = f.length ? `<b>Noch ${f.length === 1 ? 'ein Punkt' : `${f.length} Punkte`} offen:</b><ul>${f.map((x) => `<li>${text(x)}</li>`).join('')}</ul>` : `<b class="gut">✅ Alles in Ordnung.</b> Ungefähr ${Math.round(sek + 2.5)} Sekunden.`;
  $('#name').textContent = `${dateiName()}.json`; $('#name2').textContent = dateiName(); for (const k of ['#speichern', '#abspielen', '#kopieren']) $(k).toggleAttribute('disabled', f.length > 0); links();
}
function links() {
  const { konto = '', repo = 'mein-kino' } = lies(KONTO) || {}, gut = /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(konto) && /^[\w.-]{1,100}$/.test(repo), ziel = gut ? `https://github.com/${konto}/${repo}` : '';
  $('#neuRepo').href = `https://github.com/new?name=${encodeURIComponent(repo || 'mein-kino')}&visibility=public`; const setze = (id, u) => { const a = $(id); if (ziel) a.href = ziel + u; else a.removeAttribute('href'); a.classList.toggle('aus', !ziel); };
  setze('#neuFlow', '/new/main?filename=.github/workflows/film.yml'); setze('#start', '/actions/workflows/film.yml'); setze('#fertig', '/releases'); setze('#geheim', '/settings/secrets/actions'); setze('#speichernLink', '/new/main/filme'); $('#kontoFehlt').hidden = gut; return ziel;
}

async function kopieren(inhalt, knopf) {
  try { await navigator.clipboard.writeText(inhalt); } catch { const a = document.createElement('textarea'); a.value = inhalt; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  const alt = knopf.textContent; knopf.textContent = '✅ Kopiert'; setTimeout(() => { knopf.textContent = alt; }, 1800);
}

/** Vorschau: derselbe Film wie spaeter, nur kleiner und mit geschaetzten Sprechzeiten */
async function vorschau(ab = 0) {
  if (pruefen(film).length) { $('#fehler').scrollIntoView({ behavior: 'smooth' }); return; }
  stopp(); const b = $('#buehne'); b.hidden = false; $('#lade').hidden = false; b.scrollIntoView({ behavior: 'smooth', block: 'center' }); await new Promise((r) => setTimeout(r, 60));
  try {
    const { leinwand } = await import('./kino/leinwand.js'), { r, f } = await leinwand(324, 576, schaetzen(film.text), JSON.parse(alsText())); $('#lade').hidden = true;
    const s = { r, an: true, dauer: f.dauer, t: Math.min(ab, f.dauer), letzt: 0, bild: f.bild }; spieler = s; $('#bild').replaceChildren(r.domElement); $('#zeit').max = f.dauer; s.schnitt = f.schnitt;
    const lauf = (jetzt) => { if (spieler !== s) return; if (s.an) { s.t += Math.min(0.12, (jetzt - (s.letzt || jetzt)) / 1000); if (s.t >= s.dauer) { s.t = s.dauer - 0.01; s.an = false; $('#pause').textContent = '↻ nochmal'; } } s.letzt = jetzt; if (s.t !== s.gemalt) { s.bild(s.t); s.gemalt = s.t; $('#zeit').value = s.t; } requestAnimationFrame(lauf); }; $('#pause').textContent = '⏸ Pause'; requestAnimationFrame(lauf);
  } catch (e) { $('#lade').hidden = true; $('#bild').innerHTML = `<p class="klein">Die Vorschau geht auf diesem Gerät nicht (${text(e.message)}). Den Film kannst du trotzdem rendern.</p>`; }
}
function stopp() { if (spieler) { spieler.r.dispose(); spieler.r.forceContextLoss(); spieler = null; } $('#bild').replaceChildren(); }

document.addEventListener('input', (e) => {
  const x = e.target, feld = x.dataset?.feld;
  if (['titel', 'text', 'beschreibung', 'schluss', 'sprache'].includes(x.id)) { film[x.id] = x.value; stand(); return; }
  if (x.closest('#klang')) { film.klang = [...document.querySelectorAll('#klang input:checked')].map((k) => k.value); stand(); return; }
  if (x.id === 'konto' || x.id === 'repo') { merke(KONTO, { konto: $('#konto').value.trim().replace(/^@/, ''), repo: $('#repo').value.trim() || 'mein-kino' }); links(); return; }
  if (x.id === 'zeit' && spieler) { spieler.an = false; spieler.t = Number(x.value); $('#pause').textContent = '▶ weiter'; return; }
  if (!feld) return; const ton = x.closest('[data-ton]'), szene = x.closest('[data-szene]'), figur = x.closest('[data-figur]');
  const o = ton ? film.toene[ton.dataset.ton] : figur ? film.szenen[szene.dataset.szene].figuren[figur.dataset.figur] : film.szenen[szene.dataset.szene];
  if (feld === 'weg') { if (x.checked) o.blick = 'weg'; else delete o.blick; } else if (x.type === 'checkbox') { if (x.checked) o[feld] = true; else delete o[feld]; } else if (x.value) o[feld] = x.value; else delete o[feld];
  if (feld === 'ort') { if (x.value !== 'zimmer') delete o.tuer; malen(); } else stand();
});
$('#text').addEventListener('change', () => malen());                 // neuer Text = neue Woerter zur Auswahl
document.addEventListener('click', async (e) => {
  const x = e.target.closest('button, a.aus'); if (!x) return; const tat = x.dataset.tat, i = Number(x.closest('[data-szene]')?.dataset.szene), s = film.szenen[i];
  if (x.matches('a.aus')) { $('#konto').focus(); return; }
  if (tat === 'szene-weg') film.szenen.splice(i, 1); else if (tat === 'figur-weg') s.figuren.splice(Number(x.closest('[data-figur]').dataset.figur), 1); else if (tat === 'figur-neu') (s.figuren ??= []).push({ wer: 'schatten', platz: 'mitte' });
  else if (tat === 'ton-weg') film.toene.splice(Number(x.closest('[data-ton]').dataset.ton), 1); else if (tat === 'zeigen') { const w = schaetzen(film.text), p = i ? stelle(w.map((y) => y[0]), s.ab) : 0; vorschau(Math.max(0, (w[p]?.[1] ?? 0) - 0.1)); return; }
  else if (x.id === 'szeneNeu') { const w = wortListe(), p = film.szenen.length > 1 ? stelle(woerter(film.text), film.szenen.at(-1).ab) : 0; film.szenen.push({ ab: w[Math.min(w.length - 1, p + 5)]?.[0], ort: film.szenen.at(-1)?.ort || 'wald', kamera: 'ran' }); }
  else if (x.id === 'tonNeu') (film.toene ??= []).push({ bei: wortListe()[0]?.[0], ton: 'klopf' });
  else if (x.id === 'abspielen') { vorschau(); return; } else if (x.id === 'pause') { if (spieler) { if (spieler.t >= spieler.dauer - 0.05) spieler.t = 0; spieler.an = !spieler.an; x.textContent = spieler.an ? '⏸ Pause' : '▶ weiter'; } return; }
  else if (x.id === 'zu') { stopp(); $('#buehne').hidden = true; return; } else if (x.id === 'kopieren') { kopieren(alsText(), x); return; } else if (x.id === 'flowKopieren') { kopieren(await (await fetch('film.yml')).text(), x); return; }
  else if (x.id === 'speichern') { await kopieren(alsText(), x); const z = links(); if (z) window.open(`${z}/new/main/filme?filename=${dateiName()}.json`, '_blank', 'noopener'); else $('#konto').focus(); return; }
  else if (x.id === 'leer') { if (!confirm('Alles löschen und neu anfangen?')) return; film = { titel: '', beschreibung: '', sprache: 'de', text: '', schluss: '', klang: ['wind'], szenen: [{ ort: 'wald', kamera: 'ich' }], toene: [] }; }
  else if (x.id === 'beispiel') { if (!confirm('Das Beispiel laden? Dein jetziger Film wird ersetzt.')) return; film = await (await fetch('filme/zweimal.json')).json(); } else return;
  malen();
});

const k = lies(KONTO) || {}; $('#konto').value = k.konto || ''; $('#repo').value = k.repo || 'mein-kino'; const alt = lies(LAGER);
film = alt && typeof alt.text === 'string' && Array.isArray(alt.szenen) && alt.szenen.length ? alt : await (await fetch('filme/zweimal.json')).json(); malen(); document.body.dataset.bereit = '1';
