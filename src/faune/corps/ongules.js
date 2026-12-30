// Gazelle dorcas, mouflon à manchettes, sanglier : mesures prises sur les animaux adultes d'Afrique du Nord. [P]
import { MATIERES, niveau, nuance, teinte, virer } from '../../personnages/corps/batisseur.js';
import { BANDE } from '../../personnages/corps/matiere.js';
import { adoucir, hasard } from '../../personnages/corps/maths.js';
import { dresser, gueule, truffe } from './charpente.js';

/** Corne annelée : points [x, y, z, rayon] pour le côté gauche. */
function cornes(b, d, points, couleur, sombre, anneaux) {
  for (const s of [1, -1]) b.meche(points.map(([x, y, z, r]) => [s * x, y, z, r]), { n: niveau(d, 4, 6, 12), sub: niveau(d, 1, 2, 5), couleur, os: 'tete', nuancer: (u, a, p, c) => virer(c, sombre, (0.15 + 0.6 * adoucir(0.2, 0.8, 0.5 + 0.5 * Math.sin(u * anneaux))) * adoucir(1, 0.72, u) + 0.4 * adoucir(0.7, 1, u)) });
}

// ——— Gazelle dorcas : soixante centimètres au garrot, pattes d'allumette, bande sombre au flanc, masque rayé ———
export function creerGazelle(options = {}) {
  const graine = options.graine ?? 1, femelle = options.femelle ?? graine % 3 === 0, r = hasard(graine * 4.1), robe = ['#b08a5e', '#a88056', '#b8946a'][Math.abs(Math.floor(graine)) % 3], blanc = '#e9dfca', flanc = '#6e4a30';
  return dresser({
    nom: 'gazelle', cle: 'gazelle' + femelle + robe, hauteur: 0.95, rayon: 1, fondu: 0.045, couche: 0.2,
    hanche: [0.535, -0.24], epaule: [0.51, 0.18], dos: [0.54, -0.02], couOs: [[0.57, 0.24], [0.7, 0.32]], nuque: [0.87, 0.345], incl: -0.98, queueOs: [[0.57, -0.34], [0.54, -0.375], [0.49, -0.39]],
    couleurs: { robe, ventre: blanc, dos: nuance(robe, '#7a5232', 0.35), bas: nuance(robe, blanc, 0.35), cou: robe, face: nuance(robe, '#94602f', 0.25), nez: nuance(robe, '#3a2620', 0.5), oeil: '#120b08', oreille: '#d8c4ac' },
    corps: [[-0.37, 0.545, 0.022, 0.03, 0.035], [-0.335, 0.53, 0.072, 0.075, 0.085], [-0.24, 0.52, 0.098, 0.093, 0.105], [-0.11, 0.515, 0.092, 0.083, 0.092], [0.02, 0.505, 0.096, 0.083, 0.112], [0.13, 0.5, 0.092, 0.09, 0.128], [0.22, 0.51, 0.068, 0.085, 0.112], [0.275, 0.525, 0.028, 0.04, 0.05]],
    peindre(z, h, k) { // flanc : bande brune au-dessus du ventre blanc, coupe nette ; croupe blanche
      const bande = adoucir(-0.52, -0.4, h) * adoucir(0.08, -0.12, h) * adoucir(-0.26, -0.16, z) * adoucir(0.24, 0.14, z);
      virer(k, robe, adoucir(-0.55, -0.42, h)); virer(k, flanc, 0.85 * bande); virer(k, blanc, Math.max(adoucir(-0.46, -0.6, h), adoucir(-0.345, -0.362, z)));
    },
    cou: [[0.53, 0.185, 0.066, 0.095, 0.09, 0.9, 'poitrail'], [0.6, 0.25, 0.046, 0.062, 0.064, 0.75, ['poitrail', 0.45, 'cou1', 0.55]], [0.69, 0.3, 0.036, 0.046, 0.05, 0.5, 'cou1'], [0.78, 0.328, 0.032, 0.039, 0.042, 0.35, 'cou2'], [0.86, 0.345, 0.03, 0.034, 0.036, 0.4, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.024, 0.026, 0.03], [0.03, 0.037, 0.036, 0.039], [0.062, 0.041, 0.035, 0.041], [0.092, 0.034, 0.03, 0.034], [0.125, 0.0245, 0.0235, 0.025], [0.16, 0.0195, 0.0195, 0.019], [0.182, 0.015, 0.0135, 0.015], [0.192, 0.006, 0.006, 0.007]],
    oeil: [0.069, 0.011, 0.0335, 0.0125], oreille: { l: 0.012, v: 0.022, x: 0.026, vers: [0.05, 0.118, -0.03], w: 0.0215 },
    masque(l, a, k) { // trait clair de l'œil au nez, bordé d'un trait sombre jusqu'à la bouche
      const c = Math.abs(Math.sin(a)) * Math.sign(Math.cos(a) + 0.001), h = Math.cos(a);
      virer(k, blanc, 0.9 * adoucir(0.3, 0.42, l) * adoucir(0.93, 0.8, l) * adoucir(0.72, 0.6, h) * adoucir(0.12, 0.3, h) * adoucir(0, 0.2, c));
      virer(k, '#4a2e20', 0.85 * adoucir(0.38, 0.46, l) * adoucir(0.92, 0.8, l) * adoucir(0.16, 0.06, h) * adoucir(-0.36, -0.2, h)); virer(k, blanc, adoucir(-0.35, -0.6, h));
    },
    ant: { x: 0.055, y: [0.385, 0.215, 0.066, 0.026], z: [0.165, 0.18, 0.172, 0.188], haut: 0.52, m: 0.07, w: 0.0125, sabot: true },
    post: { x: 0.06, y: [0.485, 0.375, 0.245, 0.068, 0.026], z: [-0.24, -0.155, -0.3, -0.268, -0.25], haut: 0.55, m: 0.078, w: 0.0135, sabot: true },
    queue: [[0.575, -0.335, 0.014, 'bassin'], [0.55, -0.375, 0.016, 'queue1', '#241814'], [0.5, -0.39, 0.014, 'queue2', '#1a1210'], [0.45, -0.395, 0.003, 'queue3', '#1a1210']],
    poil: (x, y, z) => (y < 0.33 ? 0.0025 : 0.007),
    plus(b, k, d) {
      const k0 = femelle ? 0.62 : 1, e = femelle ? 0.6 : 1, B = (l, v, x, w) => [...k.surTete(l, v, x), w];
      cornes(b, d, [B(0.036, 0.03, 0.015, 0.0125 * e), B(0.012, 0.086 * k0, 0.028, 0.0115 * e), B(-0.05, 0.142 * k0, 0.048, 0.0092 * e), B(-0.098, 0.192 * k0, 0.06, 0.0062 * e), B(-0.105, 0.24 * k0, 0.05, 0.0022)], '#3a302a', '#171210', 76);
      gueule(b, k, d, [[0.185, -0.006, 0.006], [0.165, -0.008, 0.016], [0.14, -0.009, 0.0215]], 0.0016); truffe(b, k, d, 0.187, 0.006, 0.0085, '#1c1412');
    },
    allures: { foulees: [[0, 0.4], [1, 0.75], [2.4, 1.3], [5, 2.2], [9, 3.4], [16, 5.6]], transitions: [1.5, 3.6, 10], portee: 1.25, broute: [1.35, 0.75, -0.9], port: [-0.05, 0, 0], queue: 0.35, nod: 0.7, plein: 0.4 },
  }, { ...options, taille: options.taille ?? (femelle ? 0.92 : 1) + r() * 0.06 });
}

// ——— Mouflon à manchettes : trapu, cornes en croissant, longue frange de la gorge aux genoux ———
export function creerMouflon(options = {}) {
  const graine = options.graine ?? 1, femelle = options.femelle ?? graine % 3 !== 1, robe = '#94714a', clair = '#cdb890', sombre = '#5e432c', r = hasard(graine * 2.7);
  return dresser({
    nom: 'mouflon', cle: 'mouflon' + femelle, hauteur: 1.3, rayon: 1.5, fondu: 0.08, couche: 0.32,
    hanche: [0.78, -0.4], epaule: [0.78, 0.27], dos: [0.82, -0.04], couOs: [[0.88, 0.36], [1.0, 0.47]], nuque: [1.13, 0.53], incl: -0.86, queueOs: [[0.84, -0.56], [0.76, -0.61], [0.66, -0.63]],
    couleurs: { robe, ventre: clair, dos: sombre, bas: nuance(robe, clair, 0.4), cou: robe, face: nuance(robe, sombre, 0.25), nez: '#4a382c', oeil: '#7d5c28', oreille: clair },
    corps: [[-0.6, 0.79, 0.03, 0.045, 0.05], [-0.55, 0.77, 0.115, 0.13, 0.13], [-0.4, 0.75, 0.16, 0.155, 0.165], [-0.18, 0.74, 0.17, 0.15, 0.17], [0.04, 0.74, 0.175, 0.165, 0.205], [0.23, 0.75, 0.16, 0.195, 0.225], [0.37, 0.77, 0.11, 0.16, 0.185], [0.45, 0.785, 0.04, 0.07, 0.08]],
    cou: [[0.8, 0.29, 0.12, 0.18, 0.17, 0.85, 'poitrail'], [0.92, 0.4, 0.09, 0.125, 0.12, 0.72, ['poitrail', 0.45, 'cou1', 0.55]], [1.02, 0.475, 0.07, 0.092, 0.092, 0.55, 'cou2'], [1.12, 0.53, 0.056, 0.064, 0.066, 0.45, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.04, 0.045, 0.05], [0.06, 0.062, 0.058, 0.07], [0.125, 0.063, 0.052, 0.07], [0.19, 0.046, 0.044, 0.052], [0.25, 0.037, 0.036, 0.037], [0.285, 0.026, 0.024, 0.026], [0.3, 0.012, 0.012, 0.013]],
    oeil: [0.115, 0.02, 0.056, 0.0145], oreille: { l: 0.035, v: 0.03, x: 0.05, vers: [0.085, 0.05, -0.055], w: 0.028 },
    ant: { x: 0.1, y: [0.55, 0.32, 0.105, 0.042], z: [0.25, 0.265, 0.255, 0.28], haut: 0.8, m: 0.125, w: 0.024, sabot: true },
    post: { x: 0.105, y: [0.7, 0.53, 0.35, 0.105, 0.042], z: [-0.4, -0.27, -0.48, -0.44, -0.415], haut: 0.8, m: 0.13, w: 0.025, sabot: true },
    queue: [[0.85, -0.54, 0.03, 'bassin'], [0.78, -0.61, 0.024, 'queue1'], [0.68, -0.635, 0.03, 'queue2', sombre], [0.56, -0.64, 0.006, 'queue3', sombre]],
    poil: (x, y, z) => (y < 0.45 ? 0.004 : 0.016),
    plus(b, k, d) {
      const e = femelle ? 0.68 : 1, B = (l, v, x, w) => [...k.surTete(l, v, x), w * e];
      cornes(b, d, [B(0.05, 0.045, 0.034, 0.04), B(0.02, 0.14 * e, 0.085, 0.039), B(-0.07, 0.2 * e, 0.17 * e, 0.034), B(-0.19, 0.18 * e, 0.225 * e, 0.026), B(-0.275, 0.09 * e, 0.215 * e, 0.016), B(-0.3, 0.0, 0.17 * e, 0.004)], '#7c6448', '#43342a', 58);
      gueule(b, k, d, [[0.292, -0.008, 0.01], [0.26, -0.016, 0.03], [0.215, -0.02, 0.041]], 0.0026); truffe(b, k, d, 0.292, 0.01, 0.015, '#2a1f1a');
    },
    // Les manchettes : longues mèches de la gorge au poitrail, puis au haut des antérieurs
    meches(P, T, os) {
      const h = hasard(5), A = teinte(robe), B = teinte(clair), k = femelle ? 0.55 : 1;
      const poser = (p, n, dir, l, o) => { const r = 0.3 + 0.6 * h(), pointe = [0, 1, 2].map((w) => A[w] * (1 - r) + B[w] * r); P.carte({ p, n, dir, l, w: 0.05 + 0.025 * h(), seg: 3, chute: 0.9, bas: [0, -1, 0.05], bande: h() < 0.5 ? BANDE.cheveux : BANDE.barbe2, racine: pointe.map((x) => x * 0.55), pointe, os: o, tour: (h() - 0.5) * 2 }); };
      for (let i = 0; i < 150; i++) { const t = h(), s = h() - 0.5; poser([s * 0.09, 1.03 - 0.36 * t, 0.555 - 0.12 * t * t], [s, -0.1, 1], [s * 0.5, -0.9, 0.45], k * 0.27 * (0.5 + 0.6 * h()) * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, t + 0.2))), t < 0.3 ? os('cou2', 1) : t < 0.62 ? os('cou1', 1) : os('poitrail', 1)); }
      for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1; poser([s * (0.1 + 0.03 * h()), 0.62 - 0.16 * h(), 0.24 + 0.08 * h()], [s * 0.6, 0, 1], [s * 0.3, -0.9, 0.4], k * 0.17 * (0.6 + 0.6 * h()), os(s > 0 ? 'hautAG' : 'hautAD', 1)); }
    },
    allures: { foulees: [[0, 0.6], [1.2, 1.0], [3, 1.7], [6, 2.5], [12, 4]], transitions: [1.9, 4.4, 10], portee: 1, broute: [1.15, 0.6, -0.8], queue: 0.25, rumine: true },
  }, { ...options, taille: options.taille ?? (femelle ? 0.8 : 1) + r() * 0.06 });
}

// ——— Sanglier : tout l'avant est épaule et tête ; crinière dressée, pattes courtes, boue séchée au ventre ———
export function creerSanglier(options = {}) {
  const graine = options.graine ?? 1, laie = options.femelle ?? graine % 2 === 0, r = hasard(graine * 3.3), robe = '#3f342c', clair = '#6e5d4b', noir = '#1a1512', boue = '#7a684f';
  return dresser({
    nom: 'sanglier', cle: 'sanglier' + laie, hauteur: 0.85, rayon: 1.3, fondu: 0.08, couche: 0.24, grand: false,
    hanche: [0.52, -0.4], epaule: [0.52, 0.22], dos: [0.58, -0.04], couOs: [[0.6, 0.34], [0.59, 0.45]], nuque: [0.6, 0.5], incl: -1.17, queueOs: [[0.6, -0.545], [0.5, -0.575], [0.4, -0.58]],
    couleurs: { robe, ventre: nuance(robe, boue, 0.55), dos: noir, bas: noir, cou: robe, face: nuance(robe, clair, 0.25), nez: '#4b3a34', oeil: '#1c100a', oreille: '#4a3a32' },
    corps: [[-0.56, 0.545, 0.035, 0.05, 0.06], [-0.52, 0.53, 0.11, 0.115, 0.13], [-0.38, 0.51, 0.155, 0.155, 0.165], [-0.18, 0.505, 0.168, 0.17, 0.185], [0.03, 0.515, 0.175, 0.21, 0.205], [0.22, 0.53, 0.168, 0.24, 0.21], [0.37, 0.545, 0.13, 0.2, 0.17], [0.46, 0.555, 0.06, 0.1, 0.09]],
    peindre(z, h, k, a) { virer(k, boue, 0.5 * adoucir(-0.3, -0.8, h + 0.15 * Math.sin(z * 23 + a * 3))); virer(k, clair, 0.3 * adoucir(-0.3, 0.3, Math.sin(z * 61 + a * 9) * Math.cos(a * 7 - z * 17))); },
    cou: [[0.56, 0.24, 0.155, 0.21, 0.19, 1.35, 'poitrail'], [0.572, 0.38, 0.125, 0.165, 0.165, 1.35, ['poitrail', 0.45, 'cou1', 0.55]], [0.58, 0.48, 0.098, 0.13, 0.13, 1.3, 'cou2'], [0.585, 0.55, 0.08, 0.1, 0.1, 1.2, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.07, 0.08, 0.09], [0.07, 0.085, 0.085, 0.098], [0.14, 0.08, 0.068, 0.092], [0.21, 0.062, 0.05, 0.076], [0.29, 0.046, 0.041, 0.055], [0.36, 0.037, 0.036, 0.04], [0.4, 0.035, 0.035, 0.032], [0.408, 0.033, 0.033, 0.03]],
    masque(l, a, k) { virer(k, clair, 0.45 * adoucir(0.35, 0.5, l) * adoucir(0.8, 0.62, l) * adoucir(0.2, -0.5, Math.cos(a))); },
    oeil: [0.165, 0.038, 0.062, 0.0095], oreille: { l: 0.035, v: 0.07, x: 0.05, vers: [0.035, 0.115, -0.02], w: 0.036 },
    ant: { x: 0.105, y: [0.36, 0.215, 0.085, 0.036], z: [0.2, 0.215, 0.205, 0.225], haut: 0.55, m: 0.12, w: 0.024, sabot: true },
    post: { x: 0.105, y: [0.45, 0.35, 0.235, 0.085, 0.036], z: [-0.38, -0.28, -0.44, -0.415, -0.39], haut: 0.54, m: 0.135, w: 0.024, sabot: true },
    queue: [[0.605, -0.54, 0.016, 'bassin'], [0.51, -0.575, 0.01, 'queue1'], [0.42, -0.58, 0.009, 'queue2'], [0.35, -0.58, 0.02, 'queue3', noir], [0.29, -0.58, 0.002, 'queue3', noir]],
    poil: (x, y, z) => (y < 0.3 ? 0.006 : 0.024 + 0.016 * adoucir(0.6, 0.72, y)),
    plus(b, k, d) {
      // Boutoir plat, narines, défenses recourbées
      b.fuseau([[0.398, 0.0355], [0.412, 0.037], [0.418, 0.031]].map(([l, w]) => ({ c: k.surTete(l, 0.002), rx: w, av: w, ar: w, incl: -1.17 })), { n: niveau(d, 6, 9, 18), couleur: '#5a4640', os: 'tete' });
      b.parCouleur['#d8cbab'] = MATIERES.ivoire;
      if (d) for (const s of [1, -1]) {
        b.boule(k.surTete(0.419, 0.006, s * 0.013), 0.0065, 0.008, 0.004, '#120d0c', 'tete', 7, 4);
        if (!laie) b.meche([[...k.surTete(0.315, -0.018, s * 0.042), 0.009], [...k.surTete(0.33, 0.0, s * 0.06), 0.0075], [...k.surTete(0.325, 0.03, s * 0.066), 0.0045], [...k.surTete(0.31, 0.05, s * 0.062), 0.0008]], { n: 7, sub: 3, couleur: '#d8cbab', os: 'tete' });
      }
      gueule(b, k, d, [[0.395, -0.022, 0.018], [0.33, -0.026, 0.044], [0.26, -0.03, 0.056]], 0.0035);
    },
    // Crinière : des soies raides couchées en arrière, de la nuque aux reins
    meches(P, T, os) {
      const h = hasard(9), A = teinte(noir), B = teinte(clair);
      for (let i = 0; i < 230; i++) {
        const t = h(), z = 0.55 - 0.85 * t, x = (h() + h() - 1) * 0.06, y = 0.665 + 0.085 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.85)) - 4 * x * x, r = 0.5 * h(), pointe = [0, 1, 2].map((w) => A[w] * (1 - r) + B[w] * r);
        P.carte({ p: [x, y, z], n: [x * 9, 1, 0], dir: [x * 5, 0.95, -0.55], l: 0.12 * (0.6 + 0.6 * h()) * (1 - 0.5 * t), w: 0.045, seg: 2, chute: 0.7, bas: [x * 4, -0.25, -1], bande: h() < 0.5 ? BANDE.barbe : BANDE.barbe2, racine: pointe.map((q) => q * 0.5), pointe, os: t < 0.1 ? os('cou2', 1) : t < 0.28 ? os('cou1', 1) : t < 0.62 ? os('poitrail', 1) : os('tronc', 1), tour: (h() - 0.5) * 2.6 });
      }
    },
    allures: { foulees: [[0, 0.45], [1, 0.75], [2.4, 1.2], [5, 1.9], [10, 3]], transitions: [1.3, 3.8, 9], portee: 1, broute: [0.75, 0.3, -0.2], queue: 0.4, nod: 0.9 },
  }, { ...options, taille: options.taille ?? (laie ? 0.86 : 1) + r() * 0.08 });
}
