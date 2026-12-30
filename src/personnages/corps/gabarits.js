// Les corps et les peaux : ce qui fait qu'on reconnaît quelqu'un de dos, avant même son visage. Lu par variete.js.
// Un corps ne s'agrandit pas d'un bloc : un gros a le cou court et le ventre en avant, un maigre la poitrine plate et les joues creuses.
// Repères [P] : Tunis au XIVe siècle est un port. On y croise des gens des côtes et des montagnes, des Andalous, des gens des oasis
// et du sud, et des gens venus du pays de Tombouctou et de Gao, marchands, savants, soldats ou artisans comme les autres.
import { borner, mixer } from './maths.js';
import { deduire } from './carrures.js';

/**
 * Un gabarit ne donne que des curseurs : taille [basse, haute] en mètres, poids et muscle de -1 à 1 (0 : un corps moyen), voute : dos rond (0 à 0,4),
 * epaules : rentrées (-1) ou ouvertes (1). Poids seul : rond. Poids et muscle : costaud. Ni l'un ni l'autre : frêle. Le vrai corps fait le reste (carrures.js).
 */
const C = (taille, poids, muscle, voute = 0.03, epaules = 0) => ({ taille, poids, muscle, voute, epaules }), F = (...x) => ({ ...C(...x), femme: true });
export const CORPS = {
  sec: C([1.64, 1.8], -0.6, 0.05, 0.06), grand: C([1.82, 1.92], -0.25, 0.15, 0.08, -0.2), rond: C([1.57, 1.67], 0.85, -0.85, 0.03, -0.2), large: C([1.68, 1.8], 0.45, 0.75, 0, 0.5),
  moyen: C([1.64, 1.75], 0.05, 0), fort: C([1.7, 1.83], 0.95, -0.65, 0.03), petit: C([1.53, 1.62], -0.1, 0, 0.04), voute: C([1.58, 1.72], -0.35, -0.5, 0.26, -0.8),
  maigre: C([1.6, 1.74], -0.95, -0.55, 0.12, -0.4), trapu: C([1.55, 1.64], 0.55, 0.55, 0.02, 0.4),
};
export const FEMMES = {
  menue: F([1.48, 1.57], -0.5, -0.3), fine: F([1.6, 1.72], -0.4, 0, 0.02), ronde: F([1.5, 1.6], 0.75, -0.75, 0.04, -0.2), moyenne: F([1.55, 1.66], 0.1, -0.1), forte: F([1.6, 1.72], 0.65, 0.2, 0.02, 0.2), courbee: F([1.46, 1.55], -0.35, -0.7, 0.28, -0.8),
};
/** Ce que le métier fait au corps : [poids, muscle, voûte, épaules], ajoutés au gabarit. Le porteur s'épaissit des cuisses et du dos, le lettré s'affine et se referme. */
const METIERS = { porteur: [-0.05, 0.4, 0.05, 0.2], peuple: [-0.05, 0.2, 0.02, 0], savant: [0.05, -0.3, 0.05, -0.5], etudiant: [-0.1, -0.25, 0.03, -0.5], nomade: [-0.15, 0.1, 0, 0.3], soldat: [0, 0.3, 0, 0.4] };
const u1 = (x) => borner(x, -1, 1);
/** Un corps tiré dans son gabarit : deux gros ne le sont pas pareil. e : tirage ; age de 0 (vingt ans) à 1 (soixante-quinze ans). */
export function mesurer(K, e, age, metier) {
  const m = METIERS[metier] ?? [0, 0, 0, 0], dp = e(-0.18, 0.18), dm = e(-0.18, 0.18), dv = e(0.7, 1.25), de = e(-0.25, 0.25); for (let i = 0; i < 4; i++) e(0, 1); // autant de tirages qu'avant : les gens déjà placés gardent leur visage et leurs habits
  const corps = { ans: Math.round(20 + 55 * age), poids: u1(K.poids + m[0] + dp - 0.4 * Math.max(0, age - 0.65)), muscle: u1(K.muscle + m[1] + dm - 0.6 * Math.max(0, age - 0.55)), voute: K.voute * dv + m[2], epaules: u1(K.epaules + m[3] + de) };
  return { corps, ...deduire({ ...corps, femme: !!K.femme }, 1.72) };
}
/** Une fiche écrite avec les anciens mots (carrure, large, ventre, voute, epaules) : on en tire des curseurs. corps : ceux du gabarit ; q : la fiche. */
export function traduire(corps, q) {
  const c = { ...corps, ...q.corps }, l = (q.carrure ?? 1) * (q.large ?? 1);
  if (q.voute !== undefined) c.voute = q.voute;
  if (q.epaules !== undefined) c.epaules = u1((q.epaules - 1) * 6);
  if (q.ventre !== undefined) c.poids = q.ventre > 0.03 ? Math.max(c.poids, u1(0.45 + 3 * q.ventre)) : Math.min(c.poids, -0.2);
  if (l > 1.02) c.muscle = Math.max(c.muscle, u1(3.5 * (l - 0.96))); else if (l < 0.97) c.muscle = Math.min(c.muscle, u1(3.5 * (l - 1)));
  return c;
}
/** La tête ne suit pas la taille : un petit homme l'a presque aussi grosse qu'un grand. C'est ce qui trahissait les poupées. */
export const teteDe = (taille, e) => 1.045 * (taille / 1.75) ** -0.6 * e(0.98, 1.025);

/** De la peau la plus claire à la plus sombre, en tons de terre et non de rose. */
const TEINTS = ['#c9a07c', '#bf9069', '#b28058', '#a5734c', '#966441', '#845537', '#70462e', '#5b3826', '#482c1f', '#38221a', '#2c1b16'].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
/** D'où viennent les siens : [part, teint le plus clair, le plus sombre]. */
const ORIGINES = { cote: [0.44, 0.12, 0.4], montagne: [0.14, 0.03, 0.26], andalou: [0.1, 0, 0.22], sud: [0.18, 0.4, 0.66], sahel: [0.14, 0.7, 1] };
export function origineDe(r, sorte) {
  if (sorte === 'nomade') return r() < 0.62 ? 'sud' : 'cote';
  let x = r(); for (const [nom, [part]] of Object.entries(ORIGINES)) if ((x -= part) < 0) return nom; return 'cote';
}
/** Teint de quelqu'un : son origine, puis le soleil de son métier (hale : 0 à l'ombre, 1 aux champs), puis un rien de rose, d'or ou d'olive. */
export function peauDe(r, origine, hale) {
  const [, a, b] = ORIGINES[origine], u = borner(mixer(a, b, (r() + r()) / 2) + 0.1 * hale * (1 - a), 0, 1) * (TEINTS.length - 1), i = Math.min(TEINTS.length - 2, Math.floor(u)), c = TEINTS[i].map((v, k) => mixer(v, TEINTS[i + 1][k], u - i));
  const s = r(), k = 0.05 + 0.05 * r(), d = s < 0.34 ? [1 + 0.35 * k, 1 - 0.05 * k, 1 - 0.5 * k] : s < 0.7 ? [1 + 0.3 * k, 1, 1 - 1.7 * k] : [1 - 0.25 * k, 1, 1 - 0.8 * k];
  const gris = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2], clair = gris < 60 ? 1 + (60 - gris) * 0.006 : 1; // hâle brun ou olive : le rouge de la brique s'éteint, le sang ne reste qu'aux joues et au nez ; et les peaux les plus sombres gardent leurs traits
  return '#' + c.map((v, k2) => Math.round(borner(mixer(v, gris, k2 ? 0.18 : 0.23) * d[k2] * clair, 0, 255)).toString(16).padStart(2, '0')).join('');
}
/** Tête de la réserve qui pèse le plus dans le visage, selon l'origine : les traits vont avec la peau, sans caricature. */
export const PARENTE = { sahel: ['homme2', [52, 74]], sud: ['homme2', [16, 34]] };

/** Poils : noirs le plus souvent, bruns parfois, châtains chez les gens des montagnes ; blancs avec l'âge, ou rougis au henné. */
const POILS = ['#120e0c', '#15100d', '#1a130f', '#1c1512', '#241910', '#2c1e14'], CHATAINS = ['#3a2818', '#44301c', '#33231a'], CHENUS = ['#a29c91', '#8f8a82', '#77736b', '#b3ada2', '#6b665f'], HENNE = ['#6b3018', '#7a3a1c'];
export function poilDe(r, origine, chenu, homme) {
  const un = (l) => l[Math.floor(r() * l.length)];
  if (chenu === 1) return { poil: un(CHENUS), ...(homme && r() < 0.16 ? { poilBarbe: un(HENNE) } : null) };
  return { poil: (origine === 'montagne' || origine === 'andalou') && r() < 0.4 ? un(CHATAINS) : un(POILS) };
}
