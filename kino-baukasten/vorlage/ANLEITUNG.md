# 🎬 Kino-Baukasten

Aus einer kleinen Datei wird ein 3D-Gruselfilm für TikTok, Reels und Shorts: mit Stimme, Untertiteln, Musik und Geräuschen.

**Mit Claude:** Öffne dieses Projekt in Claude Code und schreib: „Mach mir einen neuen Film.“ Claude liest dafür die Datei `CLAUDE.md`.

**Oder selbst in der Werkstatt im Browser:** https://ziyabicilecommerce-hub.github.io/ai-cash-machine/kino-baukasten/

1. Geschichte schreiben und Szenen auswählen, die Vorschau läuft sofort.
2. Datei im Ordner `filme` speichern, zum Beispiel `filme/mein-film.json`.
3. GitHub rendert den Film jetzt von selbst. Nochmal starten: **Actions**, **🎬 Film machen**, **Run workflow**.
4. Nach etwa 15 Minuten liegt der Film unter **Releases**.

## Eigene Schlüssel (freiwillig)
Unter **Settings → Secrets and variables → Actions**. Schlüssel nie in eine Datei oder einen Chat schreiben.

| Art | Name | Wofür |
|---|---|---|
| Secret | `ELEVENLABS_API_KEY` | bessere Stimme, braucht ein ElevenLabs-Konto |
| Variable | `ELEVENLABS_STIMME` | Voice-ID, wenn es eine andere Stimme sein soll |
| Secret | `BUFFER_ACCESS_TOKEN` | automatisch posten über Buffer |
| Variable | `BUFFER_KONTO` | Name deines Kontos in Buffer |

## Bitte beachten
- Nur eigene, erfundene Geschichten. Keine fremden Figuren, Texte oder Lieder.
- Die KI-Kennzeichnung bleibt beim Posten immer an.
- three.js (MIT) und die Schrift Archivo (OFL) liegen mit ihren Lizenzen im Ordner `kino`.
