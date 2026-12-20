// Kostenloser KI-Dienst (Pollinations, text.pollinations.ai) statt einer
// externen API mit Key (Claude/Gemini) - läuft server-seitig bei Pollinations
// selbst, komplett ohne API-Key, ohne Account, ohne Anmeldung irgendwo. Bis
// vor kurzem lief das über Ollama direkt im GitHub-Actions-Job (langsamer,
// schwächere Qualität, brauchte eine lokale Modell-Installation vor jedem
// Lauf) - Pollinations ist echte, live bestätigt funktionierende
// Cloud-Inferenz, deshalb schneller und ohne Installations-Overhead.
import { config, ueberspringenWerfen } from './config.mjs';
import { loadState, saveState } from './state.mjs';
import { notifyTelegram } from './telegram.mjs';
import { notifyWhatsapp } from './whatsapp.mjs';
import { kiLokal, lokalBereit } from './kiLokal.mjs';

const POLLINATIONS_URL = 'https://text.pollinations.ai/openai';
// Zweiter kostenloser, offener KI-Dienst (kein Key, kein Account) - Backup
// falls Pollinations gerade kein Guthaben mehr hat oder überlastet ist.
// Anonyme Nutzung laut LLM7-Doku: 500.000 Tokens/Tag, 60 Anfragen/Stunde -
// eigener, unabhängiger Pool von Pollinations.
const LLM7_URL = 'https://api.llm7.io/v1/chat/completions';
const BUDGET_STATE_NAME = 'pollinations-budget-state';

function heute() {
  return new Date().toISOString().slice(0, 10);
}

// Kein echtes Kosten-Limit (Pollinations ist kostenlos) - reines
// Sicherheitsnetz gegen einen Bug (z.B. eine Endlosschleife), der sonst
// unbemerkt sehr viele KI-Aufrufe auslösen könnte. POLLINATIONS_MAX_TOKENS_PRO_TAG=''
// bzw. '0' deaktiviert das Limit komplett.
async function pruefeTagesBudget() {
  const limit = parseInt(config.POLLINATIONS_MAX_TOKENS_PRO_TAG, 10);
  if (!limit) return null;

  let state = loadState(BUDGET_STATE_NAME);
  if (state.datum !== heute()) {
    state = { datum: heute(), tokenHeute: 0, limitBenachrichtigt: false };
  }

  if (state.tokenHeute >= limit) {
    if (!state.limitBenachrichtigt) {
      const text = `⚠️ Tages-Sicherheitslimit erreicht: ${state.tokenHeute} von ${limit} Tokens heute über den kostenlosen KI-Dienst generiert. Weitere KI-Aufrufe pausieren bis morgen (POLLINATIONS_MAX_TOKENS_PRO_TAG anpassen, falls das zu niedrig ist) - reines Sicherheitsnetz gegen Bugs, kein echtes Kostenlimit.`;
      await Promise.all([notifyTelegram(text), notifyWhatsapp(text)]);
      state.limitBenachrichtigt = true;
      saveState(BUDGET_STATE_NAME, state);
    }
    ueberspringenWerfen('Tages-Sicherheitslimit erreicht (POLLINATIONS_MAX_TOKENS_PRO_TAG) - Aufruf übersprungen.');
  }

  return state;
}

function aktualisiereTagesBudget(state, promptTokens, antwortTokens) {
  if (!state) return;
  state.tokenHeute += (promptTokens || 0) + (antwortTokens || 0);
  saveState(BUDGET_STATE_NAME, state);
}

async function rufePollinationsAuf(body) {
  // Anonyme Nutzung ist laut Pollinations rate-limitiert (~1 Anfrage/15s) -
  // ein einzelner 429 heißt nicht "kaputt", nur "kurz warten".
  let res;
  for (let versuch = 0; versuch < 2; versuch++) {
    res = await fetch(POLLINATIONS_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    if (res.status === 429 && versuch === 0) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      continue;
    }
    break;
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Pollinations-Fehler ${res.status}: ${text}`);
  }
  const data = await res.json();
  const antwort = data.choices?.[0]?.message?.content || '';
  // Pollinations liefert bei fehlendem Guthaben HTTP 200 mit einer
  // Fehlermeldung im normalen Antworttext statt eines Fehlerstatus - ohne
  // diese Prüfung würde die Fehlermeldung ungeprüft in echte Shop-Texte
  // (Kundenmails, Produktbeschreibungen usw.) landen.
  if (/enough credits|reached its budget|enter\.pollinations\.ai/i.test(antwort)) {
    throw new Error('Pollinations meldet fehlendes Guthaben (Antwort enthielt "enough credits" statt echtem Text).');
  }
  if (!antwort) throw new Error('Pollinations lieferte eine leere Antwort.');
  return { antwort, usage: data.usage };
}

async function rufeLlm7Auf(promptBody) {
  const body = JSON.stringify({ ...JSON.parse(promptBody), model: 'default' });
  // Anonym max. 1 Anfrage/Sekunde - bei 429 kurz warten.
  let res;
  for (let versuch = 0; versuch < 3; versuch++) {
    res = await fetch(LLM7_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'Authorization': 'Bearer unused' },
      body,
    });
    if (res.status !== 429) break;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`LLM7-Fehler ${res.status}: ${text}`);
  }
  const data = await res.json();
  const antwort = data.choices?.[0]?.message?.content || '';
  if (/enough credits|reached its budget|enter\.pollinations\.ai/i.test(antwort)) {
    throw new Error('LLM7 meldet fehlendes Guthaben (Antwort enthielt "enough credits" statt echtem Text).');
  }
  if (!antwort) throw new Error('LLM7 lieferte eine leere Antwort.');
  return { antwort, usage: data.usage };
}

// GitHub Models: Gratis-KI von GitHub selbst, im Actions-Lauf mit dem eingebauten GITHUB_TOKEN
// (Workflow-Recht "models: read"). Springt ein, wenn Pollinations und LLM7 dicht sind.
const GITHUB_LEER = new Set();   // Modelle, die in diesem Lauf leer antworteten oder unbekannt waren
async function rufeGithubModelsAuf(promptBody) {
  // 17.12.: viele Workflows setzen nur GH_TOKEN (für die gh-CLI) - dasselbe Token, also auch das nehmen
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token || !process.env.GITHUB_ACTIONS) throw new Error('kein GITHUB_TOKEN im Lauf');
  // 19.12.: kennt GitHub ein Modell nicht mehr (400/404), das nächste aus der Liste probieren
  const modelle = [...new Set([process.env.GITHUB_MODELS_MODELL, 'openai/gpt-4.1-mini', 'openai/gpt-4o-mini', 'meta/llama-3.3-70b-instruct'].filter(Boolean))];
  let letzterFehler = '';
  const kandidaten = modelle.filter((m) => !GITHUB_LEER.has(m));
  for (const model of kandidaten.length ? kandidaten : modelle) {   // sind alle gemerkt, doch wieder alle probieren
    const body = JSON.stringify({ ...JSON.parse(promptBody), model });
    let res;
    for (let versuch = 0; versuch < 3; versuch++) {
      res = await fetch('https://models.github.ai/inference/chat/completions', {
        method: 'POST', signal: AbortSignal.timeout(90000),
        headers: { 'content-type': 'application/json', accept: 'application/vnd.github+json', authorization: `Bearer ${token}` },
        body,
      });
      if (res.status !== 429) break;
      await new Promise((resolve) => setTimeout(resolve, 5000 * (versuch + 1)));
    }
    const data = await res.json().catch(() => ({}));
    const antwort = data.choices?.[0]?.message?.content || '';
    if (res.ok && antwort) { GITHUB_LEER.delete(model); return { antwort, usage: data.usage }; }
    const grund = data?.error?.message || data?.message || `leere Antwort (finish_reason: ${data.choices?.[0]?.finish_reason ?? 'keiner'})`;
    letzterFehler = `GitHub-Models-Fehler ${res.status} (${model}): ${String(grund).slice(0, 160)}`;
    // 20.12.: gpt-4.1-mini lieferte "200 OK" ohne Text - auch dann (und bei unbekanntem Modell) das nächste probieren
    if (res.ok || res.status === 400 || res.status === 404) { GITHUB_LEER.add(model); continue; }   // im selben Lauf nicht nochmal fragen
    break;
  }
  throw new Error(letzterFehler);
}

export async function askKI(prompt, { maxTokens = 1500, system } = {}) {
  const budgetState = await pruefeTagesBudget();

  const body = JSON.stringify({
    model: 'openai',
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: prompt },
    ],
    max_tokens: maxTokens,
  });

  // Kette: Pollinations -> LLM7 -> GitHub Models -> eigene KI im Lauf (falls OLLAMA_URL).
  let ergebnis;
  const fehler = [];
  let llm7Warten = 0;
  for (const [name, aufruf] of [['Pollinations', rufePollinationsAuf], ['LLM7', rufeLlm7Auf], ['GitHub Models', rufeGithubModelsAuf]]) {
    // 19.12.: jeden Ausfall einzeln und kurz protokollieren - die Sammelmeldung wurde in Skripten abgeschnitten
    try { ergebnis = await aufruf(body); break; } catch (e) {
      fehler.push(`${name}: ${e.message}`); console.log(`[ki] ${name}: ${String(e.message).slice(0, 200)} - nächster Anbieter`);
      if (name === 'LLM7') llm7Warten = Number(String(e.message).match(/retry in (\d+) seconds/i)?.[1] || 0);
    }
  }
  // 20.12.: LLM7 nennt bei aufgebrauchtem Minuten-Kontingent die Wartezeit - wenn sonst keiner antwortet, einmal abwarten
  if (!ergebnis && llm7Warten > 0 && llm7Warten <= 65) {
    console.log(`[ki] warte ${llm7Warten + 1} s auf das LLM7-Kontingent`);
    await new Promise((resolve) => setTimeout(resolve, (llm7Warten + 1) * 1000 * Number(process.env.KI_WARTE_FAKTOR ?? 1)));
    try { ergebnis = await rufeLlm7Auf(body); } catch (e) { fehler.push(`LLM7 (2. Versuch): ${e.message}`); console.log(`[ki] LLM7 (2. Versuch): ${String(e.message).slice(0, 200)}`); }
  }
  if (!ergebnis) {
    // Letztes Sicherheitsnetz: eigene KI im GitHub-Lauf (kostenlos, ohne Limit).
    if (lokalBereit()) {
      try { const r = await kiLokal(prompt, { maxTokens, system }); aktualisiereTagesBudget(budgetState, r.usage.prompt_tokens, r.usage.completion_tokens); return r.antwort; } catch (lokalFehler) { console.log(`[ki] ${lokalFehler.message}`); }
    }
    ueberspringenWerfen(`Beide kostenlosen KI-Dienste nicht verfügbar - ${fehler.join('; ')}`);
  }

  aktualisiereTagesBudget(budgetState, ergebnis.usage?.prompt_tokens, ergebnis.usage?.completion_tokens);
  return ergebnis.antwort;
}

// Extrahiert das erste JSON-Objekt aus einem KI-Antworttext (antwortet oft mit
// Fließtext drumherum, auch wenn im Prompt JSON verlangt wurde).
export function parseJsonFromText(text, fallback = {}) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) return fallback;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return fallback;
  }
}
