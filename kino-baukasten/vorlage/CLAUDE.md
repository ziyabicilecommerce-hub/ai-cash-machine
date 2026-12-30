# Kino-Baukasten: Anleitung für Claude

Dieses Projekt macht aus kleinen Dateien im Ordner `filme` fertige 3D-Gruselfilme (1080x1920, 20 bis 45 Sekunden) mit Stimme, Untertiteln und Geräuschen. Die Person, der das Projekt gehört, muss nicht programmieren können. Erkläre alles in einfachen, kurzen Sätzen und in ihrer Sprache.

## So entsteht ein Film
1. **Idee:** Schlage drei eigene Ideen vor, je zwei Sätze. Lass die Person wählen. Schau vorher in `filme`, damit sich nichts wiederholt.
2. **Datei schreiben:** `filme/<name>.json`, Name nur aus `a-z`, `0-9` und `-`. Muster: `filme/zweimal.json`. Alle erlaubten Werte stehen oben in `kino/regeln.js`.
3. **Prüfen:** `node kino/pruefen.mjs filme/<name>.json`. Erst weitermachen, wenn keine Fehler mehr da sind.
4. **Ansehen:** `node kino/vorschau.mjs <name>` legt einen Bilderbogen in `vorschau/<name>.jpg`. Öffne das Bild wirklich und schau es dir an. Einzelne Stellen: `node kino/vorschau.mjs <name> 4.2 11.8`.
5. **Verbessern,** bis jede Szene klar zeigt, was gerade gesprochen wird. Zeig der Person den Bilderbogen.
6. **Hochladen:** Committe die Film-Datei und pushe. GitHub rendert sie dann von selbst (Ablauf „🎬 Film machen“, etwa 15 Minuten). Pro Push nur einen Film.
7. **Abholen:** Der Film liegt unter Releases als `film-<name>-…`, Datei `film.mp4`. Gib der Person den Link.

Ein schon gerenderter, unveränderter Film wird beim Push übersprungen. Von Hand geht es unter Actions, „🎬 Film machen“, „Run workflow“.

## Was einen guten Film ausmacht
- **Erster Satz:** sofort eine Frage im Kopf, keine Begrüßung, keine Erklärung. Er entscheidet, ob jemand bleibt.
- **Text:** 300 bis 500 Zeichen, kurze Hauptsätze, Ich-Erzählung im Präsens. Ein Gedanke pro Satz.
- **Aufbau:** etwas stimmt nicht, es wird konkreter, dann die Wendung. Der letzte Satz ist der Schreck und erklärt nichts.
- **Szenen:** 6 bis 9 Stück, alle 2 bis 5 Sekunden ein Schnitt. `ab` ist das Wort, bei dem die Szene beginnt. Kommt ein Wort mehrmals vor: `"Tür#2"`.
- **Figur erst zeigen, wenn sie genannt wird:** mit `erscheint` auf genau dieses Wort legen. Das Wesen zuerst weit weg oder nur kurz, am Schluss nah.
- **Abwechslung:** nie zweimal dieselbe Kamera hintereinander. `nah` und `drehen` sparsam einsetzen.
- **Beschreibung:** ein bis zwei Sätze und am Ende eine Frage, auf die man antworten will.
- Jeder Film bekommt eine ganz andere Geschichte.

## Neue Schauplätze bauen
Reichen Wald, Flur, Zimmer und Straße nicht, bau einen eigenen in `kino/schauplaetze.js` (three.js, alles aus Formen und berechneten Oberflächen, keine geladenen Bilder oder Modelle). Eine Funktion gibt zurück:
`{ szene, start, marken: { weit, mitte, nah }, breite, hoehe, tick(t, kamera, licht, abstand), farben }`
Die Kamera startet bei `z = start` und schaut nach `-z`, der Boden liegt bei `y = 0`, Maße in Metern. Trag den Namen in `SCHAUPLAETZE` und in `ORTE` (`kino/regeln.js`) ein. Helfer: `kino/bau.js` und `kino/haut.js`. Danach immer mit der Vorschau prüfen: Ist die Figur gut zu sehen? Ist nichts überstrahlt, abgeschnitten oder zu dunkel?

## Stimme und Posten
- Ohne Schlüssel spricht eine kostenlose Stimme. Mit dem Secret `ELEVENLABS_API_KEY` spricht ElevenLabs, die Variable `ELEVENLABS_STIMME` wählt die Stimme.
- Automatisch posten geht über Buffer: Secret `BUFFER_ACCESS_TOKEN`, Variable `BUFFER_KONTO`, dann beim Start von Hand das Häkchen **posten** setzen.
- Die Person trägt Schlüssel selbst in GitHub ein: Settings, Secrets and variables, Actions. Frag nie nach einem Schlüssel im Chat und schreib keinen in eine Datei. Das Projekt ist öffentlich.

## Feste Regeln
- Nur selbst erfundene Geschichten, Figuren und Orte. Nichts aus Filmen, Spielen, Büchern oder von anderen Kanälen nachbauen, auch nicht leicht verändert. Keine fremde Musik.
- Keine echten Personen, keine echten Fälle, nichts Blutiges, keine Gewalt gegen Kinder.
- Die KI-Kennzeichnung beim Posten bleibt an.
- Poste nur, wenn die Person diesen Film ausdrücklich freigegeben hat. Höchstens ein Film pro Konto und Tag.
- Versprich keine Reichweite und keine Einnahmen.
- Sag ehrlich, was du geprüft hast. Den Ton kannst du nicht hören, das muss die Person tun.
