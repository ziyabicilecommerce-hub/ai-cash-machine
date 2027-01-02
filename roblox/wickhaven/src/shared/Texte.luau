-- Wickhaven – alle Texte auf Deutsch und Englisch. Roblox wählt nach der Sprache des Spielers.
local Texte = { sprache = "en" }

local T = {
	-- Orte
	hafen = { "Hafen", "Harbour" },
	zone1 = { "Glühwiese", "Glowmeadow" },
	zone2 = { "Bernsteinwald", "Amberwood" },
	zone3 = { "Kristallsenke", "Crystal Hollow" },
	zone4 = { "Frosthafen", "Frostpier" },
	zone5 = { "Glutruinen", "Ember Ruins" },
	zone6 = { "Sternwarte", "Starfall Observatory" },
	werkstatt = { "Werkstatt", "Workshop" },
	irrlichter = { "Irrlichter", "Wisps" },
	schrein = { "Glutschrein", "Ember Shrine" },
	markt = { "Markt", "Market" },
	reise = { "Reise", "Travel" },
	aufgaben = { "Aufgaben", "Quests" },
	einstellungen = { "Laterne & Töne", "Lantern & Sound" },
	ehrentafel = { "Hellste Hüter", "Brightest Keepers" },
	offen = { "offen", "open" },
	-- Ziele
	ziel1 = { "Sammle Lichter: {1}/8", "Collect lights: {1}/8" },
	ziel2 = { "Bring das Licht zum großen Turm", "Bring the light to the great lighthouse" },
	ziel3 = { "Verbessere deine Laterne in der Werkstatt", "Upgrade your lantern at the workshop" },
	ziel4 = { "Geh zur Glühwiese", "Walk to Glowmeadow" },
	zielInsel = { "{1}: {2} / {3}", "{1}: {2} / {3}" },
	zielInselJa = { "{1} öffnen! Geh zum Tor", "Open {1}! Go to the gate" },
	zielGlut = { "Neu entzünden: {1} / {2}", "Rekindle: {1} / {2}" },
	zielGlutJa = { "Neu entzünden! Geh zum Glutschrein", "Rekindle! Go to the Ember Shrine" },
	laterneVoll = { "Laterne voll! Ab zum Turm", "Lantern full! Go to the lighthouse" },
	oeffnen = { "{1} öffnen  ·  {2}", "Open {1}  ·  {2}" },
	-- Ereignisse
	turm = { "Großer Turm {1} %", "Great lighthouse {1}%" },
	hell = { "HELLE STUNDE  ·  doppeltes Licht  ·  {1}", "BRIGHT HOUR  ·  double light  ·  {1}" },
	warnung = { "Es wird dunkel … der Lichtsammler kommt  ·  {1}", "It is getting dark … the Light Collector is coming  ·  {1}" },
	sammler = { "Blende den Lichtsammler!  ·  {1}", "Blind the Light Collector!  ·  {1}" },
	sammlerName = { "Der Lichtsammler", "The Light Collector" },
	sammlerBesiegt = { "Gemeinsam vertrieben! Das Licht ist zurück", "You drove him off together! The light is back" },
	sammlerEntkommen = { "Er ist entkommen. Nächstes Mal!", "He got away. Next time!" },
	gestohlen = { "Der Lichtsammler nahm dir {1} Lichter!", "The Light Collector took {1} lights from you!" },
	hellGeschenk = { "{1} schenkt allen eine Helle Stunde!", "{1} gave everyone a Bright Hour!" },
	-- Meldungen
	zuWenig = { "Dafür fehlen dir noch Münzen", "You need more coins for that" },
	inselZu = { "{1} ist noch zu. Öffne sie am Tor", "{1} is still closed. Open it at the gate" },
	plaetzeVoll = { "Kein Platz mehr. Lass erst eins zu Hause", "No free slot. Send one home first" },
	tagSchon = { "Das Geschenk von heute hast du schon", "You already have today's gift" },
	sturz = { "Zurück auf sicheren Boden", "Back on safe ground" },
	inselOffen = { "{1} ist offen!", "{1} is open!" },
	irrlichtNeu = { "Neues Irrlicht: {1}!", "New wisp: {1}!" },
	glutNeu = { "Glut {1}! Dein Licht brennt jetzt stärker", "Ember {1}! Your light burns brighter now" },
	aufgabeFertig = { "Aufgabe geschafft! Hol dir die Belohnung", "Quest done! Claim your reward" },
	passDanke = { "Danke! Dein Vorteil ist sofort aktiv", "Thank you! Your perk is active now" },
	offline = { "Dein Turm hat weiter geleuchtet: +{1}", "Your lighthouse kept glowing: +{1}" },
	belohnung = { "+{1} Münzen", "+{1} coins" },
	-- Werkstatt
	laterne = { "Laterne", "Lantern" },
	laterneInfo = { "Platz für {1} → {2} Lichter", "Room for {1} → {2} lights" },
	kraft = { "Leuchtkraft", "Glow power" },
	kraftInfo = { "Münzen x{1} → x{2}", "Coins x{1} → x{2}" },
	tempo = { "Flinke Schuhe", "Swift shoes" },
	tempoInfo = { "Tempo {1} → {2}", "Speed {1} → {2}" },
	magnet = { "Lichtzug", "Light pull" },
	magnetInfo = { "Reichweite {1} → {2}", "Reach {1} → {2}" },
	stufe = { "Stufe {1}", "Level {1}" },
	hoechst = { "Höchste Stufe", "Max level" },
	menge = { "Kaufen: {1}", "Buy: {1}" },
	max = { "Max", "Max" },
	-- Irrlichter
	bonus = { "Zusammen +{1} % Münzen", "Together +{1}% coins" },
	beste = { "Beste mitnehmen", "Take the best" },
	dabei = { "dabei", "with you" },
	zuHause = { "zu Hause", "at home" },
	versteckt = { "versteckt: {1}", "hidden: {1}" },
	sammleIn = { "{1}/{2} Lichter\n{3}", "{1}/{2} lights\n{3}" },
	nochZu = { "erst {1} öffnen", "open {1} first" },
	-- Reise
	reisen = { "Reisen", "Travel" },
	hierhin = { "Öffnen {1}", "Open {1}" },
	zu = { "geschlossen", "closed" },
	-- Glut
	glutText = { "Zünde deine Laterne neu an. Münzen, Verbesserungen und Inseln beginnen von vorn. Irrlichter, Laternen und Käufe bleiben. Dafür gibt es für immer +50 % Münzen.", "Rekindle your lantern. Coins, upgrades and islands start over. Wisps, lanterns and purchases stay. In return you get +50% coins forever." },
	glutStand = { "Glut {1}  ·  Münzen +{2} %", "Ember {1}  ·  coins +{2}%" },
	glutKnopf = { "Neu entzünden  ·  {1}", "Rekindle  ·  {1}" },
	glutZone = { "Öffne zuerst alle sechs Inseln", "Open all six islands first" },
	-- Aufgaben
	tagTitel = { "Geschenk des Tages  ·  Tag {1}", "Gift of the day  ·  day {1}" },
	tagText = { "Tag 7 bringt die Sternlaterne. Verpasste Tage kosten nichts.", "Day 7 brings the star lantern. Missed days cost nothing." },
	holen = { "Abholen", "Claim" },
	morgen = { "Morgen wieder", "Back tomorrow" },
	geholt = { "Erledigt", "Done" },
	aufgabe_licht = { "Sammle {1} Lichter", "Collect {1} lights" },
	aufgabe_abgabe = { "Gib {1}-mal Licht ab", "Deliver light {1} times" },
	aufgabe_gross = { "Finde {1} große Lichter", "Find {1} big lights" },
	aufgabe_blitz = { "Blende den Lichtsammler {1}-mal", "Blind the Light Collector {1} times" },
	aufgabe_hell = { "Erlebe eine Helle Stunde", "Be there for a Bright Hour" },
	aufgabe_stufe = { "Kaufe {1} Verbesserungen", "Buy {1} upgrades" },
	-- Markt
	marktLeer = { "Der Markt wird noch aufgebaut. Schau bald wieder vorbei!", "The market is still being set up. Come back soon!" },
	gehoertDir = { "gehört dir", "owned" },
	pass_doppelt = { "Doppeltes Licht", "Double Light" },
	pass_doppelt_i = { "Für immer doppelte Münzen", "Double coins forever" },
	pass_vip = { "Leuchtturm-VIP", "Lighthouse VIP" },
	pass_vip_i = { "+20 % Münzen, goldene Laterne, VIP-Schild", "+20% coins, golden lantern, VIP tag" },
	pass_laterne = { "Große Laterne", "Big Lantern" },
	pass_laterne_i = { "50 % mehr Platz für Licht", "50% more room for light" },
	pass_magnet = { "Lichtmagnet", "Light Magnet" },
	pass_magnet_i = { "6 Studs mehr Reichweite", "6 studs more reach" },
	pass_platz = { "Vierter Irrlicht-Platz", "Fourth Wisp Slot" },
	pass_platz_i = { "Nimm ein Irrlicht mehr mit", "Take one more wisp with you" },
	produkt_start = { "Starterpaket", "Starter Pack" },
	produkt_start_i = { "{1} Münzen + 15 Min. doppelte Münzen (einmalig)", "{1} coins + 15 min double coins (one time)" },
	produkt_muenzenS = { "Beutel Münzen", "Pouch of Coins" },
	produkt_muenzenM = { "Kiste Münzen", "Crate of Coins" },
	produkt_muenzenL = { "Schiffsladung Münzen", "Shipload of Coins" },
	produkt_muenzen_i = { "Genau {1} Münzen", "Exactly {1} coins" },
	produkt_schub = { "Lichtschub", "Light Boost" },
	produkt_schub_i = { "15 Minuten doppelte Münzen", "15 minutes of double coins" },
	produkt_hell = { "Helle Stunde für alle", "Bright Hour for everyone" },
	produkt_hell_i = { "2 Minuten doppeltes Licht für den ganzen Server", "2 minutes of double light for the whole server" },
	-- Einstellungen
	toene = { "Töne", "Sounds" },
	musik = { "Musik", "Music" },
	an = { "an", "on" },
	aus = { "aus", "off" },
	l_messing = { "Messing", "Brass" },
	l_bernstein = { "Bernstein", "Amber" },
	l_kristall = { "Kristall", "Crystal" },
	l_frost = { "Frost", "Frost" },
	l_drachenglut = { "Drachenglut", "Dragon ember" },
	l_stern = { "Sternlicht", "Starlight" },
	l_gold = { "Gold", "Gold" },
	abGlut = { "ab Glut {1}", "from ember {1}" },
	abTag = { "Geschenk Tag 7", "gift day 7" },
	abVip = { "mit VIP", "with VIP" },
	tragen = { "Tragen", "Wear" },
	getragen = { "getragen", "worn" },
	schub = { "x2 noch {1}", "x2 for {1}" },
	freunde = { "+{1} % durch Freunde", "+{1}% from friends" },
	-- Namen der Irrlichter
	w_funki = { "Funki", "Sparky" },
	w_halmi = { "Halmi", "Strawby" },
	w_mola = { "Mola", "Millow" },
	w_knisper = { "Knisper", "Crackle" },
	w_rinde = { "Borka", "Barkly" },
	w_harz = { "Harzel", "Resin" },
	w_splitt = { "Splitt", "Shard" },
	w_echo = { "Echo", "Echo" },
	w_prisma = { "Prisma", "Prism" },
	w_flocke = { "Flocke", "Flake" },
	w_firn = { "Firn", "Icicle" },
	w_polar = { "Polara", "Polara" },
	w_glimm = { "Glimm", "Cinder" },
	w_schlacke = { "Schlacke", "Slag" },
	w_vulka = { "Vulka", "Magmi" },
	w_komet = { "Komet", "Comet" },
	w_nova = { "Nova", "Nova" },
	w_morgen = { "Morgenstern", "Dawnstar" },
}

function Texte.setze(kennung)
	Texte.sprache = if string.sub(string.lower(kennung or ""), 1, 2) == "de" then "de" else "en"
end

--- Text holen; {1}, {2} … werden ersetzt.
function Texte.t(name, ...)
	local e = T[name]
	if not e then
		return name
	end
	local s = if Texte.sprache == "de" then e[1] else e[2]
	local w = { ... }
	return (string.gsub(s, "{(%d)}", function(n)
		return tostring(w[tonumber(n)] or "")
	end))
end

Texte.alle = T
return Texte
