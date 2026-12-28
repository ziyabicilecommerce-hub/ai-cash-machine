import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const py = (code, env = {}) => {
  const r = spawnSync('python3', ['-c', `import sys, json; sys.path.insert(0, 'automations/schatten')\nimport sprecher as S\n${code}`],
    { encoding: 'utf8', env: { ...process.env, ELEVENLABS_API_KEY: '', ELEVENLABS_STIMME: '', ...env } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const STORY = `story = {'stimme': 'de-DE-FlorianMultilingualNeural', 'sprache': 'de', 'szenen': [{'sprich': 'Eins.'}, {}, {'sprich': 'Zwei.'}]}`;
const MERKEN = `rufe = []\nS.eleven_satz = lambda text, datei, schluessel, stimme: rufe.append((text, datei, stimme))\n${STORY}\n`;

test('Ohne Schlüssel wird ElevenLabs nie angefragt', () => {
  assert.match(py(`${MERKEN}print(len(S.vorsprechen(story, 'out')), len(rufe))`), /^0 0/);
});

test('Mit Schlüssel spricht eine Stimme alle Sätze, englische Videos bleiben wie sie sind', () => {
  const env = { ELEVENLABS_API_KEY: 'test-schluessel' };
  const aus = py(`${MERKEN}f = S.vorsprechen(story, 'out')\nprint(json.dumps([sorted(f), [r[0] for r in rufe], len({r[2] for r in rufe})]))`, env);
  assert.deepEqual(JSON.parse(aus.trim().split('\n').pop()), [['out/sprich-00.mp3', 'out/sprich-02.mp3'], ['Eins.', 'Zwei.'], 1]);
  assert.match(py(`${MERKEN}story['sprache'] = 'en'\nprint(len(S.vorsprechen(story, 'out')), len(rufe))`, env), /^0 0/);
  assert.match(py(`${MERKEN}story['stimme'] = 'en-US-GuyNeural'\nprint(len(S.vorsprechen(story, 'out')), len(rufe))`, env), /^0 0/);
});

test('Scheitert ein Satz, übernimmt die Ersatzstimme das ganze Video und der Schlüssel steht nicht im Protokoll', () => {
  const aus = py(`${STORY}\ndef kaputt(text, *a):\n    if text == 'Zwei.': raise RuntimeError('HTTP 401: geheim-123')\nS.eleven_satz = kaputt\nprint(len(S.vorsprechen(story, 'out')))`, { ELEVENLABS_API_KEY: 'geheim-123' });
  assert.match(aus, /nehme de-DE-FlorianMultilingualNeural/);
  assert.match(aus, /\n0\n$/);
  assert.ok(!aus.includes('geheim-123'));
});

test('Nur der Videobot und sein Testlauf bekommen den Schlüssel, der Buffer-Verteiler nicht (Guthaben)', () => {
  const wf = (n) => readFileSync(`.github/workflows/${n}.yml`, 'utf8');
  assert.match(wf('videobot-autopilot'), /ELEVENLABS_API_KEY: \$\{\{ secrets\.ELEVENLABS_API_KEY \}\}/);
  assert.match(wf('videobot-ki-test'), /ELEVENLABS_API_KEY: \$\{\{ secrets\.ELEVENLABS_API_KEY \}\}/);
  assert.ok(!wf('automation-113-buffer-verteiler').includes('ELEVENLABS'));
});
