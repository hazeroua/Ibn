// Où chacun se tient pour prier : rangs épaule contre épaule, qui contournent les colonnes. Tirage stable : les mêmes gens, aux mêmes places. [F]
import { creerHasard } from '../../coeur/hasard.js';
import { creerVariete } from '../corps/variete.js';
import { CHAIRE, COLONNES, COUDE, COUR, FEMMES, IMAM, NEFS, PAS_RANG, PREMIER_RANG, SALLE, libre } from '../../monde/batiments/mosquee_plan.js';

/**
 * Habits des fidèles, tirés par l'outil de variété commun (corps/variete.js) : trente corps, visages, coupes et coiffes. Pas de cape à
 * capuche : elle passerait par-dessus la tête dans la prosternation. 0 l'imam ; 1 à 6 hommes ; 7, 8 porteurs ; 9 à 11 femmes ; 12, 13 enfants ;
 * puis la suite. ecole.js et campagne_priere.js se servent des quatorze premiers.
 */
export const HABITS_PRIERE = (() => {
  const tirer = creerVariete(1347, 40), un = (sorte, coupe, tete) => tirer(sorte, { ...(coupe && { coupe }), ...(tete && { tete }) });
  return [
    { tenue: 'marchand', graine: 71, barbe: 'pleine', couleurs: { robe: '#d2c6ac', parement: '#8a7a5a', coiffe: '#cfc5b0', cheveux: '#77716a' } },
    un('homme', 'longue', 'linge'), un('homme', 'gilet', 'turban'), un('homme', 'riche', 'linge'), un('vieux', 'longue', 'linge'), un('homme', 'longue', 'calotte'), un('homme', 'saroual', 'turban'), un('porteur', 'longue', 'bonnet'), un('porteur', 'saroual', 'rase'),
    un('femme', null, 'croise'), un('femme', null, 'long'), un('vieille', null, 'ouvert'), un('enfant', 'longue'), un('enfant', 'longue'),
    un('savant', 'riche', 'linge'), un('vieux', 'manteau', 'turban'), un('homme', 'longue', 'degarni'), un('etudiant', 'longue', 'calotte'), un('etudiant', 'gilet', 'turban'), un('peuple', 'saroual', 'nu'), un('peuple', 'longue', 'foulard'), un('homme', 'longue', 'bonnet'), un('homme', 'riche', 'turban'), un('vieux', 'longue', 'calotte'), un('homme', 'manteau', 'nu'), un('homme', 'gilet', 'bonnet'),
    un('femme', null, 'ouvert'), un('femme', null, 'croise'), un('ado', 'longue', 'nu'), un('enfant', 'longue', 'calotte'),
  ];
})();
const HOMMES = [1, 2, 3, 5, 6, 14, 16, 17, 18, 21, 22, 24, 25, 1, 5, 16, 21, 4, 15, 23, 7, 8, 19, 20, 28], VIEUX = [4, 15, 23], DAMES = [9, 10, 11, 26, 27], ENFANTS = [12, 13, 29, 28];

const h = { r: null };
/** Une fiche de fidèle, tous champs posés d'avance. retard : secondes derrière l'imam ; elan : vitesse propre de ses gestes ; trou : pas de côté qu'il fera pour serrer le rang. */
export function fidele(x, z, habit, r, o) {
  const t = 0.86 + r() * 0.26, c = (r() - 0.5) * 0.1;
  return { x, y: SALLE.sol, z, angle: (r() - 0.5) * 0.09, habit, dessin: 0, taille: 0.965 + r() * 0.07, r: t * (1 + c), v: t, b: t * (1 - c), visible: true, retard: 0.18 + r() * 0.6 + Math.max(0, r() - 0.8) * 3, elan: 0.86 + r() * 0.3, rang: 0, ordre: 0, etat: 0, femme: false, enfant: false, trou: 0, assis: false, pli: 0, redresse: false, px: x, pz: z, ...o };
}
/** Remplit un rang de x0 à x1, du milieu vers les bords ; `serre` : part des places prises (les vides se referment vers le milieu). Jamais deux voisins habillés pareil. */
function rang(l, z, x0, x1, serre, choix, r, o) {
  const m = (x0 + x1) / 2, places = []; for (let d = 0; d < (x1 - x0) / 2; d += COUDE) for (const s of d ? [1, -1] : [1]) { const x = m + s * d; if (libre(x, z) && x > x0 + 0.3 && x < x1 - 0.3 && !(z > 15.5 && x > CHAIRE.x && x < -20.5)) places.push(x); }
  const n = Math.round(places.length * serre), onde = r() * 6, G = []; for (let i = 0; i < n; i++) { let q = choix[Math.floor(r() * choix.length)]; for (let k = 0; k < 5 && (q === G[i - 1] || q === G[i - 2] || q === G[i - 4]); k++) q = choix[Math.floor(r() * choix.length)]; G.push(q); l.push(fidele(places[i] + (r() - 0.5) * 0.1, z + (r() - 0.5) * 0.13 + 0.05 * Math.sin(places[i] * 0.45 + onde), q, r, { ordre: l.length, ...o })); }
}
/** Un vide au milieu d'un rang : en se levant, tout un côté fera un pas pour le refermer. Seulement là où aucune colonne ne gêne. */
function ouvrir(l, k, r) {
  const L = l.filter((f) => f.rang === k && !f.dehors && !f.femme), s = r() < 0.5 ? 1 : -1, x0 = SALLE.axe + s * (2 + r() * 7), cote = L.filter((f) => (f.px - x0) * s > 0); if (!cote.length || cote.some((f) => !libre(f.px + s * 0.25, f.pz) || !libre(f.px + s * 0.5, f.pz))) return; for (const f of cote) f.trou = s * (0.42 + r() * 0.08);
}

/**
 * L'assemblée de la salle, l'imam en premier. `rangs` : rangs d'hommes pleins ; le dernier est entamé. `cour` : rangs dehors, le vendredi.
 * @returns {object[]}
 */
export function assembleeZitouna({ rangs = 11, dames = 2, cour = 0 } = {}) {
  const r = (h.r = creerHasard(1347)), l = [], a = NEFS[2].x0, b = NEFS[12].x1;
  l.push(fidele(IMAM.x, IMAM.z, 0, r, { angle: 0, retard: 0, elan: 1, taille: 1, r: 1, v: 1, b: 1, imam: true }));
  for (let k = 0; k < rangs; k++) {
    const z = PREMIER_RANG - k * PAS_RANG, dernier = k === rangs - 1, x0 = z < FEMMES.z1 + 1.6 ? Math.max(a, FEMMES.x1 + 0.3) : a;
    rang(l, z, x0, b, dernier ? 0.55 : k > rangs - 3 ? 0.92 : 1, HOMMES, r, { rang: k }); if (k > 1) ouvrir(l, k, r);
  }
  // Les enfants, dans les derniers rangs, chacun près de son père ; deux ne tiennent pas en place
  let agites = 0; for (const [k, ou] of [[8, [2, 5, 9, 16, 27]], [7, [4, 13, 22]], [5, [11]]]) { const L = l.filter((f) => f.rang === Math.min(k, rangs - 1)); for (const i of ou) { const p = L[i]; if (!p) continue; p.habit = ENFANTS[(i + k) % 4]; p.enfant = true; p.retard += 0.5; p.trou = 0; let d = 9; for (const f of L) if (!f.enfant && Math.abs(f.px - p.px) < d) { d = Math.abs(f.px - p.px); p.pere = f; } if (p.pere && !p.pere.petit) { p.pere.petit = p; p.pere.trou = 0; if (k === 8 && agites < 2) { p.remuant = true; agites++; } } } }
  // Trois vieillards prient assis, au pied d'une colonne : leurs genoux ne plient plus [P]
  { const pres = l.filter((f) => !f.enfant && !f.petit && !f.imam && f.rang > 1 && f.rang < 9 && COLONNES.some((c) => Math.abs(c.x - f.px) < 0.75 && Math.abs(c.z - f.pz) < 1.2)); for (const i of [4, 19, 33]) { const f = pres[i % Math.max(1, pres.length)]; if (f) { f.assis = true; f.habit = VIEUX[i % 3]; f.trou = 0; } } }
  for (let k = 0; k < dames; k++) rang(l, FEMMES.z1 - 1.35 - k * PAS_RANG, FEMMES.x0, FEMMES.x1, k ? 0.6 : 0.95, DAMES, r, { rang: 20 + k, femme: true });
  for (let k = 0; k < cour; k++) rang(l, COUR.z1 - 1.3 - k * PAS_RANG, NEFS[1].x0, NEFS[11].x1, k === cour - 1 ? 0.5 : 0.95, HOMMES, r, { rang: 30 + k, y: SALLE.sol + 0.013, dehors: true });
  return l;
}
