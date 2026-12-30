/**
 * Les formes des objets vifs, et ce que chacun pèse. Elles sortent du même établi que le décor : on ne doit pas voir la couture.
 * Une forme = { bati(A), corps?, … }. `corps` : fiche du solveur (solveur.js). Sans `corps`, c'est une pièce mue à la main (battant, couvercle…).
 *   sorte  'fruit' | 'panier' | 'jarre' | 'siege' | 'metal' | 'bois' | 'mou'
 *   vide    forme prise une fois renversé                               fruit  ce qui en roule, et combien
 *   casse   vitesse du choc qui le brise (m/s)                          prise  comment la main le tient
 */
import { Etabli, MAT as m } from '../../monde/decors/etabli.js';
import { OBJETS } from '../../monde/decors/catalogue.js';
import { fiche } from './solveur.js';

const TAU = Math.PI * 2, BOIS = 0x6a4a30;
const objet = (nom, o) => (A) => OBJETS[nom](A, o ?? {});
/** Un panier plein : l'alfa, puis les fruits à ras bord, serrés comme on les range. */
const garni = (k, h, r, couleurs, n) => (A) => {
  OBJETS.couffin(A, { k, h }); A.matiere(m.cuir);
  for (let e = 0, i = 0; i < n; e++) { const l = e ? Math.round(n * 0.32) : Math.round(n * 0.68), q = e ? k * 0.38 : k * 0.72; for (let j = 0; j < l && i < n; j++, i++) { const a = (j / l) * TAU + e, d = j % 3 ? q : q * 0.45; A.masse(Math.cos(a) * d, h - r * 0.5 + e * r * 1.15 + (j % 3 ? 0 : r * 0.3), Math.sin(a) * d, r, r * 0.95, r, couleurs[i % couleurs.length], { n: 9, bosse: 0.05 }); } }
};
const boule = (r, couleur, bosse = 0.05) => (A) => A.matiere(m.cuir).masse(0, r, 0, r, r * 0.95, r, couleur, { n: 11, bosse });
/** Un éclat de jarre, bombé comme la panse dont il vient. */
const eclat = (l, p, couleur, g) => (A) => {
  A.matiere(m.terre); const b = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * TAU, q = 0.62 + 0.38 * Math.abs(Math.sin(i * 2.3 + g)); return [Math.cos(a) * l * q, Math.sin(a) * p * q]; });
  for (const s of [0, 1]) A.nappe(6, 2, (u, v) => { const c = b[Math.round(u * 6) % 6]; return [c[0] * v, 0.05 - 2.2 * (c[0] * v) ** 2 - s * 0.014, c[1] * v]; }, s ? 0x5a3a28 : couleur, { envers: !s });
};
const planches = (A, l, h, couleur, clous = true) => {
  A.matiere(m.bois); for (let i = 0; i < 3; i++) A.boite((i + 0.5) * (l / 3), 0, 0, l / 3 - 0.006, h, 0.035, couleur, { fil: 'y', k: 0.008 }); for (const q of [0.16, 0.76]) A.boite(l * 0.5, h * q, 0.026, l * 0.94, 0.09, 0.03, couleur, { k: 0.008 });
  if (clous) { A.matiere(m.metal); for (const q of [0.16, 0.76]) for (let i = 0; i < 4; i++) A.masse(l * (0.14 + 0.24 * i), h * q + 0.045, 0.044, 0.012, 0.012, 0.008, 0x2a2522, { n: 6, bosse: 0 }); }
};

const PANIER = { masse: 1.6, h: 0.27, c: 0.11, v: 0.24, r: [0.17, 0.25, 0.25], frotte: 0.5, rebond: 0.15, roule: 1.6 }, FRUIT = { masse: 0.25, rebond: 0.32, frotte: 0.35, roule: 0.55, elan: 1.25 };
const jarre = (h, k = 1) => ({ masse: 5 * k, h, c: h * 0.46, v: h * 0.56, r: [h * 0.15, h * 0.3, h * 0.17], frotte: 0.5, rebond: 0.12, roule: 0.7, elan: 0.95 });

export const FORMES = {
  // ——— Ce qui roule ———
  orange: { sorte: 'fruit', bati: boule(0.045, 0xb0651f), corps: { ...FRUIT, boule: 0.045 }, prise: 'coupe' },
  grenade: { sorte: 'fruit', bati: (A) => { boule(0.05, 0x7c2c22, 0.08)(A); A.tour(0, 0.093, 0, [[0.014, 0], [0.012, 0.012], [0.02, 0.024]], 8, 0x6a3a26); }, corps: { ...FRUIT, boule: 0.05 } },
  oignon: { sorte: 'fruit', bati: (A) => { boule(0.04, 0x9a6238, 0.05)(A); A.tour(0, 0.07, 0, [[0.012, 0], [0.004, 0.026], [0.007, 0.04]], 6, 0x8a7048); }, corps: { ...FRUIT, boule: 0.04, roule: 0.9 } },
  melon: { sorte: 'fruit', bati: (A) => A.matiere(m.cuir).nappe(18, 9, (u, v) => { const a = -u * TAU, t = (v - 0.5) * Math.PI, c = Math.cos(t) * 0.125 * (1 + 0.03 * Math.cos(a * 10)); return [Math.cos(a) * c, 0.115 + Math.sin(t) * 0.115, Math.sin(a) * c]; }, 0x8a8a44), corps: { ...FRUIT, masse: 1.8, boule: 0.115, rebond: 0.15, roule: 0.5, elan: 1.05 } },
  balle: { sorte: 'fruit', bati: (A) => { A.matiere(m.laine).masse(0, 0.11, 0, 0.11, 0.106, 0.11, 0x8a6a48, { n: 14, bosse: 0.1 }); A.matiere(m.cuir); for (const a of [0, 1.1, 2.2]) A.tube(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * TAU; return [Math.sin(t) * 0.112 * Math.cos(a), 0.11 + Math.cos(t) * 0.108, Math.sin(t) * 0.112 * Math.sin(a), 0.006]; }), 4, 0x4a3a28); }, corps: { ...FRUIT, boule: 0.108, rebond: 0.55, roule: 0.35, elan: 1.5 } },
  pelote: { sorte: 'fruit', bati: (A) => { A.matiere(m.laine).masse(0, 0.07, 0, 0.07, 0.066, 0.07, 0x5f2a24, { n: 12, bosse: 0.06 }); for (const a of [0.3, 1.2, 2.3]) A.tube(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * TAU; return [Math.sin(t) * 0.071 * Math.cos(a), 0.07 + Math.cos(t) * 0.068, Math.sin(t) * 0.071 * Math.sin(a), 0.006]; }), 4, 0x7a3a30); }, corps: { ...FRUIT, boule: 0.068, rebond: 0.1, roule: 0.8 } },
  // ——— Paniers ———
  panier_vide: { sorte: 'panier', bati: objet('couffin', { k: 0.24, h: 0.27 }), corps: { ...PANIER, masse: 0.9 }, deux: true },
  panier_oranges: { sorte: 'panier', vide: 'panier_vide', fruit: ['orange', 9], bati: garni(0.24, 0.27, 0.045, [0xb0651f, 0xa85c1c, 0xb87028], 19), corps: { ...PANIER, masse: 2.6, c: 0.14 } },
  panier_grenades: { sorte: 'panier', vide: 'panier_vide', fruit: ['grenade', 7], bati: garni(0.24, 0.27, 0.05, [0x7c2c22, 0x8a3a28, 0x6e2820], 16), corps: { ...PANIER, masse: 2.8, c: 0.14 } },
  panier_oignons: { sorte: 'panier', vide: 'panier_vide', fruit: ['oignon', 9], bati: garni(0.24, 0.27, 0.04, [0x9a6238, 0x8a5430, 0xa87448], 22), corps: { ...PANIER, masse: 2.4, c: 0.14 } },
  panier_laine: { sorte: 'panier', vide: 'panier_vide', fruit: ['pelote', 5], bati: garni(0.24, 0.27, 0.068, [0x5f2a24, 0x2f3b54, 0x8a6a34, 0xa89a80], 10), corps: { ...PANIER, masse: 1.3, c: 0.14 } },
  cage: { sorte: 'bois', bati: objet('cage', { k: 0.21, h: 0.42 }), corps: { masse: 1, h: 0.42, c: 0.16, v: 0.2, r: [0.21, 0.21, 0.1], rebond: 0.3, roule: 1 }, deux: true },
  // ——— Terre cuite ———
  jarre: { sorte: 'jarre', casse: 3.1, eau: true, bati: objet('grande_jarre', { h: 0.62, couvercle: false, forme: 0, couleur: 0x8a5a3c }), corps: jarre(0.62), deux: true },
  jarre_fine: { sorte: 'jarre', casse: 2.9, eau: true, bati: objet('grande_jarre', { h: 0.7, couvercle: false, forme: 1, couleur: 0x9a6e4c }), corps: { ...jarre(0.7, 0.9), r: [0.08, 0.19, 0.1] }, deux: true },
  cruche: { sorte: 'jarre', casse: 2.6, eau: true, bati: objet('cruche_haute'), corps: { ...jarre(0.36, 0.35), r: [0.07, 0.12, 0.05] } },
  col: { sorte: 'eclat', bati: (A) => A.matiere(m.terre).tour(0, 0, 0, [[0.15, 0], [0.1, 0.08], [0.085, 0.12], [0.11, 0.17], [0.09, 0.165], [0.07, 0.11], [0.13, 0.01]], 18, 0x8a5a3c, { relief: (a, v) => 1 + (v < 0.2 ? 0.14 * Math.sin(a * 3) + 0.08 * Math.sin(a * 7) : 0) }), corps: { masse: 0.9, h: 0.17, c: 0.08, v: 0.05, r: [0.14, 0.13, 0.11], roule: 1.4 } },
  eclat_a: { sorte: 'eclat', bati: eclat(0.13, 0.1, 0x8a5a3c, 0), corps: { masse: 0.4, h: 0.06, c: 0.03, v: 0.03, r: [0.1, 0.1, 0.04], rebond: 0.3, roule: 5 } },
  eclat_b: { sorte: 'eclat', bati: eclat(0.09, 0.075, 0x946444, 1.7), corps: { masse: 0.3, h: 0.05, c: 0.025, v: 0.025, r: [0.075, 0.075, 0.03], rebond: 0.35, roule: 5 } },
  // ——— Bois et métal ———
  tabouret: { sorte: 'siege', bati: objet('tabouret'), corps: { masse: 2.6, h: 0.34, c: 0.2, v: 0.32, r: [0.17, 0.2, 0.2], frotte: 0.42, rebond: 0.2, roule: 3.5, elan: 0.95 }, assise: 0.34, deux: true },
  seau: { sorte: 'bois', vide: 'seau_vide', eau: true, bati: objet('seau', { plein: 'eau' }), corps: { masse: 3, h: 0.34, c: 0.15, v: 0.3, r: [0.13, 0.16, 0.17], roule: 1 }, deux: true },
  seau_vide: { sorte: 'bois', bati: objet('seau'), corps: { masse: 1.2, h: 0.34, c: 0.15, v: 0.3, r: [0.13, 0.16, 0.17], roule: 0.9 }, deux: true },
  marmite: { sorte: 'metal', bati: objet('marmite'), corps: { masse: 2.4, h: 0.26, c: 0.12, v: 0.12, r: [0.13, 0.19, 0.16], rebond: 0.4, roule: 0.8 }, deux: true },
  plateau: { plat: true, sorte: 'metal', bati: (A) => A.matiere(m.metal).tour(0, 0, 0, [[0.05, 0.004], [0.2, 0], [0.24, 0.022], [0.246, 0.028], [0.236, 0.026], [0.198, 0.008], [0, 0.01]], 26, 0x8a6434), corps: { masse: 0.9, h: 0.03, c: 0.014, v: 0.02, r: [0.2, 0.24, 0.24], rebond: 0.45, frotte: 0.3, roule: 0.35 } },
  buche: { plat: true, sorte: 'bois', bati: (A) => { A.poser(0, 0, 0); A.matiere(m.bois).tour(0, 0, 0, [[0, 0], [0.052, 0.002], [0.056, 0.2], [0.05, 0.398], [0, 0.4]], 9, 0x5e4430, { fil: true, relief: (a) => 1 + 0.12 * Math.sin(a * 3 + 1) }); A.fin(); }, corps: { masse: 1, h: 0.4, c: 0.2, v: 0.2, r: [0.052, 0.056, 0.05], roule: 2.4, rebond: 0.2 } },
  coussin: { plat: true, sorte: 'mou', bati: objet('coussin'), corps: { masse: 0.6, h: 0.14, c: 0.06, v: 0.07, r: [0.2, 0.24, 0.18], rebond: 0.02, frotte: 0.8, roule: 6 }, deux: true },
  // ——— Pièces mues à la main ———
  couvercle: { bati: (A) => { A.matiere(m.bois).tour(0, 0, 0, [[0, 0], [0.17, 0], [0.175, 0.012], [0.17, 0.026], [0, 0.03]], 18, BOIS); A.boite(0, 0.028, 0, 0.13, 0.03, 0.032, 0x553b26); } },
  grande_jarre: { bati: (A) => { OBJETS.grande_jarre(A, { h: 0.86, couvercle: false, forme: 2, couleur: 0x7e553c }); A.matiere(m.cuir); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.17 * Math.sqrt((i + 0.5) / 26); A.masse(Math.cos(a) * q, 0.74 + 0.02 * Math.sin(i), Math.sin(a) * q, 0.017, 0.014, 0.014, i % 3 ? 0x3c4022 : 0x2a2420, { n: 6, bosse: 0.05 }); } } },
  coffre: { bati: (A) => { const c = 0x4e3422; A.matiere(m.bois); A.boite(0, 0.03, 0.215, 0.86, 0.36, 0.03, c); A.boite(0, 0.03, -0.215, 0.86, 0.36, 0.03, c); for (const s of [-1, 1]) A.boite(s * 0.415, 0.03, 0, 0.03, 0.36, 0.42, c, { fil: 'z' }); A.boite(0, 0.03, 0, 0.82, 0.03, 0.4, 0x38271a); A.matiere(m.metal); for (const s of [-1, 1]) A.boite(s * 0.3, 0.02, 0.233, 0.05, 0.38, 0.008, 0x3a332c); A.boite(0, 0.27, 0.236, 0.1, 0.11, 0.012, 0x7a5c30); OBJETS.tissu_jete && (A.poser(-0.14, 0.2, 0), OBJETS.pile_tissus(A, { n: 3, t: 0.7 }), A.fin()); } },
  coffre_couvercle: { bati: (A) => { A.matiere(m.bois).nappe(10, 8, (u, v) => { const a = Math.PI * v; return [(u - 0.5) * 0.88, 0.02 + 0.09 * Math.sin(a), 0.23 + 0.23 * Math.cos(a)]; }, 0x543825, { envers: true }); A.boite(0, 0, 0.23, 0.88, 0.03, 0.46, 0x3e2a1c); A.matiere(m.metal); for (const s of [-1, 1]) A.nappe(1, 8, (u, v) => { const a = Math.PI * v; return [s * 0.3 + (u - 0.5) * 0.05, 0.025 + 0.092 * Math.sin(a), 0.23 + 0.236 * Math.cos(a)]; }, 0x3a332c, { envers: true }); } },
  cadre: { bati: (A) => { A.matiere(m.laine).nappe(1, 1, (u, v) => [(u - 0.5) * 0.96, v * 1.05, 0.012], 0x0b0908); A.matiere(m.bois); for (const [y, h] of [[-0.09, 0.1], [1.05, 0.11]]) A.boite(0, y, 0.05, 1.18, h, 0.12, BOIS, { k: 0.02 }); for (const s of [-1, 1]) A.boite(s * 0.51, 0, 0.045, 0.07, 1.06, 0.09, BOIS, { fil: 'y' }); A.matiere(m.terre).tour(-0.2, 0.01, 0.06, [[0.05, 0], [0.075, 0.09], [0.06, 0.11], [0.05, 0.02]], 12, 0x8a5236); A.matiere(m.poil); for (let i = 0; i < 16; i++) { const a = i * 2.4; A.tube([[-0.2, 0.09, 0.06, 0.004], [-0.2 + Math.cos(a) * 0.05, 0.17, 0.06 + Math.sin(a) * 0.03, 0.004], [-0.2 + Math.cos(a) * 0.1, 0.2 + 0.03 * Math.sin(i), 0.06 + Math.sin(a) * 0.05, 0.006]], 4, 0x4a5a30); } } },
  battant: { bati: (A) => planches(A, 0.48, 1.03, 0x47595a) },
  heurtoir: { bati: (A) => { A.matiere(m.metal).tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * TAU; return [Math.sin(a) * 0.062, -0.066 + Math.cos(a) * 0.066, 0.012 + 0.012 * (1 - Math.cos(a)), 0.0095]; }), 7, 0x6a5130); A.masse(0, -0.132, 0.036, 0.021, 0.021, 0.018, 0x7a5e38, { n: 8, bosse: 0 }); } },
  platine: { bati: (A) => A.matiere(m.metal).tour(0, 0, 0, [[0, 0], [0.04, 0.002], [0.034, 0.012], [0.012, 0.022], [0, 0.024]], 14, 0x3a3029) },
  tour_bati: { bati: (A) => { A.matiere(m.bois); for (const [x, z] of [[-0.36, -0.3], [0.36, -0.3], [-0.36, 0.3], [0.36, 0.3]]) A.boite(x, 0, z, 0.06, 0.56, 0.06, BOIS, { fil: 'y' }); for (const z of [-0.3, 0.3]) A.boite(0, 0.5, z, 0.8, 0.06, 0.07, 0x5e4230); for (const x of [-0.36, 0.36]) A.boite(x, 0.5, 0, 0.07, 0.06, 0.62, 0x5e4230, { fil: 'z' }); A.boite(0, 0.55, 0.36, 0.84, 0.035, 0.2, 0x6e5238); A.matiere(m.sable_humide).masse(0.26, 0.6, 0.36, 0.09, 0.06, 0.07, 0x6e5a48, { plat: 0.6 }); } },
  tour_plateau: { bati: (A) => { A.matiere(m.bois).tour(0, 0, 0, [[0, 0.03], [0.32, 0.03], [0.33, 0.055], [0.32, 0.085], [0.04, 0.09], [0.038, 0.6], [0.17, 0.62], [0.175, 0.645], [0, 0.65]], 24, BOIS); A.matiere(m.sable_humide).tour(0.004, 0.65, 0, [[0.075, 0], [0.1, 0.05], [0.092, 0.12], [0.07, 0.17], [0.085, 0.2], [0.072, 0.195], [0.056, 0.16], [0.06, 0.03], [0, 0.02]], 22, 0x745c48, { relief: (a, v) => 1 + 0.035 * Math.sin(a + v * 7) }); A.matiere(m.bois).boite(0.27, 0.085, 0, 0.05, 0.02, 0.1, 0x8a6a48); } },
  meule_bas: { bati: (A) => { A.matiere(m.pierre_taillee).tour(0, 0, 0, [[0.26, 0], [0.27, 0.03], [0.26, 0.085], [0, 0.09]], 24, 0x5c564c); A.matiere(m.sable).tour(0, 0, 0, [[0.4, 0], [0.34, 0.02], [0.27, 0.026]], 20, 0x9a8a6a, { relief: (a) => 1 + 0.08 * Math.sin(a * 5) }); } },
  meule_haut: { bati: (A) => { A.matiere(m.pierre_taillee).tour(0, 0.09, 0, [[0.24, 0], [0.247, 0.02], [0.245, 0.07], [0.23, 0.085], [0.05, 0.088], [0.04, 0.03]], 24, 0x6e675c, { relief: (a) => 1 + 0.02 * Math.sin(a * 3) }); A.matiere(m.bois).tube([[0.18, 0.16, 0, 0.014], [0.18, 0.34, 0, 0.017]], 7, BOIS); } },
  brasero: { bati: (A) => { A.matiere(m.terre).tour(0, 0, 0, [[0.14, 0], [0.12, 0.03], [0.1, 0.12], [0.21, 0.2], [0.23, 0.28], [0.21, 0.285], [0.18, 0.21], [0, 0.17]], 22, 0x6e4632, { sub: 2 }); A.matiere(m.sable); for (let i = 0; i < 24; i++) { const a = i * 2.4, q = 0.17 * Math.sqrt((i + 0.5) / 24); A.masse(Math.cos(a) * q, 0.225 + 0.02 * Math.sin(i * 1.7), Math.sin(a) * q, 0.034, 0.026, 0.03, i % 4 ? 0x15110e : 0x5c5650, { n: 6, bosse: 0.2 }); } } },
  lampe: { bati: objet('lampe_huile') },
  rebord: { bati: (A) => { A.matiere(m.bois).boite(0, -0.03, 0.09, 0.3, 0.03, 0.18, BOIS); A.boite(0, -0.13, 0.03, 0.04, 0.11, 0.05, 0x553b26, { fil: 'y' }); } },
  charrette: { bati: objet('charrette', { brisee: false }) },
  // ——— Ce qui pend : l'origine est au crochet ———
  aulx: { bati: (A) => { A.matiere(m.cuir).tube([[0, 0, 0, 0.004], [0, -0.3, 0, 0.004], [0, -0.78, 0, 0.007]], 4, 0x7a6a4c); A.matiere(m.laine); for (let i = 0; i < 15; i++) { const y = -0.3 - i * 0.032, a = i * 2.2; A.masse(Math.cos(a) * 0.045, y, Math.sin(a) * 0.045, 0.029, 0.026, 0.029, i % 4 ? 0xb8ab96 : 0xa08a90, { n: 7, bosse: 0.12 }); } } },
  piments: { bati: (A) => { A.matiere(m.cuir).tube([[0, 0, 0, 0.004], [0, -0.75, 0, 0.005]], 4, 0x7a6a4c); for (let i = 0; i < 30; i++) { const y = -0.26 - i * 0.017, a = i * 2.4, x = Math.cos(a), z = Math.sin(a); A.tube([[x * 0.01, y, z * 0.01, 0.005], [x * 0.045, y - 0.025, z * 0.045, 0.011], [x * 0.062, y - 0.085, z * 0.062, 0.003]], 5, i % 3 ? 0x6e1c14 : 0x86301a); } } },
  lanterne: { bati: (A) => { A.matiere(m.metal).tube([[0, 0, 0, 0.004], [0, -0.28, 0, 0.004]], 4, 0x4a3a26); A.poser(0, -0.62, 0); A.tour(0, 0, 0, [[0.02, 0], [0.1, 0.015], [0.105, 0.035]], 8, 0x7a5a30); A.tour(0, 0.24, 0, [[0.108, 0], [0.08, 0.05], [0.03, 0.1], [0.012, 0.115]], 8, 0x7a5a30); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; A.tube([[Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1, 0.006], [Math.cos(a) * 0.103, 0.245, Math.sin(a) * 0.103, 0.006]], 4, 0x6a4c28); } A.matiere(m.oeil).tour(0, 0.03, 0, [[0.092, 0], [0.095, 0.21]], 8, 0x8a7448); A.fin(); } },
  calebasse: { bati: (A) => { A.matiere(m.cuir).tube([[0, 0, 0, 0.004], [0, -0.42, 0, 0.005]], 4, 0x7a6a4c); A.tour(0, -0.72, 0, [[0, 0], [0.07, 0.015], [0.1, 0.09], [0.07, 0.17], [0.04, 0.22], [0.045, 0.26], [0.02, 0.31], [0, 0.315]], 16, 0x8a6430, { sub: 2 }); } },
  portant: { bati: (A) => { A.matiere(m.bois); for (const s of [-1, 1]) { A.tube([[s * 0.95, 0, 0, 0.034], [s * 0.96, 1, 0.01, 0.03], [s * 0.94, 2.08, 0, 0.026]], 7, 0x5a4632); A.tube([[s * 0.95, 0.02, 0.24, 0.02], [s * 0.95, 0.55, 0, 0.018], [s * 0.95, 0.02, -0.24, 0.02]], 5, 0x5a4632); } A.tube([[-1.08, 2.02, 0, 0.022], [0, 2.0, 0, 0.022], [1.08, 2.03, 0, 0.02]], 7, 0x6a5238); A.matiere(m.cuir); for (const s of [-1, 1]) for (const d of [-0.012, 0.012]) A.tour(s * 0.95, 2.0 + d, 0, [[0.03, 0], [0.036, 0.008], [0.03, 0.016]], 8, 0x7a6a4c); } },
};

/** Fabrique toutes les géométries, l'origine au centre de gravité pour celles qui tombent. */
export function fabriquer() {
  const l = {}; let g = 40;
  for (const nom in FORMES) {
    const F = FORMES[nom], A = new Etabli({ finesse: 1, graine: ++g }); A.salir(0.16, 0, 0); F.bati(A); const geo = A.geometrie(); if (F.corps) { F.corps = fiche(F.corps); if (!F.corps.boule) mesurer(F, geo); geo.translate(0, -(F.corps.boule ?? F.corps.c), 0); }
    geo.computeBoundingSphere(); l[nom] = geo;
  }
  return l;
}
/** Les modèles scannés ont leur taille à eux : la fiche se règle sur ce qui est vraiment affiché. */
function mesurer(F, geo) {
  if (!['siege', 'metal', 'mou'].includes(F.sorte) && !F.eau) return; geo.computeBoundingBox(); const b = geo.boundingBox, h = b.max.y, k = h / F.corps.h; if (!(h > 0.02) || Math.abs(k - 1) < 0.04) return;
  const large = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, r = Math.max(...F.corps.r), q = F.sorte === 'jarre' ? k : Math.min(large / r, 1.6); F.corps = fiche({ ...F.corps, h, c: F.corps.c * k, v: F.corps.v * k, r: F.corps.r.map((x) => x * q) }); if (F.assise) F.assise = h;
}
