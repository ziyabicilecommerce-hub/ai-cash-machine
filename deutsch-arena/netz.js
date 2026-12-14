// Deutsch-Arena – Online-Verbindung (PeerJS: direkt von Handy zu Handy, ohne eigenen Server und ohne Anmeldung).
// Der Gastgeber ist der Spielleiter (zieht Fragen, prüft Antworten, zählt Punkte); Gäste schicken nur ihre Antworten.
const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const raumId = (code) => `deutsch-arena-raum-${code}`;

export const neuerCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

async function peerLaden() {
  if (window.Peer) return;
  await new Promise((ok, fehler) => {
    const s = document.createElement('script');
    s.src = PEER_URL; s.onload = ok; s.onerror = fehler;
    document.head.append(s);
  });
}

// Gastgeber: Raum öffnen. Rückruf-Funktionen: offen(), hallo(conn, d), daten(conn, d), weg(conn), fehler(e)
export async function raumOeffnen(code, { offen, hallo, daten, weg, fehler }) {
  await peerLaden();
  const peer = new window.Peer(raumId(code));
  const verbindungen = new Set();
  peer.on('error', (e) => fehler?.(e));
  peer.on('open', () => offen?.());
  peer.on('connection', (conn) => {
    conn.on('data', (d) => (d?.typ === 'hallo' ? hallo(conn, d) : daten(conn, d)));
    conn.on('close', () => { verbindungen.delete(conn); weg?.(conn); });
  });
  return {
    aufnehmen: (conn) => verbindungen.add(conn),
    an: (conn, nachricht) => { if (conn?.open) conn.send(nachricht); },
    alle: (nachricht) => verbindungen.forEach((c) => c.open && c.send(nachricht)),
    schliessen: () => peer.destroy(),
  };
}

// Gast: einem Raum beitreten. hallo = { name, avatar }; Rückrufe: daten(d), weg(), fehler(e)
export async function raumBeitreten(code, hallo, { daten, weg, fehler }) {
  await peerLaden();
  const peer = new window.Peer();
  let conn = null;
  peer.on('error', (e) => fehler?.(e));
  peer.on('open', () => {
    conn = peer.connect(raumId(code), { reliable: true });
    conn.on('open', () => conn.send({ typ: 'hallo', ...hallo }));
    conn.on('data', (d) => daten(d));
    conn.on('close', () => weg?.());
  });
  return {
    senden: (nachricht) => { if (conn?.open) conn.send(nachricht); },
    schliessen: () => peer.destroy(),
  };
}
