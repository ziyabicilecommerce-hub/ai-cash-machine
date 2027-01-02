-- Wickhaven – Käufe mit Robux. Alles ist fest und vorher sichtbar, es gibt keine Zufallskisten.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Werte = require(ReplicatedStorage.Wickhaven.Werte)
local Formeln = require(ReplicatedStorage.Wickhaven.Formeln)
local Profil = require(script.Parent.Profil)
local Lohn = require(script.Parent.Lohn)
local Figur = require(script.Parent.Figur)
local Ereignisse = require(script.Parent.Ereignisse)
local Netz = ReplicatedStorage.Netz

local Shop = {}
local passArt, produktArt = {}, {}
for art, id in Werte.PASS do
	if id > 0 then
		passArt[id] = art
	end
end
for art, id in Werte.PRODUKT do
	if id > 0 then
		produktArt[id] = art
	end
end

local function wende(p, art)
	p.pass[art] = true
	Profil.melde(p, "pass")
	if art == "vip" then
		Figur.vipSchild(p)
	end
end

--- Beim Beitritt: welche Game Passes besitzt der Spieler?
function Shop.pruefe(p)
	for art, id in Werte.PASS do
		if id > 0 then
			task.spawn(function()
				for versuch = 1, 3 do
					local ok, hat = pcall(function()
						return MarketplaceService:UserOwnsGamePassAsync(p.player.UserId, id)
					end)
					if ok then
						if hat then
							wende(p, art)
						end
						return
					end
					task.wait(2 * versuch)
				end
			end)
		end
	end
end

local function starterFrei(p)
	return not p.daten.startpaket
end

--- Kauf-Fenster öffnen. Der Server entscheidet, was angeboten wird.
function Shop.frage(p, sorte, art)
	if sorte == "pass" then
		local id = Werte.PASS[art]
		if id and id > 0 and not p.pass[art] then
			MarketplaceService:PromptGamePassPurchase(p.player, id)
		end
	elseif sorte == "produkt" then
		local id = Werte.PRODUKT[art]
		if id and id > 0 and (art ~= "start" or starterFrei(p)) then
			MarketplaceService:PromptProductPurchase(p.player, id)
		end
	end
end

local function liefere(p, art)
	local d = p.daten
	if art == "schub" then
		d.schub += Werte.SCHUB_SEKUNDEN
		Profil.melde(p, "schub")
	elseif art == "hell" then
		Ereignisse.hell(Werte.HELL_DAUER)
		Netz.Meldung:FireAllClients("hellGeschenk", { name = p.player.DisplayName })
	else
		local menge = Formeln.paket(art, d.zone, d.glut)
		if art == "start" then
			d.startpaket = true
			d.schub += Werte.SCHUB_SEKUNDEN
			Profil.melde(p, "startpaket", "schub")
		end
		Lohn.gib(p, menge)
		Netz.Meldung:FireClient(p.player, "belohnung", { menge = menge, grund = "kauf" })
	end
end

--- Roblox ruft das für jeden bezahlten Kauf auf, notfalls mehrfach. Ein Beleg wird nur einmal eingelöst.
local function beleg(info)
	local art = produktArt[info.ProductId]
	if not art then
		warn("[Wickhaven] Unbekanntes Produkt:", info.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local player = Players:GetPlayerByUserId(info.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local ende = os.clock() + 20
	while not Profil.von(player) and player:IsDescendantOf(Players) and os.clock() < ende do
		task.wait(0.25)
	end
	local p = Profil.von(player)
	if not p then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	if Profil.belegNeu(p, info.PurchaseId) then
		liefere(p, art)
		Profil.belegMerken(p, info.PurchaseId)
	end
	if Profil.speichere(p, false) then
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	return Enum.ProductPurchaseDecision.NotProcessedYet
end

function Shop.starte()
	MarketplaceService.ProcessReceipt = beleg
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, id, gekauft)
		local p = Profil.von(player)
		local art = passArt[id]
		if p and art and gekauft then
			wende(p, art)
			Netz.Meldung:FireClient(player, "passDanke", { art = art })
		end
	end)
end

return Shop
