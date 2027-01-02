-- Wickhaven – alles an der Spielfigur: Lauftempo, Laterne am Gürtel, VIP-Schild, sicheres Versetzen.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Punkte = require(ReplicatedStorage.Wickhaven.Punkte)
local Schutz = require(script.Parent.Schutz)
local Lohn = require(script.Parent.Lohn)

local Figur = {}

local function laternenArt(p)
	for _, l in Werte.LATERNEN do
		if l.id == p.daten.laterne then
			return l
		end
	end
	return Werte.LATERNEN[1]
end

function Figur.laterneErlaubt(p, id)
	for _, l in Werte.LATERNEN do
		if l.id == id then
			return (not l.glut or p.daten.glut >= l.glut) and (not l.tag or p.daten.sternlaterne) and (not l.vip or p.pass.vip == true)
		end
	end
	return false
end

local function teil(name, groesse, farbe, material, versatz, wurzel, modell)
	local t = Instance.new("Part")
	t.Name = name
	t.Size = groesse
	t.Color = farbe
	t.Material = material
	t.CanCollide = false
	t.CanTouch = false
	t.CanQuery = false
	t.Massless = true
	t.CastShadow = false
	t.CFrame = wurzel.CFrame * versatz
	local naht = Instance.new("WeldConstraint")
	naht.Part0 = wurzel
	naht.Part1 = t
	naht.Parent = t
	t.Parent = modell
	return t
end

--- Baut die Laterne neu (beim Erscheinen und beim Wechsel).
function Figur.laterne(p)
	local wurzel, _, figur = Schutz.wurzel(p.player)
	if not wurzel then
		return
	end
	local alt = figur:FindFirstChild("Laterne")
	if alt then
		alt:Destroy()
	end
	if not Figur.laterneErlaubt(p, p.daten.laterne) then
		p.daten.laterne = "messing"
	end
	local farbe = Color3.fromHex(laternenArt(p).farbe)
	local dunkel = Color3.fromRGB(58, 49, 80)
	local m = Instance.new("Model")
	m.Name = "Laterne"
	local ort = CFrame.new(1.7, -0.9, -0.5)
	teil("Glas", Vector3.new(0.8, 1, 0.8), farbe, Enum.Material.Neon, ort, wurzel, m)
	teil("Boden", Vector3.new(1.05, 0.2, 1.05), dunkel, Enum.Material.SmoothPlastic, ort * CFrame.new(0, -0.58, 0), wurzel, m)
	teil("Dach", Vector3.new(1.05, 0.25, 1.05), dunkel, Enum.Material.SmoothPlastic, ort * CFrame.new(0, 0.6, 0), wurzel, m)
	teil("Griff", Vector3.new(0.18, 0.5, 0.5), dunkel, Enum.Material.SmoothPlastic, ort * CFrame.new(0, 0.95, 0), wurzel, m)
	local schein = Instance.new("PointLight")
	schein.Name = "Schein"
	schein.Color = farbe
	schein.Range = 18
	schein.Brightness = 1.3
	schein.Shadows = false
	schein.Parent = m.Glas
	m.Parent = figur
end

function Figur.vipSchild(p)
	local _, _, figur = Schutz.wurzel(p.player)
	local kopf = figur and figur:FindFirstChild("Head")
	if not kopf or kopf:FindFirstChild("VipSchild") or not p.pass.vip then
		return
	end
	local b = Instance.new("BillboardGui")
	b.Name = "VipSchild"
	b.Size = UDim2.fromScale(3.4, 0.9)
	b.StudsOffset = Vector3.new(0, 2.6, 0)
	b.MaxDistance = 70
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Text = "⭐ VIP"
	t.TextScaled = true
	t.Font = Enum.Font.FredokaOne
	t.TextColor3 = Color3.fromRGB(255, 211, 63)
	t.TextStrokeTransparency = 0.3
	t.Parent = b
	b.Parent = kopf
end

function Figur.tempo(p)
	local _, mensch = Schutz.wurzel(p.player)
	if mensch then
		mensch.WalkSpeed = Formeln.tempo(Lohn.stand(p))
	end
end

--- Setzt die Figur sicher an einen Ort; der Bereich wird vorher geladen.
function Figur.versetze(player, ort, blick)
	task.spawn(function()
		pcall(function()
			player:RequestStreamAroundAsync(ort, 2)
		end)
		local wurzel, _, figur = Schutz.wurzel(player)
		if not wurzel then
			return
		end
		local cf = if blick and (Vector3.new(blick.X, ort.Y, blick.Z) - ort).Magnitude > 1 then CFrame.lookAt(ort, Vector3.new(blick.X, ort.Y, blick.Z)) else CFrame.new(ort)
		figur:PivotTo(cf)
		wurzel.AssemblyLinearVelocity = Vector3.zero
		wurzel.AssemblyAngularVelocity = Vector3.zero
	end)
end

--- Sicherer Platz in einer Zone: neben dem Lichtturm, auf der Seite zum Hafen.
function Figur.ankunft(zone)
	if zone == 0 then
		return Punkte.start + Vector3.new(0, 3, 0), Punkte.abgabe[0].p
	end
	local a = Punkte.abgabe[zone]
	local heim = Vector3.new(-a.p.X, 0, -a.p.Z).Unit
	return a.p + heim * (a.r + 3.5) + Vector3.new(0, 3.5, 0), a.p
end

return Figur
