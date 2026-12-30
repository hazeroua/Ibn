// Fabrique des humains : un SkinnedMesh unique par personnage (un draw call), animé
// de façon procédurale. L'origine est aux pieds, le regard vers +Z local.
import * as THREE from 'three';
import { Batisseur, alleger, MATIERES, habiller, lireDetail, munirDetail } from './corps/batisseur.js';
import { nuancer } from './corps/ports.js';
import { Inertie } from './corps/inertie.js'; // d'un geste filmé à l'autre, sans fondu
import { Demarche } from './corps/demarche.js'; // partir, s'arrêter, se tourner : les pieds tiennent au sol
import { MATIERE, MATIERE_VISAGE, MATIERE_POIL, OMBRE_POIL, PRES, matierePoil } from './corps/matiere.js';
import { lireTete, NOMS_EXPRESSIONS, oublierVisage } from './corps/donnees.js';
import { oublierCrane } from './corps/crane.js';
import { composer, NOMS_TENUES } from './corps/tenues.js';
import { sculpterTete } from './corps/tete.js';
import { poserMembres } from './corps/mains.js';
import { Poils, fourrer, planter } from './corps/poils.js';
import { manches } from './corps/manches.js';
import { robe, jambes, burnous, ceinture, gilet, gabarit } from './corps/vetements.js';
import { coiffer, foulardCou, fourrure } from './corps/coiffes.js';
import { sculpterGrosPlan, monterGrosPlan } from './corps/heros.js';
import { equiper, creerAccessoire } from './corps/accessoires.js';
import { PLAN, NOMS_OS, PAUME, PRISES, I, D, appliquer, animerVisage, creerRobe, osDeRobe } from './corps/squelette.js';
import { PIECE, galonsDe } from './corps/etoffes.js';
import { tablier, manteau } from './corps/pieces.js';
import { coudre } from './corps/etoffes_plis.js';
import { ombrerLeger } from './corps/ombre_legere.js';
import { OMBRE_CORPS, creerAssise, jeterAssises } from './corps/etoffes_assis.js';
import { faconDe } from './corps/assises.js';
import { creerTemps } from './corps/etoffes_temps.js';
import { creerCapuchon, enCapuchon } from './corps/capuchon.js';
import { Parole } from './corps/parole.js';
import * as poses from './corps/poses.js';
import { GESTES, NOMS_GESTES } from './corps/gestes.js';
import { adoucir, borner, bosse, hasard, mixer, suivre, onduler } from './corps/maths.js';
import { CLES, EMOTIONS } from './corps/emotions.js';

export { NOMS_TENUES, NOMS_GESTES };
export { creerFoule } from './corps/foule.js';

const geometries = new Map(), RANG_OS = new Map(NOMS_OS.map((n, i) => [n, i]));
/** Finesse des chairs : 3 pour un héros vu de près, sinon le niveau de détail. */
const finesse = (t, detail) => (detail > 1 && t.heros ? 3 : detail);

/** Occlusion peinte, tout en dégradés : dessous du menton, bas des robes, aisselles. */
function ombrage(x, y) {
  return 1 - 0.14 * adoucir(0.5, 0, y) - 0.14 * bosse((y - 1.47) ** 2, 0.03) - 0.16 * bosse((Math.abs(x) - 0.145) ** 2, 0.022) * adoucir(1.36, 1.26, y) * adoucir(0.9, 1.05, y);
}

/** Finesse gardée par chaque tenue de passant, pour tenir sous 5 000 triangles. */
const SOBRE = { femme: 0.5, porteur: 0.12, marchand: 0.12, garde: 0, soldat: 0, nomade: 0 };
/** Construit (ou retrouve) la géométrie d'une tenue composée. detail : 3 (gros plan : vêtements seuls, voir heros.js), 2 (proche), 1 (moyen), 0 (foule). */
export function modeler(t, detail) { const e = batir(t, detail); let r; do r = e.next(); while (!r.done); return r.value; }
/** Le même, une pièce à la fois : l'atelier de la ville (ville/corps.js) étale le travail sur plusieurs images. */
function* batir(t, detail) {
  const cle = JSON.stringify(t) + detail, part = t.heros ? 1 : SOBRE[t.nom] ?? 0.2;
  let g = geometries.get(cle);
  if (g) return g;
  if (t.robe.rayures && detail) t = { ...t, robe: { ...t.robe, motif: t.robe.rayures, rayures: null } }; // tissées dans l'étoffe (etoffes.js), pas peintes par facettes
  const b = new Batisseur(NOMS_OS), f = finesse(t, detail);
  const piece = (nom) => { b.piece = PIECE[nom]; b.galons = galonsDe(t, nom); }; b.graine = t.graine;
  b.ombrage = ombrage; b.neige = t.neige; b.forme = t.visage.forme; b.fin = f > 2;
  alleger(part);
  piece('jambes'); jambes(b, t, detail === 2 && !t.heros && t.robe.bas < 0.2 ? 1 : detail); // sous une robe longue, on ne voit que les pieds
  piece('robe'); robe(b, t, detail === 2 && !t.heros && t.burnous ? 1 : detail); alleger(1); yield; alleger(part); // sous un burnous, elle est presque toute cachée
  piece('gilet'); if (t.gilet) gilet(b, t, detail);
  piece('manche'); manches(b, t, detail === 2 && !t.heros && t.burnous ? 1 : detail); alleger(1); yield; alleger(part);
  piece('ceinture'); if (t.ceinture) ceinture(b, t, detail);
  piece('burnous'); if (t.burnous) burnous(b, t, detail);
  if (t.tablier) { piece('aucune'); tablier(b, t, detail); } if (t.manteau) { piece('ceinture'); manteau(b, t, detail); }
  piece('foulard'); b.matiere = MATIERES.laine; if (t.foulard) foulardCou(b, t.foulard, detail, 1, !!t.visage.jeune, t.cou ?? 1);
  piece('aucune'); if (t.fourrure) fourrure(b, COL.c, COL.rx, COL.rz, COL.tube, t.fourrure, COL.os, detail, COL.ix);
  if (detail < 3) { sculpterTete(b, t, f); alleger(1); yield; alleger(part); poserMembres(b, t, detail === 2 ? 3 : f, t.manches.longue === false); } alleger(1); yield; alleger(part);
  b.matiere = MATIERES.laine; b.tissu = null;
  piece(t.coiffe?.type === 'voile' ? 'voile' : 'coiffe'); coiffer(b, t, detail); piece('aucune');
  equiper(b, t, detail);
  alleger(1); if (detail) { yield; b.lisser(); yield; }
  g = b.geometrie(); if (detail) yield; const zones = g.userData.pieces;
  const couture = coudre(g, t, detail); g = couture.next ? yield* couture : couture; if (!detail) g.userData.zones = zones; // la foule lointaine teint chaque pièce (foule.js)
  g.userData.detail = detail; if (detail === 1 || detail === 2) { const autre = cle.slice(0, -1) + (3 - detail); g.userData.jumelle = () => geometries.get(autre); }
  geometries.set(cle, g);
  return g;
}

/** Col de fourrure de Tamerlan : anneau, puis touffes. */
const COL = { c: [0, 1.45, -0.016], rx: 0.125, rz: 0.105, tube: 0.036, ix: 0.2, os: ['torse', 0.85, 'cou', 0.15] };
const BORD = { c: [0, 1.703, -0.01], rx: 0.088, rz: 0.106, tube: 0.021, ix: -0.08, os: ['tete', 1] };
/** Fourrures d'une tenue pour le gros plan. */
const fourruresDe = (t) => (t.fourrure ? [{ ...COL, tube: 0.03, l: 0.036, nb: 3050, couleur: t.fourrure, clair: '#8a6f57', sens: -0.8 }, ...(t.coiffe.type === 'bonnet' ? [{ ...BORD, l: 0.02, nb: 2600, couleur: '#3a2a1f', clair: '#8a6a4c', sens: -0.15, travers: 1.1, arc: [-1.35, 1.9] }] : [])] : []);
/** Barbe, cheveux, sourcils, fourrures (null au niveau foule). */
function planterPoils(t, detail) {
  if (!detail) return null;
  const cle = 'poils' + JSON.stringify(t) + detail;
  if (geometries.has(cle)) return geometries.get(cle);
  const p = new Poils(RANG_OS), f = finesse(t, detail);
  planter(p, t, f);
  if (t.fourrure) {
    fourrer(p, { ...COL, rangs: 6, tours: 20, l: 0.032, couleur: t.fourrure, clair: '#5a4433', sens: -1 }, f, t.neige);
    if (t.coiffe.type === 'bonnet') fourrer(p, { ...BORD, rangs: 5, tours: 22, l: 0.017, couleur: '#2b1e16', clair: '#5a4431', sens: -0.2, leve: 0.22, travers: 0.7, arc: [-1.5, 1.7], graine: 9 }, f, t.neige);
  }
  const g = p.geometrie();
  geometries.set(cle, g);
  return g;
}

/** Fabrique d'avance tout ce qu'il faut à un habitant de la ville, étape par étape. */
export function* preparerHumain(options) {
  const t = composer(options); lireTete(t.visage.forme, 2); yield;
  for (const n of [2, 1]) { yield* batir(t, n); yield; planterPoils(t, n); yield; }
}
/** Se défait du modèle d'un habitant parti au loin : ses formes, son visage. */
export function oublierHumain(options) {
  const t = composer(options), cle = JSON.stringify(t);
  for (const c of [cle + 0, cle + 1, cle + 2, cle + 3, 'poils' + cle + 1, 'poils' + cle + 2]) { jeterAssises(geometries.get(c)); geometries.get(c)?.dispose(); geometries.delete(c); }
  const h = enCapuchon(t); if (h) for (const c of [1, 2]) { const q = JSON.stringify(h) + c, g = geometries.get(q); if (g) { jeterAssises(g); g.dispose(); geometries.delete(q); } }
  oublierVisage(t.visage.forme); oublierCrane(t.visage.forme);
}

const ETAT_VIDE = Object.freeze({ vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 });
const vu = new THREE.Vector3(), point = new THREE.Vector3(), inverse = new THREE.Matrix4();
const Q = new Float32Array(I.TAILLE);

const ANCRES = {
  mainD: ['mainD', PAUME[0] + D.epaule[0], PAUME[1] - D.poignet, PAUME[2]], mainG: ['mainG', -0.014, PAUME[1] - D.poignet, PAUME[2]],
  tete: ['tete', 0, 0.09, 0], bouche: ['tete', 0, 0.02, 0.11], dessus: ['tete', 0, 0.34, 0],
  torse: ['torse', 0, 0.08, 0], dos: ['torse', 0, 0.05, -0.19], ceinture: ['bassin', 0.19, 0.08, 0.04], epauleG: ['torse', 0.17, 0.24, 0], epauleD: ['torse', -0.17, 0.24, 0],
};

/**
 * @param {{tenue?: string, couleurs?: object, taille?: number, barbe?: string|boolean, graine?: number, detail?: 0|1|2, neige?: number}} options
 * neige : 0 à 1, neige prise dans la barbe, les épaules et la coiffe.
 * Le personnage rendu expose reglerDetail(n) : 2 (proche), 1 (moyen), 0 (foule).
 */
export function creerHumain(options = {}) {
  const detail = lireDetail(options);
  const t = composer(options), alea = hasard((options.graine ?? 1) * 3.7 + t.nom.length);
  const geometrie = modeler(t, detail);
  // Chaque visage a ses yeux à lui : les os des globes prennent leur vraie place.
  const globes = lireTete(t.visage.forme, 1).yeux, plan = PLAN.map((l) => (l[0] === 'oeilG' ? [l[0], l[1], ...globes[0].c] : l[0] === 'oeilD' ? [l[0], l[1], ...globes[1].c] : l));
  const { maille, os } = habiller(geometrie, plan, 1.7, 0.95), expression = NOMS_EXPRESSIONS.map(() => 0);
  maille.morphTargetInfluences = expression; maille.customDepthMaterial = OMBRE_CORPS; ombrerLeger(maille);
  const poils = new THREE.SkinnedMesh(new THREE.BufferGeometry(), MATIERE_POIL);
  poils.morphTargetInfluences = expression; poils.customDepthMaterial = OMBRE_POIL;
  poils.bind(maille.skeleton, maille.bindMatrix); poils.boundingSphere = maille.boundingSphere; poils.boundingBox = maille.boundingBox;
  poils.castShadow = poils.receiveShadow = true;
  // Gros plan : mesuré à l'écran par le rendu, monté ou démonté au `maj` suivant.
  // D'une distance à l'autre, l'un se fond dans l'autre par une trame ; à une coupe de caméra, l'échange est immédiat.
  let gros = null, montre = false, voulu = false, impose = null, fondu = 0, dernierePart = 0, coupe = true, poilFondu = null;
  const efface = { value: 0 };
  const cadrer = (rendu, scene, camera) => {
    if (!camera.isPerspectiveCamera || humain.detail < 2) { voulu = false; return; }
    os.tete.getWorldPosition(vu).applyMatrix4(camera.matrixWorldInverse);
    const part = vu.z < -0.05 ? (0.12 * echelle * camera.projectionMatrix.elements[5]) / -vu.z : 0; // part de la hauteur d'image prise par la tête
    // En jeu, contre un mur, la caméra touche le héros : sa tête de gros plan rend la place à celle de jeu, qui s'efface avec le corps.
    if (PRES.value && part > 0 && -vu.z < (montre ? 1.6 : 1.8)) { voulu = false; coupe = true; dernierePart = part; return; }
    if (part > dernierePart * 1.2 || part < dernierePart * 0.83) coupe = true;
    dernierePart = part;
    voulu = part > (t.heros ? 0.065 : 0.2) * (montre ? 0.85 : 1) && Math.abs(vu.x * camera.projectionMatrix.elements[0]) < -vu.z * 1.3;
  };
  /** Pendant le fondu, le corps de jeu reste entier dessous ; il se dévêt de sa tête quand le gros plan est complet. */
  const poserFondu = (k) => {
    fondu = k; gros?.doser(k); efface.value = k;
    if (k >= 1) { maille.geometry = modeler(t, 3); poils.visible = false; } else if (maille.geometry !== modeles[2]) { maille.geometry = modeles[2] ??= modeler(t, 2); vetir(2); }
    if (k > 0 && k < 1) poils.material = poilFondu ??= matierePoil('poils', efface); else poils.material = MATIERE_POIL;
  };
  const modeles = {};
  const avancerFondu = (dt) => { if (!gros || fondu === (montre ? 1 : 0)) return; const k = borner(fondu + (montre ? dt : -dt) / 0.45, 0, 1); poserFondu(k); if (!k) gros.montrer(false); };
  const basculer = () => {
    const oui = impose ?? voulu, net = coupe || impose !== null; coupe = false; if (oui === montre) return;
    if (oui && !gros) { gros = monterGrosPlan(sculpterGrosPlan(t, RANG_OS, fourruresDe(t)), maille, expression, echelle, groupe); gros.montrer(false); }
    if (oui && !montre && !gros.maillages[0].visible) poserFondu(0);
    montre = oui; if (oui) gros.montrer(true);
    if (net) { poserFondu(oui ? 1 : 0); gros?.montrer(oui); }
  };
  const vetir = (n) => {
    maille.material = n > 1 ? MATIERE_VISAGE : MATIERE;
    const g = planterPoils(t, n); poils.visible = !!g; if (g) poils.geometry = g;
  };
  vetir(detail);
  const echelle = t.taille / 1.75, groupe = new THREE.Group();
  groupe.name = 'humain:' + t.nom;
  const large = t.large ?? 1; // maigre ou épais : tout le corps, sauf la tête
  maille.scale.set(echelle * large, echelle, echelle * (1 + (large - 1) * 0.8)); poils.scale.copy(maille.scale);
  groupe.add(maille, poils);
  os.tete.scale.set(t.tete / large, t.tete, t.tete / (1 + (large - 1) * 0.8));
  // Le menton d'un vrai corps est plus près des épaules que ne l'était l'ancien modelé.
  os.cou.position.y -= 0.02; os.tete.position.y -= 0.008 + 0.038 * (t.visage.petit || 0); // un enfant a la tête dans les épaules

  const forme = gabarit(t), listeRobe = osDeRobe(os), etoffe = creerRobe();
  const carac = {
    voute: t.voute, boite: t.boite, garde: t.garde ? 1 : 0, lent: t.lent ? 1 : 0, carrure: t.carrure * (t.burnous ? 1.03 : 1), decalage: alea() * 30, port: t.port ?? null,
    saillie: Math.max(0, forme.corps.av - 0.15), pente: t.pente ?? 0, ecart: t.ecart ?? 0, libre: 1, duo: null, inertie: new Inertie(), demarche: new Demarche(!!t.heros), enferme: !!(t.burnous && !t.burnous.rejete) || (t.coiffe?.type === 'voile' && !t.coiffe.style), barbeLongue: t.barbe === 'longue',
  };
  const facon = faconDe(carac), assise = creerAssise(maille, os, t, forme, carac), habits = creerTemps(t.robe.sale ?? 1, (t.graine * 0.37) % 1), capuchon = creerCapuchon(t, batir, (t.graine * 0.61) % 1); // sa façon de s'asseoir, et son habit posé dessus
  const tempo = t.port?.tempo ?? 1; // chacun son rythme
  const P = new Float32Array(I.TAILLE), prises = { G: { p: PRISES.poing, w: 0, vise: 0 }, D: { p: PRISES.poing, w: 0, vise: 0 } };
  forme.corps.pente = t.pente ?? 0; forme.corps.ecart = t.ecart ?? 0; forme.corps.prises = prises; forme.corps.tic = carac.decalage; forme.corps.rejete = !!t.burnous?.rejete; if (t.burnous && !t.burnous.rejete) { forme.corps.manche = Math.min(forme.corps.manche ?? 0.06, 0.012); forme.corps.tasse = 1; } // caché sous le manteau, le coude se tasse, chez les héros aussi
  const visage = { cligner: 0, bouche: 0, levres: 0, sourcils: 0, colere: 0, regardX: 0, regardY: 0, plisser: 0, sourire: 0, peine: 0, malice: t.visage.malice || 0 };
  let saccade = 0, sx = 0, sy = 0, ex = 0, ey = 0;
  const poids = { marche: 0, air: 0, assis: 0, monte: 0, grimpe: 0 };
  let temps = alea() * 40, phase = alea(), allure = 0, tourne = 0, penche = 0, accel = 0;
  let enAir = 0, chute = 0, reception = 0, elan = 0, siege = 0;
  let cible = null, lacet = 0, tangage = 0, humeur = null, tenu = 0, attend = 0, oeilY = 0, oeilX = 0, converge = 0.004, hoche = 0;
  const emoi = Object.fromEntries(CLES.map((k) => [k, 0])); let ressent = EMOTIONS.calme, vigueur = 0;
  const parole = new Parole(hasard((options.graine ?? 1) * 5.3 + 2));
  let prochainClin = 1 + alea() * 3, clin = 0;
  let actuel = null, ancien = null, retrait = 0;
  const ancres = {}, objets = {}, repere = new THREE.Vector3();

  /** On pose ses affaires pour s'asseoir et pour prier ; on les reprend en se relevant. */
  const affaires = t.port?.tient ? [os.charge, os.portee, ...(t.port.tient === 'canne' ? [os.outil] : t.port.tient === 'couffin' ? [os.pendant] : [])] : null; let posees = 0;
  function deposer(oui, dt) { const k = borner(posees + (oui ? dt : -dt) * 5, 0, 1); if (k === posees) return; posees = k; for (const o of affaires) o.scale.setScalar(Math.max(1e-4, 1 - k)); }

  function montrerObjet(g, visible) {
    const nom = g.def.objet;
    if (!nom || g.sansObjet) return;
    let m = objets[nom];
    if (!m) {
      if (!visible) return;
      m = objets[nom] = creerAccessoire(nom);
      os[g.def.attache || 'torse'].add(m);
    }
    m.visible = visible;
  }

  function avancerGeste(g, dt) {
    const d = g.def, fondu = (d.libre ?? 0.22) / t.lenteur;
    g.t += dt * t.lenteur * tempo;
    const fini = !g.boucle && g.t >= d.duree;
    if (fini) { if (d.vrai && !g.sortie) carac.inertie.lancer(); g.sortie = true; }
    g.w = borner(g.w + (g.sortie ? -dt : dt) / fondu, 0, 1);
    if (d.vrai && g.sortie) return g.w > 0 ? g : null; // un geste filmé s'arrête net : l'inertie fait le raccord
    const w = d.vrai ? 1 : adoucir(0, 1, g.w);
    const u = g.boucle ? (g.t / d.duree) % 1 : Math.min(1, g.t / d.duree);
    Q.set(P);
    // Un geste tenu en boucle reste à son point fort au lieu de recommencer.
    d.poser(Q, g.boucle && d.tenu ? 0.5 : u, g.t, visage, carac); if (t.port && !d.assise) nuancer(Q, t.port, g.nom === 'porter_long' || g.nom === 'soutenir_long' ? 1.4 : 1.2, g.nom === 'porter');
    poses.melanger(P, Q, w);
    if (d.objet) { montrerObjet(g, w > 0.35); if (w > 0.35 && objets[d.objet]) d.placer(objets[d.objet], P, carac); }
    if (g.sortie && g.w <= 0) { montrerObjet(g, false); return null; }
    return g;
  }

  /** Le regard : l'œil saute sur la cible et s'y pose, la tête suit un peu plus tard, l'épaule si c'est loin. L'œil corrige tout ce que fait le corps. */
  let buste = 0;
  function diriger(dt, bloque) {
    let ly = 0, lx = 0, loin = 9, vise = !!cible && !bloque;
    const pli = P[I.BR] + P[I.V] + P[I.T];
    if (vise) {
      if (cible === 'mains') point.set((0.35 * P[I.BRASG] + 0.65 * P[I.BRASD]) * echelle, (0.35 * P[I.BRASG + 1] + 0.65 * P[I.BRASD + 1]) * echelle, (0.35 * P[I.BRASG + 2] + 0.65 * P[I.BRASD + 2]) * echelle);
      else { if (cible.isObject3D) cible.getWorldPosition(point); else point.copy(cible); inverse.copy(groupe.matrixWorld).invert(); point.applyMatrix4(inverse); point.x -= P[I.B] * echelle; point.y -= P[I.B + 1] * echelle; point.z -= P[I.B + 2] * echelle; } // la tête est au-dessus du bassin, même quand il s'écarte
      point.y -= 1.62 * echelle; point.z -= (0.07 + 0.5 * pli) * echelle;
      const plan = Math.hypot(point.x, point.z); loin = Math.hypot(plan, point.y);
      ly = Math.atan2(point.x, point.z); lx = -Math.atan2(point.y, plan);
      // Derrière soi : on renonce plutôt que de se tordre le cou.
      if (Math.abs(ly) > 2.2 || plan < 0.08) { ly = 0; lx = 0; vise = false; }
      ly = borner(ly, -1.5, 1.5); lx = borner(lx, -0.75, 1.05);
    }
    tenu = suivre(tenu, vise ? 1 : 0, 5, dt);
    if (vise) {
      const saut = Math.abs(ly - oeilY) + Math.abs(lx - oeilX);
      if (saut > 0.22 && attend <= 0) { attend = 0.1 + 0.1 * alea(); if (saut > 0.4 && clin <= 0) clin = 0.17; }
      oeilY = suivre(oeilY, ly, 38, dt); oeilX = suivre(oeilX, lx, 38, dt);
    } else { oeilY = suivre(oeilY, 0, 8, dt); oeilX = suivre(oeilX, 0, 8, dt); }
    const calme = 1 - 0.65 * tenu; P[I.H + 1] *= calme; P[I.C + 1] *= calme;
    buste = suivre(buste, vise && Math.abs(ly) > 0.5 ? borner(Math.sign(ly) * (Math.abs(ly) - 0.5) * 0.55, -0.42, 0.42) : 0, 2.6, dt); P[I.V + 1] += buste * 0.45; P[I.T + 1] += buste * 0.55; P[I.T + 2] -= buste * 0.09;
    const y0 = P[I.BR + 1] + P[I.V + 1] + P[I.T + 1] + P[I.C + 1] + P[I.H + 1], x0 = pli + P[I.C] + P[I.H];
    attend = Math.max(0, attend - dt);
    if (attend <= 0) { // un petit écart se règle de l'œil seul
      lacet = suivre(lacet, vise ? borner(Math.sign(ly) * Math.max(0, Math.abs(ly) - 0.26) * 1.02 - y0, -1.3, 1.3) : 0, 6.5, dt); tangage = suivre(tangage, vise ? borner(lx * 0.72 - x0, -0.5, 0.5) : 0, 6, dt);
    }
    P[I.H + 1] += lacet * 0.54; P[I.C + 1] += lacet * 0.3; P[I.T + 1] += lacet * 0.16; P[I.H] += tangage * 0.65; P[I.C] += tangage * 0.35;
    visage.regardX = mixer(visage.regardX, ex + borner((oeilY - y0 - lacet) / 0.5, -1.15, 1.15), tenu); visage.regardY = mixer(visage.regardY, ey - borner((oeilX - x0 - tangage) / 0.36, -1.2, 1.2), tenu);
    if (hoche > 0) { hoche = Math.max(0, hoche - dt); P[I.H] += 0.085 * Math.sin((1.1 - hoche) * 11.4) * Math.min(1, hoche * 2.5); } // il hoche la tête en écoutant
    // L'émotion porte aussi la tête et les épaules ; l'œil corrige et reste sur sa cible
    P[I.H] += emoi.tete + parole.tete; visage.regardY += ((emoi.tete + parole.tete) / 0.36) * tenu + parole.regard; P[I.T] -= 0.035 * parole.poitrine; P[I.EG] += 0.03 * parole.poitrine; P[I.ED] += 0.03 * parole.poitrine; // la voix porte la tête, le souffle lève la poitrine
    P[I.EG] += emoi.epaules; P[I.ED] += emoi.epaules * 0.8;
    converge = suivre(converge, vise ? Math.min(0.12, 0.031 / Math.max(0.2, loin)) : 0.004, 20, dt);
  }

  let fond = alea() * 60;
  function vivre(dt) {
    prochainClin -= dt;
    // Un regard dur ne cille presque pas.
    if (prochainClin < 0) { clin = 0.17; prochainClin = t.visage.dur ? 6 + alea() * 9 : alea() < 0.18 ? 0.28 : 2 + alea() * 4.2; }
    clin = Math.max(0, clin - dt);
    visage.cligner = clin > 0 ? Math.sin((clin / 0.17) * Math.PI) ** 0.6 : 0;
    parole.avancer(dt);
    visage.bouche = parole.bouche; visage.levres = parole.levres; visage.sourcils = parole.sourcils;
    visage.colere = parole.effort * (t.visage.dur ? 0.5 : 0.2); visage.plisser = parole.effort * 0.3; visage.sourire = 0; visage.peine = 0;
    if (humeur === 'colere') { visage.colere += 1; visage.plisser = 0.3; } else if (humeur === 'joie') { visage.sourire = 1; visage.sourcils += 0.4; } else if (humeur === 'peur') visage.sourcils += 1.2; else if (humeur === 'triste') { visage.peine = 1; visage.plisser = 0.25; }
    // Ce qu'il ressent monte et retombe doucement, par-dessus la parole.
    for (const k of CLES) emoi[k] = suivre(emoi[k], (ressent[k] || 0) * vigueur, Math.abs(ressent[k] || 0) > 0.8 ? 7 : 3, dt); // une vraie émotion saisit, puis s'efface lentement
    fond += dt; visage.sourcils += 0.09 * Math.sin(fond * 0.83 + 1.7 * Math.sin(fond * 0.31)); visage.plisser += 0.05 * Math.sin(fond * 0.57 + 2); visage.sourire += 0.06 * Math.sin(fond * 0.43 + 4); /* un visage n’est jamais au repos */
    visage.sourire += emoi.sourire; visage.colere += emoi.colere; visage.peine += emoi.peine; visage.sourcils += emoi.sourcils; visage.plisser += emoi.plisser; visage.levres = Math.max(visage.levres, emoi.levres * (1 - Math.min(1, parole.bouche * 2)));
    visage.bouche = Math.max(visage.bouche, emoi.bouche);
    // Petites saccades du regard quand rien ne l'occupe.
    saccade -= dt;
    if (saccade < 0) {
      saccade = (cible ? 0.5 : 0.9) + alea() * (t.visage.dur ? 5 : 2.4);
      const e = cible ? 0.07 : t.visage.dur ? 0.12 : 0.45; sx = (alea() - 0.5) * 2 * e; sy = (alea() - 0.5) * e;
    }
    ex = suivre(ex, sx, 38, dt); ey = suivre(ey, sy, 38, dt);
    visage.regardX = ex; visage.regardY = ey;
  }

  const humain = {
    groupe, maille, os, carac, tenue: t.nom, taille: t.taille,
    /** { eau, poussiere } de 0 à 1 : ce que le temps et la route ont laissé sur ses habits. */
    habits,

    /**
     * Fait vivre le personnage. etat : { vitesse (m/s), auSol, vy (m/s), tourne (rad/s, > 0 vers sa gauche),
     * assis (true = en tailleur, nombre = hauteur du siège), monte (true ou cheval.cavalier), grimpe (bool) }.
     */
    maj(dt, etat = ETAT_VIDE) {
      basculer();
      dt = Math.min(dt, 0.1); avancerFondu(dt);
      temps += dt * tempo;
      const monture = etat.monte || null, assisDemande = etat.assis || etat.assis === 0;
      if (affaires) deposer(assisDemande || (!!actuel && actuel.nom.startsWith('priere')), dt);
      const v = monture ? 0 : Math.abs(etat.vitesse || 0) / echelle, solide = etat.auSol !== false;
      const avant = allure;
      allure = suivre(allure, v, 14, dt);
      accel = suivre(accel, dt > 0 ? borner((allure - avant) / dt, -9, 9) : 0, 7, dt);
      tourne = suivre(tourne, etat.tourne || 0, 8, dt);

      // Contact : on tolère les petites marches avant de déclencher la pose de saut.
      if (!solide && !monture) {
        enAir += dt; chute = Math.min(chute, etat.vy || 0);
        if ((etat.vy || 0) > 1.5) enAir = Math.max(enAir, 0.1);
      } else {
        if (enAir > 0.1) elan = borner(-chute / 8, 0.25, 1) * (allure > 2 ? 0.55 : 1);
        enAir = 0; chute = 0;
      }
      elan = suivre(elan, 0, 6.5, dt); reception = suivre(reception, elan, 26, dt);
      const vers = (nom, oui, raideur) => { poids[nom] = Math.abs(poids[nom] - oui) < 0.002 ? oui : suivre(poids[nom], oui, raideur, dt); };
      vers('air', enAir > 0.09 ? 1 : 0, enAir > 0 ? 13 : 16); vers('assis', assisDemande ? 1 : 0, 5);
      // L'attitude propre au personnage reprend dès qu'aucun geste ne l'occupe.
      if (t.attitude) { const libre = !monture && !etat.grimpe && enAir < 0.09; if (!actuel && libre) humain.geste(t.attitude); else if (actuel && !libre && actuel.nom === t.attitude) humain.geste(null); }
      vers('monte', monture ? 1 : 0, 14); vers('grimpe', etat.grimpe ? 1 : 0, 12);
      if (typeof etat.assis === 'number') siege = etat.assis / echelle; else if (etat.assis) siege = 0;

      const pieds = carac.demarche; phase = pieds.suivre(dt, v, allure, phase, groupe, maille.scale, solide && !monture && !etat.grimpe && poids.air + poids.assis + poids.monte + poids.grimpe < 0.02);
      if (solide || etat.grimpe) phase = (phase + dt * (etat.grimpe ? Math.max(0.6, v) / 1.1 : pieds.rythme(v / poses.foulee(allure)))) % 1;
      const wm = adoucir(0.03, 0.55, allure);
      poids.marche = wm;
      vivre(dt);

      poses.repos(P, temps, carac); pieds.noter(P);
      if (wm > 0.001) {
        poses.marche(Q, phase, allure, carac);
        poses.melanger(P, Q, wm);
        const a = accel * (1 - wm * 0.2) * 0.022;
        P[I.BR] += borner(a, -0.16, 0.2);
      }
      pieds.corriger(P, Q, dt, phase, v, allure, wm); pieds.dresser(P, 1 - wm, carac.lent);
      const pivot = 0; // les pieds se replacent d'eux-mêmes (demarche.js)
      if (pivot > 0.01) {
        if (wm < 0.2) phase = (phase + dt * 1.5 * pivot) % 1;
        poses.pivoter(P, phase, pivot);
      }
      if (poids.air > 0.003) { poses.saut(Q, temps, etat.vy || 0, carac); poses.melanger(P, Q, poids.air); }
      if (poids.assis > 0.003) { poses.assis(Q, temps, siege, carac); poses.melanger(P, Q, poids.assis); }
      if (poids.grimpe > 0.003) { poses.grimpe(Q, phase, carac); poses.melanger(P, Q, poids.grimpe); }
      if (poids.monte > 0.003) {
        const m = monture && typeof monture === 'object' ? monture : null;
        if (m) m.tenu = 6; // signale à la bête qu'on tient ses rênes
        const vm = m && m.vitesse !== undefined ? m.vitesse : etat.vitesse || 0;
        if (!m || m.phase === undefined) phase = (phase + dt * (vm < 0.1 ? 0 : 0.75 + vm * 0.1)) % 1;
        poses.monte(Q, temps, m && m.phase !== undefined ? m.phase : phase, vm, !!(m && m.dromadaire), carac);
        poses.melanger(P, Q, poids.monte);
      }
      poses.amortir(P, reception * (1 - poids.monte));
      carac.libre = 1 - Math.max(wm, poids.assis, poids.monte, poids.grimpe, poids.air); // debout et immobile : un geste filmé peut prendre aussi les jambes
      if (ancien) ancien = avancerGeste(ancien, dt);
      if (actuel) actuel = avancerGeste(actuel, dt);
      carac.inertie.corriger(P, dt);
      diriger(dt, poids.air > 0.5);
      if (visage.sourire) visage.plisser = Math.max(visage.plisser, (t.visage.contenu ? 0.5 : 0.35) * visage.sourire);
      if (t.visage.contenu) { visage.sourcils += 0.3 * visage.sourire; visage.sourire *= 0.07; } // rit des yeux seulement

      // Virage : tout le corps se penche vers l'intérieur, la tête anticipe.
      const inclinaison = borner(tourne * allure * 0.022, -0.3, 0.3) * wm * (1 - poids.air) + (monture ? borner(tourne * 0.09, -0.16, 0.16) : 0);
      penche = suivre(penche, inclinaison, 8, dt);
      os.racine.rotation.z = -penche;
      P[I.H + 1] += borner(tourne * 0.12, -0.35, 0.35); P[I.H + 2] += penche * 0.6 + emoi.penche;

      habits.maj(dt, groupe.matrixWorld, monture ? monture.vitesse ?? etat.vitesse ?? 0 : allure, !!monture); assise.eau = habits.eau; assise.poussiere = habits.poussiere; if (capuchon && !montre && !fondu) capuchon.maj(maille, humain.detail, habits.eau);
      const accroupi = Math.max(actuel?.def.assise ? adoucir(0, 1, actuel.w) : 0, ancien?.def.assise ? adoucir(0, 1, ancien.w) : 0) * (1 - poids.assis);
      if (accroupi > poids.assis) assise.maj(dt, accroupi, 'accroupi', 0); else assise.maj(dt, poids.assis, siege > 0.05 ? 'siege' : facon, siege);
      const suspendu = poids.monte > 0.5 || poids.air > 0.3 || poids.grimpe > 0.5 || (actuel && actuel.def === GESTES.corde);
      const souffle = monture ? Math.min(6, (etat.vitesse || (monture.vitesse ?? 0)) * 0.5) : allure + poids.air * 4;
      forme.corps.enveloppe = maille.geometry.userData.enveloppe ?? (maille.geometry.userData.debout ?? geometrie).userData.enveloppe; forme.corps.couvert = t.garde ? 0 : (1 - Math.max(poids.monte, poids.grimpe, poids.air, poids.assis, prises.G.w, prises.D.w)) * (1 - Math.max(actuel ? adoucir(0, 1, actuel.w) : 0, ancien ? adoucir(0, 1, ancien.w) : 0)); // au repos et en marche, les mains restent sous le manteau
      etoffe.cheval = monture ? poids.monte : 0; etoffe.mehari = !!monture?.dromadaire;
      if (parole.main && !monture && !t.port && prises.D.w < 0.05 && !(actuel && actuel.nom.startsWith('jeu_'))) { const q = parole.main * (1 - poids.marche); P[I.BRASD] += 0.02 * q; P[I.BRASD + 1] += 0.085 * q; P[I.BRASD + 2] += 0.06 * q; } // la main scande
      if (carac.duo) carac.duo.corriger(P, dt); // une main posée sur quelqu'un (gestes_a_deux.js)
      appliquer(os, listeRobe, P, forme, etoffe, dt, temps, souffle, suspendu ? -5 : 0);
      for (const c in prises) { const q = prises[c]; q.w = suivre(q.w, q.vise, 7, dt); }
      const cachees = (actuel?.def.cacheMains ? adoucir(0.55, 1, actuel.w) : 0) + (ancien?.def.cacheMains ? adoucir(0.55, 1, ancien.w) : 0);
      if (cachees !== retrait) { retrait = cachees; const e = 1 - 0.97 * Math.min(1, cachees); for (const m of [os.mainG, os.mainD]) { m.scale.setScalar(e); m.position.y = D.poignet - D.coude + 0.12 * (1 - e); } os.radiusG.scale.setScalar(e); os.radiusD.scale.setScalar(e); } // le poignet rentre avec la main
      if (humain.detail) { animerVisage(os, expression, visage, t.visage, temps, souffle); os.oeilG.rotation.y -= converge; os.oeilD.rotation.y += converge; } // les deux yeux se rejoignent sur la cible
    },

    /** Ferme une main ('D' ou 'G') sur un objet : 'poing', 'pommeau', 'piece', 'corde', 'renes', 'posee' ; null la relâche. */
    prise(main, nom) { const q = prises[main]; if (!nom || !PRISES[nom]) q.vise = 0; else { if (q.w < 0.02) q.p = PRISES[nom]; else if (q.p !== PRISES[nom]) q.p = PRISES[nom]; q.vise = 1; } },
    /** Joue un geste ; { boucle: true } le tient jusqu'au suivant ; null arrête. */
    geste(nom, { boucle, objet = true } = {}) {
      const def = nom ? GESTES[nom]?.choisir?.(carac) ?? GESTES[nom] : null; // rire, parler : chacun sa manière
      if (nom && !def) { console.warn('Geste inconnu : ' + nom); return; }
      if (actuel && def && actuel.def === def && !actuel.sortie && (boucle ?? def.boucle)) { actuel.boucle = true; return; }
      if (ancien) montrerObjet(ancien, false);
      ancien = actuel; if (def?.vrai || ancien?.def.vrai) carac.inertie.lancer();
      if (ancien) { ancien.sortie = true; for (const c in ancien.def.prise) humain.prise(c, null); }
      if (def) for (const c in def.prise) humain.prise(c, def.prise[c]);
      actuel = def ? { def, nom, t: def.entrer ? def.entrer(carac) : (boucle ?? def.boucle) && t.port ? (carac.decalage * 1.7) % def.duree : 0, w: 0, boucle: boucle ?? !!def.boucle, sortie: false, sansObjet: !objet } : null;
    },
    /** Nom du geste en cours, ou null. */
    get gesteActuel() { return actuel && !actuel.sortie && actuel.nom !== t.attitude ? actuel.nom : null; },
    /** Tourne tête et yeux vers un point du monde (Vector3 ou Object3D suivi), 'mains' pour son propre ouvrage, ou null. */
    get cible() { return cible; },
    regarder(p) { cible = p ? (p.isObject3D || p === 'mains' ? p : repere.copy(p)) : null; },
    /** Une émotion juste et petite (corps/emotions.js) ; force de 0 à 1. Elle s'ajoute à l'humeur de l'histoire. */
    ressentir(nom, force = 1) { ressent = EMOTIONS[nom] ?? EMOTIONS.calme; vigueur = force; },
    /** Deux petits hochements de tête. */
    hocher() { if (hoche <= 0) hoche = 1.1; },
    /** Vrai s'il est en train de parler. */
    get parle() { return parole.bouche > 0.02; },
    /** true ou un texte (la bouche en suit les syllabes ; duree en secondes, facultative) ; false se tait. */
    parler(oui, duree) { if (oui) parole.dire(oui, duree, t.lenteur); else parole.taire(); },
    /** La bouche, la tête et la main suivent une vraie prise (audio/voix.js) : sa lecture, et l'horloge du son. */
    suivreVoix(lu, horloge) { parole.suivreSon(lu, horloge); },
    /** 'joie' | 'colere' | 'peur' | 'triste' | null */
    humeur(nom) { humeur = nom || null; },
    /** Point d'attache : mainD, mainG, tete, bouche, dessus, torse, dos, ceinture, epauleG, epauleD. */
    ancre(nom) {
      if (!ancres[nom]) {
        const [parent, x, y, z] = ANCRES[nom] || ANCRES.torse, a = new THREE.Object3D();
        a.position.set(x, y, z);
        os[parent].add(a);
        ancres[nom] = a;
      }
      return ancres[nom];
    },
    /** Gros plan : true ou false l'impose, null laisse le cadrage décider (par défaut). */
    grosPlan(oui) { impose = oui ?? null; basculer(); },
    /** Fabrique d'avance le gros plan, pour qu'une cinématique ne marque pas d'arrêt. */
    preparer() { sculpterGrosPlan(t, RANG_OS, fourruresDe(t)); modeler(t, 3); },
    /** Vrai quand son habit assis est calculé pour chaque modèle déjà montré : une scène peut l'attendre sous le noir. */
    get drape() { return assise.prete; },
    /** Phase de la foulée (0 et 0,5 = poses des talons gauche et droit), pour les bruits de pas. */
    get phase() { return phase; },
    liberer() { groupe.removeFromParent(); maille.skeleton.dispose(); },
  };
  munirDetail(humain, (n) => modeler(t, n), detail, (n) => { vetir(n); montre = false; fondu = 0; poils.material = MATIERE_POIL; gros?.montrer(false); });
  maille.onBeforeRender = capuchon ? (rendu, scene, camera) => { capuchon.vu = true; cadrer(rendu, scene, camera); } : cadrer;
  Object.defineProperty(humain, 'triangles', { get: () => maille.geometry.userData.triangles + (montre ? gros.triangles : 0) + (poils.visible ? poils.geometry.userData.triangles : 0), enumerable: true });
  humain.maj(0.0001, ETAT_VIDE);
  return humain;
}
