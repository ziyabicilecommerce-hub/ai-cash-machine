-- Wickhaven – prüft alles, was vom Spielgerät kommt. Der Server glaubt nichts ungeprüft.
local Schutz = {}
local eimer = {} -- [Player] = { [art] = { stand, zeit } }

local GRENZE = { -- { pro Sekunde, Vorrat }
	sammeln = { 8, 16 },
	stufe = { 12, 20 },
	kauf = { 1, 3 },
	sonst = { 4, 8 },
}

function Schutz.darf(player, art)
	local g = GRENZE[art] or GRENZE.sonst
	local name = if GRENZE[art] then art else "sonst"
	local e = eimer[player]
	if not e then
		e = {}
		eimer[player] = e
	end
	local jetzt = os.clock()
	local s = e[name]
	if not s then
		s = { g[2], jetzt }
		e[name] = s
	end
	s[1] = math.min(g[2], s[1] + (jetzt - s[2]) * g[1])
	s[2] = jetzt
	if s[1] < 1 then
		return false
	end
	s[1] -= 1
	return true
end

function Schutz.vergiss(player)
	eimer[player] = nil
end

--- Ganze Zahl in einem Bereich (lehnt NaN, Unendlich und Kommazahlen ab).
function Schutz.ganz(n, von, bis)
	return type(n) == "number" and n == n and n >= von and n <= bis and n % 1 == 0
end

function Schutz.text(s, hoechst)
	return type(s) == "string" and #s > 0 and #s <= (hoechst or 24)
end

function Schutz.wurzel(player)
	local figur = player.Character
	local wurzel = figur and figur:FindFirstChild("HumanoidRootPart")
	local mensch = figur and figur:FindFirstChildOfClass("Humanoid")
	if wurzel and mensch and mensch.Health > 0 then
		return wurzel, mensch, figur
	end
	return nil
end

return Schutz
