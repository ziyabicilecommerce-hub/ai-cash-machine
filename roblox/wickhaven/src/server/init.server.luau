-- Wickhaven – Start des Servers: Spieler, Aktionen, Abgleich.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Profil = require(script.Profil)
local Schutz = require(script.Schutz)
local Lohn = require(script.Lohn)
local Figur = require(script.Figur)
local Ereignisse = require(script.Ereignisse)
local Sammeln = require(script.Sammeln)
local Shop = require(script.Shop)
local Rangliste = require(script.Rangliste)
local Netz = ReplicatedStorage.Netz

---------------------------------------------------------------- Abgleich mit dem Spielgerät
local function wertVon(p, feld)
	if feld == "licht" then
		return p.licht
	elseif feld == "pass" then
		return p.pass
	elseif feld == "freunde" then
		return p.freunde
	elseif feld == "tag" then
		return { nummer = p.daten.tag.nummer, frei = Lohn.tagFrei(p) }
	elseif feld == "sternlaterne" then
		return p.daten.sternlaterne
	end
	return p.daten[feld]
end

local ALLE = { "muenzen", "gesamt", "glut", "zone", "stufen", "irrlichter", "aktiv", "gesammelt", "tag", "aufgaben", "rate", "schub", "laterne", "sternlaterne", "startpaket", "einweisung", "einstellungen", "licht", "pass", "freunde" }

local function sende(p, alles)
	local paket, leer = {}, true
	for _, feld in ALLE do
		if alles or p.geaendert[feld] then
			paket[feld] = wertVon(p, feld)
			leer = false
		end
	end
	p.geaendert = {}
	if not leer then
		Netz.Stand:FireClient(p.player, paket)
		p.anzeige.Licht.Value = math.floor(p.daten.gesamt)
		p.anzeige.Glut.Value = p.daten.glut
	end
end

---------------------------------------------------------------- Was Spieler tun können
local Aktion = {}

function Aktion.bereit(p)
	sende(p, true)
	if not p.begruesst then
		p.begruesst = true
		Lohn.offline(p)
	end
end

function Aktion.sammeln(p, zone, liste)
	Sammeln.nimm(p, zone, liste)
end

function Aktion.stufe(p, art, anzahl)
	if not Schutz.text(art) or not Werte.STUFEN[art] or not Schutz.ganz(anzahl, 1, 100) then
		return
	end
	local gekauft = 0
	for _ = 1, anzahl do
		local preis = Formeln.stufenPreis(art, p.daten.stufen[art])
		if not preis or not Lohn.nimm(p, preis) then
			break
		end
		p.daten.stufen[art] += 1
		gekauft += 1
	end
	if gekauft == 0 then
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "zuWenig" })
		return
	end
	Profil.melde(p, "stufen")
	Lohn.zaehle(p, "stufe", gekauft)
	if art == "tempo" then
		Figur.tempo(p)
	end
	if p.daten.einweisung == 3 then
		Sammeln.einweisung(p, 4)
	end
	Netz.Meldung:FireClient(p.player, "stufe", { art = art, stufe = p.daten.stufen[art] })
end

function Aktion.insel(p, zone)
	if not Schutz.ganz(zone, 2, 6) or zone ~= p.daten.zone + 1 then
		return
	end
	if not Lohn.nimm(p, Formeln.zonenPreis(zone, p.daten.glut)) then
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "zuWenig" })
		return
	end
	p.daten.zone = zone
	Profil.melde(p, "zone")
	Netz.Meldung:FireClient(p.player, "insel", { zone = zone })
end

function Aktion.reise(p, zone)
	if not Schutz.ganz(zone, 0, 6) or zone > p.daten.zone then
		return
	end
	if (p.reiseBis or 0) > os.clock() then
		return
	end
	p.reiseBis = os.clock() + 2
	Figur.versetze(p.player, Figur.ankunft(zone))
end

function Aktion.irrlicht(p, id)
	local w = Schutz.text(id) and Formeln.irrlicht[id]
	if not w or w.art ~= "kauf" or w.zone > p.daten.zone or p.daten.irrlichter[id] then
		return
	end
	if Lohn.nimm(p, Formeln.irrlichtPreis(id, p.daten.glut)) then
		Sammeln.irrlicht(p, id)
	else
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "zuWenig" })
	end
end

function Aktion.mitnehmen(p, id)
	if not Schutz.text(id) or not p.daten.irrlichter[id] then
		return
	end
	local a = p.daten.aktiv
	local da = table.find(a, id)
	if da then
		table.remove(a, da)
	elseif #a < Formeln.plaetze(Lohn.stand(p)) then
		table.insert(a, id)
	else
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "plaetzeVoll" })
		return
	end
	Sammeln.zeigeIrrlichter(p)
	Profil.melde(p, "aktiv")
end

function Aktion.beste(p)
	local liste = {}
	for id in p.daten.irrlichter do
		if Formeln.irrlicht[id] then
			table.insert(liste, id)
		end
	end
	table.sort(liste, function(a, b)
		return Formeln.irrlicht[a].bonus > Formeln.irrlicht[b].bonus
	end)
	p.daten.aktiv = { table.unpack(liste, 1, math.min(#liste, Formeln.plaetze(Lohn.stand(p)))) }
	Sammeln.zeigeIrrlichter(p)
	Profil.melde(p, "aktiv")
end

function Aktion.glut(p)
	local d = p.daten
	if d.zone < 6 or not Lohn.nimm(p, Formeln.glutPreis(d.glut)) then
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "zuWenig" })
		return
	end
	d.glut += 1
	d.muenzen = 0
	d.zone = 1
	d.stufen = { laterne = 0, kraft = 0, tempo = 0, magnet = 0 }
	d.rate = 0
	p.messung = nil
	p.licht, p.wert = 0, 0
	Profil.melde(p, "glut", "muenzen", "zone", "stufen", "licht", "rate")
	Figur.tempo(p)
	Figur.versetze(p.player, Figur.ankunft(0))
	Netz.Meldung:FireClient(p.player, "glut", { glut = d.glut })
	task.spawn(Profil.speichere, p, false)
end

function Aktion.tag(p)
	Lohn.holeTag(p)
end

function Aktion.aufgabe(p, nummer)
	if Schutz.ganz(nummer, 1, 3) then
		Lohn.holeAufgabe(p, nummer)
	end
end

function Aktion.blitz(p)
	Ereignisse.blitz(p)
end

function Aktion.laterne(p, id)
	if Schutz.text(id) and Figur.laterneErlaubt(p, id) then
		p.daten.laterne = id
		Figur.laterne(p)
		Profil.melde(p, "laterne")
	end
end

function Aktion.einstellung(p, name, an)
	if (name == "musik" or name == "toene") and type(an) == "boolean" then
		p.daten.einstellungen[name] = an
		Profil.melde(p, "einstellungen")
	end
end

function Aktion.kauf(p, sorte, art)
	if Schutz.text(sorte) and Schutz.text(art) then
		Shop.frage(p, sorte, art)
	end
end

Netz.Aktion.OnServerEvent:Connect(function(player, name, ...)
	if type(name) ~= "string" or not Aktion[name] then
		return
	end
	local p = Profil.von(player)
	if not p or not Schutz.darf(player, name) then
		return
	end
	local ok, f = pcall(Aktion[name], p, ...)
	if not ok then
		warn("[Wickhaven] Aktion", name, "fehlgeschlagen:", f)
	end
end)

---------------------------------------------------------------- Spieler kommen und gehen
local function figurDa(p, figur)
	local mensch = figur:WaitForChild("Humanoid", 10)
	local wurzel = figur:WaitForChild("HumanoidRootPart", 10)
	if not mensch or not wurzel or p.player.Character ~= figur then
		return
	end
	Figur.tempo(p)
	Figur.laterne(p)
	Figur.vipSchild(p)
end

local function freunde(p)
	for andere, q in Profil.alle() do
		if andere ~= p.player then
			task.spawn(function()
				local ok, ja = pcall(function()
					return p.player:IsFriendsWithAsync(andere.UserId)
				end)
				if ok and ja and andere:IsDescendantOf(Players) and p.player:IsDescendantOf(Players) then
					p.freundListe[andere] = true
					q.freundListe[p.player] = true
					p.freunde += 1
					q.freunde += 1
					Profil.melde(p, "freunde")
					Profil.melde(q, "freunde")
				end
			end)
		end
	end
end

local function kommt(player)
	local anzeige = Instance.new("Folder")
	anzeige.Name = "leaderstats"
	local werte = {}
	for _, name in { "Licht", "Glut" } do
		local v = Instance.new("IntValue")
		v.Name = name
		v.Parent = anzeige
		werte[name] = v
	end
	local p, grund = Profil.lade(player)
	if not p then
		if grund ~= "weg" then
			player:Kick("Dein Spielstand konnte nicht geladen werden. Er ist sicher, bitte tritt gleich noch einmal bei. / Your save could not be loaded. It is safe, please rejoin. (" .. tostring(grund) .. ")")
		end
		return
	end
	p.anzeige = werte
	p.freundListe = {}
	anzeige.Parent = player
	Lohn.neueAufgaben(p)
	Sammeln.zeigeIrrlichter(p)
	player.CharacterAdded:Connect(function(figur)
		figurDa(p, figur)
	end)
	if player.Character then
		task.spawn(figurDa, p, player.Character)
	end
	Shop.pruefe(p)
	freunde(p)
	p.fertig = true
	sende(p, true)
	pcall(function()
		if p.daten.einweisung == 1 then
			game:GetService("AnalyticsService"):LogOnboardingFunnelStepEvent(player, 1, "Beitritt")
		end
	end)
end

local function geht(player)
	local p = Profil.von(player)
	Schutz.vergiss(player)
	if not p then
		return
	end
	for andere in p.freundListe or {} do
		local q = Profil.von(andere)
		if q and q.freundListe[player] then
			q.freundListe[player] = nil
			q.freunde = math.max(0, q.freunde - 1)
			Profil.melde(q, "freunde")
		end
	end
	task.spawn(Rangliste.schreibe, p)
	Profil.schliesse(player)
end

Shop.starte()
Ereignisse.starte()
Profil.starte()
Rangliste.starte()
Players.PlayerRemoving:Connect(geht)
Players.PlayerAdded:Connect(kommt)
for _, player in Players:GetPlayers() do
	task.spawn(kommt, player)
end

---------------------------------------------------------------- Takt
task.spawn(function()
	local alt, tag = os.clock(), math.floor(os.time() / 86400)
	while true do
		task.wait(0.2)
		local jetzt = os.clock()
		local dt = jetzt - alt
		alt = jetzt
		local heute = math.floor(os.time() / 86400)
		for _, p in table.clone(Profil.alle()) do
			if p.fertig then
				if heute ~= tag then
					Lohn.neueAufgaben(p)
					Profil.melde(p, "tag")
				end
				local ok, f = pcall(Sammeln.takt, p, dt)
				if not ok then
					warn("[Wickhaven] Takt-Fehler:", f)
				end
				sende(p, false)
			end
		end
		tag = heute
	end
end)
