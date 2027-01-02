-- Wickhaven – Fenster-Inhalte Teil 2: Reise, Aufgaben, Markt, Einstellungen.
local MarketplaceService = game:GetService("MarketplaceService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Texte = require(ReplicatedStorage.Wickhaven.Texte)
local Bau = require(script.Parent.Bau)
local Zustand = require(script.Parent.Zustand)
local Fenster = require(script.Parent.Fenster)
local Netz = ReplicatedStorage.Netz
local neu, F, t, kurz = Bau.neu, Bau.FARBE, Texte.t, Formeln.kurz

local function tu(...)
	Netz.Aktion:FireServer(...)
end

---------------------------------------------------------------- Reise
local INSEL = { [0] = "⚓", "🌾", "🍄", "💎", "❄️", "🌋", "🔭" }
Fenster.seite("reise", "🧭", { "zone", "muenzen", "glut" }, function(inhalt)
	local zeilen = {}
	for z = 0, 6 do
		local farbe = if z == 0 then F.warm else Punkte.mitte[z].farbe
		local zeile, k = Fenster.zeile(inhalt, z, INSEL[z], farbe:Lerp(F.tief, 0.45), function()
			local d = Zustand.daten
			if z <= d.zone then
				tu("reise", z)
				Fenster.schliesse()
			elseif z == d.zone + 1 then
				tu("insel", z)
			end
		end)
		zeile.Titel.Text = if z == 0 then t("hafen") else t("zone" .. z)
		zeilen[z] = { z = zeile, k = k }
	end
	return function()
		local d = Zustand.daten
		for z, e in zeilen do
			if z <= d.zone then
				e.z.Text.Text = t("offen")
				Bau.zeige(e.k, t("reisen"), F.blau, F.text)
			else
				local preis = Formeln.zonenPreis(z, d.glut)
				local kann = z == d.zone + 1 and d.muenzen >= preis
				e.z.Text.Text = if z == d.zone + 1 then "🪙 " .. kurz(d.muenzen) .. " / " .. kurz(preis) else t("zu")
				Bau.zeige(e.k, if z == d.zone + 1 then t("hierhin", "🪙 " .. kurz(preis)) else "🔒", if kann then F.gruen else F.grau, if kann then F.dunkel else F.text)
			end
		end
	end
end)

---------------------------------------------------------------- Aufgaben und Tagesgeschenk
local ART = { licht = "✨", abgabe = "🗼", gross = "🌟", blitz = "🔦", hell = "☀️", stufe = "⬆️" }
Fenster.seite("aufgaben", "📜", { "aufgaben", "tag" }, function(inhalt)
	local tag, tagKnopf = Fenster.zeile(inhalt, 0, "🎁", Color3.fromHex("b5533f"), function()
		tu("tag")
	end)
	local zeilen = {}
	for i = 1, 3 do
		local z, k = Fenster.zeile(inhalt, i, "📜", F.tief, function()
			tu("aufgabe", i)
		end)
		zeilen[i] = { z = z, k = k }
	end
	return function()
		local d = Zustand.daten
		tag.Titel.Text = t("tagTitel", d.tag.nummer % 7 + 1)
		tag.Text.Text = t("tagText")
		Bau.zeige(tagKnopf, if d.tag.frei then t("holen") else t("morgen"), if d.tag.frei then F.gruen else F.grau, if d.tag.frei then F.dunkel else F.text)
		for i, e in zeilen do
			local a = d.aufgaben.liste[i]
			e.z.Visible = a ~= nil
			if a then
				local fertig = a.stand >= a.ziel
				e.z.Bild.Zeichen.Text = ART[a.art] or "📜"
				e.z.Titel.Text = t("aufgabe_" .. a.art, a.ziel)
				e.z.Text.Text = a.stand .. " / " .. a.ziel
				Bau.zeige(e.k, if a.geholt then "✓ " .. t("geholt") elseif fertig then t("holen") else a.stand .. " / " .. a.ziel, if fertig and not a.geholt then F.gruen else F.grau, if fertig and not a.geholt then F.dunkel else F.text)
			end
		end
	end
end)

---------------------------------------------------------------- Markt
local WARE = {
	{ "produkt", "start", "🎒" }, { "pass", "doppelt", "✨" }, { "pass", "vip", "⭐" }, { "pass", "laterne", "🏮" }, { "pass", "platz", "👻" }, { "pass", "magnet", "🧲" },
	{ "produkt", "schub", "⚡" }, { "produkt", "hell", "☀️" }, { "produkt", "muenzenS", "🪙" }, { "produkt", "muenzenM", "💰" }, { "produkt", "muenzenL", "🚢" },
}
local preise = {} -- [id] = Robux, echte Preise kommen von Roblox
Fenster.seite("markt", "🛒", { "pass", "zone", "glut", "startpaket" }, function(inhalt)
	local zeilen = {}
	local zeige
	for i, w in WARE do
		local id = if w[1] == "pass" then Werte.PASS[w[2]] else Werte.PRODUKT[w[2]]
		if id > 0 then
			local z, k = Fenster.zeile(inhalt, i, w[3], F.rand, function()
				tu("kauf", w[1], w[2])
			end, 150)
			z.Titel.Text = t(w[1] .. "_" .. w[2])
			table.insert(zeilen, { z = z, k = k, w = w, id = id })
			if not preise[id] then
				task.spawn(function()
					local ok, info = pcall(function()
						return MarketplaceService:GetProductInfoAsync(id, if w[1] == "pass" then Enum.InfoType.GamePass else Enum.InfoType.Product)
					end)
					if ok and info and info.PriceInRobux then
						preise[id] = info.PriceInRobux
						if Fenster.offen == "markt" and zeige then
							zeige()
						end
					end
				end)
			end
		end
	end
	if #zeilen == 0 then
		neu("TextLabel", { LayoutOrder = 1, Size = UDim2.new(1, -14, 0, 120), BackgroundColor3 = F.flaeche, BorderSizePixel = 0, Font = Bau.TITEL, TextScaled = true, TextWrapped = true, TextColor3 = F.text, Text = t("marktLeer"), Parent = inhalt }, { Bau.ecke(16), Bau.innen(24, 20), neu("UITextSizeConstraint", { MaxTextSize = 24 }) })
	end
	function zeige()
		local d = Zustand.daten
		for _, e in zeilen do
			local sorte, art = e.w[1], e.w[2]
			if sorte == "pass" then
				e.z.Text.Text = t("pass_" .. art .. "_i")
				local hat = d.pass[art] == true
				Bau.zeige(e.k, if hat then "✓ " .. t("gehoertDir") elseif preise[e.id] then "R$ " .. preise[e.id] else "R$ …", if hat then F.grau else F.gruen, if hat then F.text else F.dunkel)
			else
				local menge = kurz(Formeln.paket(art, d.zone, d.glut))
				e.z.Text.Text = if art == "start" then t("produkt_start_i", menge) elseif string.sub(art, 1, 7) == "muenzen" then t("produkt_muenzen_i", menge) else t("produkt_" .. art .. "_i")
				e.z.Visible = art ~= "start" or not d.startpaket
				Bau.zeige(e.k, if preise[e.id] then "R$ " .. preise[e.id] else "R$ …", F.gruen)
			end
		end
	end
	return zeige
end)

---------------------------------------------------------------- Laterne und Töne
Fenster.seite("einstellungen", "🏮", { "einstellungen", "laterne", "glut", "sternlaterne", "pass" }, function(inhalt)
	local schalter = {}
	for i, n in { "toene", "musik" } do
		if n ~= "musik" or Werte.MUSIK > 0 then
			local z, k = Fenster.zeile(inhalt, i, if n == "toene" then "🔊" else "🎵", F.tief, function()
				tu("einstellung", n, not Zustand.daten.einstellungen[n])
			end, 120)
			z.Titel.Text, z.Text.Text = t(n), ""
			schalter[n] = k
		end
	end
	local laternen = {}
	for i, l in Werte.LATERNEN do
		local z, k = Fenster.zeile(inhalt, 10 + i, "🏮", Color3.fromHex(l.farbe):Lerp(F.tief, 0.3), function()
			tu("laterne", l.id)
		end, 150)
		z.Titel.Text = t("l_" .. l.id)
		laternen[i] = { z = z, k = k, l = l }
	end
	return function()
		local d = Zustand.daten
		for n, k in schalter do
			Bau.zeige(k, t(if d.einstellungen[n] then "an" else "aus"), if d.einstellungen[n] then F.gruen else F.grau, if d.einstellungen[n] then F.dunkel else F.text)
		end
		for _, e in laternen do
			local l = e.l
			local frei = (not l.glut or d.glut >= l.glut) and (not l.tag or d.sternlaterne) and (not l.vip or d.pass.vip == true)
			e.z.Text.Text = if l.glut then t("abGlut", l.glut) elseif l.tag then t("abTag") elseif l.vip then t("abVip") else ""
			local an = d.laterne == l.id
			Bau.zeige(e.k, if an then "✓ " .. t("getragen") elseif frei then t("tragen") else "🔒", if an then F.gruen elseif frei then F.warm else F.grau, if an or frei then F.dunkel else F.text)
		end
	end
end)

return true
