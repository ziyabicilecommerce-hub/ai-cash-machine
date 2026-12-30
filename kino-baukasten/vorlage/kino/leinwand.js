// Oeffnet die 3D-Leinwand fuer einen Film: gleich fuer den echten Film und fuer die Vorschau im Browser.
import * as THREE from 'three';
import { aufbauen } from './buehne.js';
import { bauen } from './baukasten.js';

export async function leinwand(b, h, worte, film) {
  await Promise.all(['640 190px KinoSchrift', '850 92px KinoSchrift'].map((f) => document.fonts.load(f, '03:00 ÄÖÜ')));
  const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(b, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
  return { r, f: aufbauen(r, b, h, worte, { bauen: (x) => bauen({ ...x, film }) }) };
}
