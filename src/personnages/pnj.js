/**
 * Personnages non joueurs : regard vers le joueur, routines (rester, patrouiller, suivre, aller à),
 * veille au loin. La vie de la ville (passants, marchands, bêtes) est dans le dossier ville/.
 */
import * as THREE from 'three';
import { amortir, amortirAngle, ecartAngle } from '../coeur/hasard.js';
import { humainSimple, importer } from '../coeur/remplacants.js';
import { suivreDetail } from '../coeur/detail.js';
import { creerVie } from './ville/vie.js';
import { creerBetes } from './ville/betes.js';
import { creerCampagne } from './campagne/campagne.js';
import { densite, moment } from './ville/horaires.js';

const VEILLE = 90, RAYON = 0.3, TAILLE = 1.65;
const HAUTEUR_YEUX = 1.6;

export async function creerPnj(ctx) {
  const { collisions, terrain } = ctx;
  const mod = await importer('../personnages/humain.js');
  const fabrique = mod?.creerHumain ?? humainSimple;
  const tous = new Map(), presents = collisions.vivants[1];
  const regardJoueur = new THREE.Vector3();
  let graine = 10, foule = null;
  // Le récit cherche la caravane dès le chargement ; la campagne la mettra en marche ensuite.
  ctx.caravane ??= { position: { x: 420, z: 560 }, guide: { position: { x: 420, y: 0, z: 560 } } };

  function ombres(h) { h.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }

  /**
   * @param {{id?: string, nom?: string, tenue?: string, x: number, y?: number, z: number, angle?: number,
   *   geste?: string, role?: string, regarde?: boolean, options?: object}} o
   */
  function creer(o) {
    const id = o.id ?? `pnj${graine}`;
    if (tous.has(id)) api.retirer(id);
    const humain = fabrique({ tenue: o.tenue ?? 'marchand', graine: graine++, ...o.options });
    ombres(humain);
    ctx.scene.add(humain.groupe);
    const position = new THREE.Vector3(o.x, o.y ?? collisions.sol(o.x, terrain.hauteur(o.x, o.z), o.z), o.z), vitesse = new THREE.Vector3();
    const etat = { vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 };
    const detail = suivreDetail(humain);
    let routine = null, angleBase = o.angle ?? 0, tourne = 0, gesteBoucle = null, retard = 1;

    /** Marche vers un point ; renvoie la distance restante. */
    function marcher(but, allure, dt, arret = 0.35) {
      const dx = but.x - position.x, dz = but.z - position.z, d = Math.hypot(dx, dz);
      const va = d > arret ? Math.min(allure, 0.4 + d * 1.6) : 0;
      if (d > arret) {
        const a = Math.atan2(dx, dz), avant = p.angle;
        p.angle = amortirAngle(p.angle, a, 7, dt);
        tourne = ecartAngle(avant, p.angle) / dt;
      }
      const f = Math.max(0.15, Math.cos(ecartAngle(p.angle, Math.atan2(dx, dz))));
      vitesse.x = amortir(vitesse.x, Math.sin(p.angle) * va * f, 8, dt);
      vitesse.z = amortir(vitesse.z, Math.cos(p.angle) * va * f, 8, dt);
      return d;
    }
    function freiner(dt) { vitesse.x = amortir(vitesse.x, 0, 9, dt); vitesse.z = amortir(vitesse.z, 0, 9, dt); tourne = 0; }

    const p = {
      id, nom: o.nom ?? '', role: o.role ?? '', tenue: o.tenue, humain, groupe: humain.groupe, position, vitesse, angle: angleBase,
      /** Regarde le joueur quand il s'approche (vrai par défaut). */
      regarde: o.regarde !== false,
      actif: true, endormi: false, sansCollision: false, r: 0.24, get x() { return position.x; }, get y() { return position.y; }, get z() { return position.z; }, get absent() { return !p.actif || p.endormi; },
      rester(angle) { routine = null; if (angle !== undefined) angleBase = angle; return p; },
      /** Ronde entre des points [{x, z}] ou [[x, z]]. */
      patrouiller(points, { vitesse: v = 1.25, pause = 2, boucle = true } = {}) {
        const pts = points.map((q) => (Array.isArray(q) ? { x: q[0], z: q[1] } : q));
        let i = 0, attente = 0, sens = 1;
        routine = (dt) => {
          if (attente > 0) { attente -= dt; freiner(dt); return; }
          if (marcher(pts[i], v, dt) < 0.5) {
            attente = pause * (0.4 + Math.random());
            if (boucle) i = (i + 1) % pts.length; else { if (i + sens < 0 || i + sens >= pts.length) sens = -sens; i += sens; }
          }
        };
        return p;
      },
      /** Suit une cible ({position} ou {x, z}, le joueur par défaut) ; suivre(null) arrête. */
      suivre(cible = ctx.joueur, { distance = 2.2, vitesse: vmax = 6 } = {}) {
        if (!cible) return p.rester();
        routine = (dt) => {
          const c = cible.position ?? cible, d = Math.hypot(c.x - position.x, c.z - position.z);
          if (d > distance) marcher(c, d > distance + 3 ? vmax : 2.2, dt, distance); else freiner(dt);
        };
        return p;
      },
      /** Va à un point ; promesse tenue à l'arrivée (ou au bout de `delai` secondes, sans blocage). */
      allerA(x, z, { vitesse: v = 1.5, delai = 60, arret = 0.4 } = {}) {
        const but = Array.isArray(x) ? { x: x[0], z: x[1] } : typeof x === 'object' ? x : { x, z };
        return new Promise((fin) => {
          let t = 0, bloque = 0;
          routine = (dt) => {
            t += dt;
            const ax = position.x, az = position.z, d = marcher(but, v, dt, arret);
            bloque = Math.hypot(vitesse.x, vitesse.z) > 0.3 && Math.hypot(ax - (p.dernierX ?? ax), az - (p.dernierZ ?? az)) < 0.15 * dt ? bloque + dt : 0;
            p.dernierX = ax; p.dernierZ = az;
            if (d < arret + 0.15 || t > delai || bloque > 3) { routine = null; angleBase = p.angle; fin(d < arret + 0.6); }
          };
        });
      },
      /** Tourne vers un angle ou un point. */
      tournerVers(a) { angleBase = typeof a === 'number' ? a : Math.atan2(a.x - position.x, a.z - position.z); return p; },
      teleporter(x, z, angle = p.angle, y) {
        position.set(x, y ?? collisions.sol(x, terrain.hauteur(x, z), z), z);
        vitesse.set(0, 0, 0); p.angle = angleBase = angle; placer();
        return p;
      },
      geste(nom, options) { gesteBoucle = options?.boucle ? nom : null; humain.geste?.(nom, options ?? {}); return p; },
      /** Fait bouger les lèvres : un texte (syllabes suivies) et sa durée en secondes, true, ou false pour se taire. */
      parler(texte, duree) { humain.parler?.(texte, duree); return p; },
      /** Fabrique d'avance le gros plan du visage : à appeler avant un dialogue ou une cinématique. */
      preparer() { humain.preparer?.(); return p; },
      assis(v) { etat.assis = v; return p; },
      /** S'assied : hauteur du siège en mètres, ou rien pour s'asseoir en tailleur. */
      asseoir(hauteur = true) { routine = null; etat.assis = hauteur; return p; },
      lever() { etat.assis = false; return p; },
      get estAssis() { return etat.assis !== false; },
      retirer: () => api.retirer(id),
      get visible() { return p.actif; },
      set visible(v) { p.actif = !!v; humain.groupe.visible = p.actif && !p.endormi; },
      maj(dt) {
        if (!p.actif) return;
        const j = ctx.joueur.position, c = ctx.camera.position;
        const d = Math.min(Math.hypot(j.x - position.x, j.z - position.z), Math.hypot(c.x - position.x, c.z - position.z));
        const dort = d > VEILLE;
        if (dort !== p.endormi) { p.endormi = dort; humain.groupe.visible = !dort; }
        if (dort) return;
        detail(Math.hypot(c.x - position.x, c.y - position.y, c.z - position.z));
        if (routine) routine(dt); else {
          freiner(dt);
          let a = angleBase;
          const dj = Math.hypot(j.x - position.x, j.z - position.z);
          if (p.regarde && dj < 3.4) { // il pivote si le joueur est franchement de côté
            const vers = Math.atan2(j.x - position.x, j.z - position.z);
            if (Math.abs(ecartAngle(angleBase, vers)) > 0.9 && !etat.assis) a = vers;
          }
          const av = p.angle;
          p.angle = amortirAngle(p.angle, a, 4, dt);
          tourne = ecartAngle(av, p.angle) / dt;
        }
        const bouge = vitesse.x * vitesse.x + vitesse.z * vitesse.z > 1e-4;
        if (bouge) {
          vitesse.y = Math.min(0, vitesse.y) - 14 * dt;
          if (p.sansCollision) { position.x += vitesse.x * dt; position.z += vitesse.z * dt; position.y = collisions.sol(position.x, position.y, position.z); } else collisions.deplacer(position, vitesse, dt, RAYON, TAILLE);
        }
        placer();
        if (p.regarde) {
          if (d < 9) {
            // Il te regarde, puis revient un instant à ses pensées : personne ne fixe quelqu'un sans arrêt. En dialogue, ses yeux restent sur toi.
            const attentif = ctx.recit?.occupe || ctx.cameraJeu?.prise; if ((p.tour -= dt) <= 0 || p.tour === undefined || Number.isNaN(p.tour)) { p.ailleurs = !p.ailleurs && Math.random() < (d < 2.6 ? 0.45 : 0.8); p.tour = p.ailleurs ? 1.2 + Math.random() * 2.6 : 1.8 + Math.random() * 3; p.coin = (Math.random() - 0.5) * 1.9; p.haut = Math.random() < 0.4 ? 0.1 : 1.35; }
            if (p.ailleurs && !attentif) { const a = p.angle + p.coin; regardJoueur.set(position.x + Math.sin(a) * 4, position.y + p.haut, position.z + Math.cos(a) * 4); } else regardJoueur.set(j.x, j.y + (ctx.joueur.aCheval ? 2.6 : HAUTEUR_YEUX), j.z);
            humain.regarder?.(regardJoueur); p.fixe = true;
          } else if (p.fixe) { humain.regarder?.(null); p.fixe = false; }
        }
        etat.vitesse = Math.hypot(vitesse.x, vitesse.z); etat.tourne = tourne;
        // Loin ou dans le dos, il s'anime moins souvent ; sa place, elle, est juste à chaque image
        const e = ctx.camera.matrixWorld.elements, dx = position.x - c.x, dz = position.z - c.z, dc = Math.hypot(dx, dz), dos = dc > 3.5 && -(dx * e[8] + dz * e[10]) < dc * 0.5 * Math.hypot(e[8], e[10]);
        retard += dt; if (!ctx.cameraJeu?.prise && retard < (dos ? 0.09 : dc > 20 ? 0.062 : dc > 12 ? 0.045 : 0)) return;
        humain.maj(Math.max(dt, Math.min(0.1, retard)), etat); retard = 0;
      },
    };
    function placer() { humain.groupe.position.copy(position); humain.groupe.rotation.y = p.angle; }
    placer();
    if (o.geste) p.geste(o.geste, { boucle: true });
    tous.set(id, p); presents.push(p);
    return p;
  }

  // ───────────── La ville : passants, marchands et bêtes, selon l'heure (dossier ville/) ─────────────
  /** @param {Array} rues listes de points {x, z} ou [x, z] */
  function creerFouleRues(rues) {
    foule?.liberer();
    if (!rues?.length || !mod) return null;
    const vie = creerVie(ctx, rues, { fabrique, creerFoule: mod.creerFoule, atelier: { preparer: mod.preparerHumain, oublier: mod.oublierHumain } }), betes = creerBetes(ctx, vie.rues.vu), campagne = creerCampagne(ctx, vie.corps, { fabrique, creerFoule: mod.creerFoule });
    foule = {
      gens: [...vie.gens, ...campagne.gens], vie, betes, campagne,
      get actif() { return vie.actif; }, set actif(v) { vie.actif = v; betes.actif = v; campagne.actif = v; },
      get proches() { return vie.proches; },
      liberer() { campagne.liberer(); vie.liberer(); betes.liberer(); foule = null; },
      maj(dt) { vie.maj(dt); betes.maj(dt); campagne.maj(dt); },
    };
    return foule;
  }
  /** Ce que le récit peut demander à la ville. L'évènement « ville » annonce chaque changement de moment. */
  const ville = {
    get heure() { return ctx.temps.heure; },
    /** 'nuit' | 'aube' | 'matin' | 'sieste' | 'soir' | 'crepuscule' */
    get moment() { return moment(ctx.temps.heure); },
    /** 0 (rues vides) à 1 (fin de matinée). */
    get densite() { return densite(ctx.temps.heure); },
    /** Nombre de gens dehors en ce moment. */
    get dehors() { return foule?.vie.dehors ?? 0; },
    get marchandsPresents() { return !!foule?.gens.some((g) => g.role === 'marchand' && g.etat); },
  };

  /**
   * La foule réagit : foule({ x, z }, 'attentive' | 'hilare' | 'convaincue' | 'inquiete'), puis foule(null) pour la laisser partir.
   * Rend le nombre de gens qui réagissent. La même fonction porte l'état de la foule : gens, vie, bêtes, campagne, actif…
   */
  function demanderFoule(lieu, humeur) { return foule ? foule.vie.public.demander(lieu, humeur) : 0; }
  for (const k of ['gens', 'vie', 'betes', 'campagne', 'proches']) Object.defineProperty(demanderFoule, k, { get: () => foule?.[k] });
  Object.defineProperty(demanderFoule, 'actif', { get: () => !!foule?.actif, set(v) { if (foule) foule.actif = v; } });
  demanderFoule.maj = (dt) => foule?.maj(dt); demanderFoule.liberer = () => foule?.liberer();

  const api = {
    creer,
    obtenir: (id) => tous.get(id) ?? null,
    retirer(id) {
      const p = tous.get(id);
      if (!p) return;
      p.actif = false;
      p.groupe.removeFromParent();
      p.humain.liberer?.();
      tous.delete(id); presents.splice(presents.indexOf(p), 1);
    },
    /** PNJ le plus proche d'un point, dans un rayon. */
    proche(x, z, rayon = 2.5) {
      let m = null, dm = rayon;
      for (const p of tous.values()) {
        if (!p.actif || p.endormi) continue;
        const d = Math.hypot(p.position.x - x, p.position.z - z);
        if (d < dm) { dm = d; m = p; }
      }
      return m;
    },
    tous,
    creerFoule: creerFouleRues,
    ville,
    foule: demanderFoule,
    maj(dt) {
      for (const p of tous.values()) p.maj(dt);
      if (foule) demanderFoule.maj(dt);
    },
  };
  return api;
}
