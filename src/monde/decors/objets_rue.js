/**
 * Ce qui remplit une rue : les gros volumes et ce qui pend. Auvents, tréteaux, toiles tendues d'un mur à l'autre, cuves,
 * peaux, étagères, piles. Chaque objet : (A, options), base en y = 0, le long de x, dos au mur en z = 0, vers la rue en +z.
 */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';
import { OBJETS as O } from './catalogue.js';
import { LAINES } from './objets_etoffe.js';

const PI2 = Math.PI * 2, BOIS = 0x5e4a36, CORDE = 0x7d6a48, FER = 0x35322f, LAITON = 0x8c6a34, CUIVRE = 0x7c4a30;
export const TOILES = [0x9a8664, 0x8a5a40, 0x6f7a72, 0xa89a7c, 0x7a4a3a, 0x5c6a74, 0x97804a], TEINTS = [0x7a2a22, 0x2c3f66, 0x9a7428, 0x46562e, 0x6a3a52, 0x8f8468];
/** Pose l'objet `nom` du catalogue dans le repère courant. */
const met = (A, nom, x, y, z, a = null, { rx = 0, rz = 0, t = 1, ...o } = {}) => { A.poser(x, y, z, a ?? A.r(0, PI2), rx, rz); if (t !== 1) A.taille(t); O[nom](A, o); A.fin(); };
const corde = (A, a, b, creux = 0.1, k = 0.008) => A.matiere(m.cuir).tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - creux * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t, k]; }), 4, CORDE);
const perche = (A, a, b, k = 0.03, c = BOIS) => A.matiere(m.bois).tube([[...a, k], [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, k], [...b, k * 0.85]], 6, c);

// ——— Toiles ———
/** Toile tenue par ses quatre coins : ventre au milieu, plis qui tirent vers les perches, bords rentrants, ourlet épais, laizes cousues, pièce rapportée. h : hauteur des coins. */
export function toile(A, { l = 3, p = 2, h = [2.6, 2.6, 2.3, 2.3], creux = 0.28, couleur = A.parmi(TOILES), raies = null, pan = 0 } = {}) {
  const g = A.r(0, 60), pu = A.r(0.2, 0.7), pv = A.r(0.25, 0.65), loin = A.finesse > 1, S = Math.sin, PI = Math.PI;
  const f = (u, v) => {
    const y = (h[0] * (1 - u) + h[1] * u) * (1 - v) + (h[2] * (1 - u) + h[3] * u) * v, su = S(u * PI), sv = S(v * PI); let pli = 0;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = Math.abs(u - a) * l, Z = Math.abs(v - b) * p, d = Math.hypot(X, Z); if (d > 0.03) pli += 0.05 * S(Math.atan2(X, Z) * 9 + g + a * 2 + b) * Math.exp(-d * 1.5) * Math.min(1, d * 5); }
    return [(u - 0.5) * l * (1 - 0.07 * sv), y - creux * su ** 0.85 * sv ** 0.85 - 0.12 * su * (1 - 0.6 * sv) - 0.06 * sv * (1 - su) + pli, v * p + 0.1 * su * (1 - 2 * v)];
  };
  const laizes = Math.max(2, Math.round(l / 0.95)), teint = (x, y, z, u, v) => { const r = raies !== null && S(u * 34) > 0.35 ? raies : couleur; return ton(r, 0.84 + 0.26 * fbm(u * 5 + g, v * 4, 2) - 0.12 * S(u * PI) * S(v * PI)); };
  A.matiere(m.toile).nappe(loin ? 20 : 34, loin ? 16 : 20, f, teint, { envers: true });
  if (!loin) {
    const L = (u0, u1, v0, v1, n, k, dy = 0) => Array.from({ length: n + 1 }, (_, i) => { const q = f(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n); q[1] += dy; q.push(k); return q; }), o = ton(couleur, 0.72);
    for (const v of [0, 1]) A.tube(L(0, 1, v, v, 14, 0.017), 5, o); for (const u of [0, 1]) A.tube(L(u, u, 0, 1, 10, 0.017), 5, o);
    for (let i = 1; i < laizes; i++) A.tube(L(i / laizes, i / laizes, 0.01, 0.99, 10, 0.009, -0.003), 4, ton(couleur, 0.62));
    const du = 0.34 / l, dv = 0.3 / p, c = raies ?? ton(couleur, 0.66); for (const s of [0.007, -0.007]) A.nappe(5, 4, (u, v) => { const q = f(pu + u * du + 0.02 * v, pv + v * dv); q[1] += s; return q; }, (x, y, z, u, v) => ton(c, Math.min(u, 1 - u, v, 1 - v) < 0.05 ? 0.5 : 0.95), { envers: true });
    A.matiere(m.cuir); for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [x, y, z] = f(u, v), s = u * 2 - 1; A.masse(x, y - 0.035, z, 0.034, 0.03, 0.034, CORDE, { n: 7, bosse: 0.25 }); A.tube([[x, y, z, 0.008], [x + s * 0.03, y - 0.09, z + 0.02, 0.008], [x + s * 0.02, y - A.r(0.16, 0.3), z + 0.01, 0.006]], 4, CORDE); } A.matiere(m.toile);
  }
  if (pan) { const q = (u, v) => { const [x, y, z] = f(u, 1); return [x, y - 0.012 - v * pan * (0.8 + 0.16 * S(u * 9 + g) + 0.12 * S(u * 23 + g)), z + 0.012 + 0.045 * S(u * l * 7 + g) * v]; }; A.nappe(loin ? 12 : 30, 3, q, (x, y, z, u, v) => ton(v > 0.72 ? 0x5a2f24 : raies ?? couleur, 0.95 - 0.15 * v + 0.12 * S(u * l * 7 + g + 1)), { envers: true }); }
}
/** Auvent de marché : quatre perches, une toile creusée, des haubans, des pierres au pied. */
export function auvent_ilot(A, { l = 3.4, p = 2.6, h = 2.5, couleur, raies = null } = {}) {
  h = Math.max(h, 2.46); // le bord passe au-dessus des têtes
  const c = [[-1, -1, h + 0.25], [1, -1, h + 0.1], [-1, 1, h - 0.2], [1, 1, h - 0.12]]; for (const [x, z, y] of c) { perche(A, [x * l * 0.5, -0.05, z * p * 0.5], [x * l * 0.48, y + 0.12, z * p * 0.48], 0.036); corde(A, [x * l * 0.48, y, z * p * 0.48], [x * (l * 0.5 + 0.55), 0.04, z * (p * 0.5 + 0.3)], 0.02); A.matiere(m.pierre).masse(x * (l * 0.5 + 0.55), -0.03, z * (p * 0.5 + 0.3), 0.13, 0.09, 0.11, 0x7a6e5c, { n: 7, bosse: 0.25 }); }
  A.poser(0, 0, -p * 0.5); toile(A, { l, p, h: c.map((q) => q[2]), couleur, raies, pan: 0.16 }); A.fin(); corde(A, [-l * 0.48, h - 0.25, p * 0.48], [l * 0.48, h - 0.2, p * 0.48], 0.12);
}
/** Appentis de toile accroché au mur, tenu devant par deux perches. */
export function appentis(A, { l=1.9, p=1, h=2.65, couleur, raies=null, libre=false, plancher }={}) {
  for (const s of [-1,1]) {
    const x = s*l*.48;
    if (libre) {
      perche(A,[x,-.06,.02],[x,h+.07,.02],.057);
      perche(A,[x,h-.44,.02],[x-s*.38,h,.03],.031);
      perche(A,[x,h,.02],[x,h-.37,p],.033);
    }
    perche(A,[x,h-.75,.02],[x,h-.38,p],.022);
  }
  A.matiere(m.bois).tube([[-l*.52,h,.03,.022],[l*.52,h,.03,.022]],6,BOIS);
  toile(A,{l,p,h:[h,h,h-.36,h-.36],creux:.1,couleur,raies,pan:.09});
  if (!plancher) return;
  // Traverses posées sur le pavé, longues planches jointives, rive irrégulière.
  const [u,L,P,H] = plancher, n = A.finesse > 1 ? 1 : Math.ceil(P/.22);
  A.matiere(m.bois);
  for (const t of [-.483,-.16,.16,.483])
    A.boite(u+t*L,-.05,P/2,.132,H-.012,P-.06,BOIS,{fil:'z'});
  for (let i=0;i<n;i++)
    A.boite(u+.008*Math.cos(i*7),H-.062,(i+.5)*P/n,L,.062,P/n-.002,ton(BOIS,.98+.11*Math.cos(i*5)));
}
/** Toile tendue en travers de la rue, d'un mur à l'autre (l : largeur de la rue), déchirée, à l'ombre dessous. */
export function toile_rue(A, { l = 3.4, p = 2.4, h = 3.9, couleur, raies = null } = {}) {
  A.poser(0, 0, -p / 2); toile(A, { l: l * 0.94, p, h: [h, h + 0.3, h - 0.15, h + 0.2], creux: 0.42, couleur, raies }); A.fin();
  for (const [s, z, y] of [[-1, -1, h], [1, -1, h + 0.3], [-1, 1, h - 0.15], [1, 1, h + 0.2]]) corde(A, [s * l * 0.47, y, z * p / 2], [s * (l * 0.5 + 0.1), y + 0.22, z * p * 0.62], 0);
}

// ——— Meubles d'étal ———
/** Tréteau couvert d'un drap, marchandise dessus. garni : liste de contenus, un couffin chacun ; ou une fonction(A, l, p). */
export function treteau(A, { l = 1.7, p = 0.75, h = 0.68, couleur = A.parmi(TEINTS), garni = ['olives', 'dattes', 'noix', 'pois'], drape = true } = {}) {
  A.matiere(m.bois); for (const s of [-1, 1]) for (const e of [-1, 1]) A.tube([[s * l * 0.4, 0, p * 0.5 + e * p * 0.42, 0.028], [s * l * 0.38, h - 0.04, p * 0.5 + e * p * 0.12, 0.024]], 5, BOIS); A.boite(0, h - 0.045, p * 0.5, l, 0.045, p, ton(BOIS, 0.9), { n: 3 });
  if (drape) { A.poser(0, 0, p * 0.5); O.couvrir(A, { l: l * 0.98, p: p + 0.02, h: h + 0.005, retombe: h * 0.62, couleur, raies: 0x9a8a68 }); A.fin(); } A.poser(0, h + 0.012, p * 0.5);
  if (typeof garni === 'function') garni(A, l, p); else garni.forEach((q, i) => { const n = Math.ceil(garni.length / 2), x = ((i % n) + 0.5) / n - 0.5; met(A, 'couffin', x * l * 0.92 + A.r(-0.03, 0.03), 0, (i < n ? -0.2 : 0.19) * p, null, { plein: q, k: (l / n) * 0.4, h: 0.16 }); }); A.fin();
}
/** Étagère de planches au mur, à hauteur de main et de tête. quoi : 'pots', 'cuivres', 'livres', 'etoffes', 'cuirs'. */
export function etagere_rue(A, { l = 1.5, h = 1.25, n = 2, quoi = 'pots' } = {}) {
  const S = { pots: ['jarre', 'pot', 'bouteille', 'pot'], cuivres: ['aiguiere', 'coupe', 'vase_grave', 'coupe'], livres: ['pile_livres', 'rouleaux', 'pile_livres', 'livre'], etoffes: ['pile_tissus', 'pile_tissus'], cuirs: ['babouches', 'babouches', 'babouches'] }[quoi], pas = quoi === 'etoffes' ? 0.52 : quoi === 'livres' ? 0.34 : 0.24;
  for (let j = 0; j < n; j++) { const y = h + j * 0.52; A.matiere(m.bois).boite(0, y, 0.15, l, 0.03, 0.28, ton(BOIS, A.r(0.8, 1.1)), { n: 2 }); for (const s of [-1, 1]) A.tube([[s * l * 0.38, y - 0.24, 0.02, 0.014], [s * l * 0.38, y, 0.26, 0.014]], 4, BOIS); for (let x = -l / 2 + pas * 0.6; x < l / 2 - pas * 0.3; x += pas * A.r(0.85, 1.25)) if (A.r() > 0.1) met(A, A.parmi(S), x, y + 0.03, 0.15, quoi === 'etoffes' ? 0 : null, quoi === 'etoffes' ? { n: 3, l: 0.44 } : quoi === 'livres' ? { n: 3 } : { t: A.r(0.75, 1) }); }
}
/** Banc de bois brut. */
export function banc_rue(A, { l = 1.4 } = {}) { A.matiere(m.bois).boite(0, 0.4, 0.22, l, 0.05, 0.3, ton(BOIS, 1.1), { n: 3 }); for (const s of [-1, 1]) A.boite(s * l * 0.38, 0, 0.22, 0.07, 0.4, 0.26, BOIS, { fil: 'y' }); }

// ——— Ce qui pend ———
/** Corde ou perche chargée, le long du mur (z = 0,18) ou en travers. quoi(A, i, x, y) pose chaque pendant, crochet en y. */
const pendre = (A, { l, h, n, z = 0.18, bois = false, creux = 0.1 }, quoi) => { if (bois) { A.matiere(m.bois).tube([[-l * 0.54, h, z, 0.02], [l * 0.54, h + 0.03, z, 0.018]], 6, BOIS); for (const s of [-1, 1]) A.tube([[s * l * 0.4, h, z, 0.012], [s * l * 0.4, h + 0.16, 0, 0.012]], 4, FER); } else {
  corde(A, [-l / 2, h, z], [l / 2, h, z], creux);
  for(const s of [-1,1]) A.matiere(m.bois).tube([[s*l/2,h+.015,-.09,.016],[s*l/2,h,z+.018,.013]],5,BOIS);
} for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; quoi(A, i, (t - 0.5) * l + A.r(-0.03, 0.03), h - (bois ? 0 : creux * Math.sin(t * Math.PI)), z); } };
/** Écheveaux qui sèchent, teints du matin. */
export function fil_echeveaux(A, { l = 2, h = 2.5, n = 8, z = 0.18, teintes = TEINTS, bois = true, libre = false } = {}) {
  if (libre) for (const s of [-1,1]) {
    const x = s*l*.4;
    perche(A,[x,-.06,.02],[x,h+.18,0],.045);
    perche(A,[x,h-.19,.015],[x,h+.02,z],.024);
  }
  const c0 = Math.floor(A.r(0, teintes.length)); pendre(A, { l, h, n, z, bois }, (A, i, x, y, z) => { A.poser(x, 0, z, A.r(-0.4, 0.4)); O.echeveau(A, { couleur: teintes[(c0 + (i >> 1)) % teintes.length], pendu: y }); A.fin(); }); }
/** Robes, burnous, étoffes sur une perche. */
export function robes(A, { l = 1.8, h = 2.15, n = 4, z = 0.2, teintes = [...LAINES, ...TEINTS], avant = 1.1 } = {}) { pendre(A, { l, h, n, z, bois: true }, (A, i, x, y, z) => { A.poser(x, 0, z, A.r(-0.12, 0.12)); O.tissu_pendu(A, { l: (l / n) * 1.02, h: y, avant: avant * A.r(0.75, 1.1), arriere: 0.35, couleur: ton(A.parmi(teintes), 1.35), raies: A.r() < 0.5 ? 0x9a8a68 : null }); A.fin(); }); }
/** Peau brute : contour de bête, pattes, bord recroquevillé. */
function peau(A, { l = 0.8, h = 1, couleur } = {}) { const g = A.r(0, 60); A.matiere(m.cuir).nappe(14, 14, (u, v) => { const b = 2 * v - 1, w = (0.3 + 0.2 * Math.abs(b) ** 0.6 + (Math.abs(b) > 0.62 ? 0.17 : 0) - 0.16 * lisse(0.88, 1, Math.abs(b))) * (1 + 0.12 * fbm(v * 6 + g, 1, 2)), s = 2 * u - 1; return [s * w * l, -v * h, 0.03 * Math.sin(s * 5 + g + v * 4) + 0.09 * s * s * Math.sin(v * 3 + g)]; }, (x, y, z, u, v) => ton(couleur, 0.7 + 0.45 * fbm(u * 5 + g, v * 5, 3) + 0.15), { envers: true }); }
export function peaux(A, { l = 2, h = 2.3, n = 3, z = 0.2, couleurs = [0x8a6a4a, 0x9a8260, 0x6e4632, 0x7a3a28, 0xa08c6c] } = {}) { pendre(A, { l, h, n, z, bois: true }, (A, i, x, y, z) => { A.poser(x, y, z, A.r(-0.2, 0.2)); peau(A, { l: (l / n) * 1.15, h: A.r(0.95, 1.35), couleur: A.parmi(couleurs) }); A.fin(); }); }
export function pile_peaux(A, { n = 7, l = 0.95 } = {}) { for (let i = 0; i < n; i++) { const g = A.r(0, 40), c = A.parmi([0x8a6a4a, 0x9a8260, 0x6e4632, 0x7a3a28]), y = i * 0.055; A.poser(A.r(-0.05, 0.05), y, A.r(-0.04, 0.04), A.r(-0.25, 0.25)); A.matiere(m.cuir).nappe(14, 8, (u, v) => { const X = (u - 0.5) * l * (1 + 0.1 * Math.sin(v * 7 + g)), d = Math.max(0, Math.abs(X) - l * 0.4), Z = (v - 0.5) * 0.62 * (1 + 0.12 * Math.sin(u * 6 + g)); return [X, 0.05 + 0.02 * Math.sin(X * 9 + g) - Math.min(y + 0.04, d * 1.6 + 0.06 * lisse(0.4, 0.5, Math.abs(v - 0.5))), Z]; }, (x, yy, z, u, v) => ton(c, 0.75 + 0.35 * fbm(u * 4 + g, v * 4, 2)), { envers: true }); A.fin(); } }
/** Chapelets d'ail, d'oignons, courges sèches et bottes d'herbes, sur une corde. */
export function chapelets(A, { l = 1.6, h = 2.35, n = 6, z = 0.16 } = {}) {
  pendre(A, { l, h, n, z }, (A, i, x, y, z) => { const t = (i + Math.floor(A.r(0, 2))) % 3;
    A.matiere(m.cuir).tube([[x,y+.009,z,.006],[x,y-(t===0 ? .632 : .067),z,.006]],4,CORDE);
    if (t === 0) { const c = A.parmi([0xa89a80, 0x8a5a34]); for (let j = 0; j < (A.finesse > 1 ? 5 : 9); j++) A.matiere(m.ivoire).masse(x + 0.028 * Math.sin(j * 2.4), y - 0.12 - j * (A.finesse > 1 ? 0.11 : 0.062), z + 0.028 * Math.cos(j * 2.4), 0.042, 0.038, 0.042, ton(c, A.r(0.8, 1.15)), { n: 6 }); }
    else if (t === 1) { A.matiere(m.poil); for (let j = 0; j < (A.finesse > 1 ? 7 : 16); j++) { const a = A.r(0, PI2), q = 0.1 * A.r(); A.tube([[x, y - 0.04, z, 0.004], [x + Math.cos(a) * q * 0.4, y - 0.22, z + Math.sin(a) * q * 0.4, 0.008 + 0.006 * A.finesse], [x + Math.cos(a) * q, y - A.r(0.38, 0.52), z + Math.sin(a) * q, 0.012]], 3, ton(A.parmi([0x55602f, 0x6e6a38, 0x7a5c52]), A.r(0.7, 1.15)), { sub: 1 }); } }
    else A.matiere(m.bois).tour(x, y - 0.44, z, [[0, 0], [0.08, 0.03], [0.1, 0.1], [0.06, 0.18], [0.035, 0.26], [0.04, 0.32], [0.012, 0.4]], 10, A.parmi([0x8a6a38, 0x7a5228]), { sub: 2 }); });
}
/** Cuivres accrochés : chaudrons, plateaux, cruches. */
export function cuivres_pendus(A, { l = 1.6, h = 2.35, n = 6, z = 0.2 } = {}) { pendre(A, { l, h, n, z, bois: true }, (A, i, x, y, z) => { const c = i % 2 ? CUIVRE : LAITON, k = A.r(0.1, 0.17); A.matiere(m.metal).tube([[x, y, z, 0.005], [x, y - 0.14, z, 0.005]], 3, FER); if (i % 3 === 1) { A.poser(x, y - 0.14 - k, z, A.r(-0.4, 0.4), Math.PI / 2); O.plateau(A, { k: k * 1.4 }); A.fin(); } else A.tour(x, y - 0.14 - k * 1.7, z, [[0, 0], [k * 0.7, 0.01], [k, k * 0.6], [k * 0.8, k * 1.3], [k * 0.95, k * 1.6], [k * 0.75, k * 1.55], [k * 0.7, k]], 14, c, { sub: 2 }); }); }
/** Cages, paniers et couffins suspendus. */
export function vannerie_pendue(A, { l = 1.7, h = 2.5, n = 4, z = 0.26, cages = false } = {}) { pendre(A, { l, h, n, z, bois: true }, (A, i, x, y, z) => { const b = A.r(0.45, 0.75); corde(A, [x, y, z], [x, y - b + 0.3, z], 0, 0.005); A.poser(x, y - b - 0.05, z, A.r(0, 6)); if (cages && i % 2 === 0) O.cage(A, { k: 0.16, h: 0.34 }); else O.couffin(A, { k: 0.16, h: 0.22 }); A.fin(); }); }
/** Cuirs prêts : ceintures, brides, sacoches, babouches en grappe. */
export function cuirs_pendus(A, { l = 1.7, h = 2.2, n = 9, z = 0.16 } = {}) { pendre(A, { l, h, n, z, bois: true }, (A, i, x, y, z) => { const c = A.parmi([0x4a2a1a, 0x6a3a22, 0x2f2018, 0x7a2f22, 0x8a6236]); if (i % 3 === 0) { A.poser(x, y - 0.5, z, A.r(-0.3, 0.3)); A.matiere(m.cuir).boite(0, 0, 0, 0.24, 0.26, 0.07, c, { k: 0.02 }); A.tube([[-0.1, 0.25, 0, 0.008], [0, 0.5, 0, 0.008], [0.1, 0.25, 0, 0.008]], 4, c); A.fin(); } else for (const e of [-0.02, 0.02]) A.matiere(m.cuir).nappe(1, 6, (u, v) => [x + e + (u - 0.5) * 0.035, y - v * A.r(0.7, 0.72) * (1 + 6 * e), z + 0.02 * Math.sin(v * 5 + i)], c, { envers: true }); }); }
/** Feuilles et reliures qui sèchent sur un fil, pincées. Aucune écriture lisible. */
export function feuilles_fil(A, { l = 2, h = 2.1, n = 8, z = 0.16 } = {}) { pendre(A, { l, h, n, z }, (A, i, x, y, z) => { const g = A.r(0, 9), w = A.r(0.17, 0.23), H = A.r(0.24, 0.34); A.matiere(m.laine).nappe(3, 5, (u, v) => [x + (u - 0.5) * w, y - v * H, z + 0.03 * Math.sin(v * 3 + g) + 0.02 * Math.sin(u * 4 + g)], ton(i % 4 === 3 ? 0x5a3626 : 0xb09a74, A.r(0.8, 1.1)), { envers: true }); }); }

// ——— Métiers ———
/** Cuve maçonnée : bain de couleur, coulures, bâton. quoi : couleur du bain. */
export function cuve(A, { k = 0.48, h = 0.72, bain = A.parmi(TEINTS), sale = 0x8a7a62, baton = true } = {}) {
  const g = A.r(0, 40), b = ton(bain, 0.55); A.matiere(m.pierre_taillee).tour(0, 0, 0, [[k * 1.1, -0.05], [k * 1.08, h * 0.4], [k * 1.02, h * 0.92], [k * 0.98, h], [k * 0.84, h], [k * 0.8, h * 0.8], [k * 0.78, h * 0.5]], 22, (x, y, z, u) => meler(ton(sale, 0.75 + 0.35 * fbm(u * 9 + g, y * 3, 2)), b, y > h * 0.88 ? 0.75 : 0.7 * lisse(0.05, 0.4, fbm(u * 22 + g, 1, 2)) * lisse(0, h, y)), { sub: 2, relief: (a) => 1 + 0.03 * Math.sin(a * 3 + g) });
  A.matiere(m.oeil).nappe(14, 2, (u, v) => [Math.cos(u * PI2) * k * 0.82 * v, h * 0.82, Math.sin(u * PI2) * k * 0.82 * v], ton(bain, 0.4), { envers: true }); if (baton) A.matiere(m.bois).tube([[k * 0.3, h * 0.6, 0, 0.018], [-k * 0.95, h + 0.62, 0.12, 0.018]], 6, (x, y) => (y < h * 1.25 ? b : ton(BOIS, 1.1)));
}
/** Chaudron martelé, ventru, à deux anneaux ; le cul noirci par le feu. couvercle : posé de travers. */
export function chaudron(A, { k = 0.24, h = 0.3, couvercle = false } = {}) {
  const g = A.r(0, 30), c = A.parmi([CUIVRE, LAITON, 0x86603a]); A.matiere(m.metal).tour(0, 0, 0, [[0, 0.012], [k * 0.55, 0], [k * 0.95, h * 0.25], [k * 1.04, h * 0.5], [k * 0.86, h * 0.86], [k * 0.98, h], [k * 0.93, h * 1.01], [k * 0.8, h * 0.84], [k * 0.96, h * 0.5], [k * 0.5, 0.03], [0, 0.03]], 22, (x, y, z, u) => ton(c, (0.45 + 0.6 * lisse(0, h * 0.5, y)) * (0.85 + 0.4 * fbm(u * 22 + g, y * 26, 2))), { sub: 2, relief: (a, v) => 1 + 0.012 * Math.sin(a * 17 + g) * Math.sin(v * 60) });
  for (const s of [-1, 1]) A.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [s * (k * 0.9 + 0.05 * Math.sin(a)), h * 0.88 - 0.03 * Math.sin(a), 0.05 * Math.cos(a), 0.007]; }), 5, FER);
  if (couvercle) { A.poser(0.02, h, 0, 0, 0.06, 0.05); A.tour(0, 0, 0, [[k * 1.02, 0], [k * 0.7, 0.04], [k * 0.12, 0.075], [0.02, 0.08], [0.03, 0.11], [0, 0.12]], 20, ton(c, 0.8), { sub: 2 }); A.fin(); }
}
export function enclume(A) { A.matiere(m.ecorce).tour(0, 0, 0, [[0.21, 0], [0.19, 0.1], [0.18, 0.34], [0, 0.345]], 14, 0x4a3a2a, { relief: (a) => 1 + 0.06 * Math.sin(a * 5) }); A.matiere(m.metal).boite(0, 0.34, 0, 0.16, 0.12, 0.14, FER, { k: 0.02 }); A.boite(0, 0.46, 0, 0.36, 0.09, 0.15, ton(FER, 1.3), { k: 0.015 }); A.tube([[0.18, 0.505, 0, 0.055], [0.27, 0.51, 0, 0.035], [0.35, 0.52, 0, 0.006]], 7, ton(FER, 1.3)); }
/** Barres, cercles, socs et fers contre le mur. */
export function ferraille(A, { l = 1.2 } = {}) { A.matiere(m.metal); for (let i = 0; i < 8; i++) { const x = A.r(-l / 2, l / 2); A.tube([[x, 0, A.r(0.2, 0.4), 0.012], [x + A.r(-0.2, 0.2), A.r(0.9, 1.7), 0.04, 0.012]], 5, ton(FER, A.r(0.8, 1.5))); } for (let i = 0; i < 4; i++) { const k = A.r(0.18, 0.4), x = A.r(-l / 2, l / 2); A.tube(Array.from({ length: 15 }, (_, j) => { const a = (j / 14) * PI2; return [x + Math.cos(a) * k, k + Math.sin(a) * k, 0.1 + i * 0.05 + 0.12 * (1 - Math.sin(a)), 0.012]; }), 4, 0x4a3a30); } }
/** Pains de savon en tour ajourée : c'est ainsi qu'ils sèchent. */
export function tour_savons(A, { h = 1.3, k = 0.36 } = {}) {
  const r = Math.round(h / 0.085), n = A.finesse > 1 ? 7 : 11, g = A.r(0, 9), T = [0x8f8a5e, 0xa39768, 0x7d8154, 0x9b8a62, 0x86794f]; A.matiere(m.ivoire);
  for (let j = 0; j < r; j++) { const q = k * (1 - 0.72 * j / r), e = 0.012 * Math.sin(j * 0.9 + g); for (let i = 0; i < n; i++) { if (j > r * 0.8 && A.r() < 0.12) continue; const a = ((i + (j % 2) * 0.5 + A.r(-0.07, 0.07)) / n) * PI2, L = Math.min(0.185, (q * PI2) / n * 0.86) * A.r(0.88, 1.06), w = A.r(0.8, 1.08), c = ton(A.parmi(T), A.r(0.78, 1.08)); A.poser(Math.cos(a) * (q + A.r(-0.012, 0.012)) + e, j * 0.085, Math.sin(a) * q, -a + A.r(-0.2, 0.2), 0, A.r(-0.03, 0.03));
    // Un pain coupé au fil : arêtes molles, dessus un peu bombé, plus sombre dessous
    A.nappe(A.finesse ? 4 : 8, A.finesse ? 1 : 2, (u, v) => { const b = (u + 0.0625) * PI2, C = Math.cos(b), D = Math.sin(b), z = Math.max(Math.abs(C), Math.abs(D)), k2 = [0.98, 1, 0.92][Math.round(v * 2)], R = 1 / (z + 0.16 * (1 - (z - 0.707) / 0.293)); return [C * R * 0.045 * w * k2, [0, 0.074, 0.085][Math.round(v * 2)], D * R * L * 0.5 * k2]; }, (x, y) => ton(c, 0.62 + 5.4 * y), { fermeU: true });
    A.nappe(A.finesse ? 4 : 8, 1, (u, v) => { const b = (u + 0.0625) * PI2, C = Math.cos(b), D = Math.sin(b), z = Math.max(Math.abs(C), Math.abs(D)), R = 0.92 * v / (z + 0.16 * (1 - (z - 0.707) / 0.293)); return [C * R * 0.045 * w, 0.085 + 0.002 * (1 - v), D * R * L * 0.5]; }, ton(c, 1.06), { fermeU: true }); A.fin(); } }
}
const ARGILES = [0x8e6a4c, 0x9a7a58, 0x7a5a44, 0xa88a64];
/** Terre cuite toute neuve, tournée : assez légère pour être empilée par dizaines. */
const neuf = (A, c, profil, t = 1) => A.matiere(m.terre).tour(0, 0, 0, profil.map(([r, y]) => [r * t, y * t]), A.finesse > 1 ? 8 : 13, ton(c, A.r(0.8, 1.15)));
/** Jarres couchées en pyramide, calées de paille. */
export function pyramide_jarres(A, { n = 4, t = 1.5, couleur = null } = {}) { const w = 0.24 * t; for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { A.poser((i - (n - j - 1) / 2) * w, w * 0.46 + j * w * 0.86, 0.08 + A.r(0, 0.05), A.r(-0.08, 0.08), Math.PI / 2, 0); neuf(A, couleur ?? A.parmi(ARGILES), [[0.05, 0], [0.1, 0.09], [0.112, 0.17], [0.07, 0.25], [0.05, 0.28], [0.064, 0.31], [0.04, 0.3], [0.035, 0.24]], t); A.fin(); } O.brins(A, { k: 0.7, n: 50 }); }
/** Pots neufs empilés les uns dans les autres, en colonnes qui penchent. */
export function colonnes_pots(A, { n = 5, l = 1.5, h = 8 } = {}) { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * l, z = 0.2 + (i % 2) * 0.24, k = Math.round(A.r(h * 0.5, h)), c = A.parmi([0x8e6a4c, 0x9a7a58, 0x7a5a44, 0x6a7a6a]), e = A.r(-0.05, 0.05); for (let j = 0; j < k; j++) { A.poser(x + e * j * 0.3, j * 0.115, z, A.r(0, 6)); neuf(A, c, [[0.085, 0], [0.135, 0.2], [0.15, 0.205], [0.15, 0.23], [0.125, 0.225], [0.08, 0.05]]); A.fin(); } } }

/** Échafaudage : perches liées, deux planchers de guingois, un seau qui pend. */
export function echafaud_place(A, { l = 3.4, h = 2.9 } = {}) {
  for (const z of [0, 0.85]) for (const x of [-0.5, 0, 0.5]) perche(A, [x * l + A.r(-0.05, 0.05), -0.05, z], [x * l + A.r(-0.12, 0.12), h + A.r(-0.1, 0.5), z + A.r(-0.05, 0.05)], 0.04, ton(BOIS, A.r(0.8, 1.2)));
  for (const y of [1.25, 2.3]) { for (const z of [0, 0.85]) perche(A, [-l * 0.56, y, z], [l * 0.56, y + 0.05, z], 0.032); A.matiere(m.bois); for (let i = 0; i < 3; i++) { A.poser(A.r(-0.15, 0.15), y + 0.04, 0.16 + i * 0.27, A.r(-0.03, 0.03), 0, 0.015); A.boite(0, 0, 0, l * A.r(0.85, 1.1), 0.035, 0.22, ton(BOIS, A.r(0.9, 1.35)), { n: 2 }); A.fin(); } }
  perche(A, [-l * 0.5, 0.1, 0.87], [0, 2.3, 0.87], 0.026); corde(A, [l * 0.3, 2.9, 0.95], [l * 0.3, 0.95, 0.95], 0, 0.009); met(A, 'seau', l * 0.3, 0.68, 0.95); met(A, 'baquet', -0.6, 1.33, 0.42, 0, { t: 0.7 });
}

// ——— Port, chargement ———
/** Tonneau cerclé, venu avec les marchands de Pise ou de Majorque. [P] */
export function tonneau(A, { k = 0.27, h = 0.78, couche = false } = {}) { if (couche) A.poser(0, k * 1.05, 0, 0, Math.PI / 2, 0).poser(0, -h / 2, 0); A.matiere(m.bois).tour(0, 0, 0, [[0, 0.03], [k * 0.8, 0.03], [k * 0.84, 0], [k * 0.97, h * 0.25], [k * 1.05, h * 0.5], [k * 0.97, h * 0.75], [k * 0.84, h], [k * 0.8, h - 0.03], [0, h - 0.03]], 18, (x, y, z, u) => ton(0x5a4028, 0.7 + 0.35 * (0.5 + 0.5 * Math.sin(Math.floor(u * 15) * 7.3)))); A.matiere(m.metal); for (const y of [0.09, 0.24, 0.76, 0.91]) A.tour(0, y * h - 0.02, 0, [[k * (0.865 + 0.19 * Math.sin(y * Math.PI)), 0], [k * (0.89 + 0.19 * Math.sin(y * Math.PI)), 0.02], [k * (0.865 + 0.19 * Math.sin(y * Math.PI)), 0.04]], 18, 0x3a322c); if (couche) A.fin().fin(); }
/** Filet qui sèche sur une perche, flotteurs de liège. */
export function filet_pendu(A, { l = 1.9, h = 2.2, b = 1.5 } = {}) { const pt = (u, v) => [(u - 0.5) * l * (1 - 0.18 * Math.sin(v * 3)), h - v * b * (1 - 0.22 * Math.sin(u * 7 + 1)), 0.16 + 0.1 * Math.sin(u * 11) * v + 0.06 * v], n = A.finesse > 1 ? 9 : 18; A.matiere(m.bois).tube([[-l * 0.55, h, 0.14, 0.024], [l * 0.55, h + 0.02, 0.14, 0.022]], 6, BOIS); A.matiere(m.cuir); for (let i = -n; i < n; i++) for (const s of [1, -1]) { const L = []; for (let j = 0; j <= 6; j++) { const v = j / 6, u = (i / n + v) * 1; const U = s > 0 ? u : 1 - u; if (U >= 0 && U <= 1) L.push([...pt(U, v), 0.003 + 0.003 * A.finesse]); } if (L.length > 1) A.tube(L, 3, 0x5a5248, { sub: 1 }); } for (let i = 0; i < 6; i++) { const [x, y, z] = pt((i + 0.5) / 6, 1); A.matiere(m.bois).masse(x, y - 0.05, z, 0.055, 0.04, 0.05, 0x8a7048, { n: 7 }); } }
/** Rames et mâtereaux dressés au mur. */
export function rames(A, { n = 4 } = {}) { for (let i = 0; i < n; i++) { const x = (i - n / 2) * 0.17, e = A.r(-0.15, 0.15), h = A.r(2.3, 2.9); A.matiere(m.bois).tube([[x, 0, 0.45, 0.026], [x + e * 0.5, h * 0.6, 0.18, 0.026], [x + e, h, 0.05, 0.022]], 6, 0x7a6248); A.poser(x + e, h, 0.05, 0, -0.17); A.boite(0, -0.65, 0, 0.13, 0.65, 0.025, ton(0x6a5640, A.r(0.8, 1.2)), { fil: 'y' }); A.fin(); } }
/** Plateau de poissons sur feuilles. */
export function poissons(A, { k = 0.3, n = 12 } = {}) { A.matiere(m.tapis).tour(0, 0, 0, [[0, 0], [k, 0], [k * 1.08, 0.05], [k, 0.045], [0, 0.015]], 16, 0x84704a); for (let i = 0; i < n; i++) { const a = A.r(-0.5, 0.5) + (i % 2) * Math.PI, x = A.r(-k, k) * 0.55, z = (i / n - 0.5) * k * 1.5, l = A.r(0.09, 0.14); A.poser(x, 0.045 + (i % 3) * 0.014, z, a); A.matiere(m.satin).tube([[-l, 0, 0, 0.004], [-l * 0.5, 0.004, 0, 0.022], [l * 0.3, 0.004, 0, 0.026], [l * 0.9, 0, 0, 0.006]], 7, (x, y) => ton(y > 0.012 ? 0x56646c : 0xa8a89e, 1), { sub: 2 }); A.nappe(1, 1, (u, v) => [-l - u * 0.045, 0.002, (v - 0.5) * (0.02 + u * 0.05)], 0x4a5254, { envers: true }); A.fin(); } }
/** Melons et pastèques en tas : peau rayée, écrasés sous leur poids, queue sèche. */
export function melons(A, { n = 12, k = 0.42 } = {}) { let i = 0; for (let e = 0; i < n; e++) { const l = Math.max(1, Math.round((n - i) * 0.6)); for (let j = 0; j < l && i < n; j++, i++) { const a = (j / l) * PI2 + e, q = l > 1 ? k * (1 - e * 0.42) * (j % 2 ? 0.9 : 0.5) : 0, r = A.r(0.1, 0.14), v = A.r() < 0.6, g = A.r(0, 9); A.poser(Math.cos(a) * q, r * 0.9 + e * 0.17, Math.sin(a) * q, A.r(0, 6), A.r(-0.6, 0.6), A.r(-0.6, 0.6)); const [N, V] = [[16, 10], [12, 8], [7, 4]][A.finesse]; A.matiere(m.cuir).nappe(N, V, (u, w) => { const b = -u * PI2, t = (w - 0.5) * Math.PI, c = Math.cos(t) * r * (1 + (v ? 0 : 0.035 * Math.cos(b * 10))); return [Math.cos(b) * c, Math.sin(t) * r * (v ? 1.18 : 0.86), Math.sin(b) * c]; }, (x, y, z, u) => (v ? meler(0x2c3a1e, 0x66743c, lisse(-0.2, 0.5, Math.sin(u * PI2 * 9 + 1.4 * fbm(y * 14 + g, u * 6, 2)))) : ton(0x9a8248, 0.8 + 0.25 * Math.cos(u * PI2 * 10))), { fermeU: true }); A.tube([[0, r * 0.85, 0, 0.008], [0.01, r * 0.85 + 0.05, 0.01, 0.005]], 4, 0x5a5230); A.fin(); } } }
/** Pot de terre et son arbuste : basilic, myrte, jeune oranger. */
export function pot_vert(A,{t=1,h=.55}={}) {
  met(A,'pot',0,0,0,null,{t:1.35*t});
  A.poser(0,.24*t,0);
  const loin=A.finesse>1, n=loin?9:19;
  A.matiere(m.poil);
  // Même formule pour les deux bouts du rameau et la naissance
  // de chaque feuille. Les pousses partent de la terre du pot.
  A.tube([[0,-.071,0,.026],[0,h*.35,0,.014],[0,h*.81,0,.006]],5,0x514333);
  for(let i=0;i<n;i++) {
    const a=2.39996*i,b=(i+.5)/n,u=Math.cos(a),v=Math.sin(a);
    const r=h*(.41-.26*b),y=h*(.08+.48*b),dy=h*(.21+.19*b);
    A.tube([[0,y,0,.008],[u*r,y+dy,v*r,.003]],3,0x55482c);
    const m=loin?6:7;
    for(let j=0;j<m;j++) {
      const q=.23+.77*(j+1)/m, d=a+(j%2?1:-1)*A.r(.5,1.3);
      const c=Math.cos(d),s=Math.sin(d),e=(loin ? .132 : .082)*A.r(.8,1.25);
      A.nappe(1,2,(U,V)=>{
        const w=(.08+Math.sin(V*Math.PI))*(.5-U)*e,f=V*e*1.65;
        return [r*u*q-s*w+c*f*.8,y+dy*q+f*.68-2.8*f*f,r*v*q+c*w+s*f*.8];
      },ton(A.parmi([0x3a4a22,0x4c5c2c,0x2f3f20]),A.r(.75,1.3)),{envers:true});
    }
  }
  A.fin();
}
