// Coiffes : turbans enroulés, foulard, voile, casque enturbanné, bonnet de Tamerlan, chéchia.
import { Euler, Matrix4 } from 'three';
import { MATIERES, nuance, niveau, plein, virer, eclat } from './batisseur.js';
import { RELIEFS } from './reliefs.js';
import { YT, surface } from './tete.js';
import { neiger } from './vetements.js';
import { voile, linge, calotte, foulardTete } from './pieces.js';
import { adoucir, bosse, mixer } from './maths.js';
import { enrouler } from './turban.js';
import { voiler } from './etoffes_voile.js';

const TAU = Math.PI * 2, OMBRE = '#120d11';

/** Teinte d'une bande enroulée : sombre là où elle passe sous sa voisine, claire sur le bombé. */
const bande = (d = 0) => (t, a, p, c) => {
  virer(c, OMBRE, 0.5 * adoucir(0.55, 1.75, Math.abs(t)));
  eclat(c, 1 + 0.05 * Math.cos(t * 5 + a * 2 + d));
};

/**
 * Turban : une seule nappe en dôme, creusée de sillons obliques qui dessinent les bandes enroulées.
 * c : { couleur, accent, pan, volume }
 */
function turban(b, c, detail, t) {
  if (c.linge) plein(() => linge(b, c, detail, t));
  if (detail > 1) { enrouler(b, c, detail); if (c.pan !== false) pan(b, c.couleur, c.longueur ?? 0.3, detail); return; }
  const v = c.volume ?? 1, n = niveau(detail, 7, 12, b.fin ? 32 : 22), sommet = 0.092 + 0.082 * v * (c.haut ?? 1);
  const U = v > 1.15 && detail > 1 ? [0, 0.22, 0.43, 0.63, 0.81, 0.93] : [0, 0.28, 0.54, 0.77, 0.92];
  // Chaque sillon a sa propre pente : les bandes s'élargissent et se pincent comme une étoffe croisée.
  const PENTE = [0, 0.085, -0.075, 0.06, -0.045, 0.02], B = U.length - 1, q = niveau(detail, 1, 2, 3);
  const L = [];
  for (let k = 0; k < B; k++) for (let i = 0; i < q; i++) L.push([k, i / q]);
  L.push([B - 1, 1]);
  const hauteur = (k, a) => U[k] + PENTE[k] * Math.sin(a + 0.5 + k * 0.35);
  const enBas = (a) => 0.05 + 0.017 * Math.cos(a) + 0.004 * Math.sin(a * 2 + 0.6);
  b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.85, ku: 4, kv: 1.3, long: true } : null;
  b.grille(L.length - 1, n, (i, j) => {
    const [k, f] = L[i], a = (j / n) * TAU, u = Math.max(0, mixer(hauteur(k, a), hauteur(k + 1, a), f)), y0 = enBas(a);
    const gonfle = q > 1 ? Math.sin(Math.PI * f) ** 0.8 : 0.4, r = Math.sqrt(Math.max(0, 1 - u ** 2.9)) * (1 + 0.16 * v * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.62)), e = (0.0055 + 0.006 * gonfle) * v * (0.55 + 0.45 * r);
    return [Math.sin(a) * (0.0845 * r + e), YT + y0 + (sommet - y0) * u + 0.003 * gonfle, -0.01 + Math.cos(a) * (0.1055 * r + e)];
  }, c.couleur, 'tete', {
    nuancer(i, j, p, k) { const f = L[i][1], creux = q > 1 ? 1 - Math.sin(Math.PI * f) : 0; virer(k, OMBRE, 0.72 * creux ** 2); eclat(k, 1 + 0.1 * Math.cos((j / n) * TAU * 5 + i) - 0.1 * Math.cos((j / n) * TAU * 2 + 1)); neiger(k, b.neige, adoucir(0.35, 1, i / L.length) * 0.9, ...p); },
  });
  b.tissu = null;
  // Calotte : l'accent de couleur affleure au sommet.
  const u = U[B] - 0.03, r = Math.sqrt(1 - u ** 2.9) * (1 + 0.1 * v), y = YT + 0.05 + (sommet - 0.05) * u;
  b.fuseau([{ c: [0, y - 0.004, -0.01], rx: 0.09 * r, av: 0.112 * r }, { c: [0, y + 0.011, -0.01], rx: 0.07 * r, av: 0.088 * r }, { c: [0, y + 0.018, -0.01], rx: 0.036 * r, av: 0.045 * r }],
    { n: niveau(detail, 6, 8, 16), couleur: c.accent || c.couleur, os: 'tete', bas: false, haut: [0, 0.0015, 0] });
  if (c.pan !== false && detail) pan(b, c.couleur, c.longueur ?? 0.3, detail);
}

/** Pan d'étoffe libre derrière la tête. */
function pan(b, couleur, l, detail, x = 0.03) {
  const m = niveau(detail, 2, 3, 7), n = niveau(detail, 2, 2, 8);
  b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.7, ku: 0.4, kv: 0.7, long: true } : null;
  b.grille(m, n, (i, j) => {
    const t = i / m, u = (2 * j) / n - 1, w = 0.011 + 0.019 * adoucir(0, 0.7, t) - 0.005 * adoucir(0.8, 1, t), pli = detail > 1 ? 0.0055 * Math.sin(u * 5.2 + t * 1.6) * adoucir(0, 0.25, t) : 0;
    // Noué serré sous le turban, le pan s'ouvre en tuyaux et finit en biais.
    return [x + u * w + pli * 0.5, YT + 0.082 - l * t * (1 + 0.1 * u) + 0.008 * u * u * t, -0.118 - 0.024 * Math.sin(t * 2.2) - 0.008 * Math.cos(u * 1.6) + u * w * 0.35 + pli];
  }, couleur, (i) => ['pan', i / m, 'tete', 1 - i / m], { ferme: false, nuancer: (i, j, p, c) => { virer(c, OMBRE, 0.18 - 0.2 * Math.sin(((2 * j) / n - 1) * 5.2 + (i / m) * 1.6) * adoucir(0, 0.3, i / m) + 0.12 * (i / m)); } });
  b.tissu = null;
}

/** Chèche de nomade : turban, étoffe sous le menton et sur la nuque. */
function cheche(b, c, detail) {
  turban(b, { ...c, pan: true, longueur: 0.36 }, detail);
  foulardCou(b, c.couleur, detail, 1.15);
  if (!detail) return;
  // Bande qui encadre le visage : des tempes au menton, en passant sous la mâchoire.
  const n = niveau(detail, 8, 8, 18), m = niveau(detail, 1, 1, 3);
  b.grille(n, m, (i, j) => {
    const u = -1 + (2 * i) / n, au = Math.abs(u), v = j / m, cote = adoucir(0.1, 0.75, au), y = mixer(-0.112, 0.07, adoucir(0.2, 1, au));
    const a = Math.sign(u) * (mixer(0, 1.35, adoucir(0, 0.55, au)) + (detail > 2 ? 1.5 : 0.8) * v * cote), p = surface(Math.max(y, -0.09), a, 0.0125 + 0.012 * Math.sin(v * 2.6), b.forme);
    // Sous le menton, l'étoffe revient vers la gorge ; sur les côtés, elle couvre l'oreille et la nuque.
    return [p[0], YT + y - 0.018 * (1 - cote) - 0.03 * v * (1 - cote) - 0.05 * v * cote * (1 - au), p[2] * (1 - 0.55 * v * (1 - cote))];
  }, c.couleur, 'tete', { ferme: false, nuancer: (i, j, p, k) => virer(k, OMBRE, 0.1 + 0.16 * Math.cos((j / m) * 9)) });
}

/** Foulard noué autour du cou. */
export function foulardCou(b, couleur, detail, k = 1, avecPan = false, cou = 1) {
  const K = k * (1.13 + 0.5 * Math.max(0, cou - 1)); // il fait le tour du cou, même fort, sans le laisser percer
  const n = niveau(detail, 6, 7, 15), m = niveau(detail, 3, 3, 4), os = ['torse', 0.55, 'cou', 0.45];
  b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.8, ku: 2, kv: 0.6, long: true } : null;
  const plis = (d) => (t, a, p, c) => { virer(c, '#3f2417', 0.16 + 0.22 * Math.cos(a * 4 + t * 3 + d)); virer(c, OMBRE, 0.25 * bosse((Math.abs(t) - 1.6) ** 2, 0.6)); };
  b.rouleau([0, 1.484, -0.004], 0.06 * K, 0.066 * K, 0.0205 * k, couleur, os, { n, m, ix: 0.2, bosse: 0.1, nuancer: plis(0) });
  b.rouleau([0, 1.46, -0.004], 0.079 * K, 0.08 * K, 0.0225 * k, couleur, os, { n, m, ix: 0.32, iz: 0.12, bosse: 0.12, nuancer: plis(2) });
  b.tissu = null;
  if (!avecPan || !detail) return;
  const chute = (i, j, p, c) => virer(c, '#3f2417', j % 2 ? 0.38 : 0.08), sub = niveau(detail, 1, 1, 2);
  b.boule([0.033, 1.448, 0.1], 0.021, 0.02, 0.016, couleur, 'torse', niveau(detail, 5, 6, 10), niveau(detail, 3, 4, 6));
  b.ruban([[0.036, 1.446, 0.106, 0.011, -0.003], [0.048, 1.4, 0.12, 0.022, -0.007], [0.056, 1.34, 0.128, 0.03, -0.012], [0.058, 1.305, 0.126, 0.028, -0.012]], couleur, 'torse', { sub, galbe: 0.008, nuancer: chute });
  b.ruban([[-0.03, 1.47, -0.078, 0.018, 0], [-0.05, 1.395, -0.114, 0.029, 0], [-0.068, 1.32, -0.138, 0.04, 0.004], [-0.076, 1.26, -0.146, 0.046, 0.008]], couleur, 'torse', { sub, galbe: -0.008, nuancer: chute });
}

/** Casque conique ceint d'un turban. */
function casque(b, c, detail) {
  const n = niveau(detail, 7, 10, 20), acier = c.accent || '#6a6c70', vif = nuance(acier, '#d8d2c2', 0.7);
  b.matiere = MATIERES.metal;
  b.fuseau([
    { c: [0, YT + 0.07, -0.008], rx: 0.096, av: 0.116 }, { c: [0, YT + 0.12, -0.008], rx: 0.088, av: 0.104 },
    { c: [0, YT + 0.165, -0.01], rx: 0.062, av: 0.071 }, { c: [0, YT + 0.185, -0.0105], rx: 0.043, av: 0.048 }, { c: [0, YT + 0.198, -0.011], rx: 0.024, av: 0.026 }, { c: [0, YT + 0.207, -0.0115], rx: 0.009, av: 0.01 }, { c: [0, YT + 0.224, -0.012], rx: 0.004, av: 0.004 },
  ].filter((_, i) => detail > 1 || i % 2 === 0 || i === 7), { n, sub: niveau(detail, 1, 1, 2), couleur: acier, os: 'tete', bas: false, nuancer: (r, a, p, k) => { virer(k, vif, 0.45 + 0.4 * adoucir(YT + 0.1, YT + 0.2, p[1])); // acier poli par l'usage : il attrape un filet de lumière
 eclat(k, 1 - 0.4 * bosse((Math.sin(a * 3 + p[1] * 40)) ** 2, 0.25)); neiger(k, b.neige * 0.6, adoucir(YT + 0.12, YT + 0.2, p[1]), ...p); } });
  b.matiere = MATIERES.laine; b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.8, ku: 4, kv: 1, long: true } : null;
  const m = niveau(detail, 2, 3, 6), T = { n: niveau(detail, 7, 12, 26), m, ix: -0.06, bosse: 0.05, arcTube: [-1.75, 1.75] };
  b.rouleau([0, YT + 0.082, -0.008], 0.088, 0.108, 0.0205, c.couleur, 'tete', { ...T, iz: 0.13, nuancer: bande(0) });
  if (detail) b.rouleau([0, YT + 0.09, -0.008], 0.088, 0.108, 0.0205, nuance(c.couleur, '#2c2420', 0.25), 'tete', { ...T, iz: -0.13, nuancer: bande(2) });
  // Camail sur la nuque et les joues
  b.matiere = MATIERES.metal; b.tissu = detail ? { couche: RELIEFS.mailles, force: 0.95, ku: 4, kv: 7 } : null;
  b.fuseau([{ c: [0, YT + 0.075, -0.004], rx: 0.092, av: 0.107 }, { c: [0, YT + 0.01, -0.004], rx: 0.095, av: 0.11 }, { c: [0, YT - 0.06, -0.004], rx: 0.098, av: 0.108 }, { c: [0, YT - 0.12, -0.005], rx: 0.112, av: 0.106 }, { c: [0, YT - 0.165, -0.006], rx: 0.14, av: 0.108 }], {
    n: niveau(detail, 6, 10, 22), arc: [0.84, TAU - 0.84], couleur: nuance(acier, '#1d1430', 0.36), forme: (a, r) => 1 + (detail ? 0.022 * adoucir(YT + 0.03, YT - 0.16, r.c[1]) * Math.cos(a * 9 + Math.sin(a * 2)) : 0),
    nuancer: (r, a, p, k, f) => { eclat(k, 0.75 + (f - 1) * 9); neiger(k, b.neige, adoucir(YT - 0.11, YT - 0.16, p[1]), ...p); },
    os: (x, y) => { const k = adoucir(YT - 0.06, YT - 0.16, y); return ['tete', 1 - k, 'torse', 0.6 * k, 'cou', 0.4 * k]; },
  });
  b.matiere = MATIERES.laine; b.tissu = null;
  if (c.pan !== false && detail) pan(b, c.couleur, 0.26, detail);
}

/** Bonnet pointu à bord de fourrure de Tamerlan. */
function bonnet(b, c, detail) {
  const n = niveau(detail, 7, 10, 24), or = c.accent || '#6b5430';
  b.tissu = detail ? { couche: RELIEFS.froisse, force: 0.35, ku: 2, kv: 4 } : null;
  b.fuseau([
    { c: [0, YT + 0.075, -0.008], rx: 0.096, av: 0.116 }, { c: [0, YT + 0.12, -0.011], rx: 0.094, av: 0.113 }, { c: [0, YT + 0.153, -0.014], rx: 0.084, av: 0.1 },
    { c: [0, YT + 0.183, -0.018], rx: 0.064, av: 0.075 }, { c: [0, YT + 0.203, -0.021], rx: 0.038, av: 0.044 }, { c: [0, YT + 0.213, -0.022], rx: 0.013, av: 0.015 },
  ], { n, sub: niveau(detail, 1, 1, 2), couleur: c.couleur, os: 'tete', bas: false, forme: (a) => 1 - 0.035 * bosse(Math.sin(a * 3) ** 2, 0.22), nuancer: (r, a, p, k, m) => { virer(k, or, 0.45 * bosse((p[1] - YT - 0.118) ** 2, 0.006)); eclat(k, 1 + (m - 1) * 12); neiger(k, b.neige, adoucir(YT + 0.12, YT + 0.2, p[1]), ...p); } });
  b.tissu = null;
  if (detail) b.boule([0, YT + 0.219, -0.0225], 0.0085, 0.007, 0.0085, '#6b5430', 'tete', niveau(detail, 5, 5, 9), niveau(detail, 3, 3, 6));
  fourrure(b, [0, YT + 0.083, -0.01], 0.088, 0.106, 0.021, '#1c130e', 'tete', detail, -0.08);
}

/** Bourrelet de fourrure : touffes rondes, pointes claires. */
export function fourrure(b, c, rx, rz, tube, couleur, os, detail, ix) {
  if (detail > 2) tube *= 0.8; // de près, les brins font tout le volume
  const n = niveau(detail, 7, 10, 20), m = niveau(detail, 2, 2, 5), clair = nuance(couleur, '#6b523c', 0.3), avant = b.matiere;
  b.matiere = MATIERES.laine; // le duvet ; les touffes sont des cartes
  b.rouleau(c, rx, rz, tube * (detail ? 0.72 : 1), couleur, os, { n, m, ix, aplat: 1.15, bosse: 0.03, arcTube: [-2.1, 2.3], nuancer: (t, a, p, k) => { const q = Math.sin(a * 17 + 2 * Math.sin(t * 3)) * Math.cos(t * 3 + a * 5); virer(k, clair, 0.12 * Math.abs(q)); if (detail) eclat(k, 0.6); } });
  b.matiere = avant;
}

/** Petite chéchia de feutre. */
function chechia(b, c, detail) {
  b.fuseau([
    { c: [0, YT + 0.066, -0.01], rx: 0.094, av: 0.115 }, { c: [0, YT + 0.1, -0.012], rx: 0.0935, av: 0.112 }, { c: [0, YT + 0.138, -0.016], rx: 0.083, av: 0.098 }, { c: [0, YT + 0.156, -0.018], rx: 0.066, av: 0.078 }, { c: [0, YT + 0.163, -0.019], rx: 0.036, av: 0.043 },
  ], { n: niveau(detail, 7, 12, 26), sub: niveau(detail, 1, 1, 2), couleur: c.couleur, os: 'tete', bas: false, haut: [0, 0.001, 0], nuancer: (r, a, p, k) => eclat(k, 0.72 + 0.34 * adoucir(YT + 0.066, YT + 0.12, p[1])) });
}

// Un voile a une façon (etoffes_voile.js : ouvert, croisé, long) ou un style (pieces.js : drapé serré, le bout jeté sur l'épaule)
const COIFFES = { turban, cheche, voile: (b, c, d, t) => (c.style ? voile : voiler)(b, c, d, t), casque, bonnet, chechia, calotte, foulard: foulardTete };
/** Pose la coiffe décrite par t.coiffe. */
export function coiffer(b, t, detail) {
  if (!t.coiffe) return;
  // Un turban porté depuis l'aube penche un peu, chacun de son côté
  const p = t.coiffe.penche; if (p) { b.matrice = new Matrix4().makeTranslation(0, YT + 0.06, 0).multiply(new Matrix4().makeRotationFromEuler(new Euler(p[0], 0, p[1]))).multiply(new Matrix4().makeTranslation(0, -YT - 0.06, 0)); }
  const pose = () => COIFFES[t.coiffe.type](b, t.coiffe, detail, t);
  if (['voile', 'calotte', 'foulard', 'chechia'].includes(t.coiffe.type)) plein(pose); else pose();
  b.matrice = null;
}
