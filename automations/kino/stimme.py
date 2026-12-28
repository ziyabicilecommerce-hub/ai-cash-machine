"""Laesst Anton (ElevenLabs) den Text sprechen und speichert die Zeit jedes Wortes: stimme.py text.txt ziel/"""
import base64
import json
import os
import sys
import urllib.error
import urllib.request

ANTON = 'Ay1WwRHxUsu3hEeAp8JZ'


def worte_aus(zeichen, an, aus):
    """Zeichen-Zeiten zu Wort-Zeiten; Regieanweisungen in [Klammern] fallen weg."""
    worte, wort, start, ende, klammer = [], '', 0.0, 0.0, False
    for z, a, b in list(zip(zeichen, an, aus)) + [(' ', 0, 0)]:
        if z == '[':
            klammer = True
        if klammer:
            klammer = z != ']'
            continue
        if z.isspace():
            if wort:
                worte.append([wort, round(start, 3), round(ende, 3)])
            wort = ''
            continue
        if not wort:
            start = a
        wort, ende = wort + z, b
    return worte


def sprechen(text, schluessel, stimme=ANTON, modell='eleven_v4'):
    frage = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{stimme}/with-timestamps?output_format=mp3_44100_128',
        data=json.dumps({'text': text, 'model_id': modell}).encode(), headers={'xi-api-key': schluessel, 'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(frage, timeout=180) as antwort:
            d = json.load(antwort)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'ElevenLabs: HTTP {e.code} {e.read().decode(errors="replace")[:300]}')
    a = d.get('alignment') or d.get('normalized_alignment')
    if not a:
        raise SystemExit('ElevenLabs hat keine Wort-Zeiten geliefert')
    return base64.b64decode(d['audio_base64']), worte_aus(a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds'])


if __name__ == '__main__':
    text, ziel = open(sys.argv[1], encoding='utf8').read().strip(), sys.argv[2]
    schluessel = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not schluessel:
        raise SystemExit('ELEVENLABS_API_KEY fehlt')
    ton, worte = sprechen(text, schluessel, os.environ.get('ELEVENLABS_STIMME') or ANTON)
    os.makedirs(ziel, exist_ok=True)
    open(f'{ziel}/stimme.mp3', 'wb').write(ton)
    json.dump(worte, open(f'{ziel}/worte.json', 'w', encoding='utf8'), ensure_ascii=False)
    print(f'{len(worte)} Worte, {worte[-1][2]:.1f} s, {len(text)} Zeichen')
