-- Wickhaven – der Lichtsammler: eine Gestalt im Umhang, in der gestohlene Lichter weiterleuchten.
-- Der Server schickt nur den Ort, gebaut und bewegt wird hier.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Klang = require(script.Parent.Klang)
local Welt = ReplicatedStorage.Welt

local Sammler = {}
local modell, teile, lage = nil, {}, nil
local zuckt = 0
local UMHANG, FALTE, TIEF = Color3.fromHex("43367c"), Color3.fromHex("5a4a9e"), Color3.fromHex("0d0a1c")

local function teil(form, groesse, farbe, stoff, versatz, art)
	local p = Bau.neu("Part", { Shape = form, Size = groesse, Color = farbe, Material = stoff, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = art == "stoff", Parent = modell })
	table.insert(teile, { p = p, v = versatz, art = art, nr = #teile, farbe = farbe })
	return p
end

local function baue()
	modell = Bau.neu("Model", { Name = "Lichtsammler" })
	teile = {}
	local steh = CFrame.Angles(0, 0, math.pi / 2)
	local ROLLE, BALL, BLOCK = Enum.PartType.Cylinder, Enum.PartType.Ball, Enum.PartType.Block
	local STOFF, LEUCHT, GLATT = Enum.Material.Fabric, Enum.Material.Neon, Enum.Material.SmoothPlastic
	local function radius(y)
		return 1.5 + 3 * ((3.4 - y) / 9.6) ^ 1.25
	end
	-- Umhang aus vielen schmalen Ringen, nach unten weiter und dunkler
	for i = 0, 15 do
		local y = 3.1 - i * 0.6
		teil(ROLLE, Vector3.new(0.64, radius(y) * 2, radius(y) * 2), UMHANG:Lerp(TIEF, i / 24), STOFF, CFrame.new(0, y, 0) * steh, "stoff")
	end
	-- Falten außen herum, vorne bleibt der Mantel offen
	for i = 0, 12 do
		local w = math.rad(38 + i * 23.7)
		for k = 0, 2 do
			local oben, unten = 3 - k * 3.1, -0.1 - k * 3.1
			local a = CFrame.Angles(0, w, 0) * Vector3.new(0, oben, -radius(oben) - 0.02)
			local b = CFrame.Angles(0, w, 0) * Vector3.new(0, unten, -radius(unten) - 0.02)
			teil(BLOCK, Vector3.new(0.5 + k * 0.22, 0.42, (a - b).Magnitude + 0.25), FALTE:Lerp(TIEF, 0.1 + k * 0.2 + (i % 2) * 0.12), STOFF, CFrame.lookAt((a + b) / 2, b, Vector3.zAxis), "falte")
		end
	end
	-- Saum in Fetzen
	for i = 0, 15 do
		local w = i / 16 * math.pi * 2
		teil(BLOCK, Vector3.new(1.75, 1.6 + (i * 7 % 5) * 0.45, 0.22), UMHANG:Lerp(TIEF, 0.55 + (i % 2) * 0.15), STOFF, CFrame.Angles(0, w, 0) * CFrame.new(0, -6.5 - (i * 7 % 5) * 0.22, -radius(-6)) * CFrame.Angles(0.16, 0, 0), "fetzen")
	end
	-- der offene Mantel: innen Nacht
	for k = 0, 2 do
		local oben, unten = 2.4 - k * 2.5, -0.1 - k * 2.5
		local a, b = Vector3.new(0, oben, -radius(oben) - 0.12), Vector3.new(0, unten, -radius(unten) - 0.12)
		teil(BLOCK, Vector3.new(1.5 + k * 0.75, 0.3, (a - b).Magnitude + 0.2), TIEF, GLATT, CFrame.lookAt((a + b) / 2, b, Vector3.zAxis), "innen")
	end
	-- Schultern und spitze, hängende Kapuze; darin ist kein Gesicht
	for _, s in { -1, 1 } do
		teil(BALL, Vector3.one * 3, UMHANG, STOFF, CFrame.new(s * 1.35, 2.7, 0), "stoff")
	end
	for _, k in { { 4.3, 4.9, 0.25 }, { 3.5, 5.95, 0.8 }, { 2.6, 6.9, 1.45 }, { 1.8, 7.55, 2.2 }, { 1.1, 7.85, 2.95 } } do
		teil(BALL, Vector3.one * k[1], UMHANG, STOFF, CFrame.new(0, k[2], k[3]), "stoff")
	end
	teil(BALL, Vector3.one * 3.4, TIEF, GLATT, CFrame.new(0, 4.75, -0.72), "kopf")
	-- Ärmel und lange Finger
	for _, s in { -1, 1 } do
		local hand = Vector3.new(s * 3, 0.9, -4.6)
		local schulter = Vector3.new(s * 2.1, 2.9, -0.4)
		-- runde Ärmel, zur Hand hin weiter, innen dunkel
		for k = 0, 4 do
			local mitte = schulter:Lerp(hand, 0.08 + k * 0.2)
			local dick = 1.25 + k * 0.24
			teil(ROLLE, Vector3.new(1.2, dick, dick), UMHANG:Lerp(TIEF, 0.05 + k * 0.07), STOFF, CFrame.lookAt(mitte, hand) * CFrame.Angles(0, math.pi / 2, 0), "arm")
		end
		teil(BALL, Vector3.one * 1.7, TIEF, GLATT, CFrame.new(schulter:Lerp(hand, 0.93)), "arm")
		for f = -1, 1 do
			local wurzel = CFrame.lookAt(hand, hand + Vector3.new(f * 0.3 - s * 0.35, -0.15, -1)) * CFrame.new(f * 0.36, 0, 0)
			teil(ROLLE, Vector3.new(1.5, 0.24, 0.24), TIEF, GLATT, wurzel * CFrame.new(0, 0, -0.9) * CFrame.Angles(0, math.pi / 2, 0), "arm")
			teil(ROLLE, Vector3.new(1.3, 0.18, 0.18), TIEF, GLATT, wurzel * CFrame.new(0, 0, -1.6) * CFrame.Angles(-0.7, 0, 0) * CFrame.new(0, 0, -0.6) * CFrame.Angles(0, math.pi / 2, 0), "arm")
		end
	end
	-- gestohlene Lichter, die in ihm weiterleuchten
	for i, f in { "ffd764", "ff9d4a", "7fe6ff", "ffe9a8", "c58bff", "ffd764", "ff8a5c", "9dffcf", "ffe9a8" } do
		local y = 2.1 - (i - 1) * 0.86
		teil(BALL, Vector3.one * (0.62 + (i % 3) * 0.24), Color3.fromHex(f), LEUCHT, CFrame.new((if i % 2 == 0 then 0.5 else -0.5) * (0.6 + i * 0.13), y, -radius(y) - 0.45), "licht")
	end
	Bau.neu("PointLight", { Range = 30, Brightness = 2, Color = Color3.fromHex("b08bff"), Shadows = false, Parent = teile[1].p })
	local schild = Bau.neu("BillboardGui", { Name = "Leben", Size = UDim2.fromOffset(190, 44), StudsOffset = Vector3.new(0, 7.5, 0), AlwaysOnTop = true, MaxDistance = 220, Parent = teile[1].p }, {
		Bau.text({ Name = "Name", Text = Texte.t("sammlerName"), Font = Bau.TITEL, TextSize = 18, Size = UDim2.new(1, 0, 0, 22), TextStrokeTransparency = 0.3 }),
		Bau.rahmen({ Name = "Rinne", Position = UDim2.fromOffset(0, 24), Size = UDim2.new(1, 0, 0, 14), BackgroundColor3 = TIEF }, { Bau.ecke(7), Bau.rahmen({ Name = "Balken", Size = UDim2.fromScale(1, 1), BackgroundColor3 = Bau.FARBE.rot }, { Bau.ecke(7) }) }),
	})
	Sammler.schild = schild
	modell.Parent = workspace
end

local function raeume()
	if modell then
		modell:Destroy()
	end
	modell, teile, lage, Sammler.schild = nil, {}, nil, nil
end

local function phase()
	local p = Welt:GetAttribute("Phase")
	if p == "sammler" and not modell then
		baue()
		Klang.griff()
	elseif p ~= "sammler" and modell then
		raeume()
	end
end

function Sammler.starte()
	Welt:GetAttributeChangedSignal("Phase"):Connect(phase)
	phase()
	RunService.Heartbeat:Connect(Sammler.bild)
end

function Sammler.bild(dt)
	if not modell then
		return
	end
	local ort = Welt:GetAttribute("SammlerOrt")
	if not ort then
		return
	end
	local zeit = os.clock()
	local blind = Welt:GetAttribute("Geblendet") == true
	-- schaut in die Richtung, in die er schwebt
	local alt = lage or CFrame.new(ort)
	local weg = ort - alt.Position
	local flach = Vector3.new(weg.X, 0, weg.Z)
	local blick = if flach.Magnitude > 0.4 then CFrame.lookAt(Vector3.zero, flach) else alt.Rotation
	local soll = CFrame.new(alt.Position:Lerp(ort, math.min(1, dt * 7))) * alt.Rotation:Lerp(blick, math.min(1, dt * 4))
	lage = soll
	local wankt = if blind then math.sin(zeit * 30) * 0.18 else math.sin(zeit * 1.6) * 0.06
	local basis = soll * CFrame.new(0, math.sin(zeit * 2) * 0.7, 0) * CFrame.Angles(wankt, if blind then math.sin(zeit * 9) * 0.5 else 0, wankt * 0.6)
	zuckt = math.max(0, zuckt - dt * 3)
	local bewegt, lagen = {}, {}
	for _, t in teile do
		local v = t.v
		if t.art == "fetzen" then
			v *= CFrame.Angles(math.sin(zeit * 3 + t.nr) * 0.18, 0, math.sin(zeit * 2.2 + t.nr) * 0.08)
		elseif t.art == "licht" then
			v += Vector3.new(math.sin(zeit * 1.7 + t.nr) * 0.3, math.cos(zeit * 1.3 + t.nr) * 0.3, 0)
		elseif t.art == "arm" then
			v = CFrame.Angles(math.sin(zeit * 2.4) * 0.15 + (if blind then 0.7 else 0), 0, 0) * v
		end
		if zuckt > 0 or t.hell then
			t.p.Color = t.farbe:Lerp(Color3.new(1, 1, 1), zuckt)
			t.hell = zuckt > 0
		end
		table.insert(bewegt, t.p)
		table.insert(lagen, basis * v)
	end
	workspace:BulkMoveTo(bewegt, lagen, Enum.BulkMoveMode.FireCFrameChanged)
	local m = Welt:GetAttribute("SammlerMax") or 1
	Sammler.schild.Rinne.Balken.Size = UDim2.fromScale(math.clamp((Welt:GetAttribute("SammlerLeben") or 0) / m, 0, 1), 1)
end

function Sammler.treffer()
	zuckt = 1
end

function Sammler.ort()
	return lage and lage.Position
end

--- Lichtblitz um einen Spieler.
function Sammler.blitz(userId)
	local s = Players:GetPlayerByUserId(userId)
	local w = s and s.Character and s.Character:FindFirstChild("HumanoidRootPart")
	if not w or (w.Position - workspace.CurrentCamera.CFrame.Position).Magnitude > 180 then
		return
	end
	local k = Bau.neu("Part", { Shape = Enum.PartType.Ball, Size = Vector3.one * 3, Color = Color3.fromHex("fff1c2"), Material = Enum.Material.Neon, Transparency = 0.35, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, CFrame = CFrame.new(w.Position), Parent = workspace }, {
		Bau.neu("PointLight", { Range = 40, Brightness = 6, Color = Color3.fromHex("ffe2a0"), Shadows = false }),
	})
	TweenService:Create(k, TweenInfo.new(0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = Vector3.one * 46, Transparency = 1 }):Play()
	Klang.blitz()
	task.delay(0.4, function()
		k:Destroy()
	end)
end

return Sammler
