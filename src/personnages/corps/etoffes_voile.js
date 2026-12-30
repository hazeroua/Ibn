// Voile de femme : une seule grande étoffe posée sur la tête, qui tombe des joues aux épaules sans serrer le cou.
// Trois façons de le porter, selon la personne : ouvert, croisé sous le menton, ou long jusqu'aux genoux.
// Les plis fins viennent ensuite de la couture (etoffes_plis.js).
import { niveau, nuance, virer, eclat } from './batisseur.js';
import { RELIEFS } from './reliefs.js';
import { YT, surface } from './crane.js';
import { gabarit, section } from './vetements.js';
import { adoucir, bosse, courbeDouce, mixer } from './maths.js';

const TAU = Math.PI * 2, OMBRE = '#120d11';
/** Façon de porter le voile : t.coiffe.facon, sinon la graine décide. */
export const facon = (t) => t.coiffe.facon ?? ['ouvert', 'croise', 'long', 'croise', 'ouvert'][Math.floor(t.graine) % 5];
/** Hauteur de l'ourlet. */
export const ourlet = (t) => (facon(t) === 'long' ? 0.6 : facon(t) === 'croise' ? (t.coiffe.bas ?? 1) - 0.06 : t.coiffe.bas ?? 1);

// Hauteur, demi-largeur, avant, arrière : la pente du cou à l'épaule, puis la chute le long des bras
const CHUTE = [[0.5, 0.3, 0.22, 0.25], [0.8, 0.306, 0.206, 0.216], [1.05, 0.304, 0.198, 0.194], [1.2, 0.297, 0.18, 0.18], [1.3, 0.281, 0.158, 0.166], [1.36, 0.268, 0.149, 0.158], [1.4, 0.246, 0.14, 0.15], [1.425, 0.216, 0.13, 0.142], [1.445, 0.18, 0.119, 0.132], [1.47, 0.142, 0.106, 0.122]];

export function voiler(b, c, detail, t) {
  const f = facon(t), bas = ourlet(t), bord = c.accent || nuance(c.couleur, OMBRE, 0.2), g = gabarit(t).corps, k = mixer(1, t.carrure, 0.6), ph = t.graine * 1.7;
  const nf = niveau(detail, 6, 8, 14), nb = niveau(detail, 7, 10, 18), m = niveau(detail, 4, 5, 9), F = 1.04, H0 = -0.166, e = 2 / 2.6, haut = 0.084 + 0.004 * Math.sin(ph), rive = (a) => H0 + (haut - H0) * Math.cos(Math.asin(Math.min(1, (Math.abs(a) / F) ** (1 / e)))) ** e; // rive : hauteur du bord du voile au-dessus du visage
  /** Colonne j : angle autour de la tête et hauteur du bord ; nf colonnes suivent l'ovale du visage, nb le reste. */
  const colonne = (j) => {
    if (j <= nf) { const w = (2 * j) / nf - 1, q = Math.abs(w) * (Math.PI / 2); return [Math.sign(w) * F * Math.sin(q) ** e, H0 + (haut - H0) * Math.cos(q) ** e]; }
    return [F + ((TAU - 2 * F) * (j - nf)) / nb, H0];
  };
  const peser = (x, y, z) => {
    if (y > 1.55) return 'tete';
    if (y > 1.425) { const q = adoucir(1.425, 1.55, y); return ['tete', q, 'cou', (1 - q) * 0.55, 'torse', (1 - q) * 0.45]; }
    const w = adoucir(0.08, 0.25, Math.abs(x)) * 0.8 * adoucir(0.7, 1.15, y), h = adoucir(1.22, 0.96, y), q = 0.45 * adoucir(1.37, 1.425, y);
    if (y < 0.92) { const a = ((Math.atan2(x, z) / TAU) * 8 + 8) % 8, n = Math.floor(a) % 8, r = a - Math.floor(a), s = 0.85 * adoucir(0.92, 0.5, y); return ['bassin', 1 - s, 'm' + n, s * (1 - r), 'm' + ((n + 1) % 8), s * r]; }
    return ['torse', (1 - w - q) * (1 - h), 'bassin', (1 - w - q) * h + 1e-4, 'bras' + (x > 0 ? 'G' : 'D'), w, 'cou', q];
  };
  /** Un point posé sur la tête : tendu au front, il s'écarte en descendant ; derrière, le chignon le soulève. */
  const surTete = (a, y, roule) => {
    const bombe = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - 0.098) / 0.0535) ** 2)), q = Math.abs(a > Math.PI ? a - TAU : a), dos = adoucir(1.5, 2.7, q);
    const ecart = 0.0165 + 0.07 * adoucir(0.05, -0.2, y) ** 1.15 + 0.026 * dos * bosse((y + 0.012) ** 2, 0.06) + 0.034 * adoucir(-0.05, -0.17, y) * adoucir(0.95, 1.6, q) - (roule ? 0.001 : 0); // la nuque s'évase déjà vers l'épaule : pas de marche
    const p = surface(Math.min(0.098, Math.max(y, -0.05)), a, ecart, b.forme); p[0] *= bombe; p[2] = (p[2] + 0.01) * bombe - 0.01; p[1] = YT + y;
    // Les joues : le bord tombe droit de la tempe vers l'épaule, il ne suit pas la mâchoire
    if (q < 1.7 && y < 0.03) { const s = adoucir(0.03, -0.1, y) * adoucir(1.7, 0.9, q); p[0] *= 1 + 0.05 * s; p[2] -= 0.012 * s; }
    return p;
  };
  b.tissu = detail ? { couche: RELIEFS.plis, force: 0.26, ku: (nf + nb) / nb, du: -nf / nb, kv: 0.7 } : null; // le relief fin se raccorde à celui de la chute
  // Bandeau de dessous, qui tient les cheveux : on n'en voit qu'un doigt
  if (detail) b.grille(2, niveau(detail, 6, 8, 16), (i, j) => { const n = niveau(detail, 6, 8, 16), a = -0.9 + (1.8 * j) / n, y = rive(a) - 0.009 * Math.cos(a * 1.7) + 0.007 * i; return surface(Math.min(0.09, y), a, 0.0112 - 0.0052 * i, b.forme).map((v, q) => (q === 1 ? YT + y : v)); }, nuance(bord, '#8f846f', 0.25), 'tete', { ferme: false, nuancer: (i, j, p, q) => eclat(q, 0.86) });
  b.zone = 'voile';
  b.grille(m, nf + nb, (i, j) => {
    const [a, h] = colonne(j), s = (i / m) ** 0.82, y = h + (0.1515 - h) * Math.sin((s * Math.PI) / 2); return surTete(a, y, i === 0 && j < nf);
  }, (i, j) => (i === 0 && j < nf && detail > 1 ? nuance(c.couleur, bord, 0.35) : c.couleur), (i, j, p) => peser(...p), { haut: [0, 0.002, 0], nuancer: (i, j, p, q) => { if (i === 0 && j < nf) virer(q, OMBRE, 0.12); eclat(q, 1 - 0.3 * bosse((p[1] - 1.47) ** 2, 0.05)); } });
  // La chute : même étoffe, elle repart du bas de la coque. s : 0 au cou, 1 à l'ourlet.
  const M = niveau(detail, 4, 6, f === 'long' ? 13 : 10), croise = f === 'croise', sens = t.graine % 2 ? 1 : -1;
  const y00 = YT + H0;
  b.zone = 'chute'; if (b.tissu) b.tissu = { ...b.tissu, ku: 1, du: 0 };
  b.grille(M, nb, (i, j) => {
    const s = i === M ? 1 : (i / (M - 1)) * (1 - 0.018 / (y00 - bas)), w = adoucir(0, 0.36, s), o0 = mixer(F, croise ? (sens > 0 ? -0.62 : 0.2) : f === 'long' ? 0.1 : 0.24, w), o1 = mixer(F, croise ? (sens > 0 ? 0.2 : -0.62) : f === 'long' ? 0.14 : 0.2, w), u = j / nb, a = o0 + (TAU - o0 - o1) * u;
    // Les deux pointes de devant pendent plus bas, l'une plus que l'autre
    const pointe = Math.max(0, Math.cos(a)), hem = bas - (f === 'long' ? 0 : 0.1) * pointe ** 2 * (1 + 0.5 * Math.sin(ph + u * 3)) + 0.025 * Math.sin(a * 2 + ph), y0 = YT + H0, y = y0 + (hem - y0) * s ** 1.34; // les rangs se serrent sur l'épaule, là où l'étoffe tourne
    const e2 = 2 / 2.35, C = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e2, S = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e2, dessus = croise && ((sens > 0 && u < 0.2) || (sens < 0 && u > 0.8)) ? 0.012 * w : 0, large = k * (1 + 0.03 * Math.sin(a * 2 + ph));
    // Jamais plus étroit que le corps qu'il couvre : poitrine, ventre et dos gardent un doigt d'air
    const q0 = section(t, Math.max(0.94, y)), libre = adoucir(1.462, 1.41, y), sous = (l, d, marge) => mixer(l, Math.max(l, d + marge), libre);
    const p = [S * (sous(courbeDouce(CHUTE, y, 1) * large, q0.rx, 0.04) + dessus), y, C * ((C > 0 ? sous(Math.max(courbeDouce(CHUTE, y, 2) * k, y < 1.38 ? g.av * 0.96 : 0), q0.av, 0.034) : sous(courbeDouce(CHUTE, y, 3) * k, q0.ar, 0.026)) + dessus)];
    if (s > 0.24) return p;
    const q = surTete(a, H0, false), v = adoucir(0, 0.24, s); return [mixer(q[0], p[0], v), y, mixer(q[2], p[2], v)];
  }, (i) => (i === M - 1 && detail ? bord : c.couleur), (i, j, p) => peser(...p), { ferme: false, nuancer: (i, j, p, q) => eclat(q, 1 - 0.3 * bosse((p[1] - 1.47) ** 2, 0.05)) });
  b.souder('voile', 'chute', 0.07);
  b.zone = ''; b.tissu = null;
}
