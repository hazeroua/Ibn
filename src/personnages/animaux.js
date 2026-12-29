// Petites bêtes : chat, chèvre, mouton, âne (quadrupèdes), flamant et poule (corps/oiseaux.js).
import { nuance } from './corps/batisseur.js';
import { modelerBete } from './corps/betes_corps.js';
import { modelerEquide, MESURES as EQUIDE } from './corps/cheval_corps.js';
import { animerQuadrupede } from './corps/quadrupede.js';
import { hasard, onduler } from './corps/maths.js';

export { creerFlamant, creerPoule } from './corps/oiseaux.js';

const cache = new Map();
const garder = (cle, fn) => { if (!cache.has(cle)) cache.set(cle, fn()); return cache.get(cle); };
const choisir = (l, g) => l[Math.abs(Math.floor(g * 1.618 * 10)) % l.length];
function finir(b, nom, h) { b.groupe.name = nom; b.hauteur = h; b.maj(0.0001, {}); return b; }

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

function flanc(b, k) { // barbiche ou toupet
  b.fuseau([{ c: k.surTete(0.17, -0.03), rx: 0.014, av: 0.012 }, { c: [0, k.surTete(0.17, -0.03)[1] - 0.085, k.surTete(0.17, -0.03)[2] + 0.004], rx: 0.003, av: 0.003 }], { n: 5, couleur: '#e8dcc4', os: 'machoire' });
}

export function creerChevre(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#2a2020', '#8a5230', '#e6d8bc', '#5a3a28', '#b98a5a'], graine), r = hasard(graine * 3), pie = r() < 0.45, cle = 'chevre' + robe + pie;
  const g = garder(cle, () => modelerBete({
    mesures: CAPRIN, n: 10, couleurs: { robe, ventre: nuance(robe, '#f4ead6', 0.25), bas: nuance(robe, '#1a1212', 0.35), sabot: '#2a201c', nez: nuance(robe, '#2a1a18', 0.35), oeil: '#c98a2a' },
    peindre: (i, j) => { const k = Math.min(j, 9 - j); return pie && i >= 2 && i <= 4 ? '#f1e6d0' : k === 0 ? nuance(robe, '#1a1212', 0.35) : robe; },
    corps: [[-0.4, 0.6, 0.03, 0.04, 0.05], [-0.36, 0.575, 0.085, 0.095, 0.11], [-0.22, 0.56, 0.12, 0.125, 0.14], [0.0, 0.55, 0.135, 0.125, 0.165], [0.16, 0.56, 0.12, 0.135, 0.15], [0.28, 0.575, 0.085, 0.11, 0.12], [0.34, 0.58, 0.035, 0.05, 0.06]],
    cou: [[0.58, 0.22, 0.075, 0.11, 0.11, 0.8, 'poitrail'], [0.67, 0.31, 0.052, 0.078, 0.08, 0.75, ['poitrail', 0.5, 'cou1', 0.5]], [0.77, 0.385, 0.042, 0.058, 0.06, 0.6, 'cou2'], [0.88, 0.435, 0.035, 0.04, 0.042, 0.5, ['cou2', 0.4, 'tete', 0.6]]],
    ...TETE_CAPRINE, oreille: [0.075, -0.035, -0.01, 0.02], ...pattesCaprin(1),
    queue: [[0.66, -0.37, 0.022, 'bassin'], [0.7, -0.42, 0.02, 'queue1'], [0.74, -0.45, 0.005, 'queue2']],
    plus(b, k) {
      flanc(b, k);
      for (const s of [1, -1]) { let p = [s * 0.022, 0.905, 0.445]; for (let i = 1; i < 5; i++) { const q = [s * (0.022 + 0.012 * i * i * 0.35), 0.905 + 0.055 * i - 0.004 * i * i, 0.445 - 0.012 * i * i * 0.8]; b.tige(p, q, 0.0145 - i * 0.0025, 0.012 - i * 0.0025, i % 2 ? '#8a7a62' : '#6f6150', 'tete', 5); p = q; } }
    },
  }));
  return finir(animerQuadrupede(g, CAPRIN, { ...PAS_CAPRIN, port: [-0.1, 0, 0.1], echelle: options.taille || 0.94 + r() * 0.14 }, { rayon: 0.9, graine }), 'chevre', 0.95);
}

export function creerMouton(options = {}) {
  const graine = options.graine ?? 1, r = hasard(graine * 3), laine = options.couleur || choisir(['#efe3c8', '#e6d6b4', '#f4ead6', '#6b5040'], graine), face = laine === '#6b5040' ? '#33241e' : choisir(['#3a2a24', '#d9b890', '#5a4034'], graine + 1);
  const g = garder('mouton' + laine + face, () => {
    const h = hasard(5), bosses = Array.from({ length: 200 }, () => 0.93 + h() * 0.15);
    return modelerBete({
      mesures: CAPRIN, n: 12, couleurs: { robe: laine, cou: laine, bas: face, sabot: '#2a201c', nez: nuance(face, '#1a1212', 0.3), face, dos: nuance(laine, '#b98a5a', 0.15), oeil: '#1a0f0c' },
      relief: (a, i) => bosses[(i * 12 + Math.round((a / Math.PI) * 6)) % 200], peindre: (i, j) => ((i * 5 + j * 3) % 4 ? laine : nuance(laine, '#b98a5a', 0.16)),
      corps: [[-0.45, 0.58, 0.05, 0.06, 0.07], [-0.4, 0.56, 0.13, 0.14, 0.14], [-0.28, 0.55, 0.175, 0.18, 0.165], [-0.12, 0.55, 0.19, 0.185, 0.175], [0.05, 0.55, 0.19, 0.185, 0.175], [0.2, 0.56, 0.17, 0.18, 0.165], [0.32, 0.58, 0.12, 0.14, 0.13], [0.37, 0.58, 0.05, 0.06, 0.06]],
      cou: [[0.6, 0.22, 0.12, 0.14, 0.14, 0.8, 'poitrail'], [0.7, 0.32, 0.09, 0.11, 0.11, 0.75, ['poitrail', 0.5, 'cou1', 0.5]], [0.8, 0.39, 0.07, 0.08, 0.08, 0.6, 'cou2'], [0.9, 0.42, 0.055, 0.055, 0.05, 0.5, ['cou2', 0.3, 'tete', 0.7]]], reliefCou: (a, i) => bosses[(i * 8 + Math.round(a * 1.27)) % 200],
      ...TETE_CAPRINE, oreille: [0.07, -0.03, -0.012, 0.018], ...pattesCaprin(1.15),
      // Mouton barbarin : large queue grasse
      queue: [[0.66, -0.4, 0.06, 'bassin'], [0.54, -0.455, 0.075, 'queue1'], [0.42, -0.46, 0.055, 'queue2'], [0.34, -0.455, 0.012, 'queue3']],
      plus(b) { b.boule([0, 0.925, 0.435], 0.05, 0.035, 0.05, laine, 'tete', 7, 4); },
    });
  });
  return finir(animerQuadrupede(g, CAPRIN, { ...PAS_CAPRIN, queue: 0.05, port: [0.15, 0.05, 0], echelle: options.taille || 0.95 + r() * 0.12 }, { rayon: 0.9, graine }), 'mouton', 0.95);
}

// ——— Âne : charpente du cheval, réduite, grandes oreilles ———
export function creerAne(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#8a8078', '#6f5a4a', '#9c9086'], graine), charge = options.charge !== false;
  const g = garder('ane' + robe + charge, () => modelerEquide({ robe, robeClaire: nuance(robe, '#f4ead6', 0.3), crins: '#33261f', membres: nuance(robe, '#33261f', 0.25), nez: '#e6dccb' }, { ane: true, bat: charge }, 2));
  return finir(animerQuadrupede(g, EQUIDE, { foulees: [[0, 1.1], [1.7, 1.8], [4, 2.7], [9, 4.4]], transitions: [2.7, 6.1, 12], portee: 1, broute: [1.3, 0.66, -1.05], port: [0.22, 0.08, 0.02], echelle: options.taille || 0.72, queue: 0.4 }, { rayon: 2.1, graine }), 'ane', 1.5);
}

// ——— Chat des ruelles ———
const FELIN = {
  hanche: [0, 0.225, -0.11], epaule: [0, 0.215, 0.11], dos: [0.225, 0], cou: [[0.235, 0.14], [0.255, 0.16]], tete: [0.275, 0.175], machoire: [0.262, 0.2], oreille: [0.022, 0.312, 0.178], oeil: [0, 0.29, 0.21],
  queue: [[0.245, -0.165], [0.258, -0.25], [0.28, -0.315]], couche: 0.085,
  ant: { x: 0.036, y: [0.16, 0.09, 0.03, 0.014], z: [0.095, 0.105, 0.1, 0.11] }, post: { x: 0.038, y: [0.205, 0.145, 0.09, 0.03, 0.014], z: [-0.11, -0.07, -0.145, -0.125, -0.112] },
};
export function creerChat(options = {}) {
  const graine = options.graine ?? 1, robe = options.couleur || choisir(['#c9803c', '#6f665c', '#2a2322', '#e9dcc4', '#a8794a'], graine), raye = robe !== '#2a2322' && robe !== '#e9dcc4', sombre = nuance(robe, '#3a2015', 0.45), creme = nuance(robe, '#fbf0dc', 0.7);
  const g = garder('chat' + robe, () => modelerBete({
    mesures: FELIN, n: 10, couleurs: { robe, ventre: creme, dos: raye ? sombre : robe, bas: creme, sabot: creme, nez: creme, oeil: '#a8b83c', oreille: '#d99a88' },
    peindre: (i, j) => { const k = Math.min(j, 9 - j); return k >= 4 ? creme : raye && i % 2 && k < 3 ? sombre : robe; },
    corps: [[-0.18, 0.225, 0.014, 0.018, 0.02], [-0.155, 0.215, 0.04, 0.04, 0.045], [-0.105, 0.21, 0.052, 0.05, 0.055], [-0.05, 0.205, 0.05, 0.048, 0.052], [0.01, 0.202, 0.05, 0.046, 0.05], [0.07, 0.203, 0.049, 0.05, 0.05], [0.125, 0.21, 0.042, 0.046, 0.05], [0.155, 0.215, 0.016, 0.02, 0.022]],
    cou: [[0.215, 0.11, 0.036, 0.042, 0.042, 0.8, 'poitrail'], [0.245, 0.145, 0.033, 0.036, 0.036, 0.7, 'cou1'], [0.275, 0.165, 0.032, 0.03, 0.03, 0.5, ['cou2', 0.4, 'tete', 0.6]]],
    nuque: [0.288, 0.135], incl: -1.3, tete: [[0, 0.018, 0.016, 0.018], [0.02, 0.038, 0.032, 0.032], [0.052, 0.045, 0.035, 0.035], [0.078, 0.038, 0.026, 0.03], [0.096, 0.021, 0.013, 0.021], [0.106, 0.012, 0.006, 0.012]],
    oeil: [0.076, 0.013, 0.02, 0.0085],
    ant: [[0.235, 0.1, 0.02, 0.036, 0.036, 0], [0.17, 0.097, 0.021, 0.028, 0.028, 0.7], [0.12, 0.1, 0.0155, 0.018, 0.018, 1], [0.085, 0.105, 0.0135, 0.015, 0.015, 1.5], [0.045, 0.102, 0.012, 0.013, 0.013, 2, 'bas'], [0.022, 0.107, 0.0155, 0.02, 0.016, 3, 'bas'], [0, 0.112, 0.0165, 0.025, 0.016, 4, 'bas']],
    post: [[0.24, -0.11, 0.024, 0.045, 0.045, 0], [0.19, -0.1, 0.028, 0.043, 0.043, 0.7], [0.14, -0.082, 0.021, 0.028, 0.03, 1.5], [0.11, -0.118, 0.0145, 0.017, 0.017, 2], [0.088, -0.142, 0.012, 0.014, 0.016, 2.5], [0.05, -0.132, 0.0115, 0.013, 0.013, 3, 'bas'], [0.022, -0.118, 0.0155, 0.02, 0.016, 4, 'bas'], [0, -0.11, 0.0165, 0.026, 0.016, 5, 'bas']],
    queue: [[0.24, -0.165, 0.014, 'bassin'], [0.245, -0.215, 0.012, 'queue1', 'dos'], [0.26, -0.265, 0.012, ['queue1', 0.4, 'queue2', 0.6]], [0.275, -0.305, 0.0125, 'queue2', 'dos'], [0.305, -0.335, 0.012, 'queue3'], [0.33, -0.338, 0.005, 'queue3']],
    plus(b, k) {
      for (const s of [1, -1]) {
        // Oreilles en triangle, pupilles fendues, moustaches
        b.grille(1, 3, (i, j) => { const e = FELIN.oreille; return i ? [s * (e[0] + 0.006), e[1] + 0.042, e[2] - 0.004] : [s * (e[0] + [-0.014, 0.018, 0.004][j]), e[1] - 0.004, e[2] + [0.006, 0, -0.014][j]]; }, (i, j) => (j === 0 ? '#d99a88' : raye ? sombre : robe), s > 0 ? 'oreilleG' : 'oreilleD');
        const p = k.surTete(0.085, 0.0135, s * 0.021); b.boite(p, 0.0028, 0.012, 0.0028, '#120b0a', 'tete');
        for (let i = -1; i < 2; i++) { const a = k.surTete(0.1, -0.008, s * 0.012); b.tige(a, [a[0] + s * 0.05, a[1] + i * 0.012 - 0.004, a[2] - 0.008], 0.0008, 0.0004, '#fffaf0', 'tete', 3); }
      }
      b.boule(k.surTete(0.106, 0.004), 0.005, 0.004, 0.004, '#c9705a', 'tete', 5, 3);
    },
  }));
  const bete = animerQuadrupede(g, FELIN, { foulees: [[0, 0.22], [0.8, 0.4], [1.6, 0.6], [3, 0.95], [7, 1.8]], transitions: [1.1, 2.6, 6], portee: 1.1, broute: [0.7, 0.35, -0.2], port: [-0.25, 0, 0.15], nod: 0.6, repos: false, plein: 0.3, queue: 0.3, echelle: options.taille || 1.1 }, { rayon: 0.5, graine });
  bete.criniere = (os, t, v) => { // la queue dressée du chat content
    const h = v > 2 ? 0.1 : 0.75; os.queue1.rotation.x += h; os.queue2.rotation.x += h * 0.8 + 0.25 * onduler(t * 0.9, 2); os.queue3.rotation.x += 0.4 * onduler(t * 1.3, 4) - 0.5;
    os.queue3.rotation.z += 0.5 * onduler(t * 1.1, 6);
  };
  return finir(bete, 'chat', 0.42);
}
