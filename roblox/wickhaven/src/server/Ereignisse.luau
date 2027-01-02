-- Wickhaven – der Ablauf für den ganzen Server:
-- ruhe (Turm füllen) -> hell (doppeltes Licht) -> warnung -> sammler -> ruhe
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Profil = require(script.Parent.Profil)
local Schutz = require(script.Parent.Schutz)
local Lohn = require(script.Parent.Lohn)
local Netz, Welt = ReplicatedStorage.Netz, ReplicatedStorage.Welt

local Ereignisse = {
	phase = "ruhe",
	verliere = nil, -- kommt aus Sammeln
	zoneBei = nil,
}
local turm, endet = 0, 0
local sammler = nil
local hellGewartet = 0

local function setze(phase, dauer)
	Ereignisse.phase = phase
	endet = workspace:GetServerTimeNow() + dauer
	Welt:SetAttribute("Endet", endet)
	Welt:SetAttribute("Phase", phase)
end

function Ereignisse.faktor()
	return if Ereignisse.phase == "hell" then Werte.HELL_FAKTOR else 1
end

function Ereignisse.fuelle(anzahl)
	if Ereignisse.phase ~= "ruhe" then
		return
	end
	turm = math.min(1, turm + anzahl / (Werte.TURM_JE_SPIELER * math.max(1, #Players:GetPlayers())))
	Welt:SetAttribute("Turm", turm)
	if turm >= 1 then
		Ereignisse.hell(Werte.HELL_DAUER)
	end
end

--- Startet die Helle Stunde oder verlängert sie. Während der Lichtsammler da ist, wartet sie.
function Ereignisse.hell(dauer)
	if Ereignisse.phase == "sammler" or Ereignisse.phase == "warnung" then
		hellGewartet += dauer
		return
	end
	if Ereignisse.phase == "hell" then
		endet += dauer
		Welt:SetAttribute("Endet", endet)
		return
	end
	turm = 1
	Welt:SetAttribute("Turm", 1)
	setze("hell", dauer)
	for _, p in Profil.alle() do
		Lohn.zaehle(p, "hell", 1)
	end
end

local function ruhe()
	sammler = nil
	turm = 0
	Welt:SetAttribute("Turm", 0)
	setze("ruhe", 0)
	if hellGewartet > 0 then
		local d = hellGewartet
		hellGewartet = 0
		Ereignisse.hell(d)
	end
end

---------------------------------------------------------------- Der Lichtsammler
local function start()
	local n = math.max(1, #Players:GetPlayers())
	local leben = Werte.SAMMLER.lebenBasis + Werte.SAMMLER.lebenJeSpieler * n
	local w = math.random() * math.pi * 2
	sammler = { ort = Vector3.new(math.sin(w) * 150, 30, math.cos(w) * 150), leben = leben, seit = os.clock(), geblendet = 0, pause = 0, beute = {}, helfer = {} }
	Welt:SetAttribute("SammlerMax", leben)
	Welt:SetAttribute("SammlerLeben", leben)
	Welt:SetAttribute("SammlerOrt", sammler.ort)
	Welt:SetAttribute("Geblendet", false)
	setze("sammler", Werte.SAMMLER.dauer)
end

--- Im Lichtkreis der Türme und im Hafen ist man sicher.
local function sicher(ort, zone)
	if not zone or zone == 0 then
		return true
	end
	local a = Punkte.abgabe[zone]
	return Vector2.new(ort.X - a.p.X, ort.Z - a.p.Z).Magnitude < a.r + 6
end

local function ziel()
	local bester, punkte = nil, 0
	for player, p in Profil.alle() do
		local wurzel = Schutz.wurzel(player)
		if wurzel and p.licht > 0 and (p.schonBis or 0) < os.clock() then
			local ort = wurzel.Position
			if not sicher(ort, Ereignisse.zoneBei(ort)) then
				local wert = p.licht / Formeln.platz(Lohn.stand(p)) * 100 - (ort - sammler.ort).Magnitude * 0.25 + 60
				if wert > punkte then
					bester, punkte = { p = p, ort = ort }, wert
				end
			end
		end
	end
	return bester
end

local function bewege(dt)
	local s, c = sammler, Werte.SAMMLER
	local jetzt = os.clock()
	local blind = s.geblendet > jetzt
	Welt:SetAttribute("Geblendet", blind)
	if blind or s.pause > jetzt then
		return
	end
	local alter = math.clamp((jetzt - s.seit) / c.dauer, 0, 1)
	local tempo = c.tempo + (c.tempoEnde - c.tempo) * alter
	local z = ziel()
	local wohin
	if z then
		wohin = z.ort + Vector3.new(0, c.hoehe, 0)
	else
		-- niemand zu holen: kreist langsam um die Insel mit den meisten Spielern
		local zahl, nr = {}, 1
		for player in Profil.alle() do
			local w = Schutz.wurzel(player)
			local zone = w and Ereignisse.zoneBei(w.Position)
			if zone and zone > 0 then
				zahl[zone] = (zahl[zone] or 0) + 1
				if zahl[zone] >= (zahl[nr] or 0) then
					nr = zone
				end
			end
		end
		local m, w = Punkte.mitte[nr], jetzt * 0.25
		wohin = Vector3.new(m.x + math.sin(w) * 46, m.y + 12, m.z + math.cos(w) * 46)
	end
	local weg = wohin - s.ort
	if weg.Magnitude > 0.5 then
		-- lange Wege über den Nebel gehen schneller
		local v = if weg.Magnitude > 120 then 45 else tempo
		s.ort += weg.Unit * math.min(weg.Magnitude, v * dt)
	end
	if z and (z.ort - s.ort).Magnitude < c.griff then
		local p = z.p
		p.schonBis = jetzt + c.schonzeit
		s.pause = jetzt + 2
		local wert = Ereignisse.verliere(p, c.anteil)
		s.beute[p.player] = (s.beute[p.player] or 0) + wert
		Netz.Meldung:FireAllClients("griff", { wer = p.player.UserId })
	end
	Welt:SetAttribute("SammlerOrt", s.ort)
end

local function besiegt()
	for player, p in Profil.alle() do
		local hilfe = sammler.helfer[player] or 0
		local menge = Lohn.minuten(p, if hilfe > 0 then 2.5 else 1)
		local beute = sammler.beute[player]
		if beute then
			menge += beute * 2 * Formeln.faktor(Lohn.stand(p))
		end
		menge = Lohn.gib(p, menge, true)
		Netz.Meldung:FireClient(player, "belohnung", { menge = menge, grund = "sammler" })
	end
	Netz.Meldung:FireAllClients("sammlerWeg", { besiegt = true })
	ruhe()
end

--- Laternenblitz eines Spielers.
function Ereignisse.blitz(p)
	local jetzt = os.clock()
	if (p.blitzBis or 0) > jetzt then
		return
	end
	local wurzel = Schutz.wurzel(p.player)
	if not wurzel then
		return
	end
	p.blitzBis = jetzt + Werte.BLITZ.abstand * 0.92
	Netz.Meldung:FireAllClients("blitz", { wer = p.player.UserId })
	if Ereignisse.phase ~= "sammler" or not sammler then
		return
	end
	if (wurzel.Position - sammler.ort).Magnitude > Werte.BLITZ.reichweite + 6 then
		return
	end
	sammler.leben -= 1
	sammler.geblendet = jetzt + Werte.SAMMLER.blende
	sammler.helfer[p.player] = (sammler.helfer[p.player] or 0) + 1
	Welt:SetAttribute("SammlerLeben", math.max(0, sammler.leben))
	Welt:SetAttribute("Geblendet", true)
	Lohn.zaehle(p, "blitz", 1)
	Netz.Meldung:FireAllClients("treffer", { wer = p.player.UserId })
	if sammler.leben <= 0 then
		besiegt()
	end
end

function Ereignisse.takt(dt)
	local rest = endet - workspace:GetServerTimeNow()
	if Ereignisse.phase == "hell" and rest <= 0 then
		setze("warnung", Werte.WARNUNG)
	elseif Ereignisse.phase == "warnung" and rest <= 0 then
		start()
	elseif Ereignisse.phase == "sammler" then
		if rest <= 0 then
			Netz.Meldung:FireAllClients("sammlerWeg", { besiegt = false })
			ruhe()
		else
			bewege(dt)
		end
	end
end

function Ereignisse.starte()
	setze("ruhe", 0)
	Welt:SetAttribute("Turm", 0)
	task.spawn(function()
		local alt = os.clock()
		while true do
			task.wait(0.12)
			local jetzt = os.clock()
			local ok, f = pcall(Ereignisse.takt, math.min(0.5, jetzt - alt))
			if not ok then
				warn("[Wickhaven] Ereignis-Fehler:", f)
				ruhe()
			end
			alt = jetzt
		end
	end)
end

return Ereignisse
