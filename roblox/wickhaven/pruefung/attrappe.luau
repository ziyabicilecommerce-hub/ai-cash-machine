-- Wickhaven – kleine Roblox-Attrappe zum Testen ohne Studio.
-- Prüft jede Eigenschaft, Methode und jedes Ereignis gegen die echte Roblox-Schnittstelle (api.json)
-- und lässt Zeit künstlich schnell laufen. Physik und Grafik gibt es hier nicht.
local fs, serde, luau, R = require("@lune/fs"), require("@lune/serde"), require("@lune/luau"), require("@lune/roblox")

local A = { zeit = 0, start = 1798900000, fehler = {}, warnungen = {}, speicher = {}, speicherAus = false, kaeufe = {}, paesse = {}, tempo = 1 / 20 }
-- zweites Argument der Tests: Pfad zur api.json (aus Robloxs API-Dump erzeugt)
local api = serde.decode("json", fs.readFile(require("@lune/process").args[2]))

local gemerkt = {}
local function mitglied(klasse, name)
	local g = gemerkt[klasse]
	if not g then
		g = {}
		gemerkt[klasse] = g
	end
	local d = g[name]
	if d == nil then
		local kl = klasse
		d = false
		while kl and api.klassen[kl] do
			if api.klassen[kl].m[name] then
				d = api.klassen[kl].m[name]
				break
			end
			kl = api.klassen[kl].s
		end
		g[name] = d
	end
	return d or nil
end
local function istA(klasse, ziel)
	while klasse do
		if klasse == ziel then
			return true
		end
		klasse = api.klassen[klasse] and api.klassen[klasse].s
	end
	return false
end

---------------------------------------------------------------- Zeitplaner
local faeden = {}
local function melde(f, co)
	table.insert(A.fehler, debug.traceback(co, tostring(f)))
end
local function weiter(co, ...)
	local r = table.pack(coroutine.resume(co, ...))
	if not r[1] then
		melde(r[2], co)
	end
end
local task = {}
function task.spawn(f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	weiter(co, ...)
	return co
end
function task.defer(f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	table.insert(faeden, { bei = A.zeit, co = co, n = table.pack(...) })
	return co
end
function task.delay(s, f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	table.insert(faeden, { bei = A.zeit + (s or 0), co = co, n = table.pack(...) })
	return co
end
function task.wait(s)
	local seit = A.zeit
	table.insert(faeden, { bei = A.zeit + math.max(s or 0, 0), co = coroutine.running(), n = { n = 0 }, gewartet = true })
	coroutine.yield()
	return A.zeit - seit
end
function task.cancel(co)
	for i = #faeden, 1, -1 do
		if faeden[i].co == co then
			table.remove(faeden, i)
		end
	end
	if coroutine.status(co) == "suspended" then
		coroutine.close(co)
	end
end
A.task = task

---------------------------------------------------------------- Ereignisse
local function signal()
	local s = { l = {} }
	local verb = { __index = { Disconnect = function(v)
		v.Connected = false
		v.s.l[v] = nil
	end } }
	function s.Connect(_, f)
		assert(type(f) == "function", "Connect braucht eine Funktion")
		local v = setmetatable({ f = f, s = s, Connected = true }, verb)
		s.l[v] = true
		return v
	end
	function s.Once(_, f)
		local v
		v = s:Connect(function(...)
			v:Disconnect()
			f(...)
		end)
		return v
	end
	function s.Wait(_)
		local co = coroutine.running()
		s:Once(function(...)
			task.defer(co, ...)
		end)
		return coroutine.yield()
	end
	function s.feuer(...)
		for v in table.clone(s.l) do
			if v.Connected then
				task.spawn(v.f, ...)
			end
		end
	end
	return s
end
A.signal = signal

---------------------------------------------------------------- Instanzen
local innen = setmetatable({}, { __mode = "k" })
local M, Inst = {}, {}
local dienste = {}
local erlaubteTypen = { float = "number", double = "number", int = "number", int64 = "number", string = "string", bool = "boolean", Content = "string", ContentId = "string" }
local VORGABE = { Size = { Part = R.Vector3.new(4, 1.2, 2) }, Visible = true, Enabled = true, WalkSpeed = 16, Health = 100, MaxHealth = 100, Volume = 0.5, PlaybackSpeed = 1, AbsoluteSize = R.Vector2.new(844, 390), AbsolutePosition = R.Vector2.zero, AbsoluteContentSize = R.Vector2.new(100, 300), Transparency = 0, TextTransparency = 0, BackgroundTransparency = 0, Scale = 1, Looped = false, TouchEnabled = true, KeyboardEnabled = false, GamepadEnabled = false, FieldOfView = 70, ViewportSize = R.Vector2.new(844, 390), LocalTransparencyModifier = 0, CanCollide = true, Archivable = true, Text = "", Image = "", LayoutOrder = 0, ZIndex = 1, Active = false, CameraMinZoomDistance = 0.5 }

local function neu(klasse)
	local o = setmetatable({}, Inst)
	innen[o] = { klasse = klasse, e = { Name = klasse }, k = {}, sig = {}, attr = {}, marken = {} }
	return o
end
A.neu = neu
local function ist(o)
	return innen[o] ~= nil
end
local function artVon(v)
	if ist(v) then
		return "Instance"
	end
	return typeof(v)
end
A.typeof = function(v)
	local t = type(v)
	if t == "table" then
		if ist(v) then
			return "Instance"
		end
		return if v.__art then v.__art else "table"
	end
	return typeof(v)
end

local function sig(o, name)
	local i = innen[o]
	i.sig[name] = i.sig[name] or signal()
	return i.sig[name]
end
A.sig = sig
local function geaendert(o, name)
	local i = innen[o]
	if i.sig["~" .. name] then
		i.sig["~" .. name].feuer()
	end
	if i.sig.Changed then
		i.sig.Changed.feuer(name)
	end
end
local function nachfahren(o, l)
	l = l or {}
	for _, c in innen[o].k do
		table.insert(l, c)
		nachfahren(c, l)
	end
	return l
end
local function setzeEltern(o, neuer)
	local i = innen[o]
	if i.weg and neuer then
		error("The Parent property of " .. i.e.Name .. " is locked (zerstört)")
	end
	if i.eltern == neuer then
		return
	end
	if i.eltern then
		local l = innen[i.eltern].k
		table.remove(l, table.find(l, o))
		if innen[i.eltern].sig.ChildRemoved then
			innen[i.eltern].sig.ChildRemoved.feuer(o)
		end
	end
	i.eltern = neuer
	if neuer then
		table.insert(innen[neuer].k, o)
		if innen[neuer].sig.ChildAdded then
			innen[neuer].sig.ChildAdded.feuer(o)
		end
		local cs = dienste.CollectionService
		for _, x in { o, table.unpack(nachfahren(o)) } do
			for m in innen[x].marken do
				if cs and innen[cs].sig["+" .. m] then
					innen[cs].sig["+" .. m].feuer(x)
				end
			end
		end
	end
	if i.sig.AncestryChanged then
		i.sig.AncestryChanged.feuer(o, neuer)
	end
end

Inst.__index = function(o, name)
	local i = innen[o]
	if name == "ClassName" then
		return i.klasse
	elseif name == "Parent" then
		return i.eltern
	end
	local d = mitglied(i.klasse, name)
	if d then
		if d[5] == 1 then
			error(name .. " von " .. i.klasse .. " darf ein Skript nicht lesen")
		end
		if d[6] == 1 and name ~= "Font" then
			table.insert(A.warnungen, "veraltet: " .. i.klasse .. "." .. name)
		end
		if d[1] == "F" then
			local f = (M[i.klasse] and M[i.klasse][name]) or M["*"][name] or d.f
			if not f then
				for k, l in M do
					if istA(i.klasse, k) and l[name] then
						f = l[name]
					end
				end
			end
			if not f then
				error("Attrappe kennt " .. i.klasse .. ":" .. name .. " noch nicht")
			end
			d.f = f
			return f
		elseif d[1] == "E" then
			return sig(o, name)
		end
		if name == "Position" and i.e.CFrame then
			return i.e.CFrame.Position
		end
		local v = i.e[name]
		if v == nil then
			v = VORGABE[name]
			if type(v) == "table" and not ist(v) and v[i.klasse] then
				v = v[i.klasse]
			elseif name == "Size" then
				v = if istA(i.klasse, "GuiObject") then R.UDim2.new() else R.Vector3.new(4, 1.2, 2)
			end
			if v == nil then
				local t = d[3]
				v = if d[2] == "Class" then nil elseif t == "Vector3" then R.Vector3.zero elseif t == "CFrame" then R.CFrame.new() elseif t == "Color3" then R.Color3.new(1, 1, 1) elseif t == "UDim2" then R.UDim2.new() elseif t == "Vector2" then R.Vector2.zero elseif erlaubteTypen[t] == "number" then 0 elseif erlaubteTypen[t] == "boolean" then false elseif erlaubteTypen[t] == "string" then "" else nil
			end
		end
		return v
	end
	for _, c in i.k do
		if innen[c].e.Name == name then
			return c
		end
	end
	error(tostring(name) .. " is not a valid member of " .. i.klasse .. ' "' .. i.e.Name .. '"', 2)
end
Inst.__newindex = function(o, name, v)
	local i = innen[o]
	if name == "Parent" then
		if v ~= nil and not ist(v) then
			error("Parent braucht eine Instanz")
		end
		setzeEltern(o, v)
		return
	end
	local d = mitglied(i.klasse, name)
	if not d or d[1] == "F" or d[1] == "E" then
		error(tostring(name) .. " is not a valid member of " .. i.klasse .. ' "' .. i.e.Name .. '"', 2)
	end
	if d[4] == 1 then
		error(name .. " von " .. i.klasse .. " ist schreibgeschützt", 2)
	end
	if d[1] == "P" and v ~= nil then
		local soll, ok, t = d[3], true, artVon(v)
		if d[2] == "Enum" then
			ok = t == "EnumItem" and tostring(v):find("Enum." .. soll .. ".", 1, true) ~= nil
		elseif d[2] == "Class" then
			ok = t == "Instance" and istA(innen[v].klasse, soll)
		elseif erlaubteTypen[soll] then
			ok = t == erlaubteTypen[soll] and v == v or (soll == "string" and t == "number")
		elseif d[2] == "DataType" then
			ok = t == soll or (type(v) == "table" and v.__art == soll) or t == "table"
		end
		if not ok then
			error(`{i.klasse}.{name} erwartet {soll}, bekam {t} ({tostring(v)})`, 2)
		end
	elseif d[1] == "P" and d[2] ~= "Class" then
		error(`{i.klasse}.{name} darf nicht nil sein`, 2)
	end
	local alt = i.e[name]
	if name == "Position" and istA(i.klasse, "BasePart") then
		i.e.CFrame = (i.e.CFrame or R.CFrame.new()).Rotation + v
	end
	i.e[name] = v
	if alt ~= v then
		geaendert(o, name)
	end
end
Inst.__tostring = function(o)
	return innen[o].e.Name
end

M["*"] = {
	IsA = function(o, k)
		assert(api.klassen[k], "Klasse unbekannt: " .. tostring(k))
		return istA(innen[o].klasse, k)
	end,
	GetChildren = function(o)
		return table.clone(innen[o].k)
	end,
	GetDescendants = function(o)
		return nachfahren(o)
	end,
	FindFirstChild = function(o, n, tief)
		for _, c in if tief then nachfahren(o) else innen[o].k do
			if innen[c].e.Name == n then
				return c
			end
		end
		return nil
	end,
	FindFirstChildOfClass = function(o, n)
		for _, c in innen[o].k do
			if innen[c].klasse == n then
				return c
			end
		end
		return nil
	end,
	FindFirstChildWhichIsA = function(o, n, tief)
		for _, c in if tief then nachfahren(o) else innen[o].k do
			if istA(innen[c].klasse, n) then
				return c
			end
		end
		return nil
	end,
	WaitForChild = function(o, n, frist)
		local ende = A.zeit + (frist or 30)
		while true do
			local c = M["*"].FindFirstChild(o, n)
			if c then
				return c
			end
			if A.zeit >= ende then
				if not frist then
					error("Infinite yield possible on " .. innen[o].e.Name .. ":WaitForChild(" .. n .. ")")
				end
				return nil
			end
			task.wait(0.05)
		end
	end,
	IsDescendantOf = function(o, v)
		local e = innen[o].eltern
		while e do
			if e == v then
				return true
			end
			e = innen[e].eltern
		end
		return false
	end,
	Destroy = function(o)
		for _, c in table.clone(innen[o].k) do
			M["*"].Destroy(c)
		end
		if innen[o].sig.Destroying then
			innen[o].sig.Destroying.feuer()
		end
		setzeEltern(o, nil)
		innen[o].weg = true
		for _, s in innen[o].sig do
			for v in table.clone(s.l) do
				v:Disconnect()
			end
		end
	end,
	ClearAllChildren = function(o)
		for _, c in table.clone(innen[o].k) do
			M["*"].Destroy(c)
		end
	end,
	Clone = function(o)
		local i = innen[o]
		local n = neu(i.klasse)
		innen[n].e, innen[n].attr, innen[n].marken = table.clone(i.e), table.clone(i.attr), table.clone(i.marken)
		for _, c in i.k do
			setzeEltern(M["*"].Clone(c), n)
		end
		return n
	end,
	SetAttribute = function(o, n, v)
		assert(type(n) == "string" and #n <= 100 and n:match("^[%w_]+$"), "Attributname ungültig")
		local t = artVon(v)
		assert(v == nil or table.find({ "string", "boolean", "number", "Vector3", "Vector2", "Color3", "UDim2", "UDim", "CFrame", "EnumItem" }, t), "Attribut-Typ nicht erlaubt: " .. t)
		local i = innen[o]
		if i.attr[n] ~= v then
			i.attr[n] = v
			if i.sig["@" .. n] then
				i.sig["@" .. n].feuer()
			end
			if i.sig.AttributeChanged then
				i.sig.AttributeChanged.feuer(n)
			end
		end
	end,
	GetAttribute = function(o, n)
		return innen[o].attr[n]
	end,
	GetAttributeChangedSignal = function(o, n)
		return sig(o, "@" .. n)
	end,
	GetPropertyChangedSignal = function(o, n)
		local d = mitglied(innen[o].klasse, n)
		assert(d and d[1] == "P", n .. " ist keine Eigenschaft von " .. innen[o].klasse)
		return sig(o, "~" .. n)
	end,
	HasTag = function(o, t)
		return innen[o].marken[t] == true
	end,
	AddTag = function(o, t)
		innen[o].marken[t] = true
	end,
	GetFullName = function(o)
		return innen[o].e.Name
	end,
}
A.M, A.innen, A.nachfahren = M, innen, nachfahren

function A.instanzNeu(klasse, eltern)
	local k = api.klassen[klasse]
	assert(k, "Unable to create an Instance of type " .. tostring(klasse))
	assert(k.n == 0, klasse .. " kann man nicht erzeugen")
	local o = neu(klasse)
	if eltern then
		setzeEltern(o, eltern)
	end
	return o
end

function A.dienst(name)
	if not dienste[name] then
		assert(api.klassen[name], name .. " ist kein Dienst")
		dienste[name] = neu(name)
		setzeEltern(dienste[name], A.game)
	end
	return dienste[name]
end

---------------------------------------------------------------- Zeit laufen lassen
function A.lauf(sekunden)
	local ende = A.zeit + sekunden
	local rs = A.dienst("RunService")
	while A.zeit < ende do
		A.zeit += A.tempo
		for _, n in { "PreRender", "RenderStepped", "Stepped", "Heartbeat", "PostSimulation", "PreSimulation" } do
			if innen[rs].sig[n] then
				innen[rs].sig[n].feuer(if n == "Stepped" then A.zeit else A.tempo, A.tempo)
			end
		end
		for _, b in innen[rs].bind or {} do
			task.spawn(b, A.tempo)
		end
		local dran = {}
		for i = #faeden, 1, -1 do
			if faeden[i].bei <= A.zeit then
				table.insert(dran, 1, table.remove(faeden, i))
			end
		end
		table.sort(dran, function(a, b)
			return a.bei < b.bei
		end)
		for _, f in dran do
			if coroutine.status(f.co) == "suspended" then
				weiter(f.co, table.unpack(f.n, 1, f.n.n))
			end
		end
	end
end

A.R, A.luau, A.fs, A.serde, A.dienste, A.istA, A.artVon, A.mitglied = R, luau, fs, serde, dienste, istA, artVon, mitglied
return A
