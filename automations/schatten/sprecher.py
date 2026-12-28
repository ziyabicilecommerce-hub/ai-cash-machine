# Erzählerstimme der Horror-Videos (edge-tts, kostenlos).
import asyncio


async def stimme(text, datei, sprecher, tempo, tonhoehe='-12Hz'):
    import edge_tts
    for versuch in range(4):  # der Dienst bricht manchmal ab: nochmal versuchen, sonst wechselt mitten im Video die Stimme
        try:
            return await edge_tts.Communicate(text, sprecher, rate=tempo, pitch=tonhoehe).save(datei)
        except Exception:
            if versuch == 3:
                raise
            await asyncio.sleep(3 * (versuch + 1))
