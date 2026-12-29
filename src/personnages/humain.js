// Fabrique des humains : un SkinnedMesh unique par personnage (un draw call), animé
// de façon procédurale. L'origine est aux pieds, le regard vers +Z local.
import * as THREE from 'three';
import { Batisseur, habiller } from './corps/batisseur.js';
import { composer, NOMS_TENUES } from './corps/tenues.js';
import { sculpterTete, poserBarbe, poserCheveux } from './corps/tete.js';
import { robe, manches, jambes, burnous, ceinture, gilet, gabarit } from './corps/vetements.js';
import { coiffer, foulardCou } from './corps/coiffes.js';
import { equiper, creerAccessoire } from './corps/accessoires.js';
import { PLAN, NOMS_OS, PAUME, I, D, appliquer, animerVisage, creerRobe, osDeRobe } from './corps/squelette.js';
import * as poses from './corps/poses.js';
import { GESTES, NOMS_GESTES } from './corps/gestes.js';
import { adoucir, borner, hasard, suivre, onduler } from './corps/maths.js';

export { NOMS_TENUES, NOMS_GESTES };
export { creerFoule } from './corps/foule.js';

const geometries = new Map();

/** Occlusion peinte : dessous du menton, bas des robes, aisselles. */
function ombrage(x, y, z) {
  let o = 1;
  if (y < 0.5) o -= 0.16 * (1 - y / 0.5);
  if (y > 1.43 && y < 1.5) o -= 0.14 * (1 - Math.abs(y - 1.465) / 0.035);
  if (y > 0.9 && y < 1.36 && Math.abs(x) > 0.12 && Math.abs(x) < 0.17) o -= 0.12;
  if (z < -0.05 && y > 1.1 && y < 1.45) o -= 0.05;
  return o;
}

/** Construit (ou retrouve) la géométrie d'une tenue composée. */
export function modeler(t, detail) {
  const cle = JSON.stringify(t) + detail;
  let g = geometries.get(cle);
  if (g) return g;
  const b = new Batisseur(NOMS_OS), r = hasard(t.taille * 100);
  b.ombrage = ombrage;
  jambes(b, t, detail);
  robe(b, t, detail);
  if (t.gilet) gilet(b, t, detail);
  manches(b, t, detail);
  if (t.ceinture) ceinture(b, t, detail);
  if (t.burnous) burnous(b, t, detail);
  if (t.foulard) foulardCou(b, t.foulard, detail, 1, detail > 0);
  if (t.fourrure) b.rouleau([0, 1.435, -0.012], 0.128, 0.108, 0.045, t.fourrure, ['torse', 0.85, 'cou', 0.15], { n: detail ? 16 : 9, m: 5, ix: 0.16, bosse: 0.12 });
  sculpterTete(b, t.visage, detail, !!t.coiffe);
  if (t.cheveux) poserCheveux(b, t.cheveux, t.poil, detail, r, t.visage, !!t.coiffe);
  if (t.barbe) poserBarbe(b, t.barbe, t.poil, detail, t.visage);
  coiffer(b, t, detail);
  equiper(b, t, detail);
  g = b.geometrie();
  g.userData.triangles = b.triangles;
  geometries.set(cle, g);
  return g;
}

const ETAT_VIDE = Object.freeze({ vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 });
const point = new THREE.Vector3(), inverse = new THREE.Matrix4();
const Q = new Float32Array(I.TAILLE);

const ANCRES = {
  mainD: ['mainD', PAUME[0] + D.epaule[0], PAUME[1] - D.poignet, PAUME[2]], mainG: ['mainG', -0.014, PAUME[1] - D.poignet, PAUME[2]],
  tete: ['tete', 0, 0.09, 0], bouche: ['tete', 0, 0.02, 0.11], dessus: ['tete', 0, 0.34, 0],
  torse: ['torse', 0, 0.08, 0], dos: ['torse', 0, 0.05, -0.19], ceinture: ['bassin', 0.19, 0.08, 0.04], epauleG: ['torse', 0.17, 0.24, 0], epauleD: ['torse', -0.17, 0.24, 0],
};

/**
 * @param {{tenue?: string, couleurs?: object, taille?: number, barbe?: string|boolean, graine?: number, detail?: 0|1}} options
 */
export function creerHumain(options = {}) {
  const detail = options.detail === 0 ? 0 : 1;
  const t = composer(options), alea = hasard((options.graine ?? 1) * 3.7 + t.nom.length);
  const geometrie = modeler(t, detail);
  const { maille, os } = habiller(geometrie, PLAN, 1.7, 0.95);
  const echelle = t.taille / 1.75, groupe = new THREE.Group();
  groupe.name = 'humain:' + t.nom;
  maille.scale.setScalar(echelle);
  groupe.add(maille);
  os.tete.scale.setScalar(t.tete);

  const forme = gabarit(t), listeRobe = osDeRobe(os), etoffe = creerRobe();
  const carac = {
    voute: t.voute, boite: t.boite, garde: t.garde ? 1 : 0, lent: t.lent ? 1 : 0, carrure: t.carrure * (t.burnous ? 1.03 : 1), decalage: alea() * 30,
    saillie: Math.max(0, forme.corps.av - 0.15), barbeLongue: t.barbe === 'longue',
  };
  const P = new Float32Array(I.TAILLE);
  const visage = { cligner: 0, bouche: 0, sourcils: 0, colere: 0, regardX: 0, regardY: 0, plisser: 0, sourire: 0, malice: t.visage.malice || 0 };
  const poids = { marche: 0, air: 0, assis: 0, monte: 0, grimpe: 0 };
  let temps = alea() * 40, phase = alea(), allure = 0, tourne = 0, penche = 0, accel = 0;
  let enAir = 0, chute = 0, reception = 0, elan = 0, siege = 0;
  let cible = null, lacet = 0, tangage = 0, parle = false, voix = 0, humeur = null;
  let prochainClin = 1 + alea() * 3, clin = 0;
  let actuel = null, ancien = null;
  const ancres = {}, objets = {};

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
    const d = g.def, fondu = d.libre ?? 0.22;
    g.t += dt;
    const fini = !g.boucle && g.t >= d.duree;
    if (fini) g.sortie = true;
    g.w = borner(g.w + (g.sortie ? -dt : dt) / fondu, 0, 1);
    const w = adoucir(0, 1, g.w);
    const u = g.boucle ? (g.t / d.duree) % 1 : Math.min(1, g.t / d.duree);
    Q.set(P);
    // Un geste tenu en boucle reste à son point fort au lieu de recommencer.
    d.poser(Q, g.boucle && d.tenu ? 0.5 : u, g.t, visage, carac);
    poses.melanger(P, Q, w);
    if (d.objet) { montrerObjet(g, w > 0.35); if (w > 0.35 && objets[d.objet]) d.placer(objets[d.objet], P, carac); }
    if (g.sortie && g.w <= 0) { montrerObjet(g, false); return null; }
    return g;
  }

  function diriger(dt, bloque) {
    let ly = 0, lx = 0;
    if (cible) {
      if (cible.isObject3D) cible.getWorldPosition(point); else point.copy(cible);
      inverse.copy(groupe.matrixWorld).invert();
      point.applyMatrix4(inverse);
      point.y -= 1.62 * echelle + P[1] * echelle;
      const plan = Math.hypot(point.x, point.z);
      ly = Math.atan2(point.x, point.z); lx = -Math.atan2(point.y, plan);
      // Derrière soi : on renonce plutôt que de se tordre le cou.
      if (Math.abs(ly) > 2.2 || plan < 0.15) { ly = 0; lx = 0; }
      ly = borner(ly, -1.25, 1.25); lx = borner(lx, -0.6, 0.65);
    }
    const f = bloque ? 0 : 1;
    lacet = suivre(lacet, ly * f, 6, dt); tangage = suivre(tangage, lx * f, 6, dt);
    const calme = cible ? 0.35 : 1;
    P[I.H + 1] = P[I.H + 1] * calme + lacet * 0.5; P[I.C + 1] = P[I.C + 1] * calme + lacet * 0.28; P[I.T + 1] += lacet * 0.14;
    P[I.H] += tangage * 0.6; P[I.C] += tangage * 0.3;
    visage.regardX += borner((ly - lacet) * 1.2 + lacet * 0.25, -1, 1); visage.regardY -= borner((lx - tangage) * 1.2 + tangage * 0.2, -1, 1);
  }

  function vivre(dt) {
    prochainClin -= dt;
    if (prochainClin < 0) { clin = 0.17; prochainClin = alea() < 0.18 ? 0.28 : 1.6 + alea() * 3.8; }
    clin = Math.max(0, clin - dt);
    visage.cligner = clin > 0 ? Math.sin((clin / 0.17) * Math.PI) ** 0.6 : 0;
    voix = suivre(voix, parle ? 1 : 0, 12, dt);
    const syllabe = Math.max(0, Math.sin(temps * 13.5) * 0.55 + Math.sin(temps * 8.3 + 1) * 0.5 + 0.15);
    visage.bouche = voix * syllabe * (0.55 + 0.45 * Math.abs(onduler(temps * 1.1, 3)));
    visage.sourcils = voix * 0.3 * Math.max(0, onduler(temps * 1.4, 6));
    visage.colere = t.visage.dur ? 0.5 : 0; visage.plisser = t.visage.malice ? 0.4 : t.visage.age * 0.25; visage.sourire = 0;
    if (humeur === 'colere') { visage.colere += 1; visage.plisser = 0.3; } else if (humeur === 'joie') { visage.sourire = 1; visage.sourcils += 0.4; } else if (humeur === 'peur') visage.sourcils += 1.2; else if (humeur === 'triste') { visage.colere -= 0.9; visage.plisser = 0.5; }
    // Petites saccades du regard quand rien ne l'occupe.
    visage.regardX = cible ? 0 : 0.55 * Math.tanh(3 * onduler(temps * 0.45, carac.decalage)); visage.regardY = cible ? 0 : 0.25 * onduler(temps * 0.4, carac.decalage + 3);
  }

  const humain = {
    groupe, maille, os, tenue: t.nom, taille: t.taille, triangles: geometrie.userData.triangles,

    /**
     * Fait vivre le personnage. etat : { vitesse (m/s), auSol, vy (m/s), tourne (rad/s, > 0 vers sa gauche),
     * assis (true = en tailleur, nombre = hauteur du siège), monte (true ou cheval.cavalier), grimpe (bool) }.
     */
    maj(dt, etat = ETAT_VIDE) {
      dt = Math.min(dt, 0.1);
      temps += dt;
      const monture = etat.monte || null, assisDemande = etat.assis || etat.assis === 0;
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
      vers('monte', monture ? 1 : 0, 14); vers('grimpe', etat.grimpe ? 1 : 0, 12);
      if (typeof etat.assis === 'number') siege = etat.assis / echelle; else if (etat.assis) siege = 0;

      if (solide || etat.grimpe) phase = (phase + (dt * (etat.grimpe ? Math.max(0.6, v) : v)) / (etat.grimpe ? 1.1 : poses.foulee(allure))) % 1;
      const wm = adoucir(0.03, 0.55, allure);
      poids.marche = wm;
      vivre(dt);

      poses.repos(P, temps, carac);
      if (wm > 0.001) {
        poses.marche(Q, phase, allure, carac);
        poses.melanger(P, Q, wm);
        // En s'arrêtant, les pieds se replacent par un petit pas, sans glisser.
        const pas = 4 * wm * (1 - wm) * 0.03;
        P[I.JAMBEG + 1] += pas; P[I.JAMBED + 1] += pas;
        const a = accel * (1 - wm * 0.2) * 0.022;
        P[I.BR] += borner(a, -0.16, 0.2);
      }
      const pivot = adoucir(0.35, 1.4, Math.abs(tourne)) * (1 - wm);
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
      if (ancien) ancien = avancerGeste(ancien, dt);
      if (actuel) actuel = avancerGeste(actuel, dt);
      diriger(dt, poids.air > 0.5);
      if (visage.sourire) visage.plisser = Math.max(visage.plisser, 0.35 * visage.sourire);

      // Virage : tout le corps se penche vers l'intérieur, la tête anticipe.
      const inclinaison = borner(tourne * allure * 0.022, -0.3, 0.3) * wm * (1 - poids.air) + (monture ? borner(tourne * 0.09, -0.16, 0.16) : 0);
      penche = suivre(penche, inclinaison, 8, dt);
      os.racine.rotation.z = -penche;
      P[I.H + 1] += borner(tourne * 0.12, -0.35, 0.35); P[I.H + 2] += penche * 0.6;

      const suspendu = poids.monte > 0.5 || poids.air > 0.3 || poids.grimpe > 0.5 || (actuel && actuel.def === GESTES.corde);
      const souffle = monture ? Math.min(6, (etat.vitesse || (monture.vitesse ?? 0)) * 0.5) : allure + poids.air * 4;
      appliquer(os, listeRobe, P, forme, etoffe, dt, temps, souffle, suspendu ? -5 : 0);
      if (detail) animerVisage(os, visage, temps, souffle);
    },

    /** Joue un geste ; { boucle: true } le tient jusqu'au suivant ; null arrête. */
    geste(nom, { boucle, objet = true } = {}) {
      const def = nom ? GESTES[nom] : null;
      if (nom && !def) { console.warn('Geste inconnu : ' + nom); return; }
      if (actuel && def && actuel.def === def && !actuel.sortie && (boucle ?? def.boucle)) { actuel.boucle = true; return; }
      if (ancien) montrerObjet(ancien, false);
      ancien = actuel;
      if (ancien) ancien.sortie = true;
      actuel = def ? { def, nom, t: 0, w: 0, boucle: boucle ?? !!def.boucle, sortie: false, sansObjet: !objet } : null;
    },
    /** Nom du geste en cours, ou null. */
    get gesteActuel() { return actuel && !actuel.sortie ? actuel.nom : null; },
    /** Tourne tête et yeux vers un point du monde (Vector3 ou Object3D suivi), ou null. */
    regarder(p) { cible = p ? (p.isObject3D ? p : new THREE.Vector3().copy(p)) : null; },
    parler(oui) { parle = !!oui; },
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
    /** Phase de la foulée (0 et 0,5 = poses des talons gauche et droit), pour les bruits de pas. */
    get phase() { return phase; },
    liberer() { groupe.removeFromParent(); maille.skeleton.dispose(); },
  };
  humain.maj(0.0001, ETAT_VIDE);
  return humain;
}
