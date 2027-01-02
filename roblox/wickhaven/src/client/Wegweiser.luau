-- Wickhaven – der Pfeil, der zeigt, wohin es geht. Ohne Textwände, ohne Fenster.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local Hud = require(script.Parent.Hud)
local Fenster = require(script.Parent.Fenster)
local Lichter = require(script.Parent.Lichter)
local Netz = ReplicatedStorage.Netz

local Wegweiser = {}
local spieler = Players.LocalPlayer
local pfeil, ziel = {}, nil
local amPlatz = nil

local function zone(ort)
	if Vector2.new(ort.X, ort.Z).Magnitude < Punkte.hafenRadius + 4 then
		return 0
	end
	for nr, m in Punkte.mitte do
		if Vector2.new(ort.X - m.x, ort.Z - m.z).Magnitude < m.r + 6 then
			return nr
		end
	end
	return nil
end
Wegweiser.zone = zone

--- Der nächste Turm zum Abgeben.
local function turm(ort)
	local best, weite = nil, math.huge
	for nr, a in Punkte.abgabe do
		local d = (a.p - ort).Magnitude - a.r
		if nr <= Zustand.daten.zone and d < weite then
			best, weite = a.p, d
		end
	end
	return best
end

local function suche(ort)
	local d = Zustand.daten
	if d.einweisung == 1 then
		return Lichter.naechstes(ort)
	elseif d.einweisung == 2 or Hud.licht() >= Hud.platz() then
		return turm(ort)
	elseif d.einweisung == 3 then
		return Punkte.platz.werkstatt
	elseif d.einweisung == 4 then
		return Punkte.abgabe[1].p
	elseif d.zone < 6 then
		local preis = Formeln.zonenPreis(d.zone + 1, d.glut)
		return if d.muenzen >= preis then Punkte.tor[d.zone + 1] else nil
	end
	return if d.muenzen >= Formeln.glutPreis(d.glut) then Punkte.platz.glut else nil
end

local PLATZ_FENSTER = { werkstatt = "werkstatt", irrlichter = "irrlichter", tag = "aufgaben", glut = "schrein", markt = "markt" }

local function pruefe()
	local f = spieler.Character
	local w = f and f:FindFirstChild("HumanoidRootPart")
	if not w then
		ziel = nil
		return
	end
	local ort = w.Position
	ziel = suche(ort)
	-- Plätze im Hafen öffnen ihr Fenster einmal beim Betreten
	local hier = nil
	for name, p in Punkte.platz do
		if Vector2.new(p.X - ort.X, p.Z - ort.Z).Magnitude < 4.6 and math.abs(p.Y - ort.Y) < 8 then
			hier = name
		end
	end
	if hier ~= amPlatz then
		if hier and Fenster.offen ~= PLATZ_FENSTER[hier] then
			Fenster.oeffne(PLATZ_FENSTER[hier])
		elseif not hier and amPlatz and Fenster.offen == PLATZ_FENSTER[amPlatz] then
			Fenster.schliesse()
		end
		amPlatz = hier
	end
	-- am nächsten Tor: Knopf zum Öffnen
	local naechste = Zustand.daten.zone + 1
	local tor = Punkte.tor[naechste]
	if tor and (tor - ort).Magnitude < 16 then
		local preis = Formeln.zonenPreis(naechste, Zustand.daten.glut)
		Hud.kontext(Texte.t("oeffnen", Texte.t("zone" .. naechste), "🪙 " .. Formeln.kurz(preis)), Zustand.daten.muenzen >= preis, function()
			Netz.Aktion:FireServer("insel", naechste)
		end)
	else
		Hud.kontext(nil)
	end
end

function Wegweiser.ziel()
	return ziel
end

function Wegweiser.starte()
	local farbe = Color3.fromHex("58c98a")
	local ordner = Bau.neu("Folder", { Name = "Wegweiser", Parent = workspace })
	for i, g in { Vector3.new(0.7, 0.35, 2.4), Vector3.new(0.7, 0.35, 1.7), Vector3.new(0.7, 0.35, 1.7) } do
		pfeil[i] = Bau.neu("Part", { Size = g, Color = farbe, Material = Enum.Material.Neon, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, Transparency = 1, Parent = ordner })
	end
	task.spawn(function()
		while true do
			task.wait(0.25)
			pruefe()
		end
	end)
	RunService.Heartbeat:Connect(Wegweiser.bild)
end

function Wegweiser.bild()
	local f = spieler.Character
	local w = f and f:FindFirstChild("HumanoidRootPart")
	local sichtbar = ziel ~= nil and w ~= nil and Vector2.new(ziel.X - w.Position.X, ziel.Z - w.Position.Z).Magnitude > 7
	for _, p in pfeil do
		p.Transparency = if sichtbar then 0.1 else 1
	end
	if not sichtbar then
		return
	end
	local von = w.Position + Vector3.new(0, 4.8 + math.sin(os.clock() * 4) * 0.25, 0)
	local blick = CFrame.lookAt(von, Vector3.new(ziel.X, von.Y, ziel.Z)) * CFrame.new(0, 0, -math.abs(math.sin(os.clock() * 3)) * 0.8)
	pfeil[1].CFrame = blick
	pfeil[2].CFrame = blick * CFrame.new(-0.5, 0, -0.95) * CFrame.Angles(0, -math.rad(42), 0)
	pfeil[3].CFrame = blick * CFrame.new(0.5, 0, -0.95) * CFrame.Angles(0, math.rad(42), 0)
end

return Wegweiser
