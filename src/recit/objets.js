/** Ce que l'histoire met dans les mains : une paire de babouches, un livre, et le geste de lire. */
import * as THREE from 'three';
import { GESTES } from '../personnages/corps/gestes.js';
import { I } from '../personnages/corps/squelette.js';
import { mettreMain } from '../personnages/corps/poses.js';

let cuir = null, papier = null, reliure = null, forme = null, semelle = null;

/** Une babouche de cuir jaune, talon rabattu : semelle le long de +Z, pointe devant. */
export function babouche() {
  if (!forme) {
    cuir = new THREE.MeshStandardMaterial({ color: '#8a6428', roughness: 0.78, side: THREE.DoubleSide }); reliure = new THREE.MeshStandardMaterial({ color: '#3c2216', roughness: 0.7 }); papier = new THREE.MeshStandardMaterial({ color: '#b9aa86', roughness: 0.95, side: THREE.DoubleSide });
    const s = new THREE.Shape(); s.moveTo(-0.03, -0.12); s.bezierCurveTo(-0.045, -0.02, -0.052, 0.07, 0, 0.145); s.bezierCurveTo(0.052, 0.07, 0.045, -0.02, 0.03, -0.12); s.bezierCurveTo(0.015, -0.14, -0.015, -0.14, -0.03, -0.12);
    semelle = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 8 }).rotateX(Math.PI / 2);
    // L'empeigne : une demi-coque sur l'avant du pied
    const n = 12, r = 9, p = [], t = [];
    for (let j = 0; j <= r; j++) for (let i = 0; i <= n; i++) { const v = j / r, a = (i / n) * Math.PI, z = -0.01 + v * 0.15, l = 0.05 * Math.sqrt(Math.max(0, 1 - v ** 3.2)); p.push(-Math.cos(a) * l, Math.sin(a) * 0.052 * Math.sqrt(Math.max(0, 1 - v ** 2.4)), z); }
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; t.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    forme = new THREE.BufferGeometry(); forme.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); forme.setIndex(t); forme.computeVertexNormals();
  }
  const g = new THREE.Group(); g.add(new THREE.Mesh(semelle, reliure), new THREE.Mesh(forme, cuir)); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return g;
}

/** La paire, tenue par les talons, qui pend de la main. */
export function paire() {
  const g = new THREE.Group(), a = babouche(), b = babouche(); a.rotation.set(Math.PI / 2 + 0.12, 0, 0.12); b.rotation.set(Math.PI / 2 - 0.1, 0.2, -0.16); a.position.set(-0.02, -0.12, 0.012); b.position.set(0.028, -0.125, -0.022); g.add(a, b); return g;
}

/** Un livre ouvert, écrit de points et de traits illisibles : jamais de fausse écriture. */
export function livre() {
  babouche(); const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.006, 0.17), reliure), pages = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.016, 0.158), papier); plat.position.set(s * 0.058, 0, 0); pages.position.set(s * 0.055, 0.011, 0);
    const aile = new THREE.Group(); aile.add(plat, pages); aile.rotation.z = s * 0.24; g.add(aile);
  }
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); return g;
}

/** Le même, fermé : le dos en haut, la tranche vers le bas. */
export function livreFerme() {
  babouche(); const g = new THREE.Group();
  for (const [x, y, l, h, p, m] of [[-0.0095, 0, 0.003, 0.115, 0.17, reliure], [0.0095, 0, 0.003, 0.115, 0.17, reliure], [0, 0.0555, 0.022, 0.004, 0.17, reliure], [0, 0, 0.016, 0.107, 0.16, papier]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m); o.position.set(x, y, 0); o.castShadow = o.receiveShadow = true; g.add(o); }
  return g;
}

/**
 * Lire, le livre posé sur les deux paumes. `lecture.leve` (0 à 1) : il lève le nez de sa page.
 */
export const lecture = { leve: 0 };
GESTES.lire_en_selle ??= {
  duree: 9, boucle: true, libre: 0.8, poser(P, u, t, f, c) {
    const z = 0.3 + c.saillie, bas = 1 - lecture.leve;
    P[I.H] += 0.3 * bas; P[I.C] += 0.12 * bas; P[I.T] += 0.05; P[I.H + 1] += 0.05 * Math.sin(t * 0.7) * bas;
    mettreMain(P, 1, 0.105, 1.145, z, 0.8, -0.6, -0.4, 0, 0.3, -0.5, 0.35); mettreMain(P, -1, 0.105, 1.145, z + 0.01, 0.8, -0.6, -0.4, 0, 0.3, -0.5, 0.35);
    f.regardY -= 0.55 * bas; f.plisser = Math.max(f.plisser, 0.25 * bas);
  },
};
/** Met le livre dans les mains d'un humain ; rend de quoi l'enlever. */
export function faireLire(h) {
  const l = livre(); l.position.set(0, -0.11, 0.345); l.rotation.set(0.62, 0, 0); h.ancre('torse').add(l); h.geste('lire_en_selle', { boucle: true });
  return () => { l.removeFromParent(); h.geste(null); };
}
