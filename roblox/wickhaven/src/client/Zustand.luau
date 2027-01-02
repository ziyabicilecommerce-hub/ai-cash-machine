-- Wickhaven – der letzte Stand vom Server. Anzeigen melden sich für Felder an.
local Zustand = {
	daten = {
		muenzen = 0, gesamt = 0, glut = 0, zone = 1, licht = 0, freunde = 0, rate = 0, schub = 0, einweisung = 1,
		stufen = { laterne = 0, kraft = 0, tempo = 0, magnet = 0 }, irrlichter = {}, aktiv = {}, gesammelt = {}, pass = {},
		tag = { nummer = 0, frei = false }, aufgaben = { liste = {} }, laterne = "messing", sternlaterne = false, startpaket = false,
		einstellungen = { musik = true, toene = true },
	},
	da = false,
}
local hoerer = {}

function Zustand.auf(felder, fn)
	for _, f in felder do
		hoerer[f] = hoerer[f] or {}
		table.insert(hoerer[f], fn)
	end
end

function Zustand.nimm(paket)
	local ruf = {}
	for feld, wert in paket do
		Zustand.daten[feld] = wert
		for _, fn in hoerer[feld] or {} do
			ruf[fn] = true
		end
	end
	Zustand.da = true
	for fn in ruf do
		task.spawn(fn, Zustand.daten)
	end
end

return Zustand
