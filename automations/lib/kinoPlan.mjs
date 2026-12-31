// 28.12. (Nutzer: "du postest ab sofort solche Videos"): 3D-Filme haben Vorrang vor den alten Videos.
// Vorrat: automations/kino/plan.json. Gepostet = Release "videobot-auto-<film>-<konto>", fertig gerendert = "ki-test-kino-<zeit>-<film>".
//   node kinoPlan.mjs --pause <konto>  -> schreibt einen Grund, wenn der alte Bot heute aussetzen soll (sonst nichts)
//   node kinoPlan.mjs --starten        -> stößt für jedes fällige Konto kino-posten.yml an
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const KONTEN = ['futureflowx3', 'futureflowxx', 'zyx_7851', 'desk.rebel', 'purivelle.785', 'giyuuu-sama'];
export const PAUSE_STUNDEN = 20;
export const kontoName = (name) => String(name || '').trim().replace(/\s+/g, '-');
export const ladePlan = () => JSON.parse(readFileSync(new URL('../kino/plan.json', import.meta.url), 'utf8')).filme;

const gepostetAm = (releases, film, konto) => releases.find((r) => r.tag_name === `videobot-auto-${film}-${konto}`)?.created_at;
const gerendert = (releases, film) => releases.filter((r) => new RegExp(`^ki-test-kino-\\d{8}-\\d{4}-${film}$`).test(r.tag_name)).sort((a, b) => b.tag_name.localeCompare(a.tag_name))[0]?.tag_name;

/** Nächster fertig gerenderter Film, der auf diesem Konto noch nicht lief */
export function naechsterFilm(plan, konto, releases) {
  for (const { film } of plan.filter((p) => p.konto === konto)) {
    const release = gerendert(releases, film);
    if (release && !gepostetAm(releases, film, konto)) return { film, release };
  }
  return null;
}

const zuletzt = (plan, konto, releases, jetzt) => plan.filter((p) => p.konto === konto).map((p) => ({ film: p.film, zeit: Date.parse(gepostetAm(releases, p.film, konto) || 0) }))
  .find((p) => p.zeit && jetzt - p.zeit < PAUSE_STUNDEN * 3600000);

/** Grund, warum der alte Bot auf diesem Konto gerade aussetzt; leer = er darf posten */
export function pauseGrund(plan, konto, releases, jetzt = Date.now()) {
  const lief = zuletzt(plan, konto, releases, jetzt);
  if (lief) return `3D-Film "${lief.film}" lief hier vor weniger als ${PAUSE_STUNDEN} Stunden`;
  const wartet = naechsterFilm(plan, konto, releases);
  return wartet ? `3D-Film "${wartet.film}" ist heute dran` : '';
}

/** Lief auf dem Konto gerade schon irgendein Video (auch eins im alten Look)? */
const liefSchon = (konto, releases, jetzt) => releases.some((r) => r.tag_name.startsWith('videobot-auto-') && r.tag_name.endsWith(`-${konto}`) && jetzt - Date.parse(r.created_at) < PAUSE_STUNDEN * 3600000);

/** Welche Konten bekommen jetzt einen Film? Höchstens ein Video je Konto und Tag, egal in welchem Look */
export const faellig = (plan, releases, jetzt = Date.now()) => KONTEN.filter((k) => !zuletzt(plan, k, releases, jetzt) && !liefSchon(k, releases, jetzt)).map((konto) => ({ konto, ...naechsterFilm(plan, konto, releases) })).filter((x) => x.film);

async function github(pfad, mehr = {}) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPOSITORY || process.env.REPO;
  if (!token || !repo) throw new Error('GH_TOKEN oder GITHUB_REPOSITORY fehlt');
  const res = await fetch(`https://api.github.com/repos/${repo}/${pfad}`, { ...mehr, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'kino-plan' } });
  if (!res.ok) throw new Error(`GitHub ${res.status} bei ${pfad.split('?')[0]}`);
  return res.status === 204 ? null : res.json();
}

/** Nur die Releases, die zum Plan gehören: je Film direkt nachgesehen, damit alte Posts nie aus der Liste rutschen */
export async function ladeReleases(plan) {
  const treffer = await Promise.all(plan.map(({ film, konto }) => github(`releases/tags/videobot-auto-${film}-${konto}`)
    .catch((e) => { if (/GitHub 404/.test(e.message)) return null; throw e; })));
  const neu = (await Promise.all([1, 2, 3].map((s) => github(`releases?per_page=100&page=${s}`)))).flat().filter((r) => /^(ki-test-kino|videobot-auto)-/.test(r.tag_name));
  return [...treffer.filter(Boolean), ...neu];
}

/** Für die alten Bots. Klappt die Abfrage nicht, posten sie ganz normal weiter. */
export async function kinoPause(name) {
  try { const plan = ladePlan(); return pauseGrund(plan, kontoName(name), await ladeReleases(plan)); } catch (e) { console.error(`[kino] ${e.message}`); return ''; }
}

async function starten() {
  const plan = ladePlan(), liste = faellig(plan, await ladeReleases(plan));
  const { workflow_runs: laeufe } = await github('actions/workflows/kino-posten.yml/runs?per_page=10');
  if (laeufe.some((l) => l.status !== 'completed')) { console.log('Es wird gerade schon ein Film gepostet - der nächste Lauf macht weiter.'); return; }
  if (!liste.length) console.log('Kein neuer 3D-Film im Vorrat - heute posten die anderen Bots.');
  for (const [i, { konto, film, release }] of liste.entries()) {
    await github('actions/workflows/kino-posten.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { release, film, konto, ab_min: String(i * 35) } }) });
    console.log(`🎬 ${film} -> @${konto} (${release})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , art, konto] = process.argv;
  if (art === '--pause') { const g = await kinoPause(konto); if (g) console.log(g); }
  else if (art === '--starten') await starten();
  else { console.error('Aufruf: node kinoPlan.mjs --pause <konto> | --starten'); process.exit(1); }
}
