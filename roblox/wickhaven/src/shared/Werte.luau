--!strict
-- Wickhaven – alle Zahlen des Spiels an einer Stelle.
-- Hier trägst du später deine eigenen Nummern für Game Passes, Produkte und Musik ein.

local Werte = {}

----------------------------------------------------------------------
-- DEINE NUMMERN (0 = noch nicht angelegt, dann wird es im Spiel nicht angeboten)
----------------------------------------------------------------------
Werte.PASS = {
	doppelt = 0, -- „Doppeltes Licht“: dauerhaft 2x Münzen
	vip = 0, -- „Leuchtturm-VIP“: +20 % Münzen, goldene Laterne, VIP-Schild
	laterne = 0, -- „Große Laterne“: 50 % mehr Platz für Licht
	magnet = 0, -- „Licht-Magnet“: 6 Studs mehr Reichweite
	platz = 0, -- „Vierter Irrlicht-Platz“
}
Werte.PRODUKT = {
	start = 0, -- „Starterpaket“ (einmal pro Spieler)
	muenzenS = 0, -- kleines Münzpaket
	muenzenM = 0, -- mittleres Münzpaket
	muenzenL = 0, -- großes Münzpaket
	schub = 0, -- 2x Münzen für 15 Minuten
	hell = 0, -- „Helle Stunde“ für den ganzen Server
}
Werte.MUSIK = 0 -- Audio-Nummer aus der Roblox-Toolbox, 0 = keine Musik

-- Vorschlag für die Preise in Robux (die echten Preise stellst du bei Roblox ein)
Werte.PREISVORSCHLAG = { doppelt = 249, vip = 199, laterne = 149, magnet = 99, platz = 129, start = 49, muenzenS = 25, muenzenM = 79, muenzenL = 199, schub = 39, hell = 79 }

----------------------------------------------------------------------
-- SAMMELN UND LATERNE
----------------------------------------------------------------------
Werte.LICHT_ZURUECK = 9 -- Sekunden, bis ein Licht wieder da ist
Werte.GROSS_ZURUECK = 75 -- große Lichter auf den Kletterwegen
Werte.GROSS_WERT = 15 -- ein großes Licht zählt so viel wie 15 kleine
Werte.LICHTWERT = { [0] = 1, 1, 4, 16, 62, 240, 920 } -- Wert eines Lichts je Insel (0 = Hafen)

Werte.STUFEN = {
	laterne = { basis = 12, wachstum = 1.42, hoechst = 35 },
	kraft = { basis = 10, wachstum = 1.21, hoechst = 250 },
	tempo = { basis = 60, wachstum = 1.62, hoechst = 20 },
	magnet = { basis = 90, wachstum = 1.66, hoechst = 20 },
}
Werte.REIHENFOLGE = { "laterne", "kraft", "tempo", "magnet" }

----------------------------------------------------------------------
-- INSELN
----------------------------------------------------------------------
Werte.ZONENPREIS = { 0, 210, 8000, 670000, 2.5e7, 5.3e8 }
Werte.GLUTPREIS = 8.4e9 -- Preis für „Neu entzünden“
Werte.PREIS_JE_GLUT = 1.62 -- Inseln und Neu entzünden werden pro Glut teurer
Werte.PREIS_ERSTE_GLUT = 1.3 -- einmaliger Sprung ab der ersten Glut, weil die Irrlichter bleiben
Werte.GLUT_BONUS = 0.5 -- +50 % Münzen pro Glut

----------------------------------------------------------------------
-- IRRLICHTER (drei je Insel: kaufen, finden, verdienen – nichts davon ist Zufall)
----------------------------------------------------------------------
Werte.IRRLICHTER = {
	{ id = "funki", zone = 1, art = "kauf", bonus = 0.10, preis = 120, farbe = "ffd764", hut = "blatt" },
	{ id = "halmi", zone = 1, art = "fund", bonus = 0.15, farbe = "b6f27a", hut = "halm" },
	{ id = "mola", zone = 1, art = "sammeln", bonus = 0.20, ziel = 400, farbe = "fff0a8", hut = "muehle" },
	{ id = "knisper", zone = 2, art = "kauf", bonus = 0.25, preis = 3500, farbe = "ff9d4a", hut = "pilz" },
	{ id = "rinde", zone = 2, art = "fund", bonus = 0.30, farbe = "d98b4f", hut = "zweig" },
	{ id = "harz", zone = 2, art = "sammeln", bonus = 0.40, ziel = 800, farbe = "ffbf3d", hut = "krone" },
	{ id = "splitt", zone = 3, art = "kauf", bonus = 0.50, preis = 200000, farbe = "c58bff", hut = "kristall" },
	{ id = "echo", zone = 3, art = "fund", bonus = 0.60, farbe = "ff8ae0", hut = "ring" },
	{ id = "prisma", zone = 3, art = "sammeln", bonus = 0.75, ziel = 1400, farbe = "8f9bff", hut = "kristall" },
	{ id = "flocke", zone = 4, art = "kauf", bonus = 0.90, preis = 6e6, farbe = "9fe9ff", hut = "muetze" },
	{ id = "firn", zone = 4, art = "fund", bonus = 1.10, farbe = "e8f8ff", hut = "zapfen" },
	{ id = "polar", zone = 4, art = "sammeln", bonus = 1.30, ziel = 2000, farbe = "6bffc8", hut = "ring" },
	{ id = "glimm", zone = 5, art = "kauf", bonus = 1.50, preis = 1.4e8, farbe = "ff6a3d", hut = "flamme" },
	{ id = "schlacke", zone = 5, art = "fund", bonus = 1.80, farbe = "ffb02e", hut = "horn" },
	{ id = "vulka", zone = 5, art = "sammeln", bonus = 2.20, ziel = 2600, farbe = "ff4f6d", hut = "krone" },
	{ id = "komet", zone = 6, art = "kauf", bonus = 2.60, preis = 2.2e9, farbe = "9fb4ff", hut = "stern" },
	{ id = "nova", zone = 6, art = "fund", bonus = 3.20, farbe = "ffe9a8", hut = "ring" },
	{ id = "morgen", zone = 6, art = "sammeln", bonus = 4.00, ziel = 3200, farbe = "ffffff", hut = "stern" },
}
Werte.PLAETZE = 3

----------------------------------------------------------------------
-- LEUCHTTURM, HELLE STUNDE UND DER LICHTSAMMLER
----------------------------------------------------------------------
Werte.TURM_JE_SPIELER = 220 -- so viele Lichter pro Spieler füllen den großen Turm
Werte.HELL_DAUER = 120
Werte.HELL_FAKTOR = 2
Werte.WARNUNG = 12 -- Sekunden Vorwarnung, bevor der Lichtsammler kommt
Werte.SAMMLER = { dauer = 80, tempo = 12.5, tempoEnde = 15, lebenBasis = 1, lebenJeSpieler = 4, griff = 7, anteil = 0.5, schonzeit = 6, blende = 2.2, hoehe = 5 }
Werte.BLITZ = { abstand = 8, reichweite = 24 } -- Laternenblitz gegen den Lichtsammler

----------------------------------------------------------------------
-- BELOHNUNGEN
----------------------------------------------------------------------
Werte.TAG_MINUTEN = { 3, 4, 6, 8, 10, 12, 20 } -- Tagesgeschenk in Spielminuten, Tag 7 mit Sternlaterne
Werte.OFFLINE = { stunden = 8, anteil = 0.04, abMinuten = 5 }
Werte.AUFGABE_MINUTEN = 5
Werte.FREUND_BONUS = 0.10
Werte.FREUND_HOECHST = 0.40
Werte.SCHUB_SEKUNDEN = 900
Werte.PAKET_MINUTEN = { start = 12, muenzenS = 10, muenzenM = 40, muenzenL = 130 }
-- Typisches Einkommen pro Minute auf jeder Insel (aus der Simulation), Grundlage für Pakete
Werte.EINKOMMEN = { 60, 1500, 6e4, 1.6e6, 2.4e7, 2.4e8 }

Werte.LATERNEN = { -- Aussehen, rein optisch
	{ id = "messing", farbe = "ffc46b" },
	{ id = "bernstein", farbe = "ff9d4a", glut = 1 },
	{ id = "kristall", farbe = "c58bff", glut = 3 },
	{ id = "frost", farbe = "7fe6ff", glut = 5 },
	{ id = "drachenglut", farbe = "ff5a3d", glut = 10 },
	{ id = "stern", farbe = "fff3c0", tag = true },
	{ id = "gold", farbe = "ffd23f", vip = true },
}

return Werte
