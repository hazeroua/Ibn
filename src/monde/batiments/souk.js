// Souk couvert : axe x = 30, de z = 24 à z = 88, échoppes de 4 m de part et d'autre, voûtes et lattis alternés.
import { C, de, ton } from './outils.js';
import * as E from './elements.js';

const X0 = 22.8, X1 = 37.2, Z0 = 24, TRAVEES = 16, PAS = 4, H = 5.6;
const OUVERT = { O: [3, 11], E: [5, 14] }; // travées remplacées par une rue
export const GENRES_O = ['epices', 'tissus', 'lanternes', null, 'poteries', 'cuivres', 'epices', 'tapis', 'olives', 'dattes', 'figues', null, 'babouches', 'tissus', 'poteries', 'paniers'];
export const GENRES_E = ['poteries', 'tissus', 'epices', 'cuivres', 'babouches', null, 'olives', 'epices', 'lanternes', 'tissus', 'paniers', 'tapis', 'cuivres', 'dattes', null, 'epices'];
const POUDRES = [0xcea26f, 0xac695d, 0xdcc177, 0x836547, 0x798347, 0xbe8467, 0x594030, 0xe6d6a8, 0x84594a];

export function souk(B, sol, r) {
  B.ici(30, 55).pose(0, sol, 0);
  for (let i = 0; i < TRAVEES; i++) {
    const z = Z0 + (i + 0.5) * PAS; B.ici(30, z);
    for (const cote of ['O', 'E']) {
      if (OUVERT[cote].includes(i)) { passage(B, cote, z); continue; }
      const genre = (cote === 'O' ? GENRES_O : GENRES_E)[i];
      B.pose(cote === 'O' ? 27 : 33, 0, z, cote === 'O' ? Math.PI / 2 : -Math.PI / 2);
      echoppe(B, genre, r, i + (cote === 'E' ? 20 : 0));
      B.fin();
    }
  }
  toiture(B, r);
  // Porches aux deux bouts
  for (const [z, a] of [[Z0, Math.PI], [Z0 + TRAVEES * PAS, 0]]) {
    B.ici(30, z + (z > 60 ? -1 : 1)).pose(30, 0, z, a);
    B.g.murArc({ l: 14.4, h: 7.8, e: 0.9, ouv: 5.4, hn: 3.2, n: 10, coul: ton(C.sable, 0.75), haut: C.chaux, cotes: true });
    for (const s of [-1, 1]) B.solide(s * 4.95, 0, 0, 4.5, 7.8, 0.9); B.solide(0, 6, 0, 5.4, 1.8, 0.9);
    B.pose(0, 0, 0.46);
    E.bandeau(B.d, { hn: 3.2, R: 2.7, S: 3.4, z: 0, blocs: 11, coul: k => (k % 2 ? ton(C.brique, 0.95) : C.chaux) });
    E.zellige(B, -3.6, 3.6, 7, 0.02, 0.5, {}); E.lanterne(B, -3.6, 2.6, 0.5); E.lanterne(B, 3.6, 2.6, 0.5);
    E.merlons(B, -7.2, 7.2, 7.8, -0.45, 0.5, C.chaux, { l: 0.6, h: 0.5, vide: 0.5 });
    B.fin().fin();
  }
  // Mobilier volant : ballots, bancs de bois, paniers débordant dans l'allée
  for (const [x, z, k] of [[27.7, 31, 0], [32.4, 42.6, 1], [27.6, 57, 2], [32.3, 62.2, 0], [32.4, 74.4, 1], [27.7, 78.5, 2]]) {
    B.ici(x, z);
    if (k === 0) { for (let i = 0; i < 3; i++) E.sac(B, x + (i % 2) * 0.35, 0, z + i * 0.55, 1.05, r.parmi(POUDRES)); } else if (k === 1) { E.caisse(B, x, 0, z, 0.6, 0.5, 0.8, C.boisClair, 0.2); E.caisse(B, x + 0.05, 0.5, z, 0.5, 0.35, 0.6, C.bois, -0.3); } else for (let i = 0; i < 3; i++) E.panier(B, x, 0, z + i * 0.62, 0.3, 0.36, C.paille, r.parmi(POUDRES));
    B.solide(x, 0, z + 0.4, 0.6, 0.7, 1.4);
  }
  B.fin();
}

/** Arc ouvert vers une rue latérale. */
function passage(B, cote, z) {
  const x = cote === 'O' ? (X0 + 27) / 2 : (X1 + 33) / 2, l = 4.2;
  B.pose(x, 0, z, Math.PI / 2);
  B.g.murArc({ l: 4, h: H, e: l, ouv: 3.4, hn: 2.7, coul: ton(C.sable, 0.7), haut: C.chaux, cotes: true });
  for (const s of [-1, 1]) B.solide(s * 1.85, 0, 0, 0.3, H, l); B.solide(0, 4.6, 0, 3.4, 1, l);
  B.fin();
}

/** Échoppe : niche de 4 × 4,2 m ouverte sur l'allée (+z local), comptoir maçonné, marchandises. */
function echoppe(B, genre, r, i) {
  const p = 4.2, g = B.g, mur = [C.chaux, C.sable, 0xe6c79a, 0xd1a171][i % 4], fond = ton([C.bleu, C.terre, C.safran, C.vertPorte, C.grenat][i % 5], 0.42);
  g.boite(0, 0, -p + 0.15, 4, H, 0.3, ton(mur, 0.8), { haut: mur }); B.solide(0, 0, -p + 0.6, 4, H, 1.2);
  B.d.quad([-1.8, 0.8, -p + 0.32], [1.8, 0.8, -p + 0.32], [1.8, 3.2, -p + 0.32], [-1.8, 3.2, -p + 0.32], fond);
  for (const s of [-1, 1]) { g.boite(s * 1.9, 0, -p / 2, 0.2, H, p, ton(mur, 0.7), { haut: mur, faces: s > 0 ? 'OSH' : 'ESH' }); B.solide(s * 1.9, 0, -p / 2, 0.2, H, p); }
  g.boite(0, 3.3, -p / 2 - 0.2, 3.8, H - 3.3, p - 0.5, ton(mur, 0.72), { haut: mur, faces: 'SHB' }); B.solide(0, 3.3, -p / 2, 4, H - 3.3, p);
  // Comptoir : le devant est à 1,2 m du bord pour laisser l'allée respirer
  g.boite(0, 0, -0.75, 3.7, 0.72, 1.3, ton(C.terre, 0.6), { haut: ton(C.pierreClaire, 0.95), dessus: C.boisClair });
  if (genre !== 'figues') B.solide(0, 0, -0.75, 3.7, 0.72, 1.3); else { B.solide(0.25, 0, -0.75, 3.2, 0.72, 1.3); }
  E.zellige(B, -1.85, 1.85, 0.2, -0.09, 0.34, { fond: C.chaux, tons: [[C.turquoise, C.bleu], [C.terre, C.safran], [C.vertPorte, C.chaux]][i % 3] });
  const c = [C.grenat, C.bleu, C.vertPorte, C.terre, C.indigo][i % 5];
  E.auvent(B, 0, 3.3, 3.7, 0.95, c, i % 2 ? C.blanc : C.sable, r);
  if (i % 2) E.lanterne(B, 1.75, 2.4, 0.3);
  B.pose(0, 0.72, -0.75); MARCHANDISES[genre]?.(B, r); B.fin();
  B.pose(0, 0, -p + 0.33); etageres(B, genre, r, i); B.fin();
}

/** Tirage propre aux petites choses : le hasard commun `r` garde la même suite, le reste du souk ne bouge pas. */
const des = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** Poteries d'étagère : [rayon, hauteur, clarté] du pied au bord ; le dernier point rentre dans l'ombre du col. */
const FORMES = {
  jarre: [[0.07, 0, 0.55], [0.135, 0.09, 0.85], [0.155, 0.2, 1], [0.11, 0.31, 1.08], [0.06, 0.36, 0.9], [0.088, 0.41, 1.2], [0.045, 0.395, 0.25]],
  cruche: [[0.06, 0, 0.55], [0.105, 0.09, 0.85], [0.108, 0.2, 1], [0.055, 0.34, 1.05], [0.046, 0.43, 0.95], [0.072, 0.48, 1.2], [0.035, 0.465, 0.25]],
  bol: [[0.055, 0, 0.5], [0.06, 0.025, 0.7], [0.125, 0.085, 1], [0.15, 0.14, 1.2], [0.125, 0.13, 0.6], [0, 0.05, 0.4]],
  couvert: [[0.09, 0, 0.55], [0.125, 0.06, 0.85], [0.128, 0.21, 1], [0.1, 0.262, 0.8], [0.112, 0.275, 1.15], [0.03, 0.335, 1.1], [0.03, 0.365, 1.25], [0, 0.375, 1.2]],
  flacon: [[0.05, 0, 0.55], [0.082, 0.06, 0.95], [0.074, 0.14, 1.05], [0.028, 0.2, 0.95], [0.026, 0.3, 1], [0.043, 0.325, 1.2], [0.018, 0.315, 0.3]],
  albarelle: [[0.078, 0, 0.55], [0.086, 0.03, 0.95], [0.062, 0.15, 1], [0.084, 0.28, 1.05], [0.058, 0.315, 0.9], [0.072, 0.345, 1.2], [0.04, 0.335, 0.25]],
};
const TERRES = [C.terre, 0x9a6242, C.sable, 0xb98a5e, 0x6f8a72, 0x4f7f86, 0xcdbf9f, 0x7d4a33, 0x5f7a50], METAUX = [C.cuivre, C.laiton, 0x9a5f3a, 0xb99a5a];
const RANGS = { poteries: ['bol', 'jarre', 'cruche', 'bol', 'couvert'], epices: ['albarelle', 'couvert', 'albarelle', 'jarre', 'flacon'], cuivres: ['cruche', 'couvert', 'bol', 'jarre'], lanternes: ['couvert', 'cruche', 'flacon'] };

/** Trois planches au fond de l'échoppe : rien d'aligné, des trous, des tailles et des formes mêlées. */
function etageres(B, genre, r, i) {
  const metal = genre === 'cuivres' || genre === 'lanternes', formes = RANGS[genre] ?? RANGS.epices;
  [1.2, 1.9, 2.6].forEach((y, j) => {
    B.d.boite(0, y, 0.16, 3.5, 0.05, 0.32, C.boisClair, { faces: 'SH', plein: true });
    for (let k = 0; k < 8; k++) {
      const n = i * 53 + j * 11 + k, u = des(n), v = des(n + 0.37), w = des(n + 0.71), x = -1.55 + k * 0.44 + (u - 0.5) * 0.15, t = r.parmi(E.COULEURS_TISSUS);
      if (genre === 'tissus' || genre === 'tapis') { // une pile de pièces pliées, jamais tout à fait d'équerre
        const haut = r.entre(0.25, 0.5), plis = Math.max(2, Math.round(haut / 0.085));
        for (let p = 0; p < plis; p++) { const q = des(n + p * 0.13); B.d.boite(x + (q - 0.5) * 0.05, y + 0.05 + p * 0.085, 0.14 + (des(n + p * 0.29) - 0.5) * 0.05, 0.31 + q * 0.07, 0.076, 0.25, p % 3 ? E.COULEURS_TISSUS[Math.floor(q * E.COULEURS_TISSUS.length)] : t, { faces: 'EOSH' }); }
        continue;
      }
      if (w > 0.86) continue; // une place vide : vendu ce matin
      const e = 0.78 + v * 0.42, c = (metal ? METAUX : TERRES)[Math.floor(w / 0.861 * (metal ? METAUX : TERRES).length)], F = FORMES[formes[Math.floor(u * formes.length)]], z = 0.15 + (v - 0.5) * 0.05;
      B.d.lointain((d) => d.tour(x, y + 0.05, z, [[0.08 * e, 0, ton(c, 0.6)], [0.13 * e, 0.17 * e, c], [0.05 * e, 0.36 * e, c]], 5, c));
      B.d.seul((d) => d.tour(x, y + 0.05, z, F.map(([a, h, k]) => [a * e, h * e, ton(c, k)]), 18, c, u * 6));
    }
  });
}

/** Une figue : ronde du bas, resserrée vers la queue, couchée comme elle est tombée. */
function figue(B, x, y, z, e, c, n) {
  B.pose(x, y + e * 0.75, z, des(n) * 6.3, (des(n + 0.5) - 0.35) * 2.1);
  B.d.seul((d) => d.tour(0, -e * 0.75, 0, [[0, 0, ton(c, 0.5)], [e * 0.66, e * 0.12, ton(c, 0.75)], [e, e * 0.72, c], [e * 0.7, e * 1.3, ton(c, 1.12)], [e * 0.2, e * 1.8, ton(c, 1.25)], [0, e * 2.05, 0x8a9456]], 8, c));
  B.fin();
}
const datte = (B, x, y, z, c, n) => { B.pose(x, y, z, des(n) * 6.3, Math.PI / 2); B.d.seul((d) => d.tour(0, 0, 0, [[0, 0, ton(c, 0.6)], [0.021, 0.014, c], [0.024, 0.045, ton(c, 1.1)], [0, 0.085, ton(c, 0.8)]], 6, c)); B.fin(); };
const boule = (B, x, y, z, e, c) => B.d.lointain((d) => d.tour(x, y, z, [[0, 0, ton(c, 0.6)], [e, e * 0.8, c], [0, e * 1.7, ton(c, 1.2)]], 5, c));
/** Deux tapis de laine : bordure, filets, champ de chevrons (un losange en si gros points dessinerait une croix). Les teintes sont passées. */
const motifTapis = (k) => (a, b) => { const [fond, bande, filet] = [[0x5f2f2a, 0x32404f, 0xab9a74], [0x7a6238, 0x4f2a26, 0xb7a684]][k], u = Math.min(a, 8 - a), v = Math.min(b, 14 - b), l = (b + Math.abs(a - 4)) % 5; return ton(u === 0 || v === 0 ? bande : u === 1 || v === 1 ? filet : l === 0 ? filet : l === 1 ? bande : fond, 0.92 + 0.12 * des(a * 13 + b * 5 + k)); };
const MARCHANDISES = {
  epices(B, r) { for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) E.sac(B, -1.45 + i * 0.72, -0.12 + (j ? 0 : 0.14), 0.3 - j * 0.62, 1.05, POUDRES[(i * 2 + j * 5 + r.entier(0, 1)) % POUDRES.length]); },
  tissus(B, r) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < r.entier(2, 4); j++) { const q = des(i * 17 + j * 5 + B.q.j), c = r.parmi(E.COULEURS_TISSUS), x = -1.5 + i * 0.6 + (q - 0.5) * 0.05, y = j * 0.13; B.d.lointain((d) => d.boite(x, y, 0.05, 0.52, 0.125, 0.9, c)); B.d.seul((d) => d.empiler([[0, 0.9], [0.022, 1], [0.05, 1], [0.062, 0.955], [0.074, 1], [0.105, 1], [0.128, 0.88], [0.13, 0]].map(([h, k], n) => ({ y: y + h, lx: (0.5 + 0.05 * q) * k, lz: 0.88 * k, r: 0.05 * Math.max(k, 0.01), c: ton(c, n === 3 ? 0.55 : 0.8 + 0.25 * k) })), x, 0.05 + 0.04 * (q - 0.5), 1)); }
    B.d.poutre([-1.81,2.45,.35],[1.81,2.45,.35],.055,C.bois);
    for (let i = 0; i < 5; i++) { const x = -1.5 + i * 0.75, k = r.parmi(E.COULEURS_TISSUS), l = r.parmi(E.COULEURS_TISSUS);
      const largeur = .21+.12*des(i+3.073), bas = 1.09+.39*des(i*7+1);
      B.t.tissu([x-largeur, 2.45, 0.35], [x+largeur, 2.45, 0.35], [x+largeur*.95, bas + 0.07 * des(i * 3 + 1), 0.38], [x-largeur*.97, bas - 0.06 * des(i * 5), 0.38], 2, 14, (a, b) => ton(b === 11 || b === 9 ? l : k, a ? 1 : 0.9), 0, (u, v) => v * 0.3, 0.045); }
  },
  tapis(B, r) { for (let i = 0; i < 4; i++) { const c = r.parmi([C.grenat, C.terre, C.bleu, C.safran]); B.pose(-1.3 + i * 0.85, 0.18, 0); E.rouleauTapis(B, 1.1 + 0.12 * des(i * 7 + B.q.i), 0.16 + 0.03 * des(i + B.q.j), c); B.fin(); } for (const s of [-1, 1]) B.t.tissu([s * 1 - 0.6, 2.5, 0.42], [s * 1 + 0.6, 2.5, 0.42], [s * 1 + 0.6, 0.9, 0.45], [s * 1 - 0.6, 0.9, 0.45], 9, 15, motifTapis(s > 0 ? 1 : 0), 0, (u, v) => v * 0.12, 0.018); },
  poteries(B, r) { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) E.jarre(B, -1.5 + i * 0.6, 0, 0.32 - j * 0.6, r.entre(0.45, 0.75), r.parmi([C.terre, C.turquoise, C.sable, C.bleu, C.brique, 0xd9c07a])); },
  cuivres(B, r) {
    for (let i = 0; i < 6; i++) { const c = i % 2 ? C.cuivre : C.laiton, x = -1.5 + i * 0.6; B.d.tour(x, 0, 0.2, [[0.1, 0, ton(c, 0.6)], [0.22, 0.14, c], [0.12, 0.3, ton(c, 0.8)], [0.17, 0.42, ton(c, 1.25)], [0.03, 0.4, C.ombre]], 24, c); }
    for (let i = 0; i < 5; i++) { const x = -1.4 + i * 0.7, c = i % 2 ? C.laiton : C.cuivre; B.d.poutre([x,2.19,.38],[x,2.61,.38],.018,C.fer);
      B.pose(x, 1.95, 0.38, 0, Math.PI / 2);
      B.d.tour(0, 0, 0, [[0,-.015,ton(c,.61)],[.268,-.015,ton(c,.76)],[.3,-.05,c],[.28,0,ton(c,1.15)],[.13,.015,ton(c,.75)],[0,0,ton(c,1.3)]], 24, c);
      B.fin();
    }
  },
  lanternes(B, r) { for (let i = 0; i < 9; i++) { const x = -1.6 + i * 0.4, y = 1.35 + (i % 3) * 0.32, z = 0.3 - (i % 2) * 0.35, c = i % 2 ? C.laiton : C.cuivre; B.d.poutre([x,y+.4,z],[x,2.61,z],.011,C.boisClair); E.suspendue(B,x,y+.4,z,.94,ton(r.parmi([0xffb04a,0xe8a55c,0xd99650]),3),c); } },
  figues(B, r) {
    for (let i = 0; i < 4; i++) { // grands plateaux inclinés de figues de Djerba, sur feuilles
      const x = -1.35 + i * 0.86; B.pose(x, 0.02, 0.1, 0, 0.22);
      B.d.boite(0, 0, 0, 0.78, 0.12, 0.9, C.bois, { haut: C.boisClair, dessus: C.feuille });
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) boule(B, -0.29 + a * 0.145, 0.1 + (a > 0 && a < 4 && b > 0 && b < 4 ? 0.05 : 0), -0.33 + b * 0.165, 0.075, i % 2 ? 0x5d3357 : (a + b) % 3 ? 0x713d5a : 0x85924f);
      for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) { // de près : de vraies figues, en tas, deux ou trois encore vertes
        const n = i * 97 + a * 13 + b, u = des(n), v = des(n + 0.3), tas = Math.max(0, 1 - Math.hypot(a - 3, (b - 3.5) * 0.85) / 3.6), vert = i % 2 ? 0.95 : 0.72;
        figue(B, -0.3 + a * 0.1 + (u - 0.5) * 0.04, 0.1 + tas * 0.07 + u * 0.015, -0.37 + b * 0.105 + (v - 0.5) * 0.04, 0.043 + v * 0.012, v > vert ? 0x85924f : [0x5d3357, 0x713d5a, 0x4d2c48, 0x6a3a4e][Math.floor(u * 4)], n);
      }
      B.fin();
    }
    for (const x of [-1.2, 0, 1.2]) E.panier(B, x, -0.72, 0.98, 0.32, 0.34, C.paille, x ? 0x6b3a5c : 0x899551);
    B.d.poutre([1.7, 0, 0.2], [1.7, 1.1, 0.2], 0.05, C.laiton); B.d.poutre([1.4, 1.05, 0.2], [2, 1.05, 0.2], 0.035, C.laiton);
  },
  olives(B, r) { for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) E.panier(B, -1.45 + i * 0.72, 0, 0.28 - j * 0.6, 0.31, 0.24, C.boisClair, [C.olive, 0x3f3a3c, 0xa2a75a, 0x685638, 0xbda666][(i + j * 2) % 5]); },
  dattes(B, r) { for (let i = 0; i < 6; i++) { const x = -1.5 + i * 0.6; B.pose(x, 0, 0.1); B.d.boite(0, 0, 0, 0.52, 0.16, 0.8, C.boisClair, { dessus: 0x74533f }); for (let k = 0; k < 8; k++) boule(B, r.entre(-0.18, 0.18), 0.14, r.entre(-0.3, 0.3), 0.075, r.parmi([0x74533f, 0x9d7755, 0x573d2f])); for (let k = 0; k < 30; k++) { const n = i * 61 + k, u = des(n), v = des(n + 0.4); datte(B, (u - 0.5) * 0.4, 0.175 + (1 - Math.abs(u - 0.5) * 2) * 0.03 * v, (v - 0.5) * 0.66, [0x74533f, 0x9d7755, 0x573d2f, 0x8a6242][k % 4], n); } B.fin(); } for (let i = 0; i < 3; i++) B.d.tronc(-1.1 + i * 1.1, 1.5, 0.3, 0.2, 0.6, 0.2, 1.7, 0x946f50, C.safran); },
  babouches(B, r) {
    // Les trois rangées sont exposées sur un présentoir en gradins.
    for (let j = 0; j < 3; j++) {
      B.d.boite(0,0,.4-j*.32,3.54,.05+j*.14,.32,C.bois,{plein:true,arr:.009});
      for (let i = 0; i < 8; i++) { const c = r.parmi([C.safran, C.grenat, C.blanc, C.turquoise, C.terre]); B.pose(-1.55 + i * 0.44, 0.05 + j * 0.14, 0.4 - j * 0.32, 0.1); for (const s of [-1, 1]) B.d.tronc(s * 0.08, 0, 0, 0.13, 0.1, 0.28, 0.5, ton(c, 0.75), c); B.fin(); }
    }
  },
  paniers(B, r) { for (let i = 0; i < 5; i++) { const x = -1.4 + i * 0.7; E.corbeilleBols(B, x, 0, 0.1, 0.3, 2 + Math.floor(des(i * 3 + B.q.j) * 2.99), [C.bois, 0xb98f5e, 0x9a6f48]); } for (let i = 0; i < 4; i++) { B.pose(-1.2 + i * 0.8, 1.9, 0.4, 0, Math.PI / 2); B.d.tour(0, 0, 0, [[0, 0.05, C.grenat], [0.14, 0.03, C.safran], [0.3, 0, C.paille]], 20, C.paille); B.fin(); } },
};

/** Couverture : arcs tous les 4 m, travées voûtées percées d'oculus, travées de lattis et de toiles qui laissent tomber des rais de lumière. */
function toiture(B, r) {
  const W = 6.4, R = W / 2;
  for (let i = 0; i <= TRAVEES; i++) { B.ici(30, Z0 + i * PAS).pose(30, 0, Z0 + i * PAS); if (i && i < TRAVEES) { B.g.murArc({ l: 6.2, h: 6.2, e: 0.45, ouv: 5.6, hn: 3.1, n: 8, coul: ton(C.sable, 0.7), haut: C.chaux, brise: 0.95 });
    B.contacts(null,[...[-1,1].map(s=>[s*2.95,0,0,.30,6.2,.45]),[0,5.79,0,5.6,.41,.45]]);
  } B.fin(); }
  for (let i = 0; i < TRAVEES; i++) {
    const z = Z0 + i * PAS, voute = i % 4 === 1 || i % 4 === 2;
    B.ici(30, z + PAS / 2);
    if (voute) {
      const berceau = (g, n) => {
        const f = k => { const a = Math.PI - (k / n) * Math.PI; return [30 + Math.cos(a) * R, 5.4 + Math.sin(a) * 1.9, Math.cos(a) * 1.9, Math.sin(a) * R]; }, bas = ton(de(0xcdb692, 'chaux'), 0.74), cle = ton(de(0xb9a07c, 'chaux'), 0.7), dos = ton(C.chaux, 0.9), haut = ton(C.blanc, 1);
        for (let k = 0; k < n; k++) {
          const [a, b, p, q] = f(k), [c, d, s, t] = f(k + 1), trou = k >= n * 3 / 8 && k < n * 5 / 8, N = [p, q, 0], M = [s, t, 0], n0 = [-p, -q, 0], m0 = [-s, -t, 0];
          for (const [u, v] of trou ? [[0, 1.3], [2.7, PAS]] : [[0, PAS]]) { g.pan([a, b, z + v], [c, d, z + v], [c, d, z + u], [a, b, z + u], N, M, M, N, dos, haut, haut, dos); g.pan([a, b - 0.02, z + u], [c, d - 0.02, z + u], [c, d - 0.02, z + v], [a, b - 0.02, z + v], n0, m0, m0, n0, bas, cle, cle, bas);
            for(const w of [u,v]) {
              const D=[0,0,w===u?-1:1];
              g.pan([a,b,z+w],[c,d,z+w],[c,d-.02,z+w],[a,b-.02,z+w],D,D,D,D,cle);
            }
          }
          // Retombées du berceau et chants longitudinaux de l'oculus.
          for(const j of [k,k+1]) {
            if(j!==0&&j!==n&&!(trou&&(j===n*3/8||j===n*5/8)))continue;
            const [x,y]=f(j), D=[j===0||j===n*5/8?-1:1,0,0],u=trou?1.3:0,v=trou?2.7:PAS;
            g.pan([x,y,z+u],[x,y,z+v],[x,y-.02,z+v],[x,y-.02,z+u],D,D,D,D,cle);
          }
        }
      };
      B.g.seul(g => berceau(g, 16)); B.g.lointain(g => berceau(g, 8));
      B.g.seul(g => { // nervures de brique, joues et lèvre de l'oculus : la voûte a une épaisseur
        const p = (a, d) => [30 + Math.cos(a) * (R - d), 5.4 + Math.sin(a) * (1.9 - d)], n = 16, c = de(0xb08a6c, 'pierre_lisse'), s = ton(c, 0.55), Q = (a, b, c2, d, N, k, l = k) => g.pan(a, b, c2, d, N, N, N, N, k, k, l, l);
        for (const u of [0.42, 1.3, 2.7, 3.58]) for (let k = 0; k < n; k++) { const a = Math.PI * (1 - k / n), b = Math.PI * (1 - (k + 1) / n), [x0, y0] = p(a, 0.09), [x1, y1] = p(b, 0.09), [X0, Y0] = p(a, 0), [X1, Y1] = p(b, 0), w = 0.1, N = [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0], t = ton(c, k % 2 ? 0.8 : 0.9); Q([x0, y0, z + u - w], [x1, y1, z + u - w], [x1, y1, z + u + w], [x0, y0, z + u + w], N, t); for (const q of [-1, 1]) Q([x0, y0, z + u + q * w], [x1, y1, z + u + q * w], [X1, Y1, z + u + q * w], [X0, Y0, z + u + q * w], [0, 0, q], t, s); }
        // Relever un cadre continu autour de l'oculus. Les quatre angles
        // partagent leurs sommets sur l'intrados comme sur le couronnement.
        const chaux=ton(C.chaux,.8), blanc=C.chaux;
        const anneau=[];
        for(const s of [-1,1]) for(let i=0;i<=4;i++){
          const k=s===-1?6+i:10-i, a=Math.PI*(1-k/n);
          const [x,y]=p(a,0), ex=k===6?-.105:k===10?.105:0;
          const z0=z+PAS/2+s*.7;
          anneau.push([[x,y-.025,z0],[x,y+.30,z0],[x+ex,y+.30,z0+s*.105],[x+ex,y-.07,z0+s*.105]]);
        }
        for(const [i,A] of anneau.entries()){
          const D=anneau[(i+1)%anneau.length];
          const dx=D[0][0]-A[0][0], dz=D[0][2]-A[0][2];
          const L=Math.hypot(dx,dz);
          Q(A[0],D[0],D[1],A[1],[-dz/L,0,dx/L],chaux,blanc);
          Q(A[1],D[1],D[2],A[2],[0,1,0],blanc);
          Q(A[2],D[2],D[3],A[3],[dz/L,0,-dx/L],blanc,chaux);
          Q(A[3],D[3],D[0],A[0],[0,-1,0],chaux);
        }
      });
    } else {
      for (let k = 0; k < 11; k++) B.d.boite(30, 6.2, z + 0.25 + k * 0.35, W, 0.07, 0.13, k % 3 ? C.boisClair : C.bois, { faces: 'EOSNHB' });
      for (const s of [-1.6, 1.6]) B.d.boite(30 + s, 6.07, z + PAS / 2, 0.14, 0.13, PAS, C.boisSombre, { faces: 'EOB', plein: true });
      const c = [0x74574a, 0xa3906e, 0x6b736a, 0x93785f][i % 4];
      E.voile(B, [27.2, 5.55, z + 2], [32.8, 5.55, z + 2], 1.5, c);
      B.solide(30, 6.1, z + PAS / 2, W, 0.18, PAS).ajoure(0.34);
    }
    for (const s of [-1, 1]) B.g.boite(30 + s * 3.36, 5.28, z + PAS / 2, 0.56, 0.36, PAS, ton(C.chaux, 0.72), { haut: C.chaux, faces: 'EOBH', arr: 0.05 }); // corniche : la couverture repose dessus, plus aucun jour entre elle et le mur
    if (i % 2) { const y = 3.9; B.d.poutre([30, y + 0.75, z + PAS / 2], [30, 6.4, z + PAS / 2], 0.018, C.fer); E.corpsLanterne(B, 30, y, z + 2, 1.7); }
    if (voute) B.solide(30, 6.6, z + PAS / 2, W, 0.7, PAS).ajoure(0.07);
  }
}
