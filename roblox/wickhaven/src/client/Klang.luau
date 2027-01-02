-- Wickhaven – Töne. Benutzt nur Klänge, die in jeder Roblox-Version eingebaut sind.
-- Musik ist still, bis in Werte.MUSIK eine Audio-Nummer steht.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Zustand = require(script.Parent.Zustand)

local Klang = {}
local QUELLE = {
	tick = "rbxasset://sounds/volume_slider.ogg",
	wusch = "rbxasset://sounds/action_falling.ogg",
	wasser = "rbxasset://sounds/impact_water.mp3",
	knall = "rbxasset://sounds/impact_explosion_03.mp3",
	auf = "rbxasset://sounds/action_get_up.mp3",
	sprung = "rbxasset://sounds/action_jump.mp3",
}
local vorrat, musik = {}, nil
local TONLEITER = { 1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52 } -- fünf Töne, klingt immer harmonisch

local function spiele(name, tempo, laut)
	if not Zustand.daten.einstellungen.toene then
		return
	end
	local v = vorrat[name]
	if not v then
		v = { nr = 0 }
		for i = 1, 4 do
			local s = Instance.new("Sound")
			s.SoundId = QUELLE[name]
			s.Name = name .. i
			s.Parent = SoundService
			table.insert(v, s)
		end
		vorrat[name] = v
	end
	v.nr = v.nr % 4 + 1
	local s = v[v.nr]
	s.PlaybackSpeed = tempo
	s.Volume = laut
	s.TimePosition = 0
	s:Play()
end

local kette, letzte = 0, 0
--- Sammelton: steigt an, solange man schnell weitersammelt.
function Klang.licht(gross)
	local jetzt = os.clock()
	kette = if jetzt - letzte < 1.2 then math.min(kette + 1, #TONLEITER) else 1
	letzte = jetzt
	spiele("tick", TONLEITER[kette] * (if gross then 0.75 else 1.15), 0.55)
	if gross then
		spiele("auf", 1.6, 0.5)
	end
end

local function folge(name, toene, abstand, laut)
	for i, t in toene do
		task.delay((i - 1) * abstand, spiele, name, t, laut)
	end
end

function Klang.klick()
	spiele("tick", 0.9, 0.4)
end
function Klang.nein()
	folge("tick", { 0.6, 0.5 }, 0.09, 0.5)
end
function Klang.abgabe()
	folge("tick", { 1, 1.26, 1.498, 2 }, 0.06, 0.6)
end
function Klang.stufe()
	folge("tick", { 1.26, 1.682, 2.245 }, 0.07, 0.6)
end
function Klang.jubel()
	folge("tick", { 1, 1.26, 1.498, 2, 1.498, 2, 2.52 }, 0.1, 0.7)
	spiele("auf", 1.3, 0.5)
end
function Klang.blitz()
	spiele("knall", 2.1, 0.35)
end
function Klang.griff()
	spiele("knall", 0.6, 0.6)
	spiele("wusch", 0.7, 0.4)
end
function Klang.warnung()
	folge("tick", { 0.7, 0.63, 0.53 }, 0.25, 0.7)
	spiele("wusch", 0.5, 0.35)
end

local function musikStand()
	if not musik then
		return
	end
	TweenService:Create(musik, TweenInfo.new(1), { Volume = if Zustand.daten.einstellungen.musik then 0.28 else 0 }):Play()
end

function Klang.starte()
	if Werte.MUSIK > 0 then
		musik = Instance.new("Sound")
		musik.Name = "Musik"
		musik.SoundId = "rbxassetid://" .. Werte.MUSIK
		musik.Looped = true
		musik.Volume = 0
		musik.Parent = SoundService
		musik:Play()
	end
	Zustand.auf({ "einstellungen" }, musikStand)
end

return Klang
