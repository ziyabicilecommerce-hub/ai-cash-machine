// Post-Bremse für alle Bots (31.12., Nutzer: "mit Buffer, keine Fehler, nicht zu viel, warten"):
// höchstens ein Video je Kanal in 20 Stunden und mindestens 30 Minuten zwischen zwei Kanälen. Jeder Post bekommt eine feste Uhrzeit,
// Buffer wartet dann von selbst. Gefragt wird immer Buffer (nicht unser Protokoll), damit sich verschiedene Bots nicht überschneiden.
//   node automations/lib/postbremse.mjs --frei <kanal-id>  -> schreibt den Grund, wenn der Kanal heute nichts mehr bekommt (sonst nichts)
import { pathToFileURL } from 'node:url';
import { API, wartezeit } from './bufferPoster.mjs';
import { KANAL_LISTE, anzeigeName } from './kanaele.mjs';

export const RUHE_STUNDEN = 20;
export const ABSTAND_MIN = 30;
export const VORLAUF_MIN = 4;   // so weit muss die Uhrzeit mindestens in der Zukunft liegen
const MIN = 60000;
const zeit = (p) => Date.parse(p.sentAt || p.dueAt || '');
// Fehlgeschlagene Posts, Entwürfe und Stories (ohne Text) zählen nicht
const zaehlt = (p) => !['error', 'draft'].includes(p.status) && (p.text === undefined || String(p.text || '').trim() !== '') && zeit(p) > 0;
const uhr = (t) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t));

/** Nächste freie Uhrzeit für diesen Kanal, frühestens in abMin Minuten: { ok, dueAt } oder { ok: false, grund } */
export function naechsterPlatz(posts, kanal, { jetzt = Date.now(), abMin = 0 } = {}) {
  const echte = posts.filter(zaehlt).sort((a, b) => zeit(a) - zeit(b));
  let t = jetzt + Math.max(VORLAUF_MIN, Number(abMin) || 0) * MIN;
  for (const p of echte) if (Math.abs(zeit(p) - t) < ABSTAND_MIN * MIN) t = zeit(p) + ABSTAND_MIN * MIN;
  const eigener = echte.find((p) => p.channelId === kanal && Math.abs(zeit(p) - t) < RUHE_STUNDEN * 60 * MIN);
  if (eigener) return { ok: false, grund: `${anzeigeName(kanal)}: hat schon ein Video (${uhr(zeit(eigener))} Uhr), nur eins in ${RUHE_STUNDEN} Stunden` };
  return { ok: true, dueAt: new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z') };
}

async function gql(token, query, variables) {
  for (let versuch = 1; ; versuch++) {
    const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ query, variables }) });
    const d = await res.json().catch(() => ({}));
    if (res.ok && !d.errors?.length) return d.data;
    const sek = res.status === 429 && versuch === 1 ? wartezeit(res, d) : NaN;
    if (!(sek > 0 && sek <= 960)) throw new Error(`Buffer ${res.status}: ${(d.errors || []).map((e) => e.message).join('; ').slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, (sek + 5) * 1000));
  }
}

/** Alles, was auf unseren Kanälen in den letzten 24 Stunden lief oder schon eingeplant ist */
export async function ladePosts(token = (process.env.BUFFER_ACCESS_TOKEN || '').trim(), jetzt = Date.now()) {
  if (!token) throw new Error('BUFFER_ACCESS_TOKEN fehlt');
  const orgId = (process.env.BUFFER_ORGANISATION || '').trim() || (await gql(token, '{ account { organizations { id } } }')).account.organizations[0]?.id;
  const d = await gql(token, 'query($i: PostsInput!) { posts(input: $i, first: 100) { edges { node { id status channelId dueAt sentAt text } } } }',
    { i: { organizationId: orgId, filter: { channelIds: KANAL_LISTE.map((k) => k.id), dueAt: { start: new Date(jetzt - 24 * 60 * MIN).toISOString() } } } });
  return (d.posts.edges || []).map((e) => e.node);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , art, kanal] = process.argv;
  if (art !== '--frei' || !KANAL_LISTE.some((k) => k.id === kanal)) { console.error('Aufruf: node postbremse.mjs --frei <kanal-id>'); process.exit(1); }
  // Antwortet Buffer nicht, wird lieber nicht gepostet: der nächste Lauf versucht es wieder
  try { const p = naechsterPlatz(await ladePosts(), kanal); if (!p.ok) console.log(p.grund); } catch (e) { console.log(`Buffer antwortet gerade nicht (${String(e.message).slice(0, 120)})`); }
}
