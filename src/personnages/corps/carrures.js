// Un seul vrai corps, quatre curseurs : sexe, âge, poids, muscle (la taille met à l'échelle). Tout le reste en découle.
// Les mesures viennent de ressources/carrures.bin (outils/fabriquer_carrures.mjs), relevées sur 72 corps de MakeHuman déjà posés sur
// notre squelette, à 1,75 m. Rien ici ne se règle à l'œil : pour changer quelqu'un, on change ses curseurs.
import { adoucir, borner, courbe, mixer } from './maths.js';

const rep = await fetch(new URL('../../../ressources/carrures.bin', import.meta.url));
if (!rep.ok) throw new Error('ressources/carrures.bin introuvable : ' + rep.status);
const tampon = await rep.arrayBuffer(), debut = new DataView(tampon).getUint32(0, true) + 4;
const E = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, debut - 4))), BRUT = new Uint16Array(tampon, debut);
const NR = E.rayons, J0 = E.tronc.length * NR, B0 = J0 + 3 * E.jambe.length, F0 = B0 + E.bras.length, L0 = F0 + 7;
export const LIGNE = E.ligne;

/** Années -> âge de MakeHuman : on grandit vite jusqu'à 18 ans, puis on change lentement. */
const AGES = [[1, -1], [6, -0.38], [10, 0], [15, 0.7], [18, 0.92], [25, 1], [90, 2]];
/** Combien de têtes dans la hauteur du corps, selon les années. */
const TETES = [[1, 4.6], [6, 5.5], [10, 6], [15, 7], [20, 7.5], [90, 7.4]];
/** Le poids et le muscle se croisent : gros, c'est beaucoup de poids et peu de muscle ; costaud, beaucoup des deux. */
function cadrer(L, x) { let i = 0; while (i < L.length - 2 && x > L[i + 1]) i++; return [i, borner((x - L[i]) / (L[i + 1] - L[i]), 0, 1)]; }

const mesures = new Map();
/** Mesures d'un corps { femme, ans, poids, muscle } (poids et muscle de -1 à 1). Gardées : deux personnes de mêmes curseurs les partagent. */
export function mesurerCorps(c) {
  const cle = [c.femme ? 1 : 0, c.ans, c.poids, c.muscle].join(); let m = mesures.get(cle); if (m) return m;
  const v = new Float64Array(E.n), [ia, fa] = cadrer(E.ages, courbe(AGES, c.ans)), [ip, fp] = cadrer(E.poids, c.poids), [im, fm] = cadrer(E.muscles, c.muscle), np = E.poids.length, nm = E.muscles.length;
  for (let k = 0; k < 8; k++) {
    const w = (k & 1 ? fa : 1 - fa) * (k & 2 ? fp : 1 - fp) * (k & 4 ? fm : 1 - fm); if (!w) continue;
    const o = ((((c.femme ? 1 : 0) * E.ages.length + ia + (k & 1)) * np + ip + ((k >> 1) & 1)) * nm + im + ((k >> 2) & 1)) * E.n; for (let i = 0; i < E.n; i++) v[i] += (w * BRUT[o + i]) / 20000;
  }
  const jambe = E.jambe.map((y, i) => [y, v[J0 + 3 * i], v[J0 + 3 * i + 1], v[J0 + 3 * i + 2]]);
  m = { cle, tronc: v.subarray(0, J0), jambe, bras: v.subarray(B0, F0), cou: v[F0 + 2], epaule: v[F0 + 4], vraie: v[F0 + 6], ligne: v.subarray(L0, L0 + LIGNE.length), articulation: v[L0 + LIGNE.length], tetes: courbe(TETES, c.ans) };
  if (mesures.size > 600) mesures.clear(); mesures.set(cle, m); return m;
}

const rang = (y) => { const T = E.tronc; let i = 0; while (i < T.length - 2 && y > T[i + 1]) i++; return [i, borner((y - T[i]) / (T[i + 1] - T[i]), 0, 1)]; };
/** Rayon du tronc nu tendu, à la hauteur y, dans la direction k (0 devant, 6 côté, 12 derrière). */
function tronc(m, y, k) { const [i, f] = rang(y); return mixer(m.tronc[i * NR + k], m.tronc[(i + 1) * NR + k], f); }

/** Hauteurs où l'habit est calculé une fois pour toutes, tous les deux centimètres. */
const Y0 = 0.78, PAS = 0.02, NY = 36, TOUCHE = 0.006, habits = new Map();
/**
 * Le tronc habillé : le corps, puis l'aisance (m). L'étoffe touche là où le corps la porte (épaules, poitrine, ventre, fesses), puis tombe
 * presque droit au lieu de rentrer dans les creux ; la ceinture la ramène au corps. Rend [rayons par hauteur, puis demi-largeur, avant, arrière].
 */
function habit(t) {
  const c = t.corps, cle = `${[c.femme ? 1 : 0, c.ans, c.poids, c.muscle].join()}|${c.aisance}|${t.ceinture ? 1 : 0}`; let H = habits.get(cle); if (H) return H;
  const m = mesurerCorps(c), R = new Float32Array(NY * NR), S = new Float32Array(NY * 3);
  const panse = adoucir(0.02, 0.09, Math.max(tronc(m, 1.02, 0), tronc(m, 1.06, 0), tronc(m, 1.1, 0)) - 0.142); // un gros ventre ne se sangle pas : la ceinture passe dessous
  for (let k = 0; k < NR; k++) {
    let tombe = 0;
    for (let i = NY - 1; i >= 0; i--) {
      const y = Y0 + i * PAS, r = tronc(m, Math.min(y, 1.47), k); tombe = Math.max(r, tombe - 0.12 * PAS);
      const serre = t.ceinture ? Math.exp(-(((y - 1.075) / 0.06) ** 2)) * (1 - panse * adoucir(8, 4, k)) : 0;
      R[i * NR + k] = r + TOUCHE + Math.min(c.aisance, tombe - r) * (1 - serre) + 0.25 * c.aisance * (1 - serre) * adoucir(1.4, 1.2, y);
    }
  }
  // Ellipse qui enferme la tranche : elle sert à tout ce qui se pose sur l'habit (ceinture, manteau, voile, sacoche)
  for (let i = 0; i < NY; i++) { const a = R[i * NR], l = R[i * NR + 6], b = R[i * NR + 12]; let e = 1; for (let k = 0; k < NR; k++) { const s = Math.sin((k * Math.PI) / 12), q = Math.cos((k * Math.PI) / 12); e = Math.max(e, R[i * NR + k] * Math.hypot(s / l, q / (q > 0 ? a : b))); } e = Math.min(e, 1.1); S[3 * i] = l * e; S[3 * i + 1] = a * e; S[3 * i + 2] = b * e; }
  H = { R, S }; if (habits.size > 400) habits.clear(); habits.set(cle, H); return H;
}
const place = (y) => { const u = borner((y - Y0) / PAS, 0, NY - 1.0001), i = Math.floor(u); return [i, u - i]; };
/** Demi-largeur, avant et arrière du tronc habillé à la hauteur y. */
export function troncHabille(t, y) { const { S } = habit(t), [i, f] = place(y), l = (k) => mixer(S[3 * i + k], S[3 * i + 3 + k], f); return { rx: l(0), av: l(1), ar: l(2) }; }
/** Vraie forme de la tranche, en part de l'ellipse de troncHabille, dans la direction a (0 devant). */
export function vraieForme(t, y, a) {
  const { R, S } = habit(t), [i, f] = place(y), s = Math.sin(a), c = Math.cos(a), u = (Math.abs(Math.atan2(s, c)) / Math.PI) * (NR - 1), k = Math.min(NR - 2, Math.floor(u)), g = u - k;
  const r = (j) => mixer(R[j * NR + k], R[j * NR + k + 1], g), l = (q) => mixer(S[3 * i + q], S[3 * i + 3 + q], f);
  return mixer(r(i), r(i + 1), f) * Math.hypot(s / l(0), c / l(c > 0 ? 1 : 2));
}
/** Dessus de l'épaule au repos, à l'écart x du milieu : la manche s'y pose. */
export function ligneEpaule(t, x) { const m = mesurerCorps(t.corps); let i = 0; while (i < LIGNE.length - 2 && x > LIGNE[i + 1]) i++; return mixer(m.ligne[i], m.ligne[i + 1], (x - LIGNE[i]) / (LIGNE[i + 1] - LIGNE[i])); }
/** Écart du milieu où l'épaule passe à la hauteur y : une cape doit aller au-delà. */
export function largeurEpaule(t, y) { let a = LIGNE[0], b = LIGNE.at(-1); if (ligneEpaule(t, b) > y) return b; for (let k = 0; k < 12; k++) { const x = (a + b) / 2; if (ligneEpaule(t, x) > y) a = x; else b = x; } return a; }
/** Jambe nue mesurée à la hauteur y : [demi-largeur, avant, arrière]. */
export function jambeNue(t, y) { const J = mesurerCorps(t.corps).jambe; let i = 0; while (i < J.length - 2 && y < J[i + 1][0]) i++; const f = borner((y - J[i][0]) / (J[i + 1][0] - J[i][0]), 0, 1); return [1, 2, 3].map((k) => mixer(J[i][k], J[i + 1][k], f)); }

const HOMME = mesurerCorps({ ans: 25, poids: 0, muscle: 0 });
/** Hauteur du menton au sommet du visage dessiné, à l'échelle 1. */
const hauteurVisage = (femme, ans) => (femme ? 0.222 : ans < 18 ? 0.2255 : 0.234) - 0.011 * adoucir(14, 6, ans);
/**
 * Les anciens réglages, devenus des conséquences : le reste du jeu les lit sans rien savoir d'ici.
 * c : curseurs { femme, ans, poids, muscle, voute (posture de métier), epaules (rentrées -, en arrière +) } ; taille en mètres.
 */
export function deduire(c, taille) {
  const m = mesurerCorps(c), petit = adoucir(14, 6, c.ans), i = (y, k) => tronc(m, y, k);
  // Un petit homme a la tête presque aussi grosse qu'un grand
  const tetes = m.tetes * (taille / m.vraie) ** 0.6, h = hauteurVisage(c.femme, c.ans);
  return {
    carrure: 0.96 * ((0.35 * m.epaule) / HOMME.epaule + (0.35 * i(1.3, 6)) / tronc(HOMME, 1.3, 6) + (0.3 * m.bras[1]) / HOMME.bras[1]), large: 1, epaules: 1, prof: 1,
    ventre: Math.max(0, Math.max(i(1.02, 0), i(1.06, 0), i(1.1, 0)) - 0.142),
    voute: Math.max(0, (c.voute ?? 0) + 0.12 * adoucir(50, 85, c.ans)), pente: m.articulation - HOMME.articulation + 0.012 * (c.epaules ?? 0),ecart: m.epaule - 0.176 + 0.006 * (c.epaules ?? 0),
    cou: borner((m.cou / HOMME.cou) * (1 + 0.09 * c.poids + 0.07 * c.muscle), 0.8, 1.25), gras: borner(c.poids > 0 ? c.poids * (0.65 - 0.55 * c.muscle) : 1.1 * c.poids - 0.15 * c.muscle, -1.3, 1.3),
    haut: (m.bras[1] + m.bras[2]) / (HOMME.bras[1] + HOMME.bras[2]), avant: (m.bras[4] + m.bras[5]) / (HOMME.bras[4] + HOMME.bras[5]), jambe: (m.jambe[5][1] + m.jambe[5][3]) / (HOMME.jambe[5][1] + HOMME.jambe[5][3]),
    tete: (1.507 - 0.038 * petit) / (tetes * h - 0.215),
  };
}
/** Âge qu'on donne à une taille, pour les enfants. */
const GRANDIR = [[0.75, 1], [1.15, 6], [1.38, 10], [1.6, 15]];
/** Fait vivre une tenue composée dans son corps : curseurs complétés, aisance de l'habit, puis tout ce qui en découle. Sur place. */
export function incarner(t) {
  const c = t.corps, serre = t.gilet || t.manteau || t.burnous;
  t.corps = { femme: !!t.feminin, ans: t.taille < 1.45 ? Math.min(c.ans, Math.round(courbe(GRANDIR, t.taille))) : c.ans, poids: c.poids, muscle: c.muscle, voute: c.voute, epaules: c.epaules, aisance: c.aisance ?? borner((serre ? 0.03 : 0.05) + 0.25 * ((t.robe.ampleur ?? 1) - 1), 0.02, 0.09) };
  Object.assign(t, deduire(t.corps, t.taille));
}
