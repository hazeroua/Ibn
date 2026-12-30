/** Modèles de secours, si un fichier de src/personnages manque : simples, mais lisibles et animés. */
import * as THREE from 'three';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function piece(parent, geo, c, x, y, z) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c) : c);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function humainSimple({ couleurs } = {}) {
  const groupe = new THREE.Group(), corps = new THREE.Group();
  groupe.add(corps);
  const robe = couleurs?.robe ?? 0xf4ead6;
  const jambes = [-0.1, 0.1].map((x) => {
    const j = new THREE.Group(); j.position.set(x, 0.85, 0); corps.add(j);
    piece(j, new THREE.CylinderGeometry(0.07, 0.055, 0.8, 6), 0x9b6b45, 0, -0.42, 0);
    piece(j, new THREE.BoxGeometry(0.1, 0.07, 0.24), 0xb5623c, 0, -0.81, 0.05);
    return j;
  });
  piece(corps, new THREE.CylinderGeometry(0.17, 0.31, 1.0, 9), robe, 0, 0.92, 0);
  piece(corps, new THREE.CylinderGeometry(0.21, 0.2, 0.07, 9), 0x8c2f39, 0, 1.0, 0);
  const bras = [-0.23, 0.23].map((x) => {
    const b = new THREE.Group(); b.position.set(x, 1.38, 0); corps.add(b);
    piece(b, new THREE.CylinderGeometry(0.06, 0.09, 0.56, 7), robe, 0, -0.28, 0);
    piece(b, new THREE.IcosahedronGeometry(0.05, 0), 0xb98259, 0, -0.6, 0);
    return b;
  });
  piece(corps, new THREE.IcosahedronGeometry(0.13, 1), 0xb98259, 0, 1.6, 0);
  piece(corps, new THREE.TorusGeometry(0.11, 0.055, 6, 10), 0xe9a21b, 0, 1.69, 0).rotation.x = Math.PI / 2;
  piece(corps, new THREE.IcosahedronGeometry(0.1, 1), 0xe9a21b, 0, 1.72, 0);
  let phase = 0;
  return {
    groupe,
    maj(dt, { vitesse = 0, auSol = true, monte = false } = {}) {
      phase += dt * (2 + vitesse * 1.55);
      const a = monte ? 0 : Math.min(0.85, vitesse * 0.17), s = Math.sin(phase) * a;
      jambes[0].rotation.x = monte ? -1.1 : auSol ? s : -0.6; jambes[1].rotation.x = monte ? -1.1 : auSol ? -s : 0.4;
      bras[0].rotation.x = monte ? -0.7 : -s; bras[1].rotation.x = monte ? -0.7 : s;
      corps.position.y = (monte ? -0.85 : 0) + Math.abs(Math.cos(phase)) * a * 0.06;
      corps.rotation.x = Math.min(0.2, vitesse * 0.025);
    },
    geste() {}, regarder() {}, parler() {},
    ancre: () => corps,
  };
}

export function chevalSimple({ couleur = 0x5b3520 } = {}) {
  const groupe = new THREE.Group(), corps = new THREE.Group(), noir = 0x1d1411;
  groupe.add(corps);
  const robe = mat(couleur);
  piece(corps, new THREE.CylinderGeometry(0.33, 0.36, 1.45, 9), robe, 0, 1.22, 0).rotation.x = Math.PI / 2;
  const cou = piece(corps, new THREE.CylinderGeometry(0.13, 0.25, 0.95, 7), robe, 0, 1.68, 0.88); cou.rotation.x = 0.62;
  const tete = piece(corps, new THREE.CylinderGeometry(0.075, 0.14, 0.56, 6), robe, 0, 1.98, 1.32); tete.rotation.x = 2.1;
  piece(corps, new THREE.BoxGeometry(0.05, 0.8, 0.2), noir, 0, 1.82, 0.78).rotation.x = 0.62;
  const queue = piece(corps, new THREE.ConeGeometry(0.1, 0.9, 6), noir, 0, 1.0, -0.86); queue.rotation.x = 2.85;
  piece(corps, new THREE.BoxGeometry(0.62, 0.05, 0.6), 0x8c2f39, 0, 1.57, 0);
  const pattes = [[-0.18, 0.55], [0.18, 0.55], [-0.18, -0.55], [0.18, -0.55]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 1.05, z); corps.add(p);
    piece(p, new THREE.CylinderGeometry(0.1, 0.05, 1.0, 6), robe, 0, -0.5, 0);
    piece(p, new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), noir, 0, -1, 0);
    return p;
  });
  const selle = new THREE.Object3D(); selle.position.set(0, 1.62, 0); corps.add(selle);
  let phase = 0;
  return {
    groupe, selle,
    maj(dt, { vitesse = 0 } = {}) {
      phase += dt * (vitesse > 0.1 ? 3 + vitesse * 0.95 : 0);
      const a = Math.min(0.75, vitesse * 0.12), galop = vitesse > 6.5;
      const dec = galop ? [0, 0.5, 2.6, 3.1] : [0, Math.PI, Math.PI, 0];
      pattes.forEach((p, i) => { p.rotation.x = Math.sin(phase + dec[i]) * a; });
      corps.position.y = Math.abs(Math.sin(phase)) * a * 0.12;
      corps.rotation.x = galop ? Math.sin(phase) * 0.06 : 0;
      queue.rotation.z = Math.sin(phase * 0.5) * 0.15;
    },
    cabrer() {}, brouter() {}, hennir() {},
  };
}

/** Importe un module sans jamais faire échouer le jeu. */
export async function importer(chemin) {
  try { return await import(chemin); } catch (e) {
    console.warn(`Module absent ou en erreur : ${chemin} (${e.message})`);
    return null;
  }
}
