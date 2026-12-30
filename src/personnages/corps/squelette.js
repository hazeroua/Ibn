// Squelette humain et passage d'une pose (tableau de nombres) aux os :
// cinématique inverse des bras et des jambes, robe tendue autour des jambes, visage.
import * as THREE from 'three';
import { YT, YEUX } from './crane.js';
import { ARTICULATIONS } from './donnees.js';
import { borner, suivre, onduler } from './maths.js';
import { place } from './etoffes_mains.js';
import { chevaucher } from './robe_cheval.js';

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

/** Doigts, du pouce à l'auriculaire ; chacun a trois os : index, index2, index3. */
export const DOIGTS = ['pouce', 'index', 'majeur', 'annulaire', 'auriculaire'];
export const OS_DOIGTS = DOIGTS.flatMap((d) => [d, d + 2, d + 3]);
const cote = (s) => (s > 0 ? 'G' : 'D');
export const PLAN = [
  ['racine', null, 0, 0, 0],
  ['bassin', 'racine', 0, D.bassin, 0], ['ventre', 'bassin', 0, D.ventre, 0], ['torse', 'ventre', 0, D.torse, 0],
  ['cou', 'torse', 0, D.cou, -0.008], ['tete', 'cou', 0, D.tete, 0],
  ['barbe', 'tete', 0, YT - 0.1, 0.08], ['oeilG', 'tete', YEUX.x, YEUX.y, YEUX.z], ['oeilD', 'tete', -YEUX.x, YEUX.y, YEUX.z],
  ['pan', 'tete', 0.03, YT + 0.05, -0.11],
  ['charge', 'torse', 0, 1.2, -0.1], ['portee', 'tete', 0, 1.76, 0], // ce qu'on porte dans le dos et sur la tête (affaires.js)
];
for (const s of [1, -1]) {
  const c = cote(s), x = s * D.epaule[0], h = s * D.hanche[0];
  PLAN.push(
    ['bras' + c, 'torse', x, D.epaule[1], D.epaule[2]], ['avantBras' + c, 'bras' + c, x, D.coude, D.epaule[2]],
    ['main' + c, 'avantBras' + c, x, D.poignet, D.epaule[2]],
    ...OS_DOIGTS.map((nom, i) => { const [ax, ay, az] = ARTICULATIONS[`${Math.floor(i / 3) + 1}-${(i % 3) + 1}`]; return [nom + c, (i % 3 ? OS_DOIGTS[i - 1] : 'main') + c, s * ax, ay, az]; }),
    ['manche' + c, 'avantBras' + c, x, D.poignet + 0.06, D.epaule[2]],
    ['cuisse' + c, 'racine', h, D.hanche[1], 0], ['tibia' + c, 'cuisse' + c, h, D.genou, 0],
    ['pied' + c, 'tibia' + c, h, D.cheville, 0], ['orteils' + c, 'pied' + c, h, 0.025, 0.095],
  );
}
for (let k = 0; k < JUPE.n; k++) {
  PLAN.push(['m' + k, 'racine', 0, JUPE.milieu, 0], ['o' + k, 'racine', 0, JUPE.ourlet, 0]);
}
// Dans la paume droite, l'os « outil » reste toujours vertical (lance, bâton).
export const PAUME = [-D.epaule[0] + 0.034, D.poignet - 0.09, 0];
PLAN.push(['outil', 'mainD', ...PAUME]);
/** Milieu de la première phalange d'un doigt (2 = index … 5 = auriculaire), main gauche au repos. */
export const phalange = (d, u = 0.5) => ARTICULATIONS[d + '-1'].map((x, k) => x + (ARTICULATIONS[d + '-2'][k] - x) * u);
// Sous l'auriculaire gauche, l'os « pendant » reste vertical lui aussi, à un léger balancement près : le chapelet y pend.
PLAN.push(['pendant', 'auriculaireG', ...phalange(5)]);
// Un os sans chair : son échelle dit combien la personne est assise, mouillée, empoussiérée (etoffes_mesure.js).
PLAN.push(['mesure', 'racine', 0, 0, 0]);
// Le coude plie en deux temps et la torsion de la main se partage sur l'avant-bras : des os d'appoint par bras (mains.js, manches.js) ; « deltoide » suit le bras à moitié, l'épaule levée garde sa rondeur.
for (const s of [1, -1]) PLAN.push(['deltoide' + cote(s), 'torse', s * D.epaule[0], D.epaule[1], D.epaule[2]], ['coude' + cote(s), 'bras' + cote(s), s * D.epaule[0], D.coude, D.epaule[2]], ['radius' + cote(s), 'avantBras' + cote(s), s * D.epaule[0], 1.0, D.epaule[2]]);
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

/** Axe de pli de chaque phalange (main gauche) : perpendiculaire au doigt et à la paume. Le pouce plie vers la base de l'annulaire. */
const AXES = OS_DOIGTS.map((nom, i) => {
  const a = ARTICULATIONS[`${Math.floor(i / 3) + 1}-${Math.min(2, (i % 3) + 1)}`], b = ARTICULATIONS[`${Math.floor(i / 3) + 1}-${Math.min(3, (i % 3) + 2)}`];
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  return d.cross(i < 3 ? new THREE.Vector3(0, -0.3, -0.95) : new THREE.Vector3(-1, 0, 0)).normalize();
});
/**
 * Prises, en radians. Pouce : [vers la paume, en travers, pli, pli du bout] ; puis index, majeur, annulaire, auriculaire :
 * [écart vers l'index, pli à la base, au milieu, au bout]. La dernière valeur d'un bras va de la main ouverte (0) à la main molle
 * (MOLLE_A), chaque doigt un peu plus plié que son voisin et le pouce le long, puis au poing (1).
 */
const OUVERTE = [0.28, 0.04, 0.06, 0.04, -0.15, 0.07, 0.12, 0.06, -0.01, 0.11, 0.15, 0.07, 0.09, 0.14, 0.17, 0.08, 0.17, 0.18, 0.18, 0.08], MOLLE_A = 0.4;
const MOLLE = [0.5, 0.1, 0.1, 0.16, -0.13, 0.26, 0.36, 0.17, 0, 0.33, 0.41, 0.2, 0.06, 0.39, 0.47, 0.23, 0.12, 0.44, 0.42, 0.2];
const POING = [-0.45, 0.22, 0.86, 0.73, 0, 1.25, 1.5, 0.8, 0, 1.33, 1.52, 0.82, 0, 1.38, 1.5, 0.8, 0, 1.42, 1.42, 0.8];
export const PRISES = {
  poing: POING,
  pommeau: [-0.53, 0.2, 0.86, 0.73, 0, 1.12, 1.36, 0.72, 0, 1.2, 1.4, 0.74, 0, 1.25, 1.4, 0.74, 0, 1.28, 1.34, 0.72],
  chapelet: [0.3, 0.3, 0.3, 0.3, -0.03, 0.62, 0.86, 0.4, 0, 0.72, 0.95, 0.45, 0.04, 0.82, 1, 0.46, 0.09, 0.9, 0.96, 0.44],
  piece: [0.05, 0.27, 0.7, 0.17, 0.15, 0.97, 0.5, 0.2, -0.1, 0.99, 0.5, 0.2, 0, 1.12, 0.85, 0.4, 0, 1.2, 0.9, 0.4],
  corde: [0.8, 0.55, 0.6, 0.4, 0, 1.15, 1.45, 0.7, 0, 1.22, 1.5, 0.75, 0, 1.27, 1.5, 0.75, 0, 1.3, 1.45, 0.7],
  renes: [0.5, 0.2, 0.4, 0.3, 0, 0.9, 1.35, 0.6, 0, 1.15, 1.45, 0.7, 0, 1.22, 1.45, 0.7, 0, 1.25, 1.4, 0.7],
  posee: [0, 0, 0.1, 0.08, 0.06, 0.12, 0.2, 0.1, 0, 0.16, 0.24, 0.12, -0.05, 0.2, 0.27, 0.12, -0.12, 0.24, 0.27, 0.12],
};
const qa = new THREE.Quaternion(), vx = new THREE.Vector3(1, 0, 0), va = new THREE.Vector3();
const NOMS_MAIN = { G: OS_DOIGTS.map((n) => n + 'G'), D: OS_DOIGTS.map((n) => n + 'D') };
const courante = new Float32Array(20);
function fermer(o, c, s, f, prise, tic) {
  const k = f < 0 ? 0 : f > 1 ? 1 : f, G = courante, p = prise ? prise.p : POING, w = prise ? prise.w : 0, noms = NOMS_MAIN[c];
  if (prise) { const cle = k + 10 * w; if (prise.cle === cle && prise.de === p) return; prise.cle = cle; prise.de = p; } // rien n'a bougé
  // Deux mains au repos ne sont jamais pareilles : chaque doigt a son petit écart, qui s'efface quand le poing se ferme.
  for (let i = 0; i < 20; i++) G[i] = k < MOLLE_A ? OUVERTE[i] + ((MOLLE[i] - OUVERTE[i]) * k) / MOLLE_A : MOLLE[i] + ((POING[i] - MOLLE[i]) * (k - MOLLE_A)) / (1 - MOLLE_A);
  for (let d = 1; d < 5; d++) G[4 * d + 1] += 0.09 * Math.sin(tic * 3.1 + d * 2.3 + s) * (1 - k);
  for (let d = 0; d < 5; d++) for (let j = 0; j < 3; j++) {
    const i = 4 * d + 1 + j, a = AXES[3 * d + j], os = o[noms[3 * d + j]];
    if (!d && !j) { const x = G[0] * (1 - w) + p[0] * w, z = G[1] * (1 - w) + p[1] * w; os.rotation.set(x, 0, -s * z); continue; }
    os.quaternion.setFromAxisAngle(va.set(a.x, s * a.y, s * a.z), G[i] * (1 - w) + p[i] * w);
    if (!j) os.quaternion.premultiply(qa.setFromAxisAngle(vx, -(G[4 * d] * (1 - w) + p[4 * d] * w)));
  }
}

const epaule = new THREE.Vector3();
function poserBras(o, c, P, k, s, haut, corps) {
  const bras = o['bras' + c], avant = o['avantBras' + c], main = o['main' + c];
  epaule.set(s * (D.epaule[0] + (corps.ecart ?? 0) - Math.max(0, haut) * 0.25), D.epaule[1] - D.torse + haut, D.epaule[2]);
  bras.position.copy(epaule);
  let x = P[k], z = P[k + 2];
  const ev = corps.enveloppe, sous = ev ? corps.couvert : 0; let y = P[k + 1] - (P[k + 1] < 1 ? 0.012 * sous : 0), cx = 1;
  // Sous un manteau ou un long voile, la main reste dessous : elle ne va pas plus loin que l'étoffe.
  if (sous > 0.01) {
    z = 0.02 + (z - 0.02) * (1 - 0.72 * sous); // le bras se balance moins
    // Étoffe fermée contre le ventre ou le dos : pas de place, la main glisse vers le côté
    let r = Math.hypot(x, z) || 1e-3, l = place(ev, x, y, z); const serre = sous * borner((1 / Math.hypot(x / r / corps.rx, z / r / (z > 0 ? corps.av : corps.ar)) + (corps.marge ?? 0.012) - l) / 0.035, 0, 1);
    if (serre > 0) { x += (s * 0.18 - x) * serre; z += (0.02 - z) * serre; if (y > 0.94 && serre > 0.6) y += ((0.94 - y) * (serre - 0.6)) / 0.4; r = Math.hypot(x, z) || 1e-3; l = place(ev, x, y, z); }
    if (r > l) { const f = 1 + (l / r - 1) * sous; x *= f; z *= f; } cx = 1 - 0.75 * sous;
  }
  // Manteau rejeté dans le dos : la main ne recule pas jusque dedans, elle s'écarte un peu.
  if (corps.rejete && z < -0.02 && y < 1.15) { x -= s * 0.28 * (z + 0.02); z = -0.02 + 0.12 * (z + 0.02); }
  // La main ne traverse ni le buste ni le ventre.
  if (y > 0.8 && y < 1.47) {
    const rx = corps.rx, rz = z > 0 ? corps.av : corps.ar;
    const e = Math.sqrt((x / rx) ** 2 + (z / rz) ** 2);
    if (e < 1) { if (e < 0.05) z = rz; else { x /= e; z /= e; } }
  }
  // Bras levé : l'épaule monte et rentre avec lui, sinon la manche sort du flanc comme un tuyau
  const leve = borner((y - 1.44) / 0.28, 0, 1) * (1 - sous); epaule.x -= s * 0.058 * leve; epaule.y += 0.062 * leve; bras.position.copy(epaule);
  cible.set(x, y - D.torse, z);
  const flex = plier(epaule, cible, BRAS, AVANT, P[k + 3] * cx, P[k + 4], P[k + 5] * (0.4 + 0.6 * cx));
  az.copy(u).multiplyScalar(-cosA).addScaledVector(w, -sinA);
  const axe = u.cross(w).normalize();
  orienter(bras, hanche.copy(az), axe);
  const del = o['deltoide' + c]; del.position.copy(epaule); del.quaternion.identity().slerp(bras.quaternion, 0.5); del.scale.set(1 + 0.32 * leve, 1, 1 - 0.12 * leve);
  avant.rotation.x = -flex;
  main.rotation.set(P[k + 6], P[k + 7], P[k + 8], 'YXZ');
  // Plié, le coude garde son épaisseur et sa pointe ressort ; la torsion naît sous le coude et finit au poignet.
  const coude = o['coude' + c], pli = Math.sin(flex * 0.5); coude.rotation.x = -0.5 * flex; const tasse = (corps.tasse || 0) * sous * borner((pli - 0.12) / 0.2, 0, 1); coude.position.z = -0.009 * pli * (1 - tasse) + 0.102 * tasse; coude.position.y = D.coude - D.epaule[1] + 0.02 * tasse; coude.scale.set((1 + 0.05 * pli + 0.14 * leve) * (1 - 0.72 * tasse), 1 - 0.4 * tasse, (1 + 0.16 * pli * pli + 0.16 * leve) * (1 - 0.75 * tasse)); // caché sous un manteau, il se tasse au lieu de percer l'étoffe
  o['radius' + c].rotation.y = 0.68 * P[k + 7];
  fermer(o, c, s, P[k + 9], corps.prises ? corps.prises[c] : null, corps.tic || 0);
  // La manche pend sous l'avant-bras.
  q1.setFromAxisAngle(ax.set(1, 0, 0), -flex).premultiply(bras.quaternion).premultiply(q3).invert();
  w.set(0, -1, 0).applyQuaternion(q1);
  const m = o['manche' + c], p0 = D.poignet + 0.06 - D.coude;
  const jeu = (corps.manche ?? 0.06) * (1 - 0.85 * sous); // une manche étroite, ou serrée sous un manteau, ne pend pas
  m.position.set(w.x * jeu, p0 + Math.max(0, w.y) * (0.024 + jeu * 3.6) * (1 - 0.85 * sous), w.z * jeu);
  if (s < 0) o.outil.quaternion.copy(main.quaternion).invert().multiply(q1);
  else o.pendant.quaternion.copy(o.auriculaireG.quaternion).invert().multiply(q2.copy(main.quaternion).invert()).multiply(q1).multiply(q2.setFromEuler(eul.set(corps.balanceX, 0, corps.balanceZ)));
}

/** Mémoire de la robe : rayons courants, amortis d'une image à l'autre. */
export const creerRobe = () => ({ m: new Float32Array(JUPE.n), o: new Float32Array(JUPE.n), pret: false });

const SIN = [], COS = [];
for (let k = 0; k < JUPE.n; k++) { SIN.push(Math.sin((k / JUPE.n) * 2 * Math.PI)); COS.push(Math.cos((k / JUPE.n) * 2 * Math.PI)); }

/** Portée d'une jambe (x, z) vers l'os de robe (s, c). Entre deux os l'étoffe coupe au plus court : chacun des deux voisins va donc aussi loin que la jambe. */
function portee(x, z, s, c) { const p = x * s + z * c, q = Math.abs(x * c - z * s); return p > 0 && q < 0.414 * p ? Math.hypot(x, z) : p > 0 ? 0.924 * p + 0.383 * q : p; }
/** Tend les deux couronnes de la robe autour des genoux et des chevilles. */
function draper(liste, forme, robe, dt, t, vitesse, sol, cx, cz, hy) {
  const [g, d] = jambes, L = JUPE.milieu - JUPE.ourlet;
  // Cuisse à l'horizontale (assis, genou levé) : l'étoffe passe au-dessus de son épaisseur.
  const ep = sol > -1 && hy < 0.35 ? 0.045 : 0.08;
  // Assise : 1 quand les genoux sont à hauteur de hanche. Le drapé s'arrondit alors au lieu de former une boîte.
  const as = borner(1 - (hy - (g.genou.y + d.genou.y) / 2) / 0.25, 0, 1), ecart = borner((Math.abs(g.genou.x - d.genou.x) - 0.16) / 0.2, 0, 1), jeu = forme.jeu + 0.035 * as;
  const epG = ep * borner(1 - (hy - g.genou.y) / 0.4, 0, 1), epD = ep * borner(1 - (hy - d.genou.y) / 0.4, 0, 1);
  // En tailleur, l'étoffe se tend sur chaque genou, se creuse au giron et s'arrondit entre les deux : pas un plateau.
  const tail = as * borner((0.4 - hy) / 0.15, 0, 1), aG = Math.atan2(g.genou.x - cx, g.genou.z - cz), aD = Math.atan2(d.genou.x - cx, d.genou.z - cz);
  const traine = Math.min(0.09, vitesse * 0.016), agite = 0.004 + Math.min(0.03, vitesse * 0.005);
  for (let k = 0; k < JUPE.n; k++) {
    const s = SIN[k], c = COS[k];
    const nm = Math.hypot(forme.mx * s, forme.mz * c), no = Math.hypot(forme.ox * s, forme.oz * c);
    const gG = (g.genou.x - cx) * s + (g.genou.z - cz) * c, gD = (d.genou.x - cx) * s + (d.genou.z - cz) * c;
    const part = 1 / (1 + Math.exp(-(gG - gD) * 24));
    const yG = (g.genou.y + epG) * part + (d.genou.y + epD) * (1 - part);
    const libreM = nm - traine * c + agite * onduler(t * 2.2, k);
    let pres = 1; if (tail > 0) { const a = Math.atan2(s, c), u = Math.atan2(Math.sin(a - aG), Math.cos(a - aG)), v = Math.atan2(Math.sin(a - aD), Math.cos(a - aD)); pres = Math.max(Math.exp(-u * u * 3.2), Math.exp(-v * v * 3.2)); }
    const loin = tail * (1 - pres), rm0 = (Math.max(gG, gD) + jeu - 0.03 * tail) * (1 - 0.3 * loin) + 0.03 * loin;
    let rm = robe.pret ? suivre(robe.m[k], libreM, 9, dt) : libreM;
    if (rm < rm0) rm = rm0; else if (tail > 0.5) rm = rm0;
    robe.m[k] = rm;
    // Point de contact de l'étoffe tendue : on suit la jambe, pas seulement la direction.
    const lm = 0.85 * borner((rm - libreM) / 0.09, 0, 1);
    const tm = lm * (part * ((g.genou.x - cx) * c - (g.genou.z - cz) * s) + (1 - part) * ((d.genou.x - cx) * c - (d.genou.z - cz) * s));
    // Entre les genoux l'étoffe se creuse ; derrière, elle retombe vers le siège.
    const creux = as * (0.075 * ecart * Math.max(0, c) ** 6 + 0.09 * Math.max(0, -c) ** 1.5) - as * 0.018 + 0.085 * loin * (c > 0 ? 1 : 0.4) + 0.012 * tail * Math.sin(k * 2.7);
    const ym = Math.max(sol + 0.05, JUPE.milieu + (yG - D.genou) - creux);
    const cG = (g.cheville.x - cx) * s + (g.cheville.z - cz) * c, cD = (d.cheville.x - cx) * s + (d.cheville.z - cz) * c;
    const ro0 = Math.max(portee(g.cheville.x - cx, g.cheville.z - cz, s, c), portee(d.cheville.x - cx, d.cheville.z - cz, s, c)) + forme.jeu;
    const libreO = rm + (no - nm) + 0.13 * (1 - borner((ym - sol) / 0.36, 0, 1)) - traine * (c < 0 ? 1.7 : 0.8) * c + agite * 1.8 * onduler(t * 2.2 - 0.7, k);
    let ro = robe.pret ? suivre(robe.o[k], libreO, 7, dt) : libreO;
    if (ro < ro0) ro = ro0; if (tail > 0.5) ro = Math.max(ro0 * 0.9, rm + 0.03 + 0.05 * loin);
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
  const bal = 0.05 + Math.min(0.2, vitesse * 0.08); forme.corps.balanceX = bal * onduler(t * 2.1, 3) + Math.min(0.25, vitesse * 0.06); forme.corps.balanceZ = bal * onduler(t * 1.7, 9);
  poserBras(o, 'G', P, I.BRASG, 1, P[I.EG] + (forme.corps.pente ?? 0), forme.corps);
  poserBras(o, 'D', P, I.BRASD, -1, P[I.ED] + (forme.corps.pente ?? 0), forme.corps);
  poserJambe(o, 'G', P, I.JAMBEG, 1, jambes[0]);
  poserJambe(o, 'D', P, I.JAMBED, -1, jambes[1]);
  if (forme.jupe) draper(listeRobe, forme.jupe, robe, dt, t, vitesse, sol, P[0], P[2], D.hanche[1] + P[1]);
  if (forme.jupe && robe.cheval > 0.01) chevaucher(listeRobe, forme.jupe, jambes, P[0], P[2], D.hanche[1] + P[1], JUPE.milieu, robe.cheval, t, vitesse, robe.mehari);
}

/** Le pan du turban a son poids : quand la tête tourne ou s'élance, il reste en arrière, dépasse, puis se calme. */
function trainer(o, t) {
  const m = o.tete.matrixWorld.elements, q = o.pan.userData, cap = Math.atan2(m[8], m[10]), dt = t - (q.t ?? -1);
  if (!(dt > 0 && dt < 0.12) || Math.abs(m[12] - q.px) + Math.abs(m[14] - q.pz) > 1) { q.x = q.z = q.vx = q.vz = q.av = 0; } else {
    let d = cap - q.cap; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    const av = ((m[12] - q.px) * Math.sin(cap) + (m[14] - q.pz) * Math.cos(cap)) / dt, h = Math.min(dt, 0.034), elan = borner((av - q.av) / dt, -12, 12), virage = borner(d / dt, -7, 7);
    q.vz += (virage * 7 - 55 * q.z - 5.5 * q.vz) * h; q.vx += (elan * 1.6 - 55 * q.x - 5.5 * q.vx) * h;
    q.z = borner(q.z + q.vz * h, -0.75, 0.75); q.x = borner(q.x + q.vx * h, -0.12, 0.6); q.av += (av - q.av) * 0.4;
  }
  q.t = t; q.cap = cap; q.px = m[12]; q.pz = m[14];
}
const plafond = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/**
 * Expression du visage. f : { cligner, bouche, sourcils, colere, regardX, regardY, plisser, sourire, peine } ; r : visage au repos ;
 * E : poids des cibles, dans l'ordre cligner, plisser, ouvrir, levres, coins, sourire, hausser, peiner, froncer.
 */
export function animerVisage(o, E, f, r, t, vitesse) {
  const ly = f.regardX * 0.5, lx = -f.regardY * 0.36;
  o.oeilG.rotation.set(lx, ly, 0); o.oeilD.rotation.set(lx, ly, 0);
  // La paupière suit le regard : elle descend avec lui.
  // Au repos l'œil est éveillé : la paupière touche l'iris, elle ne le coupe jamais ; elle ne tombe que si le regard tombe.
  const lourde = r.dur || r.contenu || r.balafre || r.malice ? r.paupieres || 0 : Math.min(0, r.paupieres || 0) * 0.6 + Math.max(0, r.paupieres || 0) * 0.3 - 0.09;
  const repos = lourde + Math.max(0, lx - 0.06) * 0.62 - Math.max(0, -lx) * 0.25 - Math.min(0.25, Math.max(0, f.sourcils) * 0.12);
  E[0] = Math.max(-0.25, Math.min(1, repos + (1 - repos) * f.cligner)); // un peu négatif : l'œil s'ouvre
  E[1] = plafond(r.dur || r.contenu || r.balafre || r.malice ? f.plisser + (r.repos.plisser || 0) : f.plisser * 0.55 + (r.repos.plisser || 0) * 0.3) * (1 - 0.6 * f.cligner); /* un passant qui sourit garde les yeux ouverts */ E[2] = plafond(f.bouche * 0.42); E[3] = plafond((r.repos.levres || 0) * Math.max(0, 1 - f.bouche * 2) + f.levres);
  E[4] = plafond((r.repos.coins || 0) + f.peine * 0.3); E[5] = plafond((r.repos.sourire || 0) + f.sourire * 0.45);
  E[6] = f.sourcils < 0 ? Math.max(-0.5, f.sourcils * 0.6) : plafond(f.sourcils * 0.6); /* la colère abaisse le sourcil */ E[7] = plafond((r.repos.peiner || 0) + f.peine * 0.7); E[8] = plafond((r.repos.froncer || 0) + f.colere * 0.6);
  const v = Math.min(1, vitesse / 5);
  trainer(o, t); const pan = o.pan.userData;
  o.pan.rotation.set(0.1 + v * 0.75 + 0.07 * onduler(t * 2 + v * t, 1) + pan.x, 0, 0.06 * onduler(t * 1.6, 2) * (1 + v) + pan.z);
  o.barbe.rotation.set(0.05 * onduler(t * 1.3, 4) + v * 0.12, 0, 0.05 * onduler(t * 1.1, 5));
}
