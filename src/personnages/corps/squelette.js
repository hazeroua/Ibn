// Squelette humain et passage d'une pose (tableau de nombres) aux os :
// cinématique inverse des bras et des jambes, robe tendue autour des jambes, visage.
import * as THREE from 'three';
import { YT, YEUX } from './tete.js';
import { borner, suivre, onduler } from './maths.js';

/** Position des articulations au repos (personnage d'1,75 m, bras le long du corps). */
export const D = {
  hanche: [0.09, 0.925, 0], genou: 0.49, cheville: 0.085,
  epaule: [0.176, 1.408, -0.005], coude: 1.132, poignet: 0.884,
  bassin: 0.96, ventre: 1.06, torse: 1.2, cou: 1.455, tete: 1.535,
};
const CUISSE = D.hanche[1] - D.genou, TIBIA = D.genou - D.cheville;
const BRAS = D.epaule[1] - D.coude, AVANT = D.coude - D.poignet;
/** Niveaux des deux couronnes d'os de la robe. */
export const JUPE = { n: 8, milieu: 0.5, ourlet: 0.1 };

const cote = (s) => (s > 0 ? 'G' : 'D');
export const PLAN = [
  ['racine', null, 0, 0, 0],
  ['bassin', 'racine', 0, D.bassin, 0], ['ventre', 'bassin', 0, D.ventre, 0], ['torse', 'ventre', 0, D.torse, 0],
  ['cou', 'torse', 0, D.cou, -0.008], ['tete', 'cou', 0, D.tete, 0],
  ['machoire', 'tete', 0, YT - 0.02, -0.01], ['barbe', 'machoire', 0, YT - 0.12, 0.07],
  ['yeux', 'tete', 0, YEUX.y, YEUX.z], ['paupieres', 'tete', 0, YEUX.y, YEUX.z],
  ['sourcilG', 'tete', 0.034, YEUX.y + 0.026, 0.09], ['sourcilD', 'tete', -0.034, YEUX.y + 0.026, 0.09],
  ['pan', 'tete', 0.03, YT + 0.05, -0.11],
];
for (const s of [1, -1]) {
  const c = cote(s), x = s * D.epaule[0], h = s * D.hanche[0];
  PLAN.push(
    ['bras' + c, 'torse', x, D.epaule[1], D.epaule[2]], ['avantBras' + c, 'bras' + c, x, D.coude, D.epaule[2]],
    ['main' + c, 'avantBras' + c, x, D.poignet, D.epaule[2]], ['doigts' + c, 'main' + c, x, D.poignet - 0.082, D.epaule[2]],
    ['manche' + c, 'avantBras' + c, x, D.poignet + 0.06, D.epaule[2]],
    ['cuisse' + c, 'racine', h, D.hanche[1], 0], ['tibia' + c, 'cuisse' + c, h, D.genou, 0],
    ['pied' + c, 'tibia' + c, h, D.cheville, 0], ['orteils' + c, 'pied' + c, h, 0.025, 0.095],
  );
}
for (let k = 0; k < JUPE.n; k++) {
  PLAN.push(['m' + k, 'racine', 0, JUPE.milieu, 0], ['o' + k, 'racine', 0, JUPE.ourlet, 0]);
}
// Dans la paume droite, l'os « outil » reste toujours vertical (lance, bâton).
export const PAUME = [-D.epaule[0] + 0.014, D.poignet - 0.07, 0.012];
PLAN.push(['outil', 'mainD', ...PAUME]);
export const NOMS_OS = PLAN.map((l) => l[0]);

/** Rang de chaque valeur dans une pose. Les bras (10) et les jambes (9) se suivent, gauche puis droite. */
export const I = {
  B: 0, BR: 3, V: 6, T: 9, C: 12, H: 15, EG: 18, ED: 19, BRASG: 20, BRASD: 30, JAMBEG: 40, JAMBED: 49, TAILLE: 58,
};

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const u = new THREE.Vector3(), w = new THREE.Vector3(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
const hanche = new THREE.Vector3(), cible = new THREE.Vector3();
const base = new THREE.Matrix4(), eul = new THREE.Euler();
const jambes = [
  { genou: new THREE.Vector3(), cheville: new THREE.Vector3() },
  { genou: new THREE.Vector3(), cheville: new THREE.Vector3() },
];

/** Résout un membre à deux segments. Remplit u (axe), w (perpendiculaire vers le pli) et renvoie la flexion. */
let cosA = 1, sinA = 0;
function plier(depart, but, a, b, px, py, pz) {
  u.copy(but).sub(depart);
  let d = u.length();
  if (d < 1e-4) { u.set(0, -1, 0); d = 1e-4; } else u.divideScalar(d);
  const L = borner(d, Math.abs(a - b) + 0.02, (a + b) * 0.9995);
  w.set(px, py, pz);
  w.addScaledVector(u, -w.dot(u));
  if (w.lengthSq() < 1e-6) { w.set(0, 0, 1); w.addScaledVector(u, -w.dot(u)); }
  w.normalize();
  cosA = borner((a * a + L * L - b * b) / (2 * a * L), -1, 1);
  sinA = Math.sqrt(1 - cosA * cosA);
  if (d !== L) but.copy(depart).addScaledVector(u, L);
  return Math.PI - Math.acos(borner((a * a + b * b - L * L) / (2 * a * b), -1, 1));
}

function orienter(os, versHaut, axeX) {
  ay.copy(versHaut); ax.copy(axeX); az.crossVectors(ax, ay);
  base.makeBasis(ax, ay, az);
  os.quaternion.setFromRotationMatrix(base);
}

function poserJambe(o, c, P, k, s, memoire) {
  const { ['cuisse' + c]: cuisse, ['tibia' + c]: tibia, ['pied' + c]: pied, ['orteils' + c]: orteils } = o;
  hanche.set(s * D.hanche[0], D.hanche[1] - D.bassin, 0).applyQuaternion(o.bassin.quaternion).add(o.bassin.position);
  cuisse.position.copy(hanche);
  cible.set(P[k], P[k + 1], P[k + 2]);
  const flex = plier(hanche, cible, CUISSE, TIBIA, P[k + 6], P[k + 7], P[k + 8]);
  // Direction de la cuisse, puis axe de charnière du genou.
  az.copy(u).multiplyScalar(-cosA).addScaledVector(w, -sinA);
  memoire.genou.copy(hanche).addScaledVector(az, -CUISSE);
  memoire.cheville.copy(cible);
  u.negate();
  const axe = u.cross(w).normalize();
  orienter(cuisse, cible.copy(az), axe);
  tibia.rotation.x = flex;
  q1.setFromAxisAngle(ax.set(1, 0, 0), flex).premultiply(cuisse.quaternion).invert();
  q2.setFromEuler(eul.set(P[k + 3], P[k + 4], 0, 'YXZ'));
  pied.quaternion.multiplyQuaternions(q1, q2);
  orteils.rotation.x = -P[k + 5];
}

const epaule = new THREE.Vector3();
function poserBras(o, c, P, k, s, haut, corps) {
  const bras = o['bras' + c], avant = o['avantBras' + c], main = o['main' + c];
  epaule.set(s * (D.epaule[0] - Math.max(0, haut) * 0.25), D.epaule[1] - D.torse + haut, D.epaule[2]);
  bras.position.copy(epaule);
  let x = P[k], z = P[k + 2];
  const y = P[k + 1];
  // La main ne traverse ni le buste ni le ventre.
  if (y > 0.8 && y < 1.47) {
    const rx = corps.rx, rz = z > 0 ? corps.av : corps.ar;
    const e = Math.sqrt((x / rx) ** 2 + (z / rz) ** 2);
    if (e < 1) { if (e < 0.05) z = rz; else { x /= e; z /= e; } }
  }
  cible.set(x, y - D.torse, z);
  const flex = plier(epaule, cible, BRAS, AVANT, P[k + 3], P[k + 4], P[k + 5]);
  az.copy(u).multiplyScalar(-cosA).addScaledVector(w, -sinA);
  const axe = u.cross(w).normalize();
  orienter(bras, hanche.copy(az), axe);
  avant.rotation.x = -flex;
  main.rotation.set(P[k + 6], P[k + 7], P[k + 8], 'YXZ');
  o['doigts' + c].rotation.z = -s * P[k + 9] * 1.5;
  // La manche pend sous l'avant-bras.
  q1.setFromAxisAngle(ax.set(1, 0, 0), -flex).premultiply(bras.quaternion).premultiply(q3).invert();
  w.set(0, -1, 0).applyQuaternion(q1);
  const m = o['manche' + c], p0 = D.poignet + 0.06 - D.coude;
  m.position.set(w.x * 0.06, p0 + Math.max(0, w.y) * 0.05, w.z * 0.06);
  if (s < 0) o.outil.quaternion.copy(main.quaternion).invert().multiply(q1);
}

/** Mémoire de la robe : rayons courants, amortis d'une image à l'autre. */
export const creerRobe = () => ({ m: new Float32Array(JUPE.n), o: new Float32Array(JUPE.n), pret: false });

const SIN = [], COS = [];
for (let k = 0; k < JUPE.n; k++) { SIN.push(Math.sin((k / JUPE.n) * 2 * Math.PI)); COS.push(Math.cos((k / JUPE.n) * 2 * Math.PI)); }

/** Tend les deux couronnes de la robe autour des genoux et des chevilles. */
function draper(liste, forme, robe, dt, t, vitesse, sol, cx, cz, hy) {
  const [g, d] = jambes, L = JUPE.milieu - JUPE.ourlet;
  // Cuisse à l'horizontale (assis, genou levé) : l'étoffe passe au-dessus de son épaisseur.
  const ep = sol > -1 && hy < 0.35 ? 0.045 : 0.08;
  const epG = ep * borner(1 - (hy - g.genou.y) / 0.4, 0, 1), epD = ep * borner(1 - (hy - d.genou.y) / 0.4, 0, 1);
  const traine = Math.min(0.09, vitesse * 0.016), agite = 0.004 + Math.min(0.03, vitesse * 0.005);
  for (let k = 0; k < JUPE.n; k++) {
    const s = SIN[k], c = COS[k];
    const nm = Math.hypot(forme.mx * s, forme.mz * c), no = Math.hypot(forme.ox * s, forme.oz * c);
    const gG = (g.genou.x - cx) * s + (g.genou.z - cz) * c, gD = (d.genou.x - cx) * s + (d.genou.z - cz) * c;
    const part = 1 / (1 + Math.exp(-(gG - gD) * 24));
    const yG = (g.genou.y + epG) * part + (d.genou.y + epD) * (1 - part);
    const libreM = nm - traine * c + agite * onduler(t * 2.2, k);
    const rm0 = Math.max(gG, gD) + forme.jeu;
    let rm = robe.pret ? suivre(robe.m[k], libreM, 9, dt) : libreM;
    if (rm < rm0) rm = rm0;
    robe.m[k] = rm;
    // Point de contact de l'étoffe tendue : on suit la jambe, pas seulement la direction.
    const lm = 0.85 * borner((rm - libreM) / 0.09, 0, 1);
    const tm = lm * (part * ((g.genou.x - cx) * c - (g.genou.z - cz) * s) + (1 - part) * ((d.genou.x - cx) * c - (d.genou.z - cz) * s));
    const ym = Math.max(sol + 0.05, JUPE.milieu + (yG - D.genou));
    const cG = (g.cheville.x - cx) * s + (g.cheville.z - cz) * c, cD = (d.cheville.x - cx) * s + (d.cheville.z - cz) * c;
    const ro0 = Math.max(cG, cD) + forme.jeu * 0.85;
    const libreO = rm + (no - nm) + 0.13 * (1 - borner((ym - sol) / 0.36, 0, 1)) - traine * (c < 0 ? 1.7 : 0.8) * c + agite * 1.8 * onduler(t * 2.2 - 0.7, k);
    let ro = robe.pret ? suivre(robe.o[k], libreO, 7, dt) : libreO;
    if (ro < ro0) ro = ro0;
    // Près du sol, l'étoffe se tasse au lieu de s'étaler.
    let dr = borner(ro - rm, -0.16, 0.05 + 0.3 * borner((ym - sol) / 0.42, 0, 1));
    let yo = ym - Math.sqrt(L * L - dr * dr);
    if (yo < sol + 0.012) { dr = Math.max(dr, Math.min(0.09, (sol + 0.012 - yo) * 0.3)); yo = sol + 0.012; }
    ro = rm + dr;
    robe.o[k] = ro;
    // Les sommets portent déjà leur rayon de repos : l'os ne transmet que l'écart.
    const om = liste[2 * k], oo = liste[2 * k + 1];
    const lo = 0.8 * borner((ro0 - libreO) / 0.12, 0, 1), po = 1 / (1 + Math.exp(-(cG - cD) * 24));
    const to = lo * (po * ((g.cheville.x - cx) * c - (g.cheville.z - cz) * s) + (1 - po) * ((d.cheville.x - cx) * c - (d.cheville.z - cz) * s)) + (1 - lo) * tm;
    om.position.set(cx + s * (rm - nm) + c * tm, ym, cz + c * (rm - nm) - s * tm);
    oo.position.set(cx + s * (ro - no) + c * to, yo, cz + c * (ro - no) - s * to);
  }
  robe.pret = true;
}

/** Prépare la liste des os de robe, dans l'ordre attendu par `appliquer`. */
export function osDeRobe(os) {
  const l = [];
  for (let k = 0; k < JUPE.n; k++) l.push(os['m' + k], os['o' + k]);
  return l;
}

/**
 * Applique une pose complète.
 * @param {object} o os par nom
 * @param {Float32Array} P pose
 * @param {{jupe: object|null, corps: object}} forme gabarit du vêtement
 */
export function appliquer(o, listeRobe, P, forme, robe, dt, t, vitesse, sol) {
  o.bassin.position.set(P[0], D.bassin + P[1], P[2]);
  o.bassin.rotation.set(P[3], P[4], P[5], 'YXZ');
  o.ventre.rotation.set(P[6], P[7], P[8], 'YXZ');
  o.torse.rotation.set(P[9], P[10], P[11], 'YXZ');
  o.cou.rotation.set(P[12], P[13], P[14], 'YXZ');
  o.tete.rotation.set(P[15], P[16], P[17], 'YXZ');
  q3.copy(o.bassin.quaternion).multiply(o.ventre.quaternion).multiply(o.torse.quaternion);
  poserBras(o, 'G', P, I.BRASG, 1, P[I.EG], forme.corps);
  poserBras(o, 'D', P, I.BRASD, -1, P[I.ED], forme.corps);
  poserJambe(o, 'G', P, I.JAMBEG, 1, jambes[0]);
  poserJambe(o, 'D', P, I.JAMBED, -1, jambes[1]);
  if (forme.jupe) draper(listeRobe, forme.jupe, robe, dt, t, vitesse, sol, P[0], P[2], D.hanche[1] + P[1]);
}

/** Expression du visage. f : { cligner, bouche, sourcils, colere, regardX, regardY, plisser } */
export function animerVisage(o, f, t, vitesse) {
  o.paupieres.rotation.x = Math.max(f.cligner * 1.22, f.plisser * 0.42) - f.sourcils * 0.12 - f.regardY * 0.14;
  o.yeux.position.x = f.regardX * 0.0058;
  o.yeux.position.y = YEUX.y - D.tete + f.regardY * 0.0035;
  o.machoire.rotation.x = f.bouche * 0.2;
  const h = YEUX.y + 0.026 - D.tete + f.sourcils * 0.0075 - f.colere * 0.005;
  o.sourcilG.position.y = h; o.sourcilD.position.y = h + f.malice * 0.005;
  o.sourcilG.rotation.z = f.colere * 0.3 - f.sourcils * 0.1; o.sourcilD.rotation.z = -o.sourcilG.rotation.z;
  const v = Math.min(1, vitesse / 5);
  o.pan.rotation.set(0.1 + v * 0.75 + 0.07 * onduler(t * 2 + v * t, 1), 0, 0.06 * onduler(t * 1.6, 2) * (1 + v));
  o.barbe.rotation.set(0.05 * onduler(t * 1.3, 4) + v * 0.12, 0, 0.05 * onduler(t * 1.1, 5));
}
