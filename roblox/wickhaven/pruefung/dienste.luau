-- Wickhaven – Dienste der Attrappe: Spieler, Speicher, Käufe, Netz, Tweens, Skript-Umgebung.
local A = require("./attrappe")
local M, innen, R, task = A.M, A.innen, A.R, A.task

local function klon(v, tiefe)
	-- prüft, ob Roblox diesen Wert über ein RemoteEvent schicken kann
	assert((tiefe or 0) < 20, "zu tief verschachtelt")
	if type(v) ~= "table" or innen[v] then
		assert(type(v) ~= "function" and type(v) ~= "thread", "Funktionen kann man nicht senden")
		return v
	end
	local zahl, text, n = 0, 0, {}
	for k, w in v do
		if type(k) == "number" then
			zahl += 1
		else
			assert(type(k) == "string", "Schlüssel-Typ nicht sendbar: " .. type(k))
			text += 1
		end
		n[k] = klon(w, (tiefe or 0) + 1)
	end
	assert(zahl == 0 or text == 0, "gemischte Tabelle geht beim Senden kaputt")
	assert(zahl == #v or zahl == 0, "Liste mit Lücken geht beim Senden kaputt")
	return n
end

M.RemoteEvent = {
	FireServer = function(o, ...)
		local s, n = A.sig(o, "OnServerEvent"), table.pack(...)
		for i = 1, n.n do
			n[i] = klon(n[i])
		end
		s.feuer(A.ich, table.unpack(n, 1, n.n))
	end,
	FireClient = function(o, spieler, ...)
		assert(innen[spieler] and innen[spieler].klasse == "Player", "FireClient braucht einen Spieler")
		local n = table.pack(...)
		for i = 1, n.n do
			n[i] = klon(n[i])
		end
		A.gesendet = (A.gesendet or 0) + 1
		table.insert(A.post, { spieler, innen[o].e.Name, n })
		if spieler == A.ich then
			A.sig(o, "OnClientEvent").feuer(table.unpack(n, 1, n.n))
		end
	end,
	FireAllClients = function(o, ...)
		for _, s in M.Players.GetPlayers(A.dienst("Players")) do
			M.RemoteEvent.FireClient(o, s, ...)
		end
	end,
}
A.post = {}

M.Players = {
	GetPlayers = function(o)
		local l = {}
		for _, c in innen[o].k do
			if innen[c].klasse == "Player" then
				table.insert(l, c)
			end
		end
		return l
	end,
	GetPlayerByUserId = function(o, id)
		for _, c in M.Players.GetPlayers(o) do
			if c.UserId == id then
				return c
			end
		end
		return nil
	end,
	GetNameFromUserIdAsync = function(_, id)
		task.wait(0.05)
		return "Name" .. id
	end,
	GetPlayerFromCharacter = function(o, f)
		for _, c in M.Players.GetPlayers(o) do
			if c.Character == f then
				return c
			end
		end
		return nil
	end,
}
M.Player = {
	Kick = function(o, t)
		innen[o].gekickt = t or "?"
		A.geht(o)
	end,
	IsFriendsWithAsync = function(o, id)
		task.wait(0.1)
		return A.freunde and A.freunde[innen[o].e.UserId .. "-" .. id] == true
	end,
	RequestStreamAroundAsync = function(_, ort, _)
		assert(typeof(ort) == "Vector3", "Ort fehlt")
		task.wait(0.05)
	end,
}
M.Model = {
	PivotTo = function(o, cf)
		local w = M["*"].FindFirstChild(o, "HumanoidRootPart") or innen[o].e.PrimaryPart
		local alt = w and w.CFrame or innen[o].pivot or R.CFrame.new()
		innen[o].pivot = cf
		for _, t in A.nachfahren(o) do
			if A.istA(innen[t].klasse, "BasePart") then
				t.CFrame = cf * alt:Inverse() * t.CFrame
			end
		end
	end,
	GetPivot = function(o)
		local w = innen[o].e.PrimaryPart
		return w and w.CFrame or innen[o].pivot or R.CFrame.new()
	end,
}
M.BasePart = { GetPivot = function(o)
	return o.CFrame
end, PivotTo = function(o, cf)
	o.CFrame = cf
end }

---------------------------------------------------------------- Speicher
local function lager(name)
	assert(#name <= 50, "Speichername zu lang")
	A.speicher[name] = A.speicher[name] or {}
	return A.speicher[name]
end
local function ausfall()
	task.wait(0.08)
	if A.speicherAus then
		error("502: API Services rejected request (simuliert)")
	end
end
M.DataStoreService = {
	GetDataStore = function(_, n)
		assert(not A.unveroeffentlicht, "You must publish this place to the web to access DataStore. (simuliert)")
		local o = A.neu("DataStore")
		innen[o].lager = lager(n)
		return o
	end,
	GetOrderedDataStore = function(_, n)
		assert(not A.unveroeffentlicht, "You must publish this place to the web to access DataStore. (simuliert)")
		local o = A.neu("OrderedDataStore")
		innen[o].lager = lager(n)
		return o
	end,
}
M.GlobalDataStore = {
	UpdateAsync = function(o, key, f)
		assert(#key <= 50, "Schlüssel zu lang")
		ausfall()
		local l = innen[o].lager
		local alt = l[key] and A.serde.decode("json", l[key]) or nil
		local neu = f(alt)
		if neu == nil then
			return nil
		end
		klon(neu)
		local t = A.serde.encode("json", neu)
		assert(not t:find("null"), "NaN oder Unendlich im Spielstand: " .. t)
		assert(#t < 4194304, "Spielstand zu groß")
		l[key] = t
		A.geschrieben = (A.geschrieben or 0) + 1
		return A.serde.decode("json", t)
	end,
	SetAsync = function(o, key, v)
		ausfall()
		assert(innen[o].klasse ~= "OrderedDataStore" or (type(v) == "number" and v % 1 == 0), "Rangliste braucht ganze Zahlen")
		innen[o].lager[key] = v
	end,
}
M.OrderedDataStore = { GetSortedAsync = function(o, auf, n)
	ausfall()
	local l = {}
	for k, v in innen[o].lager do
		table.insert(l, { key = k, value = v })
	end
	table.sort(l, function(a, b)
		return if auf then a.value < b.value else a.value > b.value
	end)
	return { GetCurrentPage = function()
		return { table.unpack(l, 1, math.min(#l, n)) }
	end }
end }

---------------------------------------------------------------- Verschiedenes
M.HttpService = {
	GenerateGUID = function()
		A.guid = (A.guid or 0) + 1
		return "guid-" .. A.guid
	end,
	JSONEncode = function(_, v)
		return A.serde.encode("json", v)
	end,
	JSONDecode = function(_, v)
		return A.serde.decode("json", v)
	end,
}
M.RunService = {
	IsStudio = function()
		return A.studio == true
	end,
	IsClient = function()
		return true
	end,
	BindToRenderStep = function(o, n, _, f)
		innen[o].bind = innen[o].bind or {}
		innen[o].bind[n] = f
	end,
	UnbindFromRenderStep = function(o, n)
		innen[o].bind[n] = nil
	end,
}
M.MarketplaceService = {
	UserOwnsGamePassAsync = function(_, nutzer, id)
		task.wait(0.1)
		return A.paesse[nutzer .. "-" .. id] == true
	end,
	PromptGamePassPurchase = function(_, s, id)
		table.insert(A.kaeufe, { "pass", s, id })
	end,
	PromptProductPurchase = function(_, s, id)
		table.insert(A.kaeufe, { "produkt", s, id })
	end,
	GetProductInfoAsync = function(_, id, _)
		task.wait(0.1)
		return { Name = "P" .. id, PriceInRobux = 99 }
	end,
}
M.AnalyticsService = { LogOnboardingFunnelStepEvent = function(_, s, schritt, name)
	assert(innen[s] and type(schritt) == "number" and type(name) == "string")
	A.trichter = A.trichter or {}
	table.insert(A.trichter, schritt .. ":" .. name)
end }
M.WorldRoot = { BulkMoveTo = function(_, teile, lagen, art)
	assert(#teile == #lagen and typeof(art) == "EnumItem", "BulkMoveTo: Listen ungleich lang")
	for i, t in teile do
		assert(innen[t] and typeof(lagen[i]) == "CFrame", "BulkMoveTo: CFrame erwartet")
		innen[t].e.CFrame = lagen[i]
	end
end }
M.Workspace = { GetServerTimeNow = function()
	return A.start + A.zeit
end }
M.DataModel = { GetService = function(_, n)
	return A.dienst(n)
end, BindToClose = function(_, f)
	A.beimSchliessen = f
end, IsLoaded = function()
	return true
end }
M.CollectionService = {
	GetTagged = function(_, t)
		local l = {}
		for _, x in A.nachfahren(A.game) do
			if innen[x].marken[t] then
				table.insert(l, x)
			end
		end
		return l
	end,
	GetInstanceAddedSignal = function(o, t)
		return A.sig(o, "+" .. t)
	end,
	GetInstanceRemovedSignal = function(o, t)
		return A.sig(o, "-" .. t)
	end,
}
M.TweenService = { Create = function(_, o, info, ziel)
	assert(innen[o], "Tween braucht eine Instanz")
	assert(type(info) == "table" and info.__art == "TweenInfo", "TweenInfo fehlt")
	for n in ziel do
		local d = A.mitglied(innen[o].klasse, n)
		assert(d and d[1] == "P", n .. " ist keine Eigenschaft von " .. innen[o].klasse)
	end
	local t = A.neu("Tween")
	innen[t].spiele = function()
		task.delay(info.Time * ((info.RepeatCount or 0) < 0 and 1 or 1 + (info.RepeatCount or 0)), function()
			if not innen[t].aus then
				for n, v in ziel do
					o[n] = v
				end
				A.sig(t, "Completed").feuer(R.Enum.PlaybackState.Completed)
			end
		end)
	end
	return t
end }
M.TweenBase = { Play = function(o)
	innen[o].aus = false
	innen[o].spiele()
end, Cancel = function(o)
	innen[o].aus = true
end }
M.Tween = M.TweenBase
M.Sound = { Play = function(o)
	A.toene = (A.toene or 0) + 1
	innen[o].e.Playing = true
end, Stop = function(o)
	innen[o].e.Playing = false
end }
M.ParticleEmitter = { Emit = function(_, n)
	assert(type(n) == "number")
end }
M.Debris = { AddItem = function(_, o, t)
	task.delay(t or 10, function()
		if innen[o].eltern then
			M["*"].Destroy(o)
		end
	end)
end }
M.Camera = { WorldToViewportPoint = function(_, v)
	assert(typeof(v) == "Vector3")
	return R.Vector3.new(400, 200, 30), true
end, WorldToScreenPoint = function(_, v)
	assert(typeof(v) == "Vector3")
	return R.Vector3.new(400, 200, 30), true
end }
M.UserInputService = { GetLastInputType = function()
	return R.Enum.UserInputType.Touch
end }
M.ContextActionService = { BindAction = function(_, n, f)
	A.tasten = A.tasten or {}
	A.tasten[n] = f
end }
M.GuiService = { GetGuiInset = function()
	return R.Vector2.new(0, 58), R.Vector2.zero
end }
M.StarterGui = { SetCoreGuiEnabled = function() end, SetCore = function() end }

---------------------------------------------------------------- Spiel aufbauen
A.game = A.neu("DataModel")
local G = A.game
local workspace = A.dienst("Workspace")

local Zufall = {}
Zufall.__index = Zufall
function Zufall.NextInteger(s, a, b)
	assert(a <= b and a % 1 == 0 and b % 1 == 0, "NextInteger-Grenzen")
	s.x = (s.x * 1103515245 + 12345) % 2147483648
	return a + math.floor(s.x / 2147483648 * (b - a + 1))
end
function Zufall.NextNumber(s, a, b)
	s.x = (s.x * 1103515245 + 12345) % 2147483648
	return (a or 0) + s.x / 2147483648 * ((b or 1) - (a or 0))
end

--- Umgebung, in der die echten Spielskripte laufen.
function A.umgebung(skript)
	local u = {}
	for _, n in { "Vector3", "Vector2", "CFrame", "Color3", "UDim2", "UDim", "ColorSequence", "ColorSequenceKeypoint", "NumberSequence", "NumberSequenceKeypoint", "NumberRange", "Enum", "Rect", "Font", "BrickColor" } do
		u[n] = R[n]
	end
	u.TweenInfo = { new = function(t, stil, richtung, wdh, zurueck, warte)
		assert(type(t) == "number")
		return { __art = "TweenInfo", Time = t, EasingStyle = stil, EasingDirection = richtung, RepeatCount = wdh or 0, Reverses = zurueck, DelayTime = warte or 0 }
	end }
	u.Random = { new = function(s)
		return setmetatable({ x = math.floor(s or 42) % 2147483648, __art = "Random" }, Zufall)
	end }
	u.Instance = { new = A.instanzNeu }
	u.game, u.workspace, u.script, u.task = G, workspace, skript, task
	u.typeof = A.typeof
	u.os = setmetatable({ clock = function()
		return A.zeit
	end, time = function()
		return math.floor(A.start + A.zeit) + (A.tagPlus or 0)
	end }, { __index = os })
	u.warn = function(...)
		local t = {}
		for _, v in { ... } do
			table.insert(t, tostring(v))
		end
		table.insert(A.warnungen, table.concat(t, " "))
	end
	u.require = function(m)
		local i = innen[m]
		assert(i and i.klasse == "ModuleScript", "require braucht ein ModuleScript")
		if not i.geladen then
			assert(not i.laedt, "Module laden sich gegenseitig: " .. i.e.Name)
			i.laedt = true
			i.geladen = { A.starteSkript(m) }
			assert(#i.geladen == 1, "Modul muss genau einen Wert liefern: " .. i.e.Name)
		end
		return i.geladen[1]
	end
	return u
end
function A.starteSkript(s)
	local code = A.luau.compile(innen[s].quelle, { debugLevel = 2 })
	return A.luau.load(code, { debugName = innen[s].e.Name, environment = A.umgebung(s), injectGlobals = true })()
end

--- Liest einen Ordner wie Rojo ein.
function A.ordner(pfad, name, eltern)
	local haupt, art
	for _, d in A.fs.readDir(pfad) do
		if d:match("^init%.") then
			haupt, art = d, if d:find("server") then "Script" elseif d:find("client") then "LocalScript" else "ModuleScript"
		end
	end
	local o = A.neu(art or "Folder")
	innen[o].e.Name = name
	if haupt then
		innen[o].quelle = A.fs.readFile(pfad .. "/" .. haupt)
	end
	for _, d in A.fs.readDir(pfad) do
		if d ~= haupt and d:match("%.luau$") then
			local m = A.neu("ModuleScript")
			innen[m].e.Name = d:gsub("%.luau$", "")
			innen[m].quelle = A.fs.readFile(pfad .. "/" .. d)
			m.Parent = o
		end
	end
	o.Parent = eltern
	return o
end

function A.baue(wurzel)
	local rs = A.dienst("ReplicatedStorage")
	A.ordner(wurzel .. "/src/shared", "Wickhaven", rs)
	local netz = A.instanzNeu("Folder", rs)
	netz.Name = "Netz"
	for _, n in { "Aktion", "Stand", "Meldung" } do
		A.instanzNeu("RemoteEvent", netz).Name = n
	end
	A.instanzNeu("Folder", rs).Name = "Welt"
	A.server = A.ordner(wurzel .. "/src/server", "Spiel", A.dienst("ServerScriptService"))
	A.klient = A.ordner(wurzel .. "/src/client", "Spiel", A.dienst("StarterPlayer"))
	A.dienst("CollectionService")
	return rs
end

---------------------------------------------------------------- Spieler
function A.figur(s, ort)
	local f = A.instanzNeu("Model")
	f.Name = s.Name
	for _, n in { "HumanoidRootPart", "Head" } do
		local t = A.instanzNeu("Part", f)
		t.Name = n
		t.CFrame = R.CFrame.new(ort or R.Vector3.new(30.5, 16.5, -52.8))
	end
	A.instanzNeu("Humanoid", f)
	f.Parent = workspace
	s.Character = f
	A.sig(s, "CharacterAdded").feuer(f)
	return f
end
function A.kommt(name, id)
	local s = A.neu("Player")
	innen[s].e.Name, innen[s].e.DisplayName, innen[s].e.UserId = name, name, id
	A.neu("PlayerGui").Parent = s
	s.Parent = A.dienst("Players")
	A.sig(A.dienst("Players"), "PlayerAdded").feuer(s)
	task.delay(0.2, A.figur, s)
	return s
end
function A.geht(s)
	A.sig(A.dienst("Players"), "PlayerRemoving").feuer(s)
	if innen[s].e.Character then
		M["*"].Destroy(innen[s].e.Character)
	end
	s.Parent = nil
end
M.PlayerGui = {}
return A
