-- Wickhaven – die Sammel-Lichter. Sie gehören nur diesem Spieler: niemand nimmt dir etwas weg.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Zustand = require(script.Parent.Zustand)
local Hud = require(script.Parent.Hud)
local Klang = require(script.Parent.Klang)
local Bau = require(script.Parent.Bau)
local Netz = ReplicatedStorage.Netz

local Lichter = {}
local spieler = Players.LocalPlayer
local SICHT = 150
local ordner = nil
local alle = {} -- { zone, nr, ort, gross, farbe, wieder, teil, flug }
local frei, freiGross = {}, {}
local stapel = {} -- [zone] = { nummern }
local vollGemeldet = 0

local function kugel(gross)
	local topf = if gross then freiGross else frei
	local k = table.remove(topf)
	if k then
		return k
	end
	k = Bau.neu("Part", { Name = if gross then "GrossesLicht" else "Licht", Shape = Enum.PartType.Ball, Size = Vector3.one * (if gross then 3.2 else 1.5), Material = Enum.Material.Neon, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false })
	if gross then
		Bau.neu("PointLight", { Range = 20, Brightness = 2, Shadows = false, Parent = k })
		-- Lichtsäule, damit man große Lichter von weitem sieht
		Bau.neu("Part", { Name = "Saeule", Size = Vector3.new(0.5, 60, 0.5), Material = Enum.Material.Neon, Transparency = 0.7, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, Parent = k })
	end
	return k
end

local function weg(l)
	if l.teil then
		l.teil.Parent = nil
		table.insert(if l.gross then freiGross else frei, l.teil)
		l.teil = nil
	end
	l.flug = nil
end

function Lichter.starte()
	ordner = Bau.neu("Folder", { Name = "Lichter", Parent = workspace })
	for zone, liste in Punkte.lichter do
		local farbe = if zone == 0 then Color3.fromHex("ffe2a0") else Punkte.mitte[zone].farbe:Lerp(Color3.new(1, 1, 1), 0.25)
		for nr, ort in liste do
			table.insert(alle, { zone = zone, nr = nr, ort = ort, farbe = farbe, wieder = 0, phase = nr * 1.7 })
		end
	end
	for zone, liste in Punkte.gross do
		for nr, ort in liste do
			table.insert(alle, { zone = zone, nr = 999 + nr, ort = ort, gross = true, farbe = Color3.fromHex("fff3b8"), wieder = 0, phase = nr })
		end
	end
	RunService.Heartbeat:Connect(Lichter.bild)
	task.spawn(function()
		while true do
			task.wait(0.15)
			Lichter.pruefe()
		end
	end)
	task.spawn(function()
		while true do
			task.wait(0.22)
			for zone, liste in stapel do
				stapel[zone] = nil
				Netz.Aktion:FireServer("sammeln", zone, liste)
			end
		end
	end)
end

local function wurzel()
	local f = spieler.Character
	return f and f:FindFirstChild("HumanoidRootPart")
end

--- Welche Lichter sind in Sicht, welche in Reichweite?
function Lichter.pruefe()
	local w = wurzel()
	if not w then
		return
	end
	local ort, jetzt = w.Position, os.clock()
	local reich = Formeln.magnet(Hud.stand())
	local platz = Hud.platz()
	for _, l in alle do
		local d = (l.ort - ort).Magnitude
		local sichtbar = l.zone <= Zustand.daten.zone and l.wieder <= jetzt and d < (if l.gross then 420 else SICHT)
		if sichtbar and not l.teil then
			l.teil = kugel(l.gross)
			l.teil.Color = l.farbe
			l.teil.CFrame = CFrame.new(l.ort)
			if l.gross then
				l.teil.Saeule.Color = l.farbe
				l.teil.Saeule.CFrame = CFrame.new(l.ort + Vector3.new(0, 31, 0))
			end
			l.teil.Parent = ordner
		elseif not sichtbar and l.teil and not l.flug then
			weg(l)
		end
		if sichtbar and l.teil and not l.flug and d <= reich then
			if Hud.licht() >= platz then
				if jetzt - vollGemeldet > 6 then
					vollGemeldet = jetzt
					Hud.melde(Texte.t("laterneVoll"), Bau.FARBE.warm)
					Klang.nein()
				end
			else
				l.flug = { von = l.teil.Position, seit = jetzt }
				l.wieder = jetzt + (if l.gross then Werte.GROSS_ZURUECK else Werte.LICHT_ZURUECK)
				Hud.voraus += 1
				Hud.tasche()
				Hud.ziel()
				stapel[l.zone] = stapel[l.zone] or {}
				table.insert(stapel[l.zone], l.nr)
			end
		end
	end
end

--- Schweben und zur Laterne fliegen.
function Lichter.bild()
	local w = wurzel()
	local jetzt = os.clock()
	local teile, lagen = {}, {}
	for _, l in alle do
		if l.teil then
			if l.flug and w then
				local f = (jetzt - l.flug.seit) / 0.24
				if f >= 1 then
					Klang.licht(l.gross)
					if l.gross then
						Hud.schwebe("✨ x" .. Werte.GROSS_WERT, Bau.FARBE.warm, true)
					end
					weg(l)
				else
					local ziel = w.Position + Vector3.new(0, 0.5, 0)
					table.insert(teile, l.teil)
					table.insert(lagen, CFrame.new(l.flug.von:Lerp(ziel, f * f) + Vector3.new(0, math.sin(f * math.pi) * 2.5, 0)))
				end
			else
				table.insert(teile, l.teil)
				table.insert(lagen, CFrame.new(l.ort + Vector3.new(0, math.sin(jetzt * 2 + l.phase) * 0.45, 0)))
			end
		end
	end
	if #teile > 0 then
		workspace:BulkMoveTo(teile, lagen, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

--- Nächstes sammelbares Licht, für den Wegweiser.
function Lichter.naechstes(ort)
	local best, weite = nil, math.huge
	local jetzt = os.clock()
	for _, l in alle do
		if not l.gross and l.zone <= Zustand.daten.zone and l.wieder <= jetzt then
			local d = (l.ort - ort).Magnitude
			if d < weite then
				best, weite = l.ort, d
			end
		end
	end
	return best
end

--- Funken fliegen beim Abgeben zur Lampe des Turms.
function Lichter.regen(von, nach, anzahl, farbe)
	for i = 1, math.min(12, anzahl) do
		task.delay(i * 0.035, function()
			local k = kugel(false)
			k.Color = farbe
			k.CFrame = CFrame.new(von)
			k.Parent = ordner
			local seit = os.clock()
			local seite = Vector3.new(math.random() - 0.5, 0, math.random() - 0.5) * 12
			while os.clock() - seit < 0.7 do
				local f = (os.clock() - seit) / 0.7
				k.CFrame = CFrame.new(von:Lerp(nach, f * f) + seite * math.sin(f * math.pi))
				RunService.Heartbeat:Wait()
			end
			k.Parent = nil
			table.insert(frei, k)
		end)
	end
end

return Lichter
