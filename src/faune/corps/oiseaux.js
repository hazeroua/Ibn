// Oiseaux posés : une fiche par espèce (mesures vraies), un seul modeleur. Le vol est dans ../vol.js. [P]
import { MATIERES, lireDetail, munirDetail, niveau, nuance, virer } from '../../personnages/corps/batisseur.js';
import { TAU, adoucir, borner, courbeDouce, frac, hasard, onduler } from '../../personnages/corps/maths.js';
import { animer, plan, plumer } from '../../personnages/corps/oiseaux.js';
import { nouvelleMatiere } from '../../personnages/corps/matiere.js';
import { garder } from './charpente.js';

/** Plumage : un grain fin et mat, sans les stries du poil. */
const PLUMAGE = nouvelleMatiere({ nom: 'plumage', simple: true }); PLUMAGE.defines.MAT_ECHELLE = '9.0000';

const FUSEAU = [[0, 0.16], [0.08, 0.6], [0.25, 0.98], [0.45, 1], [0.7, 0.74], [0.9, 0.38], [1, 0.05]];
/** Aile repliée : couvertures en rangs d'écailles, puis les rémiges qui dépassent vers la queue. a : { x, y, z, l, h, haut, milieu, bout, rangs } */
function aile(b, c, s, a, d) {
  const n = a.barre ? niveau(d, 14, 22, 28) : niveau(d, 4, 10, 26), m = niveau(d, 5, 8, 16), t0 = [a.haut, a.milieu, a.bout];
  b.grille(n, m, (i, j) => {
    const t = i / n, g = (j / m) * TAU, k = courbeDouce(FUSEAU, t, 1), v = Math.cos(g);
    return [s * (a.x + a.x * 0.14 * Math.sin(g) * (0.4 + k) - 0.62 * a.x * t * t), a.y + a.h * 0.5 * k * v - a.h * (a.pente ?? 0.25) * t, a.z - a.l * t];
  }, a.haut, 'aile' + c, { pli: 130, nuancer(i, j, p, q) {
    const t = i / n, v = Math.cos((j / m) * TAU), u = borner(t * 1.1 - 0.28 * v, 0, 1) * 2;
    virer(q, t0[1], adoucir(0.35, 0.8, u)); virer(q, t0[2], adoucir(1.2, 1.6, u));
    if (a.barre && Math.sin(t * a.barre * TAU + v) > 0.1) virer(q, a.clair, 0.95 * adoucir(0.1, 0.25, t));
    // Chaque plume a un bord plus clair : des rangs d'écailles
    if (d > 1) { const r = frac(t * (a.rangs ?? 9) + 0.5 * Math.round(v * 2.5)); virer(q, '#ffffff', 0.12 * adoucir(0.72, 0.95, r)); virer(q, '#000000', 0.16 * adoucir(0.25, 0, r)); }
  } });
  if (d) for (let i = 0; i < niveau(d, 0, 3, 6); i++) { const e = i / 6, x = s * a.x * (0.62 - 0.05 * i), y = a.y - a.h * (0.16 + 0.05 * i), z = a.z - a.l * 0.6, l = a.l * (0.5 - 0.055 * i), w = a.h * 0.085; b.meche([[x, y, z, w * 0.6], [x * 0.86, y - a.h * 0.1, z - l * 0.6, w], [x * 0.7, y - a.h * 0.16, z - l, w * 0.15]], { n: niveau(d, 3, 4, 6), sub: niveau(d, 1, 1, 3), couleur: nuance(a.bout, '#000000', 0.15 + 0.2 * e), os: 'aile' + c, aplat: 0.3, ref: [1, 0, 0] }); }
}

/** f : fiche ; voir les espèces plus bas. Toutes les sections du corps : [z, y, demi-largeur, haut, bas]. */
function modeler(f, d) {
  const m = f.m, b = plumer(plan(m)), sub = niveau(d, 1, 1, 3); b.matiere = MATIERES.sable; const T = f.tete, P = f.pattes; b.parCouleur['#100a08'] = MATIERES.oeil; b.parCouleur[T.bec] = MATIERES.cuir; b.parCouleur[P.couleur] = MATIERES.cuir;
  b.zone = 'corps'; b.fuseau(f.corps.map(([z, y, w, h, l = h]) => ({ c: [0, y, z], rx: w, av: h, ar: l })), { n: niveau(d, 7, 11, 22), sub, axe: 'z', couleur: f.robe, os: 'corps', nuancer(q, a, p, k) { const h = Math.cos(a); virer(k, f.ventre ?? f.robe, adoucir(0.15, -0.5, h)); f.peindre?.(p[2], h, k, a); } });
  const nuque = f.cou[f.cou.length - 1], joue = [T.y - T.ry * 0.3, T.z - T.rz * 0.42, T.rx * 1.03, nuque[3] + 0.25, 'tete']; // le cou entre dans la tête : pas de bille posée dessus
  b.zone = 'cou'; b.fuseau([...f.cou, joue].map(([y, z, w, incl, os]) => ({ c: [0, y, z], rx: w, av: w, incl, os })), { n: niveau(d, 5, 8, 16), sub, bas: false, couleur: f.couleurCou ?? f.robe, pli: 130, nuancer(q, a, p, k) { f.peindreCou?.(p[1], Math.cos(a), k, a); virer(k, T.couleur, adoucir(T.y - T.ry * 1.7, T.y - T.ry * 0.7, p[1])); } });
  b.zone = 'tete'; b.boule([0, T.y, T.z], T.rx, T.ry, T.rz, T.couleur, 'tete', niveau(d, 6, 9, 16), niveau(d, 4, 6, 11), T.peindre ? (i, j, p, k) => T.peindre(p, k) : null); b.zone = '';
  b.souder('corps', 'cou', f.fondu); b.souder('cou', 'tete', T.rx * 1.7);
  b.meche(f.bec.map(([y, z, r]) => [0, y, z, r]), { n: niveau(d, 4, 6, 10), sub: niveau(d, 1, 2, 4), couleur: T.bec, os: 'tete', bouts: true, nuancer: T.becPointe ? (u, a, p, k) => virer(k, T.becPointe, adoucir(0.35, 0.75, u)) : null });
  for (const s of [1, -1]) {
    const c = s > 0 ? 'G' : 'D', x = s * m.hanche[0], O = f.oeil;
    if (d) { b.boule([s * O[0], O[1], O[2]], O[3] * 0.6, O[3], O[3], O[4], 'tete', niveau(d, 4, 7, 12), niveau(d, 3, 4, 8)); b.boule([s * (O[0] + O[3] * 0.32), O[1], O[2]], O[3] * 0.4, O[3] * 0.58, O[3] * 0.58, '#100a08', 'tete', niveau(d, 4, 6, 10), niveau(d, 3, 4, 7)); }
    aile(b, c, s, f.aile, d);
    const w = P.w, [hy, hz] = [m.hanche[1], m.hanche[2]], [gy, gz] = m.genou, [py, pz] = m.pied, dedans = P.plume ?? 0.4;
    b.fuseau([{ c: [x, hy + P.haut, hz], rx: P.cuisse * 0.9, av: P.cuisse * 1.25, os: 'corps', coul: f.cuisses ?? f.ventre ?? f.robe }, { c: [x, hy, hz], rx: P.cuisse * 0.75, av: P.cuisse, os: 'cuisse' + c, coul: f.cuisses ?? f.ventre ?? f.robe }, { c: [x, hy + (gy - hy) * dedans, hz + (gz - hz) * dedans], rx: w * 1.3, av: w * 1.4, os: 'cuisse' + c, coul: P.couleur }, { c: [x, gy + (hy - gy) * 0.12, gz + (hz - gz) * 0.12], rx: w, av: w, os: 'cuisse' + c, coul: P.couleur }, { c: [x, gy, gz], rx: w * 1.45, av: w * 1.45, os: ['cuisse' + c, 0.5, 'patte' + c, 0.5], coul: P.couleur }, { c: [x, gy + (py - gy) * 0.14, gz + (pz - gz) * 0.14], rx: w * 0.95, av: w * 0.95, os: 'patte' + c, coul: P.couleur }, { c: [x, py * 0.7, pz], rx: w * 0.95, av: w * 0.95, os: 'patte' + c, coul: P.couleur }], { n: niveau(d, 4, 5, 9), sub: niveau(d, 1, 1, 2), fondre: true, pli: 130 });
    const l = P.doigt; for (const [dx, dz] of [[-0.55, 0.85], [0, 1], [0.55, 0.85], [0, P.pouce ?? -0.5]]) b.meche([[x, py * 0.6, pz, w * 0.8], [x + dx * l * 0.55, py * 0.5, pz + dz * l * 0.55, w * 0.7], [x + dx * l, py * 0.15, pz + dz * l, w * 0.2]], { n: niveau(d, 3, 4, 6), sub: niveau(d, 1, 1, 2), couleur: P.couleur, os: 'pied' + c });
  }
  const Q = f.queue, nq = niveau(d, 1, 2, 4); // éventail de rectrices, à peine ouvert
  for (let i = -nq; i <= nq; i++) { const e = i / nq, a = Math.abs(e); b.meche([[e * Q.w * 0.3, Q.y, Q.z + Q.l * 0.25, Q.w * 0.3], [e * Q.w * 0.7, Q.y + Q.monte * 0.5 - a * Q.w * 0.12, Q.z - Q.l * 0.45, Q.w * 0.4], [e * Q.w, Q.y + Q.monte - a * Q.w * 0.25, Q.z - Q.l * (1 - 0.12 * a), Q.w * 0.12]], { n: niveau(d, 3, 4, 6), sub: niveau(d, 1, 1, 3), couleur: Q.couleur, os: 'corps', aplat: 0.22, ref: [0, 1, 0], nuancer: (u, g, p, k) => { if (Q.pointe) virer(k, Q.pointe, adoucir(Q.des ?? 0.6, (Q.des ?? 0.6) + 0.12, u)); if (Q.barre) virer(k, Q.barre, adoucir(0.42, 0.48, u) * adoucir(0.66, 0.6, u)); } }); }
  f.plus?.(b, d); return b.geometrie();
}

function poser(f, options) {
  const g = garder('oiseau-' + (f.cle ?? f.nom), (d) => modeler(f, d)), depart = lireDetail(options), graine = options.graine ?? 1;
  const bete = animer(g(depart), f.m, f.allure, graine, options.taille || 0.94 + 0.12 * hasard(graine * 1.7)(), f.portCou);
  munirDetail(bete, g, depart); bete.maille.material = PLUMAGE; bete.groupe.name = f.nom; bete.hauteur = f.allure.hauteur; bete.maj(0.0001, {}); return bete;
}
/** Cou des échassiers : il se déplie vers l'eau, balance en marchant. n : nombre d'os ; k : part de chacun quand il pêche. */
const couLong = (k, vif = 0) => (os, e) => { const p = e.picore, n = 0.09 * e.am * Math.sin(2 * e.a), pique = vif * p * Math.max(0, Math.sin(e.t * 1.7)) ** 12; for (let i = 0; i < k.length - 1; i++) { os['cou' + i].rotation.x = k[i] * (p + pique) + n * (i < 2 ? 1 : -1) + 0.05 * (1 - p) * onduler(e.t * 0.5, i); } os.cou1.rotation.y = 0.35 * (1 - p) * onduler(e.t * 0.3, 8); os.tete.rotation.x = k[k.length - 1] * p - n + 0.1 * p * Math.sin(e.t * 5); };
/** Petits oiseaux : regards secs, hochement en marchant, coups de bec. */
const couCourt = (k, hoche) => (os, e) => { const h = frac((2 * e.a) / TAU), q = hoche * e.am * (h < 0.7 ? -h / 0.7 + 0.5 : (h - 0.7) / 0.3 - 0.5), bec = e.picore * Math.max(0, Math.sin(e.t * 8)) ** 3; os.cou0.rotation.x = 0.35 * q + e.picore * k + bec * 0.35; os.cou1.rotation.x = 0.3 * q + e.picore * k * 0.45; os.tete.rotation.x = -0.6 * q - e.picore * 0.15; os.cou1.rotation.y = (1 - e.picore) * 0.7 * Math.tanh(5 * onduler(e.t * 0.8, 3)) * (1 - e.am); os.tete.rotation.z = 0.2 * (1 - e.picore) * Math.tanh(4 * onduler(e.t * 0.6, 6)) * (1 - e.am); };

// ——— Héron cendré : gris, sourcil noir en plumet, cou replié ou tendu, immobile des heures ———
const HERON = {
  nom: 'heron', fondu: 0.05, robe: '#7d8288', ventre: '#c4c2bc', couleurCou: '#bcb7ac',
  m: { hanche: [0.045, 0.45, -0.02], genou: [0.235, -0.05], pied: [0.016, 0], corps: [0.53, 0], cou: [[0.585, 0.13], [0.66, 0.185], [0.75, 0.165], [0.84, 0.15]], tete: [0.905, 0.17], aile: [0.075, 0.59, 0.09] },
  corps: [[-0.21, 0.485, 0.012, 0.016], [-0.14, 0.505, 0.048, 0.048], [-0.03, 0.525, 0.076, 0.075], [0.07, 0.55, 0.075, 0.08], [0.13, 0.575, 0.05, 0.06], [0.165, 0.595, 0.022, 0.028]],
  cou: [[0.575, 0.105, 0.045, 1, 'corps'], [0.62, 0.175, 0.03, 0.8, 'cou0'], [0.68, 0.195, 0.024, 0.2, ['cou0', 0.5, 'cou1', 0.5]], [0.76, 0.172, 0.0195, -0.25, 'cou1'], [0.84, 0.15, 0.018, 0, 'cou2'], [0.89, 0.155, 0.0185, 0.4, ['cou3', 0.6, 'tete', 0.4]]],
  peindreCou(y, h, k, a) { virer(k, '#2a2a2e', 0.85 * adoucir(0.8, 0.95, h) * (Math.sin(y * 260) > 0 ? 1 : 0.2)); },
  tete: { y: 0.912, z: 0.185, rx: 0.021, ry: 0.022, rz: 0.04, couleur: '#d6d3ca', bec: '#a8893e', peindre(p, k) { virer(k, '#1b1b20', adoucir(0.92, 0.926, p[1]) * adoucir(0.21, 0.19, p[2])); } },
  bec: [[0.91, 0.212, 0.0125], [0.907, 0.255, 0.0095], [0.9, 0.31, 0.0055], [0.896, 0.345, 0.0008]], oeil: [0.0185, 0.917, 0.202, 0.0052, '#d0a832'],
  aile: { x: 0.074, y: 0.575, z: 0.12, l: 0.31, h: 0.15, haut: '#8f9398', milieu: '#7d8288', bout: '#2a2c32' }, queue: { y: 0.49, z: -0.18, l: 0.1, w: 0.04, monte: -0.03, couleur: '#70757b' },
  pattes: { w: 0.0062, haut: 0.03, cuisse: 0.022, doigt: 0.075, couleur: '#6b5e48' },
  plus(b, d) { for (const s of [1, -1]) b.meche([[s * 0.011, 0.925, 0.165, 0.004], [s * 0.01, 0.918, 0.12, 0.003], [s * 0.012, 0.9, 0.06, 0.0006]], { n: 4, sub: niveau(d, 1, 1, 3), couleur: '#1b1b20', os: 'tete' }); if (d) for (let i = -3; i < 4; i++) b.meche([[i * 0.007, 0.6, 0.16, 0.005], [i * 0.009, 0.545, 0.165, 0.0045], [i * 0.01, 0.485, 0.145, 0.0006]], { n: 4, sub: 2, couleur: '#c8c5bc', os: 'corps' }); },
  allure: { rayon: 1, hauteur: 0.95, foulee: 0.42, v0: 0.4, leve: 0.13, penche: 0.3, battement: 6, picoreSeul: true, unePatte: true }, portCou: couLong([0.85, 0.7, 0.35, 0.1, 0.35], 0.35),
};
export const creerHeron = (o = {}) => poser(HERON, o);

// ——— Aigrette garzette : blanche, bec noir, chaussons jaunes ———
const AIGRETTE = {
  nom: 'aigrette', fondu: 0.035, robe: '#dcd9cf', ventre: '#d2cfc4',
  m: { hanche: [0.03, 0.29, -0.012], genou: [0.15, -0.035], pied: [0.011, 0], corps: [0.345, 0], cou: [[0.38, 0.085], [0.425, 0.125], [0.485, 0.108], [0.545, 0.095]], tete: [0.592, 0.108], aile: [0.048, 0.38, 0.06] },
  corps: [[-0.14, 0.315, 0.008, 0.01], [-0.09, 0.328, 0.031, 0.031], [-0.02, 0.342, 0.05, 0.048], [0.045, 0.358, 0.049, 0.052], [0.085, 0.375, 0.032, 0.039], [0.108, 0.388, 0.014, 0.018]],
  cou: [[0.375, 0.07, 0.029, 1, 'corps'], [0.402, 0.115, 0.019, 0.8, 'cou0'], [0.44, 0.13, 0.015, 0.2, ['cou0', 0.5, 'cou1', 0.5]], [0.492, 0.114, 0.0122, -0.25, 'cou1'], [0.548, 0.098, 0.0112, 0, 'cou2'], [0.583, 0.1, 0.0115, 0.4, ['cou3', 0.6, 'tete', 0.4]]],
  tete: { y: 0.597, z: 0.118, rx: 0.0128, ry: 0.0135, rz: 0.025, couleur: '#dedbd1', bec: '#1c1a1c' }, bec: [[0.596, 0.135, 0.0072], [0.594, 0.163, 0.0052], [0.59, 0.197, 0.003], [0.588, 0.222, 0.0005]], oeil: [0.0112, 0.6, 0.129, 0.0032, '#c9b44a'],
  aile: { x: 0.048, y: 0.372, z: 0.08, l: 0.205, h: 0.1, haut: '#dcd9cf', milieu: '#d6d3c8', bout: '#cbc8bd' }, queue: { y: 0.318, z: -0.12, l: 0.06, w: 0.026, monte: -0.02, couleur: '#d2cfc4' },
  pattes: { w: 0.0042, haut: 0.02, cuisse: 0.014, doigt: 0.05, couleur: '#201d1e' },
  plus(b, d) {
    if (d) for (const s of [1, -1]) { b.boule([s * 0.03, 0.008, 0.012], 0.007, 0.006, 0.02, '#a8913a', s > 0 ? 'piedG' : 'piedD', niveau(d, 4, 6, 9), 4); b.meche([[s * 0.004, 0.607, 0.105, 0.0022], [s * 0.004, 0.594, 0.075, 0.0016], [s * 0.006, 0.572, 0.045, 0.0004]], { n: 4, sub: 3, couleur: '#dedbd1', os: 'tete' }); }
    if (d) for (let i = 0; i < niveau(d, 0, 5, 14); i++) { const x = (i / 13 - 0.5) * 0.06; b.meche([[x, 0.385 - Math.abs(x) * 0.5, 0.02, 0.004], [x * 1.2, 0.36 - Math.abs(x) * 0.5, -0.09, 0.0032], [x * 1.5, 0.325 + 0.012 * Math.sin(i * 9), -0.185, 0.0003]], { n: 4, sub: 2, couleur: '#e2dfd6', os: 'corps' }); }
  },
  allure: { rayon: 0.7, hauteur: 0.62, foulee: 0.28, v0: 0.35, leve: 0.08, penche: 0.28, battement: 9, picoreSeul: true, unePatte: true }, portCou: couLong([0.85, 0.7, 0.35, 0.1, 0.3], 0.4),
};
export const creerAigrette = (o = {}) => poser(AIGRETTE, o);

// ——— Échasse blanche : des pattes de corail démesurées ———
const ECHASSE = {
  nom: 'echasse', fondu: 0.03, robe: '#d9d6cd', ventre: '#d9d6cd',
  m: { hanche: [0.016, 0.225, -0.008], genou: [0.118, -0.028], pied: [0.008, 0], corps: [0.255, 0], cou: [[0.285, 0.055], [0.315, 0.068]], tete: [0.35, 0.074], aile: [0.034, 0.275, 0.035] },
  corps: [[-0.1, 0.25, 0.005, 0.007], [-0.065, 0.252, 0.021, 0.02], [-0.01, 0.253, 0.034, 0.033], [0.035, 0.262, 0.033, 0.035], [0.062, 0.275, 0.018, 0.022], [0.074, 0.283, 0.008, 0.01]],
  cou: [[0.273, 0.048, 0.02, 0.9, 'corps'], [0.298, 0.064, 0.0125, 0.5, 'cou0'], [0.325, 0.07, 0.0095, 0.1, 'cou1'], [0.347, 0.074, 0.0095, 0.2, ['cou1', 0.4, 'tete', 0.6]]], peindreCou(y, h, k) { virer(k, '#2a2a2c', 0.8 * adoucir(0.31, 0.33, y) * adoucir(-0.3, -0.7, h)); },
  tete: { y: 0.355, z: 0.08, rx: 0.0118, ry: 0.0125, rz: 0.017, couleur: '#dad7ce', bec: '#1a1819', peindre(p, k) { virer(k, '#29282a', 0.8 * adoucir(0.358, 0.363, p[1]) * adoucir(0.088, 0.078, p[2])); } }, bec: [[0.354, 0.092, 0.0038], [0.353, 0.115, 0.0024], [0.352, 0.154, 0.0004]], oeil: [0.0098, 0.357, 0.086, 0.003, '#a03a24'],
  aile: { x: 0.034, y: 0.27, z: 0.05, l: 0.16, h: 0.062, pente: 0.1, haut: '#1c1e22', milieu: '#17191d', bout: '#101114' }, queue: { y: 0.253, z: -0.085, l: 0.04, w: 0.016, monte: 0, couleur: '#b8b6b0' },
  pattes: { w: 0.0027, haut: 0.014, cuisse: 0.009, doigt: 0.032, couleur: '#b0554c', plume: 0.2 },
  allure: { rayon: 0.5, hauteur: 0.38, foulee: 0.24, v0: 0.35, leve: 0.07, penche: 0.75, battement: 12, picoreSeul: true, unePatte: true }, portCou: couCourt(0.75, 0.4),
};
export const creerEchasse = (o = {}) => poser(ECHASSE, o);

// ——— Huppe : huppe rousse à pointes noires, ailes barrées, long bec courbe ———
const HUPPE = {
  nom: 'huppe', fondu: 0.022, robe: '#b07a52', ventre: '#c89a72', cuisses: '#c4a284',
  m: { hanche: [0.014, 0.05, 0], genou: [0.026, -0.012], pied: [0.005, 0.002], corps: [0.075, 0], cou: [[0.092, 0.036], [0.107, 0.046]], tete: [0.12, 0.053], aile: [0.027, 0.085, 0.025] },
  corps: [[-0.075, 0.06, 0.007, 0.008], [-0.045, 0.066, 0.02, 0.019], [-0.005, 0.074, 0.028, 0.028], [0.025, 0.083, 0.026, 0.028], [0.042, 0.092, 0.017, 0.02], [0.05, 0.097, 0.008, 0.01]],
  peindre(z, h, k) { virer(k, '#e0d4bc', 0.7 * adoucir(-0.02, -0.04, z) * adoucir(0, -0.4, h)); },
  cou: [[0.09, 0.032, 0.02, 0.8, 'corps'], [0.104, 0.043, 0.0155, 0.5, 'cou0'], [0.118, 0.05, 0.014, 0.4, ['cou1', 0.5, 'tete', 0.5]]],
  tete: { y: 0.125, z: 0.056, rx: 0.0122, ry: 0.0125, rz: 0.0155, couleur: '#b57e55', bec: '#2a2220' }, bec: [[0.124, 0.067, 0.0042], [0.121, 0.085, 0.0028], [0.113, 0.103, 0.0018], [0.101, 0.117, 0.0004]], oeil: [0.0104, 0.127, 0.061, 0.0025, '#1a1210'],
  aile: { x: 0.0275, y: 0.084, z: 0.034, l: 0.115, h: 0.047, haut: '#a9764f', milieu: '#1c1816', bout: '#1c1816', barre: 4.5, clair: '#ddd2ba', rangs: 0 }, queue: { y: 0.062, z: -0.065, l: 0.09, w: 0.024, monte: -0.012, couleur: '#1c1816', barre: '#ddd4c0' },
  pattes: { w: 0.002, haut: 0.01, cuisse: 0.009, doigt: 0.014, couleur: '#5e5248' },
  plus(b, d) { const n = niveau(d, 4, 6, 9); for (let i = 0; i < n; i++) { const t = i / (n - 1), a = -1.3 - 0.62 * t, l = 0.05 * (0.75 + 0.35 * Math.sin(Math.PI * t)), y = 0.134 - 0.005 * t, z = 0.062 - 0.016 * t, dy = Math.cos(a), dz = Math.sin(a), x = (i % 2 ? 1 : -1) * 0.0022; b.meche([[x, y, z, 0.0032], [x, y + dy * l * 0.55, z + dz * l * 0.55, 0.0055], [x, y + dy * l, z + dz * l, 0.0006]], { n: niveau(d, 3, 4, 6), sub: niveau(d, 1, 2, 4), couleur: '#bd8258', os: 'tete', aplat: 0.25, ref: [1, 0, 0], nuancer: (u, g, p, k) => { virer(k, '#ddceb0', 0.6 * adoucir(0.62, 0.68, u)); virer(k, '#171210', adoucir(0.72, 0.78, u)); } }); } },
  allure: { rayon: 0.35, hauteur: 0.17, foulee: 0.08, v0: 0.2, leve: 0.015, penche: 0.42, battement: 11, picoreSeul: true }, portCou: couCourt(0.75, 0.9),
};
export const creerHuppe = (o = {}) => poser(HUPPE, o);

// ——— Outarde houbara : sable vermiculé, long cou, jabot noir et blanc ———
const OUTARDE = {
  nom: 'outarde', fondu: 0.05, robe: '#b39468', ventre: '#dcd2bc', couleurCou: '#b8ab92',
  m: { hanche: [0.045, 0.27, -0.01], genou: [0.13, -0.04], pied: [0.013, 0.005], corps: [0.35, 0], cou: [[0.41, 0.12], [0.485, 0.14]], tete: [0.555, 0.148], aile: [0.085, 0.38, 0.08] },
  corps: [[-0.21, 0.35, 0.02, 0.022], [-0.15, 0.345, 0.062, 0.055], [-0.04, 0.345, 0.094, 0.085], [0.06, 0.352, 0.09, 0.085], [0.12, 0.375, 0.058, 0.062], [0.15, 0.395, 0.026, 0.03]],
  peindre(z, h, k, a) { virer(k, '#5e4630', 0.6 * adoucir(0.45, 0.85, Math.sin(z * 170 + 2.4 * Math.sin(a * 9)) * Math.sin(a * 13 + z * 60)) * adoucir(-0.1, 0.3, h)); },
  cou: [[0.4, 0.105, 0.05, 0.9, 'corps'], [0.44, 0.13, 0.034, 0.5, 'cou0'], [0.49, 0.143, 0.0245, 0.1, 'cou1'], [0.545, 0.148, 0.021, 0.1, ['cou1', 0.4, 'tete', 0.6]]], peindreCou(y, h, k, a) { virer(k, '#1e1a18', 0.9 * adoucir(0.55, 0.35, Math.abs(h + 0.15)) * adoucir(0.42, 0.45, y) * adoucir(0.55, 0.52, y)); virer(k, '#ded8ca', 0.7 * adoucir(0.3, 0.7, h)); },
  tete: { y: 0.566, z: 0.158, rx: 0.0225, ry: 0.023, rz: 0.034, couleur: '#b09a76', bec: '#6b6355' }, bec: [[0.565, 0.183, 0.0095], [0.562, 0.205, 0.007], [0.556, 0.223, 0.001]], oeil: [0.0195, 0.571, 0.168, 0.0058, '#c8a63a'],
  aile: { x: 0.085, y: 0.372, z: 0.1, l: 0.3, h: 0.15, haut: '#b39468', milieu: '#a08258', bout: '#352a22', rangs: 11 }, queue: { y: 0.352, z: -0.18, l: 0.16, w: 0.07, monte: -0.015, couleur: '#a5835a', pointe: '#ddd0b4', des: 0.86, barre: '#5a5a5e' },
  pattes: { w: 0.0078, haut: 0.04, cuisse: 0.026, doigt: 0.042, couleur: '#a39a70', pouce: 0.2, plume: 0.35 },
  plus(b, d) { if (!d) return; const h = hasard(4); for (const s of [1, -1]) for (let i = 0; i < niveau(d, 0, 5, 12); i++) { const y = 0.52 - 0.007 * i; b.meche([[s * 0.021, y, 0.145, 0.004], [s * (0.035 + 0.008 * h()), y - 0.045, 0.14, 0.006], [s * 0.034, y - 0.095 - 0.02 * h(), 0.145, 0.0005]], { n: 4, sub: 2, couleur: i % 3 ? '#1d1917' : '#e0dace', os: 'cou1', aplat: 0.5 }); } for (let i = 0; i < 6; i++) b.meche([[(i - 2.5) * 0.003, 0.586, 0.15, 0.003], [(i - 2.5) * 0.005, 0.596, 0.125, 0.003], [(i - 2.5) * 0.006, 0.59, 0.098, 0.0004]], { n: 4, sub: 2, couleur: i % 2 ? '#ddd6c6' : '#2a2420', os: 'tete' }); },
  allure: { rayon: 0.8, hauteur: 0.6, foulee: 0.42, v0: 0.6, leve: 0.07, penche: 0.35, battement: 8, picoreSeul: true }, portCou: couCourt(0.85, 0.7),
};
export const creerOutarde = (o = {}) => poser(OUTARDE, o);

// ——— Pigeon biset, cochevis huppé (l'alouette des pistes), perdrix gambra ———
const petit = (o) => { const e = o.e; return { fondu: 0.028 * e, m: { hanche: [0.02 * e, 0.06 * e, 0], genou: [0.03 * e, -0.014 * e], pied: [0.006 * e, 0.003 * e], corps: [0.095 * e, 0], cou: [[0.12 * e, 0.052 * e], [0.145 * e, 0.064 * e]], tete: [0.168 * e, 0.07 * e], aile: [0.038 * e, 0.11 * e, 0.035 * e] }, corps: [[-0.1, 0.082, 0.01, 0.011], [-0.065, 0.086, 0.028, 0.026], [-0.01, 0.092, 0.041, 0.04], [0.035, 0.102, 0.04, 0.042], [0.06, 0.115, 0.026, 0.03], [0.073, 0.123, 0.011, 0.014]].map((l) => l.map((x) => x * e)), cou: [[0.118 * e, 0.046 * e, 0.03 * e, 0.8, 'corps'], [0.14 * e, 0.062 * e, 0.0215 * e, 0.4, 'cou0'], [0.163 * e, 0.069 * e, 0.0165 * e, 0.3, ['cou1', 0.5, 'tete', 0.5]]], allure: { rayon: 0.4, hauteur: 0.19 * e, foulee: 0.1 * e, v0: 0.25, leve: 0.02 * e, penche: 0.45, battement: 14, picoreSeul: true }, portCou: couCourt(0.8, 1), ...o }; };
const PIGEONS = [['#858b93', '#a9acb0', '#4a4e57'], ['#666a72', '#7c8087', '#33363d'], ['#8a6a58', '#b8a08c', '#5a4034'], ['#c2beb4', '#c8c4ba', '#8a8a8c']].map(([r, clair, bout], i) => petit({
  nom: 'pigeon', cle: 'pigeon' + i, e: 1, robe: r, ventre: r, couleurCou: nuance(r, '#30433e', 0.55), peindreCou(y, h, k) { virer(k, '#5a3e54', 0.4 * adoucir(0.14, 0.125, y) * adoucir(-0.4, 0.5, h)); },
  tete: { y: 0.173, z: 0.075, rx: 0.0145, ry: 0.015, rz: 0.019, couleur: nuance(r, '#3a424e', 0.22), bec: '#3a3432' }, bec: [[0.171, 0.09, 0.0042], [0.169, 0.1, 0.0032], [0.165, 0.109, 0.0006]], oeil: [0.0125, 0.175, 0.081, 0.0033, '#a85a28'],
  aile: { x: 0.039, y: 0.108, z: 0.048, l: 0.155, h: 0.068, haut: clair, milieu: clair, bout, barre: 0, rangs: 7 }, queue: { y: 0.084, z: -0.085, l: 0.07, w: 0.026, monte: -0.008, couleur: r, pointe: '#22242a', des: 0.72 }, pattes: { w: 0.0031, haut: 0.014, cuisse: 0.013, doigt: 0.02, couleur: '#9a4a42' },
}));
export const creerPigeon = (o = {}) => poser(PIGEONS[(o.graine ?? 1) % 7 === 3 ? 3 : (o.graine ?? 1) % 5 === 2 ? 2 : (o.graine ?? 1) % 2], o);
const strier = (sombre, f) => (z, h, k, a) => virer(k, sombre, 0.55 * adoucir(0.2, 0.8, Math.sin(a * 15) * Math.sin(z * f + 2 * Math.sin(a * 7))) * adoucir(-0.35, 0.1, h));
const COCHEVIS = petit({
  nom: 'cochevis', e: 0.62, robe: '#9c8260', ventre: '#cdbd9e', couleurCou: '#a68d6a', peindre: strier('#4e3b28', 420), peindreCou(y, h, k, a) { virer(k, '#5a4530', 0.6 * adoucir(0.3, 0.8, Math.sin(a * 11) * Math.sin(y * 700))); },
  tete: { y: 0.107, z: 0.046, rx: 0.0092, ry: 0.0095, rz: 0.0125, couleur: '#a68c68', bec: '#7a6848', peindre(p, k) { virer(k, '#d8cbae', 0.6 * adoucir(0.108, 0.111, p[1]) * adoucir(0.1145, 0.112, p[1])); } }, bec: [[0.106, 0.056, 0.0032], [0.1045, 0.064, 0.0022], [0.101, 0.0715, 0.0003]], oeil: [0.0079, 0.1085, 0.05, 0.002, '#241610'],
  aile: { x: 0.0245, y: 0.067, z: 0.03, l: 0.09, h: 0.041, haut: '#9c8260', milieu: '#83694a', bout: '#57432f', rangs: 8 }, queue: { y: 0.052, z: -0.052, l: 0.045, w: 0.015, monte: -0.002, couleur: '#4e3c2c', pointe: '#9a7a54' }, pattes: { w: 0.0016, haut: 0.008, cuisse: 0.008, doigt: 0.014, couleur: '#a08a6c' },
  plus(b, d) { for (let i = 0; i < niveau(d, 2, 4, 6); i++) b.meche([[(i % 2 ? 1 : -1) * 0.001, 0.115, 0.048 - i * 0.0016, 0.0022], [(i % 2 ? 1 : -1) * 0.0016, 0.1235 - i * 0.0006, 0.041 - i * 0.002, 0.0024], [0, 0.1315 - i * 0.0014, 0.033 - i * 0.002, 0.0003]], { n: 4, sub: 2, couleur: i % 2 ? '#6b543a' : '#8f7450', os: 'tete' }); },
});
export const creerCochevis = (o = {}) => poser(COCHEVIS, o);
const PERDRIX = petit({
  nom: 'perdrix', e: 1.12, robe: '#8a7a68', ventre: '#b08a62', couleurCou: '#8a5a3c', peindre(z, h, k, a) { virer(k, '#85837e', 0.6 * adoucir(0.02, 0.05, z)); const f = adoucir(0.55, 0.35, Math.abs(h + 0.1)) * adoucir(0.05, 0.02, z); virer(k, Math.sin(z * 330) > 0.2 ? '#33231c' : '#d0c2a8', 0.85 * f); }, peindreCou(y, h, k, a) { virer(k, '#d8ccb8', 0.8 * adoucir(0.35, 0.8, Math.sin(a * 17) * Math.sin(y * 640))); },
  tete: { y: 0.196, z: 0.083, rx: 0.0165, ry: 0.0165, rz: 0.021, couleur: '#85878a', bec: '#9a3c2c', peindre(p, k) { virer(k, '#7a4a30', adoucir(0.204, 0.207, p[1])); } }, bec: [[0.194, 0.1, 0.0062], [0.192, 0.111, 0.0045], [0.185, 0.12, 0.0006]], oeil: [0.0148, 0.198, 0.09, 0.0038, '#6e2c1c'],
  aile: { x: 0.0435, y: 0.121, z: 0.05, l: 0.125, h: 0.072, haut: '#8d7058', milieu: '#7d6a56', bout: '#54453a', rangs: 8 }, queue: { y: 0.093, z: -0.09, l: 0.05, w: 0.026, monte: -0.018, couleur: '#8a4e30' }, pattes: { w: 0.0036, haut: 0.016, cuisse: 0.017, doigt: 0.023, couleur: '#9a4434' },
});
export const creerPerdrix = (o = {}) => poser(PERDRIX, o);

// ——— Vautour fauve : énorme, voûté, collerette pâle, tête nue ———
const VAUTOUR = {
  nom: 'vautour', fondu: 0.07, robe: '#8a6c4a', ventre: '#96784f', couleurCou: '#c9c0b0', cuisses: '#7a5c3e',
  m: { hanche: [0.075, 0.25, -0.02], genou: [0.12, -0.06], pied: [0.03, 0.01], corps: [0.42, 0], cou: [[0.55, 0.13], [0.62, 0.2]], tete: [0.66, 0.255], aile: [0.14, 0.53, 0.09] },
  corps: [[-0.26, 0.29, 0.03, 0.035], [-0.18, 0.335, 0.1, 0.095], [-0.05, 0.41, 0.145, 0.14], [0.06, 0.475, 0.135, 0.14], [0.12, 0.53, 0.085, 0.1], [0.15, 0.56, 0.04, 0.05]], peindre(z, h, k, a) { virer(k, '#5a4430', 0.4 * adoucir(0.1, 0.8, Math.sin(a * 13) * Math.sin(z * 90))); },
  cou: [[0.545, 0.115, 0.06, 1, 'corps'], [0.585, 0.17, 0.042, 1, 'cou0'], [0.62, 0.215, 0.034, 0.9, 'cou1'], [0.645, 0.25, 0.033, 0.8, ['cou1', 0.4, 'tete', 0.6]]],
  tete: { y: 0.658, z: 0.272, rx: 0.031, ry: 0.032, rz: 0.048, couleur: '#cfc7b8', bec: '#5e5a52' }, bec: [[0.656, 0.305, 0.021], [0.655, 0.34, 0.0185], [0.644, 0.367, 0.012], [0.618, 0.373, 0.001]], oeil: [0.0275, 0.666, 0.287, 0.0062, '#8a5a24'],
  aile: { x: 0.145, y: 0.5, z: 0.12, l: 0.46, h: 0.26, pente: 0.75, haut: '#a08058', milieu: '#7a5c3e', bout: '#241c18', rangs: 10 }, queue: { y: 0.27, z: -0.22, l: 0.15, w: 0.08, monte: -0.12, couleur: '#241c18' },
  pattes: { w: 0.0135, haut: 0.08, cuisse: 0.055, doigt: 0.075, couleur: '#6e6a60', plume: 0.75 },
  plus(b, d) { const h = hasard(8), n = niveau(d, 8, 18, 40); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a), l = 0.05 + 0.03 * h(); b.meche([[s * 0.05, 0.565 - c * 0.03, 0.135 + c * 0.045, 0.014], [s * (0.055 + l * 0.8), 0.565 - c * 0.045 + 0.01, 0.135 + c * 0.075, 0.016], [s * (0.06 + l * 1.3), 0.545 - c * 0.05, 0.12 + c * 0.09, 0.002]], { n: niveau(d, 3, 4, 6), sub: 1, couleur: nuance('#d8cdb8', '#a89470', h()), os: 'corps', aplat: 0.5 }); } },
  allure: { rayon: 1.4, hauteur: 0.75, foulee: 0.4, v0: 0.4, leve: 0.06, penche: 0.35, battement: 4, picoreSeul: true }, portCou: couCourt(0.6, 0.4),
};
export const creerVautour = (o = {}) => poser(VAUTOUR, o);
