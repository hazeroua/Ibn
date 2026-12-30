/**
 * Barq : pilotage (allures, endurance, saut), et vie propre quand il est libre
 * (brouter, attendre, venir au sifflet).
 */
import * as THREE from 'three';
import { amortir, amortirAngle, borner, ecartAngle, lisse } from '../coeur/hasard.js';
import { chevalSimple, importer } from '../coeur/remplacants.js';
import { suivreDetail } from '../coeur/detail.js';
import { retenir } from './joueur.js';

const PAS = 1.7, TROT = 4.4, GALOP = 9, SPRINT = 14;
const RAYON = 0.62, LONG = 0.85, // rond contre les murs ; pour les gens, un poitrail, un ventre et une croupe
  TAILLE_MONTE = 2.45, TAILLE = 1.7, GRAVITE = 14, SAUT = 5.4;

export async function creerMonture(ctx) {
  const { collisions, terrain, entrees, evenements } = ctx;
  const mod = await importer('../personnages/cheval.js');
  const modele = (mod?.creerCheval ?? chevalSimple)({ nom: 'Barq' });
  const detail = suivreDetail(modele);
  const groupe = modele.groupe;
  groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  ctx.scene.add(groupe);

  const position = new THREE.Vector3(), v3 = new THREE.Vector3(), normale = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);
  const bouts = [LONG, 0, -LONG].map((u) => ({ u, x: 0, y: 0, z: 0, r: 0.34, get absent() { return !groupe.visible; } })); collisions.vivants[2] = bouts;
  const inclinaison = new THREE.Quaternion(), cap = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const etatC = { vitesse: 0, tourne: 0, auSol: true };
  let v = 0, tourne = 0, auSol = true, elan = 0, mode = 'libre', bloque = 0, broute = false, prochain = 4, epuise = false;
  let distanceSabot = 0, vise = null;
  const sabot = { x: 0, y: 0, z: 0, allure: 'arret', vitesse: 0, eau: false };
  const cote = { x: 0, z: 0 };
  const patience = { t: 0, passe: 0, x: 0, z: 0, gens: false };
  let decalageY = 0;

  /** Avance le corps du cheval selon son cap et sa vitesse. */
  function avancer(dt, taille, voulu = 0) {
    v3.x = Math.sin(cheval.angle) * v; v3.z = Math.cos(cheval.angle) * v;
    v3.y -= GRAVITE * dt;
    retenir(position, v3, evenements);
    const x0 = position.x, y0 = position.y, z0 = position.z, etait = auSol;
    const r = collisions.deplacer(position, v3, dt, RAYON, taille, LONG, cheval.angle, patience.passe); collisions.patienter(patience, Math.abs(voulu), dt, position, true); cheval.angle += borner(r.tourne, -0.12, 0.12);
    auSol = r.auSol;
    if (r.mur) {
      // Contact : on perd l'élan selon l'angle, et la tête se détourne du mur
      const face = -(Math.sin(cheval.angle) * r.nx + Math.cos(cheval.angle) * r.nz);
      if (face > 0.05) {
        v *= Math.exp(-dt * 9 * face * face);
        if (face < 0.93) cheval.angle += Math.sign(ecartAngle(cheval.angle, Math.atan2(r.nx, r.nz))) * dt * 1.6 * (1 - face * 0.5);
      }
    }
    if (terrain.hauteur(position.x, position.z) < -1.25 && position.y < -1.1 && terrain.hauteur(x0, z0) >= terrain.hauteur(position.x, position.z)) {
      position.x = x0; position.z = z0; position.y = y0; v *= Math.exp(-dt * 10);
    }
    if (auSol && !etait && elan < -3) {
      ctx.particules?.emettre('poussiere', position.x, position.y + 0.1, position.z, 12, 1.4);
      if (ctx.joueur?.aCheval) ctx.cameraJeu.secouer(0.07);
      evenements.emettre('atterrir', { x: position.x, y: position.y, z: position.z, force: -elan, cheval: true });
    }
    const d = position.y - y0;
    if (auSol && etait && Math.abs(d) > 0.12 && Math.abs(d) < 0.6 && position.y - terrain.hauteur(position.x, position.z) > 0.08) decalageY -= d;
    elan = v3.y;
    sabots(dt);
  }

  function sabots(dt) {
    if (!auSol || v < 0.4) return;
    distanceSabot += v * dt;
    const foulee = v < 2.6 ? 0.85 : v < 6.5 ? 1.35 : v < 11 ? 3.1 : 4.4; // posers, ou foulées au galop
    if (distanceSabot < foulee) return;
    distanceSabot = 0;
    const eau = terrain.niveauEau(position.x, position.z), dansEau = eau !== null && position.y < eau;
    Object.assign(sabot, { x: position.x, y: position.y, z: position.z, allure: cheval.allure, vitesse: v, eau: dansEau });
    evenements.emettre('sabot', sabot);
    if (dansEau) ctx.particules?.emettre('eau', position.x, eau + 0.1, position.z, 14, 1.3, v3.x * 0.4, v3.z * 0.4);
    else if (v > 3) {
      const n = v > 7 ? 8 : 2, f = lisse(3, 14, v) * 0.9 + 0.5;
      ctx.particules?.emettre('poussiere', position.x - v3.x * 0.05, position.y + 0.08, position.z - v3.z * 0.05, n, f, v3.x * 0.18, v3.z * 0.18);
    }
  }

  /** Tourne vers un cap, à un rythme qui dépend de l'allure. */
  function orienter(angle, dt, vif = 1) {
    const max = (v < 1 ? 2.6 : 2.7 - lisse(3, 14, v) * 1.35) * vif;
    const e = ecartAngle(cheval.angle, angle), t = borner(e * 5, -max, max);
    tourne = amortir(tourne, t, 7, dt);
    cheval.angle += tourne * dt;
    return Math.abs(e);
  }

  function montrer(dt) {
    // Le corps épouse la pente
    if (auSol) {
      const sx = Math.sin(cheval.angle) * 0.8, sz = Math.cos(cheval.angle) * 0.8;
      const h1 = collisions.sol(position.x + sx, position.y, position.z + sz), h2 = collisions.sol(position.x - sx, position.y, position.z - sz);
      normale.set(-Math.sin(cheval.angle) * (h1 - h2), 1.6, -Math.cos(cheval.angle) * (h1 - h2)).normalize();
    } else normale.set(-Math.sin(cheval.angle) * v3.y * 0.05, 1, -Math.cos(cheval.angle) * v3.y * 0.05).normalize();
    qi.setFromUnitVectors(HAUT, normale);
    inclinaison.slerp(qi, 1 - Math.exp(-dt * 8));
    cap.setFromAxisAngle(HAUT, cheval.angle);
    for (let i = 0; i < 3; i++) { const b = bouts[i]; b.x = position.x + Math.sin(cheval.angle) * b.u; b.y = position.y; b.z = position.z + Math.cos(cheval.angle) * b.u; }
    groupe.quaternion.multiplyQuaternions(inclinaison, cap);
    decalageY = amortir(decalageY, 0, 10, dt);
    groupe.position.set(position.x, position.y + decalageY, position.z);
    etatC.vitesse = Math.abs(v); etatC.tourne = tourne; etatC.auSol = auSol;
    detail(ctx.camera.position.distanceTo(groupe.position));
    modele.maj(dt, etatC);
    cheval.allure = v < 0.25 ? 'arret' : v < 2.6 ? 'pas' : v < 6.4 ? 'trot' : v < 11 ? 'galop' : 'sprint';
  }

  function recuperer(dt, vite = 1) {
    const g = v < 0.5 ? 0.13 : v < 6.4 ? 0.09 : v < 11 ? 0.03 : 0;
    cheval.endurance = Math.min(1, cheval.endurance + g * dt * vite);
    if (epuise && cheval.endurance > 0.3) epuise = false;
  }

  /** Cherche un endroit libre et hors de vue pour faire apparaître Barq. */
  function apparaitre(distance) {
    const j = ctx.joueur.position, L = ctx.cameraJeu.lacet;
    for (let k = 0; k < 24; k++) {
      const a = L + Math.PI + (k % 2 ? 1 : -1) * k * 0.09, d = distance * (1 - (k % 5) * 0.09), x = j.x + Math.sin(a) * d, z = j.z + Math.cos(a) * d;
      const y = collisions.sol(x, Math.max(j.y, terrain.hauteur(x, z)), z);
      if (y < 0 || y - terrain.hauteur(x, z) > 0.4 || !collisions.libre(x, y, z, RAYON + 0.2, TAILLE)) continue;
      cheval.teleporter(x, z, Math.atan2(j.x - x, j.z - z));
      return true;
    }
    return false;
  }

  /** Fin de l'appel : toujours annoncée, le récit peut l'attendre. */
  function arriver() { mode = 'libre'; prochain = 5; bloque = 0; modele.hennir?.(); evenements.emettre('barq_arrive', cheval); }

  function vieLibre(dt) {
    const j = ctx.joueur.position, dx = j.x - position.x, dz = j.z - position.z, d = Math.hypot(dx, dz);
    let voulu = 0;
    if (mode === 'vient' || mode === 'va') {
      if (mode === 'vient') { // il se range à côté, dans le champ de la caméra
        const L = ctx.cameraJeu.lacet;
        cote.x = j.x - Math.cos(L) * 2.3 + Math.sin(L) * 2.8; cote.z = j.z + Math.sin(L) * 2.3 + Math.cos(L) * 2.8;
      }
      const but = mode === 'va' ? vise : d > 9 ? j : cote;
      const bx = but.x - position.x, bz = but.z - position.z, bd = Math.hypot(bx, bz), arret = mode === 'va' ? 0.8 : but === cote ? 0.9 : 0;
      if (bd < arret) { if (mode === 'vient') arriver(); else { mode = 'libre'; prochain = 5; } } else {
        voulu = mode === 'va' ? PAS : bd > 22 ? 11 : bd > 9 ? TROT : PAS + 0.6;
        // Contourne : si un mur est proche, on suit le côté dégagé
        let cible = Math.atan2(bx, bz);
        if (bloque > 0.35) cible += (Math.floor(bloque) % 2 ? 1 : -1) * 1.25;
        orienter(cible, dt, 1.2);
        const x = position.x, z = position.z;
        v = amortir(v, voulu, 2.4, dt);
        avancer(dt, TAILLE, voulu);
        const fait = Math.hypot(position.x - x, position.z - z);
        bloque = fait < voulu * dt * 0.35 ? bloque + dt : Math.max(0, bloque - dt * 0.7);
        if (bloque > 4 && mode === 'vient') { bloque = 0; if (d > 9) { apparaitre(14); mode = 'vient'; } else arriver(); }
        else if (bloque > 4) { bloque = 0; mode = 'libre'; }
        return;
      }
    }
    // Au repos : il broute, change d'appui, fait trois pas
    tourne = amortir(tourne, 0, 5, dt);
    v = amortir(v, 0, 4, dt);
    avancer(dt, TAILLE);
    if (cheval.attache) return;
    prochain -= dt;
    if (prochain < 0 && d < 90) {
      prochain = 5 + Math.random() * 8;
      if (Math.random() < 0.65 || d > 28) { broute = !broute; modele.brouter?.(broute); }
      else {
        broute = false; modele.brouter?.(false);
        const a = Math.random() * 6.283, r = 2 + Math.random() * 3, x = position.x + Math.sin(a) * r, z = position.z + Math.cos(a) * r;
        if (terrain.hauteur(x, z) > 0.3 && collisions.libre(x, position.y, z, RAYON, TAILLE)) { vise = { x, z }; mode = 'va'; bloque = 0; }
      }
    }
  }

  const cheval = {
    groupe, modele, position, angle: 0, allure: 'arret', endurance: 1, vitesse3: v3,
    selle: modele.selle,
    get vitesse() { return v; },
    get auSol() { return auSol; },
    get mode() { return mode; },
    /** false : Barq n'existe pas encore (mission 1) ; le sifflet ne donne rien. */
    get visible() { return groupe.visible; },
    set visible(x) { groupe.visible = !!x; },
    /** true : il reste à sa longe et ne se promène pas. */
    attache: false,

    /** Au sifflet : arrive au galop, apparaît hors de vue s'il est trop loin. */
    venir() {
      if (!groupe.visible || ctx.joueur.aCheval) return false;
      const d = position.distanceTo(ctx.joueur.position);
      cheval.attache = false; broute = false; modele.brouter?.(false); modele.hennir?.();
      if (d > 110) apparaitre(48);
      evenements.emettre('barq_appele', cheval);
      if (d > 3) { mode = 'vient'; bloque = 0; } else arriver();
      return true;
    },
    allerA(x, z) { vise = { x, z }; mode = 'va'; bloque = 0; },
    teleporter(x, z, angle = 0, y) {
      position.set(x, y ?? collisions.sol(x, terrain.hauteur(x, z), z), z);
      cheval.angle = angle; v = 0; tourne = 0; v3.set(0, 0, 0); auSol = true; elan = 0; bloque = 0; decalageY = 0; mode = 'libre';
      groupe.position.copy(position); groupe.rotation.set(0, angle, 0);
      inclinaison.identity();
    },
    prendreRenes() { mode = 'monte'; cheval.attache = false; broute = false; modele.brouter?.(false); },
    lacherRenes() { mode = 'libre'; v *= 0.3; prochain = 6; },

    /** Pilotage par le joueur : on indique une direction, Barq la rejoint en courbe. */
    piloter(dt, fige) {
      const e = entrees, L = ctx.cameraJeu.lacet;
      const av = fige ? 0 : e.avant, co = fige ? 0 : e.cote, force = Math.min(1, Math.hypot(av, co));
      let voulu = 0;
      if (force > 0.08) {
        const dx = Math.sin(L) * av - Math.cos(L) * co, dz = Math.cos(L) * av + Math.sin(L) * co;
        const e2 = orienter(Math.atan2(dx, dz), dt);
        if (e.observer) voulu = PAS;
        else if (e.courir) voulu = epuise ? GALOP : SPRINT;
        else voulu = force < 0.55 ? PAS : TROT;
        if (e2 > 1.9) voulu = Math.min(voulu, 2.2); // demi-tour : il se rassemble d'abord
        else if (e2 > 0.9) voulu *= 0.75;
      } else tourne = amortir(tourne, 0, 6, dt);

      // Pente : la montée coûte, la descente retient
      if (auSol) {
        terrain.normale(position.x, position.z, normale);
        const m = -(normale.x * Math.sin(cheval.angle) + normale.z * Math.cos(cheval.angle)) / Math.max(0.3, normale.y);
        voulu *= m > 0 ? 1 - 0.6 * borner((m - 0.12) / 0.8, 0, 1) : 1 - 0.35 * borner((-m - 0.35) / 0.6, 0, 1);
        if (normale.y < 0.66 && m > 0) voulu = Math.min(voulu, 1.2);
      }
      // Du trot au galop : franc ; du galop au sprint : il s'allonge peu à peu
      const montee = voulu > v ? (v < 8.5 ? 1.7 : 0.55) : force > 0.08 ? 1.6 : v > 6 ? 1.5 : 2.6;
      if (auSol) v = amortir(v, voulu, montee, dt);
      if (v < 0.05 && !voulu) v = 0;
      if (v > 10.2) {
        cheval.endurance = Math.max(0, cheval.endurance - dt * 0.062);
        if (cheval.endurance === 0 && !epuise) { epuise = true; evenements.emettre('barq_essouffle', cheval); }
      } else recuperer(dt);

      if (!fige && e.saut && auSol) {
        if (v < 1) modele.cabrer?.();
        else { v3.y = SAUT * (0.8 + 0.2 * lisse(2, 9, v)); auSol = false; evenements.emettre('sauter', position); }
      }
      avancer(dt, TAILLE_MONTE, voulu);
      montrer(dt);
    },
    maj(dt) {
      if (ctx.joueur?.aCheval || !groupe.visible) return;
      const d = position.distanceTo(ctx.joueur.position);
      if (d > 220 && mode !== 'vient') return;
      vieLibre(dt);
      recuperer(dt, 1.5);
      montrer(dt);
    },
  };
  return cheval;
}
