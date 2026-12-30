/**
 * Dans la tente : peu d'objets, tous utiles. Estrade, siège bas couvert de fourrure, échiquier de shatranj,
 * un brasero, deux lampes à huile, coffres du butin, armes au repos dans l'ombre.
 * Repère local : z = 0 à l'ancre `ZT` du récit (et non au centre de la tente).
 */
import { MATIERES as m } from '../../coeur/matieres.js';
import { lisse, meler, teinte, ton } from './mailleur.js';

const NOIR = 0x241a14, NOYER = 0x4b3322, FER = 0x35322f, LAITON = 0x8c6a34, IVOIRE = 0xcdb892, PI2 = Math.PI * 2;

/** Le feu et les deux lampes : base de la flamme, repère local. */
export const FEUX = {
  brasero: { x: 2.1, y: 0.74, z: 4.98, rayon: 0.27 },
  lampe: { x: -1.32, y: 0.93, z: 3.2 },
  fond: { x: -3.35, y: 1.06, z: 8.3 },
};
const ESTRADE = { demi: 2.75, z0: 2.95, z1: 7.3, h: 0.33 };

export function sol(T) {
  T.poser(0, 0.012, -4.1, 2.5, 8.6, 0.012, 0, { plis: 0.02 });
  T.poser(-3.9, 0.008, -1.6, 2.9, 5.4, 0.22, 1, { plis: 0.02 }); T.poser(4.1, 0.008, -2.2, 2.9, 5.2, -0.17, 2, { plis: 0.02 });
  T.poser(-5.2, 0.02, 3.6, 3, 5, -0.28, 3, { plis: 0.024 }); T.poser(5.3, 0.02, 3.4, 3, 4.8, 0.3, 1, { plis: 0.02 });
  T.poser(0.05, 0.034, 1.05, 4.7, 3.1, 1.553, 1, { plis: 0.018 });
  T.poser(-0.03, 0.055, 0.85, 1.9, 1.5, 0.05, 3, { plis: 0.008 });          // sous le vieil homme
  T.poser(0, ESTRADE.h, 4.92, 3.9, 4.5, 0.008, 0, { plis: 0.006, chute: 0.27, haut: 0.29, clair: 1.1 }); // l'estrade, avec un pan qui pend
}

export function mobilier(M, F, r) {
  const E = ESTRADE;
  // Estrade de planches épaisses
  M.matiere(m.bois); M.boite(0, 0, (E.z0 + E.z1) / 2, 2 * E.demi, E.h - 0.05, E.z1 - E.z0, NOIR, { k: 0.02, n: 6 });
  for (let i = 0; i < 13; i++) M.boite((i - 6) * 0.426, E.h - 0.06, (E.z0 + E.z1) / 2, 0.415, 0.058, E.z1 - E.z0 + 0.06 + 0.03 * r(), ton(NOYER, 0.6 + 0.35 * r()), { k: 0.012, fil: 'z', n: 8 });

  siege(M, F, r); echiquier(M, r); brasero(M); lampes(M, r); butin(M, r); armes(M, r);
  // Coussin de l'invité, tassé
  M.matiere(m.laine); coussin(M, 0.02, 0.055, 0.82, 0.74, 0.1, 0.66, 0.2, 0x3d2a22);
  // Selle de campagne et couvertures roulées, au pied d'un mât
  M.matiere(m.laine); for (const [x, y, z, a, c, l] of [[-3.1, 0.15, 7.6, 1.45, 0x4a3b2e, 0.9], [-3.35, 0.15, 7.25, 1.6, 0x33302f, 0.95], [-3.2, 0.4, 7.45, 1.52, 0x4c2c24, 0.85]]) { M.poser(x, y, z, a); M.tube([[0, 0, -l / 2, 0.13], [0, 0, -l / 6, 0.15], [0, 0, l / 6, 0.145], [0, 0, l / 2, 0.13]], 16, c, { sub: 4 }); M.fin(); }
}

function coussin(M, x, y, z, lx, ly, lz, a, c) {
  M.poser(x, y, z, a); const f = (w) => Math.sign(w) * Math.abs(w) ** 0.42;
  for (const s of [1, -1]) M.nappe(20, 16, (u, v) => { const p = f(Math.cos(u * Math.PI)) * -1, q = f(Math.cos(v * Math.PI)) * -1, b = Math.max(0, (1 - Math.abs(p) ** 3) * (1 - Math.abs(q) ** 3)) ** 0.42, creux = s > 0 ? 0.32 * Math.exp(-(p * p + q * q) * 2.6) : 0; return [p * lx / 2 * (1 - 0.05 * (1 - q * q)), ly / 2 + s * ly / 2 * (b - creux) + 0.004 * Math.sin(p * 21 + q * 5), q * lz / 2 * (1 - 0.05 * (1 - p * p))]; }, (X, Y, Z, u, v) => ton(c, 0.75 + 0.35 * Math.sin(u * 3.1) * Math.sin(v * 3.1)), { envers: s > 0 });
  M.fin();
}

/** Siège bas, coffre long couvert d'une peau d'ours ; traversins de cuir et de laine. */
function siege(M, F, r) {
  const y = ESTRADE.h, z = 5.45;
  M.matiere(m.bois_fonce).boite(0, y, z + 0.06, 1.7, 0.27, 1.0, NOYER, { k: 0.025, n: 4 });
  M.matiere(m.metal); for (const s of [-1, 1]) { M.boite(s * 0.72, y + 0.02, z - 0.446, 0.07, 0.235, 0.014, FER, { k: 0.004 }); }
  const brun = teinte(0x4a3526), roux = teinte(0x7a5a3c), forme = (u, v) => { const X = (u - 0.5) * 2, Y = (v - 0.5) * 2, a = Math.atan2(Y, X); return 1 - Math.hypot(X, Y) / (0.9 + 0.07 * Math.sin(a * 4 + 0.6) + 0.04 * Math.sin(a * 9)); };
  // La peau épouse le siège et retombe devant
  const drape = (u, v) => { const X = (u - 0.5) * 2.25, s = v * 1.75, bz = z - 0.47, by = y + 0.285, d = Math.max(0, Math.abs(X) - 0.86), chute = 0.75; let Z, Y; if (s < chute) { const q = chute - s, k = 0.07, t = Math.min(q, k * 1.57); Z = bz + k - k * Math.sin(t / k) - 0.03 - 0.02 * Math.sin(X * 9); Y = by - k * (1 - Math.cos(t / k)) - Math.max(0, q - k * 1.57); if (Y < y + 0.02) { Z -= y + 0.02 - Y; Y = y + 0.02; } } else { Z = bz + (s - chute); Y = by; } const e = Math.max(0, d); Y = Math.max(y + 0.02, Y - e * 1.4); return [X * (d > 0 ? 0.985 : 1), Y + 0.006 * Math.sin(X * 7 + Z * 5), Z]; };
  F.peau(34, 34, drape, { longueur: 0.055, sens: [0, -0.5, -0.5], contour: forme, couleur: (u, v, h) => meler(brun, roux, 0.2 + 0.45 * h + 0.25 * Math.sin(u * 9 + v * 6)) });
  // Une peau de loup jetée sur l'estrade, devant
  const gris = teinte(0x6d655c), noirci = teinte(0x2d2926), cx = 1.12, cz = 3.62;
  F.peau(26, 34, (u, v) => { const X = (u - 0.5) * 1.05, Z = (v - 0.5) * 1.5, c = Math.cos(0.5), s = Math.sin(0.5); return [cx + X * c - Z * s, y + 0.022 + 0.012 * Math.sin(X * 6 + Z * 4), cz + X * s + Z * c]; }, { longueur: 0.035, sens: [0.2, -0.3, 0.6], contour: (u, v) => { const X = Math.abs(u - 0.5) * 2, Y = (v - 0.5) * 2, patte = Math.exp(-(((Math.abs(Y) - 0.72) / 0.13) ** 2)); return 0.46 + 0.42 * patte - 0.12 * Y * Y * Y * Y - X; }, couleur: (u, v, h) => meler(noirci, gris, 0.15 + 0.6 * h * Math.min(1, Math.abs(u - 0.5) * 3.2 + 0.25)) });
  M.matiere(m.cuir); const rouleau = (x, yy, zz, a, l, k, c) => { M.poser(x, yy + k, zz, a); M.poser(0, 0, 0, 0, Math.PI / 2); M.tour(0, -l / 2, 0, [[0, 0.012], [k * 0.12, 0.004], [k * 0.45, 0], [k * 0.8, 0.018], [k * 0.96, 0.06], [k, 0.13], [k * 0.96, l / 2], [k, l - 0.13], [k * 0.96, l - 0.06], [k * 0.8, l - 0.018], [k * 0.45, l], [k * 0.12, l - 0.004], [0, l - 0.012]], 28, c, { sub: 3, relief: (t, u) => 1 + 0.018 * Math.sin(t * 9) * Math.sin(u * 5) + 0.02 * Math.sin(t * 2 + 1) }); M.fin(); M.fin(); };
  rouleau(1.05, y, z + 0.28, 0.12, 0.95, 0.17, 0x3f2a1d); M.matiere(m.laine); rouleau(-1.08, y, z + 0.2, -0.16, 1.0, 0.175, 0x352c2c); rouleau(0, y + 0.29, z + 0.56, 1.571, 1.5, 0.16, 0x3a231d); rouleau(0.05, y + 0.58, z + 0.63, 1.571, 1.3, 0.13, 0x2a2a30);
}

/** Shatranj : plateau de noyer quadrillé d'ivoire, sans damier (usage de l'époque), pièces tournées sans figures. */
function echiquier(M, r) {
  const y0 = ESTRADE.h + 0.01, z = 3.75, haut = 0.76, c = 0.066, e = 4 * c;
  M.matiere(m.bois_fonce); for (const s of [-1, 1]) for (const t of [-1, 1]) M.tour(s * 0.27, y0, z + t * 0.27, [[0.02, 0], [0.032, 0.015], [0.022, 0.05], [0.03, 0.12], [0.02, 0.2], [0.028, 0.29], [0.024, 0.36]], 14, NOIR, { sub: 3, fil: true });
  M.boite(0, haut - 0.075, z, 0.68, 0.05, 0.68, NOIR, { k: 0.008 }); M.boite(0, haut - 0.03, z, 0.72, 0.03, 0.72, NOYER, { k: 0.007 });
  M.matiere(m.ivoire); const f = 0.0016; for (let i = 0; i <= 8; i++) { const q = -e + i * c, l = i % 8 ? f : f * 2; M.boite(q, haut - 0.0004, z, l, 0.001, 2 * e, ton(IVOIRE, 0.62), { k: 0.0003 }); M.boite(0, haut - 0.0004, z + q, 2 * e, 0.001, l, ton(IVOIRE, 0.62), { k: 0.0003 }); }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) M.tour(a * (e + 0.045), haut, z + b * (e + 0.045), [[0.013, 0], [0.011, 0.002], [0, 0.0035]], 14, ton(IVOIRE, 0.6));
  // Profils : roi et conseiller en dôme, éléphant à deux pointes, cheval au chanfrein coupé, tour fendue, pion
  const P = { roi: [[0.021, 0], [0.0225, 0.006], [0.02, 0.018], [0.0165, 0.034], [0.019, 0.05], [0.0205, 0.062], [0.017, 0.074], [0.008, 0.08], [0.009, 0.086], [0, 0.092]], conseil: [[0.019, 0], [0.02, 0.006], [0.0175, 0.018], [0.015, 0.032], [0.0175, 0.046], [0.0165, 0.056], [0.008, 0.064], [0, 0.067]], piece: [[0.0185, 0], [0.0195, 0.006], [0.0165, 0.02], [0.0155, 0.034], [0.0165, 0.044], [0.011, 0.052], [0, 0.055]], pion: [[0.0145, 0], [0.0155, 0.005], [0.012, 0.014], [0.0095, 0.022], [0.0118, 0.029], [0.0085, 0.036], [0, 0.0385]] };
  const poser = (sorte, x, zz, clair, couche) => {
    const k = 0.86 + 0.2 * r(), coul = clair ? ton(IVOIRE, k) : ton(0x3a2118, k), forme = P[sorte === 'elephant' || sorte === 'cheval' || sorte === 'tour' ? 'piece' : sorte]; M.matiere(clair ? m.ivoire : m.bois_fonce);
    M.poser(x, haut + (couche ? 0.018 : 0.001), z + zz, r() * 0.6 + (clair ? 0 : Math.PI), couche ? 1.45 : 0);
    M.tour(0, 0, 0, forme, 18, coul, { sub: 3 }); if (sorte === 'elephant') for (const s of [-1, 1]) M.tour(s * 0.0075, 0.045, 0, [[0.0065, 0], [0.0055, 0.01], [0, 0.017]], 10, coul); if (sorte === 'cheval') { M.poser(0, 0.043, 0.006, 0, 0.75); M.tour(0, 0, 0, [[0.009, 0], [0.0075, 0.012], [0.004, 0.021], [0, 0.023]], 12, coul); M.fin(); } if (sorte === 'tour') for (const s of [-1, 1]) M.boite(s * 0.0085, 0.044, 0, 0.0075, 0.016, 0.022, coul, { k: 0.003 }); M.fin();
  };
  const cases = (i, j) => [(i - 3.5) * c + (r() - 0.5) * 0.008, (j - 3.5) * c + (r() - 0.5) * 0.008];
  for (const [s, i, j] of [['roi', 4, 7], ['conseil', 3, 6], ['tour', 0, 7], ['tour', 7, 6], ['cheval', 5, 5], ['elephant', 2, 7], ['elephant', 5, 7], ['pion', 0, 5], ['pion', 1, 4], ['pion', 3, 4], ['pion', 4, 5], ['pion', 6, 5], ['pion', 7, 4]]) { const [x, q] = cases(i, j); poser(s, x, q, false); }
  for (const [s, i, j] of [['roi', 2, 0], ['tour', 4, 0], ['cheval', 2, 3], ['elephant', 6, 1], ['pion', 0, 2], ['pion', 1, 1], ['pion', 4, 3], ['pion', 7, 2]]) { const [x, q] = cases(i, j); poser(s, x, q, true); }
  for (const [s, x, q, cl, co] of [['pion', 0.31, 0.2, true, 0], ['pion', 0.315, 0.14, true, 1], ['cheval', 0.3, 0.07, true, 0], ['tour', 0.318, 0, true, 0], ['pion', 0.305, -0.06, true, 0], ['conseil', 0.315, 0.26, true, 0], ['pion', -0.31, -0.2, false, 0], ['pion', -0.305, -0.13, false, 1], ['cheval', -0.312, -0.06, false, 0]]) poser(s, x, q, cl, co);
}

function brasero(M) {
  const { x, y, z, rayon: R } = FEUX.brasero, b = ESTRADE.h; M.matiere(m.metal);
  const v = [[0.03, -0.2], [R * 0.55, -0.17], [R * 0.92, -0.09], [R * 1.1, 0.012], [R * 1.17, 0.03], [R * 1.15, 0.045], [R * 1.06, 0.03], [R * 0.95, -0.04], [R * 0.6, -0.1], [0, -0.12]];
  M.tour(x, y, z, v, 40, (X, Y) => ton(FER, 0.75 + 0.4 * lisse(-0.2, 0.04, Y)), { sub: 2, relief: (a, t) => 1 + 0.008 * Math.sin(a * 7 + t * 9) });
  for (let i = 0; i < 3; i++) { const a = i * PI2 / 3 + 0.4, p = (q, h, k) => [x + Math.cos(a) * q, h, z + Math.sin(a) * q, k]; M.tube([p(R * 0.75, y - 0.12, 0.013), p(R * 1.0, y - 0.2, 0.014), p(R * 0.8, (y + b) / 2, 0.012), p(R * 1.05, b + 0.05, 0.013), p(R * 1.3, b + 0.018, 0.016)], 8, FER, { sub: 5 }); }
  M.tube(Array.from({ length: 25 }, (_, i) => [x + Math.cos(i / 24 * PI2) * R * 0.84, (y + b) / 2 + 0.01, z + Math.sin(i / 24 * PI2) * R * 0.84, 0.008]), 6, FER);
  M.tube([[x + 0.42, b + 0.02, z - 0.35, 0.007], [x + 0.36, b + 0.02, z - 0.05, 0.006], [x + 0.33, b + 0.025, z + 0.2, 0.012]], 6, FER); // tisonnier
}

function lampes(M, r) {
  const huile = (x, y, z, a) => { M.poser(x, y, z, a); M.matiere(m.metal); M.tour(0, -0.05, 0.06, [[0.03, 0], [0.034, 0.005], [0.02, 0.012], [0.045, 0.026], [0.05, 0.036], [0.034, 0.05], [0.012, 0.055], [0.008, 0.062], [0, 0.066]], 22, LAITON, { sub: 2 }); M.tube([[0, -0.02, 0.02, 0.013], [0, -0.012, 0.0, 0.0095], [0, -0.001, -0.004, 0.007]], 10, LAITON, { sub: 3 }); M.tube([[0, -0.01, 0.105, 0.005], [0, 0.012, 0.135, 0.005], [0, -0.012, 0.15, 0.005], [0, -0.032, 0.115, 0.005]], 7, LAITON, { sub: 4 }); M.fin(); };
  const L = FEUX.lampe, b = ESTRADE.h; huile(L.x, L.y, L.z, 0.7);
  M.matiere(m.metal); M.tour(L.x + 0.04, b, L.z + 0.045, [[0.13, 0], [0.13, 0.012], [0.05, 0.03], [0.018, 0.06], [0.014, 0.2], [0.03, 0.235], [0.014, 0.27], [0.012, 0.44], [0.03, 0.47], [0.012, 0.5], [0.075, 0.535], [0.085, 0.548], [0.08, 0.55], [0, 0.546]], 24, ton(LAITON, 0.85), { sub: 2 });
  const G = FEUX.fond; huile(G.x, G.y, G.z, -0.5);
}

/** Butin de Damas, à peine visible : deux coffres, une pile de livres, une aiguière. */
function butin(M, r) {
  const coffre = (x, z, a, l, h, p, c) => {
    M.poser(x, 0.02, z, a); M.matiere(m.bois_fonce).boite(0, 0.05, 0, l, h, p, c, { k: 0.018, n: 5 }); M.boite(0, h + 0.055, 0, l + 0.03, 0.13, p + 0.03, ton(c, 1.1), { k: 0.05, n: 5, deformer: (X, Y, Z) => [X, Y + (Y > 0 ? 0.05 * (1 - (2 * Z / p) ** 2) : 0), Z] });
    M.matiere(m.metal); for (const s of [-0.38, 0, 0.38]) { M.boite(s * l, 0.04, 0, 0.045, h + 0.02, p + 0.014, FER, { k: 0.005 }); M.boite(s * l, h + 0.06, 0, 0.05, 0.135, p + 0.045, FER, { k: 0.03, deformer: (X, Y, Z) => [X, Y + (Y > 0 ? 0.052 * (1 - (2 * Z / p) ** 2) : 0), Z] }); }
    M.boite(0, h - 0.06, -p / 2 - 0.02, 0.12, 0.13, 0.03, LAITON, { k: 0.006 }); for (const s of [-1, 1]) M.boite(s * (l / 2 - 0.08), 0, 0, 0.1, 0.06, p * 0.9, NOIR, { k: 0.01 }); M.fin();
  };
  coffre(-3.45, 8.45, 0.25, 1.25, 0.7, 0.62, 0x3f2b1d); coffre(4.7, 7.6, -0.5, 1.4, 0.62, 0.7, 0x35241a); coffre(6.9, 4.4, -1.2, 1.2, 0.55, 0.6, 0x3a2a1e);
  for (let i = 0; i < 6; i++) { const y = 0.955 + i * 0.062, a = (r() - 0.5) * 0.5; M.poser(-3.9, y - 0.03, 8.5, a); M.matiere(m.cuir).boite(0, 0, 0, 0.3, 0.056, 0.22, [0x3d2119, 0x2b2f38, 0x4a3524, 0x2c3029, 0x3f2a1d, 0x33201b][i], { k: 0.008 }); M.matiere(m.laine).boite(0.006, 0.007, 0, 0.3, 0.042, 0.212, 0x8b7a5c, { k: 0.002 }); M.fin(); }
  M.matiere(m.metal).tour(4.3, 0.87, 7.45, [[0.06, 0], [0.065, 0.012], [0.03, 0.03], [0.075, 0.09], [0.09, 0.15], [0.07, 0.21], [0.03, 0.26], [0.022, 0.33], [0.034, 0.37], [0.03, 0.385], [0, 0.39]], 26, LAITON, { sub: 3 });
}

/** Râtelier de lances, bouclier, carquois ; un étendard à queue de cheval derrière le siège. */
function armes(M, r) {
  M.poser(-7.6, 0, 1.2, 1.35); M.matiere(m.bois_fonce); for (const s of [-1, 1]) M.boite(s * 0.95, 0, 0, 0.09, 1.35, 0.09, NOIR, { fil: 'y', k: 0.012 }); M.boite(0, 1.22, 0.05, 2.1, 0.08, 0.08, NOIR, { k: 0.012 }); M.boite(0, 0.12, 0.12, 2.1, 0.07, 0.2, NOIR, { k: 0.012 });
  for (let i = 0; i < 6; i++) { const x = -0.8 + i * 0.32 + (r() - 0.5) * 0.07, h = 2.35 + r() * 0.25, p = 0.2 + 0.05 * r(); M.matiere(m.bois).tube([[x, 0.15, p, 0.016], [x + 0.01, h * 0.5, p * 0.45, 0.016], [x + (r() - 0.5) * 0.05, h, -0.04, 0.013]], 8, 0x5a4530, { sub: 3 }); M.matiere(m.metal).tour(x + 0.01, h - 0.02, -0.04, [[0.016, 0], [0.018, 0.06], [0.034, 0.11], [0.026, 0.2], [0, 0.34]], 8, 0x8f8b85, { sub: 2 }); }
  M.poser(0.35, 0.72, 0.3, 0, 1.36); M.matiere(m.cuir).tour(0, 0, 0, [[0.33, 0], [0.335, 0.012], [0.3, 0.04], [0.2, 0.085], [0.09, 0.105], [0, 0.11]], 36, 0x3f2a1e, { sub: 2 }); M.matiere(m.metal).tour(0, 0.095, 0, [[0.075, 0], [0.07, 0.02], [0.035, 0.045], [0, 0.052]], 24, 0x8a7a5a, { sub: 2 }); M.tour(0, -0.004, 0, [[0.325, 0], [0.342, 0.008], [0.335, 0.02], [0.318, 0.022]], 36, FER); M.fin(); M.fin();
  // Étendard
  M.matiere(m.bois_fonce).tube([[2.55, 0, 7.75, 0.026], [2.56, 1.7, 7.78, 0.024], [2.55, 3.4, 7.75, 0.02]], 10, NOIR, { sub: 3 }); M.matiere(m.metal).tour(2.55, 3.38, 7.75, [[0.03, 0], [0.06, 0.05], [0.03, 0.1], [0.045, 0.14], [0.012, 0.2], [0, 0.3]], 16, LAITON, { sub: 2 });
  M.matiere(m.poil); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.05 + 0.02 * r(), h = 0.75 + r() * 0.35; M.tube([[2.55 + Math.cos(a) * 0.03, 3.36, 7.75 + Math.sin(a) * 0.03, 0.013], [2.55 + Math.cos(a) * q * 1.7, 3.36 - h * 0.35, 7.75 + Math.sin(a) * q * 1.7, 0.017], [2.55 + Math.cos(a) * q * 1.5, 3.36 - h * 0.75, 7.75 + Math.sin(a) * q * 1.5, 0.012], [2.55 + Math.cos(a) * q, 3.36 - h, 7.75 + Math.sin(a) * q, 0.002]], 5, 0x1d1815, { sub: 3 }); }
}
