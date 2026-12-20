// Eigene KI im GitHub-Lauf: springt ein, wenn die Gratis-Cloud-Dienste weg sind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kiLokal, lokalBereit } from '../../automations/lib/kiLokal.mjs';

test('kiLokal spricht Ollama an, JSON-Modus bei JSON-Prompts, Laenge gedeckelt', async () => {
  process.env.OLLAMA_URL = 'http://127.0.0.1:11434/';
  let anfrage;
  const laden = async (url, o) => { anfrage = { url, body: JSON.parse(o.body) }; return new Response(JSON.stringify({ message: { content: '{"a":1}' }, prompt_eval_count: 5, eval_count: 7 })); };
  const r = await kiLokal('Antworte NUR mit JSON', { maxTokens: 8000, laden });
  assert.equal(anfrage.url, 'http://127.0.0.1:11434/api/chat');
  assert.equal(anfrage.body.format, 'json');
  assert.equal(anfrage.body.options.num_predict, 3000);
  assert.equal(anfrage.body.stream, false);
  assert.deepEqual([r.antwort, r.usage.completion_tokens], ['{"a":1}', 7]);
  await kiLokal('Schreib einen Satz', { laden });
  assert.equal(anfrage.body.format, undefined);
  await assert.rejects(kiLokal('x', { laden: async () => new Response('{}', { status: 500 }) }), /Lokale KI 500/);
});

test('askKI: Pollinations 402 + LLM7-Limit -> eigene KI antwortet', async () => {
  process.env.OLLAMA_URL = 'http://127.0.0.1:11434';
  process.env.POLLINATIONS_MAX_TOKENS_PRO_TAG = '0';
  const echt = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('pollinations')) return new Response('{}', { status: 402 });
    if (String(url).includes('llm7')) return new Response('{"error":"Daily token quota exceeded"}', { status: 429 });
    if (String(url).includes('11434')) return new Response(JSON.stringify({ message: { content: 'Hallo aus der eigenen KI' } }));
    return echt(url);
  };
  try {
    const { askKI } = await import('../../automations/lib/ki.mjs');
    assert.equal(await askKI('Sag hallo'), 'Hallo aus der eigenen KI');
  } finally { globalThis.fetch = echt; delete process.env.OLLAMA_URL; }
  assert.equal(lokalBereit(), false);
});

// 19.12.: Podcast fiel trotz "models: read" aus - GitHub Models nimmt jetzt auch GH_TOKEN und probiert bei
// unbekanntem Modell (400/404) das nächste aus der Liste.
test('askKI: GitHub Models mit GH_TOKEN, unbekanntes Modell -> nächstes Modell', async () => {
  const alt = { GITHUB_ACTIONS: process.env.GITHUB_ACTIONS, GITHUB_TOKEN: process.env.GITHUB_TOKEN, GH_TOKEN: process.env.GH_TOKEN, GITHUB_MODELS_MODELL: process.env.GITHUB_MODELS_MODELL };
  process.env.GITHUB_ACTIONS = 'true'; delete process.env.GITHUB_TOKEN; process.env.GH_TOKEN = 'test-token'; delete process.env.GITHUB_MODELS_MODELL;
  process.env.POLLINATIONS_MAX_TOKENS_PRO_TAG = '0';
  const echt = globalThis.fetch, modelle = [];
  globalThis.fetch = async (url, o = {}) => {
    if (String(url).includes('pollinations')) return new Response('{"error":{"message":"Invalid model"}}', { status: 400 });
    if (String(url).includes('llm7')) return new Response('{"error":"down"}', { status: 503 });
    if (String(url).includes('models.github.ai')) {
      const { model } = JSON.parse(o.body); modelle.push([model, o.headers.authorization]);
      if (model === 'openai/gpt-4.1-mini') return new Response('{"error":{"message":"Unknown model"}}', { status: 400 });
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Hallo von GitHub' } }] }));
    }
    return echt(url, o);
  };
  try {
    const { askKI } = await import('../../automations/lib/ki.mjs');
    assert.equal(await askKI('Sag hallo'), 'Hallo von GitHub');
    assert.deepEqual(modelle, [['openai/gpt-4.1-mini', 'Bearer test-token'], ['openai/gpt-4o-mini', 'Bearer test-token']]);
  } finally {
    globalThis.fetch = echt;
    for (const [k, v] of Object.entries(alt)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

// 20.12.: Podcast-Log zeigte: Pollinations 400, LLM7 429 "retry in N seconds", GitHub Models 200 ohne Text.
test('askKI: GitHub Models leer -> nächstes Modell; LLM7-Kontingent -> einmal warten', async () => {
  const alt = { GITHUB_ACTIONS: process.env.GITHUB_ACTIONS, GH_TOKEN: process.env.GH_TOKEN, KI_WARTE_FAKTOR: process.env.KI_WARTE_FAKTOR };
  process.env.GITHUB_ACTIONS = 'true'; process.env.GH_TOKEN = 'test-token'; process.env.KI_WARTE_FAKTOR = '0';
  process.env.POLLINATIONS_MAX_TOKENS_PRO_TAG = '0';
  const echt = globalThis.fetch; let llm7 = 0, leer = true; const modelle = [];
  globalThis.fetch = async (url, o = {}) => {
    if (String(url).includes('pollinations')) return new Response('{"error":{"message":"Invalid model"}}', { status: 400 });
    if (String(url).includes('llm7')) { llm7++; return llm7 <= 3 ? new Response('{"error":{"message":"Your free token allowance has been reached. Please retry in 5 seconds."}}', { status: 429 }) : new Response(JSON.stringify({ choices: [{ message: { content: 'Hallo von LLM7' } }] })); }
    if (String(url).includes('models.github.ai')) {
      const { model } = JSON.parse(o.body); modelle.push(model);
      if (leer || model === 'openai/gpt-4.1-mini') return new Response(JSON.stringify({ choices: [{ message: { content: '' }, finish_reason: 'length' }] }));
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Hallo von GitHub' } }] }));
    }
    return echt(url, o);
  };
  try {
    const { askKI } = await import('../../automations/lib/ki.mjs');
    assert.equal(await askKI('Sag hallo'), 'Hallo von LLM7', 'alle GitHub-Modelle leer -> LLM7 nach Wartezeit');
    assert.ok(['openai/gpt-4o-mini', 'meta/llama-3.3-70b-instruct'].every((m) => modelle.includes(m)), `Ersatzmodelle probiert: ${modelle}`);
    leer = false; llm7 = -100; modelle.length = 0;
    globalThis.fetch = async (url, o = {}) => String(url).includes('llm7') ? new Response('{"error":{"message":"Please retry in 5 seconds"}}', { status: 429 }) : (String(url).includes('models.github.ai') ? (modelle.push(JSON.parse(o.body).model), JSON.parse(o.body).model === 'openai/gpt-4.1-mini' ? new Response(JSON.stringify({ choices: [{ message: { content: '' } }] })) : new Response(JSON.stringify({ choices: [{ message: { content: 'Hallo von GitHub' } }] }))) : new Response('{}', { status: 400 }));
    assert.equal(await askKI('Sag hallo'), 'Hallo von GitHub', 'alle gemerkt -> doch wieder alle probieren, 4o-mini antwortet');
    modelle.length = 0;
    assert.equal(await askKI('Sag hallo'), 'Hallo von GitHub');
    assert.deepEqual(modelle, ['openai/gpt-4o-mini'], 'leeres 4.1-mini wird im selben Lauf übersprungen');
  } finally {
    globalThis.fetch = echt;
    for (const [k, v] of Object.entries(alt)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});
