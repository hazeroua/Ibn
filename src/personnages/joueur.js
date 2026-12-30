/**
 * Abd al-Rahman, à pied : accélération, inertie, saut tolérant, escalade des rebords, pentes.
 * À cheval, le pilotage passe à monture.js et le cavalier suit la selle.
 */
import * as THREE from 'three';
import { amortir, amortirAngle, borner, ecartAngle, lisse } from '../coeur/hasard.js';
import { humainSimple, importer } from '../coeur/remplacants.js';
import { suivreDetail } from '../coeur/detail.js';
import { creerHerosVivant } from './heros_vivant.js';

const RAYON = 0.36, TAILLE = 1.7, GRAVITE = 14, SAUT = 5.2;
const MARCHE = 2.3, COURSE = 6, OBSERVE = 1.4;
const PROFONDEUR_MAX = -1.05; // on ne nage pas
const LIMITE = 1890;

/** Retient doucement aux limites du monde : la vitesse vers l'extérieur s'éteint sur 80 m. */
export function retenir(position, vitesse, evenements) {
  let dehors = false;
  for (const a of ['x', 'z']) {
    const p = position[a], ex = Math.abs(p) - LIMITE;
    if (ex <= 0) continue;
    dehors = true;
    const s = Math.sign(p);
    if (vitesse[a] * s > 0) vitesse[a] *= Math.max(0, 1 - ex / 70);
    if (ex > 45) vitesse[a] -= s * (ex - 45) * 0.12;
  }
  if (dehors) evenements.emettre('limite', position);
  return dehors;
}

export async function creerJoueur(ctx) {
  const { collisions, terrain, entrees, evenements } = ctx;
  const mod = await importer('../personnages/humain.js');
  const fabrique = mod?.creerHumain ?? humainSimple;
  const humain = fabrique({ tenue: 'etudiant', graine: 1332 });
  const detail = suivreDetail(humain);
  const groupe = humain.groupe;
  groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  ctx.scene.add(groupe);

  const position = new THREE.Vector3(0, 12, 0), vitesse = new THREE.Vector3();
  collisions.vivants[3] = [position];
  const etatH = { vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0, grimpe: false, sol: collisions.sol };
  const normale = new THREE.Vector3(), depart = new THREE.Vector3(), arrivee = new THREE.Vector3(), selle = new THREE.Vector3();
  const qSelle = new THREE.Quaternion(), patience = { t: 0, passe: 0, x: 0, z: 0, gens: false };
  let fige = false, auSol = true, coyote = 0, memoireSaut = 0, decalageY = 0, distancePas = 0, pied = 1;
  let grimpe = 0, dureeGrimpe = 0, transition = 0, tourne = 0, vyMax = 0, assis = false, signale = 0;

  function saisir(rebord) {
    grimpe = 1e-4;
    depart.copy(position); arrivee.set(rebord.x, rebord.y, rebord.z);
    dureeGrimpe = 0.28 + Math.max(0, rebord.y - position.y) * 0.24;
    joueur.etat = 'grimpe';
    memoireSaut = 0;
    evenements.emettre('grimper', position);
  }

  function majGrimpe(dt) {
    grimpe += dt / dureeGrimpe;
    const t = Math.min(1, grimpe), haut = lisse(0, 0.72, t), av = lisse(0.4, 1, t);
    position.set(depart.x + (arrivee.x - depart.x) * av, depart.y + (arrivee.y - depart.y) * haut, depart.z + (arrivee.z - depart.z) * av);
    vitesse.set(Math.sin(joueur.angle) * 1.6, 0, Math.cos(joueur.angle) * 1.6);
    if (t >= 1) { grimpe = 0; position.copy(arrivee); auSol = true; }
  }

  function majPied(dt) {
    const e = entrees, L = ctx.cameraJeu.lacet;
    let av = fige ? 0 : e.avant, co = fige ? 0 : e.cote;
    const force = Math.min(1, Math.hypot(av, co));
    if (assis && (force > 0.05 || (e.saut && !fige))) lever();
    const sx = Math.sin(L), cx = Math.cos(L);
    let dx = sx * av - cx * co, dz = cx * av + sx * co;
    const l = Math.hypot(dx, dz);
    if (l > 0.001) { dx /= l; dz /= l; }

    // Pente : on ralentit en montée raide, on glisse au-delà d'environ 50°
    const surTerrain = position.y - terrain.hauteur(position.x, position.z) < 0.08;
    let facteur = 1, glisse = false;
    if (auSol && surTerrain) {
      terrain.normale(position.x, position.z, normale);
      const montee = -(normale.x * dx + normale.z * dz) / Math.max(0.2, normale.y);
      facteur = montee > 0 ? 1 - 0.55 * borner((montee - 0.15) / 0.9, 0, 1) : 1 + 0.08 * Math.min(1, -montee);
      glisse = normale.y < 0.62;
    }
    const max = (e.observer ? OBSERVE : e.courir && !fige ? COURSE : MARCHE) * force * facteur;
    const cibleX = dx * max, cibleZ = dz * max;
    const reponse = auSol ? (l > 0.001 ? (e.courir ? 7.5 : 10) : 11) : 1.9;
    vitesse.x = amortir(vitesse.x, cibleX, reponse, dt);
    vitesse.z = amortir(vitesse.z, cibleZ, reponse, dt);
    if (glisse) { vitesse.x += normale.x * 26 * dt; vitesse.z += normale.z * 26 * dt; }

    // Saut : tolérance après le bord et mémoire de la touche
    coyote = auSol ? 0.13 : coyote - dt;
    memoireSaut = !fige && e.saut ? 0.16 : memoireSaut - dt;
    if (memoireSaut > 0) {
      const r = auSol || coyote > 0 ? collisions.rebord(position, joueur.angle, RAYON, TAILLE, 1.3) : null;
      if (r) { saisir(r); return; }
      if (coyote > 0 && !glisse) {
        vitesse.y = SAUT; auSol = false; coyote = memoireSaut = 0; vyMax = 0;
        evenements.emettre('sauter', position);
      }
    }
    // En l'air, un rebord à portée de main se saisit tout seul
    if (!auSol && l > 0.001 && vitesse.y < 2.2) {
      const r = collisions.rebord(position, Math.atan2(dx, dz), RAYON, TAILLE, 1.15);
      if (r && terrain.hauteur(r.x, r.z) < r.y - 0.3) { joueur.angle = Math.atan2(dx, dz); saisir(r); return; }
    }

    const etaitAuSol = auSol, y0 = position.y, x0 = position.x, z0 = position.z;
    vitesse.y -= GRAVITE * dt;
    vyMax = Math.min(vyMax, vitesse.y);
    if (retenir(position, vitesse, limiteDiscrete)) { /* poussé vers l'intérieur */ }
    const r = collisions.deplacer(position, vitesse, dt, RAYON, TAILLE, 0, 0, patience.passe); collisions.patienter(patience, max, dt, position);
    auSol = r.auSol;
    if (r.mur) { // la vitesse suit le mur au lieu de pousser dedans
      const n = vitesse.x * r.nx + vitesse.z * r.nz;
      if (n < 0) { vitesse.x -= r.nx * n; vitesse.z -= r.nz * n; }
    }
    // Eau profonde : on longe la rive
    if (terrain.hauteur(position.x, position.z) < PROFONDEUR_MAX && position.y < -0.9 && terrain.hauteur(x0, z0) >= terrain.hauteur(position.x, position.z)) {
      position.x = x0; position.z = z0; position.y = Math.max(y0, terrain.hauteur(x0, z0));
      vitesse.x *= 0.5; vitesse.z *= 0.5;
    }
    if (auSol && !etaitAuSol) {
      if (vyMax < -3.2) {
        evenements.emettre('atterrir', { x: position.x, y: position.y, z: position.z, force: -vyMax });
        ctx.particules?.emettre('poussiere', position.x, position.y + 0.05, position.z, 7, 1);
        if (vyMax < -8) ctx.cameraJeu.secouer(0.05);
      }
      vyMax = 0;
    }
    // Marches et trottoirs : le corps monte en douceur, sans à-coups
    const saute = position.y - y0;
    if (auSol && etaitAuSol && Math.abs(saute) > 0.06 && Math.abs(saute) < 0.6 && !surTerrain) decalageY -= saute;

    const v = Math.hypot(vitesse.x, vitesse.z);
    if (l > 0.001 && v > 0.15) {
      const avant = joueur.angle;
      joueur.angle = amortirAngle(joueur.angle, Math.atan2(vitesse.x * 0.35 + dx * v, vitesse.z * 0.35 + dz * v), auSol ? 12 : 4, dt);
      tourne = amortir(tourne, ecartAngle(avant, joueur.angle) / dt, 10, dt);
    } else tourne = amortir(tourne, 0, 10, dt);
    joueur.etat = !auSol ? (vitesse.y > 0 ? 'saut' : 'chute') : assis ? 'assis' : v < 0.25 ? 'repos' : v < 3.4 ? 'marche' : 'course';

    if (auSol && v > 0.4) {
      distancePas += v * dt;
      const foulee = v < 3.4 ? 0.72 : 1.3;
      if (distancePas > foulee) {
        distancePas = 0; pied = -pied;
        const eau = terrain.niveauEau(position.x, position.z);
        pasInfo.x = position.x; pasInfo.y = position.y; pasInfo.z = position.z; pasInfo.vitesse = v;
        pasInfo.eau = eau !== null && position.y < eau; pasInfo.construit = !(position.y - terrain.hauteur(position.x, position.z) < 0.08);
        evenements.emettre('pas', pasInfo);
        if (pasInfo.eau) ctx.particules?.emettre('eau', position.x, eau + 0.05, position.z, 5, 0.8);
        else if (v > 3.4 && !pasInfo.construit) ctx.particules?.emettre('poussiere', position.x + Math.cos(joueur.angle) * 0.12 * pied, position.y + 0.04, position.z, 1, 0.55);
      }
    }
  }
  const pasInfo = { x: 0, y: 0, z: 0, vitesse: 0, eau: false, construit: false };
  const limiteDiscrete = { emettre(n, d) { if (ctx.temps.ecoule - signale > 12) { signale = ctx.temps.ecoule; evenements.emettre(n, d); } } };

  function lever() { assis = false; humain.geste?.(null); }

  function majMonte(dt) {
    const c = ctx.cheval;
    c.piloter(dt, fige);
    position.copy(c.position); vitesse.copy(c.vitesse3); joueur.angle = c.angle;
    joueur.etat = 'monte';
    c.selle.updateWorldMatrix(true, false);
    c.selle.getWorldPosition(selle); c.selle.getWorldQuaternion(qSelle);
    transition = Math.min(1, transition + dt / 0.45);
    const t = lisse(0, 1, transition);
    groupe.position.lerpVectors(depart, selle, t);
    groupe.position.y += Math.sin(t * Math.PI) * 0.45;
    groupe.quaternion.slerp(qSelle, t < 1 ? 0.2 : 1);
  }

  const joueur = {
    groupe, humain, position, vitesse, angle: 0, etat: 'repos', aCheval: false,
    RAYON, TAILLE,
    get auSol() { return joueur.aCheval ? ctx.cheval.auSol : auSol; },
    get fige() { return fige; },
    /** Place le joueur ; y facultatif (sinon la surface la plus haute proche du sol). */
    teleporter(x, z, angle = 0, y) {
      if (joueur.aCheval) { ctx.cheval.teleporter(x, z, angle); }
      const sol = terrain.hauteur(x, z);
      position.set(x, y ?? collisions.sol(x, sol, z), z);
      vitesse.set(0, 0, 0);
      joueur.angle = angle;
      grimpe = 0; assis = false; auSol = true; decalageY = 0; vyMax = 0; transition = 1;
      groupe.position.copy(position); groupe.rotation.set(0, angle, 0);
      ctx.camera.position.copy(position);
      terrain.preparer(x, z);
      ctx.cameraJeu.orienter(angle);
    },
    figer(v) { fige = !!v; if (fige) { vitesse.x = vitesse.z = 0; } },
    monter() {
      const c = ctx.cheval;
      if (joueur.aCheval || !c || !c.visible || position.distanceTo(c.position) > 4.2) return false;
      assis = false; grimpe = 0;
      joueur.aCheval = position.absent = true;
      depart.copy(groupe.position); transition = 0;
      c.prendreRenes();
      evenements.emettre('monter', c);
      return true;
    },
    descendre() {
      const c = ctx.cheval;
      if (!joueur.aCheval) return false;
      // À gauche d'abord, puis à droite, derrière, devant ; plus loin si quelqu'un s'y tient
      const place = [1.15, 1.6, 2.1, 2.7].some((r) => [Math.PI / 2, -Math.PI / 2, Math.PI, 0].some((a) => {
        const d = r + (a === 0 || a === Math.PI ? 0.75 : 0), x = c.position.x + Math.sin(c.angle + a) * d, z = c.position.z + Math.cos(c.angle + a) * d, y = collisions.sol(x, c.position.y, z);
        return Math.abs(y - c.position.y) < 1 && collisions.libre(x, y, z, RAYON, TAILLE, true) && collisions.libre((x + c.position.x) / 2, y, (z + c.position.z) / 2, 0.2, TAILLE) && position.set(x, y, z);
      }));
      if (!place) position.copy(c.position);
      joueur.aCheval = position.absent = false;
      vitesse.set(0, 0, 0); auSol = true;
      decalageY = Math.min(1.2, groupe.position.y - position.y);
      groupe.rotation.set(0, c.angle, 0);
      c.lacherRenes();
      evenements.emettre('descendre', c);
      return true;
    },
    /** Joue un geste ; « assis » tient jusqu'au prochain déplacement. */
    jouerGeste(nom, options) {
      if (nom === 'assis') { assis = true; return; }
      humain.geste?.(nom, options ?? {});
    },
    maj(dt) {
      if (joueur.aCheval) majMonte(dt);
      else {
        if (grimpe > 0) majGrimpe(dt); else majPied(dt);
        decalageY = amortir(decalageY, 0, 13, dt);
        groupe.position.set(position.x, position.y + decalageY, position.z);
        groupe.rotation.set(0, joueur.angle, 0);
        if (position.y < terrain.hauteur(position.x, position.z) - 1.5) position.y = terrain.hauteur(position.x, position.z);
      }
      if (!fige && entrees.monter) { if (joueur.aCheval) { if (ctx.cheval.vitesse < 6) joueur.descendre(); } else joueur.monter(); }
      if (entrees.siffler && !fige) { humain.geste?.('saluer'); evenements.emettre('siffler', position); ctx.cheval?.venir(); }
      etatH.vitesse = Math.hypot(vitesse.x, vitesse.z);
      etatH.auSol = joueur.aCheval || auSol || grimpe > 0;
      etatH.vy = vitesse.y; etatH.tourne = tourne; etatH.assis = assis; etatH.grimpe = grimpe > 0;
      etatH.monte = joueur.aCheval ? (ctx.cheval.modele.cavalier ?? true) : false;
      detail(ctx.camera.position.distanceTo(groupe.position));
      vivant.maj(dt); humain.maj(dt, etatH);
    },
  };
  const vivant = creerHerosVivant(ctx, joueur);
  return joueur;
}
