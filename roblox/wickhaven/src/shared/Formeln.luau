--!strict
-- Wickhaven – reine Rechenregeln. Server und Client benutzen dieselben, damit jede Anzeige stimmt.
local Werte = require(script.Parent.Werte)

export type Stand = {
	muenzen: number, gesamt: number, glut: number, zone: number,
	stufen: { [string]: number }, irrlichter: { [string]: boolean }, aktiv: { string }, pass: { [string]: boolean },
}

local Formeln = {}

local nachId: { [string]: any } = {}
for _, w in Werte.IRRLICHTER do
	nachId[w.id] = w
end
Formeln.irrlicht = nachId

function Formeln.stufenPreis(art: string, stufe: number): number?
	local s = (Werte.STUFEN :: any)[art]
	if not s or stufe >= s.hoechst then
		return nil
	end
	return math.floor(s.basis * s.wachstum ^ stufe)
end

--- Wie viel teurer alles durch die bisherigen Gluten ist.
local function teurer(glut: number): number
	return Werte.PREIS_JE_GLUT ^ glut * (if glut > 0 then Werte.PREIS_ERSTE_GLUT else 1)
end

function Formeln.zonenPreis(zone: number, glut: number): number?
	local p = Werte.ZONENPREIS[zone]
	return if p then math.floor(p * teurer(glut)) else nil
end

function Formeln.glutPreis(glut: number): number
	return math.floor(Werte.GLUTPREIS * teurer(glut))
end

function Formeln.irrlichtPreis(id: string, glut: number): number?
	local w = nachId[id]
	return if w and w.preis then math.floor(w.preis) else nil
end

function Formeln.platz(s: Stand): number
	local p = 12 + 2 * (s.stufen.laterne or 0)
	return if s.pass.laterne then math.floor(p * 1.5) else p
end

function Formeln.tempo(s: Stand): number
	return 16 + 0.6 * (s.stufen.tempo or 0)
end

function Formeln.magnet(s: Stand): number
	return 6 + 0.7 * (s.stufen.magnet or 0) + (if s.pass.magnet then 6 else 0)
end

function Formeln.kraft(stufe: number): number
	return (1 + 0.35 * stufe) * 2 ^ math.floor(stufe / 20)
end

function Formeln.plaetze(s: Stand): number
	return Werte.PLAETZE + (if s.pass.platz then 1 else 0)
end

function Formeln.irrlichtBonus(s: Stand): number
	local b = 0
	for i, id in s.aktiv do
		local w = nachId[id]
		if w and s.irrlichter[id] and i <= Formeln.plaetze(s) then
			b += w.bonus
		end
	end
	return b
end

--- Münzen pro 1 Lichtwert, ohne Ereignisse.
function Formeln.faktor(s: Stand): number
	local f = Formeln.kraft(s.stufen.kraft or 0) * (1 + Formeln.irrlichtBonus(s)) * (1 + Werte.GLUT_BONUS * s.glut)
	if s.pass.doppelt then
		f *= 2
	end
	if s.pass.vip then
		f *= 1.2
	end
	return f
end

--- Feste Münzmenge eines Pakets. Hängt nur von Insel und Glut ab, damit die Anzeige vor dem Kauf exakt stimmt.
function Formeln.paket(art: string, zone: number, glut: number): number
	local min = (Werte.PAKET_MINUTEN :: any)[art] or 0
	return math.floor(min * Werte.EINKOMMEN[math.clamp(zone, 1, 6)] * (1 + Werte.GLUT_BONUS * glut))
end

--- Belohnung, die einer Anzahl normaler Spielminuten entspricht.
function Formeln.minuten(anzahl: number, rate: number, zone: number, glut: number): number
	local mindest = Werte.EINKOMMEN[math.clamp(zone, 1, 6)] * 0.35 * (1 + Werte.GLUT_BONUS * glut)
	return math.floor(anzahl * math.max(rate, mindest))
end

local KURZ = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc" }
function Formeln.kurz(n: number): string
	if n ~= n or n < 0 then
		return "0"
	end
	if n < 1000 then
		return tostring(math.floor(n))
	end
	local i = math.min(math.floor(math.log10(n) / 3 + 1e-9), #KURZ - 1)
	local v = n / 1000 ^ i
	if v >= 999.95 and i < #KURZ - 1 then
		i += 1
		v /= 1000
	end
	local t = if v >= 100 then string.format("%d", math.floor(v)) else string.format("%.1f", math.floor(v * 10) / 10)
	return (string.gsub(t, "%.0$", "")) .. KURZ[i + 1]
end

return Formeln
