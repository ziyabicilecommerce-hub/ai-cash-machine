# Erzählerstimme der Horror-Videos: ElevenLabs, wenn ein Schlüssel da ist, sonst edge-tts (kostenlos).
import asyncio, json, os, subprocess, time, urllib.error, urllib.request

ANTON = 'Ay1WwRHxUsu3hEeAp8JZ'  # "Anton: Dark Magic - Thriller - True Crime", Standarddeutsch
ADRESSE = 'https://api.elevenlabs.io/v1/text-to-speech/{}?output_format=mp3_44100_128'
TEMPO = 1.12  # Modell v4 kennt keine Tempo-Einstellung - ohne das werden die Videos länger und mehr Leute wischen weg


async def stimme(text, datei, sprecher, tempo, tonhoehe='-12Hz'):
    import edge_tts
    for versuch in range(4):  # der Dienst bricht manchmal ab: nochmal versuchen, sonst wechselt mitten im Video die Stimme
        try:
            return await edge_tts.Communicate(text, sprecher, rate=tempo, pitch=tonhoehe).save(datei)
        except Exception:
            if versuch == 3:
                raise
            await asyncio.sleep(3 * (versuch + 1))


def eleven_satz(text, datei, schluessel, stimme_id):
    anfrage = urllib.request.Request(
        ADRESSE.format(stimme_id), method='POST',
        data=json.dumps({'text': text, 'model_id': os.environ.get('ELEVENLABS_MODELL') or 'eleven_v4'}).encode(),
        headers={'xi-api-key': schluessel, 'content-type': 'application/json', 'accept': 'audio/mpeg'})
    for versuch in range(3):
        try:
            with urllib.request.urlopen(anfrage, timeout=90) as antwort:
                ton = antwort.read()
            break
        except urllib.error.HTTPError as e:
            grund = e.read(400).decode('utf-8', 'replace')
            if versuch == 2 or not (e.code == 429 or e.code >= 500):  # falscher Schlüssel, Guthaben leer: Warten hilft nicht
                raise RuntimeError(f'HTTP {e.code}: {grund}') from None
        except OSError:
            if versuch == 2:
                raise
        time.sleep(5 * (versuch + 1))
    roh = datei + '.roh.mp3'
    with open(roh, 'wb') as f:
        f.write(ton)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', roh, '-af', f'atempo={TEMPO},loudnorm=I=-18:TP=-2', '-ar', '44100', '-b:a', '128k', datei], check=True)
    os.remove(roh)


def vorsprechen(story, ordner):
    """Spricht alle deutschen Erzählersätze vorab mit ElevenLabs. Klappt einer nicht, gilt das ganze Video als nicht
    gesprochen und edge-tts übernimmt - so wechselt die Stimme nie mitten im Video. Gibt die fertigen Dateien zurück."""
    schluessel = (os.environ.get('ELEVENLABS_API_KEY') or '').strip()
    if not schluessel or story.get('sprache') == 'en' or not story.get('stimme', 'de-').startswith('de-'):
        return set()
    stimme_id, fertig, zeichen = os.environ.get('ELEVENLABS_STIMME') or ANTON, set(), 0
    try:
        for i, s in enumerate(story['szenen']):
            if s.get('sprich'):
                datei = os.path.join(ordner, f'sprich-{i:02d}.mp3')
                eleven_satz(s['sprich'], datei, schluessel, stimme_id)
                fertig.add(datei)
                zeichen += len(s['sprich'])
    except Exception as e:
        print(f'ElevenLabs nicht verfügbar, nehme {story.get("stimme", "die Ersatzstimme")}:', str(e).replace(schluessel, '***'))
        return set()
    print(f'Stimme: ElevenLabs ({len(fertig)} Sätze, {zeichen} Zeichen)')
    return fertig
