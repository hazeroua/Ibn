/**
 * Le camp au bord du chemin : cuisine, traîneaux, chevaux à l'attache, fosse, bois arraché aux palais, corneilles. Statut [P].
 * Tout tient entre 5 et 11 m de l'axe : le trajet du vieil homme (|x| < 3) et les caméras du récit restent dégagés.
 */
import { OBJETS } from '../decors/catalogue.js';
import { creerDecors } from '../decors/pose.js';
import { creerVolee } from '../decors/volee.js';
import { CAMP_SERRE, creerHommes } from './campement_dehors.js';
import { creerHasard } from '../../coeur/hasard.js';
import { creerCheval } from '../../personnages/cheval.js';

const GIVRE = [0.05, 0.05, 0.4], BOUEUX = [0.45, 0.05, 0.1], PI = Math.PI;
const livres = (A) => { A.poser(0, 0.39, -0.55, 0.1); OBJETS.coffre(A, { l: 0.8, h: 0.38, ouvert: true, dedans: () => OBJETS.pile_livres(A, { n: 4 }) }); A.fin(); A.poser(0.05, 0.39, 0.3, 1.4); OBJETS.ballot(A, {}); A.fin(); A.poser(-0.25, 0.39, 0.75); OBJETS.rouleaux(A, { n: 9 }); A.fin(); A.poser(0.28, 0.39, 0.72, 0.4); OBJETS.pile_livres(A, { n: 5 }); A.fin(); };
const vaisselle = (A) => { A.poser(0, 0.39, -0.5, 0.1); OBJETS.ballot(A, {}); A.fin(); A.poser(0.1, 0.39, 0.25, 1.2); OBJETS.coffre(A, { l: 0.75, h: 0.36 }); A.fin(); A.poser(0.1, 0.85, 0.25, 0.6, 0.12); OBJETS.plateau(A, { k: 0.3 }); A.fin(); };

export const CAMP = [
  { nom: 'la cuisine de campagne', x: 10.2, z: 121.5, a: -1.5, sale: [0.2, 0.3, 0.15], objets: [
    ['cendres', 0, 0, { k: 0.6 }], ['trepied', 0, 0, {}], ['buches', -1.7, -0.3, { n: 14, a: 0.4 }], ['billot', 1.5, 0.5, {}], ['carcasse', 2.1, -0.9, { pendue: true }], ['piquet', 2.1, -1.55, { t: 2.4 }], ['piquet', 2.1, -0.25, { t: 2.4 }], ['os', 1.2, 1.1, { n: 9 }], ['grande_jarre', -1.0, -1.3, { h: 0.8 }], ['jarre_cassee', -0.3, -1.6, { h: 0.6 }], ['sac', 0.6, -1.4, {}], ['sac', 0.95, -1.2, { couche: true }], ['couffin', 0.9, -0.4, { plein: 'oignon' }], ['bassine', -0.9, 0.9, { t: 1.3 }], ['ecuelle', 0.4, 1.1, {}], ['ecuelle', 0.1, 1.35, { rx: 0.7 }], ['cuillere', 0.6, 0.9, { t: 1.6 }], ['tabouret', -0.7, 1.4, {}], ['seau', -1.5, 0.8, { plein: 'eau' }], ['paquet_neige', 2.2, 1.2, { k: 0.5 }]],
    traces: [['tache', 0, 0, 1.5, 'cendre', {}], ['tache', 1.6, 0.8, 0.7, 'sang', {}], ['tache', 0, 0.9, 1.6, 'boue', {}], ['tache', 0.3, -0.4, 0.9, 'suie', {}]] },
  { nom: 'le traîneau aux livres', x: -7.6, z: 126.5, a: 2.7, sale: [0.1, 0, 0.18], objets: [
    ['traineau', 0, 0, { a: 0, charge: livres }], ['livre_ouvert', 0.95, 0.4, { a: 0.8 }], ['livre', 0.8, 1.2, { rx: 0.4 }], ['feuillets', 1.2, 0.9, { n: 10, k: 0.8 }], ['feuillets', 1.9, 2.1, { n: 5, k: 0.7 }], ['tissu_jete', -0.8, -0.8, { couleur: 0x5e2620, soie: true }], ['lampe_mosquee', -0.85, 0.5, { couchee: true, h: 0.32 }], ['corde_lovee', -0.7, 1.3, {}], ['paquet_neige', -1.1, -0.2, { k: 0.4 }]],
    traces: [['trainee', [[-0.42, -1], [-0.45, -3.5], [-0.1, -6.5]], 0.14, 'boue', {}], ['trainee', [[0.42, -1], [0.4, -3.5], [0.75, -6.5]], 0.14, 'boue', {}], ['pas', [[1.2, 2.4], [0.9, 0.2], [1.1, -2.5]], 'boue', {}]] },
  { nom: 'les chevaux à l’attache', x: -9, z: 104, a: PI / 2, sale: [0.25, 0, 0.12], objets: [
    ['ligne_attache', 0, 0, { a: 0, l: 7 }], ['mangeoire', -1.6, -0.75, { a: 0.1 }], ['foin', 1.7, -0.9, { k: 0.75, h: 0.4 }], ['foin', 0.5, -0.8, { k: 0.5, h: 0.2 }], ['crottin', -1.2, 2.4, {}], ['crottin', 0.9, 2.7, {}], ['crottin', 2.3, 2.1, {}], ['seau', 3.0, -0.6, { plein: 'eau' }], ['selle', 4.3, -0.3, {}], ['selle', 4.6, 0.6, {}], ['bride', 4.1, 0.9, {}], ['pelle', 3.75, 0.05, { fourche: true, rx: -0.12 }], ['brins', 0.5, 0.6, { k: 2.2, n: 220 }], ['ballot', -4.4, -0.4, {}]],
    traces: [['tache', 0, 1.3, 2.6, 'boue', { etire: 1.4, angle: 0 }], ['tache', -1.5, 2.2, 0.6, 'eau', {}], ['tache', 1.7, 1.9, 0.5, 'eau', {}]] },
  { nom: 'la fosse', x: 9, z: 99.5, a: 0.4, sale: BOUEUX, objets: [
    ['gravats', 1.5, 0.1, { k: 1, h: 0.45, n: 22, couleur: 0x3f342a }], ['gravats', 1.2, 1.1, { k: 0.7, h: 0.3, n: 12, couleur: 0x3a3028 }], ['pelle', 0.95, 0.8, { rx: 0.25, rz: 0.1 }], ['tessons', -0.6, 0.9, { n: 14 }], ['os', -0.5, -0.8, { n: 11 }], ['tissu_jete', 0.2, -1.3, { l: 0.7, p: 0.5 }], ['ecuelle', -1.1, 0.2, { rx: 1.2, y: 0.05 }], ['botte', -1.2, -0.5, {}], ['planche', 0, 0.1, { l: 2.6, a: 0.2, y: 0.03 }], ['planche', 0.1, 0.45, { l: 2.4, a: 0.1, y: 0.03 }]],
    traces: [['tache', 0, 0.2, 1.25, 'brulure', {}], ['tache', 0.2, 0.2, 2.1, 'boue', {}], ['pas', [[-0.9, 1.4], [-3, 3], [-6, 3.6]], 'boue', {}]] },
  { nom: 'les lances en faisceau', x: 8.6, z: 112.5, a: 0.2, sale: GIVRE, objets: [
    ['faisceau', 0, 0, { n: 6 }], ['bouclier', 0.75, 0.2, { rx: 1.15, a: 1.4, y: 0.3 }], ['bouclier', -0.4, 0.75, { rx: 1.2, a: 2.9, y: 0.31 }], ['casque', 0.2, 1.05, {}], ['faisceau', 2.0, 0.9, { n: 5, h: 2.1 }], ['carquois', 1.2, 1.0, {}], ['tapis_roule', -1.0, -0.4, { l: 1.3 }], ['tambour', 1.0, -0.8, { k: 0.36 }], ['paquet_neige', 0, -0.2, { k: 0.45, boueux: 0.2 }]] },
  { nom: 'les peaux tendues', x: -9.4, z: 113.5, a: 1.35, sale: [0.1, 0.05, 0.12], objets: [
    ['peau_tendue', 0, 0, { a: 0.15 }], ['peau_tendue', 1.65, -0.35, { a: -0.25, l: 1, h: 1.2, couleur: 0x5e4836 }], ['baquet', -1.2, 0.5, {}], ['tissu_jete', 0.7, 0.9, { couleur: 0x8a7a64, l: 1.1 }], ['tabouret', -0.6, 0.95, {}], ['poignard', -0.3, 0.8, { rz: 1.5, y: 0.03 }]], traces: [['tache', 0, 0.6, 0.9, 'sang', { force: 0.8 }], ['tache', -1.1, 0.7, 0.7, 'eau', {}]] },
  { nom: 'le bois des palais', x: -8.4, z: 89.5, a: 1.2, sale: [0.2, 0.1, 0.25], objets: [
    ['planche', 0, 0, { l: 2.3 }], ['planche', 0.1, 0.25, { l: 2, y: 0.04 }], ['planche', 0.2, 0, { l: 2.1, y: 0.08, rz: 0.06 }], ['planche', -0.2, 0.15, { l: 1.7, y: 0.14, a: 0.9 }], ['roue', 1.5, 0.2, { rx: 0.3, cassee: true }], ['zellige_brise', 0.8, 1.0, { n: 22, k: 0.45 }], ['hache', 0.9, 0.5, {}], ['souche', -1.3, 0.8, {}], ['branchages', -1.4, -0.6, { n: 9, t: 1.5 }], ['buches', 1.6, -0.9, { n: 8 }], ['caisse', -0.4, 1.2, { couvercle: false }], ['paquet_neige', 0.2, -0.7, { k: 0.5, boueux: 0.2 }]], traces: [['tache', 0.4, 0.8, 0.9, 'paille', {}]] },
  { nom: 'l’abri qui a cédé', x: 9.6, z: 81.5, a: -0.7, sale: GIVRE, objets: [
    ['abri_effondre', 0, 0, { a: 0.2 }], ['coffre', 1.9, 0.9, { l: 0.7, h: 0.33 }], ['marmite', -1.8, 0.9, { rz: 1.4, y: 0.12 }], ['botte', -1.5, 1.3, {}], ['tapis_roule', 1.4, 1.4, { l: 1.2 }], ['cendres', -2.5, 1.5, { k: 0.4 }], ['corde_lovee', -1.9, -0.9, {}]], traces: [['tache', -2.4, 1.5, 0.9, 'cendre', {}]] },
  { nom: 'la bête morte', x: -9.6, z: 78, a: 0.7, sale: [0.1, 0, 0.3], objets: [['carcasse', 0, 0, { t: 1.5 }], ['os', 0.9, 0.7, { n: 5, t: 1.6 }], ['bride', -0.8, 0.9, {}], ['paquet_neige', -0.6, -0.9, { k: 0.6, boueux: 0.1 }]], traces: [['tache', 0, 0.2, 1.3, 'sang', { force: 0.9 }], ['tache', 0.3, -0.2, 1.5, 'neige_sale', {}]] },
  { nom: 'le traîneau versé', x: 9.2, z: 65.5, a: -0.4, sale: [0.1, 0, 0.35], objets: [
    ['traineau', 0, 0, { a: 0.1, rz: -1.05, y: 0.42 }], ['ballot', 1.2, 0.3, { rz: 0.4 }], ['ballot', 1.5, -0.7, { l: 0.7 }], ['coffre', 1.1, 1.3, { l: 0.8, h: 0.36, ouvert: true, rz: 0.25 }], ['cruche_haute', 1.8, 0.6, { rz: 1.4, y: 0.08 }], ['tessons', 1.6, 1.1, { n: 18, k: 0.5 }], ['tissu_jete', 2.0, 1.5, { couleur: 0x2c3d44, soie: true, l: 1.3 }], ['chandelier', 0.8, 2.0, { rz: 1.45, y: 0.13 }], ['paquet_neige', -0.6, 0.5, { k: 0.7, h: 0.3, boueux: 0 }]], traces: [['trainee', [[-0.6, -1.2], [-1.4, -4], [-3, -8]], 0.9, 'neige_sale', {}]] },
  { nom: 'les boulets', x: -9.8, z: 56, a: 0.9, sale: GIVRE, objets: [
    ['boulets', 0, 0, { n: 15, k: 0.21 }], ['boulets', 1.7, 0.6, { n: 4, k: 0.2 }], ['planche', 1.2, -0.8, { l: 2.8 }], ['corde_lovee', -1.4, 0.4, { k: 0.32, n: 8 }], ['marteau', 0.9, 1.1, {}], ['cailloux', 0.8, 1.4, { n: 14, k: 0.8 }], ['cendres', -1.6, -1.6, { k: 0.45 }], ['roue', -0.6, -1.3, { k: 0.55, rx: 0.2 }]], traces: [['tache', 0.9, 1.2, 0.9, 'poussiere', {}]] },
  { nom: 'au pied du mur', x: -5.5, z: 10.5, a: 0.5, sale: [0.15, 0.05, 0.25], objets: [
    ['gravats', 0, 0, { k: 1.1, h: 0.35, n: 24, couleur: 0x6a5e50 }], ['boulets', 1.0, 0.9, { n: 2, k: 0.2 }], ['fleches', 1.6, -0.3, { n: 5 }], ['fleches', -1.3, 0.8, { n: 4 }], ['bouclier', -0.7, 1.2, { y: 0.03 }], ['panier', 1.9, 0.7, { rz: 1.3, y: 0.1 }], ['planche', -1.4, -0.4, { l: 2.2, rz: 0.12 }], ['tissu_jete', 0.6, 1.7, { couleur: 0x6a5238 }]], traces: [['tache', 0, 0.4, 1.7, 'neige_sale', {}]] },
  { nom: 'ce que la foule a perdu', x: 4.3, z: 45, sale: [0.2, 0, 0.3], objets: [['babouches', 0, 0, { t: 0.7 }], ['cruche_haute', 0.8, 1.6, { rz: 1.45, y: 0.07 }], ['tissu_jete', 1.4, -0.9, { l: 0.6, p: 0.5, couleur: 0x4a2a30 }], ['cheval_de_bois', -0.3, 0.7, { rz: 1.5, y: 0.04 }], ['couffin', 1.2, 0.4, { couche: true }]], traces: [['pas', [[-0.8, -4], [-0.4, 0], [-0.9, 5]], 'neige_sale', {}]] },
];

/** Corneilles : [x, z, angle]. */
const VOLEE = [[-9.1, 78.6, 1], [-10.3, 77.5, 2.6], [-8.7, 77.3, 4.2], [-8.1, 79.4, 0.3], [7.9, 98.7, 2], [8.6, 101, 5], [10.6, 100.9, 3.4], [12.1, 122.8, 4.6], [11, 124, 2.2], [-6.4, 11.8, 0.9], [-4.7, 9.6, 3.1], [6.3, 45.9, 4]];
const CHEVAUX = [[-9.75, 106.3, 'bai', 3], [-9.7, 103.9, 'gris', 8], [-9.8, 101.7, 'noir', 5]];

/** Par étapes. @returns {{ groupe, maj(dt, oeil) }} */
export function* creerBivouac(sol) {
  const decors = creerDecors([...CAMP, ...CAMP_SERRE], { sol: (x, z) => sol(x, z) + 0.02, graine: 1400, portees: [0, 40, 130], avance: true, differe: true, relief: 0.035 }), groupe = decors.groupe; groupe.name = 'bivouac';
  yield* decors.parEtapes();
  const chevaux = CHEVAUX.map(([x, z, robe, graine], i) => { const c = creerCheval({ robe, graine, harnache: false, detail: 1 }); c.groupe.position.set(x, sol(x, z), z); c.groupe.rotation.y = PI / 2 + [0.12, -0.2, 0.3][i]; c.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); if (i !== 1) c.brouter(true); groupe.add(c.groupe); return c; }), etat = { vitesse: 0, tourne: 0, auSol: true, vy: 0 };
  yield; for (const c of chevaux) for (let k = 0; k < 30; k++) c.maj(1 / 20, etat);

  yield; const volee = creerVolee(VOLEE, sol), hommes = creerHommes(sol, creerHasard(1399)); groupe.add(volee.groupe, hommes.groupe); let bete = 1;
  return {
    groupe, decors,
    maj(dt, oeil, tout = false) { decors.maj(oeil, tout); volee.maj(dt, oeil); hommes.maj(dt); if ((bete += dt) > 0.05) { for (const c of chevaux) if (c.groupe.position.distanceToSquared(oeil) < 2500) c.maj(Math.min(bete, 0.1), etat); bete = 0; } },
  };
}
