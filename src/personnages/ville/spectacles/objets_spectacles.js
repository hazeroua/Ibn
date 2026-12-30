// Les objets des spectacles, modelés sur l'établi des décors. Formes supposées [P] d'après les usages du Maghreb médiéval.
import { lampe_huile } from '../../../monde/decors/objets_camp.js';
import { Etabli, MAT } from '../../../monde/decors/etabli.js';
import { meler } from '../../../monde/damas/mailleur.js';
import { fbm } from '../../../coeur/hasard.js';

const FORMES = {
  /** Tambour de terre cuite, peau de chèvre lacée. Origine au milieu, peau vers +y. [H] pour les tambours de terre */
  darbouka(A) {
    A.matiere(MAT.terre).tour(0, -0.2, 0, [[0.085, 0], [0.078, 0.02], [0.058, 0.1], [0.056, 0.17], [0.09, 0.26], [0.118, 0.33], [0.12, 0.385]], 26, (x, y, z) => meler(0x8a4e30, 0x5a3422, 0.5 + fbm(x * 14, y * 18 + z * 9, 3)), { sub: 3 });
    A.matiere(MAT.peau).tour(0, 0.183, 0, [[0.124, -0.035], [0.124, 0], [0.112, 0.007], [0, 0.008]], 26, (x, y, z) => meler(0xb09a74, 0x7a6040, 0.35 + 1.1 * fbm(x * 12, z * 12, 3)), { sub: 2 });
    A.matiere(MAT.cuir); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = a + 0.26; A.tube([[Math.sin(a) * 0.125, 0.155, Math.cos(a) * 0.125, 0.003], [Math.sin(b) * 0.085, 0.03, Math.cos(b) * 0.085, 0.003], [Math.sin(a + 0.52) * 0.125, 0.155, Math.cos(a + 0.52) * 0.125, 0.003]], 4, 0x4a3424); }
  },
  /** Panier rond du montreur, tressé en colombins ; ouvert, l'intérieur est noir. */
  panier(A, { r = 0.19, h = 0.25 } = {}) {
    A.matiere(MAT.sable); const rang = 11, paille = (x, y, z) => { const b = Math.sin(Math.atan2(x, z) * 26 + y * 60) > 0.2 ? 0.75 : 1.05, k = b * (0.8 + 0.5 * fbm(x * 20, y * 22 + z * 20, 2)); return [0.36 * k, 0.24 * k, 0.11 * k]; };
    for (let i = 0; i < rang; i++) { const t = i / (rang - 1), R = r * (0.78 + 0.34 * Math.sin(0.35 + t * 2.1)), y = 0.013 + t * h; A.tube(Array.from({ length: 25 }, (_, k) => { const a = (k / 24) * 6.4; return [Math.sin(a) * R, y + 0.003 * Math.sin(a * 3 + i), Math.cos(a) * R, 0.0155]; }), 6, i === 3 || i === 7 ? 0x6e2c1e : paille); }
    A.tour(0, 0.01, 0, [[0, 0], [r * 0.85, 0], [r * 0.99, h * 0.5], [r * 0.88, h]], 20, 0x120c08);
    A.nappe(20, 1, (u, v) => { const a = u * 6.2832, R = v ? r * 0.93 : 0; return [Math.sin(a) * R, h * 0.35, Math.cos(a) * R]; }, 0x0c0806);
  },
  couvercle(A, { r = 0.185 } = {}) { A.matiere(MAT.sable); for (let i = 0; i < 8; i++) { const R = r * (1 - i / 8.2); A.tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * 6.4; return [Math.sin(a) * R, 0.012 + 0.055 * (i / 8) ** 0.8, Math.cos(a) * R, 0.0145]; }), 6, i === 2 ? 0x6e2c1e : i % 2 ? 0x9a7a48 : 0x86683c); } A.masse(0, 0.06, 0, 0.022, 0.016, 0.022, 0x5a3a22, { n: 9 }); },
  /** Flûte de roseau à six trous, liée de fil. Embouchure à l'origine, tuyau vers -y. [H] : la chabbaba, dite par Ibn Khaldoun */
  flute(A, { l = 0.42 } = {}) { A.matiere(MAT.bois).tube([[0, 0, 0, 0.0085], [0, -0.03, 0, 0.0105], [0.002, -l * 0.5, 0.001, 0.0115], [0, -l * 0.52, 0, 0.0125], [0, -l * 0.54, 0, 0.0115], [0, -l, 0, 0.0115]], 10, (x, y) => meler(0xa8864a, 0x5c4020, 0.4 + fbm(y * 30, x * 90, 2))); for (let i = 0; i < 6; i++) A.masse(0, -l * (0.4 + i * 0.075), 0.0105, 0.0038, 0.0048, 0.0026, 0x120c08, { n: 6, bosse: 0 }); A.matiere(MAT.laine); for (const y of [0.05, 0.34, 0.93]) A.tour(0, -l * y, 0, [[0.0125, -0.006], [0.014, 0], [0.0125, 0.006]], 10, 0x7a2c1e); },
  /** La caisse du singe : quatre planches fatiguées, un bord mordu. */
  caisse_singe(A) {
    A.matiere(MAT.bois); const c = (x, y, z) => meler(0x7a5a38, 0x35241a, 0.35 + 1.1 * fbm(x * 4 + y * 26, z * 5 + y * 9, 3)); for (let i = 0; i < 3; i++) { const y = 0.012 + i * 0.094; A.boite(0, y, -0.3, 0.5, 0.086, 0.02, c); A.boite(0, y, 0.3, 0.5, 0.086, 0.02, c); A.boite(-0.24, y, 0, 0.02, 0.086, 0.58, c, { fil: 'z' }); A.boite(0.24, y, 0, 0.02, 0.086, 0.58, c, { fil: 'z' }); }
    for (let i = 0; i < 4; i++) A.poser(-0.19 + i * 0.127, 0.29 + 0.003 * (i % 2), 0.004 * i, 0.012 * (i - 1.5)).boite(0, 0, 0, 0.12, 0.018, 0.64, c, { fil: 'z' }).fin(); A.matiere(MAT.metal); for (const x of [-0.2, 0.2]) for (const z of [-0.29, 0.29]) A.masse(x, 0.311, z, 0.005, 0.003, 0.005, 0x2a2420, { n: 6 });
  },
  /** La caisse, avec la fève et le caillou posés dessus : un seul objet. La noix reste à part, il la mange. */
  caisse_garnie(A) { FORMES.caisse_singe(A); A.poser(0, 0.312, -0.165, 1.9); FORMES.feve(A); A.fin(); A.poser(0.09, 0.312, -0.165, 3.8); FORMES.caillou(A); A.fin(); },
  noix(A) { A.matiere(MAT.bois).masse(0, 0.016, 0, 0.019, 0.017, 0.016, (x, y, z) => meler(0x8a6238, 0x4a2f1a, 0.4 + 1.4 * fbm(x * 160, y * 90 + z * 160, 2)), { n: 14, bosse: 0.16 }); },
  feve(A) { A.matiere(MAT.sable).tube([[-0.014, 0.007, 0.002, 0.004], [-0.009, 0.0075, -0.001, 0.0075], [0, 0.0075, -0.003, 0.0085], [0.009, 0.0075, -0.001, 0.0075], [0.014, 0.007, 0.002, 0.004]], 9, 0x8c7440); },
  caillou(A) { A.matiere(MAT.sable).masse(0, 0.011, 0, 0.02, 0.012, 0.016, 0x5c5a58, { n: 12, bosse: 0.1 }); },
  /** Corde molle, de l'origine à (x, y, z), qui traîne par terre au milieu. */
  corde(A, { x = 1, y = 0, z = 0, sol = 0 } = {}) { A.matiere(MAT.laine).tube(Array.from({ length: 22 }, (_, i) => { const t = i / 21, bas = 4 * t * (1 - t); return [x * t + 0.05 * Math.sin(t * 9) * bas, Math.max(sol + 0.006, y * t - 0.9 * bas), z * t + 0.07 * Math.sin(t * 6 + 1) * bas, 0.0055]; }), 6, (a, b, c) => meler(0x9a7c50, 0x5a4228, 0.5 + 0.5 * Math.sin((a + b + c) * 190))); },
  /** La lampe des veillées : une lampe à huile sur un pot retourné. La flamme est à (0, 0.4, 0.15). */
  lampe(A) { A.matiere(MAT.terre).tour(0, 0, 0, [[0.14, 0], [0.145, 0.03], [0.12, 0.18], [0.09, 0.3], [0, 0.31]], 24, (x, y, z) => meler(0x8a5a3a, 0x4a2e1e, 0.4 + 1.2 * fbm(x * 9 + y * 14, z * 9, 3)), { sub: 2 }); A.poser(0, 0.308, 0).taille(1.6); lampe_huile(A); A.fin(); },
  /** Petit tapis usé du montreur. */
  tapis_use(A, { l = 1.1, p = 0.8, couleur = 0x6a3426 } = {}) { A.matiere(MAT.tapis).drap(0, 0, l, p, (x, y, z) => { const b = Math.abs(Math.sin(z * 13)) > 0.86 ? 0x9a7c48 : Math.abs(x) > l * 0.42 ? 0x2c3148 : couleur; return meler(b, 0x7c6a50, 0.35 + 0.6 * fbm(x * 5, z * 5, 3)); }, { plis: 0.012, nu: 26, nv: 20 }); },
  /** Cithare trapézoïdale, posée sur les genoux ; les cordes courent d'un bord à l'autre. [H] pour l'instrument, [P] pour la forme. */
  cithare(A) {
    A.matiere(MAT.bois); const L = (z) => 0.62 - 0.9 * (z + 0.13), e = 0.055, bord = (x, y, z) => { const n = fbm(x * 9, z * 30, 3); return meler(0x6e4424, 0x3c2412, 0.4 + n); };
    A.nappe(14, 8, (u, v) => { const z = -0.13 + 0.26 * v, l = L(z); return [(0.5 - u) * l - 0.02, e, z]; }, (x, y, z) => meler(0xa87c48, 0x7a5630, 0.4 + 1.1 * fbm(x * 5, z * 40, 3)));
    for (const [z, l] of [[-0.13, L(-0.13)], [0.13, L(0.13)]]) A.boite(-0.02, 0, z, l, e + 0.008, 0.014, bord);
    for (const s of [-1, 1]) A.tube([[s * L(-0.13) / 2 - 0.02, e * 0.5, -0.13, 0.03], [s * L(0.13) / 2 - 0.02, e * 0.5, 0.13, 0.03]], 8, bord);
    A.boite(-0.02, 0, 0, L(0) * 0.96, 0.012, 0.25, 0x3a2414); A.matiere(MAT.ivoire).tube([[0.17, e + 0.008, -0.12, 0.007], [0.13, e + 0.008, 0.12, 0.006]], 6, 0xb8a884);
    for (const [x, z] of [[-0.06, 0.02], [0.05, -0.03]]) { A.matiere(MAT.bois); A.tour(x, e + 0.0012, z, [[0, 0], [0.026, 0.0005], [0.027, 0.0015], [0.03, 0.001]], 18, 0x140c08); }
    A.matiere(MAT.metal); for (let i = 0; i < 18; i++) { const z = -0.115 + i * 0.0135, l = L(z) / 2 - 0.012; A.tube([[-l - 0.02, e + 0.006, z, 0.0011], [0.15, e + 0.016, z, 0.0011], [l - 0.02, e + 0.006, z, 0.0011]], 3, i % 3 ? 0xb09a6c : 0x8a7248); }
    A.matiere(MAT.bois); for (let i = 0; i < 9; i++) { const z = -0.115 + i * 0.027; A.tube([[-L(z) / 2 - 0.012, e, z, 0.005], [-L(z) / 2 - 0.02, e + 0.03, z, 0.004]], 5, 0x2a1a10); }
  },
  /** Fourneau de terre, sa bassine de cuivre, l'huile brune à ras, la braise par la bouche. */
  fourneau(A) {
    A.matiere(MAT.terre).tour(0, 0, 0, [[0.4, 0], [0.42, 0.06], [0.37, 0.2], [0.35, 0.42], [0.335, 0.55], [0.3, 0.565], [0.27, 0.5]], 34, (x, y, z) => { const n = fbm(x * 7, y * 9 + z * 7, 3), suie = Math.max(0, 1 - Math.hypot(x, (y - 0.24) * 0.9, z + 0.4) * 2.6) + Math.max(0, y - 0.4) * 3; return meler(meler(0x7a5238, 0x4e3422, 0.4 + n), 0x0e0a08, Math.min(0.92, suie)); }, { sub: 3, relief: (a, v) => 1 + 0.03 * fbm(Math.cos(a) * 2, Math.sin(a) * 2 + v * 3, 3) });
    A.poser(0, 0.2, -0.39, 0, 0); A.nappe(16, 5, (u, v) => { const a = u * 6.2832; return [Math.cos(a) * 0.12 * (1 - v), Math.sin(a) * 0.09 * (1 - v) + (Math.sin(a) > 0 ? 0.02 * (1 - v) : 0), 0.06 * v - 0.012]; }, 0x070504, { fermeU: true }); A.fin();
    A.matiere(MAT.metal).tour(0, 0.5, 0, [[0, -0.05], [0.2, -0.03], [0.3, 0.04], [0.335, 0.115], [0.355, 0.12], [0.352, 0.128], [0.325, 0.122], [0.3, 0.06]], 40, (x, y, z) => meler(0x8a4e2c, 0x1a100c, 0.5 + 0.9 * fbm(x * 9, z * 9 + y * 20, 3)), { sub: 2 });
    for (const s of [-1, 1]) A.tube([[s * 0.35, 0.6, -0.06, 0.009], [s * 0.42, 0.63, -0.03, 0.01], [s * 0.42, 0.63, 0.03, 0.01], [s * 0.35, 0.6, 0.06, 0.009]], 6, 0x5a3420, { sub: 3 });
    A.matiere(MAT.satin).tour(0, 0.588, 0, [[0.318, 0], [0.2, 0.001], [0, 0.001]], 36, (x, y, z) => { const n = fbm(x * 16, z * 16, 3); return [0.24 + 0.16 * n, 0.105 + 0.08 * n, 0.012]; });
    for (let i = 0; i < 9; i++) { A.matiere(MAT.bois); const a = A.r(-0.7, 0.7); A.tube([[Math.sin(a) * 0.36, 0.05 + A.r(0, 0.05), -0.3 - A.r(0, 0.1), 0.017], [Math.sin(a) * 0.62, 0.02 + A.r(0, 0.04), -0.55 - A.r(0, 0.25), 0.014]], 6, A.parmi([0x4a3626, 0x5c4632, 0x382a20])); }
  },
  /** La jatte de pâte, gonflée, luisante d'huile, sur un trépied bas. */
  pate(A) {
    A.matiere(MAT.bois); for (let i = 0; i < 3; i++) { const a = i * 2.1; A.tube([[Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, 0.02], [Math.sin(a) * 0.13, 0.5, Math.cos(a) * 0.13, 0.018]], 7, 0x4e3826); }
    A.matiere(MAT.terre).tour(0, 0.48, 0, [[0.09, 0], [0.18, 0.06], [0.235, 0.15], [0.245, 0.158], [0.225, 0.15]], 30, (x, y, z) => meler(0x8a5a3c, 0x5e3e2a, 0.4 + fbm(x * 9, z * 9 + y * 12, 3)), { sub: 2 });
    A.matiere(MAT.satin).nappe(26, 8, (u, v) => { const a = u * 6.2832, r = 0.228 * v; return [Math.sin(a) * r, 0.625 + 0.055 * (1 - v * v) + 0.022 * fbm(Math.sin(a) * r * 14, Math.cos(a) * r * 14, 2) * (1 - v), Math.cos(a) * r]; }, (x, y, z) => meler(0xc8b080, 0xa8905c, 0.4 + fbm(x * 12, z * 12, 2)), { envers: true });
    A.matiere(MAT.laine).drap(0.2, 0.05, 0.3, 0.34, 0x9a917c, { sur: (x, z) => 0.645 - 2.4 * Math.max(0, Math.hypot(x, z) - 0.245), plis: 0.014, nu: 16, nv: 14 });
  },
  /** Beignet : un anneau tordu, doré, plus pâle à la ceinture. */
  beignet(A) { const g = A.r(0, 40); A.matiere(MAT.cuir).nappe(22, 12, (u, v) => { const a = -u * 6.2832, b = v * 6.2832, R = 0.041 + 0.005 * fbm(Math.cos(a) * 1.6 + g, Math.sin(a) * 1.6, 2), r = 0.0195 + 0.006 * fbm(Math.cos(a) * 1.5 + g, Math.sin(a) * 1.5, 2); return [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(b) * r * 0.86, Math.sin(a) * (R + Math.cos(b) * r)]; }, (x, y, z) => { const n = fbm(x * 50, z * 50 + y * 40, 3); return meler(meler(0xb4702c, 0x7c421a, 0.45 + n), 0xd8b070, Math.max(0, 0.75 - Math.abs(y) * 75)); }, { fermeU: true, envers: true }); },
  /** Vase de faïence blanche, peint au bleu et au vert, comme on en vendait le lait à Fès [H]. */
  lait(A, { k = 1, decor = 0 } = {}) {
    A.poser(0, 0, 0).taille(k); A.matiere(MAT.satin).tour(0, 0, 0, [[0.06, 0], [0.066, 0.012], [0.062, 0.03], [0.11, 0.1], [0.128, 0.17], [0.11, 0.24], [0.068, 0.29], [0.064, 0.325], [0.086, 0.35], [0.08, 0.352], [0.056, 0.325]], 34, (x, y, z) => {
      const a = Math.atan2(x, z), n = fbm(x * 14, y * 14 + z * 14, 3); let c = meler(0xc8c0ac, 0xa49a84, 0.35 + n); const bleu = 0x24406a, vert = 0x3c6a50, bord = Math.abs(y - 0.24) < 0.006 || Math.abs(y - 0.1) < 0.006 || y > 0.338;
      if (bord) c = meler(c, bleu, 0.8); if (y > 0.108 && y < 0.232) { const q = (y - 0.17) / 0.062, w = Math.cos(a * (decor ? 6 : 8) + (decor ? q * 2.2 : 0)), l = decor ? 1 - Math.abs(w) * 2.4 : Math.abs(q) + Math.abs(w) - 0.92; if (decor ? l > 0.2 : Math.abs(l) < 0.13) c = meler(c, bleu, 0.78); else if (!decor && l < -0.55) c = meler(c, vert, 0.75); }
      return meler(c, 0x6a5a44, Math.max(0, n - 0.22) * 1.6);
    }, { sub: 3 }); A.tour(0, 0.318, 0, [[0.058, 0], [0, 0.001]], 22, 0xd4ccb8);
    A.tube([[0.1, 0.225, 0, 0.011], [0.155, 0.27, 0, 0.011], [0.14, 0.325, 0, 0.01], [0.075, 0.335, 0, 0.009]], 8, 0xb4ac96, { sub: 3 }); A.fin();
  },
  /** Grenades en tas, une ouverte, les grains qui luisent. */
  grenades(A) {
    const fruit = (x, y, z, r, ouvert = false) => { A.poser(x, y, z, A.r(0, 6), A.r(-0.5, 0.5), A.r(-0.4, 0.4)); A.matiere(MAT.cuir).nappe(14, 9, (u, v) => { const a = -u * 6.2832, b = (v - 0.5) * PI_, q = 1 + 0.035 * Math.cos(a * 6); let yy = Math.sin(b) * r * 0.94; if (ouvert && yy > r * 0.2) yy = r * 0.2 - 0.004; return [Math.cos(a) * Math.cos(b) * r * q, yy, Math.sin(a) * Math.cos(b) * r * q]; }, (a, b, c) => meler(meler(0x8a2c1c, 0xa8682c, 0.35 + fbm(a * 22 + x * 9, c * 22 + b * 18, 2)), 0x5a2416, 0.2), { fermeU: true });
      if (ouvert) { A.matiere(MAT.satin); for (let i = 0; i < 44; i++) { const q = r * 0.82 * Math.sqrt(A.r()), a = A.r(0, 6.28); A.masse(Math.sin(a) * q, r * 0.17, Math.cos(a) * q, 0.0058, 0.0065, 0.0052, A.parmi([0x8e1420, 0x6e0c18, 0xa82030]), { n: 5, bosse: 0.05 }); } } else A.tube([[0, r * 0.88, 0, r * 0.24], [0, r * 1.1, 0, r * 0.2], [0, r * 1.28, 0, r * 0.28]], 6, 0x7a4020); A.fin(); };
    for (let y = 0; y < 3; y++) for (let i = 0; i < 4 - y; i++) for (let j = 0; j < 3 - y; j++) fruit((i - (3 - y) / 2) * 0.092 + A.r(-0.006, 0.006), 0.045 + y * 0.075, (j - (2 - y) / 2) * 0.092 + A.r(-0.006, 0.006), 0.044 * A.r(0.9, 1.12)); fruit(-0.24, 0.028, 0.17, 0.047, true); fruit(-0.33, 0.028, 0.08, 0.045, true);
  },
  /** Coupe de terre vernissée, pleine de rouge. */
  gobelet(A) { A.matiere(MAT.satin).tour(0, -0.035, 0, [[0.02, 0], [0.023, 0.006], [0.034, 0.03], [0.041, 0.062], [0.043, 0.07], [0.038, 0.069], [0.035, 0.055]], 20, (x, y, z) => meler(0x3e6650, 0x24402f, 0.4 + fbm(x * 40, z * 40 + y * 30, 2)), { sub: 2 }); A.tour(0, 0.02, 0, [[0.0365, 0], [0, 0.0005]], 16, 0x5e0a14); },
  gobelets(A) { for (const [x, z] of [[0, 0], [0.1, 0.05], [0.03, 0.12], [-0.08, 0.1]]) { A.poser(x, 0.036, z, A.r(0, 6)); FORMES.gobelet(A); A.fin(); } },
  /** Peaux de grenade jetées sous l'étal, et ce qui a coulé. */
  ecorces(A) { A.matiere(MAT.cuir); for (let i = 0; i < 17; i++) { const x = A.r(-0.7, 0.7), z = A.r(-0.35, 0.45), r = A.r(0.025, 0.045); A.poser(x, 0.006, z, A.r(0, 6), A.r(-0.7, 0.7)); A.nappe(8, 4, (u, v) => { const a = -u * 4.2, b = v * 1.3; return [Math.cos(a) * Math.sin(b) * r, r * (1 - Math.cos(b)), Math.sin(a) * Math.sin(b) * r]; }, i % 3 ? 0x7a2c1c : 0xa8783c, { envers: true }); A.fin(); } A.matiere(MAT.terre); for (let i = 0; i < 5; i++) A.masse(A.r(-0.5, 0.5), 0.002, A.r(-0.3, 0.3), A.r(0.04, 0.12), 0.003, A.r(0.03, 0.08), 0x3a1410, { n: 10, bosse: 0.3 }); },
  /** Outre de chèvre portée au dos, le col sous le bras, encore du poil. */
  outre(A) {
    A.matiere(MAT.cuir).nappe(20, 16, (u, v) => { const a = -u * 6.2832, b = (v - 0.5) * PI_, r = 0.165 * Math.cos(b) ** 0.62 * (1 + 0.1 * fbm(Math.cos(a) * 1.5, Math.sin(a) * 1.5 + v * 3, 2)); return [Math.sin(b) * 0.3 + 0.05 * v, -0.06 * Math.cos(b) + Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.8]; }, (x, y, z) => meler(0x4a3020, 0x221610, 0.45 + fbm(x * 9, y * 14 + z * 9, 3)), { fermeU: true, envers: true });
    A.tube([[0.3, 0.02, 0, 0.05], [0.37, 0.09, 0.06, 0.032], [0.4, 0.12, 0.14, 0.026], [0.4, 0.11, 0.2, 0.03]], 10, 0x3a2418, { sub: 3 }); A.tube([[0.39, 0.115, 0.15, 0.03], [0.4, 0.115, 0.165, 0.031]], 8, 0x8a7448);
    A.tube([[-0.26, 0.06, 0.02, 0.012], [-0.2, 0.3, 0.12, 0.012], [-0.02, 0.36, 0.33, 0.012], [0.14, 0.2, 0.36, 0.012], [0.27, 0.05, 0.2, 0.012]], 6, 0x5a4028, { sub: 4 });
  },
  tasse(A) { A.matiere(MAT.metal).tour(0, -0.03, 0, [[0.018, 0], [0.036, 0.012], [0.046, 0.035], [0.049, 0.046], [0.045, 0.045], [0.034, 0.014]], 20, (x, y, z) => meler(0x9a6234, 0x4a2c18, 0.4 + fbm(x * 40, z * 40 + y * 60, 2)), { sub: 2 }); A.matiere(MAT.satin).tour(0, 0.004, 0, [[0.043, 0], [0, 0.0004]], 16, 0x3a4a48); },
  /** Échiquier d'étoffe, et des pièces sans visage, tournées dans l'os et le bois sombre, comme on les faisait [H]. */
  echiquier(A) {
    A.matiere(MAT.laine).nappe(48, 48, (u, v) => { const x = (u - 0.5) * 0.52, z = (v - 0.5) * 0.52; return [x, 0.006 + 0.004 * fbm(x * 9, z * 9, 2), z]; }, (x, y, z, u, v) => { const q = (Math.floor(u * 8.6 - 0.3) + Math.floor(v * 8.6 - 0.3)) & 1, bord = Math.min(u, 1 - u, v, 1 - v) < 0.035; return meler(bord ? 0x5a2418 : q ? 0x9a8c6c : 0x5e3022, 0x6a5844, 0.3 + 0.7 * fbm(x * 14, z * 14, 3)); }, { envers: true });
    const c = 0.0605, P = [[0, 0, 0], [1, 0, 4], [4, 0, 5], [5, 1, 0], [2, 2, 0], [6, 1, 0], [3, 3, 0], [6, 0, 3], [0, 1, 0]], N = [[7, 7, 3], [3, 7, 5], [2, 6, 0], [5, 6, 0], [6, 5, 4], [4, 4, 0], [0, 6, 0], [1, 7, 4]];
    for (const [l, teinte] of [[P, 0xb4a684], [N, 0x2c1c14]]) for (const [i, j, s] of l) { const x = (i - 3.5) * c + A.r(-0.006, 0.006), z = (j - 3.5) * c + A.r(-0.006, 0.006), h = [0.026, 0.03, 0, 0.034, 0.036, 0.05][s], r = s === 5 ? 0.017 : 0.0135; A.matiere(MAT.ivoire).tour(x, 0.008, z, [[r, 0], [r * 1.05, h * 0.2], [r * 0.72, h * 0.62], [r * 0.8, h * 0.8], [r * 0.45, h], [0, h * 1.02]], 12, teinte, { sub: 2 }); if (s === 4) A.masse(x, 0.008 + h * 0.75, z + 0.011, 0.006, 0.006, 0.009, teinte, { n: 7 }); if (s === 3) A.boite(x, 0.008 + h * 0.9, z, 0.02, 0.008, 0.007, teinte); }
    for (let i = 0; i < 6; i++) A.masse(0.34 + A.r(-0.03, 0.03), 0.012, A.r(-0.12, 0.12), 0.011, 0.011, 0.011, i % 2 ? 0xb4a684 : 0x2c1c14, { n: 7 });
  },
};
/** Trop petits pour qu'on voie leur ombre : ils ne la calculent pas. */
const SANS_OMBRE = new Set(['couvercle', 'flute', 'noix', 'corde', 'beignet', 'gobelet', 'tasse']);
const PI_ = Math.PI, memo = new Map();
/** Les mêmes, sous le nom que lisent les scènes (accessoires_scenes.js). */
export const DECORS_SPECTACLES = Object.fromEntries(Object.entries(FORMES).map(([n, f]) => ['sp_' + n, f]));
DECORS_SPECTACLES.gobelets = FORMES.gobelets; // demandé sous ce nom par la porte de nuit (vivant/porte_nuit.js)
/** Un objet à tenir ou à poser ; la forme est partagée. */
export function fabriquer(nom, o = {}, finesse = 0) {
  const cle = nom + finesse + JSON.stringify(o); let m = memo.get(cle); if (m) return m.clone();
  const A = new Etabli({ finesse, graine: 21 + nom.length }); FORMES[nom](A, o); m = A.maille({ ombre: !SANS_OMBRE.has(nom), nom: 'spectacle:' + nom }); memo.set(cle, m); return m;
}

