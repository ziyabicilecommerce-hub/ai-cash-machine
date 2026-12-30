// Postet den fertigen Film ueber dein eigenes Buffer-Konto, mit KI-Kennzeichnung: node posten.mjs filme/name.json <https-video-url>
// Braucht das Secret BUFFER_ACCESS_TOKEN und die Variable BUFFER_KONTO (Name des Kontos in Buffer).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const API = 'https://api.buffer.com', TAGS = { de: '#horrortok #gruselgeschichte #horrorstory', en: '#horrortok #scarystories #horrorstory', tr: '#korku #korkuhikayesi #horrortok' };
const HINWEIS = { de: '(KI-generiert, frei erfundene Geschichte)', en: '(AI-generated, fictional story)', tr: '(Yapay zekâ ile üretildi, hikâye kurgudur)' };

/** Text und Angaben je Netzwerk; die KI-Kennzeichnung ist immer an */
export function beitrag(film, dienst) {
  const s = film.sprache || 'de', text = `${film.beschreibung}\n\n${TAGS[s]}\n${HINWEIS[s]}`.slice(0, 2100), titel = String(film.titel).slice(0, 90);
  if (dienst === 'tiktok') return { text, metadata: { tiktok: { isAiGenerated: true, title: titel } } };
  if (dienst === 'instagram') return { text, metadata: { instagram: { type: 'reel', shouldShareToFeed: true, isAiGenerated: true } } };
  if (dienst === 'youtube') return { text, metadata: { youtube: { title: `${titel} #shorts`, categoryId: '24', madeForKids: false, isAiGenerated: true, privacy: 'public' } } };
  throw new Error(`Posten geht auf TikTok, Instagram und YouTube, nicht auf ${dienst}.`);
}
/** Das Konto nach Namen suchen; ohne Namen nur, wenn es genau eins gibt */
export function kontoFinden(kanaele, name) {
  const n = String(name || '').trim().replace(/^@/, '').toLowerCase(), t = n ? kanaele.filter((k) => k.name.toLowerCase().replace(/^@/, '') === n) : kanaele;
  if (t.length === 1) return t[0];
  throw new Error(`${n ? `Kein eindeutiges Konto "${name}" gefunden` : 'Trag die Variable BUFFER_KONTO ein'}. In deinem Buffer sind: ${kanaele.map((k) => `${k.name} (${k.service})`).join(', ') || 'keine Konten'}.`);
}

async function main() {
  const [datei, url] = process.argv.slice(2), token = (process.env.BUFFER_ACCESS_TOKEN || '').trim();
  if (!/^https:\/\//.test(url || '')) throw new Error('Aufruf: node posten.mjs filme/name.json <https-video-url>');
  if (!token) throw new Error('Das Secret BUFFER_ACCESS_TOKEN fehlt. Der Film ist fertig, wurde aber nicht gepostet.');
  const film = JSON.parse(readFileSync(datei, 'utf8'));
  const frage = async (query, variables) => { const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ query, variables }) }), d = await r.json().catch(() => ({})); if (!r.ok || d.errors) throw new Error(`Buffer antwortet mit ${r.status}: ${JSON.stringify(d.errors || d).slice(0, 300)}`); return d.data; };
  const orgs = (await frage('{ account { organizations { id } } }')).account.organizations, kanaele = [];
  for (const o of orgs) kanaele.push(...(await frage('query($i: ChannelsInput!) { channels(input: $i) { id name service } }', { i: { organizationId: o.id } })).channels);
  const k = kontoFinden(kanaele, process.env.BUFFER_KONTO);
  const { createPost: e } = await frage('mutation($input: CreatePostInput!) { createPost(input: $input) { __typename ... on PostActionSuccess { post { id status } } ... on MutationError { message } } }',
    { input: { channelId: k.id, schedulingType: 'automatic', mode: 'shareNow', assets: [{ video: { url } }], ...beitrag(film, k.service) } });
  if (!e?.post?.id || e.post.status === 'error') throw new Error(`Buffer hat den Post abgelehnt: ${e?.message || 'ohne Begründung'}`);
  console.log(`✅ "${film.titel}" ist an ${k.name} (${k.service}) übergeben.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.log(`❌ ${e.message}`); process.exit(1); });
