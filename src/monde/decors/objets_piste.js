/** Le bord d'une piste : talus d'herbe, tas de fumier, cabane de terre et de chaume, tas de pierres. Statut [P]. */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';
import { brins } from './objets_etoffe.js';
import { mur_pise } from './objets_faubourg.js';
import { herbes_sauvages, touffe } from './objets_ville.js';

const BOIS = 0x6a543c, CHAUME = 0x8f7a4c, PIERRES = [0x9a8768, 0x8a7a60, 0xa89474, 0x7c6e5a];

/** Levée de terre le long du chemin (x), raide vers la piste (+z), douce vers les champs ; l'eau y a creusé des rigoles. */
export function talus(A, { l = 9, h = 0.8, p = 2.6, pente = () => 0, vert = 0.5 } = {}) {
  const g = A.r(0, 90), loin = A.finesse > 1, bout = (x) => lisse(0, 1.6, l / 2 - Math.abs(x) + 0.05), H = (x, z) => { const t = z / p + 0.12 * fbm(x * 0.5 + g, 3, 2), c = t < 0 ? 1 - lisse(0, 0.62, -t) : 1 - lisse(0, 0.36, t); return h * bout(x) * c * (0.82 + 0.45 * fbm(x * 0.45 + g, z * 0.6, 3)) * (1 - 0.2 * Math.max(0, Math.sin(x * 2.3 + g)) * lisse(0, 0.25, t)); };
  A.matiere(m.terre).nappe(loin ? 24 : 40, loin ? 10 : 18, (u, v) => { const x = (u - 0.5) * l, z = (v - 0.5) * p * 1.5; return [x, pente(x) + H(x, z) - 0.06, z]; }, (x, y, z) => meler(ton(0x8a6e4c, 0.8 + 0.4 * fbm(x * 1.7 + g, z * 2.4, 3)), 0x6e6c3e, vert * lisse(-0.1, 0.55, fbm(x * 0.8 + g, z * 1.1, 2) + (z < 0 ? 0.25 : -0.15))), { envers: true });
  for (let i = 0; i < l * (loin ? 0.9 : 2); i++) { const x = A.r(-0.46, 0.46) * l, z = A.r(-0.5, 0.16) * p; A.poser(x, pente(x) + H(x, z) - 0.05, z); touffe(A, { k: A.r(0.14, 0.3), h: A.r(0.2, 0.5), n: loin ? 14 : 24 }); A.fin(); }
  for (let i = 0; i < l * 0.8; i++) { const x = A.r(-0.48, 0.48) * l, z = A.r(0.2, 0.55) * p, t = A.r(0.05, 0.16); A.matiere(m.pierre).masse(x, pente(x) + H(x, z), z, t * 1.3, t * 0.8, t, ton(A.parmi(PIERRES), A.r(0.8, 1.1)), { n: 7, bosse: 0.3 }); }
  if (!loin) for (let i = 0; i < 2; i++) { const x = A.r(-0.35, 0.35) * l; A.poser(x, pente(x) + H(x, -0.3) - 0.03, -0.3); herbes_sauvages(A, { n: 4 }); A.fin(); }
}

/** Fumier : le tas sombre du bas, la litière fraîche jetée dessus. */
export function fumier(A, { k = 1.5, h = 0.95 } = {}) {
  const g = A.r(0, 60), loin = A.finesse > 1, haut = (q, a) => h * (1 - q * q) * (0.85 + 0.45 * fbm(Math.cos(a) * 1.6 * q + g, Math.sin(a) * 1.6 * q, 3));
  A.matiere(m.sable).nappe(loin ? 14 : 28, loin ? 5 : 10, (u, v) => { const a = u * 6.2832, q = k * v * (1 + 0.3 * fbm(Math.cos(a) * 1.4 + g, Math.sin(a) * 1.4, 2)); return [Math.cos(a) * q, haut(v, a) - 0.04, Math.sin(a) * q]; }, (x, y, z) => meler(ton(0x3c2e20, 0.8 + 0.6 * fbm(x * 5 + g, z * 5, 2)), 0x9a8350, lisse(0.15, 0.6, fbm(x * 1.8 + g, z * 1.8 + 4, 3) + 0.5 * (y / h) - 0.05)));
  for (let i = 0; i < (loin ? 2 : 6); i++) { const a = A.r(0, 6.28), q = A.r(0, 0.75); A.poser(Math.cos(a) * q * k, haut(q, a) - 0.02, Math.sin(a) * q * k); brins(A, { k: 0.55, n: loin ? 14 : 40, h: 0.12, l: 0.22, couleur: A.parmi([0x9c8448, 0x7d6a3c]) }); A.fin(); }
}

/** Cabane de terre : quatre murs bas, une porte basse vers +z, un toit de chaume qui déborde et qu'on a rapiécé. */
export function cabane(A, { l = 3.2, p = 2.5, h = 1.75 } = {}) {
  const g = A.r(0, 60), loin = A.finesse > 1, pas = [0.06, 0.1, 0.24][A.finesse], mur = (x, z, a, L, o = {}) => { A.poser(x, 0, z, a); mur_pise(A, { l: L, h, e: 0.34, ...o }); A.fin(); };
  mur(0, -p / 2, 0, l); for (const s of [-1, 1]) { mur(s * l / 2, 0, Math.PI / 2, p); mur(s * (l / 2 - (l - 0.95) / 4), p / 2, 0, (l - 0.95) / 2); }
  A.matiere(m.bois); A.tube([[-0.75, h - 0.02, p / 2, 0.055], [0.75, h, p / 2, 0.05]], 6, BOIS); for (const x of [-0.8, 0, 0.8]) A.tube([[x * l * 0.55, h - 0.1, -p * 0.66, 0.045], [x * l * 0.55 + 0.05, h + 0.42, 0, 0.05], [x * l * 0.55, h - 0.1, p * 0.68, 0.04]], 6, BOIS);
  const toit = (x, z) => h + 0.52 - 0.62 * Math.pow(Math.abs(z) / (p * 0.68), 1.25) + 0.07 * fbm(x * 1.6 + g, z * 2, 2);
  A.matiere(m.poil).nappe(loin ? 12 : 26, loin ? 10 : 18, (u, v) => { const x = (u - 0.5) * (l + 0.8), z = (v - 0.5) * p * 1.42; return [x, toit(x, z) - 0.02, z]; }, (x, y, z) => ton(CHAUME, 0.62 + 0.55 * (0.5 + fbm(x * 9 + g, z * 1.4, 2))), { envers: true }); A.nappe(12, 8, (u, v) => { const x = (u - 0.5) * (l + 0.75), z = (v - 0.5) * p * 1.38; return [x, toit(x, z) - 0.13, z]; }, 0x3a2e1e);
  for (const s of [-1, 1]) for (let x = -l / 2 - 0.4; x < l / 2 + 0.4; x += pas) { const z = s * p * 0.71, y = toit(x, z), q = A.r(0.08, 0.26); A.tube([[x, y + 0.03, z - s * 0.3, loin ? 0.05 : 0.022], [x + A.r(-0.04, 0.04), y - q * 0.6, z + s * q * 0.5, 0.006]], 3, ton(CHAUME, A.r(0.55, 1.15))); }
  for (const z of [-0.5, 0.45]) A.matiere(m.cuir).tube([[-l / 2 - 0.35, toit(-l / 2, z) + 0.03, z, 0.012], [0, toit(0, z) + 0.05, z, 0.012], [l / 2 + 0.35, toit(l / 2, z) + 0.03, z, 0.012]], 4, 0x7d6a48);
}

/** Tas de pierres sorties du champ, ou repère au bord du chemin. */
export function cairn(A, { k = 0.8, h = 0.7, n = 26 } = {}) {
  if (A.finesse > 1) n = Math.round(n * 0.6); A.matiere(m.pierre);
  for (let i = 0; i < n; i++) { const v = i / n, q = k * (1 - v) * Math.sqrt(A.r(0.1, 1)), a = i * 2.4 + A.r(0, 0.8), t = A.r(0.1, 0.2) * (1.25 - 0.5 * v); A.masse(Math.cos(a) * q, h * v * 0.9 + t * 0.3 - 0.03, Math.sin(a) * q, t * 1.3, t * 0.8, t, ton(A.parmi(PIERRES), A.r(0.7, 1.15)), { n: A.finesse > 1 ? 6 : 9, bosse: 0.3 }); }
}
