-- Wickhaven – Bausteine für die Oberfläche: Farben, Rahmen, Knöpfe, Tipp-Gefühl.
local TweenService = game:GetService("TweenService")
local Klang = require(script.Parent.Klang)

local Bau = {}
Bau.FARBE = {
	nacht = Color3.fromHex("241d3d"), tief = Color3.fromHex("18132b"), flaeche = Color3.fromHex("342a55"), rand = Color3.fromHex("5b4b8c"),
	text = Color3.fromHex("fff4de"), leise = Color3.fromHex("b9aed8"), warm = Color3.fromHex("ffc46b"), gruen = Color3.fromHex("58c98a"),
	rot = Color3.fromHex("f0695f"), blau = Color3.fromHex("58a8f0"), grau = Color3.fromHex("5a5276"), dunkel = Color3.fromHex("2a1c0c"),
}
Bau.TITEL = Enum.Font.FredokaOne
Bau.TEXT = Enum.Font.GothamMedium

--- Instanz mit Eigenschaften und Kindern; Parent wird zuletzt gesetzt.
function Bau.neu(klasse, eig, kinder)
	local o = Instance.new(klasse)
	local eltern = nil
	for k, v in eig or {} do
		if k == "Parent" then
			eltern = v
		else
			o[k] = v
		end
	end
	for _, c in kinder or {} do
		c.Parent = o
	end
	if eltern then
		o.Parent = eltern
	end
	return o
end
local neu = Bau.neu

function Bau.ecke(r)
	return neu("UICorner", { CornerRadius = UDim.new(0, r or 12) })
end
function Bau.strich(farbe, dicke)
	return neu("UIStroke", { Color = farbe or Bau.FARBE.rand, Thickness = dicke or 2, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
end
function Bau.innen(x, y)
	return neu("UIPadding", { PaddingLeft = UDim.new(0, x), PaddingRight = UDim.new(0, x), PaddingTop = UDim.new(0, y or x), PaddingBottom = UDim.new(0, y or x) })
end

function Bau.rahmen(eig, kinder)
	eig.BorderSizePixel = 0
	eig.BackgroundColor3 = eig.BackgroundColor3 or Bau.FARBE.nacht
	return neu("Frame", eig, kinder)
end

function Bau.text(eig)
	eig.BackgroundTransparency = eig.BackgroundTransparency or 1
	eig.BorderSizePixel = 0
	eig.Font = eig.Font or Bau.TEXT
	eig.TextColor3 = eig.TextColor3 or Bau.FARBE.text
	eig.TextSize = eig.TextSize or 18
	eig.AutoLocalize = false
	return neu("TextLabel", eig)
end

--- Gedrückt-Gefühl: kurz kleiner, federnd zurück.
function Bau.druck(knopf, fn)
	local mass = neu("UIScale", { Parent = knopf })
	knopf.Activated:Connect(function()
		mass.Scale = 0.92
		TweenService:Create(mass, TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
		Klang.klick()
		fn()
	end)
	return knopf
end

function Bau.knopf(eig, fn)
	local farbe = eig.BackgroundColor3 or Bau.FARBE.warm
	eig.BackgroundColor3 = farbe
	eig.BorderSizePixel = 0
	eig.AutoButtonColor = true
	eig.Font = eig.Font or Bau.TITEL
	eig.TextSize = eig.TextSize or 20
	eig.TextColor3 = eig.TextColor3 or Bau.FARBE.dunkel
	eig.AutoLocalize = false
	eig.TextScaled = true -- lange Wörter schrumpfen, statt abgeschnitten zu werden
	local k = neu("TextButton", eig, { Bau.ecke(12), Bau.innen(8, 4), neu("UITextSizeConstraint", { MaxTextSize = eig.TextSize, MinTextSize = 9 }) })
	return Bau.druck(k, fn)
end

--- Zustand eines Knopfs: Farbe und Text auf einmal.
function Bau.zeige(knopf, text, farbe, schrift)
	knopf.Text = text
	knopf.BackgroundColor3 = farbe
	knopf.TextColor3 = schrift or Bau.FARBE.dunkel
end

function Bau.puls(ziel, staerke)
	local mass = ziel:FindFirstChildOfClass("UIScale") or neu("UIScale", { Parent = ziel })
	mass.Scale = staerke or 1.15
	TweenService:Create(mass, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

function Bau.zeit(sekunden)
	local s = math.max(0, math.ceil(sekunden))
	return string.format("%d:%02d", s // 60, s % 60)
end

return Bau
