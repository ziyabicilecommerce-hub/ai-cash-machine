-- Wickhaven – Gesamttest: ein Spieler folgt dem Pfeil und tippt echte Knöpfe, Server und Gerät laufen zusammen.
-- lune run pruefung/spiel.luau <Spielordner> <api.json> <einstieg|fenster|ende|studio|studioOhneApi> [Ausgabeordner für Bilddaten]
local process = require("@lune/process")
local A = require("./dienste")
local rs = A.baue(process.args[1])
local innen, R, V3 = A.innen, A.R, A.R.Vector3
local req = A.umgebung(nil).require
local gut, schlecht = 0, 0
local TEIL = process.args[3] or "einstieg"
local knoepfe = 0
local function pruefe(was, ok, mehr)
	if ok then
		gut += 1
	else
		schlecht += 1
		print("FEHLER: " .. was .. (if mehr ~= nil then " – " .. tostring(mehr) else ""))
	end
end

-- Karte: nur die Teile mit Marken, das reicht dem Gerät
local function kartenteil(name, tag, ort)
	local p = A.neu("Part")
	p.Name = name
	innen[p].marken[tag] = true
	p.CFrame = R.CFrame.new(ort)
	p.Parent = A.dienst("Workspace")
	return p
end
local P = req(rs.Wickhaven.Punkte)
local tore = {}
for z = 2, 6 do
	tore[z] = kartenteil("Tor" .. z, "Tor", P.tor[z])
end
for _, n in { "zone1", "zone2", "zone6", "werkstatt", "Ehrentafel", "markt" } do
	kartenteil(n, "Schild", V3.new(0, 20, 0))
end
for _, n in { "Fluegel", "RingA", "RingB", "RingC" } do
	kartenteil(n, "Dreh", P.dreh.muehle + V3.new(0, 5, 0))
end
kartenteil("Glut", "Schweben", V3.new(-50, 18, 0))
local kamera = A.neu("Camera")
innen[kamera].e.ViewportSize = R.Vector2.new(844, 390)
A.dienst("Workspace").CurrentCamera = kamera
innen[A.dienst("LocalizationService")].e.RobloxLocaleId = process.args[5] or "de-de"
local licht = A.dienst("Lighting")
A.instanzNeu("Atmosphere", licht)
A.instanzNeu("ColorCorrectionEffect", licht)

-- Studio: Datei geöffnet und „Play“ gedrückt, noch nicht veröffentlicht bzw. ohne API-Zugriff
A.studio = TEIL == "studio" or TEIL == "studioOhneApi"
A.unveroeffentlicht = TEIL == "studio"
A.speicherAus = TEIL == "studioOhneApi"
A.task.spawn(A.starteSkript, A.server)
local ich = A.neu("Player")
innen[ich].e.Name, innen[ich].e.DisplayName, innen[ich].e.UserId = "Anna", "Anna", 1
A.neu("PlayerGui").Parent = ich
A.ich = ich
innen[A.dienst("Players")].e.LocalPlayer = ich
ich.Parent = A.dienst("Players")
A.sig(A.dienst("Players"), "PlayerAdded").feuer(ich)
A.task.delay(0.2, A.figur, ich)
A.task.spawn(A.starteSkript, A.klient)
A.lauf(3)

local Werte, F = req(rs.Wickhaven.Werte), req(rs.Wickhaven.Formeln)
local Profil, Ereignisse = req(A.server.Profil), req(A.server.Ereignisse)
local Weg, Fenster, Zustand, Hud = req(A.klient.Wegweiser), req(A.klient.Fenster), req(A.klient.Zustand), req(A.klient.Hud)
local p = Profil.von(ich)
pruefe("Stand angekommen", Zustand.da and p ~= nil)

local gui = ich:FindFirstChild("PlayerGui")
local function finde(...)
	local o = gui
	for _, n in { ... } do
		o = o and o:FindFirstChild(n, true)
	end
	return o
end
local function tippe(k, name)
	pruefe("Knopf da: " .. name, k ~= nil)
	if k then
		A.sig(k, "Activated").feuer()
		A.lauf(0.4)
	end
end
local function wurzel()
	return ich.Character.HumanoidRootPart
end
--- läuft mit echtem Tempo zu einem Punkt
local function gehe(ziel, frist, nah)
	local ende = A.zeit + (frist or 30)
	while A.zeit < ende do
		local w = wurzel()
		local weg = V3.new(ziel.X - w.Position.X, 0, ziel.Z - w.Position.Z)
		if weg.Magnitude < (nah or 1.5) then
			return true
		end
		local schritt = weg.Unit * math.min(weg.Magnitude, ich.Character.Humanoid.WalkSpeed * 0.1)
		local y = ziel.Y + (if ziel.Y > 12 and p.ort == 0 then 0 else 0.6)
		w.CFrame = R.CFrame.new(w.Position.X + schritt.X, math.max(y, 12.5), w.Position.Z + schritt.Z)
		A.lauf(0.1)
	end
	return false
end

local Abschnitt = {}
function Abschnitt.einstieg()
	---------------------------------------------------------------- Einstieg nur mit dem Pfeil
	local start = A.zeit
	while p.daten.einweisung < 3 and A.zeit - start < 120 do
		local z = Weg.ziel()
		if z then
			gehe(z, 6, if p.daten.einweisung == 2 then 17 else 2)
		else
			A.lauf(0.3)
		end
	end
	pruefe("erste Abgabe allein mit dem Pfeil", p.daten.einweisung >= 3, p.daten.einweisung)
	local ersteAbgabe = A.zeit - start
	A.lauf(0.6)
	gehe(Weg.ziel(), 20)
	A.lauf(0.6)
	pruefe("Werkstatt öffnet sich am Platz", Fenster.offen == "werkstatt", Fenster.offen)
	tippe(finde("WickhavenFenster", "Zeile2", "Knopf"), "Leuchtkraft kaufen")
	pruefe("Verbesserung gekauft", p.daten.stufen.kraft == 1 and Zustand.daten.stufen.kraft == 1)
	local ersterKauf = A.zeit - start
	tippe(finde("WickhavenFenster", "Zu"), "Fenster schließen")
	pruefe("Fenster zu", Fenster.offen == nil)
	A.lauf(0.6)
	gehe(Weg.ziel(), 40, 20)
	A.lauf(0.5)
	pruefe("Einweisung fertig auf der Glühwiese", p.daten.einweisung == 5, p.daten.einweisung)
	print(string.format("Zeiten: erste Abgabe %.0f s, erster Kauf %.0f s, Glühwiese %.0f s", ersteAbgabe, ersterKauf, A.zeit - start))

	---------------------------------------------------------------- Spielen bis Insel 2
	local Lichter = req(A.klient.Lichter)
	local function runde()
		while Hud.licht() < Hud.platz() do
			local z = Lichter.naechstes(wurzel().Position)
			if not z or not gehe(z, 8, 1.5) then
				A.lauf(0.4)
			end
		end
		gehe(P.abgabe[p.ort] and P.abgabe[p.ort].p or P.abgabe[1].p, 30, 7)
		A.lauf(0.5)
		for _, art in Werte.REIHENFOLGE do
			local preis = F.stufenPreis(art, p.daten.stufen[art])
			if preis and p.daten.muenzen >= preis and preis < 60 then
				Fenster.oeffne("werkstatt")
				tippe(finde("WickhavenFenster", "Zeile" .. table.find(Werte.REIHENFOLGE, art), "Knopf"), art)
				Fenster.schliesse()
			end
		end
	end
	while p.daten.muenzen < F.zonenPreis(2, 0) and A.zeit - start < 1200 do
		runde()
	end
	pruefe("genug Münzen für den Bernsteinwald", p.daten.muenzen >= F.zonenPreis(2, 0), p.daten.muenzen)
	A.lauf(0.5)
	pruefe("Pfeil zeigt zum Tor", Weg.ziel() == P.tor[2], Weg.ziel())
	gehe(P.tor[2], 60, 3)
	A.lauf(0.5)
	local kontext = finde("WickhavenHud", "Kontext")
	pruefe("Tor-Knopf erscheint", kontext.Visible == true, kontext.Text)
	tippe(kontext, "Insel öffnen")
	A.lauf(0.8)
	pruefe("Bernsteinwald offen, Tor durchlässig", p.daten.zone == 2 and tore[2].CanCollide == false and tore[3].CanCollide == true)
	print(string.format("Insel 2 nach %.1f Minuten", (A.zeit - start) / 60))
end

function Abschnitt.fenster()
	p.daten.einweisung, p.daten.zone = 5, 2
	Profil.melde(p, "einweisung", "zone")
	A.lauf(0.5)
	---------------------------------------------------------------- Alle Fenster öffnen und überall tippen
	Werte.PASS = { doppelt = 11, vip = 12, laterne = 13, magnet = 14, platz = 15 }
	Werte.PRODUKT = { start = 21, muenzenS = 22, muenzenM = 23, muenzenL = 24, schub = 25, hell = 26 }
	local AUS = process.args[4]
	local function bild(name)
		if not AUS then
			return
		end
		local function raus(o)
			local i, e, k = innen[o], {}, {}
			for n, v in i.e do
				local t = typeof(v)
				if t == "UDim2" then
					e[n] = { v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset }
				elseif t == "UDim" then
					e[n] = { v.Scale, v.Offset }
				elseif t == "Vector2" then
					e[n] = { v.X, v.Y }
				elseif t == "Color3" then
					e[n] = "#" .. v:ToHex()
				elseif t == "EnumItem" then
					e[n] = v.Name
				elseif t == "string" or t == "number" or t == "boolean" then
					e[n] = v
				end
			end
			for _, c in i.k do
				table.insert(k, raus(c))
			end
			return { c = i.klasse, e = e, k = k }
		end
		A.fs.writeFile(AUS .. "/" .. name .. ".json", A.serde.encode("json", raus(gui)))
		-- alle Teile, die das Gerät selbst gebaut hat (Lichtsammler, Irrlichter, Pfeil)
		local teile = {}
		for _, t in A.nachfahren(A.dienst("Workspace")) do
			local i = innen[t]
			if i.klasse == "Part" and i.e.Size and i.e.CFrame and (i.e.Transparency or 0) < 1 then
				local c = { i.e.CFrame:GetComponents() }
				table.insert(teile, { i.e.Shape and i.e.Shape.Name or "Block", { i.e.Size.X, i.e.Size.Y, i.e.Size.Z }, { c[1], c[2], c[3] }, { table.unpack(c, 4, 12) }, "#" .. (if i.e.Color then i.e.Color:ToHex() else "a3a2a5"), if i.e.Material then i.e.Material.Name else "Plastic", i.e.Transparency or 0, t.Parent.Name })
			end
		end
		local w = ich.Character.HumanoidRootPart.Position
		A.fs.writeFile(AUS .. "/" .. name .. "-teile.json", A.serde.encode("json", { teile = teile, ich = { w.X, w.Y, w.Z } }))
	end
	bild("hud")
	p.daten.muenzen = 4200
	Profil.melde(p, "muenzen")
	for _, name in { "werkstatt", "irrlichter", "reise", "aufgaben", "markt", "einstellungen", "schrein" } do
		A.lauf(0.4)
		Fenster.oeffne(name)
		A.lauf(1)
		pruefe("Fenster " .. name, Fenster.offen == name)
		bild(name)
		for _, k in A.nachfahren(finde("WickhavenFenster", "Inhalt")) do
			if innen[k].klasse == "TextButton" then
				knoepfe += 1
				A.sig(k, "Activated").feuer()
				A.lauf(0.25)
				if Fenster.offen ~= name then
					Fenster.oeffne(name)
					break
				end
			end
		end
		A.lauf(1)
		Fenster.schliesse()
	end
	pruefe("viele Knöpfe getippt", knoepfe > 40, knoepfe)
	pruefe("keine 5-Minuten-Überraschung: höchstens Insel 2 offen", p.daten.zone <= 2, p.daten.zone)

	---------------------------------------------------------------- Helle Stunde und Lichtsammler auf dem Gerät
	for _, w in Werte.IRRLICHTER do
		p.daten.irrlichter[w.id] = true
	end
	p.daten.aktiv = { Werte.IRRLICHTER[3].id, Werte.IRRLICHTER[5].id, Werte.IRRLICHTER[16].id }
	ich:SetAttribute("Irrlichter", table.concat(p.daten.aktiv, ","))
	Ereignisse.fuelle(9999)
	A.lauf(3)
	bild("hell")
	A.lauf(133)
	pruefe("Lichtsammler ist da", Ereignisse.phase == "sammler" and A.dienst("Workspace"):FindFirstChild("Lichtsammler") ~= nil, Ereignisse.phase)
	bild("sammler")
	p.licht, p.wert = 10, 10
	Profil.melde(p, "licht")
	wurzel().CFrame = R.CFrame.new(P.abgabe[1].p + V3.new(35, 3, 10))
	A.lauf(25)
	for _ = 1, 9 do
		if Ereignisse.phase == "sammler" then
			wurzel().CFrame = R.CFrame.new(rs.Welt:GetAttribute("SammlerOrt") + V3.new(9, 0, 0))
			tippe(finde("WickhavenHud", "Blitz"), "Laternenblitz")
			A.lauf(8)
		end
	end
	pruefe("allein vertreibbar", Ereignisse.phase == "ruhe", Ereignisse.phase)
	pruefe("Lichtsammler räumt auf", A.dienst("Workspace"):FindFirstChild("Lichtsammler") == nil)
end

function Abschnitt.ende()
	p.daten.einweisung = 5
	---------------------------------------------------------------- Tod, Neustart, alles auf Ende, Speicherlecks
	local function zaehle()
		return #A.nachfahren(A.dienst("Workspace")) + #A.nachfahren(gui) + #A.nachfahren(A.dienst("SoundService"))
	end
	p.daten.muenzen, p.daten.zone = 1e13, 6
	Profil.melde(p, "muenzen", "zone")
	for z = 1, 6 do
		wurzel().CFrame = R.CFrame.new(P.abgabe[z].p + V3.new(14, 3, 0))
		A.lauf(4)
	end
	pruefe("alle Tore offen", tore[6].CanCollide == false)
	A.M["*"].Destroy(ich.Character)
	A.lauf(1)
	A.figur(ich)
	A.lauf(2)
	pruefe("nach Neustart läuft alles weiter", ich.Character:FindFirstChild("Laterne") ~= nil)
	A.lauf(20)
	local vorher = zaehle()
	for _ = 1, 8 do
		for z = 1, 6 do
			wurzel().CFrame = R.CFrame.new(P.abgabe[z].p + V3.new(14, 3, 0))
			A.lauf(5)
		end
		for _, n in { "werkstatt", "irrlichter", "markt" } do
			Fenster.oeffne(n)
			A.lauf(0.3)
			Fenster.schliesse()
		end
	end
	Fenster.oeffne("werkstatt")
	A.lauf(20)
	Fenster.schliesse()
	local nachher = zaehle()
	pruefe("kein Speicherleck", nachher < vorher * 1.25 + 60, vorher .. " -> " .. nachher)
end

function Abschnitt.studio()
	pruefe("nach 3 Sekunden spielbereit", Zustand.da and ich.Character:FindFirstChild("Laterne") ~= nil)
	pruefe("nichts wird gespeichert", p.merken == false)
	Abschnitt.einstieg()
	A.lauf(200) -- automatisches Speichern und Rangliste laufen mehrmals an
	pruefe("läuft auch ohne Speicher weiter", p.daten.muenzen >= 0)
end
Abschnitt.studioOhneApi = Abschnitt.studio

Abschnitt[TEIL]()

---------------------------------------------------------------- Ergebnis
for i = 1, math.min(8, #A.fehler) do
	print("SKRIPTFEHLER: " .. A.fehler[i])
end
local w = {}
for _, t in A.warnungen do
	w[t] = (w[t] or 0) + 1
end
for t, n in w do
	print("Warnung (" .. n .. "x): " .. t)
end
print(`Spieltest „{TEIL}“: {gut} bestanden, {schlecht} fehlgeschlagen, {#A.fehler} Skriptfehler, {knoepfe} Knöpfe getippt, {A.toene or 0} Töne, {math.floor(A.zeit / 60)} Spielminuten`)
process.exit(if schlecht + #A.fehler > 0 then 1 else 0)
