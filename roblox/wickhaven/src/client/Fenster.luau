-- Wickhaven – Fenster-Rahmen: immer nur eins offen, großes X, scrollbarer Inhalt.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local neu, F = Bau.neu, Bau.FARBE

local Fenster = { offen = nil }
local gui, rahmen, inhalt, titel, mass = nil, nil, nil, nil, nil
local seiten = {} -- [name] = { bau = fn(inhalt), neu = fn() }

function Fenster.seite(name, zeichen, felder, bau)
	seiten[name] = { zeichen = zeichen, bau = bau }
	Zustand.auf(felder, function()
		if Fenster.offen == name and seiten[name].neu then
			seiten[name].neu()
		end
	end)
end

function Fenster.starte()
	gui = neu("ScreenGui", { Name = "WickhavenFenster", ResetOnSpawn = false, ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5, Parent = Players.LocalPlayer:WaitForChild("PlayerGui") })
	rahmen = Bau.rahmen({ Name = "Rahmen", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(680, 470), Visible = false, Active = true, Parent = gui }, {
		Bau.ecke(24),
		Bau.strich(F.warm, 3),
		Bau.rahmen({ Name = "Kopf", Size = UDim2.new(1, 0, 0, 62), BackgroundColor3 = F.flaeche }, { Bau.ecke(24) }),
	})
	titel = Bau.text({ Name = "Titel", Font = Bau.TITEL, TextSize = 30, Size = UDim2.new(1, -300, 0, 62), Position = UDim2.fromOffset(24, 0), TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 2, Parent = rahmen })
	Bau.knopf({ Name = "Zu", Text = "✕", TextSize = 28, Size = UDim2.fromOffset(50, 50), Position = UDim2.new(1, -58, 0, 6), BackgroundColor3 = F.rot, TextColor3 = F.text, ZIndex = 3, Parent = rahmen }, Fenster.schliesse)
	-- Münzen bleiben beim Einkaufen sichtbar, das Fenster verdeckt sonst die Anzeige
	local geld = Bau.text({ Name = "Geld", Font = Bau.TITEL, TextSize = 24, TextColor3 = F.warm, Size = UDim2.fromOffset(200, 62), Position = UDim2.new(1, -272, 0, 0), TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 2, Parent = rahmen })
	Zustand.auf({ "muenzen" }, function()
		geld.Text = "🪙 " .. Formeln.kurz(Zustand.daten.muenzen)
	end)
	inhalt = neu("ScrollingFrame", { Name = "Inhalt", Position = UDim2.fromOffset(14, 72), Size = UDim2.new(1, -28, 1, -84), BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 8, ScrollBarImageColor3 = F.rand, CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y, ElasticBehavior = Enum.ElasticBehavior.WhenScrollable, Parent = rahmen })
	mass = neu("UIScale", { Parent = rahmen })
	local function groesse()
		local v = workspace.CurrentCamera.ViewportSize
		mass.Scale = math.clamp(math.min(v.X / 760, (v.Y - 50) / 500), 0.5, 1.25)
	end
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(groesse)
	groesse()
end

function Fenster.schliesse()
	Fenster.offen = nil
	rahmen.Visible = false
end

function Fenster.oeffne(name)
	if Fenster.offen == name then
		Fenster.schliesse()
		return
	end
	local s = seiten[name]
	if not s then
		return
	end
	Fenster.offen = name
	titel.Text = s.zeichen .. "  " .. Texte.t(name)
	inhalt:ClearAllChildren()
	inhalt.CanvasPosition = Vector2.zero
	neu("UIListLayout", { Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = inhalt })
	s.neu = s.bau(inhalt)
	s.neu()
	rahmen.Visible = true
	rahmen.Position = UDim2.fromScale(0.5, 0.56)
	TweenService:Create(rahmen, TweenInfo.new(0.22, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Position = UDim2.fromScale(0.5, 0.5) }):Play()
end

--- Zeile mit Zeichen, Titel, Untertitel und Knopf rechts. Gibt Zeile und Knopf zurück.
function Fenster.zeile(eltern, nr, zeichen, farbe, tun, knopfBreite)
	local b = knopfBreite or 170
	local z = Bau.rahmen({ Name = "Zeile" .. nr, LayoutOrder = nr, Size = UDim2.new(1, -14, 0, 76), BackgroundColor3 = F.flaeche, Parent = eltern }, {
		Bau.ecke(16),
		Bau.rahmen({ Name = "Bild", Size = UDim2.fromOffset(56, 56), Position = UDim2.fromOffset(10, 10), BackgroundColor3 = farbe or F.tief }, { Bau.ecke(14), Bau.text({ Name = "Zeichen", Text = zeichen, TextSize = 30, Size = UDim2.fromScale(1, 1) }) }),
		neu("TextLabel", { Name = "Titel", Font = Bau.TITEL, TextScaled = true, TextColor3 = F.text, BackgroundTransparency = 1, Position = UDim2.fromOffset(78, 10), Size = UDim2.new(1, -96 - b, 0, 26), TextXAlignment = Enum.TextXAlignment.Left }, { neu("UITextSizeConstraint", { MaxTextSize = 22, MinTextSize = 10 }) }),
		neu("TextLabel", { Name = "Text", Font = Bau.TEXT, TextScaled = true, TextColor3 = F.leise, BackgroundTransparency = 1, Position = UDim2.fromOffset(78, 37), Size = UDim2.new(1, -96 - b, 0, 30), TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, TextWrapped = true }, { neu("UITextSizeConstraint", { MaxTextSize = 15, MinTextSize = 9 }) }),
	})
	local k = nil
	if tun then
		k = Bau.knopf({ Name = "Knopf", AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), Size = UDim2.fromOffset(b, 52), Text = "", TextSize = 21, Parent = z }, tun)
	end
	return z, k
end

return Fenster
