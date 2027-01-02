-- Wickhaven – Lichter einsammeln und abgeben, Absturz, gesperrte Inseln, versteckte Irrlichter.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Profil = require(script.Parent.Profil)
local Schutz = require(script.Parent.Schutz)
local Lohn = require(script.Parent.Lohn)
local Figur = require(script.Parent.Figur)
local Ereignisse = require(script.Parent.Ereignisse)
local Netz = ReplicatedStorage.Netz

local Sammeln = {}
local GROSS_AB = 1000 -- große Lichter haben Nummern ab 1000

--- Zone an einem Ort: 0 = Hafen, 1 bis 6 = Insel, nil = Brücke oder Luft.
function Sammeln.zoneBei(ort)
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

function Sammeln.nimm(p, zone, liste)
	if not Schutz.ganz(zone, 0, 6) or type(liste) ~= "table" or #liste > 30 then
		return
	end
	if zone > p.daten.zone then
		return
	end
	local wurzel = Schutz.wurzel(p.player)
	if not wurzel then
		return
	end
	local stand = Lohn.stand(p)
	local platz = Formeln.platz(stand)
	-- Spielraum für Verzögerung im Netz: gelaufene Strecke in rund 0,6 Sekunden
	local weit = Formeln.magnet(stand) + 7 + Formeln.tempo(stand) * 0.6
	local jetzt, neu, grosse = os.clock(), 0, 0
	for _, nr in liste do
		if p.licht >= platz then
			break
		end
		if not Schutz.ganz(nr, 1, 2000) then
			return
		end
		local gross = nr >= GROSS_AB
		local ort = if gross then Punkte.gross[zone] and Punkte.gross[zone][nr - GROSS_AB + 1] else Punkte.lichter[zone][nr]
		local key = zone * 10000 + nr
		if ort and (p.weg[key] or 0) <= jetzt and (ort - wurzel.Position).Magnitude <= weit then
			p.weg[key] = jetzt + (if gross then Werte.GROSS_ZURUECK else Werte.LICHT_ZURUECK) - 0.4
			p.licht += 1
			p.wert += Werte.LICHTWERT[zone] * (if gross then Werte.GROSS_WERT else 1)
			neu += 1
			if gross then
				grosse += 1
			end
		end
	end
	if neu == 0 then
		return
	end
	local name = tostring(zone)
	p.daten.gesammelt[name] = (p.daten.gesammelt[name] or 0) + neu
	Profil.melde(p, "licht", "gesammelt")
	Lohn.zaehle(p, "licht", neu)
	if grosse > 0 then
		Lohn.zaehle(p, "gross", grosse)
	end
	if p.daten.einweisung == 1 and p.licht >= 8 then
		Sammeln.einweisung(p, 2)
	end
	for _, w in Werte.IRRLICHTER do
		if w.zone == zone and w.art == "sammeln" and not p.daten.irrlichter[w.id] and p.daten.gesammelt[name] >= w.ziel then
			Sammeln.irrlicht(p, w.id)
		end
	end
end

function Sammeln.einweisung(p, schritt)
	if p.daten.einweisung >= schritt then
		return
	end
	p.daten.einweisung = schritt
	Profil.melde(p, "einweisung")
	pcall(function()
		game:GetService("AnalyticsService"):LogOnboardingFunnelStepEvent(p.player, schritt - 1, "Schritt" .. (schritt - 1))
	end)
end

--- Irrlicht freischalten und, wenn Platz ist, gleich mitnehmen.
function Sammeln.irrlicht(p, id)
	if p.daten.irrlichter[id] then
		return
	end
	p.daten.irrlichter[id] = true
	if #p.daten.aktiv < Formeln.plaetze(Lohn.stand(p)) then
		table.insert(p.daten.aktiv, id)
	end
	Sammeln.zeigeIrrlichter(p)
	Profil.melde(p, "irrlichter", "aktiv")
	Netz.Meldung:FireClient(p.player, "irrlicht", { id = id })
end

--- Aktive Irrlichter als Attribut, damit auch andere Spieler sie sehen.
function Sammeln.zeigeIrrlichter(p)
	p.player:SetAttribute("Irrlichter", table.concat(p.daten.aktiv, ","))
end

local function gibAb(p, zone)
	local anzahl, wert = p.licht, p.wert
	p.licht, p.wert = 0, 0
	local faktor = Formeln.faktor(Lohn.stand(p)) * (1 + math.min(Werte.FREUND_HOECHST, p.freunde * Werte.FREUND_BONUS)) * Ereignisse.faktor()
	if p.daten.schub > 0 then
		faktor *= 2
	end
	local menge = Lohn.gib(p, wert * faktor, true)
	Lohn.messe(p, menge)
	Lohn.zaehle(p, "abgabe", 1)
	Profil.melde(p, "licht")
	Ereignisse.fuelle(anzahl)
	Netz.Meldung:FireClient(p.player, "abgabe", { menge = menge, anzahl = anzahl, zone = zone })
	if p.daten.einweisung == 2 then
		Sammeln.einweisung(p, 3)
	end
end

--- Läuft fünfmal pro Sekunde für jeden Spieler.
function Sammeln.takt(p, dt)
	local wurzel = Schutz.wurzel(p.player)
	if not wurzel then
		return
	end
	local ort = wurzel.Position
	local zone = Sammeln.zoneBei(ort)
	local lava = Punkte.lava
	local m = Punkte.mitte[lava.zone]
	local inLava = zone == lava.zone and ort.Y < lava.hoehe and Vector2.new(ort.X - m.x, ort.Z - m.z).Magnitude < lava.radius
	if ort.Y < Punkte.sturz or inLava then
		if (p.sturzBis or 0) < os.clock() then
			p.sturzBis = os.clock() + 1.5
			local wo = if zone and zone <= p.daten.zone then zone else math.min(p.ort, p.daten.zone)
			Figur.versetze(p.player, Figur.ankunft(wo))
			Netz.Meldung:FireClient(p.player, "sturz", {})
		end
		return
	end
	if zone and zone > p.daten.zone then
		if (p.sperreBis or 0) < os.clock() then
			p.sperreBis = os.clock() + 1.5
			Figur.versetze(p.player, Punkte.tor[zone] + Vector3.new(0, 3, 0), Punkte.abgabe[0].p)
			Netz.Meldung:FireClient(p.player, "hinweis", { text = "inselZu", zone = zone })
		end
		return
	end
	if zone then
		if zone ~= p.ort then
			p.ort = zone
			if zone == 1 and p.daten.einweisung == 4 then
				Sammeln.einweisung(p, 5)
			end
		end
		local a = Punkte.abgabe[zone]
		if p.licht > 0 and Vector2.new(ort.X - a.p.X, ort.Z - a.p.Z).Magnitude <= a.r + 0.5 and math.abs(ort.Y - a.p.Y) < 9 then
			gibAb(p, zone)
		end
		local v = Punkte.versteck[zone]
		if v and (ort - v).Magnitude < 6 then
			for _, w in Werte.IRRLICHTER do
				if w.zone == zone and w.art == "fund" then
					Sammeln.irrlicht(p, w.id)
				end
			end
		end
	end
	if p.daten.schub > 0 then
		p.daten.schub = math.max(0, p.daten.schub - dt)
		if p.daten.schub == 0 then
			Profil.melde(p, "schub")
		end
	end
end

--- Der Lichtsammler nimmt einen Teil des getragenen Lichts.
function Sammeln.verliere(p, anteil)
	local weg = math.ceil(p.licht * anteil)
	if weg <= 0 then
		return 0
	end
	local wert = p.wert * weg / p.licht
	p.licht -= weg
	p.wert = if p.licht > 0 then p.wert - wert else 0
	Profil.melde(p, "licht")
	Netz.Meldung:FireClient(p.player, "gestohlen", { anzahl = weg })
	return wert
end
Ereignisse.verliere = Sammeln.verliere
Ereignisse.zoneBei = Sammeln.zoneBei

return Sammeln
