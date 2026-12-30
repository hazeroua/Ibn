// Loup doré, renard, fennec, lion de l'Atlas : mesures prises sur les animaux adultes d'Afrique du Nord. [P]
import { niveau, nuance, teinte, virer } from '../../personnages/corps/batisseur.js';
import { BANDE } from '../../personnages/corps/matiere.js';
import { adoucir, hasard, onduler } from '../../personnages/corps/maths.js';
import { choisir, dresser, gueule, moustaches, truffe } from './charpente.js';

/** Queue touffue qui flotte derrière et se courbe toute seule. levee : port au repos ; à la course elle s'allonge. */
const queueVive = (levee, ample) => (os, t, v) => { const c = adoucir(1, 4, v); os.queue1.rotation.x += levee * (1 - c); os.queue2.rotation.x += levee * 0.5 * (1 - c); os.queue2.rotation.y += ample * onduler(t * 0.7, 3); os.queue3.rotation.y += ample * 1.4 * onduler(t * 0.8, 5); };

/** Patron commun aux petits canidés, en proportions du garrot : g hauteur, L longueur du dos, P pattes, M museau. */
function canide(o) {
  const g = o.g, L = o.L, y = (k) => k * g, zh = -0.5 * L, ze = 0.42 * L, E = o.epais, n = [y(o.port ?? 1.1), ze + 0.4 * g], T = o.tete;
  return {
    nom: o.nom, hauteur: g * 1.45, rayon: g * 2.4, fondu: g * 0.1, couche: g * 0.36,
    hanche: [y(0.92), zh], epaule: [y(0.88), ze], dos: [y(0.94), 0], couOs: [[y(0.95), ze + 0.14 * g], [y(1.02), ze + 0.27 * g]], nuque: n, incl: o.incl ?? -1.3,
    queueOs: [[y(0.95), zh - 0.17 * g], [y(0.78), zh - 0.17 * g - o.queue * 0.3], [y(0.62), zh - 0.17 * g - o.queue * 0.62]],
    corps: [[zh - 0.2 * g, y(0.9), 0.04 * g, 0.05 * g, 0.06 * g], [zh - 0.13 * g, y(0.88), 0.13 * g * E, 0.13 * g, 0.16 * g], [zh + 0.08 * g, y(0.87), 0.17 * g * E, 0.155 * g, 0.18 * g], [zh * 0.35, y(0.87), 0.155 * g * E, 0.145 * g, 0.165 * g], [ze * 0.25, y(0.86), 0.175 * g * E, 0.16 * g, 0.215 * g], [ze * 0.8, y(0.85), 0.175 * g * E, 0.18 * g, 0.24 * g], [ze + 0.13 * g, y(0.87), 0.12 * g * E, 0.15 * g, 0.18 * g], [ze + 0.22 * g, y(0.89), 0.045 * g, 0.06 * g, 0.07 * g]],
    cou: [[y(0.89), ze - 0.02 * g, 0.15 * g * E, 0.2 * g, 0.19 * g, 1.1, 'poitrail'], [y(0.97), ze + 0.15 * g, 0.14 * g * E, 0.17 * g, 0.165 * g, 1, ['poitrail', 0.4, 'cou1', 0.6]], [n[0] - 0.06 * g, n[1] - 0.12 * g, 0.13 * g * E, 0.148 * g, 0.145 * g, 0.95, 'cou2'], [n[0] - 0.01 * g, n[1] - 0.01 * g, 0.24 * T, 0.24 * T, 0.24 * T, 0.95, ['cou2', 0.4, 'tete', 0.6]]],
    // Tête : crâne rond, stop marqué, museau effilé
    tete: [[0, 0.2 * T, 0.2 * T, 0.2 * T], [0.13 * T, 0.31 * T, 0.27 * T, 0.27 * T], [0.29 * T, 0.33 * T, 0.255 * T, 0.27 * T], [0.42 * T, 0.27 * T, 0.19 * T, 0.225 * T], [0.53 * T, 0.165 * T, 0.115 * T, 0.165 * T], [0.7 * T, 0.115 * T, 0.09 * T, 0.12 * T], [0.9 * T, 0.09 * T, 0.075 * T, 0.09 * T], [1.0 * T, 0.055 * T, 0.05 * T, 0.055 * T]],
    oeil: [0.45 * T, 0.09 * T, 0.186 * T, 0.053 * T],
    ant: { x: 0.12 * g * E, y: [y(0.6), y(0.33), y(0.115), y(0.05)], z: [ze - 0.05 * g, ze - 0.01 * g, ze - 0.03 * g, ze + 0.01 * g], haut: y(0.88), m: 0.145 * g, w: 0.036 * g * (o.os ?? 1), patte: 0.108 * g },
    post: { x: 0.125 * g * E, y: [y(0.78), y(0.55), y(0.34), y(0.115), y(0.05)], z: [zh, zh + 0.16 * g, zh - 0.16 * g, zh - 0.1 * g, zh - 0.06 * g], haut: y(0.92), m: 0.16 * g, w: 0.038 * g * (o.os ?? 1), patte: 0.108 * g },
  };
}
const ALLURES = (g, v) => ({ foulees: [[0, g * 0.9], [1, g * 1.7], [2.6, g * 2.9], [5, g * 4.4], [12, g * 8.5]], transitions: [1.3 * v, 3.2 * v, 8 * v], portee: 1.15, broute: [0.95, 0.5, -0.45], nod: 0.5, plein: 0.35, queue: 0.35, couCouche: 0 });
/** Queue de canidé : touffue au milieu, pointe d'une autre couleur. */
const panache = (f, l, w, couleur, pointe) => { const [q1, q2, q3] = f.queueOs, z = q1[1], y = q1[0]; return [[y, z + 0.02, w * 0.55, 'bassin'], [y - 0.05 * l, z - 0.1 * l, w * 0.7, 'queue1', couleur], [q2[0], q2[1], w * 1.12, ['queue1', 0.4, 'queue2', 0.6], couleur], [q3[0], q3[1], w * 1.2, ['queue2', 0.4, 'queue3', 0.6], couleur], [q3[0] - 0.1 * l, q3[1] - 0.22 * l, w * 0.86, 'queue3', pointe], [q3[0] - 0.15 * l, q3[1] - 0.36 * l, w * 0.12, 'queue3', pointe]]; };

// ——— Loup doré : haut sur pattes, gris et or, selle noire ———
export function creerLoup(options = {}) {
  const graine = options.graine ?? 1, robe = choisir(['#92785a', '#857058', '#9c8058'], graine), selle = '#38302a', clair = '#c9b592', roux = '#8a5f3a', r = hasard(graine * 5.5), f = canide({ nom: 'loup', g: 0.44, L: 0.5, epais: 0.95, tete: 0.192, queue: 0.27, port: 1.12 });
  Object.assign(f, {
    cle: 'loup' + robe, couleurs: { robe, ventre: clair, dos: selle, bas: nuance(roux, clair, 0.35), cou: nuance(robe, roux, 0.3), face: nuance(robe, roux, 0.4), nez: '#3a2c24', oeil: '#a5762e', oreille: '#b89a78' },
    peindre(z, h, k, a) { const m = Math.sin(z * 47 + 3 * Math.sin(a * 5)) * 0.18; virer(k, selle, 0.75 * adoucir(0.15 + m, 0.75 + m, h)); virer(k, roux, 0.4 * adoucir(0.3, 0, Math.abs(h + 0.1))); virer(k, clair, 0.8 * adoucir(-0.45, -0.8, h)); },
    masque(l, a, k) { const h = Math.cos(a); virer(k, clair, 0.85 * adoucir(-0.1, -0.5, h) * adoucir(0.12, 0.35, l)); virer(k, selle, 0.35 * adoucir(0.7, 1, h) * adoucir(0.55, 0.3, l)); },
    oreille: { l: 0.022, v: 0.036, x: 0.039, vers: [0.034, 0.074, -0.006], w: 0.0265 },
    queue: panache(f, 0.27, 0.031, nuance(robe, selle, 0.3), '#1b1613'),
    poil: (x, y, z) => (y < 0.22 ? 0.004 : z > 0.2 && y > 0.32 ? 0.022 : 0.015),
    plus(b, k, d) { truffe(b, k, d, 0.193, 0.005, 0.0105); gueule(b, k, d, [[0.188, -0.008, 0.005], [0.15, -0.011, 0.0195], [0.108, -0.016, 0.031]], 0.0018); moustaches(b, k, d, 0.168, -0.002, 0.014, 0.045, '#2a221c'); },
    allures: ALLURES(0.44, 1.15),
  });
  const bete = dresser(f, { ...options, taille: options.taille ?? 0.96 + r() * 0.1 }); bete.criniere = queueVive(-0.35, 0.12); return bete;
}

// ——— Renard roux : bas, long, un panache aussi long que le corps ———
export function creerRenard(options = {}) {
  const graine = options.graine ?? 1, robe = choisir(['#8c5a38', '#93633f', '#7e5138'], graine), blanc = '#dccfb6', noir = '#1e1713', f = canide({ nom: 'renard', g: 0.355, L: 0.44, epais: 0.98, tete: 0.16, queue: 0.38, port: 1.08, os: 0.95 });
  Object.assign(f, {
    cle: 'renard' + robe, couleurs: { robe, ventre: '#7d7466', dos: nuance(robe, '#5a3018', 0.5), bas: noir, cou: robe, face: robe, nez: nuance(robe, noir, 0.35), oeil: '#b5842f', oreille: '#c9b392' },
    peindre(z, h, k) { virer(k, '#a09280', 0.45 * adoucir(-0.1, -0.5, h) * adoucir(0.1, -0.1, z)); virer(k, blanc, adoucir(-0.4, -0.75, h) * adoucir(0.02, 0.16, z)); },
    masque(l, a, k) { const h = Math.cos(a); virer(k, blanc, 0.95 * adoucir(0.05, -0.3, h) * adoucir(0.18, 0.34, l)); virer(k, noir, 0.5 * adoucir(0.5, 0.58, l) * adoucir(0.82, 0.68, l) * adoucir(0.35, 0.15, Math.abs(h - 0.2))); },
    oreille: { l: 0.018, v: 0.03, x: 0.034, vers: [0.031, 0.078, -0.005], w: 0.0255 },
    queue: panache(f, 0.4, 0.043, robe, blanc),
    poil: (x, y, z) => (y < 0.17 ? 0.004 : z < -0.36 ? 0.026 : z > 0.18 && y > 0.26 && y < 0.38 ? 0.022 : 0.015),
    plus(b, k, d) {
      truffe(b, k, d, 0.161, 0.004, 0.0085); gueule(b, k, d, [[0.156, -0.006, 0.004], [0.125, -0.009, 0.0165], [0.09, -0.013, 0.026]], 0.0015); moustaches(b, k, d, 0.14, -0.002, 0.012, 0.05, '#1c1612');
      // Revers noir des oreilles
      if (d) for (const s of [1, -1]) { const e = k.surTete(0.018, 0.03, s * 0.034); b.fuseau([[0.35, 0.0235], [0.65, 0.02], [0.92, 0.0095], [1.03, 0.002]].map(([t, w]) => ({ c: [e[0] + s * 0.031 * t, e[1] + 0.078 * t, e[2] - 0.005 * t - 0.0045], rx: w, av: w * 0.42 })), { n: niveau(d, 4, 6, 10), sub: 2, couleur: noir, os: s > 0 ? 'oreilleG' : 'oreilleD', bas: false }); }
    },
    allures: ALLURES(0.36, 1),
  });
  const bete = dresser(f, { ...options, taille: options.taille ?? 0.95 + hasard(graine)() * 0.1 }); bete.criniere = queueVive(-0.15, 0.15); return bete;
}

// ——— Fennec : vingt centimètres au garrot, tout en oreilles ———
export function creerFennec(options = {}) {
  const graine = options.graine ?? 1, robe = '#cbb088', blanc = '#ebe0c8', noir = '#241a14', f = canide({ nom: 'fennec', g: 0.2, L: 0.25, epais: 1.05, tete: 0.092, queue: 0.2, port: 1.12, os: 0.95 });
  Object.assign(f, {
    couleurs: { robe, ventre: blanc, dos: '#b08d62', bas: nuance(robe, blanc, 0.5), cou: nuance(robe, blanc, 0.3), face: nuance(robe, blanc, 0.4), nez: robe, oeil: '#1a0f0a', oreille: '#e2c4aa' },
    masque(l, a, k) { const h = Math.cos(a); virer(k, blanc, 0.85 * adoucir(0.35, -0.1, h)); virer(k, '#6e4a30', 0.65 * adoucir(0.48, 0.56, l) * adoucir(0.85, 0.7, l) * adoucir(0.3, 0.12, Math.abs(h - 0.45))); },
    oeil: [0.041, 0.0095, 0.0185, 0.0068], oreille: { l: 0.01, v: 0.017, x: 0.02, vers: [0.046, 0.084, -0.006], w: 0.0225 },
    queue: panache(f, 0.21, 0.0235, robe, noir),
    poil: (x, y, z) => (y < 0.08 ? 0.004 : 0.012),
    plus(b, k, d) { truffe(b, k, d, 0.0925, 0.002, 0.0052); gueule(b, k, d, [[0.09, -0.004, 0.0025], [0.073, -0.0055, 0.009], [0.054, -0.0075, 0.0145]], 0.0009); moustaches(b, k, d, 0.081, -0.001, 0.0075, 0.04, '#2a201a'); },
    allures: ALLURES(0.2, 0.7),
  });
  const bete = dresser(f, { ...options, taille: options.taille ?? 0.98 + hasard(graine)() * 0.1 }); bete.criniere = queueVive(-0.2, 0.2); return bete;
}

// ——— Lion de l'Atlas : un mètre au garrot, crinière sombre qui descend sous le ventre ———
export function creerLion(options = {}) {
  const lionne = !!options.femelle, robe = '#9c7a50', clair = '#cbb48c', sombre = '#2b1e16', fauve = '#6e4a2c';
  const bete = dresser({
    nom: 'lion', cle: 'lion' + lionne, hauteur: 1.3, rayon: 2, fondu: 0.1, couche: 0.3,
    hanche: [0.84, -0.58], epaule: [0.8, 0.42], dos: [0.84, -0.06], couOs: [[0.88, 0.58], [0.95, 0.7]], nuque: [1.0, 0.78], incl: -1.28, queueOs: [[0.88, -0.78], [0.6, -0.95], [0.3, -1.02]],
    couleurs: { robe, ventre: clair, dos: nuance(robe, fauve, 0.35), bas: nuance(robe, clair, 0.3), cou: lionne ? robe : nuance(fauve, sombre, 0.4), face: nuance(robe, clair, 0.15), nez: nuance(robe, clair, 0.4), oeil: '#b98a34', oreille: '#5a4030' },
    corps: [[-0.8, 0.84, 0.04, 0.06, 0.07], [-0.74, 0.82, 0.125, 0.135, 0.16], [-0.56, 0.8, 0.17, 0.175, 0.19], [-0.28, 0.79, 0.165, 0.155, 0.17], [0.0, 0.79, 0.18, 0.165, 0.215], [0.28, 0.79, 0.195, 0.2, 0.25], [0.5, 0.8, 0.165, 0.2, 0.22], [0.64, 0.82, 0.07, 0.1, 0.11]],
    cou: [[0.84, 0.4, 0.16, 0.22, 0.22, 1.1, 'poitrail'], [0.9, 0.58, 0.145, 0.185, 0.185, 1, ['poitrail', 0.45, 'cou1', 0.55]], [0.96, 0.72, 0.135, 0.155, 0.155, 0.85, 'cou2'], [0.99, 0.79, 0.12, 0.13, 0.13, 0.7, ['cou2', 0.4, 'tete', 0.6]]],
    tete: [[0, 0.095, 0.095, 0.11], [0.07, 0.128, 0.11, 0.125], [0.15, 0.128, 0.098, 0.125], [0.205, 0.1, 0.078, 0.116], [0.255, 0.079, 0.066, 0.104], [0.305, 0.076, 0.058, 0.1], [0.34, 0.062, 0.046, 0.078], [0.356, 0.032, 0.026, 0.04]],
    masque(l, a, k) { const h = Math.cos(a); virer(k, clair, 0.8 * adoucir(0.55, 0.75, l) * adoucir(0.25, -0.1, h)); virer(k, clair, 0.5 * adoucir(0.42, 0.5, l) * adoucir(0.66, 0.56, l) * adoucir(0.5, 0.3, Math.abs(h - 0.2))); },
    oeil: [0.193, 0.05, 0.075, 0.0185], oreille: { l: 0.05, v: 0.085, x: 0.088, vers: [0.028, 0.06, -0.012], w: 0.036 },
    ant: { x: 0.135, y: [0.56, 0.32, 0.105, 0.045], z: [0.38, 0.41, 0.39, 0.42], haut: 0.82, m: 0.15, w: 0.047, patte: 0.12, fin: 1 },
    post: { x: 0.13, y: [0.72, 0.5, 0.31, 0.105, 0.045], z: [-0.57, -0.42, -0.71, -0.66, -0.62], haut: 0.84, m: 0.165, w: 0.043, patte: 0.12, fin: 1 },
    queue: [[0.88, -0.77, 0.035, 'bassin'], [0.74, -0.87, 0.026, 'queue1'], [0.6, -0.95, 0.022, ['queue1', 0.4, 'queue2', 0.6]], [0.42, -1.0, 0.018, 'queue2'], [0.3, -1.02, 0.018, 'queue3'], [0.22, -1.03, 0.042, 'queue3', sombre], [0.12, -1.03, 0.006, 'queue3', sombre]],
    poil: (x, y, z) => (y < 0.5 ? 0.005 : 0.009),
    plus(b, k, d) {
      b.boule(k.surTete(0.348, 0.026), 0.034, 0.018, 0.02, '#3a2420', 'tete', niveau(d, 5, 8, 14), niveau(d, 3, 4, 8)); gueule(b, k, d, [[0.353, -0.02, 0.003], [0.33, -0.044, 0.04], [0.27, -0.05, 0.076]], 0.0034); moustaches(b, k, d, 0.318, -0.008, 0.066, 0.12, '#e6dcc6');
    },
    meches: lionne ? null : (P, T, os) => {
      const h = hasard(21), S = teinte(sombre), G = teinte(fauve), R = teinte(robe), meler = (r, q) => [0, 1, 2].map((w) => (S[w] * (1 - r) + G[w] * r) * (1 - q) + R[w] * q);
      for (let i = 0; i < 980; i++) {
        const t = h() ** 0.85, a = h() * 6.2832, c = Math.cos(a), s = Math.sin(a), z = 0.86 - 0.5 * t, y = 1.0 - 0.17 * t, enfle = Math.sin(Math.PI * Math.min(1, t * 0.78 + 0.14)), rx = 0.085 + 0.085 * enfle * adoucir(0, 0.25, t), ry = 0.082 + 0.115 * enfle * adoucir(0, 0.3, t), bas = adoucir(0.3, -0.9, c);
        const l = (0.12 + 0.17 * bas + 0.08 * h()) * (t < 0.12 ? 0.75 : 1), pointe = meler(0.15 + 0.5 * h() * (1 - t * 0.7), t < 0.14 ? 0.5 * h() : 0);
        P.carte({ p: [s * rx, y + c * ry, z], n: [s, c, 0.25], dir: [s * 0.85 + 0.3 * (h() - 0.5), c * 0.55 - 0.15, -0.75], l, w: 0.055 + 0.03 * h(), seg: 3, chute: 1.2, bas: [s * 0.12, -1, -0.35], bande: h() < 0.5 ? BANDE.cheveux : BANDE.barbe, racine: pointe.map((x) => x * 0.45), pointe, os: t < 0.14 ? os('tete', 0.6, 'cou2', 0.4) : t < 0.42 ? os('cou2', 1) : t < 0.75 ? os('cou1', 1) : os('poitrail', 1), tour: (h() - 0.5) * 0.9 });
      }
      for (let i = 0; i < 150; i++) { // sous le ventre
        const t = h(), s = i % 2 ? 1 : -1, pointe = meler(h() * 0.4, 0);
        P.carte({ p: [s * 0.06 * h(), 0.585 + 0.05 * t, 0.46 - 0.8 * t], n: [s * 0.5, -1, 0], dir: [s * 0.2, -1, -0.2], l: 0.2 * (1 - 0.45 * t) * (0.7 + 0.5 * h()), w: 0.07, seg: 2, chute: 0.5, bas: [0, -1, -0.2], bande: BANDE.barbe2, racine: pointe.map((x) => x * 0.45), pointe, os: t < 0.45 ? os('poitrail', 1) : os('tronc', 1), tour: (h() - 0.5) * 2.4 });
      }
    },
    allures: { foulees: [[0, 0.9], [1.2, 1.5], [3, 2.4], [7, 4], [14, 6.5]], transitions: [2, 5, 10], portee: 0.95, broute: [0.7, 0.4, -0.4], port: [0.3, 0.1, -0.1], nod: 0.9, plein: 0.6, queue: 0.3 },
  }, options);
  bete.criniere = (os, t, v) => { os.queue2.rotation.x -= 0.3; os.queue3.rotation.x -= 0.6 + 0.2 * onduler(t * 0.5, 1); os.queue3.rotation.z += 0.3 * onduler(t * 0.8, 6); };
  return bete;
}
