-- Wickhaven – die Irrlichter, die hinter den Spielern herschweben. Nur Optik, läuft auf dem Gerät.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Bau = require(script.Parent.Bau)

local Begleiter = {}
local ordner = nil
local schwarm = {} -- [Player] = { text, { { teile, lage } } }
local DUNKEL = Color3.fromHex("2a2340")

local function teil(liste, form, groesse, farbe, stoff, versatz)
	local p = Bau.neu("Part", { Shape = form, Size = groesse, Color = farbe, Material = stoff, Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false, CastShadow = false, Parent = ordner })
	table.insert(liste, { p = p, v = versatz })
end

local BALL, BLOCK, ROLLE = Enum.PartType.Ball, Enum.PartType.Block, Enum.PartType.Cylinder
local GLATT, LEUCHT = Enum.Material.SmoothPlastic, Enum.Material.Neon
local function kopfschmuck(l, art, farbe)
	local hell = farbe:Lerp(Color3.new(1, 1, 1), 0.4)
	local steh = CFrame.Angles(0, 0, math.pi / 2)
	if art == "blatt" or art == "zweig" then
		teil(l, BLOCK, Vector3.new(0.12, 0.6, 0.12), Color3.fromHex("6b4a3a"), GLATT, CFrame.new(0, 0.95, 0))
		teil(l, BLOCK, Vector3.new(0.7, 0.12, 0.4), Color3.fromHex("6fbf63"), GLATT, CFrame.new(0.3, 1.2, 0) * CFrame.Angles(0, 0, 0.5))
	elseif art == "halm" then
		teil(l, ROLLE, Vector3.new(0.15, 2, 2), Color3.fromHex("e8c35a"), GLATT, CFrame.new(0, 0.62, 0) * steh)
		teil(l, ROLLE, Vector3.new(0.5, 1, 1), Color3.fromHex("d9ad45"), GLATT, CFrame.new(0, 0.9, 0) * steh)
	elseif art == "pilz" then
		teil(l, ROLLE, Vector3.new(0.4, 1.7, 1.7), Color3.fromHex("d9573f"), GLATT, CFrame.new(0, 0.75, 0) * steh)
		teil(l, BALL, Vector3.one * 0.35, Color3.fromHex("fff3da"), GLATT, CFrame.new(0.45, 0.98, -0.2))
	elseif art == "krone" or art == "flamme" or art == "stern" or art == "kristall" then
		for i = -1, 1 do
			teil(l, BLOCK, Vector3.new(0.28, if i == 0 then 0.9 else 0.6, 0.28), if art == "krone" then Color3.fromHex("ffd23f") else hell, if art == "krone" then GLATT else LEUCHT, CFrame.new(i * 0.38, 0.9 + (if i == 0 then 0.12 else 0), 0) * CFrame.Angles(0, 0, -i * 0.35))
		end
	elseif art == "muetze" then
		teil(l, ROLLE, Vector3.new(0.35, 1.35, 1.35), Color3.fromHex("d9573f"), GLATT, CFrame.new(0, 0.62, 0) * steh)
		teil(l, BALL, Vector3.one * 0.5, Color3.new(1, 1, 1), GLATT, CFrame.new(0, 1, 0))
	elseif art == "zapfen" or art == "horn" then
		for _, s in { -1, 1 } do
			teil(l, BLOCK, Vector3.new(0.2, 0.75, 0.2), hell, GLATT, CFrame.new(s * 0.42, 0.85, 0) * CFrame.Angles(0, 0, -s * 0.45))
		end
	elseif art == "ring" then
		for i = 0, 7 do
			local w = i / 8 * math.pi * 2
			teil(l, BLOCK, Vector3.new(0.75, 0.12, 0.16), hell, LEUCHT, CFrame.Angles(0.35, 0, 0.2) * CFrame.new(math.sin(w) * 1.05, 0, math.cos(w) * 1.05) * CFrame.Angles(0, w, 0))
		end
	elseif art == "muehle" then
		for i = 0, 3 do
			teil(l, BLOCK, Vector3.new(0.34, 0.62, 0.08), Color3.fromHex(if i % 2 == 0 then "ff9d4a" else "fff2d8"), GLATT, CFrame.new(0, 0.95, -0.35) * CFrame.Angles(0, 0, (i + 0.5) * math.pi / 2) * CFrame.new(0.12, 0.38, 0))
			l[#l].dreht = true
		end
		teil(l, BALL, Vector3.one * 0.26, Color3.fromHex("b5533f"), GLATT, CFrame.new(0, 0.95, -0.4))
	end
end

local function baue(id)
	local w = Formeln.irrlicht[id]
	local l, farbe = {}, Color3.fromHex(w.farbe)
	teil(l, BALL, Vector3.one * 1.45, farbe, LEUCHT, CFrame.new())
	for _, s in { -1, 1 } do
		teil(l, BALL, Vector3.one * 0.3, DUNKEL, GLATT, CFrame.new(s * 0.27, 0.1, -0.63))
		teil(l, BALL, Vector3.one * 0.24, farbe:Lerp(Color3.fromHex("ff7d8a"), 0.5), GLATT, CFrame.new(s * 0.48, -0.14, -0.53))
	end
	kopfschmuck(l, w.hut, farbe)
	return { teile = l, lage = nil }
end

local function raeume(spieler)
	local s = schwarm[spieler]
	if s then
		for _, b in s.liste do
			for _, t in b.teile do
				t.p:Destroy()
			end
		end
		schwarm[spieler] = nil
	end
end

function Begleiter.starte()
	ordner = Bau.neu("Folder", { Name = "Irrlichter", Parent = workspace })
	Players.PlayerRemoving:Connect(raeume)
	task.spawn(function()
		while true do
			task.wait(0.5)
			local hier = workspace.CurrentCamera.CFrame.Position
			for _, spieler in Players:GetPlayers() do
				local figur = spieler.Character
				local wurzel = figur and figur:FindFirstChild("HumanoidRootPart")
				local nah = wurzel and (wurzel.Position - hier).Magnitude < 160
				local text = if nah then spieler:GetAttribute("Irrlichter") or "" else ""
				local s = schwarm[spieler]
				if (s and s.text or "") ~= text then
					raeume(spieler)
					if text ~= "" then
						local liste = {}
						for _, id in string.split(text, ",") do
							if Formeln.irrlicht[id] and #liste < 4 then
								table.insert(liste, baue(id))
							end
						end
						schwarm[spieler] = { text = text, liste = liste }
					end
				end
			end
		end
	end)
	RunService.Heartbeat:Connect(Begleiter.bild)
end

function Begleiter.bild(dt)
	local zeit = os.clock()
	local teile, lagen = {}, {}
	for spieler, s in schwarm do
		local figur = spieler.Character
		local wurzel = figur and figur:FindFirstChild("HumanoidRootPart")
		if wurzel then
			for i, b in s.liste do
				local seite = (i - (#s.liste + 1) / 2) * 2.7
				local soll = wurzel.CFrame * CFrame.new(seite, 1.2 + math.sin(zeit * 2.3 + i * 1.9) * 0.5, 4.2 + (i % 2) * 0.8)
				local ist = b.lage
				if not ist or (ist.Position - soll.Position).Magnitude > 40 then
					b.lage = soll
				else
					b.lage = ist:Lerp(soll, math.min(1, dt * 6))
				end
				for _, t in b.teile do
					table.insert(teile, t.p)
					local v = t.v
					if t.dreht then
						local nabe = CFrame.new(0, 0.95, 0)
						v = nabe * CFrame.Angles(0, 0, zeit * 2.5) * nabe:Inverse() * v
					end
					table.insert(lagen, b.lage * v)
				end
			end
		end
	end
	if #teile > 0 then
		workspace:BulkMoveTo(teile, lagen, Enum.BulkMoveMode.FireCFrameChanged)
	end
end

return Begleiter
