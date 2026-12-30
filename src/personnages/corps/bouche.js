// Intérieur de la bouche : une cavité sombre, la langue, les dents du haut. Sans lui, une bouche qui parle est un trou.
import { teinte, virer, eclat } from './batisseur.js';
import { adoucir } from './maths.js';

const LIGNE = 1.5748; // hauteur de la bouche sur le visage de référence
/** Du palais à la gencive du bas : hauteur et recul derrière la lèvre, puis couleur. */
const COUPE = [[0.0052, 0.0095, '#4a201b'], [0.0062, 0.02, '#3a1713'], [-0.004, 0.034, '#2a100d'], [-0.0118, 0.032, '#4a211d'], [-0.0145, 0.023, '#8a4842'], [-0.018, 0.0205, '#5a2823'], [-0.025, 0.032, '#33130f']];

/** q : tête lue par lireTete ou teteFine ; os : rang de la tête. Renvoie une pièce pour Batisseur.brut. */
export function bouche(q, os, matiere, age) {
  const p = [], no = [], c = [], index = [], C = q.canon, pas = q.nb < 6000 ? 0.0062 : 0.0042; // une tête de jeu a moins de points sur les lèvres
  /** Point le plus avancé des lèvres dans la colonne x. */
  const levre = (x) => { let z = -1, y = 0, X = 0, n = 0; for (let i = 0; i < q.nb; i++) { if (C[3 * i + 2] < 0.07 || Math.abs(C[3 * i + 1] - LIGNE) > 0.0075 || Math.abs(C[3 * i] - x) > pas) continue; z = Math.max(z, q.p[3 * i + 2]); y += q.p[3 * i + 1]; X += q.p[3 * i]; n++; } return n ? [X / n, y / n, z] : null; };
  const nappe = (M, lignes, point, couleur) => {
    const b = p.length / 3;
    for (let i = 0; i <= lignes; i++) for (let j = 0; j <= M; j++) { p.push(...point(i, j)); no.push(0, 0, 1); c.push(...couleur(i, j)); }
    for (let i = 0; i < lignes; i++) for (let j = 0; j < M; j++) { const a = b + i * (M + 1) + j, d = a + M + 1; index.push(a, d, a + 1, a + 1, d, d + 1); }
  };
  const X = Array.from({ length: 9 }, (_, j) => -0.021 + 0.042 * (j / 8)), bord = X.map(levre), milieu = bord[4]; if (!milieu || bord.some((e) => !e)) return null;
  const lire = (u) => { const v = u * 8, a = Math.min(7, Math.floor(v)), t = v - a; return [0, 1, 2].map((w) => bord[a][w] + (bord[a + 1][w] - bord[a][w]) * t); };
  nappe(8, COUPE.length - 1, (i, j) => { const e = lire(j / 8), x = (2 * j) / 8 - 1, creux = 1 - 0.55 * x * x; return [e[0], milieu[1] + COUPE[i][0] * (1 - 0.35 * x * x), e[2] - 0.0095 - (COUPE[i][1] - 0.0095) * creux]; }, (i) => teinte(COUPE[i][2]));
  // Dents : une arcade un peu irrégulière, jaunie avec l'âge, dans l'ombre de la lèvre.
  nappe(40, 3, (i, j) => { const u = 0.08 + 0.84 * (j / 40), e = lire(u), x = 2 * u - 1, d = Math.abs(Math.sin(Math.PI * (j / 4))); return [e[0], milieu[1] + 0.004 - 0.0088 * (i / 3) * (0.86 + 0.14 * d) * (1 - 0.2 * x * x), e[2] - 0.0116 - 0.004 * x * x - 0.0004 * (1 - d) - 0.0008 * (i / 3)]; }, (i, j) => { const k = [...teinte('#b9ad95')], x = (2 * j) / 40 - 1; virer(k, '#7d6440', 0.55 * age); virer(k, '#5a2a24', i ? 0 : 0.8); eclat(k, (0.58 + 0.25 * Math.abs(Math.sin(Math.PI * (j / 4))) ** 0.4) * (1 - 0.65 * adoucir(0.35, 1, Math.abs(x)))); return k; });
  const n = p.length / 3, sw = new Float32Array(4 * n), si = new Uint8Array(4 * n); for (let i = 0; i < n; i++) { si[4 * i] = os; sw[4 * i] = 1; }
  return { n, p: Float32Array.from(p), no: Float32Array.from(no), c: Float32Array.from(c), si, sw, m: new Float32Array(n).fill(matiere), index, bouche: true };
}
