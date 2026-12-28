# Hörprobe (28.12., Nutzer: "die Stimme muss anders sein, nicht die KI-Stimme"): derselbe Akte-Text mit mehreren kostenlosen
# Stimmen. Postet nichts. Aufruf: python3 stimmen_probe.py edge|pocket|chatterbox <ausgabe-ordner>
import asyncio, json, os, subprocess, sys, time, urllib.parse, urllib.request

SAETZE = [
    'Wenn dir nachts ein Milchmann etwas vor die Tür stellt, trink es nie.',
    'Es gibt einen Polizeibericht von 1961. Damals brachte ein freundlicher Milchmann einer Familie nachts vier Flaschen. Am Morgen war das Haus leer.',
    'Ich wohne jetzt in genau diesem Haus.',
    'Vor der Tür klirrt Glas. Ein freundlicher Mann lächelt: Heute gratis. Trink sie frisch.',
    'Ich lasse sie stehen. Am Morgen steht die volle Flasche in meiner Küche. Auf dem Etikett steht mein Name. Haltbar bis heute.',
]
EDGE = [('1-heute-conrad', 'de-DE-ConradNeural', '+24%'), ('2-florian', 'de-DE-FlorianMultilingualNeural', '+8%'),
        ('3-andrew', 'en-US-AndrewMultilingualNeural', '+4%'), ('4-brian', 'en-US-BrianMultilingualNeural', '+4%')]


def dauer(datei):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', datei]))


def fertig(name, teile, ordner, sekunden):
    # Sätze mit kurzer Pause aneinander, gleiche Lautstärke für alle Stimmen (sonst gewinnt beim Vergleich die lauteste)
    ein, filt = [], ''
    for i, t in enumerate(teile):
        ein += ['-i', t]
        filt += f'[{i}]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur=0.35[a{i}];'
    filt += ''.join(f'[a{i}]' for i in range(len(teile))) + f'concat=n={len(teile)}:v=0:a=1,loudnorm=I=-16:TP=-1.5[o]'
    ziel = os.path.join(ordner, f'{name}.mp3')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ein, '-filter_complex', filt, '-map', '[o]', '-ar', '44100', '-b:a', '96k', ziel], check=True)
    d = dauer(ziel)
    json.dump({'name': name, 'dauer': round(d, 1), 'rechenzeit': round(sekunden, 1)}, open(os.path.join(ordner, f'{name}.json'), 'w'))
    print(f'{name}: {d:.1f} s Ton in {sekunden:.0f} s gerechnet')


def edge(ordner):
    import edge_tts
    for name, stimme, tempo in EDGE:
        try:
            start, teile = time.time(), []
            for i, s in enumerate(SAETZE):
                t = os.path.join(ordner, f'_{name}-{i}.mp3')
                for versuch in range(4):  # der Dienst bricht manchmal ab - dann kurz warten und nochmal
                    try:
                        asyncio.run(edge_tts.Communicate(s, stimme, rate=tempo).save(t))
                        break
                    except Exception:
                        if versuch == 3:
                            raise
                        time.sleep(5 * (versuch + 1))
                teile.append(t)
            fertig(name, teile, ordner, time.time() - start)
        except Exception as e:
            print(f'{name} fehlgeschlagen:', str(e)[:200])


def pocket(ordner):
    start, teile = time.time(), []
    for i, s in enumerate(SAETZE):
        t = os.path.join(ordner, f'_pocket-{i}.wav')
        subprocess.run(['pocket-tts', 'generate', '--language', 'german_24l', '--voice', 'juergen', '--text', s, '--output-path', t], check=True)
        teile.append(t)
    fertig('5-pocket-juergen', teile, ordner, time.time() - start)


def hole(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'stimmen-probe'}), timeout=60))


def thorsten(ordner, art):
    # Thorsten-Voice (CC0): ein echter Sprecher, der seine Aufnahmen zur freien Nutzung gespendet hat. Gibt ~12 s Vorlage zurück.
    basis, satz = 'https://datasets-server.huggingface.co', urllib.parse.quote('Thorsten-Voice/TV-44kHz-Full', safe='')
    splits = hole(f'{basis}/splits?dataset={satz}')['splits']
    print('Teile:', [x['config'] for x in splits])
    wahl = next(x for x in splits if ('emotion' in x['config'].lower()) == (art == 'fluestern') and x['config'] != 'default')
    q = f'dataset={satz}&config={urllib.parse.quote(wahl["config"])}&split={wahl["split"]}'
    zeilen = hole(f'{basis}/rows?{q}&offset=0&length=100')['rows']
    print('Spalten:', list(zeilen[0]['row']))
    if art == 'fluestern':
        n = hole(f'{basis}/rows?{q}&offset=0&length=1').get('num_rows_total', 100)
        zeilen = [z for o in range(0, n, 100) for z in hole(f'{basis}/rows?{q}&offset={o}&length=100')['rows']
                  if 'whisper' in json.dumps({k: v for k, v in z['row'].items() if k != 'audio'}).lower()]
    teile, laenge = [], 0.0
    for i, z in enumerate(zeilen):
        a = z['row']['audio']
        t = os.path.join(ordner, f'_vorlage-{art}-{i}.wav')
        urllib.request.urlretrieve((a[0] if isinstance(a, list) else a)['src'], t)
        teile.append(t); laenge += dauer(t)
        if laenge > 12:
            break
    ziel = os.path.join(ordner, f'_vorlage-{art}.wav')
    ein = [x for t in teile for x in ('-i', t)]
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ein, '-filter_complex', ''.join(f'[{i}]' for i in range(len(teile))) + f'concat=n={len(teile)}:v=0:a=1', '-ac', '1', '-ar', '24000', ziel], check=True)
    return ziel


def chatterbox(ordner):
    import torch, soundfile
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    torch.set_num_threads(os.cpu_count() or 4)
    modell = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
    for name, art, gefuehl in (('6-thorsten', 'neutral', 0.6), ('7-thorsten-fluestern', 'fluestern', 0.7)):
        try:
            vorlage, start, teile = thorsten(ordner, art), time.time(), []
            for i, s in enumerate(SAETZE):
                torch.manual_seed(7 + i)
                wav = modell.generate(s, language_id='de', audio_prompt_path=vorlage, exaggeration=gefuehl, cfg_weight=0.4)
                t = os.path.join(ordner, f'_{name}-{i}.wav')
                soundfile.write(t, wav.squeeze(0).numpy(), modell.sr)
                teile.append(t)
            fertig(name, teile, ordner, time.time() - start)
        except Exception as e:
            print(f'{name} fehlgeschlagen:', type(e).__name__, str(e)[:300])


if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    {'edge': edge, 'pocket': pocket, 'chatterbox': chatterbox}[sys.argv[1]](sys.argv[2])
