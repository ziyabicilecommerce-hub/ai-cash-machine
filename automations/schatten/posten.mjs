// Schatten-Serie: postet eine fertig gerenderte Folge über Buffer auf ein TikTok-Konto (mit KI-Kennzeichnung).
// Aufruf: node posten.mjs <folge.json> <video-url> <buffer-kanal-id>   (Secret BUFFER_ACCESS_TOKEN)
// Ende 3 = der Kanal hatte heute schon ein Video (Post-Bremse). AB_MIN = frühestens in so vielen Minuten, OHNE_BREMSE=1 = sofort (nur von Hand).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { API, POST_MUTATION, postInput, wartezeit, limitKoepfe } from '../lib/bufferPoster.mjs';
import { ladePosts, naechsterPlatz } from '../lib/postbremse.mjs';

// Wenige, gesuchte Nischen-Tags statt #fyp - dazu ein eigener Serien-Tag, über den man alle Teile findet.
const TAGS = '#horrortok #gruselgeschichte #creepypasta #gänsehaut #horrorstory';
const TAGS_EN = '#horrortok #scarystories #creepypasta #horrorstory #scary';  // 21.11.: englische Videos (Englisch-Test)
export const serienTag = (folge) => `#${String(folge.titel || '').split(' – ')[0].toLowerCase().replace(/[^a-zäöüß0-9]+/g, '')}`;

// Beschreibung: Hook + Frage an die Zuschauer (für Kommentare), Teil-Nummer, Hashtags und klarer KI-Hinweis.
export function serienText(folge) {
  const teil = String(folge.titel || '').match(/Teil (\d+)/)?.[1];
  const kopf = String(folge.caption || folge.titel || '').trim();
  const gesamt = folge.teile || 12;
  const weiter = teil && Number(teil) < gesamt ? ` Folg mir, Teil ${Number(teil) + 1} kommt bald ⏰` : '';
  if (folge.sprache === 'en') return `${kopf}\n\n${TAGS_EN} ${serienTag(folge)}\n(AI-generated, fictional story)`.slice(0, 2200);
  return `${kopf}${teil ? ` (Teil ${teil}/${gesamt})` : ''}${weiter}\n\n${TAGS} ${serienTag(folge)}${teil ? ` #teil${teil}` : ''}\n(KI-generiert, frei erfundene Geschichte)`.slice(0, 2200);
}

export const serienTitel = (folge) => String(folge.titel || '').slice(0, 90);

async function main() {
  const [datei, url, kanal] = process.argv.slice(2);
  const token = process.env.BUFFER_ACCESS_TOKEN;
  if (!datei || !/^https:\/\//.test(url || '') || !/^[a-f\d]{24}$/.test(kanal || '')) throw new Error('Aufruf: node posten.mjs <folge.json> <https-video-url> <kanal-id>');
  if (!token) { console.log('[schatten] BUFFER_ACCESS_TOKEN fehlt - nicht gepostet.'); process.exit(2); }
  const folge = JSON.parse(readFileSync(datei, 'utf8'));
  // Instagram/YouTube-Kanal? Dann Text + Metadaten wie beim Buffer-Verteiler (Reel bzw. Short, KI-Hinweis), sonst TikTok
  const { KANAELE, beitrag } = await import('../lib/bufferVerteiler.mjs');
  const k = KANAELE.find((x) => x.id === kanal);
  const input = k ? { channelId: kanal, schedulingType: 'automatic', mode: 'shareNow', assets: [{ video: { url } }],
    ...beitrag({ caption: folge.caption, titel: folge.titel }, k.dienst, folge.sprache === 'en' ? 'horror-en' : 'horror') }
    : postInput(kanal, serienText(folge), url, { titel: serienTitel(folge) });
  if (process.env.OHNE_BREMSE !== '1') {
    const platz = naechsterPlatz(await ladePosts(token), kanal, { abMin: process.env.AB_MIN });
    if (!platz.ok) { console.log('[schatten] Nicht gepostet -', platz.grund); process.exit(3); }
    Object.assign(input, { mode: 'customScheduled', dueAt: platz.dueAt });
    console.log('[schatten] eingeplant für', platz.dueAt);
  }
  // 01.12.: Buffer-Limit (429) -> einmal warten, wenn Buffer höchstens ~16 Min. nennt, dann erneut versuchen
  let res, daten, ergebnis;
  for (let versuch = 1; versuch <= 2; versuch++) {
    res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ query: POST_MUTATION, variables: { input } }) });
    daten = await res.json().catch(() => ({}));
    ergebnis = daten?.data?.createPost;
    if (res.status !== 429 || versuch === 2) break;
    const sek = wartezeit(res, daten);
    console.log(`[schatten] Buffer-Limit erreicht (${limitKoepfe(res) || 'ohne Angaben'}, warten: ${Number.isFinite(sek) ? `${sek} s` : 'unbekannt'})`);
    if (!(sek > 0 && sek <= 960)) break;
    await new Promise((r) => setTimeout(r, (sek + 5) * 1000));
  }
  if (!res.ok || !ergebnis?.post?.id || daten.errors) {  // Erfolg nur mit Post-ID - Fehler kommen mit eigenem Typnamen, nicht 'MutationError'
    console.log('[schatten] Posten fehlgeschlagen:', res.status, ergebnis?.message || JSON.stringify(daten.errors || daten).slice(0, 300));
    process.exit(1);
  }
  // 28.12.: Buffer legt den Post an, lehnt ihn aber sofort ab (z. B. YouTube-Tageslimit) - das ist kein Erfolg
  if (ergebnis.post.status === 'error') { console.log('[schatten] Von Buffer abgelehnt:', folge.titel, ergebnis.post.id); process.exit(1); }
  console.log('[schatten] gepostet:', folge.titel, ergebnis.post?.id, ergebnis.post?.status);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exit(1); });
