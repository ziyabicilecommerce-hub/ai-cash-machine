-- Wickhaven – Münzen gutschreiben, Aufgaben zählen, Tagesgeschenk und Zeit ohne Spieler.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Profil = require(script.Parent.Profil)
local Netz = ReplicatedStorage.Netz

local Lohn = {}
local HOECHST = 9e15 -- darüber rechnet Luau nicht mehr exakt

function Lohn.stand(p)
	local d = p.daten
	return { muenzen = d.muenzen, gesamt = d.gesamt, glut = d.glut, zone = d.zone, stufen = d.stufen, irrlichter = d.irrlichter, aktiv = d.aktiv, pass = p.pass }
end

function Lohn.gib(p, menge, zaehltAlsLicht)
	menge = math.max(0, math.floor(menge))
	p.daten.muenzen = math.min(HOECHST, p.daten.muenzen + menge)
	if zaehltAlsLicht then
		p.daten.gesamt = math.min(HOECHST, p.daten.gesamt + menge)
		Profil.melde(p, "gesamt")
	end
	Profil.melde(p, "muenzen")
	return menge
end

function Lohn.nimm(p, menge)
	if not menge or p.daten.muenzen < menge then
		return false
	end
	p.daten.muenzen -= menge
	Profil.melde(p, "muenzen")
	return true
end

function Lohn.minuten(p, anzahl)
	return Formeln.minuten(anzahl, p.daten.rate, p.daten.zone, p.daten.glut)
end

--- Durchschnittliches Einkommen pro Minute (gleitend), nur aus echtem Spielen.
function Lohn.messe(p, menge)
	local jetzt = os.clock()
	p.messung = p.messung or { seit = jetzt, summe = 0 }
	p.messung.summe += menge
	local dauer = jetzt - p.messung.seit
	if dauer >= 45 then
		local neu = p.messung.summe / dauer * 60
		p.daten.rate = if p.daten.rate <= 0 then neu else p.daten.rate * 0.6 + neu * 0.4
		p.messung = { seit = jetzt, summe = 0 }
		Profil.melde(p, "rate")
	end
end

---------------------------------------------------------------- Aufgaben
local ARTEN = {
	{ art = "licht", ziel = 200 },
	{ art = "abgabe", ziel = 12 },
	{ art = "gross", ziel = 4 },
	{ art = "blitz", ziel = 3 },
	{ art = "hell", ziel = 1 },
	{ art = "stufe", ziel = 8 },
}

local function heute()
	return math.floor(os.time() / 86400)
end

function Lohn.neueAufgaben(p)
	local a = p.daten.aufgaben
	if a.tag == heute() and #a.liste > 0 then
		return
	end
	local zufall = Random.new(heute() * 7919 + p.player.UserId % 100003)
	local topf, liste = table.clone(ARTEN), {}
	for _ = 1, 3 do
		local w = table.remove(topf, zufall:NextInteger(1, #topf))
		table.insert(liste, { art = w.art, ziel = w.ziel, stand = 0, geholt = false })
	end
	a.tag = heute()
	a.liste = liste
	Profil.melde(p, "aufgaben")
end

function Lohn.zaehle(p, art, menge)
	for _, w in p.daten.aufgaben.liste do
		if w.art == art and w.stand < w.ziel then
			w.stand = math.min(w.ziel, w.stand + menge)
			Profil.melde(p, "aufgaben")
			if w.stand >= w.ziel then
				Netz.Meldung:FireClient(p.player, "aufgabeFertig", { art = art })
			end
		end
	end
end

function Lohn.holeAufgabe(p, nummer)
	local w = p.daten.aufgaben.liste[nummer]
	if not w or w.geholt or w.stand < w.ziel then
		return
	end
	w.geholt = true
	local menge = Lohn.gib(p, Lohn.minuten(p, Werte.AUFGABE_MINUTEN))
	Profil.melde(p, "aufgaben")
	Netz.Meldung:FireClient(p.player, "belohnung", { menge = menge, grund = "aufgabe" })
end

---------------------------------------------------------------- Tagesgeschenk
function Lohn.tagFrei(p)
	return p.daten.tag.letzter < heute()
end

function Lohn.holeTag(p)
	if not Lohn.tagFrei(p) then
		Netz.Meldung:FireClient(p.player, "hinweis", { text = "tagSchon" })
		return
	end
	local t = p.daten.tag
	t.letzter = heute()
	t.nummer = t.nummer % 7 + 1 -- verpasste Tage kosten nichts, es geht einfach weiter
	local menge = Lohn.gib(p, Lohn.minuten(p, Werte.TAG_MINUTEN[t.nummer]))
	if t.nummer == 7 then
		p.daten.sternlaterne = true
		Profil.melde(p, "sternlaterne")
	end
	Profil.melde(p, "tag")
	Netz.Meldung:FireClient(p.player, "belohnung", { menge = menge, grund = "tag", nummer = t.nummer })
end

---------------------------------------------------------------- Zeit ohne Spieler
function Lohn.offline(p)
	local d = p.daten
	if d.zuletzt <= 0 or d.rate <= 0 then
		return
	end
	local min = math.min((os.time() - d.zuletzt) / 60, Werte.OFFLINE.stunden * 60)
	if min < Werte.OFFLINE.abMinuten then
		return
	end
	local menge = Lohn.gib(p, min * d.rate * Werte.OFFLINE.anteil)
	if menge > 0 then
		Netz.Meldung:FireClient(p.player, "offline", { menge = menge, minuten = math.floor(min) })
	end
end

return Lohn
