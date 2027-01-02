-- Wickhaven – Anzeige im Spiel: Münzen, Laterne, Ziel, Turm, Knöpfe, Meldungen.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local Klang = require(script.Parent.Klang)
local Welt = ReplicatedStorage.Welt
local neu, F, t = Bau.neu, Bau.FARBE, Texte.t

local Hud = { voraus = 0 }
local gui, mass, teile = nil, nil, {}
local spieler = Players.LocalPlayer

function Hud.stand()
	local d = Zustand.daten
	return { muenzen = d.muenzen, gesamt = d.gesamt, glut = d.glut, zone = d.zone, stufen = d.stufen, irrlichter = d.irrlichter, aktiv = d.aktiv, pass = d.pass }
end

local function symbolKnopf(nr, zeichen, name, fn)
	local spalte, zeile = (nr - 1) % 2, (nr - 1) // 2
	local k = neu("TextButton", {
		Name = name, Size = UDim2.fromOffset(66, 66), Position = UDim2.fromOffset(12 + spalte * 76, 78 + zeile * 84), BackgroundColor3 = F.nacht, BackgroundTransparency = 0.1,
		Text = "", AutoButtonColor = true, BorderSizePixel = 0, Parent = teile.links,
	}, {
		Bau.ecke(18), Bau.strich(F.rand, 2),
		Bau.text({ Name = "Zeichen", Text = zeichen, TextSize = 32, Size = UDim2.new(1, 0, 1, -14), Position = UDim2.fromOffset(0, 0) }),
		Bau.text({ Name = "Wort", Text = t(name), Font = Bau.TITEL, TextSize = 12, Size = UDim2.new(1, 4, 0, 14), Position = UDim2.new(0, -2, 1, -17), TextColor3 = F.leise }),
		Bau.rahmen({ Name = "Punkt", Size = UDim2.fromOffset(18, 18), Position = UDim2.new(1, -12, 0, -6), BackgroundColor3 = F.rot, Visible = false }, { Bau.ecke(9) }),
	})
	Bau.druck(k, fn)
	return k
end

function Hud.starte(oeffne, blitz)
	gui = neu("ScreenGui", { Name = "WickhavenHud", ResetOnSpawn = false, ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 1, Parent = spieler:WaitForChild("PlayerGui") })
	local flaeche = neu("Frame", { Name = "Flaeche", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Parent = gui })
	mass = neu("UIScale", { Parent = flaeche })
	teile.flaeche = flaeche
	teile.links = neu("Frame", { Name = "Links", Size = UDim2.fromOffset(180, 340), BackgroundTransparency = 1, Parent = flaeche })

	-- Münzen und Ziel oben in der Mitte
	teile.muenzen = Bau.rahmen({ Name = "Muenzen", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 6), Size = UDim2.fromOffset(230, 46), BackgroundTransparency = 0.08, Parent = flaeche }, {
		Bau.ecke(23), Bau.strich(F.warm, 2),
		Bau.text({ Name = "Zeichen", Text = "🪙", TextSize = 26, Size = UDim2.fromOffset(44, 46), Position = UDim2.fromOffset(8, 0) }),
		Bau.text({ Name = "Zahl", Text = "0", Font = Bau.TITEL, TextSize = 28, Size = UDim2.new(1, -60, 1, 0), Position = UDim2.fromOffset(48, 0), TextXAlignment = Enum.TextXAlignment.Left }),
		Bau.text({ Name = "Mehr", Text = "", Font = Bau.TITEL, TextSize = 14, Size = UDim2.new(1, -16, 1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = F.gruen }),
	})
	teile.ziel = neu("TextButton", { Name = "Ziel", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 58), Size = UDim2.fromOffset(400, 32), BackgroundColor3 = F.tief, BackgroundTransparency = 0.15, Text = "", BorderSizePixel = 0, AutoButtonColor = false, ClipsDescendants = true, Parent = flaeche }, {
		Bau.ecke(16),
		Bau.rahmen({ Name = "Balken", Size = UDim2.fromScale(0, 1), BackgroundColor3 = F.gruen, BackgroundTransparency = 0.35 }, { Bau.ecke(16) }),
		neu("TextLabel", { Name = "Wort", Size = UDim2.new(1, -20, 1, -8), Position = UDim2.fromOffset(10, 4), BackgroundTransparency = 1, Font = Bau.TITEL, TextScaled = true, TextColor3 = F.text, Text = "", ZIndex = 2 }),
	})
	-- Ereignis-Band
	teile.band = Bau.rahmen({ Name = "Band", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 96), Size = UDim2.fromOffset(470, 30), BackgroundTransparency = 0.1, Parent = flaeche }, {
		Bau.ecke(15),
		Bau.rahmen({ Name = "Balken", Size = UDim2.fromScale(0, 1), BackgroundColor3 = F.warm, BackgroundTransparency = 0.25 }, { Bau.ecke(15) }),
		neu("TextLabel", { Name = "Wort", Size = UDim2.new(1, -20, 1, -8), Position = UDim2.fromOffset(10, 4), BackgroundTransparency = 1, Font = Bau.TITEL, TextScaled = true, TextColor3 = F.text, Text = "", ZIndex = 2 }),
	})
	-- Laterne unten in der Mitte
	teile.tasche = Bau.rahmen({ Name = "Tasche", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -12), Size = UDim2.fromOffset(310, 40), BackgroundTransparency = 0.08, Parent = flaeche }, {
		Bau.ecke(20), Bau.strich(F.rand, 2),
		Bau.text({ Name = "Zeichen", Text = "🏮", TextSize = 24, Size = UDim2.fromOffset(40, 40), Position = UDim2.fromOffset(6, 0) }),
		Bau.rahmen({ Name = "Rinne", Position = UDim2.fromOffset(48, 9), Size = UDim2.new(1, -62, 0, 22), BackgroundColor3 = F.tief }, {
			Bau.ecke(11),
			Bau.rahmen({ Name = "Balken", Size = UDim2.fromScale(0, 1), BackgroundColor3 = F.warm }, { Bau.ecke(11) }),
			Bau.text({ Name = "Zahl", Text = "0 / 12", Font = Bau.TITEL, TextSize = 17, Size = UDim2.fromScale(1, 1), ZIndex = 2 }),
		}),
	})
	-- Knopf, der nur an einem Tor erscheint
	teile.kontext = Bau.knopf({ Name = "Kontext", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -64), Size = UDim2.fromOffset(330, 54), BackgroundColor3 = F.gruen, Text = "", TextSize = 24, Visible = false, Parent = flaeche }, function()
		if teile.kontextTun then
			teile.kontextTun()
		end
	end)
	-- Laternenblitz rechts über dem Sprungknopf
	teile.blitz = neu("TextButton", { Name = "Blitz", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -22, 1, -196), Size = UDim2.fromOffset(88, 88), BackgroundColor3 = F.warm, Text = "", BorderSizePixel = 0, Parent = flaeche }, {
		Bau.ecke(44), Bau.strich(F.text, 3), Bau.text({ Name = "Zeichen", Text = "🔦", TextSize = 42, Size = UDim2.fromScale(1, 1) }),
		Bau.text({ Name = "Warte", Text = "", Font = Bau.TITEL, TextSize = 34, TextColor3 = F.dunkel, Size = UDim2.fromScale(1, 1), ZIndex = 3 }),
	})
	Bau.druck(teile.blitz, blitz)
	teile.meldungen = neu("Frame", { Name = "Meldungen", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 134), Size = UDim2.fromOffset(480, 150), BackgroundTransparency = 1, Parent = flaeche }, { neu("UIListLayout", { Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }) })

	local knoepfe = { { "⬆️", "werkstatt" }, { "✨", "irrlichter" }, { "🧭", "reise" }, { "📜", "aufgaben" }, { "🛒", "markt" }, { "⚙️", "einstellungen" } }
	for i, k in knoepfe do
		teile[k[2]] = symbolKnopf(i, k[1], k[2], function()
			oeffne(k[2])
		end)
	end
	teile.einstellungen.Wort.Text = t("laterne")

	local kamera = workspace.CurrentCamera
	local function groesse()
		local v = workspace.CurrentCamera.ViewportSize
		mass.Scale = math.clamp(math.min(v.X / 1120, v.Y / 600), 0.58, 1.2)
		flaeche.Size = UDim2.fromScale(1 / mass.Scale, 1 / mass.Scale)
	end
	kamera:GetPropertyChangedSignal("ViewportSize"):Connect(groesse)
	groesse()

	Zustand.auf({ "muenzen" }, Hud.muenzen)
	Zustand.auf({ "licht", "stufen", "pass" }, function()
		Hud.voraus = 0
		Hud.tasche()
	end)
	Zustand.auf({ "muenzen", "licht", "zone", "glut", "einweisung" }, Hud.ziel)
	Zustand.auf({ "schub", "freunde" }, Hud.mehr)
	Zustand.auf({ "tag", "aufgaben", "muenzen", "stufen" }, Hud.punkte)
	RunService.Heartbeat:Connect(Hud.bild)
end

---------------------------------------------------------------- Münzen zählen hoch
local gezeigt = 0
function Hud.muenzen(d)
	if d.muenzen > gezeigt then
		Bau.puls(teile.muenzen, 1.08)
	end
end

function Hud.platz()
	return Formeln.platz(Hud.stand())
end

function Hud.licht()
	return math.min(Hud.platz(), Zustand.daten.licht + Hud.voraus)
end

function Hud.tasche()
	local platz, licht = Hud.platz(), Hud.licht()
	local voll = licht >= platz
	teile.tasche.Rinne.Zahl.Text = licht .. " / " .. platz
	teile.tasche.Rinne.Balken.BackgroundColor3 = if voll then F.rot else F.warm
	TweenService:Create(teile.tasche.Rinne.Balken, TweenInfo.new(0.15), { Size = UDim2.fromScale(math.clamp(licht / platz, 0, 1), 1) }):Play()
end

function Hud.ziel()
	local d = Zustand.daten
	local wort, anteil = "", 0
	if d.einweisung == 1 then
		wort, anteil = t("ziel1", math.min(8, Hud.licht())), Hud.licht() / 8
	elseif d.einweisung == 2 then
		wort = t("ziel2")
	elseif d.einweisung == 3 then
		wort = t("ziel3")
	elseif d.einweisung == 4 then
		wort = t("ziel4")
	elseif Hud.licht() >= Hud.platz() then
		wort = t("laterneVoll")
	elseif d.zone < 6 then
		local preis = Formeln.zonenPreis(d.zone + 1, d.glut)
		anteil = d.muenzen / preis
		wort = if anteil >= 1 then t("zielInselJa", t("zone" .. d.zone + 1)) else t("zielInsel", t("zone" .. d.zone + 1), Formeln.kurz(d.muenzen), Formeln.kurz(preis))
	else
		local preis = Formeln.glutPreis(d.glut)
		anteil = d.muenzen / preis
		wort = if anteil >= 1 then t("zielGlutJa") else t("zielGlut", Formeln.kurz(d.muenzen), Formeln.kurz(preis))
	end
	teile.ziel.Wort.Text = wort
	teile.ziel.Balken.Size = UDim2.fromScale(math.clamp(anteil, 0, 1), 1)
end

local schubBis = 0
function Hud.mehr()
	schubBis = os.clock() + Zustand.daten.schub
end

--- Rote Punkte: Hier gibt es etwas zu holen.
function Hud.punkte()
	local d = Zustand.daten
	local offen = d.tag.frei
	for _, a in d.aufgaben.liste do
		if a.stand >= a.ziel and not a.geholt then
			offen = true
		end
	end
	teile.aufgaben.Punkt.Visible = offen
	local kauf = false
	for _, art in Werte.REIHENFOLGE do
		local p = Formeln.stufenPreis(art, d.stufen[art])
		if p and d.muenzen >= p then
			kauf = true
		end
	end
	teile.werkstatt.Punkt.Visible = kauf
end

---------------------------------------------------------------- Meldungen
local nummer = 0
function Hud.melde(text, farbe)
	nummer += 1
	local alte = {}
	for _, c in teile.meldungen:GetChildren() do
		if c:IsA("TextLabel") then
			table.insert(alte, c)
		end
	end
	if #alte >= 3 then
		alte[1]:Destroy()
	end
	local l = neu("TextLabel", { Size = UDim2.fromOffset(460, 34), LayoutOrder = nummer, BackgroundColor3 = F.tief, BackgroundTransparency = 0.15, BorderSizePixel = 0, Font = Bau.TITEL, TextScaled = true, TextColor3 = farbe or F.text, Text = text, Parent = teile.meldungen }, { Bau.ecke(17), Bau.innen(14, 6) })
	Bau.puls(l, 1.2)
	task.delay(3.2, function()
		if l.Parent then
			TweenService:Create(l, TweenInfo.new(0.4), { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
			task.wait(0.45)
			l:Destroy()
		end
	end)
end

--- Zahl, die über der Laterne aufsteigt.
function Hud.schwebe(text, farbe, gross)
	local l = neu("TextLabel", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, math.random(-60, 60), 0.62, 0), Size = UDim2.fromOffset(360, if gross then 60 else 40), BackgroundTransparency = 1, Font = Bau.TITEL, TextScaled = true, TextColor3 = farbe or F.warm, TextStrokeTransparency = 0.4, Text = text, Parent = teile.flaeche })
	Bau.puls(l, 0.5)
	TweenService:Create(l, TweenInfo.new(1.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Position = UDim2.new(0.5, 0, 0.42, 0) }):Play()
	task.delay(0.7, function()
		TweenService:Create(l, TweenInfo.new(0.4), { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
		task.wait(0.45)
		l:Destroy()
	end)
end

function Hud.kontext(text, kann, tun)
	teile.kontext.Visible = text ~= nil
	teile.kontextTun = tun
	if text then
		Bau.zeige(teile.kontext, text, if kann then F.gruen else F.grau, if kann then F.dunkel else F.text)
	end
end

local blitzBis = 0
function Hud.blitzLaeuft()
	return blitzBis > os.clock()
end
function Hud.blitzStart()
	blitzBis = os.clock() + Werte.BLITZ.abstand
end

--- Für den Wegweiser: Steht das Band gerade auf „Sammler“?
local phaseAlt = nil
function Hud.bild(dt)
	-- Münzen laufen weich auf den neuen Wert
	local soll = Zustand.daten.muenzen
	if gezeigt ~= soll then
		local weg = soll - gezeigt
		gezeigt = if math.abs(weg) < 1 or weg < 0 then soll else gezeigt + math.max(1, weg * math.min(1, dt * 9))
		teile.muenzen.Zahl.Text = Formeln.kurz(gezeigt)
	end
	local rest = blitzBis - os.clock()
	teile.blitz.Warte.Text = if rest > 0 then tostring(math.ceil(rest)) else ""
	teile.blitz.BackgroundColor3 = if rest > 0 then F.grau else F.warm
	local schub, freunde = schubBis - os.clock(), math.min(Werte.FREUND_HOECHST, Zustand.daten.freunde * Werte.FREUND_BONUS)
	teile.muenzen.Mehr.Text = if schub > 0 then t("schub", Bau.zeit(schub)) elseif freunde > 0 then "👥 +" .. math.floor(freunde * 100 + 0.5) .. " %" else ""

	local phase = Welt:GetAttribute("Phase") or "ruhe"
	local uebrig = (Welt:GetAttribute("Endet") or 0) - workspace:GetServerTimeNow()
	local band = teile.band
	if phase == "ruhe" then
		local turm = Welt:GetAttribute("Turm") or 0
		band.Wort.Text = t("turm", math.floor(turm * 100))
		band.Balken.Size = UDim2.fromScale(turm, 1)
		band.Balken.BackgroundColor3 = F.warm
	elseif phase == "hell" then
		band.Wort.Text = t("hell", Bau.zeit(uebrig))
		band.Balken.Size = UDim2.fromScale(math.clamp(uebrig / Werte.HELL_DAUER, 0, 1), 1)
		band.Balken.BackgroundColor3 = F.warm
	elseif phase == "warnung" then
		band.Wort.Text = t("warnung", Bau.zeit(uebrig))
		band.Balken.Size = UDim2.fromScale(1, 1)
		band.Balken.BackgroundColor3 = F.rot
	else
		local m = Welt:GetAttribute("SammlerMax") or 1
		band.Wort.Text = t("sammler", Bau.zeit(uebrig))
		band.Balken.Size = UDim2.fromScale(math.clamp((Welt:GetAttribute("SammlerLeben") or 0) / m, 0, 1), 1)
		band.Balken.BackgroundColor3 = F.rot
	end
	if phase ~= phaseAlt then
		if phaseAlt then
			Bau.puls(band, 1.25)
			if phase == "hell" then
				Klang.jubel()
			elseif phase == "warnung" then
				Klang.warnung()
			end
		end
		phaseAlt = phase
	end
end

function Hud.sichtbar(an)
	teile.links.Visible = an
	teile.blitz.Visible = an
	teile.tasche.Visible = an
end

return Hud
