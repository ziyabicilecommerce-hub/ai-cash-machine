-- Wickhaven – Start auf dem Spielgerät.
local ContextActionService = game:GetService("ContextActionService")
local LocalizationService = game:GetService("LocalizationService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Werte = require(ReplicatedStorage:WaitForChild("Wickhaven"):WaitForChild("Werte"))
local Formeln = require(ReplicatedStorage.Wickhaven:WaitForChild("Formeln"))
local Punkte = require(ReplicatedStorage.Wickhaven:WaitForChild("Punkte"))
local Texte = require(ReplicatedStorage.Wickhaven:WaitForChild("Texte"))
Texte.setze(LocalizationService.RobloxLocaleId)

local Zustand = require(script:WaitForChild("Zustand"))
local Klang = require(script:WaitForChild("Klang"))
local Bau = require(script:WaitForChild("Bau"))
local Hud = require(script:WaitForChild("Hud"))
local Fenster = require(script:WaitForChild("Fenster"))
local Lichter = require(script:WaitForChild("Lichter"))
local Begleiter = require(script:WaitForChild("Begleiter"))
local Sammler = require(script:WaitForChild("Sammler"))
local Umgebung = require(script:WaitForChild("Umgebung"))
local Wegweiser = require(script:WaitForChild("Wegweiser"))
local Netz = ReplicatedStorage:WaitForChild("Netz")
local spieler = Players.LocalPlayer
local F, t = Bau.FARBE, Texte.t

local function blitz()
	if Hud.blitzLaeuft() then
		return
	end
	Hud.blitzStart()
	Netz.Aktion:FireServer("blitz")
end

Fenster.starte()
require(script:WaitForChild("Seiten1"))
require(script:WaitForChild("Seiten2"))
Hud.starte(Fenster.oeffne, blitz)
Klang.starte()
Umgebung.starte()
Lichter.starte()
Begleiter.starte()
Sammler.starte()
Wegweiser.starte()

-- Tastatur und Controller
ContextActionService:BindAction("WickhavenBlitz", function(_, stand)
	if stand == Enum.UserInputState.Begin then
		blitz()
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.F, Enum.KeyCode.ButtonX)
ContextActionService:BindAction("WickhavenZu", function(_, stand)
	if stand == Enum.UserInputState.Begin and Fenster.offen then
		Fenster.schliesse()
		return Enum.ContextActionResult.Sink
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.ButtonB)

--- Kurzer Ruck im Sichtfeld, macht Erfolge spürbar.
local function ruck(staerke)
	local k = workspace.CurrentCamera
	k.FieldOfView = 70 + staerke
	TweenService:Create(k, TweenInfo.new(0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { FieldOfView = 70 }):Play()
end

local function wurzel()
	local f = spieler.Character
	return f and f:FindFirstChild("HumanoidRootPart")
end

---------------------------------------------------------------- Nachrichten vom Server
local Meldung = {}

function Meldung.abgabe(d)
	Klang.abgabe()
	Hud.schwebe("+" .. Formeln.kurz(d.menge) .. " 🪙", F.warm, d.anzahl >= 10)
	local w = wurzel()
	if w then
		local a = Punkte.abgabe[d.zone]
		local lampe = if d.zone == 0 then Punkte.herz else a.p + Vector3.new(0, 25, 0)
		Lichter.regen(w.Position, lampe, d.anzahl, if d.zone == 0 then F.warm else Punkte.mitte[d.zone].farbe)
	end
end
function Meldung.hinweis(d)
	Klang.nein()
	Hud.melde(t(d.text, if d.zone then t("zone" .. d.zone) else nil), F.text)
end
function Meldung.sturz()
	Hud.melde(t("sturz"), F.leise)
end
function Meldung.stufe()
	Klang.stufe()
	ruck(5)
end
function Meldung.insel(d)
	Klang.jubel()
	ruck(10)
	Hud.melde("🎉 " .. t("inselOffen", t("zone" .. d.zone)), F.gruen)
end
function Meldung.irrlicht(d)
	Klang.jubel()
	ruck(8)
	Hud.melde("✨ " .. t("irrlichtNeu", t("w_" .. d.id)), Color3.fromHex(Formeln.irrlicht[d.id].farbe))
end
function Meldung.glut(d)
	Klang.jubel()
	ruck(14)
	Hud.melde("🔥 " .. t("glutNeu", d.glut), F.warm)
end
function Meldung.belohnung(d)
	Klang.jubel()
	Hud.schwebe("+" .. Formeln.kurz(d.menge) .. " 🪙", F.gruen, true)
	if d.grund == "sammler" then
		Hud.melde(t("sammlerBesiegt"), F.gruen)
	end
end
function Meldung.offline(d)
	Klang.jubel()
	Hud.melde("🗼 " .. t("offline", Formeln.kurz(d.menge)), F.warm)
end
function Meldung.aufgabeFertig()
	Klang.stufe()
	Hud.melde("📜 " .. t("aufgabeFertig"), F.gruen)
end
function Meldung.passDanke()
	Klang.jubel()
	Hud.melde("💛 " .. t("passDanke"), F.warm)
end
function Meldung.gestohlen(d)
	Klang.griff()
	ruck(-12)
	Hud.melde(t("gestohlen", d.anzahl), F.rot)
end
function Meldung.griff() end
function Meldung.blitz(d)
	Sammler.blitz(d.wer)
end
function Meldung.treffer()
	Sammler.treffer()
end
function Meldung.sammlerWeg(d)
	if not d.besiegt then
		Hud.melde(t("sammlerEntkommen"), F.leise)
		return
	end
	local ort = Sammler.ort()
	local w = wurzel()
	if ort and w and (ort - w.Position).Magnitude < 250 then
		Lichter.regen(ort, w.Position, 12, F.warm)
	end
end
function Meldung.hellGeschenk(d)
	Hud.melde("☀️ " .. t("hellGeschenk", d.name), F.warm)
end

Netz.Meldung.OnClientEvent:Connect(function(art, daten)
	if Meldung[art] then
		Meldung[art](daten)
	end
end)
Netz.Stand.OnClientEvent:Connect(Zustand.nimm)

-- Der Spielstand kann noch laden: so lange fragen, bis er da ist
task.spawn(function()
	repeat
		Netz.Aktion:FireServer("bereit")
		task.wait(1)
	until Zustand.da
	-- einmal extra, falls der erste Stand vor der Begrüßung kam
	Netz.Aktion:FireServer("bereit")
end)

-- Münzen werden im Markt mit echten Nummern angeboten; im Testbetrieb hilft dieser Hinweis
if game:GetService("RunService"):IsStudio() and Werte.PASS.doppelt == 0 then
	print("[Wickhaven] Noch keine Game Passes eingetragen. Nummern kommen in ReplicatedStorage > Wickhaven > Werte.")
end
