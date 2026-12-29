// Foule lointaine : un InstancedMesh par tenue, marche calculée dans le shader.
import * as THREE from 'three';
import { MATIERE } from './batisseur.js';
import { composer } from './tenues.js';
import { NOMS_OS, D } from './squelette.js';
import { modeler } from '../humain.js';
import { foulee } from './poses.js';
import { TAU, hasard } from './maths.js';

const geometries = new Map();
let matiere = null;

/** Allège la géométrie d'une tenue : le squelette devient deux attributs (amplitude, pivot). */
function geometrieFoule(tenue) {
  let g = geometries.get(tenue);
  if (g) return g;
  const t = composer({ tenue, graine: 3 }), source = modeler(t, 0);
  const n = source.attributes.position.count, bal = new Float32Array(n * 2);
  const p = source.attributes.position, si = source.attributes.skinIndex, sw = source.attributes.skinWeight;
  for (let i = 0; i < n; i++) {
    let meilleur = 0;
    for (let k = 1; k < 4; k++) if (sw.array[i * 4 + k] > sw.array[i * 4 + meilleur]) meilleur = k;
    const nom = NOMS_OS[si.array[i * 4 + meilleur]], s = nom.endsWith('G') ? 1 : -1;
    if (/^(cuisse|tibia|pied|orteils)/.test(nom)) { bal[2 * i] = s; bal[2 * i + 1] = D.hanche[1]; } else if (/^(bras|avantBras|main|doigts|manche|outil)/.test(nom)) { bal[2 * i] = -0.8 * s; bal[2 * i + 1] = D.epaule[1]; } else if (/^[mo]\d$/.test(nom)) {
      bal[2 * i] = 0.75 * Math.max(-1, Math.min(1, p.getX(i) / 0.12)); bal[2 * i + 1] = D.hanche[1];
    }
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', p); g.setAttribute('normal', source.attributes.normal); g.setAttribute('color', source.attributes.color);
  g.setAttribute('balance', new THREE.BufferAttribute(bal, 2));
  g.setIndex(source.index);
  g.userData.triangles = source.userData.triangles; g.userData.echelle = t.taille / 1.75;
  geometries.set(tenue, g);
  return g;
}

function matiereFoule() {
  if (matiere) return matiere;
  matiere = MATIERE.clone();
  matiere.name = 'foule';
  matiere.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 balance;\nattribute vec2 pas;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ang = balance.x * pas.y * sin(pas.x);
        float yy = transformed.y - balance.y, ca = cos(ang), sa = sin(ang);
        if (balance.y > 0.0) { transformed.y = balance.y + yy * ca + transformed.z * sa; transformed.z = transformed.z * ca - yy * sa; }
        transformed.y += pas.y * 0.05 * abs(cos(pas.x));
        transformed.x += pas.y * 0.05 * cos(pas.x) * step(0.9, transformed.y);`);
  };
  matiere.customProgramCacheKey = () => 'foule-ibn';
  return matiere;
}

/**
 * Passants lointains (au-delà d'environ 35 m).
 * @param {Array<{tenue?: string, x?: number, y?: number, z?: number, angle?: number, vitesse?: number, graine?: number}>} liste
 * @returns {{ groupe: THREE.Group, membres: object[], maj(dt: number): void }} modifier membres[i].x, .y, .z,
 * .angle, .vitesse ou .visible, puis appeler maj(dt).
 */
export function creerFoule(liste) {
  const groupe = new THREE.Group(), lots = new Map(), membres = [];
  groupe.name = 'foule';
  for (const o of liste) {
    const tenue = o.tenue || 'marchand', r = hasard((o.graine ?? membres.length) + 1);
    const m = { x: 0, y: 0, z: 0, angle: 0, vitesse: 0, visible: true, ...o, tenue, phase: r() * TAU, taille: 0.95 + r() * 0.1, clarte: [0.86 + r() * 0.2, 0.86 + r() * 0.18, 0.84 + r() * 0.2] };
    membres.push(m);
    if (!lots.has(tenue)) lots.set(tenue, []);
    lots.get(tenue).push(m);
  }
  const maille = [], c = new THREE.Color();
  for (const [tenue, l] of lots) {
    const g = geometrieFoule(tenue).clone(), pas = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 2), 2);
    pas.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('pas', pas);
    const im = new THREE.InstancedMesh(g, matiereFoule(), l.length);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
    l.forEach((m, i) => im.setColorAt(i, c.setRGB(...m.clarte)));
    groupe.add(im);
    maille.push({ im, l, pas, e: geometrieFoule(tenue).userData.echelle });
  }
  const foule = {
    groupe, membres,
    maj(dt) {
      for (const { im, l, pas, e } of maille) {
        const T = im.instanceMatrix.array;
        for (let i = 0; i < l.length; i++) {
          const m = l[i], k = m.visible ? e * m.taille : 0, s = Math.sin(m.angle) * k, q = Math.cos(m.angle) * k, j = i * 16;
          m.phase = (m.phase + (dt * m.vitesse * TAU) / foulee(m.vitesse)) % TAU;
          T[j] = q; T[j + 2] = -s; T[j + 5] = k; T[j + 8] = s; T[j + 10] = q; T[j + 12] = m.x; T[j + 13] = m.y; T[j + 14] = m.z; T[j + 15] = 1;
          pas.array[2 * i] = m.phase; pas.array[2 * i + 1] = Math.min(0.6, m.vitesse * 0.3);
        }
        im.instanceMatrix.needsUpdate = true; pas.needsUpdate = true;
      }
    },
    liberer() { groupe.removeFromParent(); for (const { im } of maille) { im.geometry.dispose(); im.dispose(); } },
  };
  foule.maj(0);
  return foule;
}
