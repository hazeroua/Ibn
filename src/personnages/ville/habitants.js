// Qui vit à Tunis, à quelles heures, et les endroits où l'on s'arrête. Les mêmes gens reviennent chaque jour. [F]
import { creerHasard } from '../../coeur/hasard.js';
import { creerVariete } from '../corps/variete.js';
import { VENDEURS, placerVendeur } from './vendeurs.js';

const PI = Math.PI;
/**
 * Rôles de la foule : l'habit n'est plus qu'un genre de personne ; vetir() donne ensuite à chacun son corps et ses vêtements à lui. `voix` : le nom sous lequel le récit fait parler le passant.
 * Aucun des visages de l'histoire n'y figure, sauf la jeunesse, qui n'a qu'un visage.
 */
export const HABITS = [
  { tenue: 'marchand', graine: 50 }, { tenue: 'marchand', graine: 53 }, { tenue: 'marchand', graine: 56 }, { tenue: 'marchand', graine: 59 }, { tenue: 'marchand', graine: 64 },
  { tenue: 'marchand', graine: 68, couleurs: { robe: '#5b4a3c', parement: '#2f2a26', coiffe: '#8f8673' } }, { tenue: 'marchand', graine: 73, couleurs: { robe: '#6d4a38', parement: '#3a2a20', coiffe: '#a39a86' } }, { tenue: 'marchand', graine: 77, couleurs: { robe: '#46525a', parement: '#6d5a38', coiffe: '#8a7650' } },
  { tenue: 'femme', graine: 52 }, { tenue: 'femme', graine: 54 }, { tenue: 'femme', graine: 58 }, { tenue: 'femme', graine: 61 }, { tenue: 'femme', graine: 66, couleurs: { coiffe: '#5d4a52' } }, { tenue: 'femme', graine: 72, couleurs: { coiffe: '#6a5a44' } },
  { tenue: 'porteur', graine: 51 }, { tenue: 'porteur', graine: 57 },
  { tenue: 'gamin', graine: 55 },
  { tenue: 'marchand', graine: 71, voix: 'savant', barbe: 'pleine', couleurs: { robe: '#4d5038', parement: '#7d6a3f', coiffe: '#a89f8d', cheveux: '#77716a' } },
  { tenue: 'nomade', graine: 57 },
  { tenue: 'garde', graine: 63 },
  // Les gens des petites scènes : enfants, étudiants, hommes de peine sans leur outre, un aîné, l'écrivain public
  { tenue: 'gamin', graine: 81, taille: 1.16, couleurs: { robe: '#6f5a40', foulard: '#5a4630' } }, { tenue: 'gamin', graine: 84, taille: 1.36, couleurs: { robe: '#57604a', parement: '#3c4232', foulard: '#6b4a34' } },
  { tenue: 'femme', graine: 87, taille: 1.2, couleurs: { coiffe: '#7d5a48' } },
  { tenue: 'marchand', graine: 90, taille: 1.68, barbe: null, couleurs: { robe: '#8f8470', parement: '#5d4a34', coiffe: '#a39a86' } }, { tenue: 'marchand', graine: 91, taille: 1.72, barbe: 'moustache', couleurs: { robe: '#5d6a62', parement: '#8a7a56', coiffe: '#8f8673' } }, { tenue: 'marchand', graine: 95, taille: 1.65, barbe: null, couleurs: { robe: '#6a5238', parement: '#3f3324', coiffe: '#7d6b4c' } },
  { tenue: 'porteur', graine: 92, objets: [] }, { tenue: 'porteur', graine: 97, objets: [] },
  { tenue: 'marchand', graine: 98, barbe: 'longue', couleurs: { robe: '#7a705e', parement: '#4d4334', coiffe: '#aba18c', cheveux: '#8f8a82' } }, { tenue: 'marchand', graine: 99, barbe: 'pleine', couleurs: { robe: '#3d4650', parement: '#8a7650', coiffe: '#a89f8d', cheveux: '#5a5550' } },
];
/** Numéros des modèles ajoutés pour les scènes. */
export const MODELES = { enfant: 20, grand: 21, fillette: 22, etudiant: 23, etudiant2: 24, etudiant3: 25, ouvrier: 26, ouvrier2: 27, vieux: 28, scribe: 29 };
const RANGS = { marchand: [0, 1, 2, 3, 4, 5, 6, 7], femme: [8, 9, 10, 11, 12, 13], porteur: [14, 15], gamin: [16], savant: [17], nomade: [18], garde: [19] };
const RUE = ['femme', 'marchand', 'porteur', 'femme', 'marchand', 'savant', 'femme', 'gamin', 'marchand', 'femme', 'nomade', 'marchand'];

/** Genre de personne de chaque habit, pour variete.js. */
const GENRES = ['homme', 'homme', 'peuple', 'homme', 'homme', 'vieux', 'homme', 'ado', 'femme', 'femme', 'femme', 'vieille', 'femme', 'femme', 'porteur', 'porteur', 'enfant', 'savant', 'nomade', 'garde', 'enfant', 'enfant', 'fillette', 'etudiant', 'etudiant', 'etudiant', 'porteur', 'porteur', 'vieux', 'savant'];
/** Il va tendre le bras vers quelqu'un (verbe « avec » des scènes) : le burnous est rejeté dans le dos, le grand voile devient un châle. */
function liberer(f) {
  if (f?.burnous && !f.burnous.rejete) { f.burnous.rejete = true; if (f.burnous.capuche === 'haute') f.burnous.capuche = 'basse'; f.port.couvert = false; }
  if (f?.coiffe?.type === 'voile' && !f.coiffe.style) f.coiffe = { type: 'voile', couleur: f.coiffe.couleur, accent: f.coiffe.accent, style: 'chale', bas: 0.94, recul: 0.05 };
}
/** Donne à chacun son propre modèle (g.modele) : le plus différent possible des quarante précédents. Les mêmes gens reviennent chaque jour. */
export function vetir(gens, graine) {
  const tirer = creerVariete(graine), h = creerHasard(graine * 13 + 5);
  gens.forEach((g, i) => {
    if (g.modele) return; const s = GENRES[g.habit] ?? 'homme';
    if (s === 'garde') { g.modele = { tenue: 'garde', graine: 60 + i, taille: 1.74 + h() * 0.12, fiche: { large: 0.95 + h() * 0.12, port: { mains: 0, pied: Math.floor(h() * 5), a: h(), b: h(), c: h(), d: h(), pas: h(), tempo: 0.9 + h() * 0.2 } } }; return; }
    const outre = g.role === 'eau' || (g.habit === 14 && g.role === 'passant' && !g.porte), t = HABITS[g.habit].taille; g.modele = tirer(s, { passant: g.role === 'passant' && !g.porte && !g.lampe && !outre, ...(t && t < 1.4 ? { taille: t * (0.95 + h() * 0.1) } : null), ...(outre ? { fiche: { objets: [['outre']] } } : null) }); if (g.touche) liberer(g.modele.fiche);
  });
}

/**
 * Rang des étals dans la liste : la prière (priere/ville_priere.js) y lit qui prie devant son étal (rangs 2, 7, 12…), qui reste (5, 19, 26…).
 * Prient sur place des gens debout dans la rue ; restent l'homme au fond de sa boutique et le marchand de Pise.
 */
const RANGS_ETALS = { 2: 'O2', 5: 'E9', 7: 'O4', 12: 'E0', 17: 'O5', 19: 'E8', 22: 'E11' };
function etals() {
  const l = VENDEURS.filter((v) => !v.aide), nom = (v) => v.cote + v.rang, reserves = Object.values(RANGS_ETALS), libres = l.filter((v) => !reserves.includes(nom(v)));
  return l.map((_, i) => (RANGS_ETALS[i] ? l.find((v) => nom(v) === RANGS_ETALS[i]) : libres.shift()));
}

/** Endroits où l'on s'arrête : { type, x, z, angle, siege?, etal? }. */
function haltes(posts) {
  const l = [];
  posts.forEach((p, i) => { for (const e of p.siege === true ? [-0.75, 0.05, 0.8] : [-0.7, 0.75]) l.push({ type: 'etal', x: p.cx, z: p.cz + e, angle: p.ca, etal: i }); });
  // Bancs ronds sous les oliviers : on s'assied au bord, dos au tronc
  for (const [x, z, A] of [[20.5, 14, [1.2, 2.3, 3.4]], [47, 15.5, [-2.4, -1.2, 2.9]], [44, -13, [-0.6, 0.5, -1.8]]]) for (const a of A) l.push({ type: 'banc', x: x + Math.sin(a) * 1.3, z: z + Math.cos(a) * 1.3, ax: x + Math.sin(a) * 2, az: z + Math.cos(a) * 2, angle: a, siege: 0.5 });
  // Fontaine : on boit, on remplit une outre
  for (const a of [0.4, 1.9, 3.2, 4.7]) l.push({ type: 'fontaine', x: 30 + Math.sin(a) * 2.95, z: -14 + Math.cos(a) * 2.95, angle: a + PI });
  // Conversations : des grappes serrées autour de ce qui attire, jamais au milieu des passages
  const cercle = (x, z, n, t, r = 0.55 + n * 0.07) => { for (let k = 0; k < n; k++) { const a = t + (k * 2 * PI) / n + 0.25 * Math.sin(k * 5 + x), q = r * (0.9 + 0.2 * Math.abs(Math.sin(k * 3 + z))); l.push({ type: 'causette', x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, angle: a + PI }); } };
  for (const [x, z, n, t] of [[41.4, -14.6, 4, 1], [25.4, -20.6, 4, 0.2], [17.9, -6.9, 4, 2.2], [31.6, 1.4, 5, 0.4], [23.8, 0.9, 3, 0.8], [36.2, 21.2, 4, 0.5], [44.4, 11.6, 3, 1.9], [52.6, 8.6, 3, 1.2], [22.6, 18.2, 3, 0.1], [47.4, -14.4, 3, 0.9], [62, 0.6, 2, 0.3], [27.8, 90, 2, 0.7], [-49.4, 28, 2, 1.1], [84, -30, 2, 0.2], [-48.6, -14, 3, 0.6], [81.6, 45.6, 3, 0.2]]) cercle(x, z, n, t);
  // Badauds en arc : ils tournent le dos à la place et regardent ce qui s'y passe. [x, z, rayon, de, à, combien]
  for (const [x, z, r, de, a, n] of [[45.4, 3.4, 3.3, -2.55, -0.5, 5], [49.6, -9.6, 3.6, -1.9, 0.6, 5], [33, 14.6, 2.1, -2.6, 1.9, 4], [35, -19.6, 4.6, 0.5, 1.5, 3], [38, 11.6, 4.7, 2.2, 4.1, 5]]) for (let k = 0; k < n; k++) { const q = de + ((a - de) * k) / Math.max(1, n - 1), R = r + 0.4 * Math.sin(k * 4.1 + x); l.push({ type: 'causette', public: true, x: x + Math.sin(q) * R, z: z + Math.cos(q) * R, angle: q + PI }); }
  // Devant le conteur : on s'assied sur les tapis
  for (const [x, z] of [[33.6, 8.5], [34.5, 8], [35.1, 7], [35.9, 6.4], [36.6, 7.4], [40.2, 6.4], [41, 7.1], [41.9, 8.4], [42.8, 8.9]]) { const a = Math.atan2(38 - x, 12 - z); l.push({ type: 'causette', public: true, x, z, ax: x - Math.sin(a) * 0.7, az: z - Math.cos(a) * 0.7, angle: a, siege: true }); }
  return l;
}

/** Couloirs de la place, entre les scènes et les étals : ils remplacent la boucle tracée par le plan de la ville. */
export const COULOIRS = [
  [[30, 26], [30.6, 19.4], [37, 18.2], [43.2, 17.8], [50, 11.2], [51.6, 3.4], [53.6, -2], [52, 0]], [[53.6, -2], [46.6, -5.8], [43.8, -8.6], [41.4, -12.6], [43.6, -17], [41.2, -23.4], [31, -26], [30, -26]],
  [[30.6, 19.4], [28.6, 7], [28.4, -3], [27.4, -8], [26, -12.6], [26.4, -17.4], [30, -26]], [[28.4, -3], [21.4, -2.2], [16.8, -1.6]], [[28.4, -3], [33.6, -7.4], [43.8, -8.6]], [[16, 25], [24.6, 20.4], [30.6, 19.4]], [[16.8, -1.6], [16.4, -18], [16, -33]],
];

/** Fiche commune, tous champs posés d'avance : rien ne s'alloue en marchant. */
export function fiche(o) {
  return {
    role: 'passant', habit: 0, plages: null, seuil: 0, lampe: false, porte: false, poste: null, x: 0, y: 12, z: 0, angle: 0, vitesse: 0, allure: 1.1, cote: 0, pause: 0, corps: null, visible: false,
    etat: 0, chemin: new Int16Array(64), n: 0, k: 0, halte: null, sortie: null, chez: null, duree: 0, tGeste: 2, assis: false, lent: 0, reste: INF, retard: 0, ecart: 0, ex: 0, ez: 0,
    croise: 0, vuA: -999, craint: 0, touche: false, lie: null, baisse: 0, geste: null, accroc: 0, face: false, salue: -99, plein: false, voisin: false, dCam: 0, apres: 1, scene: null, base: null, rentre: false, sx: 0, sz: 0, sv: 1, vers: null, sa: 0, tient: null, assisS: false, enRoute: false, voix: null, nom: null, modele: null, sien: null, tManie: 0, kManie: 0, capEcart: 0, bx: 0, bz: 0, ...o,
  };
}
const INF = 1e9;

/** @returns {{ gens: object[], posts: object[], haltes: object[] }} */
export function recenser() {
  const h = creerHasard(909), gens = [], tenants = etals(), posts = tenants.map(placerVendeur), suite = {}, un = (nom) => { const l = RANGS[nom]; suite[nom] = (suite[nom] ?? 0) + (h() < 0.25 ? 2 : 1); return l[suite[nom] % l.length]; }; // chacun son tour : deux voisins ne portent pas le même habit
  const ajouter = (nom, o) => { const habit = un(nom), H = HABITS[habit]; gens.push(fiche({ habit, tenue: H.voix ?? H.tenue, allure: 0.9 + h() * 0.5, cote: 0.35 + h() * 0.55, ...o })); };
  // Marchands : à leur étal le jour, quelques-uns rentrent dormir au creux de la journée. Leurs aides viennent et repartent avec eux.
  const genre = (v) => (v.qui.tenue === 'femme' ? 8 + (v.rang % 6) : v.qui.taille < 1.4 ? 16 : v.qui.fiche.visage.jeune ? 7 : v.rang % 7);
  tenants.forEach((v, i) => { const p = posts[i], a = 5.8 + h() * 1.1, b = 18 + h() * 1.1; ajouter('marchand', { habit: genre(v), tenue: v.qui.tenue, modele: v.qui, voix: v.voix ?? null, role: 'marchand', poste: p, x: p.x, z: p.z, angle: p.angle, plages: v.plages ?? (i % 3 === 1 && !p.dedans ? [a, 12.8 + h() * 0.4, 15 + h() * 0.5, b] : [a, b]) }); });
  const aides = VENDEURS.filter((v) => v.aide).map((v) => { const p = placerVendeur(v), g = gens[tenants.findIndex((q) => q.cote === v.cote && q.rang === v.rang)]; ajouter('marchand', { habit: genre(v), tenue: v.qui.tenue, modele: v.qui, role: 'aide', poste: p, x: p.x, z: p.z, angle: p.angle, plages: g.plages }); return p; });
  // Aube : porteurs d'eau et balayeurs, presque seuls
  for (let i = 0; i < 6; i++) ajouter('porteur', { role: 'eau', plages: i < 2 ? [4.6, 8.6, 10, 12.4, 15.8, 18.4] : [4.6 + i * 0.12, 8 + h()], allure: 0.95 + h() * 0.15 });
  for (const [x, z, a] of [[29.2, 34, 0.3], [31, 60, 3.4], [22, -6, 1.6], [39, 19.5, 2.4]]) ajouter('porteur', { role: 'balai', x, z, angle: a, bx: x, bz: z, plages: [4.8, 7 + h() * 0.4] });
  // Nuit : un garde et sa lampe, trois ombres pressées de rentrer
  ajouter('garde', { role: 'garde', lampe: true, plages: [19.6, 5.4], allure: 0.85, cote: 0 });
  for (let i = 0; i < 3; i++) ajouter(i === 1 ? 'femme' : 'nomade', { role: 'ombre', plages: [20.8 + i * 0.4, 4.4 - i * 0.7], allure: 1.35, cote: 1.05 });
  // Les passants : chacun a son seuil, toujours les mêmes sortent donc les premiers
  const n = 130;
  for (let i = 0; i < n; i++) ajouter(RUE[i % RUE.length], { seuil: (i + 0.5) / n, lampe: i % 3 === 0 && i < 40, porte: i % 5 === 3, voisin: i % 5 === 2 || i % 5 === 4 });
  return { gens, posts, aides, haltes: haltes(posts) };
}
