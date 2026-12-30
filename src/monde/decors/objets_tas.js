/**
 * Les tas : ce qu'on empile sans ranger. Chaque tas compose des objets du catalogue, tirés au sort mais toujours pareils
 * d'une partie à l'autre. On en pose dix sans que deux se ressemblent.
 */
import { OBJETS as O } from './catalogue.js';
import { LAINES, SOIES } from './objets_etoffe.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';

const PI2 = Math.PI * 2, LAITON = 0x8c6a34, CORDE = 0x7a6440, NOIR = 0x241a14, BOIS = 0x4b3322;
/** Pose l'objet `nom` dans le repère du tas. */
const met = (A, nom, x, y, z, a = null, { rx = 0, rz = 0, t = 1, ...o } = {}) => { A.poser(x, y, z, a ?? A.r(0, PI2), rx, rz); if (t !== 1) A.taille(t); O[nom](A, o); A.fin(); };
const autour = (A, i, n, k0, k1) => { const a = (i / n) * PI2 + A.r(-0.35, 0.35), q = A.r(k0, k1); return [Math.cos(a) * q, Math.sin(a) * q]; };

/** Étoffe posée sur un coffre ou une table : dessus plat de l x p à la hauteur h, pans qui tombent devant et derrière. */
export function couvrir(A, { l = 0.9, p = 0.5, h = 0.6, retombe = 0.35, couleur = A.parmi(SOIES), soie = false, raies = null } = {}) {
  const g = A.r(0, 40), T = p + 2 * retombe; A.matiere(soie ? m.satin : m.tapis);
  A.nappe(26, 22, (u, v) => { const s = (v - 0.5) * T, d = Math.max(0, Math.abs(s) - p / 2), X = (u - 0.5) * l * (1 + 0.05 * Math.sin(v * 9 + g)), pli = 0.022 * Math.sin(u * 17 + g + 2 * Math.sin(u * 5)) * lisse(0, 0.2, d); return [X, Math.max(0.01, h + 0.012 - d + 0.012 * Math.sin(X * 11 + s * 7 + g) * (d ? 0 : 1)), Math.sign(s) * (Math.min(Math.abs(s), p / 2) + 0.014 + 0.03 * lisse(0, 0.12, d)) + pli]; },
    (x, y, z, u, v) => { const b = Math.min(v, 1 - v) * T; return raies && (Math.abs(b - 0.05) < 0.014 || Math.abs(b - 0.13) < 0.03 || Math.abs(u - 0.5) > 0.46) ? ton(raies, 0.9) : ton(couleur, 0.75 + 0.3 * Math.abs(Math.sin(u * 17 + g))); }, { envers: true });
}

/** Cuivres pris aux palais, jetés les uns sur les autres : la lumière s'y accroche par éclats. */
export function tas_cuivres(A, { k = 0.5, n = 9, pieces = true } = {}) {
  met(A, 'caisse', 0, 0, -0.05, null, { couvercle: false }); met(A, 'bassine', 0.04, 0.27, -0.04, null, { rx: 0.14 }); met(A, 'coupe', 0.0, 0.36, 0.0, null, { rz: 1.2 }); met(A, 'aiguiere', -0.12, 0.33, -0.08, null, { rz: 0.3 });
  met(A, 'plateau', -0.1, 0.36, -k * 0.75, 0.15, { rx: 1.2, k: 0.4 }); met(A, 'plateau', k * 0.75, 0.24, 0.1, 1.4, { rx: 1.15, k: 0.28 });
  for (let i = 0; i < n; i++) {
    const [x, z] = autour(A, i, n, k * 0.75, k * 1.25), s = A.parmi(['aiguiere', 'coupe', 'chandelier', 'vase_grave', 'coupe', 'marmite', 'bassine', 'vase_haut', 'lampe_mosquee']);
    if (s === 'chandelier') met(A, s, x, 0.12, z, null, { rz: 1.45, h: 0.32 }); else if (s === 'lampe_mosquee') met(A, s, x, 0, z, null, { couchee: A.r() < 0.5 }); else met(A, s, x, A.r() < 0.4 ? 0.04 : 0, z, null, { rz: A.r() < 0.4 ? A.r(-0.5, 0.5) : 0 });
  }
  if (pieces) { met(A, 'monnaies', 0.1, 0, k * 1.15, null, { n: 120, k: 0.34, h: 0.03 }); met(A, 'plateau', -0.35, 0.02, k * 1.1, null, { k: 0.24 }); }
}

/** Coffres empilés de travers ; haut : 'cuivres', 'livres', 'etoffes', 'lampe'. */
export function tas_coffres(A, { n = 2, l = 1.05, haut = 'cuivres', drap = true } = {}) {
  let y = 0; for (let i = 0; i < n; i++) { const h = A.r(0.34, 0.46), L = l * (1 - 0.14 * i) * A.r(0.9, 1.05), a = A.r(-0.22, 0.22); A.poser(A.r(-0.06, 0.06), y, A.r(-0.05, 0.05), a); O.coffre(A, { l: L, h, p: 0.52 - 0.04 * i }); if (drap && i === n - 1) couvrir(A, { l: L * 0.62, p: 0.54 - 0.04 * i, h: h + 0.12, retombe: A.r(0.2, 0.4), raies: 0x8a6a3a }); A.fin(); y += h + 0.13; }
  if (haut === 'cuivres') { met(A, 'aiguiere', -0.24, y, 0.02); met(A, 'plateau', 0.1, y, 0.03, null, { k: 0.2 }); met(A, 'coupe', 0.08, y + 0.02, 0.05); met(A, 'vase_grave', 0.3, y, -0.05); met(A, 'plateau', 0.1, y + 0.2, -0.2, 0, { rx: 1.25, k: 0.26 }); }
  if (haut === 'livres') { met(A, 'pile_livres', -0.2, y, 0, null, { n: 6 }); met(A, 'pile_livres', 0.14, y, 0.04, null, { n: 3 }); met(A, 'rouleaux', 0.32, y, -0.02, 1.4, { n: 5 }); }
  if (haut === 'etoffes') { met(A, 'pile_tissus', -0.16, y, 0, 0.1, { n: 6, soie: true }); met(A, 'rouleau_soie', 0.2, y, 0.05, 1.2, { pan: 0 }); }
  if (haut === 'lampe') { met(A, 'lampe_mosquee', -0.05, y, 0.02, 0, { h: 0.36 }); met(A, 'coupe', 0.25, y, 0.08); met(A, 'livre', -0.32, y, 0.06); }
  met(A, 'tissu_jete', l * 0.6, 0, 0.3, null, { soie: true, couleur: A.parmi(SOIES) });
}

/** Bibliothèque en vrac : piles qui penchent, volumes ouverts, feuillets sous les pieds. */
export function tas_livres(A, { k = 0.5, n = 5 } = {}) {
  for (let i = 0; i < n; i++) { const [x, z] = i ? autour(A, i, n - 1, k * 0.55, k) : [0, 0]; met(A, 'pile_livres', x, 0, z, null, { n: Math.round(A.r(3, i ? 8 : 12)), rz: A.r(-0.05, 0.05) }); }
  for (let i = 0; i < 4; i++) { const [x, z] = autour(A, i, 4, k * 1.1, k * 1.6); met(A, A.r() < 0.45 ? 'livre_ouvert' : 'livre', x, 0, z, null, {}); }
  met(A, 'rouleaux', k * 0.5, 0, k * 1.1, null, { n: 7 }); met(A, 'feuillets', 0, 0, k * 1.3, null, { n: 12, k: 0.6 });
}

/** Tissus pliés, rouleaux, un manteau par-dessus. */
export function tas_etoffes(A, { k = 0.45, soie = true } = {}) {
  met(A, 'ballot', 0, 0, 0, 0.2, { l: 0.9 }); met(A, 'pile_tissus', -0.12, 0.47, 0, 0.3, { n: 5, soie }); met(A, 'rouleau_soie', 0.25, 0.46, 0.05, 1.3, { pan: 0.7 }); met(A, 'pile_tissus', k * 1.5, 0, 0.1, 0.5, { n: 7, soie });
  for (let i = 0; i < 4; i++) met(A, 'tapis_roule', -k * 1.45 + (i % 3) * 0.22, i > 2 ? 0.22 : 0, 0.1, 1.45, { l: A.r(1, 1.4), k: 0.11 }); met(A, 'tissu_jete', 0.15, 0, 0.55, 0.3, { soie, l: 1.1 }); met(A, 'coussin', 0.55, 0, 0.5);
}

/** Armes posées sans soin : boucliers appuyés, casques, carquois, sabres, une cotte. */
export function tas_armes(A, { n = 4, h = 0.45 } = {}) {
  met(A, 'ballot', 0, 0, 0, 0.1, { l: 0.9, h }); met(A, 'cotte', 0.05, h, 0.02, 0.3); met(A, 'casque', -0.32, h, 0.02);
  for (let i = 0; i < n; i++) { const a = -0.9 + (i / n) * 2.4, q = 0.42; met(A, 'bouclier', Math.sin(a) * q, 0.3, Math.cos(a) * q, a, { rx: 1.2 + A.r(-0.1, 0.1) }); }
  met(A, 'carquois', 0.6, 0, -0.15, null, { debout: true, rx: -0.15 }); met(A, 'carquois', -0.6, 0, 0.35); met(A, 'sabre', -0.4, 0.0, 0.75, 0.2); met(A, 'sabre', 0.2, h + 0.1, 0.1, 0.5, { rz: 0.12 }); met(A, 'casque', 0.62, 0, 0.55, null, { rz: 1.8 }); met(A, 'arc', 0.1, 0.02, 0.85); met(A, 'fleches', -0.75, 0, 0.7, null, { n: 7 });
}

/** Coussins entassés contre un bagage. */
export function tas_coussins(A, { n = 5, k = 0.35 } = {}) { for (let i = 0; i < n; i++) { const [x, z] = autour(A, i, n, k * 0.4, k); met(A, 'coussin', x, i > 2 ? 0.13 : 0, z, null, { couleur: A.parmi([...LAINES, ...SOIES]), l: A.r(0.95, 1.25) }); } }

/** Table basse servie : nappe, plateau, coupes, fruits, dattes, aiguière. h : hauteur du dessus. */
export function table_servie(A, { h = 0.3, l = 0.66, couleur = 0x5e2620 } = {}) {
  A.matiere(m.bois); for (const s of [-1, 1]) for (const t of [-1, 1]) A.boite(s * l * 0.38, 0, t * 0.17, 0.06, h - 0.03, 0.06, NOIR, { fil: 'y' }); A.boite(0, h - 0.035, 0, l, 0.035, 0.46, BOIS);
  couvrir(A, { l: l * 1.02, p: 0.47, h, retombe: 0.13, couleur, raies: 0x8a6a3a, soie: true }); const y = h + 0.016;
  met(A, 'plateau', 0.05, y, 0, 0.3, { k: 0.21 }); met(A, 'fruits', 0.0, y + 0.02, 0.04, null, { quoi: 'citron', n: 5, k: 0.08 }); met(A, 'grenade_ouverte', 0.14, y + 0.02, -0.04); met(A, 'coupe', -0.22, y, 0.1, null, { t: 0.85 }); met(A, 'coupe', -0.14, y, -0.13, null, { t: 0.8 }); met(A, 'aiguiere', -0.26, y, -0.08, null, { t: 0.85 }); met(A, 'coupe', 0.27, y + 0.045, 0.14, null, { t: 0.8, rz: 1.5 }); met(A, 'pain', 0.26, y, -0.12, null, { k: 0.075, entame: true });
}

/** Grand chandelier de cuivre comme on en faisait à Damas, à poser au sol ; cire coulée. La flamme part de h + bougie. */
export function grand_chandelier(A, { h = 0.8, bougie = 0.14, incline = 0 } = {}) {
  if (incline) A.poser(0, 0, 0, 0, 0, incline); const q = h / 0.8; A.matiere(m.metal).tour(0, 0, 0, [[0.18, 0], [0.185, 0.012], [0.16, 0.05], [0.125, 0.13], [0.118, 0.17], [0.145, 0.182], [0.148, 0.194], [0.05, 0.205], [0.032, 0.225], [0.026, 0.27], [0.026, 0.45 * q], [0.042, 0.47 * q], [0.046, 0.49 * q], [0.026, 0.52 * q], [0.024, h - 0.13], [0.03, h - 0.1], [0.075, h - 0.08], [0.078, h - 0.068], [0.044, h - 0.055], [0.04, h - 0.012], [0.046, h], [0.03, h]], A.finesse ? 20 : 32, (x, y) => (Math.abs(y - 0.09) < 0.012 || Math.abs(y - 0.15) < 0.01 ? ton(0x9a958a, 0.75) : ton(LAITON, 0.72 + 0.3 * lisse(0, h, y))));
  A.poser(0, h - 0.006, 0); O.bougie(A, { h: bougie, k: 0.026 }); A.fin(); if (incline) A.fin();
}

/** Lampe de mosquée pendue par trois chaînes : bas de la lampe à la hauteur h, accroche `long` mètres plus haut. */
export function lanterne(A, { h = 2.2, long = 0.8, t = 0.36, bleu = 0x274a74 } = {}) {
  A.poser(0, h, 0); O.lampe_mosquee(A, { h: t, bleu }); A.matiere(m.metal); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI2; A.tube([[Math.cos(a) * t * 0.33, t * 0.5, Math.sin(a) * t * 0.33, 0.004], [Math.cos(a) * 0.03, t + long * 0.35, Math.sin(a) * 0.03, 0.004], [0, t + long * 0.45, 0, 0.005]], 4, 0x4a4236); } A.tube([[0, t + long * 0.45, 0, 0.007], [0, long + t, 0, 0.007]], 4, CORDE); A.fin();
}

/** Perche de renfort plantée dans la tente, serrée de cordes ; crochets et hardes. */
export function perche(A, { h = 4.5, k = 0.065, penche = 0.02 } = {}) {
  A.matiere(m.bois_fonce).tube([[0, 0, 0, k * 1.15], [penche * h * 0.5, h * 0.5, 0.02, k], [penche * h, h, 0, k * 0.8]], 9, (x, y) => meler(NOIR, BOIS, 0.3 + 0.5 * lisse(0, 2, y)), { sub: 3 }); A.matiere(m.cuir);
  for (const y of [1.55, 1.6, 1.65, 2.45, 2.5, 2.55]) A.tour(penche * y, y, 0.01, [[k * 1.02, 0], [k * 1.35, 0.018], [k * 1.3, 0.034], [k * 1.02, 0.05]], 10, CORDE); A.matiere(m.pierre); for (let i = 0; i < 4; i++) { const a = i * 1.6; A.masse(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13, 0.08, 0.05, 0.07, 0x4a443c); }
}

/** Dormeur roulé dans son manteau près du feu : on devine l'épaule, la hanche, les bottes. */
export function dormeur(A, { couleur = A.parmi(LAINES), l = 1.6 } = {}) {
  const g = A.r(0, 20); A.matiere(m.laine).nappe(26, 14, (u, v) => { const s = u - 0.5, a = v * Math.PI, e = Math.max(0, 1 - Math.abs(2 * s) ** 5), k = (0.2 + 0.07 * Math.exp(-(((s + 0.25) / 0.13) ** 2)) + 0.05 * Math.exp(-(((s - 0.08) / 0.12) ** 2)) - 0.05 * lisse(0.2, 0.5, s)) * e; return [s * l, Math.sin(a) * k * 1.25 + 0.012 * Math.sin(s * 30 + a * 3 + g), Math.cos(a) * k * 1.35 + 0.05 * Math.sin(s * 5 + g)]; }, (x, y) => ton(couleur, 0.55 + 0.6 * lisse(0, 0.3, y)), { envers: true });
  met(A, 'botte', l * 0.5, 0.05, 0.02, 1.7, { rx: 1.4 }); met(A, 'botte', l * 0.47, 0.05, 0.16, 1.5, { rx: 1.4 }); A.matiere(m.poil).masse(-l * 0.5, 0.0, 0, 0.13, 0.12, 0.13, 0x3a2c20, { n: 12 }); met(A, 'sac', -l * 0.62, 0, 0.02, 0, { couche: true, t: 0.7 });
}

/** Échelle d'assaut, tombée ou dressée : montants le long de y. */
export function echelle(A, { h = 5, w = 0.55, casse = 2 } = {}) {
  A.matiere(m.bois); for (const s of [-1, 1]) A.tube([[s * w / 2, 0, 0, 0.045], [s * w / 2 + 0.03, h / 2, 0.02, 0.042], [s * w / 2, h, 0, 0.036]], 7, ton(0x5a4836, A.r(0.8, 1.1)), { sub: 2 }); const n = Math.floor(h / 0.36);
  for (let i = 1; i < n; i++) { if (i % 7 === casse) continue; const y = i * 0.36, d = A.r(-0.03, 0.03); A.tube([[-w * 0.56, y + d, 0, 0.022], [w * 0.56, y - d, 0, 0.022]], 6, 0x6a5640); }
}

/** Grande bannière jaune des sultans du Caire, déchirée, sur sa hampe. [H] pour la couleur, [P] pour celle-ci. */
export function banniere(A, { h = 5, l = 1.5, couleur = 0x8a6a24 } = {}) {
  A.matiere(m.bois).tube([[0, 0, 0, 0.035], [0.04, h * 0.5, 0, 0.032], [0, h, 0, 0.024]], 8, BOIS, { sub: 2 }); A.matiere(m.metal).tour(0, h, 0, [[0.03, 0], [0.06, 0.08], [0.02, 0.16], [0.045, 0.24], [0, 0.42]], 10, LAITON);
  A.matiere(m.satin).nappe(30, 26, (u, v) => { const bas = 1.9 + 0.35 * Math.sin(u * 9) + 0.5 * Math.max(0, Math.sin(u * 23 + 1)), q = u * l; return [0.03 + q * (1 - 0.22 * v), h - 0.12 - v * bas - 0.16 * u * u - 0.05 * Math.sin(v * 7 + u * 4), 0.16 * u * Math.sin(u * 7 + v * 3.2) + 0.05 * Math.sin(v * 11 + u * 9)]; }, (x, y, z, u, v) => ton(Math.abs(v - 0.3) < 0.05 ? 0x5a231b : couleur, 0.6 + 0.45 * Math.abs(Math.sin(u * 8 + v * 3))), { envers: true });
}
