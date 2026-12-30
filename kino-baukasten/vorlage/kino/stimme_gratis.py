"""Kostenlose Stimme (Microsoft Edge, ohne Schluessel) mit der Zeit jedes Wortes: stimme_gratis.py film.json ziel/"""
import asyncio
import json
import os
import re
import sys

STIMMEN = {'de': 'de-DE-FlorianMultilingualNeural', 'tr': 'tr-TR-AhmetNeural', 'en': 'en-US-AndrewMultilingualNeural'}


def nur_buchstaben(s):
    return ''.join(c for c in s.lower() if c.isalnum())


def zuordnen(text, grenzen):
    """Die Stimme meldet Woerter ohne Satzzeichen, manchmal zwei zusammen. Zurueck auf die Woerter im Text legen."""
    worte = [w for w in text.split() if nur_buchstaben(w)]
    kette, besitzer = '', []
    for i, w in enumerate(worte):
        k = nur_buchstaben(w)
        kette += k
        besitzer += [i] * len(k)
    zeiten, ort = [None] * len(worte), 0
    for gesagt, an, aus in grenzen:
        k = nur_buchstaben(gesagt)
        p = kette.find(k, ort) if k else -1
        if p < 0 or p - ort > 40:
            continue
        ort, betroffen = p + len(k), sorted(set(besitzer[p:p + len(k)]))
        for n, i in enumerate(betroffen):
            a, e = an + (aus - an) * n / len(betroffen), an + (aus - an) * (n + 1) / len(betroffen)
            zeiten[i] = [min(zeiten[i][0], a), max(zeiten[i][1], e)] if zeiten[i] else [a, e]
    if not any(zeiten):
        raise SystemExit('Die Stimme hat keine Wort-Zeiten geliefert.')
    letzte = 0.0
    for i, z in enumerate(zeiten):                             # nicht gemeldete Woerter liegen zwischen den Nachbarn
        if z is None:
            danach = next((y[0] for y in zeiten[i + 1:] if y), letzte + .3)
            zeiten[i] = [letzte, max(letzte + .05, danach)]
        letzte = zeiten[i][1]
    return [[w, round(a, 3), round(e, 3)] for w, (a, e) in zip(worte, zeiten)]


async def sprechen(text, stimme):
    import edge_tts
    ton, grenzen = b'', []
    async for teil in edge_tts.Communicate(text, stimme, rate='-4%', boundary='WordBoundary').stream():
        if teil['type'] == 'audio':
            ton += teil['data']
        elif teil['type'] == 'WordBoundary':
            grenzen.append((teil['text'], teil['offset'] / 1e7, (teil['offset'] + teil['duration']) / 1e7))
    return ton, grenzen


if __name__ == '__main__':
    film, ziel = json.load(open(sys.argv[1], encoding='utf8')), sys.argv[2]
    text = ' '.join(re.sub(r'\[[^\]]*\]', ' ', film['text']).split())
    ton, grenzen = asyncio.run(sprechen(text, os.environ.get('GRATIS_STIMME') or STIMMEN[film.get('sprache') or 'de']))
    worte = zuordnen(text, grenzen)
    os.makedirs(ziel, exist_ok=True)
    open(f'{ziel}/stimme.mp3', 'wb').write(ton)
    json.dump(worte, open(f'{ziel}/worte.json', 'w', encoding='utf8'), ensure_ascii=False)
    print(f'{len(worte)} Worte, {worte[-1][2]:.1f} s')
