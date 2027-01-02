-- Wickhaven – Fenster-Inhalte Teil 1: Werkstatt, Irrlichter, Glutschrein.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local Fenster = require(script.Parent.Fenster)
local Hud = require(script.Parent.Hud)
local Netz = ReplicatedStorage.Netz
local neu, F, t, kurz = Bau.neu, Bau.FARBE, Texte.t, Formeln.kurz

local function tu(...)
	Netz.Aktion:FireServer(...)
end

---------------------------------------------------------------- Werkstatt
local ZEICHEN = { laterne = { "🏮", "b5533f" }, kraft = { "✨", "d9a84e" }, tempo = { "👟", "3f8890" }, magnet = { "🧲", "7a5bb5" } }
local menge = 1

local function wirkung(art, stufe)
	local s = Hud.stand()
	s.stufen = table.clone(s.stufen)
	s.stufen[art] = stufe
	if art == "laterne" then
		return Formeln.platz(s)
	elseif art == "kraft" then
		return kurz(Formeln.kraft(stufe) * 10) -- mit einer Nachkommastelle
	elseif art == "tempo" then
		return string.format("%.1f", Formeln.tempo(s))
	end
	return string.format("%.1f", Formeln.magnet(s))
end

local function zehntel(stufe)
	local k = Formeln.kraft(stufe)
	return if k < 100 then (string.gsub(string.format("%.1f", k), "%.0$", "")) else kurz(k)
end

--- Was kostet es, und wie viele Stufen sind mit dem Geld drin?
local function rechne(art)
	local d = Zustand.daten
	local stufe, geld, summe, n = d.stufen[art], d.muenzen, 0, 0
	local soll = if menge == 0 then 100 else menge
	while n < soll do
		local p = Formeln.stufenPreis(art, stufe + n)
		if not p or (menge == 0 and summe + p > geld) then
			break
		end
		summe += p
		n += 1
	end
	if n == 0 then
		local p = Formeln.stufenPreis(art, stufe)
		return p, if p then 1 else 0
	end
	return summe, n
end

Fenster.seite("werkstatt", "⬆️", { "muenzen", "stufen", "pass" }, function(inhalt)
	local wahl = neu("Frame", { Name = "Wahl", LayoutOrder = 0, Size = UDim2.new(1, -14, 0, 42), BackgroundTransparency = 1, Parent = inhalt }, { neu("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8), HorizontalAlignment = Enum.HorizontalAlignment.Right, SortOrder = Enum.SortOrder.LayoutOrder }) })
	local zeilen, wahlKnoepfe = {}, {}
	local zeige
	for i, m in { 1, 10, 0 } do
		wahlKnoepfe[m] = Bau.knopf({ Name = "M" .. m, LayoutOrder = i, Size = UDim2.fromOffset(96, 40), Text = if m == 0 then t("max") else "x" .. m, TextSize = 20, Parent = wahl }, function()
			menge = m
			zeige()
		end)
	end
	for i, art in Werte.REIHENFOLGE do
		local z, k = Fenster.zeile(inhalt, i, ZEICHEN[art][1], Color3.fromHex(ZEICHEN[art][2]), function()
			local _, n = rechne(art)
			if n > 0 then
				tu("stufe", art, n)
			end
		end)
		zeilen[art] = { z = z, k = k }
	end
	function zeige()
		local d = Zustand.daten
		for m, k in wahlKnoepfe do
			k.BackgroundColor3 = if m == menge then F.warm else F.grau
			k.TextColor3 = if m == menge then F.dunkel else F.text
		end
		for art, z in zeilen do
			local stufe = d.stufen[art]
			local preis, n = rechne(art)
			z.z.Titel.Text = t(art) .. "  ·  " .. t("stufe", stufe)
			if not preis then
				z.z.Text.Text = t("hoechst")
				Bau.zeige(z.k, t("hoechst"), F.grau, F.text)
			else
				local a, b = wirkung(art, stufe), wirkung(art, stufe + n)
				if art == "kraft" then
					a, b = zehntel(stufe), zehntel(stufe + n)
				end
				z.z.Text.Text = t(art .. "Info", a, b)
				local kann = d.muenzen >= preis
				Bau.zeige(z.k, "🪙 " .. kurz(preis) .. (if n > 1 then "  (+" .. n .. ")" else ""), if kann then F.gruen else F.grau, if kann then F.dunkel else F.text)
			end
		end
	end
	return zeige
end)

---------------------------------------------------------------- Irrlichter
Fenster.seite("irrlichter", "✨", { "irrlichter", "aktiv", "muenzen", "gesammelt", "zone", "pass" }, function(inhalt)
	local kopf = Bau.rahmen({ Name = "Kopf", LayoutOrder = 0, Size = UDim2.new(1, -14, 0, 56), BackgroundColor3 = F.flaeche, Parent = inhalt }, {
		Bau.ecke(16),
		neu("TextLabel", { Name = "Bonus", BackgroundTransparency = 1, Font = Bau.TITEL, TextScaled = true, TextColor3 = F.gruen, Position = UDim2.fromOffset(16, 12), Size = UDim2.new(1, -240, 0, 32), TextXAlignment = Enum.TextXAlignment.Left }, { neu("UITextSizeConstraint", { MaxTextSize = 24 }) }),
	})
	Bau.knopf({ Name = "Beste", AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.fromOffset(200, 42), Text = t("beste"), TextSize = 19, Parent = kopf }, function()
		tu("beste")
	end)
	local gitter = neu("Frame", { Name = "Gitter", LayoutOrder = 1, Size = UDim2.new(1, -14, 0, 6 * 158), BackgroundTransparency = 1, Parent = inhalt }, { neu("UIGridLayout", { CellSize = UDim2.fromOffset(204, 150), CellPadding = UDim2.fromOffset(8, 8), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center }) })
	local karten = {}
	for i, w in Werte.IRRLICHTER do
		local farbe = Color3.fromHex(w.farbe)
		local k = neu("TextButton", { Name = w.id, LayoutOrder = i, BackgroundColor3 = F.flaeche, BorderSizePixel = 0, Text = "", AutoButtonColor = true, Parent = gitter }, {
			Bau.ecke(16), Bau.strich(F.rand, 2),
			Bau.rahmen({ Name = "Kugel", Size = UDim2.fromOffset(54, 54), AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 10), BackgroundColor3 = farbe }, {
				Bau.ecke(27), Bau.strich(Color3.new(1, 1, 1), 2),
				Bau.rahmen({ Name = "A1", Size = UDim2.fromOffset(8, 12), Position = UDim2.fromOffset(15, 21), BackgroundColor3 = F.tief }, { Bau.ecke(4) }),
				Bau.rahmen({ Name = "A2", Size = UDim2.fromOffset(8, 12), Position = UDim2.fromOffset(31, 21), BackgroundColor3 = F.tief }, { Bau.ecke(4) }),
			}),
			Bau.text({ Name = "Name", Text = t("w_" .. w.id) .. "  +" .. math.floor(w.bonus * 100 + 0.5) .. " %", Font = Bau.TITEL, TextSize = 17, Size = UDim2.new(1, -8, 0, 22), Position = UDim2.fromOffset(4, 68) }),
			neu("TextLabel", { Name = "Stand", Font = Bau.TITEL, TextScaled = true, BackgroundColor3 = F.grau, BorderSizePixel = 0, Size = UDim2.new(1, -20, 0, 42), Position = UDim2.new(0, 10, 1, -50), TextColor3 = F.text }, { Bau.ecke(10), Bau.innen(6, 3), neu("UITextSizeConstraint", { MaxTextSize = 17, MinTextSize = 8 }) }),
		})
		Bau.druck(k, function()
			if Zustand.daten.irrlichter[w.id] then
				tu("mitnehmen", w.id)
			elseif w.art == "kauf" and w.zone <= Zustand.daten.zone then
				tu("irrlicht", w.id)
			end
		end)
		karten[w.id] = k
	end
	return function()
		local d = Zustand.daten
		kopf.Bonus.Text = t("bonus", math.floor(Formeln.irrlichtBonus(Hud.stand()) * 100 + 0.5)) .. "  (" .. #d.aktiv .. "/" .. Formeln.plaetze(Hud.stand()) .. ")"
		for _, w in Werte.IRRLICHTER do
			local k, hat = karten[w.id], d.irrlichter[w.id] == true
			local st, farbe, schrift = "", F.grau, F.text
			if hat then
				local da = table.find(d.aktiv, w.id) ~= nil
				st, farbe, schrift = if da then "✓ " .. t("dabei") else t("zuHause"), if da then F.gruen else F.rand, if da then F.dunkel else F.text
			elseif w.zone > d.zone then
				st = "🔒 " .. t("nochZu", t("zone" .. w.zone))
			elseif w.art == "kauf" then
				local kann = d.muenzen >= w.preis
				st, farbe, schrift = "🪙 " .. kurz(w.preis), if kann then F.warm else F.grau, if kann then F.dunkel else F.text
			elseif w.art == "fund" then
				st = "🔍 " .. t("versteckt", t("zone" .. w.zone))
			else
				st = t("sammleIn", math.min(w.ziel, d.gesammelt[tostring(w.zone)] or 0), w.ziel, t("zone" .. w.zone))
			end
			k.Stand.Text, k.Stand.BackgroundColor3, k.Stand.TextColor3 = st, farbe, schrift
			k.Kugel.BackgroundTransparency = if hat then 0 else 0.55
		end
	end
end)

---------------------------------------------------------------- Glutschrein
Fenster.seite("schrein", "🔥", { "muenzen", "zone", "glut" }, function(inhalt)
	local stand = neu("TextLabel", { Name = "Stand", LayoutOrder = 1, Size = UDim2.new(1, -14, 0, 60), BackgroundColor3 = F.flaeche, BorderSizePixel = 0, Font = Bau.TITEL, TextScaled = true, TextColor3 = F.warm, Parent = inhalt }, { Bau.ecke(16), Bau.innen(16, 12) })
	neu("TextLabel", { Name = "Text", LayoutOrder = 2, Size = UDim2.new(1, -14, 0, 150), BackgroundColor3 = F.flaeche, BorderSizePixel = 0, Font = Bau.TEXT, TextScaled = true, TextWrapped = true, TextColor3 = F.text, Text = t("glutText"), Parent = inhalt }, { Bau.ecke(16), Bau.innen(20, 14), neu("UITextSizeConstraint", { MaxTextSize = 21 }) })
	local sicher = 0
	local zeige
	local k = Bau.knopf({ Name = "Neu", LayoutOrder = 3, Size = UDim2.new(1, -14, 0, 66), Text = "", TextSize = 26, Parent = inhalt }, function()
		local d = Zustand.daten
		if d.zone < 6 or d.muenzen < Formeln.glutPreis(d.glut) then
			return
		end
		-- zweimal tippen, damit niemand aus Versehen neu anfängt
		if os.clock() - sicher < 4 then
			sicher = 0
			tu("glut")
			Fenster.schliesse()
		else
			sicher = os.clock()
			zeige()
			task.delay(4.1, function()
				if Fenster.offen == "schrein" then
					zeige()
				end
			end)
		end
	end)
	function zeige()
		local d = Zustand.daten
		stand.Text = t("glutStand", d.glut, math.floor(d.glut * Werte.GLUT_BONUS * 100)) .. "  →  +" .. math.floor((d.glut + 1) * Werte.GLUT_BONUS * 100) .. " %"
		local preis = Formeln.glutPreis(d.glut)
		if d.zone < 6 then
			Bau.zeige(k, "🔒 " .. t("glutZone"), F.grau, F.text)
		else
			local kann = d.muenzen >= preis
			local frage = os.clock() - sicher < 4
			Bau.zeige(k, if frage then "🔥 " .. t("glutKnopf", "✓?") else "🔥 " .. t("glutKnopf", "🪙 " .. kurz(preis)), if frage then F.rot elseif kann then F.warm else F.grau, if kann and not frage then F.dunkel else F.text)
		end
	end
	return zeige
end)

return true
