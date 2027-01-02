-- Wickhaven – Server-Test: lune run pruefung/server.luau <Spielordner> <api.json>
local process = require("@lune/process")
local A = require("./dienste")
local rs = A.baue(process.args[1])
local V3, innen = A.R.Vector3, A.innen
local gut, schlecht = 0, 0
local function pruefe(was, ok, mehr)
	if ok then
		gut += 1
	else
		schlecht += 1
		print("FEHLER: " .. was .. (if mehr ~= nil then " – " .. tostring(mehr) else ""))
	end
end
local Werte = (A.umgebung(nil).require)(rs.Wickhaven.Werte)
Werte.PASS = { doppelt = 11, vip = 12, laterne = 13, magnet = 14, platz = 15 }
Werte.PRODUKT = { start = 21, muenzenS = 22, muenzenM = 23, muenzenL = 24, schub = 25, hell = 26 }
local P = (A.umgebung(nil).require)(rs.Wickhaven.Punkte)
local F = (A.umgebung(nil).require)(rs.Wickhaven.Formeln)
A.task.spawn(A.starteSkript, A.server)
local Profil = (A.umgebung(nil).require)(A.server.Profil)
local Ereignisse = (A.umgebung(nil).require)(A.server.Ereignisse)
local function als(s, ...)
	A.ich = s
	rs.Netz.Aktion:FireServer(...)
	A.ich = nil
end
local function hin(s, ort)
	s.Character.HumanoidRootPart.CFrame = A.R.CFrame.new(ort)
end
local function letzte(s, art)
	for i = #A.post, 1, -1 do
		local e = A.post[i]
		if e[1] == s and e[2] == "Meldung" and e[3][1] == art then
			return e[3][2]
		end
	end
	return nil
end

A.freunde = { ["2-1"] = true, ["1-2"] = true }
local a = A.kommt("Anna", 1)
A.lauf(1)
local pa = Profil.von(a)
pruefe("Spielstand geladen", pa ~= nil)
pruefe("Laterne sitzt an der Figur", a.Character:FindFirstChild("Laterne") ~= nil)
als(a, "bereit")
---------------------------------------------------------------- Einstieg
for nr, ort in P.lichter[0] do
	hin(a, ort)
	als(a, "sammeln", 0, { nr })
	A.lauf(0.3)
end
pruefe("Tasche ist voll, nicht überfüllt", pa.licht == 12, pa.licht)
pruefe("Einweisung Schritt 2", pa.daten.einweisung == 2, pa.daten.einweisung)
hin(a, P.abgabe[0].p + V3.new(16, 3, 0))
A.lauf(0.5)
pruefe("Abgabe gibt 12 Münzen", pa.daten.muenzen == 12 and pa.licht == 0, pa.daten.muenzen)
als(a, "stufe", "kraft", 1)
A.lauf(0.3)
pruefe("erste Verbesserung gekauft", pa.daten.stufen.kraft == 1 and pa.daten.muenzen == 4 and pa.daten.einweisung == 4)
hin(a, P.abgabe[1].p + V3.new(20, 3, 0))
A.lauf(0.5)
pruefe("Einweisung fertig", pa.daten.einweisung == 5, pa.daten.einweisung)
---------------------------------------------------------------- Betrugsversuche
local vorher = pa.daten.muenzen
local nan = 0 / 0
for _, w in { { "sammeln", 1, { nan } }, { "sammeln", nan, { 1 } }, { "sammeln", 1, { 1.5 } }, { "sammeln", 1, { -3 } }, { "sammeln", 1, "x" }, { "sammeln", 99, { 1 } }, { "sammeln" }, { "stufe", "kraft", 1e9 }, { "stufe", "quatsch", 1 }, { "stufe", 5, 1 }, { "stufe", "kraft", -5 }, { "insel", 6 }, { "insel", "2" }, { "reise", 6 }, { "reise", nan }, { "irrlicht", "komet" }, { "irrlicht", {} }, { "mitnehmen", "nova" }, { "glut" }, { "laterne", "gold" }, { "laterne", "stern" }, { "einstellung", "muenzen", true }, { "kauf", "pass", "gibtsnicht" }, { "aufgabe", 7 }, { "aufgabe", 1 }, { "gibtsnicht" }, { 5 }, { "sende" } } do
	als(a, table.unpack(w))
	A.lauf(0.4)
end
pruefe("Betrug bringt nichts", pa.daten.muenzen <= vorher and pa.daten.zone == 1 and pa.daten.laterne == "messing" and pa.licht == 0)
hin(a, P.lichter[1][1] + V3.new(60, 0, 0))
als(a, "sammeln", 1, { 1 })
A.lauf(0.3)
pruefe("Licht aus der Ferne wird abgelehnt", pa.licht == 0)
hin(a, P.lichter[1][1])
als(a, "sammeln", 1, { 1, 1, 1, 1 })
A.lauf(0.3)
pruefe("dasselbe Licht zählt nur einmal", pa.licht == 1, pa.licht)
for _ = 1, 200 do
	als(a, "sammeln", 1, { 1 })
end
pruefe("Flut von Anfragen wird gebremst", pa.licht == 1)
pa.licht, pa.wert = 0, 0
---------------------------------------------------------------- Gesperrte Insel, Absturz, Lava
hin(a, P.abgabe[3].p + V3.new(20, 3, 0))
A.lauf(1)
pruefe("gesperrte Insel schickt zurück", (a.Character.HumanoidRootPart.Position - P.tor[3]).Magnitude < 8, a.Character.HumanoidRootPart.Position)
hin(a, V3.new(0, -60, 150))
A.lauf(1)
pruefe("Absturz bringt zurück", a.Character.HumanoidRootPart.Position.Y > 5, a.Character.HumanoidRootPart.Position)
pa.daten.zone = 5
local m = P.mitte[5]
hin(a, V3.new(m.x + 30, 13, m.z))
A.lauf(1)
pruefe("Lava bringt zurück", a.Character.HumanoidRootPart.Position.Y > 16, a.Character.HumanoidRootPart.Position)
pa.daten.zone = 1
---------------------------------------------------------------- Verstecktes und gekauftes Irrlicht
hin(a, P.versteck[1])
A.lauf(0.5)
pruefe("verstecktes Irrlicht gefunden", pa.daten.irrlichter.halmi == true and pa.daten.aktiv[1] == "halmi")
pa.daten.muenzen = 130
als(a, "irrlicht", "funki")
A.lauf(0.3)
pruefe("Irrlicht gekauft", pa.daten.irrlichter.funki == true and pa.daten.muenzen == 10)
als(a, "mitnehmen", "halmi")
A.lauf(0.3)
pruefe("Irrlicht abgelegt", #pa.daten.aktiv == 1)
als(a, "beste")
A.lauf(0.3)
pruefe("beste Irrlichter zuerst", pa.daten.aktiv[1] == "halmi" and #pa.daten.aktiv == 2)
---------------------------------------------------------------- Freunde und mehr Spieler
local b, c = A.kommt("Ben", 2), A.kommt("Cem", 3)
A.lauf(2)
local pb = Profil.von(b)
pruefe("Freund erkannt", pa.freunde == 1 and pb.freunde == 1 and Profil.von(c).freunde == 0, pa.freunde)
---------------------------------------------------------------- Käufe
local markt = A.dienst("MarketplaceService")
local function beleg(s, produkt, id, dauer)
	local erg
	A.task.spawn(function()
		erg = innen[markt].e.ProcessReceipt({ PlayerId = s.UserId, ProductId = produkt, PurchaseId = id, CurrencySpent = 1 })
	end)
	A.lauf(dauer or 4)
	return tostring(erg)
end
vorher = pb.daten.muenzen
pruefe("Münzpaket geliefert", beleg(b, 22, "k1"):find("PurchaseGranted") and pb.daten.muenzen - vorher == F.paket("muenzenS", 1, 0), pb.daten.muenzen - vorher)
vorher = pb.daten.muenzen
pruefe("gleicher Beleg zahlt nicht doppelt", beleg(b, 22, "k1"):find("PurchaseGranted") and pb.daten.muenzen == vorher)
A.speicherAus = true
pruefe("Speicher aus: Kauf bleibt offen", beleg(b, 23, "k2", 12):find("NotProcessedYet") ~= nil)
A.lauf(10)
A.speicherAus = false
vorher = pb.daten.muenzen
pruefe("später eingelöst, nur einmal", beleg(b, 23, "k2"):find("PurchaseGranted") and pb.daten.muenzen == vorher)
pruefe("fremdes Produkt wird nicht bestätigt", beleg(b, 999, "k3"):find("NotProcessedYet") ~= nil)
beleg(b, 21, "k4")
pruefe("Starterpaket nur einmal", pb.daten.startpaket == true)
als(b, "kauf", "produkt", "start")
A.lauf(0.3)
pruefe("Starterpaket wird nicht mehr angeboten", #A.kaeufe == 0)
als(b, "kauf", "pass", "vip")
A.sig(markt, "PromptGamePassPurchaseFinished").feuer(b, 12, true)
A.lauf(0.5)
pruefe("VIP wirkt sofort", pb.pass.vip == true and b.Character.Head:FindFirstChild("VipSchild") ~= nil and #A.kaeufe == 1)
als(b, "laterne", "gold")
A.lauf(0.3)
pruefe("goldene Laterne für VIP", pb.daten.laterne == "gold")
---------------------------------------------------------------- Helle Stunde und Lichtsammler
pruefe("anfangs ruhig", Ereignisse.phase == "ruhe", Ereignisse.phase)
Ereignisse.fuelle(5000)
pruefe("voller Turm startet die Helle Stunde", Ereignisse.phase == "hell")
pruefe("doppeltes Licht", Ereignisse.faktor() == 2)
A.lauf(122)
pruefe("danach Warnung", Ereignisse.phase == "warnung", Ereignisse.phase)
local d = A.kommt("Dora", 4)
A.lauf(13)
pruefe("dann kommt der Lichtsammler", Ereignisse.phase == "sammler", Ereignisse.phase)
pruefe("Stärke passt zur Spielerzahl", rs.Welt:GetAttribute("SammlerMax") == 1 + 4 * 4, rs.Welt:GetAttribute("SammlerMax"))
pa.licht, pa.wert = 10, 40
hin(a, P.abgabe[1].p + V3.new(30, 3, 20))
A.lauf(25)
pruefe("er stiehlt die Hälfte", pa.licht < 10 and letzte(a, "gestohlen") ~= nil, pa.licht)
pruefe("Münzen bleiben sicher", pa.daten.muenzen >= 10)
pb.licht, pb.wert = 12, 12
hin(b, P.start + V3.new(0, 3, 0))
pa.licht, pa.wert = 0, 0
local bl = pb.licht
A.lauf(3)
pruefe("im Hafen ist man sicher", pb.licht == bl)
vorher = pb.daten.muenzen
for _ = 1, 12 do
	for _, s in { a, b, c, d } do
		if Ereignisse.phase == "sammler" and s.Character then
			hin(s, rs.Welt:GetAttribute("SammlerOrt") + V3.new(8, 0, 0))
			als(s, "blitz")
			als(s, "blitz")
		end
	end
	A.lauf(7.6)
end
pruefe("zusammen vertrieben", Ereignisse.phase == "ruhe" and letzte(a, "sammlerWeg").besiegt == true, Ereignisse.phase)
pruefe("Belohnung für Helfer", pb.daten.muenzen > vorher)
---------------------------------------------------------------- Inseln und Glut
pa.daten.muenzen = 1e12
for z = 2, 6 do
	als(a, "insel", z)
	A.lauf(0.5)
end
pruefe("alle Inseln der Reihe nach offen", pa.daten.zone == 6)
als(a, "stufe", "tempo", 100)
A.lauf(0.5)
pruefe("Tempo-Grenze hält", pa.daten.stufen.tempo == 20 and a.Character.Humanoid.WalkSpeed == 28, a.Character.Humanoid.WalkSpeed)
pa.daten.muenzen = 1e13
als(a, "glut")
A.lauf(1)
pruefe("Neu entzünden setzt zurück, Irrlichter bleiben", pa.daten.glut == 1 and pa.daten.muenzen == 0 and pa.daten.zone == 1 and pa.daten.irrlichter.halmi == true)
als(a, "laterne", "bernstein")
A.lauf(0.3)
pruefe("Bernsteinlaterne nach erster Glut", pa.daten.laterne == "bernstein")
---------------------------------------------------------------- Tagesgeschenk
local m0 = pa.daten.muenzen
als(a, "tag")
A.lauf(1)
pruefe("Tagesgeschenk", pa.daten.muenzen > m0)
m0 = pa.daten.muenzen
als(a, "tag")
A.lauf(1)
pruefe("nur einmal am Tag", pa.daten.muenzen == m0)
A.tagPlus = 86400 * 5
als(a, "tag")
A.lauf(1)
pruefe("nach Pause geht die Reihe weiter", pa.daten.tag.nummer == 2, pa.daten.tag.nummer)
---------------------------------------------------------------- Tod und Neustart der Figur
A.figur(a)
A.lauf(0.5)
pruefe("Tempo und Laterne nach Neustart", a.Character:FindFirstChild("Laterne") ~= nil and a.Character.Humanoid.WalkSpeed == 16)
---------------------------------------------------------------- Verlassen, Sperre, Ausfall
pa.daten.muenzen, pa.daten.rate = 777, 100
A.geht(a)
A.lauf(3)
pruefe("nach dem Gehen gespeichert und frei", A.speicher.Wickhaven_Spieler_v1.s_1:find('"muenzen":777') ~= nil and not A.speicher.Wickhaven_Spieler_v1.s_1:find("sperre"))
A.tagPlus += 7200
a = A.kommt("Anna", 1)
A.lauf(1)
als(a, "bereit")
A.lauf(0.5)
pa = Profil.von(a)
pruefe("zurück mit Lohn für die Pause", pa.daten.muenzen > 777 and letzte(a, "offline") ~= nil, pa.daten.muenzen)
A.speicher.Wickhaven_Spieler_v1.s_9 = A.serde.encode("json", { version = 1, muenzen = 50, zone = 3, sperre = { server = "anderer", zeit = math.floor(A.start + A.zeit) + A.tagPlus } })
local e = A.kommt("Emre", 9)
A.lauf(20)
pruefe("fremde Sperre wird respektiert", Profil.von(e) == nil)
A.lauf(60)
pruefe("dann freundlich hinausbegleitet, Stand unberührt", innen[e].gekickt ~= nil and A.speicher.Wickhaven_Spieler_v1.s_9:find('"muenzen":50') ~= nil)
A.speicher.Wickhaven_Spieler_v1.s_8 = A.serde.encode("json", { version = 1, muenzen = 50, zone = 3, stufen = { kraft = 4 }, sperre = { server = "abgestuerzt", zeit = math.floor(A.start + A.zeit) + A.tagPlus - 1000 } })
local f = A.kommt("Fee", 8)
A.lauf(3)
pruefe("alte Sperre läuft ab, fehlende Felder ergänzt", Profil.von(f) ~= nil and Profil.von(f).daten.stufen.laterne == 0 and Profil.von(f).daten.stufen.kraft == 4)
A.speicherAus = true
local g = A.kommt("Gero", 10)
A.lauf(70)
pruefe("Speicher kaputt: kein leerer Spielstand", innen[g].gekickt ~= nil and A.speicher.Wickhaven_Spieler_v1.s_10 == nil)
A.speicherAus = false
A.lauf(130)
pruefe("Ehrentafel gefüllt", #A.serde.decode("json", rs.Welt:GetAttribute("Rang")) >= 3, rs.Welt:GetAttribute("Rang"))
---------------------------------------------------------------- Eine Stunde Dauerlauf mit laufenden Spielern
local spieler = A.dienst("Players"):GetPlayers()
local zufall = A.umgebung(nil).Random.new(5)
for minute = 1, 60 do
	for _, s in spieler do
		local p = Profil.von(s)
		if p and s.Character then
			local z = p.daten.zone
			for _ = 1, 3 do
				local nr = zufall:NextInteger(1, #P.lichter[z])
				hin(s, P.lichter[z][nr])
				als(s, "sammeln", z, { nr })
				A.lauf(0.5)
			end
			hin(s, P.abgabe[z].p + V3.new(6, 3, 0))
			for _, art in Werte.REIHENFOLGE do
				als(s, "stufe", art, 5)
			end
			als(s, "insel", z + 1)
			als(s, "blitz")
		end
	end
	A.lauf(55)
end
A.task.spawn(A.beimSchliessen)
A.lauf(10)
pruefe("beim Abschalten sind alle gespeichert", next(Profil.alle()) == nil)
---------------------------------------------------------------- Ergebnis
for i = 1, math.min(8, #A.fehler) do
	print("SKRIPTFEHLER: " .. A.fehler[i])
end
local w = {}
for _, t in A.warnungen do
	if not t:find("simuliert") then
		w[t] = (w[t] or 0) + 1
	end
end
for t, n in w do
	print("Warnung (" .. n .. "x): " .. t)
end
print(`Server-Test: {gut} bestanden, {schlecht} fehlgeschlagen, {#A.fehler} Skriptfehler, {A.gesendet} Nachrichten, {A.geschrieben} Speicherungen, {math.floor(A.zeit / 60)} Spielminuten`)
process.exit(if schlecht + #A.fehler > 0 then 1 else 0)
