/**
 * La tente de Tamerlan : grande yourte de campagne. Feutre noirci, treillis, perches, quatre mâts, ouverture au sommet.
 * Repère local : centre au sol, entrée vers -z. Rayon 12 m, couronne à 7,8 m.
 */
import { MATIERES as m } from '../../coeur/matieres.js';
import { lisse, meler, ton } from './mailleur.js';

export const R = 12, MUR = 3.2, COURONNE = 1.25, SOMMET = 7.8, PORTE = { demi: 1.3, haut: 2.75 };
/** Hauteur de la toile à la distance r du centre. */
export const toit = (r) => MUR + (SOMMET - MUR) * Math.pow(Math.max(0, 1 - (r - COURONNE) / (R - COURONNE)), 0.92);
export const MATS = [[-3.7, -3.4], [3.7, -3.4], [-3.9, 4.3], [3.9, 4.3]];

const FEUTRE = 0x48423c, SUIE = 0x1d1815, BOIS = 0x3b2a1e, NOIR = 0x241a14, NEIGE = 0xc9d2de;
const PI2 = Math.PI * 2, P = PI2 / 4, NP = 52;
const bosse = (a, y) => Math.sin(a * 23 + y * 1.3) * 0.5 + Math.sin(a * 41 - y * 2.1 + 1) * 0.3 + Math.sin(a * 71 + y * 4) * 0.2;

/** @param {import('./mailleur.js').Mailleur} M dedans @param dehors coque extérieure, enneigée */
export function structure(M, dehors, r) {
  const demi = Math.asin(PORTE.demi / R), a0 = -P + demi, tour = PI2 - 2 * demi, sale = (x, y, z) => { const a = Math.atan2(z, x), n = 0.5 + 0.5 * bosse(a * 0.7, y * 0.5); return meler(meler(FEUTRE, 0x2b221c, n * 0.7), SUIE, 0.75 * (1 - lisse(0, 0.7, y)) * 0.6 + 0.55 * lisse(1.6, 6.5, y)); };
  // Du plus proche au plus lointain : ce que cachent mâts et tentures n'est pas calculé pour rien
  mats(M, r); tentures(M, r); porte(M, r); treillis(M, r); charpente(M, r);
  // Mur de feutre, ouvert à l'entrée ; linteau de toile au-dessus de la porte
  M.matiere(m.laine);
  const mur = (u, v, e) => { const a = a0 + u * tour, y = v * (MUR + 0.14), q = R + e + 0.05 * bosse(a, y) - 0.1 * Math.sin(v * 3.1); return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  M.nappe(220, 8, (u, v) => mur(u, v, 0), sale);
  M.nappe(10, 3, (u, v) => { const a = -P + demi * (1 - 2 * u), y = PORTE.haut + v * (MUR + 0.14 - PORTE.haut); return [Math.cos(a) * R, y, Math.sin(a) * R]; }, sale, { envers: true });
  // Toile du toit, qui creuse entre les perches
    const toile = (u, v, e) => { const a = u * PI2, q = COURONNE + (R + 0.25 - COURONNE) * (1 - v), c = Math.sin(u * NP * Math.PI) ** 2 * Math.sin(Math.min(1, v * 1.3) * Math.PI) * 0.12; return [Math.cos(a) * q, toit(q) + 0.07 + e - c * (e ? 0.4 : 1) + 0.025 * bosse(a, v * 9), Math.sin(a) * q]; };
  M.nappe(NP * 4, 12, (u, v) => toile(u, v, 0), sale, { fermeU: true });

  // Dehors : coque sombre, neige sur le toit et contre le mur
  const D = dehors, blanc = (x, y, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z), n = bosse(a * 1.3, q); return meler(0x453b33, NEIGE, lisse(-0.35, 0.25, n * 0.6 + lisse(MUR, MUR + 0.5, y) * 0.9 - 0.45 * lisse(4, 1.4, q))); };
  D.matiere(m.laine).nappe(110, 3, (u, v) => mur(1 - u, v, 0.14), (x, y, z) => meler(0x3f362f, NEIGE, 0.7 * (1 - lisse(0.1, 0.75, y + 0.3 * bosse(Math.atan2(z, x), 2)))));
  D.matiere(m.neige).nappe(NP * 2, 12, (u, v) => toile(u, v, 0.09), blanc, { fermeU: true });
  D.nappe(120, 4, (u, v) => { const a = a0 + 0.02 + (1 - u) * (tour - 0.04), h = 0.5 + 0.28 * bosse(a * 0.8, 3), q = R + 0.16 + (1 - v) ** 1.6 * 1.7; return [Math.cos(a) * q, v ** 1.5 * h - 0.05, Math.sin(a) * q]; }, NEIGE);
  D.matiere(m.laine); for (let i = 0; i < 18; i++) { const a = a0 + ((i + 0.5) / 18) * tour; D.matiere(m.cuir).tube([[Math.cos(a) * (R + 0.2), MUR - 0.1, Math.sin(a) * (R + 0.2), 0.018], [Math.cos(a) * (R + 1.9), 0, Math.sin(a) * (R + 1.9), 0.018]], 5, 0x5a4a34, { corde: 6 }); }
}

function mats(M, r) {
  for (const [x, z] of MATS) {
    const h = toit(Math.hypot(x, z)), g = r() * 6, pts = []; for (let i = 0; i <= 6; i++) { const v = i / 6; pts.push([x + 0.05 * Math.sin(v * 3 + g), v * h, z + 0.05 * Math.sin(v * 2.4 + g * 2), 0.135 - 0.035 * v]); }
    M.matiere(m.bois_fonce).tube(pts, 14, (X, y) => meler(NOIR, BOIS, 0.35 + 0.5 * lisse(0.4, 2.2, y) - 0.4 * lisse(3, 6, y)), { sub: 3 });
    M.matiere(m.cuir); for (const y of [1.62, 1.66, 1.7, 1.74, 1.78, 3.02, 3.06, 3.1]) { const n = 18; M.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI2, v = y / h; return [x + 0.05 * Math.sin(v * 3 + g) + Math.cos(a) * 0.139, y + 0.012 * Math.sin(a + y * 40), z + 0.05 * Math.sin(v * 2.4 + g * 2) + Math.sin(a) * 0.139, 0.021]; }), 6, 0x6a5636, { corde: 14 }); }
    M.matiere(m.bois).tour(x, 0, z, [[0.24, 0], [0.24, 0.06], [0.2, 0.1], [0.155, 0.12]], 16, NOIR);
  }
}

/** Entrée : montants, linteau, seuil, deux lourdes portières de feutre retenues par une corde. */
function porte(M, r) {
  const d = PORTE.demi, z = -Math.sqrt(R * R - d * d) + 0.02;
  M.matiere(m.bois_fonce); for (const s of [-1, 1]) M.boite(s * (d + 0.02), 0, z, 0.17, PORTE.haut + 0.12, 0.2, NOIR, { k: 0.02, fil: 'y', n: 6 });
  M.boite(0, PORTE.haut, z, 2 * d + 0.5, 0.2, 0.22, NOIR, { k: 0.02 }); M.boite(0, 0, z, 2 * d, 0.1, 0.24, 0x4a3a2c, { k: 0.03 });
  M.matiere(m.laine);
  for (const s of [-1, 1]) for (const [e, prof, c] of [[0, 0.24, 0x3a2f29], [0.12, 0.42, 0x4a2b25]]) M.nappe(34, 22, (u, v) => {
    const y = PORTE.haut * (1 - v) + 0.02, serre = 1 - 0.55 * Math.exp(-(((y - 1.25) / 0.42) ** 2)), large = (0.46 + e) * serre * (0.75 + 0.35 * v), pli = Math.sin(u * 15 + s + v * 1.4) * 0.055 * (0.6 + 0.6 * v) * (0.4 + serre);
    return [s * (d + 0.05 - u * large), y + 0.015 * Math.sin(u * 9), z + prof + pli + 0.05 * Math.sin(v * 5 + e * 9)];
  }, (x, y) => meler(c, 0x1c1613, 0.55 * (1 - lisse(0, 0.6, y)) + 0.15 * r()), { envers: s < 0 });
  M.matiere(m.cuir); for (const s of [-1, 1]) M.tube([[s * (d + 0.06), 1.33, z + 0.1, 0.017], [s * (d - 0.24), 1.24, z + 0.5, 0.017], [s * (d + 0.06), 1.3, z + 0.62, 0.017]], 6, 0x7a6440, { sub: 6, corde: 14 });
}

/** Lourdes tentures sur la moitié du mur : laine sombre, plis larges et inégaux. */
function tentures(M, r) {
  const L = [[0.62, 0.9, 0x34261f], [1.62, 0.7, 0x2b2a2e], [2.45, 1.0, 0x3b231d], [3.6, 0.85, 0x2a2622], [4.55, 0.75, 0x3a2a20], [5.35, 0.62, 0x2c2a2e]]; // angle depuis l'entrée, largeur angulaire
  M.matiere(m.laine);
  for (const [a0, l, c] of L) {
    const g = r() * 20, H = 2.95;
    M.nappe(Math.round(l * 84), 14, (u, v) => {
      const a = -P + a0 + u * l, plis = Math.sin(u * l * 33 + g + 1.6 * Math.sin(u * 7 + g)) * 0.5 + Math.sin(u * l * 57 + g * 2) * 0.22, y = H * (1 - v) + 0.02 + 0.07 * Math.sin(u * l * 11 + g) * (1 - v) * 0.6, q = R - 0.34 - (0.09 + 0.09 * v) * (plis + 0.5) - 0.1 * v * v;
      return [Math.cos(a) * q, y, Math.sin(a) * q];
    }, (x, y, z, u, v) => meler(c, SUIE, 0.6 * lisse(0.72, 1, v) + 0.3 * lisse(0.3, 0, v)), { envers: true });
    M.nappe(Math.round(l * 40), 2, (u, v) => { const a = -P + a0 + u * l, q = R - 0.24; return [Math.cos(a) * (q - 0.03 * v), H + 0.02 + v * 0.05, Math.sin(a) * q]; }, 0x2a201a, { envers: true });
  }
}

/** Perches, couronne et ses croisillons. */
function charpente(M, r) {
  M.matiere(m.bois_fonce);
  for (let i = 0; i < NP; i++) { const a = (i / NP) * PI2, pt = (q, k) => [Math.cos(a) * q, toit(q) - 0.01, Math.sin(a) * q, k]; M.tube([pt(R - 0.1, 0.034), pt(8.5, 0.038), pt(5, 0.036), pt(COURONNE, 0.028)], 5, ton(BOIS, 0.55 + 0.4 * r())); }
  const cercle = (q, y, k, n = 40) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * PI2) * q, y, Math.sin((i / n) * PI2) * q, k]);
  M.tube(cercle(COURONNE, SOMMET - 0.03, 0.085), 7, BOIS); M.tube(cercle(COURONNE - 0.1, SOMMET + 0.1, 0.05), 6, NOIR);
  for (const s of [-0.42, 0, 0.42]) for (const t of [0, 1]) { const k = Math.sqrt(COURONNE ** 2 - s * s), pt = (u) => { const w = -k + 2 * k * u, y = SOMMET + 0.04 + 0.3 * (1 - (w / k) ** 2); return t ? [s, y, w, 0.026] : [w, y, s, 0.026]; }; M.tube([pt(0), pt(0.25), pt(0.5), pt(0.75), pt(1)], 5, BOIS, { sub: 2 }); }
}

/** Treillis et sangles du mur. */
function treillis(M, r) {
  const demi = Math.asin(PORTE.demi / R), a0 = -P + demi, tour = PI2 - 2 * demi; M.matiere(m.bois_fonce);
  // Treillis du mur : lattes croisées, visibles là où les tentures s'écartent
  const NL = 88;
  for (let i = 0; i < NL; i++) for (const s of [-1, 1]) {
    const a = (i / NL) * PI2, q = R - 0.12 - (s > 0 ? 0.03 : 0), pt = (v) => { const b = a + s * v * 0.21; return [Math.cos(b) * q, 0.03 + v * (MUR - 0.1), Math.sin(b) * q, 0.017]; }, hors = (b) => Math.abs(Math.atan2(Math.sin(b + P), Math.cos(b + P))) < demi + 0.02;
    if (hors(a) || hors(a + s * 0.21) || hors(a + s * 0.1)) continue; M.tube([pt(0), pt(0.5), pt(1)], 4, ton(BOIS, 0.7 + 0.5 * r()));
  }
  // Sangles tissées qui ceinturent le mur
  M.matiere(m.tapis); for (const [y, h, c] of [[2.55, 0.17, 0x4a2a22], [0.9, 0.1, 0x3a2b22]]) M.nappe(200, 1, (u, v) => { const a = a0 + u * tour, q = R - 0.19 + 0.01 * bosse(a, 1); return [Math.cos(a) * q, y + v * h, Math.sin(a) * q]; }, (x, Y, z) => { const a = Math.atan2(z, x) * R, k = (Math.floor(a * 16) + Math.floor((Y - y) * 40)) % 5; return k === 0 ? ton(0x8a7452, 0.7) : ton(c, 0.8 + 0.3 * r()); }, { envers: false });
}
