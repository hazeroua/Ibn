/** Ce qu'on regarde de près : coffre, plateau gravé, lampe de mosquée, faucon. Les motifs sont découpés, jamais peints au sommet : ils restent nets. */
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';

const PI2 = Math.PI * 2, NOIR = 0x241a14, FER = 0x2e2b29, LAITON = 0x8c6a34, ARGENT = 0x9a958a, NIELLE = 0x1c1712, BOIS = 0x4b3322;

/** Coffre de planches, bardé de fer clouté. ouvert : couvercle rabattu ; dedans(A) remplit, au repère du bord supérieur. */
export function coffre(A, { l = 1, h = 0.45, p = 0.52, ouvert = false, couleur = A.parmi([0x4a3220, 0x3e2a1c, 0x573a24]), dedans = null } = {}) {
  const e = 0.03, n = 3, hp = h / n, bois = (k) => ton(couleur, k); A.matiere(m.bois);
  A.boite(0, 0.05, 0, l - 0.07, ouvert ? h * 0.55 : h - 0.03, p - 0.09, NOIR);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { // trois planches par face : fentes, retrait, teinte propre à chacune
    A.poser(A.r(-0.006, 0.006), 0.045 + i * hp, s * (p / 2 - e / 2 + A.r(-0.003, 0.003)), 0, 0, A.r(-0.004, 0.004)); A.boite(0, 0, 0, l, hp - 0.007, e, bois(A.r(0.6, 1.15)), { k: 0.007 }); A.fin();
    A.boite(s * (l / 2 - e / 2), 0.045 + i * hp, 0, e, hp - 0.007, p - 2 * e, bois(A.r(0.6, 1.05)), { k: 0.007, fil: 'z' });
  }
  for (const s of [-1, 1]) A.boite(s * (l / 2 - 0.08), 0, 0, 0.1, 0.05, p * 0.94, NOIR);
  const clou = (x, y, z) => A.finesse < 1 && A.matiere(m.metal).masse(x, y - 0.007, z, 0.009, 0.009, 0.007, 0x4a4640, { n: 6, bosse: 0 }), dessus = (a, q) => [0.02 + (0.055 + q) * Math.max(0, Math.sin(a)) ** 0.8, p / 2 + (Math.cos(a) * (p + 0.03 + 2 * q)) / 2], X = [-0.4, 0, 0.4].map((k) => k * l);
  for (const x of X) for (const s of [-1, 1]) { A.matiere(m.cuir).boite(x, 0.03, s * (p / 2 + 0.003), 0.045, h + 0.012, 0.008, FER, { k: 0.003 }); if (s > 0) for (const y of [0.09, 0.2, 0.31, 0.42]) if (A.r() > 0.12) clou(x, y * (h / 0.45), p / 2 + 0.009); }
  A.matiere(m.metal).boite(0, h - 0.1, p / 2 + 0.01, 0.12, 0.13, 0.01, 0x7a5c30, { k: 0.004 }); A.matiere(m.cuir).boite(0, h - 0.055, p / 2 + 0.018, 0.014, 0.034, 0.006, 0x0c0a09); // platine et trou de serrure
  A.poser(0, h + 0.045, -p / 2, 0, ouvert ? -1.95 : 0); A.matiere(m.bois);
  const K = 5; for (let i = 0; i < K; i++) { const c = bois(A.r(0.65, 1.15)); A.nappe(2, 2, (u, v) => { const [y, z] = dessus(((i + 0.03 + v * 0.94) / K) * Math.PI, 0); return [(u - 0.5) * (l + 0.03), y, z]; }, c, { uv: (u, v) => [v * 0.12 + i * 0.31, u * l] }); }
  A.boite(0, 0, p / 2, l + 0.02, 0.022, p + 0.02, bois(0.45)); for (const s of [-1, 1]) A.nappe(8, 1, (u, v) => { const [y, z] = dessus(u * Math.PI, 0); return [s * (l / 2 + 0.013), 0.02 + (y - 0.02) * v, z]; }, bois(0.7), { envers: s > 0 });
  A.matiere(m.cuir); for (const x of X) { A.nappe(1, 8, (u, v) => { const [y, z] = dessus(v * Math.PI, 0.007); return [x + (u - 0.5) * 0.05, y, z]; }, FER); } for (const x of X) for (const t of [0.12, 0.35, 0.65]) { const [y, z] = dessus(t * Math.PI, 0.01); clou(x, y, z); } A.fin();
  if (dedans) { A.poser(0, ouvert ? h * 0.72 : h + 0.12, 0); dedans(A, l - 0.12, p - 0.12); A.fin(); }
}

/** Plateau de laiton incrusté d'argent : inscription entre deux filets, six médaillons, rosace. [H] pour l'objet. */
export function plateau(A, { k = 0.32, couleur = LAITON } = {}) {
  const g = A.r(0, 9), fond = (v) => 0.004 + 0.024 * lisse(0.86, 1, v), fin = A.finesse, uv = (u, v) => [Math.cos(u * PI2) * v * 0.07, Math.sin(u * PI2) * v * 0.07];
  A.matiere(m.metal).nappe(52, 9, (u, v) => { const a = u * PI2, q = v * k * (1 + 0.01 * Math.sin(a * 2 + g)); return [Math.cos(a) * q, fond(v), Math.sin(a) * q]; }, (x, y, z, u, v) => ton(couleur, v > 0.95 ? 0.7 : 0.8 + 0.3 * Math.abs(Math.sin(u * 7 + g))), { envers: true, uv }); if (fin > 1) return;
  let e = 0.0012; const anneau = (a, b, c) => { const y = e; e += 0.0004; A.nappe(52, 1, (u, v) => { const q = a + (b - a) * v; return [Math.cos(u * PI2) * q * k, fond(q) + y, Math.sin(u * PI2) * q * k]; }, c, { envers: true, uv }); };
  // Forme en coordonnées polaires autour du plateau : (a, q) → point
  const pt = (a, q) => [Math.cos(a) * q * k, fond(q) + e, Math.sin(a) * q * k], petale = (a, q0, q1, w, c) => A.nappe(6, 2, (u, v) => { const q = q0 + (q1 - q0) * u; return pt(a + ((v - 0.5) * w * Math.sin(Math.PI * u ** 0.75)) / Math.max(0.1, q), q); }, c), disque = (a, q, r, c, n = 14) => { const [x, , z] = pt(a, q); A.nappe(n, 1, (u, v) => [x + Math.cos(u * PI2) * r * k * v, fond(q) + e, z + Math.sin(u * PI2) * r * k * v], c, { envers: true, uv }); };
  anneau(0.6, 0.85, NIELLE); anneau(0.615, 0.63, ARGENT); anneau(0.82, 0.835, ARGENT); anneau(0.33, 0.55, meler(NIELLE, couleur, 0.35)); anneau(0.32, 0.335, NIELLE); anneau(0.545, 0.56, ARGENT); anneau(0, 0.2, NIELLE); e += 0.0006;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI2; disque(a, 0.725, 0.088, couleur); e += 0.0004; disque(a, 0.725, 0.07, NIELLE); e += 0.0004; const [x, y, z] = pt(a, 0.725); A.nappe(12, 1, (u, v) => { const b = u * PI2, q = 0.058 * k * (0.62 + 0.38 * Math.cos(b * 6)) * v; return [x + Math.cos(b) * q, y, z + Math.sin(b) * q]; }, ARGENT, { envers: true, uv }); e -= 0.0008; }
  if (!fin) for (let i = 0; i < 90; i++) { // hampes et ligatures de l'inscription
    const a = (i / 90) * PI2, s = Math.abs(((a / PI2) * 6 + 0.5) % 1 - 0.5); if (s < 0.14) continue; const haut = A.r() < 0.45 ? 0.8 : A.r(0.69, 0.75), w = 0.013; A.nappe(1, 1, (u, v) => pt(a + (u - 0.5) * w, 0.66 + v * (haut - 0.66)), ARGENT, { envers: true, uv }); if (A.r() < 0.75) A.nappe(1, 1, (u, v) => pt(a + u * 0.075, 0.655 + v * 0.02), ARGENT, { envers: true, uv });
  }
  for (let i = 0; i < 16; i++) petale((i / 16) * PI2, 0.35, 0.53, 0.07, i % 2 ? ARGENT : couleur); for (let i = 0; i < 8; i++) petale((i / 8) * PI2, 0.02, 0.19, 0.075, i % 2 ? couleur : ARGENT);
}

/** Lampe de mosquée en verre émaillé : col évasé inscrit, panse à six anses, médaillons. Statut [H] pour l'objet, [P] pour sa présence ici. */
export function lampe_mosquee(A, { h = 0.34, couchee = false, bleu = 0x274a74 } = {}) {
  const e = h / 0.34, or = 0xa47a38, rouge = 0x7a2a1e, verre = 0x9a9276, P = [[0.052, 0], [0.055, 0.01], [0.035, 0.03], [0.034, 0.045], [0.075, 0.085], [0.1, 0.125], [0.098, 0.155], [0.07, 0.19], [0.05, 0.21], [0.058, 0.24], [0.085, 0.3], [0.106, 0.34], [0.1, 0.338], [0.052, 0.235]];
  if (couchee) A.poser(0, 0.105 * e, 0, 0, 0, 1.36); A.matiere(m.ivoire).tour(0, 0, 0, P.map(([a, b]) => [a * e, b * e]), 40, (x, y) => ton(verre, 0.75 + 0.35 * lisse(0, h, y)), { sub: 2 }); if (A.finesse > 1) { if (couchee) A.fin(); return; }
  // Rayon de la paroi à la hauteur y (cm du modèle), même courbe que le tour
  const rayon = (y) => { let i = 0; while (i < 10 && P[i + 1][1] < y) i++; const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]), g = (q) => P[Math.max(0, q)][0], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d))); };
  const pt = (a, y, d) => { const q = (rayon(y) + d) * e; return [Math.cos(a) * q, y * e, -Math.sin(a) * q]; }, bande = (y0, y1, d, c) => A.nappe(40, 3, (u, v) => pt(u * PI2, y0 + (y1 - y0) * v, d), c), trait = (a, y0, y1, w, d, c) => A.nappe(1, 2, (u, v) => pt(a + (u - 0.5) * w, y0 + (y1 - y0) * v, d), c);
  bande(0.248, 0.32, 0.0012, bleu); bande(0.243, 0.249, 0.0018, or); bande(0.319, 0.325, 0.0018, or); bande(0.332, 0.338, 0.0014, rouge); bande(0.205, 0.213, 0.0016, or); bande(0.166, 0.186, 0.0014, bleu); bande(0.112, 0.118, 0.0016, or); bande(0.078, 0.084, 0.0016, or); bande(0.02, 0.026, 0.0016, or);
  const n = A.finesse ? 16 : 44; for (let i = 0; i < n; i++) { const a = (i / n) * PI2, haut = A.r() < 0.5 ? 0.313 : A.r(0.275, 0.292); trait(a, 0.258, haut, 0.05, 0.0024, or); if (A.r() < 0.7) trait(a + 0.07, 0.256, 0.264, 0.13, 0.0026, or); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI2; A.nappe(4, 1, (u, v) => pt(a + (u - 0.5) * 0.26, 0.176 + (v - 0.5) * 0.014 * Math.sin(u * Math.PI), 0.0026), i % 3 ? or : rouge); A.nappe(4, 1, (u, v) => pt(a + (u - 0.5) * 0.3, 0.098 + (v - 0.5) * 0.022 * Math.sin(u * Math.PI), 0.0022), i % 2 ? bleu : rouge); }
  for (let i = 0; i < 6; i++) { // un médaillon entre deux anses
    const b = ((i + 0.5) / 6) * PI2; for (const [r, d, c] of [[0.022, 0.0022, or], [0.0195, 0.003, bleu], [0.0045, 0.0044, rouge]]) A.nappe(14, 1, (u, v) => pt(b + (Math.cos(u * PI2) * r * v) / 0.1, 0.141 + Math.sin(u * PI2) * r * v, d), c);
    for (let j = 0; j < 6; j++) { const t = (j / 6) * PI2, w = 0.0032; A.nappe(4, 1, (u, v) => { const r = 0.005 + 0.012 * u, d = (v - 0.5) * 2 * w * Math.sin(Math.PI * (0.1 + 0.85 * u)); return pt(b + (Math.cos(t) * r - Math.sin(t) * d) / 0.1, 0.141 + Math.sin(t) * r + Math.cos(t) * d, 0.0042); }, or); }
    const a = (i / 6) * PI2, c = Math.cos(a), s = Math.sin(a), q = 0.1 * e; A.tube([[c * q, 0.13 * e, s * q, 0.006], [c * (q + 0.018), 0.15 * e, s * (q + 0.018), 0.006], [c * (q + 0.012), 0.172 * e, s * (q + 0.012), 0.006], [c * 0.084 * e, 0.176 * e, s * 0.084 * e, 0.006]], 5, bleu);
  } if (couchee) A.fin();
}

/** Faucon chaperonné sur son perchoir de campagne. [P] : la chasse au vol est attestée chez Tamerlan, sa présence ici est imaginée. */
export function faucon(A, { h = 1.05 } = {}) {
  A.matiere(m.bois).tour(0, 0, 0, [[0.17, 0], [0.16, 0.03], [0.03, 0.07], [0.022, h * 0.5], [0.03, h - 0.09], [0.02, h - 0.05]], 14, BOIS, { sub: 2 }); A.tube([[-0.24, h - 0.04, 0, 0.02], [0.24, h - 0.04, 0, 0.02]], 8, BOIS); A.matiere(m.cuir).tube([[-0.15, h - 0.04, 0, 0.026], [0.15, h - 0.04, 0, 0.026]], 8, 0x5a3324);
  const y = h - 0.02, DOS = 0x3a3d42, VENTRE = 0xb09c7c, corps = [[0.014, -0.03, 0.01], [0.04, 0.0, 0.012], [0.062, 0.05, 0.014], [0.073, 0.11, 0.01], [0.074, 0.165, 0.002], [0.062, 0.21, -0.004], [0.044, 0.24, -0.002], [0.037, 0.262, 0.004], [0.036, 0.285, 0.008]], rayon = (Y) => { let i = 0; while (i < 7 && corps[i + 1][1] < Y) i++; const t = Math.min(1, Math.max(0, (Y - corps[i][1]) / (corps[i + 1][1] - corps[i][1]))); return [corps[i][0] + (corps[i + 1][0] - corps[i][0]) * t, corps[i][2] + (corps[i + 1][2] - corps[i][2]) * t]; };
  const peau = (a, Y, d = 0) => { const [r, z] = rayon(Y); return [Math.sin(a) * (r + d), Y, z + Math.cos(a) * (r * 0.92 + d)]; };
  A.poser(0, y, 0, A.r(-0.3, 0.3), -0.14); A.matiere(m.laine).nappe(24, 20, (u, v) => peau(u * PI2, -0.03 + v * 0.315), (x, Y, z, u) => meler(VENTRE, DOS, lisse(0.22, 0.3, Math.min(u, 1 - u))), { fermeU: true });
  // Larmes sombres du poitrail, en quinconce, plus serrées vers les culottes
  if (A.finesse < 2) for (let j = 0; j < 11; j++) for (let i = 0; i < 7; i++) { const a = (i - 3 + (j % 2) * 0.5) * 0.36 + A.r(-0.05, 0.05), Y = 0.03 + j * 0.0185 + A.r(-0.003, 0.003), w = 0.0019 + 0.0017 * (j / 11) * A.r(0.7, 1.3), l = 0.015; if (Math.abs(a) < 1.35) A.nappe(2, 2, (u, v) => { const s = Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.8 + 0.1); return peau(a + ((u - 0.5) * w * 2 * s) / rayon(Y)[0], Y - v * l, 0.0014); }, 0x54402e, { envers: true }); }
  // Ailes repliées : épaule bombée, puis les rémiges qui se croisent sur la queue
  for (const s of [-1, 1]) { A.nappe(8, 8, (u, v) => { const a = s * (1.05 + 1.5 * u), Y = 0.215 - v * 0.17; return peau(a, Y, 0.004 + 0.012 * Math.sin(u * Math.PI) * Math.sin(v * 2.6 + 0.4)); }, (x, Y, z, u, v) => ton(DOS, 0.85 + 0.35 * (Math.floor(v * 8 + (u > 0.5 ? 0.5 : 0)) % 2)), { envers: s < 0 });
    for (let i = 0; i < 6; i++) { const x0 = s * (0.071 - i * 0.007), z0 = -0.012 - i * 0.009, long = 0.17 + i * 0.028; A.nappe(3, 6, (u, v) => { const w = 0.017 * Math.sin(Math.PI * Math.min(1, 0.25 + v * 0.74)) ** 0.7; return [x0 - s * v * (0.035 + i * 0.006) + s * (u - 0.5) * w * 0.7, 0.115 - v * long, z0 - 0.022 * v + (u - 0.5) * w * 1.5 - 0.0012 * i]; }, (x, Y, z, u) => ton(DOS, u < 0.2 ? 1.5 : 0.75 + 0.06 * i)); } }
  for (let i = 0; i < 5; i++) A.nappe(2, 7, (u, v) => [(i - 2) * 0.01 * (1 + v * 0.5) + (u - 0.5) * 0.021, 0.02 - v * 0.215, -0.045 - v * 0.03 - 0.001 * Math.abs(i - 2)], (x, Y, z, u, v) => ton(v > 0.93 ? VENTRE : DOS, Math.round(v * 7) % 2 ? 0.7 : 1.25));
  // Tête : chaperon de cuir à œillères bombées, plumet, bec
  const cuir = 0x6e2f22; A.matiere(m.cuir).nappe(16, 8, (u, v) => { const a = u * PI2, b = v * 1.52, q = 0.0405 * Math.cos(b) ** 0.75; return [Math.sin(a) * q, 0.277 + 0.045 * Math.sin(b), 0.012 + Math.cos(a) * q * 1.18]; }, ton(cuir, 1), { fermeU: true });
  for (const s of [-1, 1]) A.masse(s * 0.032, 0.279, 0.024, 0.012, 0.014, 0.017, 0x2f4436, { n: 10, bosse: 0 }); A.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * PI2; return [Math.sin(a) * 0.0405, 0.2775, 0.012 + Math.cos(a) * 0.0475, 0.0028]; }), 4, LAITON);
  A.matiere(m.ivoire).tube([[0, 0.297, 0.05, 0.012], [0, 0.294, 0.066, 0.0095], [0, 0.284, 0.076, 0.005], [0, 0.272, 0.077, 0.001]], 8, 0x4a4e55, { sub: 2 }); A.masse(0, 0.293, 0.053, 0.0115, 0.006, 0.006, 0x9a8234, { n: 8, bosse: 0 });
  A.matiere(m.cuir).tube([[0, 0.316, 0.01, 0.005], [0, 0.332, 0.006, 0.0035]], 5, LAITON); A.matiere(m.poil); for (let i = 0; i < 9; i++) { const a = i * 0.7; A.tube([[0, 0.33, 0.006, 0.002], [Math.cos(a) * 0.01, 0.352, 0.002 + Math.sin(a) * 0.01, 0.003], [Math.cos(a) * 0.02, 0.37, -0.006 + Math.sin(a) * 0.018, 0.0008]], 3, i % 3 ? 0x8a3a26 : 0xa08a60); }
  A.matiere(m.ivoire); for (const s of [-1, 1]) { A.tube([[s * 0.026, 0.02, 0.02, 0.012], [s * 0.027, -0.012, 0.018, 0.0075]], 6, 0x9a8234); for (const d of [-0.35, 0, 0.35]) A.tube([[s * 0.027, -0.012, 0.018, 0.0065], [s * 0.027 + d * 0.03, -0.006, 0.038, 0.006], [s * 0.027 + d * 0.045, -0.024, 0.052, 0.0025]], 5, 0x9a8234); } A.fin();
  // Jets de cuir, grelots, fientes sur le socle
  A.matiere(m.cuir).tube([[0.025, y, 0.02, 0.003], [0.1, y - 0.16, 0.06, 0.003], [0.05, y - 0.32, 0.03, 0.003], [0.02, y - 0.1, 0.02, 0.003]], 4, 0x6a4a30, { sub: 4 }); A.matiere(m.metal); for (const s of [-1, 1]) A.masse(s * 0.03, y - 0.03, 0.03, 0.008, 0.008, 0.008, LAITON, { n: 7, bosse: 0 }); A.matiere(m.ivoire); for (let i = 0; i < 5; i++) A.masse(A.r(-0.16, 0.16), 0.03, A.r(-0.12, 0.12), 0.012, 0.002, 0.016, 0x9a968c, { n: 7, plat: 1 });
}
