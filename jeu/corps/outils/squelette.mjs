// Le squelette unique du jeu, et le passage d'une pose (58 nombres, voir gestes.bin) aux rotations des os.
// Au repos, bras le long du corps et os sans rotation : une animation vaut pour tous les corps.
import { borner, croix, fois, long, moins, mixer, plus, point, qAxe, qBase, qInv, qMul, qVec, qYXZ, torsion, unite } from './maths.mjs';

export const J = {
  bassin: [0, 0.96, 0], ventre: [0, 1.06, 0], torse: [0, 1.2, -0.01], cou: [0, 1.515, -0.012], tete: [0, 1.615, 0.012],
  clavicule: [0.03, 1.402, 0], epaule: [0.176, 1.385, -0.005], coude: [0.176, 1.109, -0.005], poignet: [0.176, 0.861, -0.005],
  hanche: [0.09, 0.925, 0], genou: [0.09, 0.49, 0], cheville: [0.09, 0.085, 0], orteils: [0.09, 0.025, 0.095],
};
export const BRAS = J.epaule[1] - J.coude[1], AVANT = J.coude[1] - J.poignet[1], CUISSE = J.hanche[1] - J.genou[1], TIBIA = J.genou[1] - J.cheville[1];
/** Doigts de la main gauche au repos : pouce, index, majeur, annulaire, auriculaire, trois os chacun (ressources/corps.bin). */
export const DOIGTS = [
  [0.1728, 0.8452, 0.02], [0.1505, 0.8342, 0.04], [0.1317, 0.8088, 0.0604], [0.1708, 0.7781, 0.0216], [0.1628, 0.7529, 0.0252], [0.1511, 0.7318, 0.0273],
  [0.176, 0.7787, -0.005], [0.1633, 0.7462, -0.0099], [0.1508, 0.7214, -0.012], [0.1764, 0.7851, -0.0249], [0.1661, 0.7575, -0.0344], [0.1555, 0.735, -0.04],
  [0.1708, 0.7948, -0.044], [0.1625, 0.7767, -0.0528], [0.1543, 0.764, -0.0581],
].map(([x, y, z]) => [x, y - 0.023, z]);
export const NOMS_DOIGTS = ['pouce', 'index', 'majeur', 'annulaire', 'auriculaire'].flatMap((d) => [d + '1', d + '2', d + '3']);
/** Trois brins d'étoffe qui pendent dans le dos (burnous, voile) : le moteur les fait bouger. */
export const CAPE = [-0.13, 0, 0.13];

/** [nom, parent, position au repos] */
export const OS = [
  ['racine', null, [0, 0, 0]], ['bassin', 'racine', J.bassin], ['ventre', 'bassin', J.ventre], ['torse', 'ventre', J.torse],
  ['cou', 'torse', J.cou], ['tete', 'cou', J.tete], ['oeilG', 'tete', [0.03, 1.661, 0.107]], ['oeilD', 'tete', [-0.03, 1.661, 0.107]],
];
for (const s of [1, -1]) {
  const c = s > 0 ? 'G' : 'D', m = (p) => [s * p[0], p[1], p[2]];
  OS.push(['epaule' + c, 'torse', m(J.clavicule)], ['bras' + c, 'epaule' + c, m(J.epaule)], ['avantBras' + c, 'bras' + c, m(J.coude)]);
  OS.push(['radius' + c, 'avantBras' + c, m([0.176, 0.977, -0.005])], ['main' + c, 'avantBras' + c, m(J.poignet)]);
  NOMS_DOIGTS.forEach((n, i) => OS.push([n + c, i % 3 ? NOMS_DOIGTS[i - 1] + c : 'main' + c, m(DOIGTS[i])]));
  OS.push(['cuisse' + c, 'bassin', m(J.hanche)], ['tibia' + c, 'cuisse' + c, m(J.genou)], ['pied' + c, 'tibia' + c, m(J.cheville)], ['orteils' + c, 'pied' + c, m(J.orteils)]);
}
CAPE.forEach((x, k) => { for (let i = 0; i < 3; i++) OS.push([`cape${k}${i}`, i ? `cape${k}${i - 1}` : 'torse', [x, 1.34 - 0.3 * i, -0.15 - 0.015 * i]]); });
// En queue pour conserver les indices du visage, des doigts et de la cape.
for (const s of [1,-1]) {
  const c=s>0?'G':'D', miroir=p=>[s*p[0],p[1],p[2]];
  OS.push(['deltoide'+c,'epaule'+c,miroir(J.epaule)],['coude'+c,'bras'+c,miroir(J.coude)]);
}
const demi = q => {
  const v = q.map(x=>q[3]<0?-x:x); v[3]+=1;
  const n = Math.hypot(...v); return v.map(x=>x/n);
};
export const RANG = Object.fromEntries(OS.map((o, i) => [o[0], i]));
export const PARENT = OS.map((o) => (o[1] === null ? -1 : RANG[o[1]]));

/** Rang de chaque valeur d'une pose. */
export const I = { B: 0, BR: 3, V: 6, T: 9, C: 12, H: 15, EG: 18, ED: 19, BRASG: 20, BRASD: 30, JAMBEG: 40, JAMBED: 49, TAILLE: 58 };

/** Membre à deux segments : direction du premier os, axe de charnière, pliure. */
function plier(de, but, a, b, pole) {
  const v = moins(but, de), d = long(v), u = d < 1e-4 ? [0, -1, 0] : fois(v, 1 / d), L = borner(d, Math.abs(a - b) + 0.02, (a + b) * 0.9995);
  let w = moins(pole, fois(u, point(pole, u))); if (long(w) < 1e-3) w = moins([0, 0, 1], fois(u, u[2])); w = unite(w);
  const ca = borner((a * a + L * L - b * b) / (2 * a * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
  return { u, w, dir: plus(fois(u, ca), fois(w, sa)), pli: Math.PI - Math.acos(borner((a * a + b * b - L * L) / (2 * a * b), -1, 1)) };
}
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

const AXES = NOMS_DOIGTS.map((_, i) => { const d = i - (i % 3), k = Math.min(1, i % 3), v = unite(moins(DOIGTS[d + k + 1], DOIGTS[d + k])); return unite(croix(v, i < 3 ? [0, -0.3, -0.95] : [-1, 0, 0])); });
// Main ouverte, molle, fermée. Pouce : [vers la paume, en travers, pli, pli du bout] ; les autres : [écart, base, milieu, bout].
const OUVERTE = [0.28, 0.04, 0.06, 0.04, -0.15, 0.07, 0.12, 0.06, -0.01, 0.11, 0.15, 0.07, 0.09, 0.14, 0.17, 0.08, 0.17, 0.18, 0.18, 0.08];
const MOLLE = [0.5, 0.1, 0.1, 0.16, -0.13, 0.26, 0.36, 0.17, 0, 0.33, 0.41, 0.2, 0.06, 0.39, 0.47, 0.23, 0.12, 0.44, 0.42, 0.2];
const POING = [-0.45, 0.22, 0.86, 0.73, 0, 1.25, 1.5, 0.8, 0, 1.33, 1.52, 0.82, 0, 1.38, 1.5, 0.8, 0, 1.42, 1.42, 0.8];
function fermer(L, c, s, k) {
  k = borner(k, 0, 1); const G = OUVERTE.map((o, i) => (k < 0.4 ? mixer(o, MOLLE[i], k / 0.4) : mixer(MOLLE[i], POING[i], (k - 0.4) / 0.6)));
  for (let d = 1; d < 5; d++) G[4 * d + 1] += 0.07 * Math.sin(d * 2.3 + s) * (1 - k);
  for (let d = 0; d < 5; d++) for (let j = 0; j < 3; j++) {
    const n = RANG[NOMS_DOIGTS[3 * d + j] + c], a = AXES[3 * d + j];
    if (!d && !j) { L[n] = qMul(qAxe(X, G[0]), qAxe(Z, -s * G[1])); continue; }
    const q = qAxe([a[0], s * a[1], s * a[2]], G[4 * d + 1 + j]); L[n] = j ? q : qMul(qAxe(X, -G[4 * d]), q);
  }
}

/** Place libre autour du buste habillé : la main ne traverse ni la robe ni le ventre. */
const TOUR = { x: 0.225, av: 0.175, ar: 0.165 };
/** Rotations locales de tous les os pour la pose P, et place du bassin. */
export function resoudre(P, mains = null) {
  const L = OS.map(() => [0, 0, 0, 1]), e = (i) => qYXZ(P[i], P[i + 1], P[i + 2]), bassin = [P[0], J.bassin[1] + P[1], P[2]], qB = e(I.BR);
  L[RANG.bassin] = qB; L[RANG.ventre] = e(I.V); L[RANG.torse] = e(I.T); L[RANG.cou] = e(I.C); L[RANG.tete] = e(I.H);
  for (const [s, c, k, h] of [[1, 'G', I.BRASG, P[I.EG]], [-1, 'D', I.BRASD, P[I.ED]]]) {
    let [x, y, z] = [P[k], P[k + 1], P[k + 2]];
    let pole = [P[k + 3], P[k + 4], P[k + 5]];
    if (mains) { // mains données dans le repère du personnage : une paume posée au sol y reste quand le dos se penche
      const qV = qMul(qB, L[RANG.ventre]), qT = qMul(qV, L[RANG.torse]), o = plus(plus(bassin, qVec(qB, moins(J.ventre, J.bassin))), qVec(qV, moins(J.torse, J.ventre)));
      [x, y, z] = plus(J.torse, qVec(qInv(qT), moins([x, y, z], o))); pole = qVec(qInv(qT), pole);
    } else if (y > 0.8 && y < 1.47) { const f = Math.hypot(x / TOUR.x, z / (z > 0 ? TOUR.av : TOUR.ar)); if (f < 0.05) z = TOUR.av; else if (f < 1) { x /= f; z /= f; } }
    // Bras levé : la clavicule monte avec lui
    const leve = borner((y - 1.44) / 0.28, 0, 1), a = borner((h + 0.055 * leve) / 0.146, -0.3, 0.6), qE = qAxe(Z, s * a);
    const ep = plus([s * J.clavicule[0], J.clavicule[1], J.clavicule[2]], qVec(qE, [s * (J.epaule[0] - J.clavicule[0]), J.epaule[1] - J.clavicule[1], J.epaule[2] - J.clavicule[2]]));
    const m = plier(ep, [x, y, z], BRAS, AVANT, pole), haut = fois(m.dir, -1), axe = unite(croix(m.u, m.w)), qb = qBase(axe, haut, croix(axe, haut));
    L[RANG['epaule' + c]] = qE; L[RANG['bras' + c]] = qMul(qInv(qE), qb); L[RANG['avantBras' + c]] = qAxe(X, -m.pli);
    L[RANG['main' + c]] = qYXZ(P[k + 6], P[k + 7], P[k + 8]); L[RANG['radius' + c]] = qAxe(Y, 0.6 * P[k + 7]);
    if (mains) { const qA = qMul(qMul(qMul(qMul(qB, L[RANG.ventre]), L[RANG.torse]), qb), L[RANG['avantBras' + c]]), qM = qMul(qInv(qA), mains[c]); L[RANG['main' + c]] = qM; L[RANG['radius' + c]] = qAxe(Y, 0.6 * torsion(qM, Y)); }
    L[RANG['deltoide'+c]]=demi(L[RANG['bras'+c]]);
    L[RANG['coude'+c]]=demi(L[RANG['avantBras'+c]]);
    fermer(L, c, s, P[k + 9]);
  }
  for (const [s, c, k] of [[1, 'G', I.JAMBEG], [-1, 'D', I.JAMBED]]) {
    const ha = plus(bassin, qVec(qB, [s * J.hanche[0], J.hanche[1] - J.bassin[1], 0])), m = plier(ha, [P[k], P[k + 1], P[k + 2]], CUISSE, TIBIA, [P[k + 6], P[k + 7], P[k + 8]]);
    const haut = fois(m.dir, -1), axe = unite(croix(fois(m.u, -1), m.w)), qc = qBase(axe, haut, croix(axe, haut)), qt = qMul(qc, qAxe(X, m.pli));
    L[RANG['cuisse' + c]] = qMul(qInv(qB), qc); L[RANG['tibia' + c]] = qAxe(X, m.pli);
    L[RANG['pied' + c]] = qMul(qInv(qt), qYXZ(P[k + 3], P[k + 4], 0)); L[RANG['orteils' + c]] = qAxe(X, -P[k + 5]);
  }
  return { L, bassin };
}

/** Places et rotations de tous les os dans le repère du personnage. */
/** repos : place des os au repos, quand une carrure écarte les bras (voir `reposDe`). */
export function deployer({ L, bassin }, repos = OS.map((o) => o[2])) {
  const p = [], q = [];
  repos.forEach((r, i) => {
    const a = PARENT[i]; if (a < 0) { p[i] = r; q[i] = L[i]; return; }
    p[i] = plus(p[a], qVec(q[a], i === RANG.bassin ? bassin : moins(r, repos[a]))); q[i] = qMul(q[a], L[i]);
  });
  return { p, q };
}

/** Décalage vers l'extérieur de l'épaule, du coude et du poignet pour le corps H (voir chair.mjs). */
export const ecartDe = (H) => H.bras.map((x) => x - J.epaule[0]);
export function reposDe(H) {
  const [e, c, m] = ecartDe(H); return OS.map(([n, , p]) => { const s = n.endsWith('G') ? 1 : -1, d = /^(bras|deltoide)/.test(n) ? e : /^(avantBras|coude)/.test(n) ? c : /^radius/.test(n) ? (c + m) / 2 : /^(main|pouce|index|majeur|annulaire|auriculaire)/.test(n) ? m : 0; return [p[0] + s * d, p[1], p[2]]; });
}
