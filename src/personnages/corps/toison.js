// Chèvre, mouton, chien, chat vus de près : une seule peau tendue sur la chair (chair_bete.js) et de vraies mèches de poil ou de laine.
// Tout vient de la même fiche que le modèle simple : de loin, rien ne change et rien ne coûte de plus.
import { eclat, nuance, teinte, virer } from './batisseur.js';
import { MEMBRES } from './quadrupede.js';
import { BANDE } from './matiere.js';
import { TAU, adoucir, bosse, mixer } from './maths.js';
import { bruit } from './cheval_chair.js';
import { creerChair, suite } from './chair_bete.js';
import { Meches, croix, unite } from './cheval_crins.js';

/** Chair tirée de la fiche d'une bête ; les reliefs suivent les articulations, en proportion de la hauteur de hanche. */
export function chairDe(f) {
  const m = f.mesures, H = m.hanche[1], g = f.relief ?? 1, n = f.cou.length - 1, axe = [-Math.cos(f.incl), -Math.sin(f.incl)], A = m.ant, P = m.post, K = (l, v, x) => [x, f.nuque[0] + axe[0] * l + axe[1] * v, f.nuque[1] + axe[1] * l - axe[0] * v];
  const membre = (R, x) => R.map(([y, z, rx, av, ar, q]) => [y, z, x * (q < 0.1 ? 0.62 : q < 0.7 ? 0.9 : 1), q < 0.1 ? rx * 0.85 : rx, q < 0.1 ? av * 0.7 : av, q < 0.1 ? ar * 0.7 : ar]);
  const L = f.corps[Math.floor(f.corps.length / 2)][2], bout = f.tete[f.tete.length - 1][0], o = f.oeil, degres = Math.atan2(-axe[1], -axe[0]) * (180 / Math.PI) + 90;
  return creerChair({
    m, nuque: f.nuque, axe, tete: f.tete, cou1: [0.13 * n, 0.5 * n], cou2: [0.4 * n, 0.72 * n], crane: [0.76 * n, 1.12 * n],
    tronc: f.corps.map(([z, y, rx, av, ar]) => [y, z, 0, rx, av, ar]), cou: f.cou.map(([y, z, rx, av, ar]) => [y, z, 0, rx, ar, av]), ant: membre(f.ant, A.x), post: membre(f.post, P.x),
    muscles: [
      // Omoplate, creux derrière l'épaule, flanc rentré, pointe de la hanche, cuisse, creux de la fesse
      [[L * 0.8, m.epaule[1] * 1.02, m.epaule[2] - 0.02 * H], [0.1 * H, 0.2 * H, 0.08 * H], 160, 0.022 * H * g], [[L, m.epaule[1] * 0.96, m.epaule[2] - 0.22 * H], [0.1 * H, 0.17 * H, 0.05 * H], 170, -0.018 * H * g], [[L, m.hanche[1] * 0.93, m.hanche[2] + 0.23 * H], [0.09 * H, 0.13 * H, 0.08 * H], 10, -0.03 * H * g],
      [[L * 0.7, m.hanche[1] * 1.12, m.hanche[2] + 0.09 * H], [0.06 * H, 0.04 * H, 0.05 * H], 0, 0.02 * H * g], [[P.x * 1.15, mixer(P.y[0], P.y[1], 0.4), P.z[0] - 0.02 * H], [0.07 * H, 0.15 * H, 0.08 * H], 10, 0.018 * H * g],
      // Genou, tendon du jarret, gouttière des canons
      [[A.x, A.y[1], A.z[1] + 0.035 * H], [0.025 * H, 0.03 * H, 0.016 * H], 0, 0.007 * H], [[P.x, P.y[2] + 0.05 * H, P.z[2] + 0.035 * H], [0.014 * H, 0.06 * H, 0.012 * H], 40, -0.007 * H],
      // Orbite, joue, narines, commissure
      ...(o ? [[K(o[0], o[1], o[2] * 1.02), [o[3] * 0.9, o[3] * 1.5, o[3] * 1.2], degres, -o[3] * 0.3], [K(o[0] * 0.9, o[1] + o[3] * 1.35, o[2] * 0.95), [o[3], o[3] * 1.6, o[3] * 0.7], degres, o[3] * 0.3]] : []),
      // Côtes devinées sous le poil ras
      ...Array.from({ length: f.cotes ?? 0 }, (_, i) => [[L, m.epaule[1] * 0.98, m.epaule[2] - (0.2 + 0.085 * i) * H], [0.12 * H, 0.17 * H, 0.017 * H], 168 + 3 * i, -0.011 * H]),
      [K(bout * 0.95, bout * 0.045, bout * 0.05), [bout * 0.03, bout * 0.05, bout * 0.022], degres, -bout * 0.022],
    ],
  });
}

/** Robe d'un point de la peau, la même pour tous les morceaux : les raccords ne se voient pas. */
function robeDe(f, C, c, dos, ventre) {
  const H = f.mesures.hanche[1], bout = f.tete[f.tete.length - 1][0], large = Math.max(...f.tete.map((t) => Math.max(t[2], t[3]))) * 1.7, k = [0, 0, 0], mi = (f.mesures.hanche[2] + f.mesures.epaule[2]) / 2;
  // Teintes du bas des membres, de haut en bas
  const bas = [f.post, f.ant].map((R) => R.map((r) => [r[0], c[r[6]] || r[6] || null]));
  return (x, y, z, nx, ny) => {
    const b1 = bruit((x * 7) / H, (y * 7) / H, (z * 7) / H), b2 = bruit((x * 26) / H, (y * 26) / H, (z * 26) / H), l = C.longTete(y, z), v = C.hautTete(y, z), t = teinte(c.robe), tete = adoucir(-0.03 * H, 0.05 * H, l) * adoucir(large, large * 0.75, Math.abs(v)) * (z > f.mesures.epaule[2] ? 1 : 0);
    k[0] = t[0]; k[1] = t[1]; k[2] = t[2];
    virer(k, dos, 0.75 * adoucir(0.45, 0.95, ny) * (1 - tete)); virer(k, ventre, 0.85 * adoucir(-0.15, -0.85, ny) * adoucir(0.55 * H, 0.75 * H, y) * (1 - tete)); f.peindre?.(z, ny, k, Math.atan2(x, ny + 1e-4));
    const R = bas[z > mi ? 1 : 0]; if (y < R[0][0] * 0.8) { let i = R.length - 1; while (i > 0 && R[i - 1][0] < y) i--; const a = R[Math.max(0, i - 1)], b = R[i], q = Math.min(1, Math.max(0, (a[0] - y) / Math.max(1e-4, a[0] - b[0]))); if (a[1] || b[1]) virer(k, (q < 0.5 ? a[1] || b[1] : b[1] || a[1]), (a[1] ? 1 - q : 0) + (b[1] ? q : 0)); }
    if (tete > 0) { if (c.face) virer(k, c.face, tete); if (f.masque) { const a = Math.atan2(x, v), s = [k[0], k[1], k[2]]; f.masque(l / bout, a, k); for (let i = 0; i < 3; i++) k[i] = mixer(s[i], k[i], tete); } virer(k, c.nez, tete * adoucir(bout * 0.7, bout * 0.94, l)); if (f.oeil) eclat(k, 1 - 0.35 * tete * bosse((l - f.oeil[0]) ** 2 + (v - f.oeil[1]) ** 2, f.oeil[3] * 1.5)); }
    // Poussière des pattes, taches et ombre entre les membres
    virer(k, '#8c7658', (0.08 + 0.22 * b1) * adoucir(0.3 * H, 0.04 * H, y)); eclat(k, (0.84 + 0.2 * b1 + 0.16 * b2) * (1 + (7 / H) * Math.max(-0.03 * H, Math.min(0.02 * H, C.muscle(x, y, z)))) * (1 - 0.3 * adoucir(0.1 * H, 0.02 * H, Math.abs(x)) * adoucir(0.8 * H, 0.6 * H, y)));
    if (f.laine) eclat(k, 1 - 0.14 * (1 - tete) * adoucir(0.42 * H, 0.6 * H, y)); // le creux entre les boucles
    return k;
  };
}

/** Pose la peau à la place des fuseaux du modèle simple. */
export function peauDe(b, f, C, c, dos, ventre, ras = b.matiere) {
  const robe = robeDe(f, C, c, dos, ventre), Q = b.matiere, P = { tout: true, prise: 0.14 }, n = (T) => T.length - 1;
  C.peau(b, 'tronc', suite(0, n(f.corps), 2.6), 26, robe, Q, { ...P, debut: true, fin: true }); C.peau(b, 'cou', suite(0, n(f.cou), 4), 18, robe, Q, { ...P, debut: true, fin: true });
  const e = n(f.tete), H = f.mesures.hanche[1]; C.peau(b, 'tete', [...suite(0, e, 4), [e, 0.72, 0.012 * H], [e, 0.4, 0.02 * H]], 22, robe, ras, { ...P, debut: true, fin: true });
  for (const m of MEMBRES) { const R = m[0] === 'A' ? f.ant : f.post; C.peau(b, m[0] === 'A' ? 'ant' : 'post', suite(0, n(R), 2.6), 12, robe, ras, { ...P, prise: 0.09, s: m[1] === 'G' ? 1 : -1, fin: true }); }
  return robe;
}

/**
 * Mèches semées sur la peau. zones : [{ morceau, n, u : [de, à], a : [milieu, écart], long, large, bande, vers : [x, y, z], dehors, chute, seg, clair, fonce, ecart, boucle, trous }]
 * Les longueurs sont en parts de la hauteur de hanche ; la mèche prend la couleur de la peau où elle naît.
 */
export function mechesDe(rang, f, C, robe, r) {
  const M = new Meches(rang), H = f.mesures.hanche[1], B = (n) => BANDE[Array.isArray(n) ? n[Math.floor(r() * n.length)] : n];
  for (const Z of f.poils) for (let i = 0; i < Z.n; i++) {
    const u = mixer(Z.u[0], Z.u[1], r()), a = Z.a[0] + (r() + r() - 1) * Z.a[1], s = Z.morceau === 'ant' || Z.morceau === 'post' ? (i % 2 ? 1 : -1) : r() < 0.5 ? 1 : -1, p = C.poser(C.surMorceau(Z.morceau, u, a, s), 0.001 * H, 0.08 * H);
    if (Z.trous && bruit((p[0] * 14) / H, (p[1] * 14) / H, (p[2] * 14) / H) < Z.trous) continue;
    let g = C.pente(p[0], p[1], p[2]); const n0 = [g[0], g[1], g[2]], t = robe(p[0], p[1], p[2], g[0], g[1]), e = 1.02 + (Z.ecart ?? 0.4) * (r() - 0.5), A = t.map((x) => x * e * (Z.fonce ?? 0.84)), D = t.map((x) => x * e * (Z.clair ?? 1.18)), w = C.peser(...p), seg = Z.seg ?? 3, pas = (Z.long * H * (0.65 + 0.7 * r())) / seg;
    let d = unite(n0.map((x, k) => x * (Z.dehors ?? 0.5) + Z.vers[k] + (r() - 0.5) * 0.35)); const q = [...p], P = [[...q]], F = [n0];
    for (let k = 0; k < seg; k++) { for (let j = 0; j < 3; j++) q[j] += d[j] * pas; C.degager(q, (0.006 + 0.008 * k) * H); g = C.pente(q[0], q[1], q[2]); P.push([...q]); F.push([g[0], g[1], g[2]]); d[1] -= Z.chute ?? 0.3; if (Z.boucle) for (let j = 0; j < 3; j++) d[j] -= n0[j] * Z.boucle; d = unite(d); }
    const cote = P.map((_, k) => { const x = P[Math.max(0, k - 1)], y = P[Math.min(seg, k + 1)]; return unite(croix(F[k], [y[0] - x[0], y[1] - x[1], y[2] - x[2]])); });
    M.carte(P, cote, F, Z.large * H * (0.75 + 0.5 * r()), B(Z.bande), A, D, () => w, r() < 0.5);
  }
  const g = M.geometrie(); g.userData.toison = true; return g;
}

const dessus = 0, dessous = Math.PI, flanc = Math.PI / 2;
/** Chèvre : long poil raide qui pend des flancs, des cuisses et de la gorge, raie sur le dos. */
export const POIL_CHEVRE = [
  { morceau: 'tronc', n: 330, u: [0.5, 5.5], a: [flanc, 1.1], long: 0.2, large: 0.085, bande: ['cheveux', 'fourrure2'], vers: [0, -0.9, -0.15], dehors: 0.35, chute: 0.35, seg: 3 },
  { morceau: 'tronc', n: 130, u: [0.6, 5.4], a: [dessus, 0.6], long: 0.09, large: 0.07, bande: 'fourrure', vers: [0, 0, -0.9], dehors: 0.5, chute: 0.2 },
  { morceau: 'cou', n: 90, u: [0.3, 2.7], a: [dessous, 1.6], long: 0.13, large: 0.07, bande: ['cheveux', 'fourrure2'], vers: [0, -0.9, 0], dehors: 0.4, chute: 0.35 },
  { morceau: 'post', n: 70, u: [0.3, 2.4], a: [dessous, 1.3], long: 0.15, large: 0.07, bande: 'fourrure2', vers: [0, -0.8, -0.2], dehors: 0.35 }, { morceau: 'ant', n: 40, u: [0.4, 1.8], a: [dessous, 1.6], long: 0.1, large: 0.06, bande: 'fourrure2', vers: [0, -0.9, -0.1], dehors: 0.3 },
];
// Le dessin des brins assombrit d'environ quatre dixièmes : ces mèches courtes, fondues dans la peau, le compensent.
const BOUCLE = { fonce: 1.42, clair: 1.62, ecart: 0.14, boucle: 0.55 };
/** Mouton : toison bouclée, serrée, en paquets, qui déborde sur la nuque et le haut des membres. */
export const LAINE_MOUTON = [
  { morceau: 'tronc', n: 560, u: [0.2, 6.8], a: [dessus, 3.1], long: 0.085, large: 0.115, bande: 'boucles', vers: [0, -0.45, -0.1], dehors: 0.9, chute: 0.3, seg: 3, ...BOUCLE },
  { morceau: 'cou', n: 170, u: [0.2, 2.9], a: [dessus, 3.1], long: 0.085, large: 0.1, bande: 'boucles', vers: [0, -0.5, -0.1], dehors: 0.8, seg: 3, ...BOUCLE },
  { morceau: 'cou', n: 130, u: [0.1, 2.7], a: [dessous, 1.3], long: 0.085, large: 0.1, bande: 'boucles', vers: [0, -0.6, 0.1], dehors: 0.8, seg: 3, ...BOUCLE }, { morceau: 'tronc', n: 80, u: [5.6, 7], a: [dessous, 2.2], long: 0.08, large: 0.11, bande: 'boucles', vers: [0, -0.6, 0.1], dehors: 0.8, seg: 3, ...BOUCLE },
  { morceau: 'tete', n: 46, u: [0, 1.15], a: [dessus, 1.5], long: 0.07, large: 0.09, bande: 'boucles', vers: [0, 0.1, 0.25], dehors: 0.8, seg: 3, ...BOUCLE },
  { morceau: 'tronc', n: 80, u: [0, 1.3], a: [dessus, 3.1], long: 0.08, large: 0.11, bande: 'boucles', vers: [0, -0.7, -0.2], dehors: 0.8, seg: 3, ...BOUCLE }, { morceau: 'post', n: 150, u: [0, 2.3], a: [flanc, 3.1], long: 0.075, large: 0.09, bande: 'boucles', vers: [0, -0.7, 0], dehors: 0.7, seg: 3, ...BOUCLE }, { morceau: 'ant', n: 50, u: [0.2, 1.4], a: [flanc, 3], long: 0.07, large: 0.085, bande: 'boucles', vers: [0, -0.7, 0], dehors: 0.7, seg: 3, ...BOUCLE },
];
/** Chien : poil court couché, plus fourni au col, au dos et derrière les cuisses. */
export const POIL_CHIEN = [
  { morceau: 'tronc', n: 170, u: [0.6, 6.4], a: [dessus, 0.95], long: 0.06, large: 0.06, bande: ['fourrure', 'fourrure2'], vers: [0, -0.25, -0.9], dehors: 0.28, chute: 0.15, seg: 2, fonce: 1.22, clair: 1.5, ecart: 0.24 },
  { morceau: 'cou', n: 130, u: [0.2, 2.8], a: [dessus, 2.2], long: 0.075, large: 0.065, bande: ['fourrure', 'fourrure2'], vers: [0, -0.55, -0.6], dehors: 0.45, chute: 0.2, fonce: 1.22, clair: 1.5, ecart: 0.24 },
  { morceau: 'post', n: 40, u: [0.4, 2.2], a: [dessous, 0.7], long: 0.07, large: 0.06, bande: 'fourrure2', vers: [0, -0.7, -0.5], dehors: 0.4, fonce: 1.22, clair: 1.5, ecart: 0.24 }, { morceau: 'ant', n: 26, u: [0.6, 2.4], a: [dessous, 0.6], long: 0.06, large: 0.04, bande: 'fourrure2', vers: [0, -0.8, -0.4], dehors: 0.3, seg: 2, fonce: 1.22, clair: 1.5, ecart: 0.24 },
];
/** Chat : poil ras et serré, un peu de volume aux joues et au ventre. */
export const POIL_CHAT = [
  { morceau: 'tronc', n: 300, u: [0.6, 6.4], a: [dessus, 3], long: 0.05, large: 0.055, bande: 'fourrure', vers: [0, -0.3, -0.9], dehors: 0.2, chute: 0.15, seg: 2, fonce: 1.36, clair: 1.56, ecart: 0.16 },
  { morceau: 'cou', n: 90, u: [0.2, 1.9], a: [dessus, 3], long: 0.055, large: 0.055, bande: 'fourrure', vers: [0, -0.5, -0.7], dehors: 0.3, seg: 2, fonce: 1.36, clair: 1.56, ecart: 0.16 },
  { morceau: 'tete', n: 50, u: [0.2, 1.7], a: [dessous, 2.2], long: 0.04, large: 0.045, bande: 'fourrure', vers: [0, -0.5, -0.8], dehors: 0.3, seg: 2, fonce: 1.36, clair: 1.56, ecart: 0.16 },
  { morceau: 'post', n: 44, u: [0.3, 2], a: [flanc, 2.4], long: 0.06, large: 0.06, bande: 'fourrure', vers: [0, -0.8, -0.4], dehors: 0.25, seg: 2, fonce: 1.36, clair: 1.56, ecart: 0.16 },
];

/** Tout d'un coup : renvoie la couleur de la peau, pour semer les mèches une fois la géométrie faite. */
export function vetirDePres(b, f, c, dos, ras) { const C = chairDe(f), robe = peauDe(b, f, C, c, dos, c.ventre || nuance(c.robe, '#1a1212', 0.1), ras); return (g, r) => { g.userData.crins = mechesDe(b.rang, f, C, robe, r); g.userData.triangles += g.userData.crins.index.count / 3; return g; }; }
export { TAU };
