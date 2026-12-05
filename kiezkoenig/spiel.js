// Kiezkönig – Spiel-Engine ohne Oberfläche (läuft im Browser und in Node-Tests).
// Zustand ist ein schlichtes Objekt; jede Aktion verändert ihn und schreibt ins Protokoll.
import { FELDER, GRUPPEN, KARTEN, START_GELD, START_BONUS, FUNKLOCH, FUNKLOCH_GEBUEHR, MAX_RUNDEN, MIET_FAKTOR } from './daten.js?v=7';

export const FARBEN = ['#e4572e', '#3a86ff', '#2bb673', '#f4b400'];
const mischen = (n, zufall) => {
  const a = [...Array(n).keys()];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function neuesSpiel(namen, { bots = namen.map((_, i) => i > 0), zufall = Math.random } = {}) {
  return {
    spieler: namen.map((name, i) => ({ name, farbe: FARBEN[i], geld: START_GELD, pos: 0, funkloch: 0, freikarte: 0, pleite: false, bot: !!bots[i] })),
    besitz: {}, dran: 0, pasch: 0, runde: 1, wurf: [0, 0], phase: 'wuerfeln', angebot: null,
    stapel: mischen(KARTEN.length, zufall), karte: null, log: ['Neues Spiel – viel Glück!'], sieger: null,
  };
}

const log = (st, text) => { st.log.unshift(text); st.log.length = Math.min(st.log.length, 60); };
const aktive = (st) => st.spieler.map((_, i) => i).filter((i) => !st.spieler[i].pleite);
export const gruppeFelder = (g) => FELDER.map((f, i) => (f.gruppe === g ? i : -1)).filter((i) => i >= 0);
export const besitzer = (st, f) => (st.besitz[f] ? st.besitz[f].von : -1);
export const hatGanzeGruppe = (st, sp, g) => gruppeFelder(g).every((f) => besitzer(st, f) === sp);
const anzahl = (st, sp, typ) => FELDER.filter((f, i) => f.typ === typ && besitzer(st, i) === sp).length;

export function miete(st, f, augen = 7) {
  const feld = FELDER[f], b = st.besitz[f];
  if (!b) return 0;
  if (feld.typ === 'linie') return 25 * 2 ** (anzahl(st, b.von, 'linie') - 1);
  if (feld.typ === 'werk') return augen * (anzahl(st, b.von, 'werk') === 2 ? 10 : 4);
  if (b.stufe === 0 && hatGanzeGruppe(st, b.von, feld.gruppe)) return feld.miete * 2;
  return feld.miete * MIET_FAKTOR[b.stufe];
}

export function nettoWert(st, sp) {
  let w = st.spieler[sp].geld;
  for (const [f, b] of Object.entries(st.besitz)) {
    if (b.von !== sp) continue;
    const feld = FELDER[f];
    w += feld.preis + (feld.gruppe ? b.stufe * GRUPPEN[feld.gruppe].haus : 0);
  }
  return w;
}

// Geld fehlt? Erst Häuser zum halben Preis an die Bank, dann Straßen zum halben Preis. Reicht es nicht: pleite.
function flüssigMachen(st, sp) {
  const p = st.spieler[sp];
  const eigene = () => Object.keys(st.besitz).map(Number).filter((f) => st.besitz[f].von === sp);
  for (const f of eigene().sort((a, b) => st.besitz[b].stufe - st.besitz[a].stufe)) {
    while (p.geld < 0 && st.besitz[f].stufe > 0) {
      st.besitz[f].stufe--;
      p.geld += GRUPPEN[FELDER[f].gruppe].haus / 2;
    }
  }
  for (const f of eigene().sort((a, b) => FELDER[a].preis - FELDER[b].preis)) {
    if (p.geld >= 0) break;
    p.geld += FELDER[f].preis / 2;
    delete st.besitz[f];
    log(st, `${p.name} verkauft ${FELDER[f].name} an die Bank`);
  }
}

export function zahlen(st, von, an, betrag, grund = '') {
  const p = st.spieler[von];
  p.geld -= betrag;
  if (p.geld < 0) flüssigMachen(st, von);
  const bezahlt = p.geld < 0 ? betrag + p.geld : betrag;
  if (an !== null && an >= 0) st.spieler[an].geld += bezahlt;
  log(st, `${p.name} zahlt ${betrag} ${an !== null && an >= 0 ? `an ${st.spieler[an].name}` : 'an die Bank'}${grund ? ` (${grund})` : ''}`);
  if (p.geld < 0) {
    p.pleite = true; p.geld = 0;
    for (const f of Object.keys(st.besitz)) if (st.besitz[f].von === von) delete st.besitz[f];
    log(st, `💥 ${p.name} ist pleite!`);
    const rest = aktive(st);
    if (rest.length === 1) ende(st, rest[0]);
  }
}

function ende(st, sieger) {
  st.sieger = sieger; st.phase = 'ende';
  log(st, `👑 ${st.spieler[sieger].name} ist Kiezkönig!`);
}

function bewegen(st, sp, ziel, ueberStart = true) {
  const p = st.spieler[sp];
  if (ueberStart && ziel < p.pos) { p.geld += START_BONUS; log(st, `${p.name} kommt über Start: +${START_BONUS}`); }
  p.pos = ziel;
}

function insFunkloch(st, sp) {
  const p = st.spieler[sp];
  p.pos = FUNKLOCH; p.funkloch = 1; st.pasch = 0;
  log(st, `📵 ${p.name} landet im Funkloch`);
}

function karteZiehen(st, sp, augen) {
  if (!st.stapel.length) st.stapel = mischen(KARTEN.length, Math.random);
  const k = KARTEN[st.stapel.shift()];
  st.karte = k.text;
  const p = st.spieler[sp];
  log(st, `🎡 ${p.name}: ${k.text}`);
  if (k.art === 'geld') { if (k.wert >= 0) p.geld += k.wert; else zahlen(st, sp, null, -k.wert, 'Glücksrad'); }
  else if (k.art === 'ziel') { bewegen(st, sp, k.wert); landen(st, sp, augen); }
  else if (k.art === 'zurueck') { p.pos = (p.pos - k.wert + FELDER.length) % FELDER.length; landen(st, sp, augen); }
  else if (k.art === 'funkloch') insFunkloch(st, sp);
  else if (k.art === 'freikarte') p.freikarte++;
  else if (k.art === 'alleZahlen') for (const i of aktive(st)) { if (i !== sp && st.sieger === null) zahlen(st, i, sp, k.wert, 'Kiezfest'); }
  else if (k.art === 'reparatur') {
    let summe = 0;
    for (const b of Object.values(st.besitz)) if (b.von === sp) summe += b.stufe === 5 ? k.turm : b.stufe * k.haus;
    if (summe) zahlen(st, sp, null, summe, 'Fassaden-Check');
  } else if (k.art === 'naechsteLinie') {
    let z = p.pos;
    do z = (z + 1) % FELDER.length; while (FELDER[z].typ !== 'linie');
    bewegen(st, sp, z); landen(st, sp, augen);
  }
}

function landen(st, sp, augen) {
  const p = st.spieler[sp], feld = FELDER[p.pos];
  if (p.pleite) return;
  if (['strasse', 'linie', 'werk'].includes(feld.typ)) {
    const b = besitzer(st, p.pos);
    if (b === -1) { st.angebot = p.pos; st.phase = 'kaufen'; return; }
    if (b !== sp) zahlen(st, sp, b, miete(st, p.pos, augen), feld.name);
  } else if (feld.typ === 'steuer') zahlen(st, sp, null, feld.betrag, feld.name);
  else if (feld.typ === 'karte') karteZiehen(st, sp, augen);
  else if (feld.typ === 'kontrolle') insFunkloch(st, sp);
}

export function wuerfeln(st, zufall = Math.random) {
  if (st.phase !== 'wuerfeln' || st.sieger !== null) return null;
  const sp = st.dran, p = st.spieler[sp];
  const w = [1 + Math.floor(zufall() * 6), 1 + Math.floor(zufall() * 6)];
  st.wurf = w; st.karte = null;
  const pasch = w[0] === w[1], augen = w[0] + w[1];
  log(st, `🎲 ${p.name} würfelt ${w[0]} + ${w[1]}${pasch ? ' (Pasch!)' : ''}`);
  if (p.funkloch) {
    if (pasch) { p.funkloch = 0; log(st, `${p.name} hat wieder Netz (Pasch)`); }
    else if (p.funkloch >= 3) { p.funkloch = 0; zahlen(st, sp, null, FUNKLOCH_GEBUEHR, 'Funkloch'); }
    else { p.funkloch++; st.phase = 'fertig'; return w; }
    st.pasch = 0;
  } else if (pasch && ++st.pasch === 3) { insFunkloch(st, sp); st.phase = 'fertig'; return w; }
  if (p.pleite) { st.phase = 'fertig'; return w; }
  bewegen(st, sp, (p.pos + augen) % FELDER.length);
  st.phase = 'fertig';
  landen(st, sp, augen);
  if (!pasch) st.pasch = 0;
  return w;
}

export function freikaufen(st) {
  const sp = st.dran, p = st.spieler[sp];
  if (!p.funkloch || st.phase !== 'wuerfeln') return false;
  if (p.freikarte) { p.freikarte--; log(st, `${p.name} nutzt die Powerbank-Freikarte`); }
  else zahlen(st, sp, null, FUNKLOCH_GEBUEHR, 'raus aus dem Funkloch');
  p.funkloch = 0;
  return true;
}

export function kaufen(st) {
  if (st.phase !== 'kaufen') return false;
  const sp = st.dran, f = st.angebot, p = st.spieler[sp];
  if (p.geld < FELDER[f].preis) return false;
  p.geld -= FELDER[f].preis;
  st.besitz[f] = { von: sp, stufe: 0 };
  log(st, `🏷️ ${p.name} kauft ${FELDER[f].name} für ${FELDER[f].preis}`);
  st.angebot = null; st.phase = 'fertig';
  return true;
}

export function ablehnen(st) {
  if (st.phase !== 'kaufen') return false;
  log(st, `${st.spieler[st.dran].name} lässt ${FELDER[st.angebot].name} liegen`);
  st.angebot = null; st.phase = 'fertig';
  return true;
}

// Bauen nur mit ganzem Kiez, gleichmäßig (nie mehr als 1 Stufe Unterschied), Stufe 5 = Turm
export function kannBauen(st, sp, f) {
  const feld = FELDER[f], b = st.besitz[f];
  if (!b || b.von !== sp || feld.typ !== 'strasse' || b.stufe >= 5) return false;
  if (!hatGanzeGruppe(st, sp, feld.gruppe)) return false;
  const min = Math.min(...gruppeFelder(feld.gruppe).map((x) => st.besitz[x].stufe));
  return b.stufe === min && st.spieler[sp].geld >= GRUPPEN[feld.gruppe].haus;
}

export function bauen(st, f) {
  const sp = besitzer(st, f);
  if (sp !== st.dran || !kannBauen(st, sp, f)) return false;
  const b = st.besitz[f];
  st.spieler[sp].geld -= GRUPPEN[FELDER[f].gruppe].haus;
  b.stufe++;
  log(st, `🏠 ${st.spieler[sp].name} baut auf ${FELDER[f].name} (${b.stufe === 5 ? 'Turm' : `${b.stufe} Haus`})`);
  return true;
}

export function zugBeenden(st) {
  if (st.phase !== 'fertig' || st.sieger !== null) return false;
  const p = st.spieler[st.dran];
  const nochmal = st.pasch > 0 && !p.funkloch && !p.pleite;
  if (!nochmal) {
    st.pasch = 0;
    const liste = aktive(st);
    const naechster = liste.find((i) => i > st.dran) ?? liste[0];
    if (naechster <= st.dran) st.runde++;
    st.dran = naechster;
  }
  st.phase = 'wuerfeln';
  if (st.runde > MAX_RUNDEN) {
    const best = aktive(st).sort((a, b) => nettoWert(st, b) - nettoWert(st, a))[0];
    log(st, `⏱️ ${MAX_RUNDEN} Runden vorbei – der Reichste gewinnt`);
    ende(st, best);
  }
  return true;
}

// Handel unter Computer-Gegnern: fehlt einem Bot genau 1 Straße zum ganzen Kiez, kauft er sie einem anderen Bot
// für das 2,5-fache ab - der Verkäufer stimmt zu, wenn er selbst in diesem Kiez nichts Ganzes werden kann.
export function botHandel(st, sp) {
  const p = st.spieler[sp];
  for (const g of Object.keys(GRUPPEN)) {
    const felder = gruppeFelder(g), meine = felder.filter((f) => besitzer(st, f) === sp);
    if (meine.length !== felder.length - 1) continue;  // genau 1 Straße fehlt (Kieze mit 2 oder 3 Straßen)
    const f = felder.find((x) => besitzer(st, x) !== sp);
    const von = besitzer(st, f);
    if (von < 0 || !st.spieler[von].bot || st.besitz[f].stufe > 0) continue;
    const preis = Math.round(FELDER[f].preis * 2.5);
    if (p.geld - preis < 150) continue;
    p.geld -= preis; st.spieler[von].geld += preis;
    st.besitz[f] = { von: sp, stufe: 0 };
    log(st, `🤝 ${p.name} kauft ${st.spieler[von].name} ${FELDER[f].name} für ${preis} ab`);
  }
}

// Computer-Gegner: kaufen mit Rücklage, handeln, freikaufen wenn reich, gleichmäßig bauen
export function botSchritt(st, zufall = Math.random) {
  if (st.sieger !== null) return 'ende';
  const sp = st.dran, p = st.spieler[sp];
  if (st.phase === 'wuerfeln') {
    if (p.funkloch && (p.freikarte || p.geld > 400)) freikaufen(st);
    wuerfeln(st, zufall);
    return 'gewuerfelt';
  }
  if (st.phase === 'kaufen') {
    const preis = FELDER[st.angebot].preis, ruecklage = st.runde < 12 ? 0 : 100;
    if (p.geld - preis >= ruecklage) kaufen(st); else ablehnen(st);
    return 'entschieden';
  }
  if (st.phase === 'fertig') {
    botHandel(st, sp);
    let gebaut = true;
    while (gebaut) {
      gebaut = false;
      for (const f of Object.keys(st.besitz).map(Number)) {
        if (st.besitz[f]?.von === sp && kannBauen(st, sp, f) && p.geld - GRUPPEN[FELDER[f].gruppe].haus > 250) { bauen(st, f); gebaut = true; }
      }
    }
    zugBeenden(st);
    return 'beendet';
  }
  return 'nichts';
}
