-- Wickhaven – Spielstände laden und speichern.
-- Regeln: Nie mit leeren Daten überschreiben. Ein Spielstand gehört immer nur einem Server (Sperre).
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local VERSION = 1
local SPERRE_ALT = 300 -- Sekunden, danach gilt die Sperre eines abgestürzten Servers als frei
local SPEICHERN_ALLE = 120
local BELEGE = 100 -- so viele Kaufbelege merken wir uns

local Profil = {}
local profile = {} -- [Player] = profil
local serverId = HttpService:GenerateGUID(false)
local speicher = nil

do
	local ok, erg = pcall(function()
		return DataStoreService:GetDataStore("Wickhaven_Spieler_v1")
	end)
	if ok then
		speicher = erg
	else
		warn("[Wickhaven] Speicher nicht verfügbar:", erg)
	end
end

local function vorlage()
	return {
		version = VERSION,
		muenzen = 0,
		gesamt = 0,
		glut = 0,
		zone = 1,
		stufen = { laterne = 0, kraft = 0, tempo = 0, magnet = 0 },
		irrlichter = {},
		aktiv = {},
		gesammelt = {},
		belege = {},
		tag = { letzter = 0, nummer = 0 },
		aufgaben = { tag = 0, liste = {} },
		rate = 0,
		zuletzt = 0,
		schub = 0,
		laterne = "messing",
		sternlaterne = false,
		startpaket = false,
		einweisung = 1,
		einstellungen = { musik = true, toene = true },
	}
end
Profil.vorlage = vorlage

--- Ergänzt fehlende Felder, damit alte Spielstände nach Updates weiter funktionieren.
local function ergaenze(ziel, muster)
	for k, v in muster do
		if ziel[k] == nil then
			ziel[k] = if type(v) == "table" then table.clone(v) else v
		elseif type(v) == "table" and type(ziel[k]) == "table" then
			ergaenze(ziel[k], v)
		end
	end
	return ziel
end

local function mitWiederholung(versuche, fn)
	local warte = 1
	for i = 1, versuche do
		local ok, erg = pcall(fn)
		if ok then
			return true, erg
		end
		warn("[Wickhaven] Speicher-Versuch", i, "fehlgeschlagen:", erg)
		if i < versuche then
			task.wait(warte + math.random())
			warte = math.min(warte * 2, 16)
		end
	end
	return false, nil
end

local function schluessel(player)
	return "s_" .. player.UserId
end

--- Liest den Stand und setzt die Sperre in einem Schritt. Rückgabe: daten, grund
local function hole(player)
	local gesperrt, neuer = false, false
	-- Im Studio ohne API-Zugriff scheitert jeder Versuch: dann nicht 15 Sekunden warten lassen
	local ok, daten = mitWiederholung(if RunService:IsStudio() then 1 else 5, function()
		return speicher:UpdateAsync(schluessel(player), function(alt)
			gesperrt, neuer = false, false
			local d = alt or vorlage()
			if (d.version or 1) > VERSION then
				neuer = true
				return nil
			end
			local s = d.sperre
			if s and s.server ~= serverId and os.time() - s.zeit < SPERRE_ALT then
				gesperrt = true
				return nil
			end
			d = ergaenze(d, vorlage())
			d.version = VERSION
			d.sperre = { server = serverId, zeit = os.time() }
			return d, { player.UserId }
		end)
	end)
	if not ok then
		return nil, "fehler"
	end
	if gesperrt then
		return nil, "gesperrt"
	end
	if neuer then
		return nil, "version"
	end
	return daten, nil
end

function Profil.lade(player)
	local daten, grund
	local merken = speicher ~= nil
	if speicher then
		for _ = 1, 10 do
			daten, grund = hole(player)
			if grund ~= "gesperrt" or not player:IsDescendantOf(Players) then
				break
			end
			task.wait(6)
		end
	end
	if not daten then
		if RunService:IsStudio() then
			-- Im Studio ohne API-Zugriff: spielen ja, speichern nein
			daten, merken = vorlage(), false
			warn("[Wickhaven] Studio-Test ohne Speichern. Zum Testen mit Speichern: Spieleinstellungen > Sicherheit > API-Zugriff erlauben.")
		else
			return nil, grund or "fehler"
		end
	end
	local p = {
		player = player,
		daten = daten,
		merken = merken,
		pass = {},
		licht = 0, -- getragene Lichter
		wert = 0, -- ihr Wert ohne Bonus
		weg = {}, -- [Nummer] = Zeitpunkt, ab dem ein Licht wieder da ist
		freunde = 0,
		ort = 0,
		geaendert = {},
		beitritt = os.clock(),
	}
	if not player:IsDescendantOf(Players) then
		Profil.speichere(p, true)
		return nil, "weg"
	end
	profile[player] = p
	return p, nil
end

function Profil.von(player)
	return profile[player]
end

function Profil.alle()
	return profile
end

--- Markiert Felder, die der Spieler beim nächsten Abgleich bekommt.
function Profil.melde(p, ...)
	for _, feld in { ... } do
		p.geaendert[feld] = true
	end
end

function Profil.speichere(p, freigeben)
	if not p.merken or not speicher then
		return true
	end
	-- Nacheinander speichern, damit ein alter Versuch nie einen neueren Stand überschreibt
	while p.speichert do
		task.wait(0.1)
	end
	if p.geschlossen then
		return true
	end
	p.speichert = true
	local verloren = false
	local ok = mitWiederholung(if freigeben then 4 else 3, function()
		speicher:UpdateAsync(schluessel(p.player), function(alt)
			verloren = false
			if alt and alt.sperre and alt.sperre.server ~= serverId and os.time() - alt.sperre.zeit < SPERRE_ALT then
				verloren = true
				return nil
			end
			p.daten.zuletzt = os.time()
			p.daten.sperre = if freigeben then nil else { server = serverId, zeit = os.time() }
			return p.daten, { p.player.UserId }
		end)
	end)
	if ok and freigeben then
		p.geschlossen = true
	end
	p.speichert = false
	if verloren then
		warn("[Wickhaven] Sperre verloren für", p.player.UserId)
		return false
	end
	return ok
end

function Profil.schliesse(player)
	local p = profile[player]
	if p then
		profile[player] = nil
		Profil.speichere(p, true)
	end
end

--- Kaufbeleg merken; true, wenn er neu ist.
function Profil.belegNeu(p, id)
	return table.find(p.daten.belege, id) == nil
end

function Profil.belegMerken(p, id)
	table.insert(p.daten.belege, id)
	while #p.daten.belege > BELEGE do
		table.remove(p.daten.belege, 1)
	end
end

function Profil.starte()
	task.spawn(function()
		while true do
			task.wait(SPEICHERN_ALLE)
			for player, p in table.clone(profile) do
				task.spawn(Profil.speichere, p, false)
				task.wait(0.3)
				if not player:IsDescendantOf(Players) then
					Profil.schliesse(player)
				end
			end
		end
	end)
	game:BindToClose(function()
		local offen = 0
		for player in table.clone(profile) do
			offen += 1
			task.spawn(function()
				Profil.schliesse(player)
				offen -= 1
			end)
		end
		local ende = os.clock() + 25
		while offen > 0 and os.clock() < ende do
			task.wait(0.1)
		end
	end)
end

return Profil
