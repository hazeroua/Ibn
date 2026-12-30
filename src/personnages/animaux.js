// Petites bêtes : chat, chèvre, mouton, âne (quadrupèdes), flamant et poule (corps/oiseaux.js).
import { lireDetail, munirDetail, niveau, nuance, virer } from './corps/batisseur.js';
import { modelerBete } from './corps/betes_corps.js';
import { modelerEquide, MESURES as EQUIDE } from './corps/cheval_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { adoucir, hasard, onduler } from './corps/maths.js';
import { LAINE_MOUTON, POIL_CHAT, POIL_CHEVRE } from './corps/toison.js';

export { creerFlamant, creerPoule } from './corps/oiseaux.js';

const cache = new Map();
/** Renvoie la fabrique d'une bête : (niveau) -> géométrie, gardée en mémoire. */
const garder = (cle, fn) => (n) => { const k = cle + '/' + n; if (!cache.has(k)) cache.set(k, fn(n)); return cache.get(k); };
const choisir = (l, g) => l[Math.abs(Math.floor(g * 1.618 * 10)) % l.length];
/** Âne, mule : grosse tête, et de longues oreilles qui s'écartent, pivotent et retombent l'une après l'autre. */
const oreillard = (tete, ecart) => (os, t, v) => { os.tete.scale.setScalar(tete); const c = 1 - adoucir(3, 7, v), a = 0.55 * onduler(t * 0.55, 2) * c, b = 0.55 * onduler(t * 0.47, 6) * c; os.oreilleG.rotation.set(os.oreilleG.rotation.x + 0.25 * a, 0.55 + a, -ecart - 0.22 * Math.max(0, a)); os.oreilleD.rotation.set(os.oreilleD.rotation.x + 0.25 * b, -0.55 - b, ecart + 0.22 * Math.max(0, b)); };
function finir(b, nom, h, g, options) { munirDetail(b, g, lireDetail(options)); b.groupe.name = nom; b.hauteur = h; b.detailProche = h > 1.2 ? 10 : 6; b.maj(0.0001, {}); return b; }

// ——— Chèvre et mouton : même charpente, étoffe différente ———
const CAPRIN = {
  hanche: [0, 0.6, -0.26], epaule: [0, 0.58, 0.22], dos: [0.6, 0], cou: [[0.64, 0.3], [0.76, 0.4]], tete: [0.87, 0.46], machoire: [0.82, 0.51], oreille: [0.04, 0.875, 0.44], oeil: [0, 0.85, 0.53],
  queue: [[0.67, -0.38], [0.66, -0.43], [0.63, -0.47]], couche: 0.24,
  ant: { x: 0.085, y: [0.44, 0.25, 0.085, 0.035], z: [0.2, 0.215, 0.205, 0.23] }, post: { x: 0.085, y: [0.55, 0.4, 0.27, 0.085, 0.035], z: [-0.26, -0.17, -0.34, -0.31, -0.28] },
};
const pattesCaprin = (k) => ({
  ant: [[0.62, 0.21, 0.04, 0.08, 0.08, 0], [0.48, 0.21, 0.045 * k, 0.065, 0.065, 0.6], [0.36, 0.205, 0.029, 0.036, 0.036, 1], [0.25, 0.215, 0.023, 0.027, 0.025, 1.5, 'bas'], [0.15, 0.21, 0.016, 0.017, 0.02, 2, 'bas'], [0.085, 0.206, 0.02, 0.021, 0.024, 2.5, 'bas'], [0.045, 0.225, 0.021, 0.024, 0.023, 3.4, 'sabot'], [0, 0.235, 0.025, 0.033, 0.026, 4, 'sabot']],
  post: [[0.64, -0.25, 0.05, 0.09, 0.1, 0], [0.52, -0.25, 0.062 * k, 0.09, 0.1, 0.6], [0.4, -0.215, 0.045, 0.058, 0.065, 1.5], [0.33, -0.28, 0.027, 0.034, 0.036, 2], [0.265, -0.335, 0.022, 0.027, 0.031, 2.5, 'bas'], [0.17, -0.322, 0.017, 0.018, 0.021, 3, 'bas'], [0.085, -0.309, 0.02, 0.021, 0.024, 3.5, 'bas'], [0.045, -0.285, 0.021, 0.024, 0.023, 4.4, 'sabot'], [0, -0.275, 0.025, 0.033, 0.026, 5, 'sabot']],
});
const TETE_CAPRINE = { nuque: [0.9, 0.435], incl: -0.85, tete: [[0, 0.03, 0.028, 0.035], [0.045, 0.045, 0.04, 0.052], [0.095, 0.045, 0.036, 0.052], [0.15, 0.031, 0.029, 0.036], [0.2, 0.027, 0.026, 0.026], [0.222, 0.018, 0.016, 0.017]], oeil: [0.082, 0.014, 0.041, 0.0115] };
const PAS_CAPRIN = { foulees: [[0, 0.4], [1, 0.72], [2, 1.05], [4, 1.6], [8, 2.6]], transitions: [1.4, 3.4, 8], portee: 1, broute: [1.35, 0.7, -1.0], rumine: true, queue: 0.2 };

function barbiche(b, k, detail) {
  const p = k.surTete(0.17, -0.03);
  b.meche([[p[0], p[1] + 0.008, p[2], 0.012], [0, p[1] - 0.03, p[2] + 0.004, 0.0135], [0, p[1] - 0.066, p[2] + 0.002, 0.009], [0, p[1] - 0.092, p[2] - 0.004, 0.0008]], { n: niveau(detail, 3, 5, 8), sub: niveau(detail, 1, 1, 2), couleur: '#e8dcc4', os: 'machoire' });
}

export function creerChevre(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#3d3735', '#66503f', '#c0b397', '#4e3f35', '#8a745c'], graine), r = hasard(graine * 3), pie = r() < 0.45, cle = 'chevre' + robe + pie;
  const g = garder(cle, (d) => modelerBete({
    mesures: CAPRIN, fondu: 0.05, poils: POIL_CHEVRE, gonfle: [0.012, 0.018, 0.03], pupille: true, couleurs: { robe, ventre: nuance(robe, '#f4ead6', 0.25), bas: nuance(robe, '#2a2425', 0.35), sabot: '#2a201c', nez: nuance(robe, '#2a1a18', 0.35), oeil: '#8f6a2c' },
    peindre: (z, h, k, a) => { if (pie) virer(k, '#f1e6d0', adoucir(-0.25, -0.19, z + 0.05 * Math.sin(a * 3)) * adoucir(0.14, 0.08, z + 0.06 * Math.sin(a * 2 + 1))); },
    corps: [[-0.4, 0.6, 0.03, 0.04, 0.05], [-0.36, 0.575, 0.085, 0.095, 0.11], [-0.22, 0.56, 0.12, 0.125, 0.14], [0.0, 0.55, 0.135, 0.125, 0.165], [0.16, 0.56, 0.12, 0.135, 0.15], [0.28, 0.575, 0.085, 0.11, 0.12], [0.34, 0.58, 0.035, 0.05, 0.06]],
    cou: [[0.58, 0.22, 0.075, 0.11, 0.11, 0.8, 'poitrail'], [0.67, 0.31, 0.052, 0.078, 0.08, 0.75, ['poitrail', 0.5, 'cou1', 0.5]], [0.77, 0.385, 0.042, 0.058, 0.06, 0.6, 'cou2'], [0.88, 0.435, 0.035, 0.04, 0.042, 0.5, ['cou2', 0.4, 'tete', 0.6]]],
    ...TETE_CAPRINE, oreille: [0.075, -0.035, -0.01, 0.02], ...pattesCaprin(1),
    queue: [[0.66, -0.37, 0.022, 'bassin'], [0.7, -0.42, 0.02, 'queue1'], [0.74, -0.45, 0.005, 'queue2']],
    plus(b, k) {
      barbiche(b, k, d);
      // Cornes en arc, d'une pièce
      for (const s of [1, -1]) b.meche([0, 1, 2, 3, 4].map((i) => [s * (0.022 + 0.0042 * i * i), 0.9 + 0.055 * i - 0.004 * i * i, 0.445 - 0.0096 * i * i, 0.0148 - i * 0.0032]), { n: niveau(d, 3, 5, 9), sub: niveau(d, 1, 1, 3), couleur: '#7c6d59', os: 'tete', nuancer: (u, a, p, c) => virer(c, '#3a3028', 0.25 + 0.25 * Math.sin(u * 40)) });
    },
  }, d));
  return finir(animerQuadrupede(g(lireDetail(options)), CAPRIN, { ...PAS_CAPRIN, port: [-0.1, 0, 0.1], echelle: options.taille || 0.94 + r() * 0.14 }, { rayon: 0.9, graine }), 'chevre', 0.95, g, options);
}

export function creerMouton(options = {}) {
  const graine = options.graine ?? 1, r = hasard(graine * 3), laine = options.couleur || choisir(['#c4b99f', '#b8ab8e', '#f4ead6', '#6b5040'], graine), face = laine === '#6b5040' ? '#33241e' : choisir(['#3a2a24', '#d9b890', '#5a4034'], graine + 1);
  const g = garder('mouton' + laine + face, (d) => modelerBete({
      mesures: CAPRIN, fondu: 0.05, poils: LAINE_MOUTON, gonfle: [0.026, 0.026, 0], relief: 0.3, laine: 1, couleurs: { robe: laine, cou: laine, bas: face, sabot: '#2a201c', nez: nuance(face, '#1a1212', 0.3), face, dos: nuance(laine, '#957352', 0.15), oeil: '#1a0f0c' },
      corps: [[-0.45, 0.58, 0.05, 0.06, 0.07], [-0.4, 0.56, 0.13, 0.14, 0.14], [-0.28, 0.55, 0.175, 0.18, 0.165], [-0.12, 0.55, 0.19, 0.185, 0.175], [0.05, 0.55, 0.19, 0.185, 0.175], [0.2, 0.56, 0.17, 0.18, 0.165], [0.32, 0.58, 0.12, 0.14, 0.13], [0.37, 0.58, 0.05, 0.06, 0.06]],
      cou: [[0.6, 0.22, 0.12, 0.14, 0.14, 0.8, 'poitrail'], [0.7, 0.32, 0.09, 0.11, 0.11, 0.75, ['poitrail', 0.5, 'cou1', 0.5]], [0.8, 0.39, 0.07, 0.08, 0.08, 0.6, 'cou2'], [0.9, 0.42, 0.055, 0.055, 0.05, 0.5, ['cou2', 0.3, 'tete', 0.7]]],
      ...TETE_CAPRINE, oreille: [0.07, -0.03, -0.012, 0.018], ...pattesCaprin(1.15),
      // Mouton barbarin : large queue grasse
      queue: [[0.66, -0.4, 0.06, 'bassin'], [0.54, -0.455, 0.075, 'queue1'], [0.42, -0.46, 0.055, 'queue2'], [0.34, -0.455, 0.012, 'queue3']],
      plus(b) { if (d < 2) b.boule([0, 0.922, 0.435], 0.05, 0.034, 0.05, laine, 'tete', niveau(d, 5, 7, 14), niveau(d, 3, 4, 8), (i, j, p, k) => virer(k, '#957352', 0.15 + 0.15 * Math.sin(p[0] * 170) * Math.cos(p[2] * 150))); },
    }, d));
  return finir(animerQuadrupede(g(lireDetail(options)), CAPRIN, { ...PAS_CAPRIN, queue: 0.05, port: [0.15, 0.05, 0], echelle: options.taille || 0.95 + r() * 0.12 }, { rayon: 0.9, graine }), 'mouton', 0.95, g, options);
}

// ——— Âne : charpente du cheval, réduite, grandes oreilles ———
export function creerAne(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#8a8078', '#6f5a4a', '#9c9086'], graine), charge = options.charge !== false;
  const g = garder('ane' + robe + charge, (d) => modelerEquide({ robe, robeClaire: nuance(robe, '#f4ead6', 0.3), crins: '#33261f', membres: nuance(robe, '#33261f', 0.25), nez: '#e6dccb' }, { ane: true, bat: charge }, 2, d));
  const bete = animerQuadrupede(g(lireDetail(options)), EQUIDE, { foulees: [[0, 1.1], [1.7, 1.8], [4, 2.7], [9, 4.4]], transitions: [2.7, 6.1, 12], portee: 1, broute: [1.3, 0.66, -1.05], port: [0.22, 0.08, 0.02], echelle: options.taille || 0.69, queue: 0.4, traine: 1 }, { rayon: 2.1, graine }); bete.criniere = oreillard(1.26, 0.22); return finir(bete, 'ane', 1.5, g, options);
}

/** La mule grise : taille d'un petit cheval, oreilles d'âne, crinière en brosse, membres sombres, bout du nez pâle. Elle va l'amble, sans hâte. [H] */
export function creerMule(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || '#6c6a66';
  const g = garder('mule' + robe, (d) => modelerEquide({ robe, robeClaire: nuance(robe, '#cfc8ba', 0.3), crins: '#2b2725', membres: nuance(robe, '#26211f', 0.62), nez: '#b9ad9b' }, { ane: true, mule: true, bat: false }, 7, d));
  const bete = animerQuadrupede(g(lireDetail(options)), EQUIDE, { foulees: [[0, 1], [1.7, 1.74], [4, 2.65], [9, 4.4]], transitions: [2.7, 6.1, 12], lent: 'amble', portee: 1.05, broute: [1.38, 0.7, -1.2], port: [0.06, 0.06, 0.12], echelle: options.taille || 0.93, queue: 0.7, traine: 1 }, { rayon: 2.1, graine }); bete.criniere = oreillard(1.1, 0.14); return finir(bete, 'mule', 1.75, g, options);
}

// ——— Chat des ruelles ———
const FELIN = {
  hanche: [0, 0.225, -0.11], epaule: [0, 0.215, 0.11], dos: [0.225, 0], cou: [[0.235, 0.14], [0.255, 0.16]], tete: [0.275, 0.175], machoire: [0.262, 0.2], oreille: [0.025, 0.309, 0.172], oeil: [0, 0.29, 0.21],
  queue: [[0.245, -0.165], [0.258, -0.25], [0.28, -0.315]], couche: 0.085,
  ant: { x: 0.036, y: [0.16, 0.09, 0.03, 0.014], z: [0.095, 0.105, 0.1, 0.11] }, post: { x: 0.038, y: [0.205, 0.145, 0.09, 0.03, 0.014], z: [-0.11, -0.07, -0.145, -0.125, -0.112] },
};
export function creerChat(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#96683c', '#6f665c', '#2a2322', '#c6baa2', '#a8794a'], graine), raye = robe !== '#2a2322' && robe !== '#c6baa2', sombre = nuance(robe, '#3a2015', 0.45), creme = nuance(robe, '#fbf0dc', 0.7);
  const g = garder('chat' + robe, (d) => modelerBete({
    mesures: FELIN, fondu: 0.03, poils: POIL_CHAT, ras: true, relief: 0.8, cotes: 0, amande: true, paupiere: false, couleurs: { robe, ventre: creme, dos: raye ? sombre : robe, bas: creme, sabot: creme, nez: creme, oeil: '#7f8440', oreille: '#d99a88' },
    // Rayures fondues qui s'effacent vers le ventre
    peindre: (z, h, k) => { if (raye) virer(k, sombre, 0.75 * adoucir(0.35, 0.8, Math.sin(z * 118)) * adoucir(-0.5, 0.1, h)); },
    masque: (l, a, k) => { if (raye) virer(k, sombre, 0.6 * adoucir(0.3, 0.8, Math.cos(a * 9)) * adoucir(0.2, 0.6, Math.cos(a)) * adoucir(0.6, 0.4, l)); },
    corps: [[-0.18, 0.225, 0.014, 0.018, 0.02], [-0.155, 0.216, 0.034, 0.036, 0.042], [-0.105, 0.212, 0.042, 0.045, 0.044], [-0.05, 0.204, 0.037, 0.038, 0.036], [0.01, 0.199, 0.039, 0.036, 0.043], [0.07, 0.203, 0.041, 0.045, 0.049], [0.125, 0.21, 0.036, 0.044, 0.048], [0.155, 0.215, 0.016, 0.02, 0.022]],
    cou: [[0.215, 0.11, 0.032, 0.038, 0.038, 0.8, 'poitrail'], [0.245, 0.145, 0.028, 0.031, 0.031, 0.7, 'cou1'], [0.275, 0.165, 0.032, 0.03, 0.03, 0.5, ['cou2', 0.4, 'tete', 0.6]]],
    nuque: [0.288, 0.135], incl: -1.3, tete: [[0, 0.018, 0.016, 0.018], [0.018, 0.035, 0.028, 0.029], [0.045, 0.041, 0.029, 0.032], [0.066, 0.037, 0.0225, 0.029], [0.082, 0.025, 0.014, 0.0235], [0.094, 0.0165, 0.0085, 0.0165], [0.1, 0.0095, 0.005, 0.0105]],
    oeil: [0.0685, 0.0105, 0.0222, 0.0092],
    ant: [[0.235, 0.1, 0.02, 0.036, 0.036, 0], [0.17, 0.097, 0.021, 0.028, 0.028, 0.7], [0.12, 0.1, 0.0155, 0.018, 0.018, 1], [0.085, 0.105, 0.0135, 0.015, 0.015, 1.5], [0.045, 0.102, 0.012, 0.013, 0.013, 2, 'bas'], [0.022, 0.107, 0.0128, 0.0175, 0.0135, 3, 'bas'], [0, 0.112, 0.0135, 0.021, 0.0135, 4, 'bas']],
    post: [[0.24, -0.11, 0.024, 0.045, 0.045, 0], [0.19, -0.1, 0.028, 0.043, 0.043, 0.7], [0.14, -0.082, 0.021, 0.028, 0.03, 1.5], [0.11, -0.118, 0.0145, 0.017, 0.017, 2], [0.088, -0.142, 0.012, 0.014, 0.016, 2.5], [0.05, -0.132, 0.0115, 0.013, 0.013, 3, 'bas'], [0.022, -0.118, 0.0128, 0.0175, 0.0135, 4, 'bas'], [0, -0.11, 0.0135, 0.022, 0.0135, 5, 'bas']],
    queue: [[0.24, -0.165, 0.014, 'bassin'], [0.245, -0.215, 0.012, 'queue1', 'dos'], [0.26, -0.265, 0.012, ['queue1', 0.4, 'queue2', 0.6]], [0.275, -0.305, 0.0125, 'queue2', 'dos'], [0.305, -0.335, 0.012, 'queue3'], [0.33, -0.338, 0.005, 'queue3']],
    plus(b, k) {
      for (const s of [1, -1]) {
        // Oreilles en triangle, pupilles fendues, moustaches
        const e = FELIN.oreille, P = (t, w, av) => ({ c: [s * (e[0] + 0.004 + 0.016 * t), e[1] - 0.011 + 0.041 * t, e[2] - 0.004 * t], rx: w, av });
        b.fuseau([P(-0.25, 0.021, 0.012), P(0.25, 0.0175, 0.0085), P(0.6, 0.0085, 0.005), P(0.8, 0.001, 0.001)], { n: niveau(d, 3, 5, 10), sub: niveau(d, 1, 1, 2), couleur: raye ? sombre : robe, os: s > 0 ? 'oreilleG' : 'oreilleD', bas: false, nuancer: (q, a, x, c) => virer(c, '#a9806c', 0.6 * adoucir(0.8, 0.98, Math.cos(a)) * adoucir(FELIN.oreille[1] + 0.022, FELIN.oreille[1] + 0.006, x[1])) });
        if (!d) continue;
        const p = k.surTete(0.0748, 0.0104, s * 0.0261); b.boule(p, 0.0016, 0.0052, 0.0016, '#120b0a', 'tete', 6, 4);
        if (d > 1) for (let i = -1; i < 2; i++) { const a = k.surTete(0.092, -0.006, s * 0.013); b.tige(a, [a[0] + s * 0.05, a[1] + i * 0.012 - 0.004, a[2] - 0.008], 0.0008, 0.0004, '#fffaf0', 'tete', 3); }
      }
      b.boule(k.surTete(0.101, 0.0035), 0.0038, 0.0028, 0.003, '#c9705a', 'tete', niveau(d, 4, 5, 9), niveau(d, 3, 3, 6));
    },
  }, d));
  const bete = animerQuadrupede(g(lireDetail(options)), FELIN, { foulees: [[0, 0.22], [0.8, 0.4], [1.6, 0.6], [3, 0.95], [7, 1.8]], transitions: [1.1, 2.6, 6], portee: 1.1, broute: [0.7, 0.35, -0.2], port: [-0.25, 0, 0.15], nod: 0.6, repos: false, plein: 0.3, queue: 0.3, echelle: options.taille || 1.1 }, { rayon: 0.5, graine });
  bete.criniere = (os, t, v) => { // la queue dressée du chat content
    const h = v > 2 ? 0.1 : 0.75, m = adoucir(0.1, 0.7, v); os.cou1.rotation.x += 0.5 * m; os.cou2.rotation.x += 0.2 * m; os.tete.rotation.x -= 0.6 * m; // il marche la tête basse, l'œil devant
    os.queue1.rotation.x += h; os.queue2.rotation.x += h * 0.8 + 0.25 * onduler(t * 0.9, 2); os.queue3.rotation.x += 0.4 * onduler(t * 1.3, 4) - 0.5;
    os.queue3.rotation.z += 0.5 * onduler(t * 1.1, 6);
  };
  return finir(bete, 'chat', 0.42, g, options);
}
