-- Wickhaven – macht die Karte lebendig: Tore, Schilder, Mühle, Ringe, Leuchtfeuer und Stimmung.
local CollectionService = game:GetService("CollectionService")
local HttpService = game:GetService("HttpService")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local Welt = ReplicatedStorage.Welt

local Umgebung = {}

--- Ruft fn für jedes Teil mit der Marke auf, auch wenn es erst später geladen wird.
local function marke(name, fn)
	CollectionService:GetInstanceAddedSignal(name):Connect(fn)
	for _, t in CollectionService:GetTagged(name) do
		task.spawn(fn, t)
	end
end

---------------------------------------------------------------- Tore
local function tor(t)
	local zone = tonumber(string.match(t.Name, "%d+"))
	if not zone then
		return
	end
	local offen = zone <= Zustand.daten.zone
	t.CanCollide = not offen
	TweenService:Create(t, TweenInfo.new(0.5), { Transparency = if offen then 1 else 0.55 }):Play()
end

---------------------------------------------------------------- Schilder
local schilder = {}
local function schildText(name)
	local zone = tonumber(string.match(name, "^zone(%d)$"))
	if zone then
		local preis = Formeln.zonenPreis(zone, Zustand.daten.glut)
		return Texte.t(name) .. (if zone <= Zustand.daten.zone then "" else "\n🔒 " .. Formeln.kurz(preis or 0))
	end
	return Texte.t(name)
end

local function schild(t)
	if t:FindFirstChild("Anzeige") then
		return
	end
	local g = Bau.neu("SurfaceGui", { Name = "Anzeige", Face = Enum.NormalId.Front, SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud, PixelsPerStud = 40, LightInfluence = 0, MaxDistance = 320, Parent = t })
	if t.Name == "Ehrentafel" then
		Bau.text({ Name = "Kopf", Text = "🏆 " .. Texte.t("ehrentafel"), Font = Bau.TITEL, TextSize = 52, TextColor3 = Bau.FARBE.warm, Size = UDim2.new(1, 0, 0, 84), Parent = g })
		Bau.text({ Name = "Liste", Text = "…", Font = Bau.TITEL, TextSize = 34, TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, Size = UDim2.new(0.58, -30, 1, -100), Position = UDim2.fromOffset(30, 92), TextTruncate = Enum.TextTruncate.AtEnd, Parent = g })
		Bau.text({ Name = "Werte", Text = "", Font = Bau.TITEL, TextSize = 34, TextColor3 = Bau.FARBE.warm, TextXAlignment = Enum.TextXAlignment.Right, TextYAlignment = Enum.TextYAlignment.Top, Size = UDim2.new(0.42, -30, 1, -100), Position = UDim2.new(0.58, 0, 0, 92), Parent = g })
		Umgebung.tafel = g
		Umgebung.rang()
		return
	end
	local l = Bau.neu("TextLabel", { Name = "Wort", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Font = Bau.TITEL, TextScaled = true, TextColor3 = Bau.FARBE.text, Text = schildText(t.Name), Parent = g }, { Bau.innen(14, 8) })
	schilder[t] = l
	t.Destroying:Connect(function()
		schilder[t] = nil
	end)
end

function Umgebung.rang()
	local g, text = Umgebung.tafel, Welt:GetAttribute("Rang")
	if not g or not g.Parent or not text then
		return
	end
	local ok, liste = pcall(function()
		return HttpService:JSONDecode(text)
	end)
	if not ok then
		return
	end
	local namen, werte = {}, {}
	for i, e in liste do
		if i > 10 then
			break
		end
		table.insert(namen, i .. ".  " .. tostring(e.n))
		table.insert(werte, Formeln.kurz(tonumber(e.w) or 0))
	end
	g.Liste.Text = table.concat(namen, "\n")
	g.Werte.Text = table.concat(werte, "\n")
end

---------------------------------------------------------------- Drehen und Schweben
local dreher, schweber = {}, {}
local function dreht(t)
	local e = { t = t, cf = t.CFrame }
	if t.Name == "Fluegel" then
		e.mitte = Punkte.dreh.muehle
		e.achse = (Punkte.dreh.muehleVorn - Punkte.dreh.muehle).Unit
		e.tempo = 0.5
	else
		e.mitte = Punkte.dreh.ringe
		e.achse = if t.Name == "RingA" then Vector3.yAxis elseif t.Name == "RingB" then Vector3.new(0.6, 0.8, 0) else Vector3.new(0, 0.7, 0.7)
		e.tempo = if t.Name == "RingA" then 0.25 elseif t.Name == "RingB" then -0.4 else 0.55
	end
	e.rel = CFrame.new(e.mitte):Inverse() * e.cf
	dreher[t] = e
end
local function schwebt(t)
	schweber[t] = { t = t, cf = t.CFrame, phase = (t.Position.X + t.Position.Y) % 6 }
end

---------------------------------------------------------------- Strahl des großen Leuchtturms
local strahlen = {}
local function strahl()
	for i = 1, 2 do
		strahlen[i] = Bau.neu("Part", { Name = "Strahl", Size = Vector3.new(3, 3, 10), Color = Color3.fromHex("ffe2a0"), Material = Enum.Material.Neon, Transparency = 0.8, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, Parent = workspace })
	end
end

---------------------------------------------------------------- Stimmung
local grund = nil
local STIMMUNG = {
	ruhe = {},
	hell = { uhr = 16.9, hellig = 2.9, umgebung = Color3.fromHex("9a8aa8"), aussen = Color3.fromHex("c9a9a0"), luft = Color3.fromHex("ffcf9a"), dichte = 0.26, farbe = 0.35 },
	warnung = { uhr = 18.9, hellig = 1.2, umgebung = Color3.fromHex("4f4678"), aussen = Color3.fromHex("5b4f88"), luft = Color3.fromHex("5a4a8c"), dichte = 0.36, farbe = 0 },
	sammler = { uhr = 19.4, hellig = 0.8, umgebung = Color3.fromHex("443b70"), aussen = Color3.fromHex("4d4480"), luft = Color3.fromHex("43366f"), dichte = 0.4, farbe = -0.1 },
}
local function stimmung()
	local luft, farbe = Lighting:FindFirstChildOfClass("Atmosphere"), Lighting:FindFirstChildOfClass("ColorCorrectionEffect")
	if not grund then
		grund = { uhr = Lighting.ClockTime, hellig = Lighting.Brightness, umgebung = Lighting.Ambient, aussen = Lighting.OutdoorAmbient, luft = luft and luft.Color, dichte = luft and luft.Density, farbe = farbe and farbe.Saturation }
	end
	local s = STIMMUNG[Welt:GetAttribute("Phase") or "ruhe"] or {}
	local dauer = TweenInfo.new(3, Enum.EasingStyle.Sine)
	TweenService:Create(Lighting, dauer, { ClockTime = s.uhr or grund.uhr, Brightness = s.hellig or grund.hellig, Ambient = s.umgebung or grund.umgebung, OutdoorAmbient = s.aussen or grund.aussen }):Play()
	if luft then
		TweenService:Create(luft, dauer, { Color = s.luft or grund.luft, Density = s.dichte or grund.dichte }):Play()
	end
	if farbe then
		TweenService:Create(farbe, dauer, { Saturation = s.farbe or grund.farbe }):Play()
	end
end

function Umgebung.starte()
	marke("Tor", tor)
	marke("Schild", schild)
	marke("Dreh", dreht)
	marke("Schweben", schwebt)
	for _, name in { "Dreh", "Schweben" } do
		CollectionService:GetInstanceRemovedSignal(name):Connect(function(t)
			dreher[t], schweber[t] = nil, nil
		end)
	end
	strahl()
	Zustand.auf({ "zone", "glut" }, function()
		for _, t in CollectionService:GetTagged("Tor") do
			tor(t)
		end
		for t, l in schilder do
			l.Text = schildText(t.Name)
		end
	end)
	Welt:GetAttributeChangedSignal("Rang"):Connect(Umgebung.rang)
	Welt:GetAttributeChangedSignal("Phase"):Connect(stimmung)
	stimmung()
	RunService.Heartbeat:Connect(Umgebung.bild)
end

local winkel = 0
function Umgebung.bild(dt)
	local zeit = os.clock()
	local kamera = workspace.CurrentCamera.CFrame.Position
	local teile, lagen = {}, {}
	for t, e in dreher do
		if (e.mitte - kamera).Magnitude < 400 then
			table.insert(teile, t)
			table.insert(lagen, CFrame.new(e.mitte) * CFrame.fromAxisAngle(e.achse, zeit * e.tempo) * e.rel)
		end
	end
	for t, e in schweber do
		if (e.cf.Position - kamera).Magnitude < 260 then
			table.insert(teile, t)
			table.insert(lagen, e.cf + Vector3.new(0, math.sin(zeit * 1.5 + e.phase) * 0.5, 0))
		end
	end
	-- Strahl: je voller der Turm, desto länger und heller
	local phase = Welt:GetAttribute("Phase")
	local voll = if phase == "hell" then 1 elseif phase == "sammler" or phase == "warnung" then 0 else Welt:GetAttribute("Turm") or 0
	winkel += dt * (if phase == "hell" then 1.3 else 0.35)
	for i, s in strahlen do
		local an = voll > 0.03 and (i == 1 or phase == "hell")
		s.Transparency = if an then 0.9 - voll * 0.2 else 1
		local lang = 40 + voll * 220
		if an then
			s.Size = Vector3.new(3 + voll * 3, 3 + voll * 3, lang)
			table.insert(teile, s)
			table.insert(lagen, CFrame.new(Punkte.herz) * CFrame.Angles(0, winkel + (i - 1) * math.pi, 0) * CFrame.new(0, 0, -lang / 2 - 5))
		end
	end
	if #teile > 0 then
		workspace:BulkMoveTo(teile, lagen, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

return Umgebung
