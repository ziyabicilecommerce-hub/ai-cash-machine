// Akte-Geschichten (16.11., Nutzer: "Müll, die Geschichte ergibt keinen Sinn"): komplett von Hand geschrieben, jede Szene
// hängt zusammen - was damals passiert ist (Polizeibericht), warum der Fall gestrichen wurde, warum er selbst hingeht,
// was ihm dort passiert, und ein Ende, das sich auf den alten Fall bezieht. Bösewicht ist immer der "freundliche Mann".
import { AKTEN2 } from './skriptAkte2.mjs';
import { AKTEN3 } from './skriptAkte3.mjs';
import { AKTEN4 } from './skriptAkte4.mjs';
import { AKTEN5 } from './skriptAkte5.mjs';
import { AKTEN6 } from './skriptAkte6.mjs';
import { AKTEN7 } from './skriptAkte7.mjs';
import { AKTEN8 } from './skriptAkte8.mjs';
import { AKTEN9 } from './skriptAkte9.mjs';
import { AKTEN10 } from './skriptAkte10.mjs';
import { AKTEN11 } from './skriptAkte11.mjs';
import { AKTEN12 } from './skriptAkte12.mjs';
export const MUSTER_A = {};
export const TEIL2_A = {};
export const DU_HOOKS_A = {};

const bau = (v) => ({
  titel: v.titel, ort: v.ort, boesewicht: 'schatten', stimme: 'mann', hook: v.hook, saetze: v.saetze, monster: v.monster,
  ende: v.ende, frage: v.frage, wahl: v.wahl, akte: v.akte, fall_nr: v.fall_nr,
});

const AKTEN = [
  { titel: 'Der nette Nachbar', ort: 'haus', hook: 'Um 3 Uhr klopft mein netter Nachbar. Aber nebenan wohnt keiner.',
    du: 'Wenn dein netter Nachbar nachts klopft, mach nie auf.',
    akte: { jahr: 1994, kopf: 'NACHBAR SPURLOS VERSCHWUNDEN', satz: 'Damals verschwand im 4. Stock ein Mann. Er hatte jede Nacht um 3 Uhr bei den Nachbarn geklopft.',
      gestrichen: 'Eine Woche später wurde die Akte geschlossen. Die Wohnung wurde nie wieder vermietet.', hin: 'Ich habe die Wohnung daneben trotzdem gemietet.' },
    saetze: ['In der ersten Nacht klopft es um 3 Uhr an meiner Tür.', 'Im Spion steht ein lächelnder Mann. Er sagt: Ich bin Ihr Nachbar.', 'Aber nebenan wohnt seit 1994 niemand mehr.'],
    ende: 'Ich öffne nicht. Am Morgen klebt ein Zettel an meiner Tür: Morgen klopfe ich von innen.', monster: 'Ich bin Ihr Nachbar.',
    frage: 'Hättest du aufgemacht?', wahl: ['Aufmachen', 'Leise sein'] },
  { titel: 'Zimmer 309', ort: 'haus', hook: 'Im Hotel klopft um 3 Uhr der Zimmerservice. Aber ich bin allein.',
    du: 'Wenn Zimmerservice für zwei an deine Tür klopft, mach nicht auf.',
    akte: { jahr: 1987, kopf: 'GAST VERSCHWINDET AUS ZIMMER 309', satz: 'Damals bestellte ein Gast in Zimmer 309 um 3 Uhr Zimmerservice für zwei. Danach sah ihn niemand mehr.',
      gestrichen: 'Das Hotel ließ den Fall streichen. Zimmer 309 wurde zugemauert.', hin: 'Letzte Woche habe ich im selben Hotel übernachtet. Zimmer 308.' },
    saetze: ['Um 3 Uhr klopft es. Ein freundlicher Mann sagt: Zimmerservice. Für zwei.', 'Ich habe nichts bestellt.', 'Durch die Wand von Zimmer 309 lacht jemand.'],
    ende: 'Am Morgen steht auf meiner Rechnung: Zimmer 309. Gast 2 bleibt.', monster: 'Für zwei.',
    frage: 'Hättest du aufgemacht?', wahl: ['Aufmachen', 'Leise sein'] },
  { titel: 'Der Anhalter von der B12', ort: 'wald', hook: 'Um 3 Uhr steht auf der B12 ein Anhalter. Aber er lächelt nur.',
    du: 'Wenn du auf der B12 einen lächelnden Anhalter siehst, halte nie an.',
    akte: { jahr: 1979, kopf: 'ANHALTER NIE GEFUNDEN', satz: 'Damals nahm ein Lkw-Fahrer auf der B12 einen lächelnden Anhalter mit. Den Lkw fand man leer, mit laufendem Motor.',
      gestrichen: 'Die Akte verschwand aus dem Archiv. Nur das Foto blieb.', hin: 'Ich bin die B12 nachts selbst gefahren.' },
    saetze: ['Bei Kilometer 14 steht ein Mann am Straßenrand und lächelt.', 'Ich fahre weiter. Zehn Minuten später steht er wieder da.', 'Er trägt dieselbe Kleidung wie auf dem Foto von 1979.'],
    ende: 'Ich halte nicht an. Im Rückspiegel sitzt er trotzdem auf meinem Rücksitz.', monster: 'Danke fürs Mitnehmen.',
    frage: 'Hättest du angehalten?', wahl: ['Anhalten', 'Weiterfahren'] },
  { titel: 'Der Hausmeister', ort: 'aufzug', hook: 'Im Aufzug meldet sich um 3 Uhr der Hausmeister. Aber er ist tot.',
    du: 'Wenn sich in deinem Aufzug der Hausmeister meldet, antworte nicht.',
    akte: { jahr: 1991, kopf: 'HAUSMEISTER IM AUFZUG VERMISST', satz: 'Damals blieb der Hausmeister nachts im Aufzug stecken. Als man die Tür aufbrach, war der Aufzug leer.',
      gestrichen: 'Die Hausverwaltung ließ den Bericht löschen. Der Notruf wurde nie repariert.', hin: 'Letzten Monat bin ich in genau dieses Haus gezogen.' },
    saetze: ['Um 3 Uhr bleibt mein Aufzug zwischen zwei Etagen stehen.', 'Der Notruf meldet sich von selbst. Ein freundlicher Mann sagt: Hausmeister. Ich hole Sie raus.', 'Dann klopft es. Von außen. Mitten im Schacht.'],
    ende: 'Die Tür geht auf. Er lächelt. An seiner Jacke hängt ein Ausweis von 1991.', monster: 'Ich hole Sie raus.',
    frage: 'Hättest du geantwortet?', wahl: ['Antworten', 'Leise sein'] },
  { titel: 'Der Förster', ort: 'wald', hook: 'Um 3 Uhr weckt uns im Zelt ein Förster. Aber hier gibt es keinen.',
    du: 'Wenn nachts ein Förster an dein Zelt klopft, mach nicht auf.',
    akte: { jahr: 1983, kopf: 'FÖRSTER SPURLOS VERSCHWUNDEN', satz: 'Damals verschwand ein Förster am Zeltplatz. Camper sagten, er habe sie nachts freundlich geweckt.',
      gestrichen: 'Der Fall wurde nach drei Tagen geschlossen. Der Zeltplatz auch.', hin: 'Wir haben letzte Woche genau dort gezeltet.' },
    saetze: ['Um 3 Uhr ruft draußen ein Mann: Aufwachen, hier ist der Förster.', 'Auf der Zeltwand sehe ich seinen Schatten.', 'Er hat keine Taschenlampe. Und er lächelt.'],
    ende: 'Am Morgen sind um das Zelt Fußspuren. Sie gehen nur hin. Keine weg.', monster: 'Aufwachen.',
    frage: 'Hättest du aufgemacht?', wahl: ['Aufmachen', 'Leise sein'] },
  { titel: 'Der Schaffner', ort: 'zug', hook: 'Im Nachtzug will der Schaffner um 3 Uhr meine Fahrkarte. Von 1976.',
    du: 'Wenn der Schaffner deine alte Fahrkarte will, schlaf nie ein.',
    akte: { jahr: 1976, kopf: 'NACHTZUG OHNE SCHAFFNER', satz: 'Damals kam der Nachtzug um 3 Uhr an. Alle Fahrgäste schliefen. Der Schaffner war verschwunden.',
      gestrichen: 'Die Bahn hat den Fall nie veröffentlicht.', hin: 'Ich bin mit demselben Nachtzug gefahren. Wagen 4.' },
    saetze: ['Um 3 Uhr kommt ein freundlicher Schaffner. Er will meine Fahrkarte von 1976.', 'Alle anderen schlafen. Sie atmen nicht.', 'Er lächelt: Sie sind der Letzte, der noch wach ist.'],
    ende: 'Ich schließe kurz die Augen. Als ich aufwache, trage ich seine Uniform.', monster: 'Fahrkarte, bitte.',
    frage: 'Wärst du wach geblieben?', wahl: ['Wach bleiben', 'Schlafen'] },
  { titel: 'Der Tankwart', ort: 'haus', hook: 'Um 3 Uhr fragt der Tankwart nach meinem Beifahrer. Ich bin allein.',
    du: 'Wenn der Tankwart nach deinem Beifahrer fragt, steig nicht ein.',
    akte: { jahr: 1989, kopf: 'TANKWART NIE GEFUNDEN', satz: 'Damals verschwand der Tankwart der Raststätte. Die Kamera zeigte ihn noch drei Nächte lang an der Kasse.',
      gestrichen: 'Die Bänder wurden beschlagnahmt. Danach gab es keinen Bericht mehr.', hin: 'Ich habe dort um 3 Uhr getankt.' },
    saetze: ['Der Tankwart lächelt. Er fragt: Ihr Beifahrer zahlt auch?', 'Ich fahre allein.', 'Auf dem Monitor hinter ihm sitzt jemand in meinem Auto.'],
    ende: 'Ich drehe mich um. Das Auto ist leer. Der Tankwart steht neben mir. In der Uniform von 1989.', monster: 'Gute Fahrt.',
    frage: 'Wärst du eingestiegen?', wahl: ['Einsteigen', 'Drinnen bleiben'] },
  { titel: 'Der alte Schrank', ort: 'haus', hook: 'Mein Schrank ist um 3 Uhr einen Spalt offen. Aber ich schloss ihn.',
    du: 'Wenn dein Schrank nachts einen Spalt offen ist, mach ihn nie zu.',
    akte: { jahr: 1998, kopf: 'MANN VERSCHWINDET AUS SEINEM BETT', satz: 'Damals verschwand ein Mann aus seinem Bett. Seine Frau sagte, er habe nachts im Schrank gestanden und gelächelt.',
      gestrichen: 'Die Polizei hielt es für einen Streit. Der Fall wurde gestrichen.', hin: 'Ich habe die Wohnung mit dem alten Schrank gekauft.' },
    saetze: ['Jede Nacht ist der Schrank einen Spalt offen.', 'Heute schaut mich durch den Spalt ein lächelnder Mann an.', 'Er flüstert: Das ist mein Bett.'],
    ende: 'Ich mache den Schrank zu. Von innen hält er ihn fest und lacht.', monster: 'Das ist mein Bett.',
    frage: 'Hättest du ihn zugemacht?', wahl: ['Zumachen', 'Liegen bleiben'] },
  { titel: 'Der Paketbote', ort: 'haus', hook: 'Um 3 Uhr klingelt ein Paketbote. Mein Paket ist aber von 1985.',
    du: 'Wenn um 3 Uhr ein Bote bei dir klingelt, unterschreib nie.',
    akte: { jahr: 1985, kopf: 'PAKETBOTE VERSCHWUNDEN', satz: 'Damals lieferte ein Paketbote nachts um 3 Uhr aus. Danach fand man nur seinen leeren Wagen.',
      gestrichen: 'Die Pakete wurden nie geöffnet. Die Akte auch nicht.', hin: 'Gestern lag eines dieser Pakete vor meiner Tür.' },
    saetze: ['Mein Name steht drauf. Datiert auf 1985.', 'Um 3 Uhr klingelt es. Ein freundlicher Bote sagt: Sie müssen noch unterschreiben.', 'Er hält mir einen Stift hin. Seine Hand ist eiskalt.'],
    ende: 'Ich unterschreibe nicht. Im Paket liegt ein Zettel: Lieferung heute Nacht. An Sie.', monster: 'Hier unterschreiben.',
    frage: 'Hättest du unterschrieben?', wahl: ['Unterschreiben', 'Tür zu'] },
  { titel: 'Der Steg am See', ort: 'wald', hook: 'Um 3 Uhr winkt mir vom See ein Mann zu. Aber der See ist gefroren.',
    du: 'Wenn dir nachts jemand aus dem See zuwinkt, geh nicht hin.',
    akte: { jahr: 1972, kopf: 'BADEGAST NIE GEFUNDEN', satz: 'Damals ging ein Mann nachts im See schwimmen. Er winkte noch vom Steg. Dann war er weg.',
      gestrichen: 'Die Suche wurde nach zwei Tagen eingestellt. Die Akte gestrichen.', hin: 'Letzte Nacht stand ich an genau diesem Steg.' },
    saetze: ['Um 3 Uhr winkt mir vom Wasser ein Mann zu.', 'Er lächelt und ruft: Komm rein, es ist warm.', 'Der See ist zugefroren.'],
    ende: 'Ich gehe nach Hause. Nasse Fußspuren folgen mir bis vor meine Tür.', monster: 'Komm rein.',
    frage: 'Wärst du hingegangen?', wahl: ['Hingehen', 'Weglaufen'] },
  // 16.11. (Nutzer: "schau welche Storys viral laufen, setz sie um"): die stärksten Geschichten der letzten Tage als Akten
  // (TikTok: Traum 777, Supermarkt-Foto 734, Foto-App 458, Klopfen 368, Handy mit Foto 344, Schlaf-App 251 Aufrufe)
  { titel: 'Das Traumtagebuch', ort: 'haus', hook: 'Um 3 Uhr wache ich im Traum auf. Aber ein Mann steht am Bett.',
    du: 'Wenn du im Traum aufwachst, steh nicht auf.',
    akte: { jahr: 1993, kopf: 'MANN STIRBT IM SCHLAF', satz: 'Damals fand man einen Mann tot in seinem Bett. Sein Tagebuch endete mit: Er steht im Traum neben mir.',
      gestrichen: 'Die Akte wurde als natürlicher Tod geschlossen. Das Tagebuch verschwand.', hin: 'Ich habe das Tagebuch auf einem Flohmarkt gekauft.' },
    saetze: ['In der ersten Nacht wache ich im Traum auf.', 'Neben meinem Bett steht ein freundlicher Mann und lächelt.', 'Er sagt: Bleib liegen. Sonst wachst du nie wieder auf.'],
    ende: 'Am Morgen steht im Tagebuch ein neuer Satz. In meiner Schrift: Er steht im Traum neben mir.', monster: 'Bleib liegen.',
    frage: 'Wärst du liegen geblieben?', wahl: ['Liegen bleiben', 'Aufstehen'] },
  { titel: 'Das Foto aus dem Supermarkt', ort: 'haus', hook: 'Mein Kumpel schickt ein Foto. Ich im Supermarkt. Um 3 Uhr nachts.',
    du: 'Wenn dir jemand ein fremdes Foto von dir schickt, öffne es nicht.',
    akte: { jahr: 1996, kopf: 'NACHTSCHICHT VERSCHWUNDEN', satz: 'Damals verschwand ein Verkäufer aus der Nachtschicht. Die Kamera zeigte ihn noch, wie er lächelnd Kunden fotografierte.',
      gestrichen: 'Der Supermarkt ließ die Bänder löschen. Der Fall wurde gestrichen.', hin: 'Ich bin um 3 Uhr selbst in diesen Supermarkt gegangen.' },
    saetze: ['An der Kasse sitzt ein freundlicher Mann mit altem Namensschild.', 'Er hebt eine Kamera und sagt: Lächeln.', 'Es blitzt.'],
    ende: 'Zu Hause schickt mein Kumpel das nächste Foto. Ich im Supermarkt. Ich lächle nicht.', monster: 'Lächeln.',
    frage: 'Hättest du das Foto geöffnet?', wahl: ['Öffnen', 'Löschen'] },
  { titel: 'Die Foto-Erinnerung', ort: 'wald', hook: 'Meine Foto-App zeigt: Heute vor 1 Jahr. Ich war aber nie dort.',
    du: 'Wenn deine App dich an einen fremden Ort erinnert, öffne sie nicht.',
    akte: { jahr: 1981, kopf: 'WANDERER SPURLOS VERSCHWUNDEN', satz: 'Damals verschwand ein Wanderer im Wald. Seine Kamera fand man später. Auf jedem Bild stand ein lächelnder Mann neben ihm.',
      gestrichen: 'Die Filme wurden vernichtet. Der Fall wurde gestrichen.', hin: 'Ich bin zu dem Ort aus meiner Foto-App gefahren.' },
    saetze: ['Es ist derselbe Wald wie auf dem Foto.', 'Auf dem Foto stehe ich hier. Neben mir ein lächelnder Mann.', 'Hinter mir knackt ein Ast.'],
    ende: 'Meine App meldet sich wieder: Heute in 1 Jahr. Das Foto zeigt nur noch ihn.', monster: 'Lächeln.',
    frage: 'Hättest du die App geöffnet?', wahl: ['Öffnen', 'Löschen'] },
  { titel: 'Klopfen in Wohnung 4B', ort: 'haus', hook: 'Jede Nacht um 3 Uhr klopft es an meiner Wand. Nebenan wohnt keiner.',
    du: 'Wenn es nachts an deiner Wand klopft, klopf nie zurück.',
    akte: { jahr: 1988, kopf: 'MIETER AUS 4B VERMISST', satz: 'Damals klopfte ein Mann aus Wohnung 4B jede Nacht an die Wände. Bis eine Nachbarin zurückklopfte. Am Morgen waren beide weg.',
      gestrichen: 'Der Vermieter ließ die Akte streichen. Wohnung 4B ist seitdem versiegelt.', hin: 'Ich wohne seit letztem Monat in 4A.' },
    saetze: ['Um 3 Uhr klopft es dreimal an meiner Wand.', 'Ich klopfe zurück. Nur einmal.', 'Ein freundlicher Mann flüstert durch die Wand: Endlich.'],
    ende: 'Jetzt klopft es nicht mehr an der Wand. Sondern an meiner Tür.', monster: 'Endlich.',
    frage: 'Hättest du zurückgeklopft?', wahl: ['Zurückklopfen', 'Leise sein'] },
  { titel: 'Das Handy mit meinem Foto', ort: 'haus', hook: 'Ich finde ein Handy. Aber mein Foto ist der Sperrbildschirm.',
    du: 'Findest du ein Handy mit deinem Foto, geh nicht ran.',
    akte: { jahr: 1999, kopf: 'FUNDHANDY FÜHRT ZU VERMISSTEM', satz: 'Damals fand eine Frau ein Handy mit ihrem eigenen Foto. Es klingelte. Ein freundlicher Mann fragte nach ihrer Adresse.',
      gestrichen: 'Die Frau wurde nie gefunden. Das Handy verschwand aus der Asservatenkammer.', hin: 'Gestern lag dieses Handy auf meiner Fußmatte.' },
    saetze: ['Auf dem Sperrbildschirm bin ich. Schlafend.', 'Um 3 Uhr klingelt es.', 'Ein freundlicher Mann sagt: Sie haben etwas gefunden, das mir gehört.'],
    ende: 'Ich lege auf. Dann klingelt es wieder. Diesmal an meiner Tür.', monster: 'Das gehört mir.',
    frage: 'Wärst du rangegangen?', wahl: ['Rangehen', 'Wegwerfen'] },
  { titel: 'Die Schlaf-App', ort: 'haus', hook: 'Meine Schlaf-App hat um 3:12 Uhr etwas aufgenommen. Ich war allein.',
    du: 'Wenn deine Schlaf-App um 3:12 Uhr etwas aufnimmt, hör nie rein.',
    akte: { jahr: 1990, kopf: 'TONBAND IM SCHLAFZIMMER', satz: 'Damals nahm ein Mann seinen Schlaf auf Tonband auf. Auf dem letzten Band flüstert eine fremde Stimme: Jetzt bin ich dran.',
      gestrichen: 'Das Band wurde nie abgespielt. Die Akte gestrichen.', hin: 'Heute Nacht habe ich meine Schlaf-App angemacht.' },
    saetze: ['Um 3:12 Uhr zeigt die App: Sprechen erkannt.', 'Ich höre mich atmen. Dann eine freundliche Stimme direkt am Mikrofon.', 'Sie flüstert: Jetzt bin ich dran.'],
    ende: 'Die nächste Aufnahme ist von heute Nacht. Sie läuft noch.', monster: 'Jetzt bin ich dran.',
    frage: 'Hättest du es angehört?', wahl: ['Anhören', 'Löschen'] },
];

AKTEN.push(...AKTEN2);  // 16.11.: 15 weitere Akte-Geschichten (Nachschub)
AKTEN.push(...AKTEN3);  // 23.11.: 12 weitere (Vorrat lag unter 4 je Konto)
AKTEN.push(...AKTEN4);  // 26.11.: 6 weitere (@zyx_7851 nur noch 3)
AKTEN.push(...AKTEN5);  // 28.11.: 9 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN6);  // 06.12.: 12 weitere (@futureflowx3 und @futureflowxx hatten 0)
AKTEN.push(...AKTEN7);  // 07.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN8);  // 11.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN9);  // 15.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN10);  // 19.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN11);  // 23.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.push(...AKTEN12);  // 27.12.: 12 weitere (@futureflowx3 und @futureflowxx nur noch je 3)
AKTEN.forEach((v, i) => { v.fall_nr = i + 1; });  // Akte-Universum: feste Fallnummern, neue Geschichten hinten anhängen
MUSTER_A.akte = [bau, AKTEN];
for (const v of AKTEN) DU_HOOKS_A[v.titel] = v.du;
// 22.11.: Hook passt immer in 70 Zeichen und ohne "Ich habe Der … angezeigt" - der Titel steht in Anführungszeichen
TEIL2_A.akte = (v) => ({ hook: `Um 3 Uhr ist die Akte „${v.titel}“ wieder offen.`, akte: null,  // kein zweiter Polizeibericht
  saetze: ['Der Polizist am Telefon lächelt hörbar.', 'Er sagt: Wir schicken jemanden vorbei.', 'Um 3 Uhr klingelt es.'],
  ende: 'Vor der Tür steht er. In Uniform. Er lächelt.', monster: 'Polizei. Machen Sie auf.', frage: 'Hättest du aufgemacht?', wahl: ['Aufmachen', 'Leise sein'] });
