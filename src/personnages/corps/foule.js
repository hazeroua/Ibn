// Foule lointaine : un InstancedMesh par grande coupe d'habit. Dans le shader, chacun garde sa taille, sa largeur, sa voûte, le port de ses bras
// et ses couleurs à lui : robe, coiffe, pièce de dessus, peau. Personne n'est la copie d'un autre, et cela ne coûte aucun appel de dessin.
import * as THREE from 'three';
import { MATIERES, nouvelleMatiere } from './matiere.js';
import { composer } from './tenues.js';
import { eloigner, silhouette } from './variete.js';
import { teinte } from './batisseur.js';
import { NOMS_OS, D } from './squelette.js';
import { modeler } from '../humain.js';
import { AFFAIRES } from './affaires.js';
import { foulee } from './poses.js';
import { TAU, hasard } from './maths.js';
import { varier } from './gens_armes.js';

const geometries = new Map();
let matiere = null;
/** Zone teinte de chaque pièce d'habit (PIECE, etoffes.js) : 1 robe, 2 coiffe, 3 dessus ; 0 garde sa couleur. */
const ZONES = [0, 1, 1, 3, 3, 3, 2, 2, 2, 0];
/** Les quatre couleurs d'une personne, dans l'ordre des zones 1 à 4. */
const couleursDe = (t) => [t.robe.couleur, t.coiffe?.linge?.couleur ?? t.coiffe?.couleur ?? t.robe.couleur, t.burnous?.couleur ?? t.gilet?.couleur ?? t.manteau?.couleur ?? t.ceinture?.couleur ?? t.robe.couleur, t.peau];
/** De loin, les coupes se rangent en familles : le corps, puis la tête. */
const TETES = { linge: 'turban', turban: 'turban', cheche: 'turban', foulard: 'calotte', calotte: 'calotte', calottep: 'calotte', chechia: 'calotte', bonnet: 'calotte', nu: 'nu', boucles: 'nu', capuche: 'capuche', casque: 'casque' };
const CORPS = { relevee: 'robe', tablier: 'robe', saroual: 'tunique', drape: 'manteau', burnousR: 'burnous' };
function coupeDe(t) {
  const [c, h] = silhouette(t).split('/'), objets = (t.objets ?? []).filter((o) => o[0] !== 'bijoux' && o[0] !== 'chapelet' && o[0] !== 'sacoche' && !AFFAIRES[o[0]]);
  return [(t.garde ? t.nom + '-' : '') + (CORPS[c] ?? c), h.startsWith('voile') ? (h.includes('long') ? 'voileL' : 'voile') : TETES[h] ?? h, t.feminin || t.visage.femme ? 'f' : '', t.taille < 1.42 ? 'e' : '', t.barbe ? (t.barbe === 'longue' ? 'l' : 'b') : '', objets.length ? JSON.stringify(objets) : ''].join('|');
}

/** Allège la géométrie d'une tenue : le squelette devient un attribut (amplitude, pivot, zone de couleur) ; la couleur, un rapport à celle de la pièce. */
function geometrieFoule(coupe, t) {
  let g = geometries.get(coupe);
  if (g) return g;
  const source = modeler({ ...t, tache: null, visage: { ...t.visage, farine: 0 } }, 0), // la saleté d'un métier reste à celui qui l'exerce
     n = source.attributes.position.count, bal = new Float32Array(n * 3), col = source.attributes.color.array.slice(), pieces = source.userData.zones, C = couleursDe(t).map(teinte);
  const p = source.attributes.position, si = source.attributes.skinIndex, sw = source.attributes.skinWeight, ma = source.attributes.aMat.array;
  for (let i = 0; i < n; i++) {
    let meilleur = 0;
    for (let k = 1; k < 4; k++) if (sw.array[i * 4 + k] > sw.array[i * 4 + meilleur]) meilleur = k;
    const nom = NOMS_OS[si.array[i * 4 + meilleur]], s = nom.endsWith('G') ? 1 : -1;
    if (/^(cuisse|tibia|pied|orteils)/.test(nom)) { bal[3 * i] = s; bal[3 * i + 1] = D.hanche[1]; } else if (/^(bras|avantBras|main|pouce|index|majeur|annulaire|auriculaire|manche|outil)/.test(nom)) { bal[3 * i] = -0.8 * s; bal[3 * i + 1] = D.epaule[1]; } else if (/^[mo]\d$/.test(nom)) {
      bal[3 * i] = 0.75 * Math.max(-1, Math.min(1, p.getX(i) / 0.12)); bal[3 * i + 1] = D.hanche[1];
    }
    const piece = pieces ? pieces[i] & 15 : 0, zone = piece ? ZONES[piece] : ma[i] === MATIERES.peau ? 4 : 0, bord = zone > 0 && zone < 4 && [0, 1, 2].some((k) => col[3 * i + k] > 1.35 * Math.max(0.004, C[zone - 1][k])), z = bord ? 0 : zone; bal[3 * i + 2] = z; // un galon plus clair que la pièce garde sa couleur : en rapport, il brillerait sur un habit clair
    if (z) for (let k = 0; k < 3; k++) col[3 * i + k] = Math.min(5, col[3 * i + k] / Math.max(0.004, C[z - 1][k]));
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', p); g.setAttribute('normal', source.attributes.normal); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aMat', source.attributes.aMat); g.setAttribute('aRide', source.attributes.aRide); if (source.attributes.aTissu) g.setAttribute('aTissu', source.attributes.aTissu);
  g.setAttribute('balance', new THREE.BufferAttribute(bal, 3));
  g.setIndex(source.index);
  g.userData.triangles = source.userData.triangles; g.userData.carrure = t.carrure; g.userData.ventre = t.ventre;
  geometries.set(coupe, g);
  return g;
}

function matiereFoule() {
  if (matiere) return matiere;
  matiere = nouvelleMatiere({ nom: 'foule', simple: true, avant: (s) => {
    s.vertexShader = s.vertexShader
      .replace(/attribute vec3 aAssisP;\s*attribute vec4 aAssisN;/, 'const vec3 aAssisP = vec3(0.0); const vec4 aAssisN = vec4(0.0);') // la foule ne s'en sert pas : 16 attributs au plus
      .replace('#include <common>', `#include <common>
uniform vec4 uMeteo; attribute vec3 balance; attribute vec3 pas; attribute vec4 teintes; attribute vec4 maintien;
vec3 deplierTeinte(float c) { return pow(vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0, vec3(2.2)); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        if (balance.z > 0.5) vColor.rgb *= deplierTeinte(balance.z < 1.5 ? teintes.x : balance.z < 2.5 ? teintes.y : balance.z < 3.5 ? teintes.z : teintes.w);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMesure.x = 0.85 * uMeteo.x; // de loin, chacun est mouillé comme la rue
        float ang = balance.x * pas.y * sin(pas.x), cote = balance.y > 1.2 ? -sign(balance.x) : 0.0;
        ang += (cote > 0.5 ? maintien.x : cote < -0.5 ? maintien.y : 0.0) * (1.0 - min(0.7, pas.y * 1.6));
        float pli = abs(balance.x) > 0.9 && transformed.y < 0.49 ? pas.y * 2.4 * max(0.0, balance.x * cos(pas.x)) : 0.0, yg = transformed.y - 0.49; // la jambe qui passe plie le genou
        if (pli > 0.0) { transformed.y = 0.49 + yg * cos(pli) - transformed.z * sin(pli); transformed.z = transformed.z * cos(pli) + yg * sin(pli); }
        float yy = transformed.y - balance.y, ca = cos(ang), sa = sin(ang);
        if (balance.y > 0.0) { transformed.y = balance.y + yy * ca + transformed.z * sa; transformed.z = transformed.z * ca - yy * sa; transformed.x -= cote * maintien.z * yy; }
        float haut = max(0.0, transformed.y - 1.0); float dos_ = min(haut, 0.44); transformed.z += maintien.w * (dos_ * dos_ * 1.5 + (haut - dos_) * 0.45); transformed.y -= maintien.w * haut * 0.2; // au-dessus du col, la tête suit sans s'allonger
        transformed.y -= 0.88 * (1.0 - cos(pas.y * sin(pas.x))); // jambes écartées, tout le corps descend : le pied reste au sol
        // Assis : le bas du corps se tasse, les genoux viennent en avant
        float bas = clamp(transformed.y / 0.93, 0.0, 1.0); transformed.y -= pas.z * bas; transformed.z += pas.z * 0.62 * sin(bas * 3.14159); transformed.x *= 1.0 + pas.z * 0.7 * sin(bas * 3.14159) * step(balance.y, 1.2);`);
  } });
  return matiere;
}
/** Une couleur dans un seul nombre. */
const plier = (hex, k = 1) => { const n = parseInt(hex.slice(1), 16), f = (d) => Math.min(255, Math.round(((n >> d) & 255) * k)); return f(16) * 65536 + f(8) * 256 + f(0); };
// Bras gauche et droit vers l'avant (radians), bras écartés, selon le port des mains (ports.js)
const BRAS = [[0, 0, 0], [-0.1, 0, 0.34], [0.42, 0.42, -0.12], [-0.36, -0.36, 0], [0.4, 0.02, 0.04], [0.62, 0, 0], [1.15, 0.6, -0.05], [0.6, 0.6, -0.1], [0.95, 0, 0], [1.4, 0.55, 0], [-0.1, -0.1, 0.36], [0.8, 0.78, -0.14], [1.35, 0, -0.02]];
function maintienDe(t, r) {
  const q = t.port, b = BRAS[q?.mains ?? 0] ?? BRAS[0], d = () => (r() - 0.5) * 0.64, g = (q?.a ?? 1) > 0.5; return [b[g ? 0 : 1] + d(), b[g ? 1 : 0] + d(), b[2] + d() * 0.5, t.voute + (r() - 0.4) * 0.3];
}

const ecartMaintien = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) + Math.abs(a[3] - b[3]);

/**
 * Passants lointains (au-delà d'environ 30 m).
 * @param {Array<{tenue?: string, fiche?: object, x?: number, y?: number, z?: number, angle?: number, vitesse?: number, graine?: number, modele?: boolean}>} liste
 * @returns {{ groupe: THREE.Group, membres: object[], maj(dt: number): void }} modifier membres[i].x, .y, .z,
 * .angle, .vitesse, .assis ou .visible, puis appeler maj(dt). Une fiche (variete.js) ou `modele: true` : le passant garde ses couleurs.
 */
export function creerFoule(liste) {
  const groupe = new THREE.Group(), lots = new Map(), membres = [], maintiens = [];
  groupe.name = 'foule';
  for (let o of liste) {
    if (!o.fiche && !o.modele && !o.couleurs && !o.objets) { const v = varier(o.tenue ?? 'marchand', o.graine ?? membres.length); if (v) o = { ...o, ...v }; } // personne n'est fait en série, même sans fiche
    const graine = o.graine ?? membres.length, r = hasard(graine + 1 + membres.length * 0.37), t = composer({ tenue: o.tenue, graine, couleurs: o.couleurs, barbe: o.barbe, objets: o.objets, taille: o.taille, fiche: o.fiche });
    const c = o.fiche ? 1 : 0.86 + r() * 0.24, coupe = coupeDe(t), base = geometrieFoule(coupe, t), large = (t.large ?? 1) * Math.min(1.25, Math.max(0.8, t.carrure / base.userData.carrure)), e = (t.taille / 1.75) * (o.fiche ? 1 : 0.95 + r() * 0.1);
    const m = { x: 0, y: 0, z: 0, angle: 0, vitesse: 0, visible: true, ...o, tenue: t.nom, phase: r() * TAU, haut: e, large: e * large, fond: e * (1 + (large - 1) * 0.8 + (t.ventre - base.userData.ventre) * 1.4), teintes: couleursDe(t).map((h, i) => plier(h, i === 3 ? 1 : c)), maintien: eloigner(maintiens, () => maintienDe(t, r), ecartMaintien, 90) }; maintiens.push(m.maintien);
    membres.push(m);
    if (!lots.has(coupe)) lots.set(coupe, []);
    lots.get(coupe).push(m);
  }
  // Un seul tampon pour toute la foule (matrice 16, pas 3, teintes 4, maintien 4) : un envoi à la carte graphique par image
  const maille = [], PAR = 27, tampon = new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, liste.length) * PAR), PAR, 1), D32 = tampon.array; tampon.setUsage(THREE.DynamicDrawUsage); let debut = 0;
  for (const [coupe, l] of lots) {
    const g = geometries.get(coupe).clone(), d = debut * PAR; debut += l.length;
    g.setAttribute('pas', new THREE.InterleavedBufferAttribute(tampon, 3, d + 16)); g.setAttribute('teintes', new THREE.InterleavedBufferAttribute(tampon, 4, d + 19)); g.setAttribute('maintien', new THREE.InterleavedBufferAttribute(tampon, 4, d + 23));
    const im = new THREE.InstancedMesh(g, matiereFoule(), 1);
    im.instanceMatrix = new THREE.InterleavedBufferAttribute(tampon, 16, d);
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
    groupe.add(im);
    maille.push({ im, l, d });
  }
  const foule = {
    groupe, membres,
    maj(dt) {
      for (let b = 0; b < maille.length; b++) {
        const { im, l, d } = maille[b], T = D32; let n = 0;
        // Seuls les visibles sont dessinés, rangés en tête du lot.
        for (let q0 = 0; q0 < l.length; q0++) {
          const m = l[q0]; if (!m.visible) continue;
          const i = n++, s = Math.sin(m.angle), q = Math.cos(m.angle), j = d + i * PAR, c = m.teintes, a = m.maintien;
          m.phase = (m.phase + (dt * m.vitesse * TAU) / (m.haut * foulee(m.vitesse / m.haut))) % TAU;
          T[j] = q * m.large; T[j + 1] = 0; T[j + 2] = -s * m.large; T[j + 5] = m.haut; T[j + 8] = s * m.fond; T[j + 10] = q * m.fond; T[j + 12] = m.x; T[j + 13] = m.y; T[j + 14] = m.z; T[j + 15] = 1;
          T[j + 16] = m.phase; T[j + 17] = Math.min(0.6, foulee(m.vitesse) * 0.27 * Math.min(1, m.vitesse * 3)); T[j + 18] = m.assis === true ? 0.78 : m.assis || 0;
          T[j + 19] = c[0]; T[j + 20] = c[1]; T[j + 21] = c[2]; T[j + 22] = c[3]; T[j + 23] = a[0]; T[j + 24] = a[1]; T[j + 25] = a[2]; T[j + 26] = a[3];
        }
        im.count = n; im.visible = n > 0;
      }
      tampon.needsUpdate = true;
    },
    liberer() { groupe.removeFromParent(); for (const { im } of maille) { im.geometry.dispose(); im.dispose(); } },
  };
  foule.maj(0);
  return foule;
}
