// Die Kanäle in Buffer an einer Stelle. 31.12.: Der Nutzer hat alle Konten umbenannt und in Buffer neu verbunden - neue Nummern.
// "schluessel" ist der alte interne Name: daran hängen Verlauf, Film-Plan und die Sperre gegen doppelte Geschichten. Nicht ändern.
// "name" steht heute in der App. "nachtfrass" gibt es zweimal (TikTok und Instagram), deshalb nie nur nach dem Namen gehen.
export const KANAL_LISTE = [
  { schluessel: 'futureflowx3', id: '6b35835dff36e1dda24b5933', name: 'lichtsammler1', dienst: 'tiktok' },
  { schluessel: 'futureflowxx', id: '6b358788ff36e1dda24b8f54', name: 'totenstill2', dienst: 'tiktok' },
  { schluessel: 'zyx_7851', id: '6b358848ff36e1dda24b9892', name: 'nachtfrass', dienst: 'tiktok' },
  { schluessel: 'desk.rebel', id: '6b35b313ff36e1dda24f40d7', name: 'lichtsammler2', dienst: 'instagram' },
  { schluessel: 'purivelle.785', id: '6b35b3cdff36e1dda24f47b8', name: 'nachtfrass', dienst: 'instagram' },
  { schluessel: 'giyuuu sama', id: '6b35b979ff36e1dda24f9faf', name: 'Purella', dienst: 'youtube' },
];
const DIENST = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
const finde = (x) => KANAL_LISTE.find((k) => k.id === x || k.schluessel === x || k.schluessel.replace(/\s+/g, '-') === x);
/** Interner Name zu einer Buffer-Nummer (sonst der Name aus Buffer) - damit die Statistik weiterläuft */
export const schluesselFuer = (id, sonst = '') => finde(id)?.schluessel ?? sonst;
/** So heißt der Kanal heute, z. B. "nachtfrass (Instagram)" */
export const anzeigeName = (x) => { const k = finde(x); return k ? `${k.name} (${DIENST[k.dienst]})` : String(x); };
