// Wickhaven – Lageplan: wo jede Insel liegt und wie sie aussieht. Eine Quelle für Karte, Spiel und Tests.
export const HAFEN = { R: 78, y: 10 };
export const ABSTAND = 238;
export const ZONEN = [
  { nr: 1, id: 'wiese', winkel: 0, R: 68, y: 10, farbe: '#ffd764', oben: '#6fae58', obenMat: 'Grass', erde: '#7b5a48', fels: '#5d5672', stil: { farbe: '#b0825a', mat: 'WoodPlanks', pfosten: '#7c5840', licht: '#ffd764', seil: '#d9c39a' } },
  { nr: 2, id: 'wald', winkel: 60, R: 70, y: 16, farbe: '#ff9d4a', oben: '#a8743c', obenMat: 'LeafyGrass', erde: '#6d4a3c', fels: '#5a4a5e', stil: { farbe: '#8c5f42', mat: 'Wood', pfosten: '#5f4032', licht: '#ff9d4a', seil: '#c79a62' } },
  { nr: 3, id: 'kristall', winkel: 120, R: 68, y: 6, farbe: '#c58bff', oben: '#6c5a98', obenMat: 'Slate', erde: '#4b3f70', fels: '#3f3762', stil: { farbe: '#8a7bb3', mat: 'Slate', pfosten: '#5f5290', licht: '#c58bff' } },
  { nr: 4, id: 'frost', winkel: 180, R: 72, y: 14, farbe: '#7fe6ff', oben: '#e6f2fb', obenMat: 'Snow', erde: '#9fc0d8', fels: '#7394b8', stil: { farbe: '#a9d3ea', mat: 'Ice', pfosten: '#6f9cc0', licht: '#7fe6ff' } },
  { nr: 5, id: 'glut', winkel: 240, R: 70, y: 10, farbe: '#ff6a3d', oben: '#3a3038', obenMat: 'Basalt', erde: '#4a2f30', fels: '#2e2733', stil: { farbe: '#4f434c', mat: 'Basalt', pfosten: '#2f2830', licht: '#ff6a3d' } },
  { nr: 6, id: 'sterne', winkel: 300, R: 72, y: 34, farbe: '#9fb4ff', oben: '#39427c', obenMat: 'Slate', erde: '#2f3468', fels: '#272a55', stil: { farbe: '#5a67b0', mat: 'Marble', pfosten: '#d9c27a', licht: '#ffe9a8' } },
].map((z) => { const w = z.winkel * Math.PI / 180; return { ...z, w, x: Math.sin(w) * ABSTAND, z: Math.cos(w) * ABSTAND }; });
/** Unter dieser Höhe wird man zurückgesetzt. Auf der Glut-Insel liegt die Lava höher. */
export const STURZ = -22;
export const LAVA = { zone: 5, ueber: 3.2 };
