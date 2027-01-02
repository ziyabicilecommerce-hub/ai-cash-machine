-- Wickhaven – Ehrentafel im Hafen: wer insgesamt am meisten Licht gebracht hat.
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Profil = require(script.Parent.Profil)
local Welt = ReplicatedStorage.Welt

local Rangliste = {}
local speicher = nil
local namen = {}
local zuletzt = {} -- [UserId] = zuletzt geschriebener Wert

do
	local ok, erg = pcall(function()
		return DataStoreService:GetOrderedDataStore("Wickhaven_Rang_v1")
	end)
	speicher = if ok then erg else nil
end

local function nameVon(id)
	if namen[id] then
		return namen[id]
	end
	local da = Players:GetPlayerByUserId(id)
	if da then
		namen[id] = da.DisplayName
		return da.DisplayName
	end
	local ok, n = pcall(function()
		return Players:GetNameFromUserIdAsync(id)
	end)
	if ok then
		namen[id] = n
		return n
	end
	return "?"
end

function Rangliste.schreibe(p)
	local id, wert = p.player.UserId, math.floor(p.daten.gesamt)
	if not speicher or not p.merken or id <= 0 or wert <= 0 or zuletzt[id] == wert then
		return
	end
	local ok = pcall(function()
		speicher:SetAsync(tostring(id), wert)
	end)
	if ok then
		zuletzt[id] = wert
	end
end

local function lies()
	local liste = {}
	local ok = speicher ~= nil and pcall(function()
		for _, e in speicher:GetSortedAsync(false, 10):GetCurrentPage() do
			table.insert(liste, { n = nameVon(tonumber(e.key) or 0), w = e.value })
		end
	end)
	if not ok or #liste == 0 then
		liste = {}
		for player, p in Profil.alle() do
			table.insert(liste, { n = player.DisplayName, w = math.floor(p.daten.gesamt) })
		end
		table.sort(liste, function(a, b)
			return a.w > b.w
		end)
	end
	Welt:SetAttribute("Rang", HttpService:JSONEncode(liste))
end

function Rangliste.starte()
	task.spawn(function()
		while true do
			task.wait(8)
			pcall(lies)
			task.wait(70)
			for _, p in table.clone(Profil.alle()) do
				Rangliste.schreibe(p)
			end
		end
	end)
end

return Rangliste
