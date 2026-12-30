// Le héros à la mosquée : il y marche, pieds nus ; Barq l'attend dehors ; il peut se joindre au rang, et repartir quand il veut.
// Ni point, ni récompense, ni reproche : une touche pour rejoindre les autres, n'importe quel pas pour s'en aller.
import * as THREE from 'three';
import { GESTES } from '../corps/gestes.js';
import { lirePieds, peindrePieds } from './pieds.js';
import { MOUVEMENTS } from './poses.js';
import { prochainDebout } from './office.js';
import { COUDE, COUR, EMPRISE, FEMMES, NEFS, PAS_RANG, PREMIER_RANG, SALLE, libre } from '../../monde/batiments/mosquee_plan.js';
import { SOL } from '../../monde/batiments/plan.js';
import { amortir, borner, lisse } from '../../coeur/hasard.js';

const LIBRE = 0, VA = 1, RANG = 2, RETARD = 0.4, PARVIS = { x: 16.6, z: -9.5 };
/** Le geste du héros, commandé d'ici : un mouvement et son avancée. */
const suivi = { nom: 'incliner', u: 0 };
GESTES.priere_rang ??= { duree: 1e6, boucle: true, tenu: true, libre: 0.3, poser(P, u, t, f, c) { MOUVEMENTS[suivi.nom].poser(P, suivi.u, t, c); f.cligner = Math.max(f.cligner, 0.3); } };

export function creerJoueurPriere(ctx, priere) {
  const J = ctx.joueur, flux = priere.flux, lus = new WeakMap(), avant = new THREE.Vector3(1e6, 0, 0), avantC = new THREE.Vector3(1e6, 0, 0);
  const cam = new THREE.Vector3(), vise = new THREE.Vector3(), camV = new THREE.Vector3(), viseV = new THREE.Vector3(), dir = new THREE.Vector3(), place = { x: 0, z: 0, passe: 0, couloir: 0 };
  let etat = LIBRE, etape = 0, t = 0, cale = 0, lache = false, nus = false, depuis = 0, assis = 1, pas = 0, rejoint = -1, regard = 0, fin = null, branche = false, tPossible = 0, possible = false, maillage = null, montre = false;

  const dansEmprise = (p, m = 0) => p.x > EMPRISE.x0 - m && p.x < EMPRISE.x1 + m && p.z > EMPRISE.z0 - m && p.z < EMPRISE.z1 + m;
  /** Dernier rang d'hommes attendu ou présent dans la salle. */
  function dernierRang() { let r = -1; for (const f of flux.fideles) if (!f.dehors && !f.femme && !f.imam && f.rang < 20 && f.rang > r && (f.but === 1 || (f.etat && f.etat !== 7 && f.etat !== 10))) r = f.rang; return r; }
  /** Une place au dernier rang : celle d'un absent, sinon au bout, à côté du dernier arrivé. On n'enjambe personne. */
  function choisir() {
    const r = dernierRang(); if (r < 0) return false; const zr = PREMIER_RANG - r * PAS_RANG, p = J.position; if (p.z > zr - 0.3) return false;
    let mieux = null, note = 1e9, x0 = 1e9, x1 = -1e9;
    for (const f of flux.fideles) { if (f.rang !== r || f.dehors || f.femme || f.imam) continue; if (f.but === 1 || f.etat) { x0 = Math.min(x0, f.px); x1 = Math.max(x1, f.px); } if (f.etat === 0 && f.but === 1) { const d = Math.abs(f.px - p.x); if (d < note) { note = d; mieux = f; } } }
    let x = 0; if (mieux && note < 9) { x = mieux.px; place.z = mieux.pz; place.fidele = mieux; } else {
      place.fidele = null; place.z = zr; note = 1e9;
      for (const s of [-1, 1]) for (let k = 1; k < 9; k++) { const q = s < 0 ? x0 - k * COUDE : x1 + k * COUDE; if (q < SALLE.x0 + 0.5 || q > SALLE.x1 - 0.5 || (q < FEMMES.x1 + 0.4 && zr < FEMMES.z1 + 1)) break; if (!libre(q, zr)) continue; const d = Math.abs(q - p.x); if (d < note) { note = d; x = q; } break; }
      if (note > 1e8) return false;
    }
    place.x = x; place.passe = place.z - 0.78; let d = 1e9; for (const n of NEFS) if (Math.abs(n.cx - p.x) < d) { d = Math.abs(n.cx - p.x); place.couloir = n.cx; } return true;
  }
  function peutRejoindre() {
    if (etat !== LIBRE || J.aCheval || J.fige || !priere.enCours || !dansEmprise(J.position) || J.position.z < COUR.z0 || J.position.y > SOL + 3) return false;
    if (priere.etape === 'office') return prochainDebout(flux.office, flux.tOffice + 3) < flux.office.pas.length && choisir(); return priere.etape === 'appel' && priere.seconde > 4 && choisir();
  }
  function rejoindre() {
    if (!choisir()) return Promise.resolve(); if (place.fidele) place.fidele.but = 0;
    etat = VA; etape = Math.abs(J.position.z - place.passe) < 0.6 ? 1 : 0; t = cale = 0; lache = false; regard = 0; ctx.interface?.hudVisible?.(false); montre = false;
    return new Promise((ok) => { fin = ok; });
  }
  function quitter() {
    if (etat === LIBRE) return; if (etat === RANG) { J.humain.geste(null); J.figer(false); ctx.cameraJeu.reprendre(true); }
    etat = LIBRE; if (!montre) ctx.interface?.hudVisible?.(true); fin?.(); fin = null;
  }
  /** Pousse les commandes vers (x, z) : le héros marche avec son propre pas, ses collisions et son élan. Rend la distance. */
  function aller(x, z) {
    const e = ctx.entrees, dx = x - J.position.x, dz = z - J.position.z, l = Math.hypot(dx, dz), L = ctx.cameraJeu.lacet, f = l > 1e-3 ? Math.min(0.62, 0.18 + l) / l : 0;
    e.avant = (Math.sin(L) * dx + Math.cos(L) * dz) * f; e.cote = (-Math.cos(L) * dx + Math.sin(L) * dz) * f; return l;
  }
  function installer() {
    etat = RANG; t = 0; depuis = 0; J.figer(true); J.humain.geste('priere_rang', { boucle: true }); suivi.nom = 'incliner'; suivi.u = 0; pas = 0; rejoint = -1;
    assis = flux.phase === 'venue' && priere.seconde < 46 ? 0 : 1; // 1 : debout ; vers 0 : il s'assied en attendant
    camV.copy(ctx.camera.position); ctx.camera.getWorldDirection(dir); viseV.copy(camV).addScaledVector(dir, 6); cam.copy(camV); vise.copy(viseV); ctx.cameraJeu.prendre();
  }
  /** Du debout au tailleur, ou l'inverse : `s` secondes depuis le début, dans le sens de l'assise. */
  function sasseoir(s) { if (s < 2.4) { suivi.nom = 'lever'; suivi.u = 1 - s / 2.4; } else if (s < 4) { suivi.nom = 'tailleur'; suivi.u = (s - 2.4) / 1.6; } else { suivi.nom = 'ecouter'; suivi.u = ((s - 4) / 6) % 1; } }
  function gestes(dt) {
    depuis += dt;
    if (flux.phase === 'office') {
      const P = flux.office.pas, s = flux.tOffice - RETARD; if (rejoint < 0) { rejoint = flux.tOffice < 2 ? 0 : prochainDebout(flux.office, flux.tOffice); pas = 0; }
      while (pas + 1 < P.length && s >= P[pas + 1].a) pas++; if (pas < rejoint) { suivi.nom = 'incliner'; suivi.u = 0; return; }
      suivi.nom = P[pas].nom; suivi.u = borner((s - P[pas].a) / P[pas].duree, 0, 1); assis = 2; depuis = 0;
    } else if (flux.phase === 'venue') { if (assis === 0) sasseoir(depuis); } // il attend, assis avec les autres
    else if (flux.phase === 'debout') { if (assis === 0) { if (depuis > 4) depuis = 4; assis = -1; } if (assis === -1) { depuis -= 2 * dt; if (depuis <= 0) { assis = 1; suivi.nom = 'incliner'; suivi.u = 0; } else sasseoir(depuis); } } else if (assis === 2) { const s = depuis - 2; if (s > 0) sasseoir(2.4 + s); }
  }
  /** Caméra : derrière lui, basse et tranquille, à peine un souffle ; la souris tourne un peu la tête. */
  function filmer(dt) {
    regard = borner(regard - (ctx.entrees.regardX || 0) * 0.6, -0.7, 0.7); const bas = suivi.nom === 'incliner' || suivi.nom === 'takbir' || suivi.nom === 'redresser' ? 1 : 0, c = Math.cos(regard), s = Math.sin(regard), h = SALLE.sol;
    const cx = place.x + 0.95 * c - 2.7 * s, cz = place.z - 2.7 * c - 0.95 * s; cam.set(cx, h + 1.55 + 0.16 * bas + 0.02 * Math.sin(t * 0.5), cz); vise.set(place.x + 7 * s - 0.6, h + 1.15 + 0.1 * bas, place.z + 7 * c);
    const k = 0.35 + 1.2 * lisse(0, 4, t); camV.x = amortir(camV.x, cam.x, k, dt); camV.y = amortir(camV.y, cam.y, k * 0.6, dt); camV.z = amortir(camV.z, cam.z, k, dt); viseV.x = amortir(viseV.x, vise.x, k, dt); viseV.y = amortir(viseV.y, vise.y, k * 0.6, dt); viseV.z = amortir(viseV.z, vise.z, k, dt);
    ctx.camera.position.copy(camV); ctx.camera.up.set(0, 1, 0); ctx.camera.lookAt(viseV); if (ctx.camera.fov !== 52) { ctx.camera.fov = Math.abs(ctx.camera.fov - 52) < 0.05 ? 52 : amortir(ctx.camera.fov, 52, 1.2, dt); ctx.camera.updateProjectionMatrix(); }
  }

  /** Remet `p` du bon côté d'un rectangle où il vient d'entrer ; il glisse le long du bord. */
  function repousser(p, q, x0, x1, z0, z1) {
    if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1 || (q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1)) return false;
    if (Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > 4) return false; // un transport du récit, pas un pas
    if (q.x <= x0 || q.x >= x1) p.x = q.x; if (q.z <= z0 || q.z >= z1) p.z = q.z; return true;
  }
  function garder() {
    priere.petite?.garder(J, priere.etape === 'office'); const p = J.position, c = ctx.cheval, e = ctx.entrees, bas = p.y < SOL + 3.5;
    if (J.aCheval) { // Barq s'arrête au parvis
      const q = c.position; if (q.y < SOL + 3.5 && avantC.x < 1e5 && repousser(q, avantC, EMPRISE.x0 - 0.6, 14.6, EMPRISE.z0, EMPRISE.z1)) p.copy(q);
      if (q.x < 16.4 && q.x > EMPRISE.x1 && q.z > EMPRISE.z0 && q.z < EMPRISE.z1) { const L = ctx.cameraJeu.lacet; if (Math.sin(L) * e.avant - Math.cos(L) * e.cote < -0.15) e.avant = e.cote = 0; }
    } else if (dansEmprise(p, 1.5)) {
      if (!bas) { if (!ctx.recit?.active || ctx.recit.courante?.type !== 'poursuite') repousser(p, avant, EMPRISE.x0, EMPRISE.x1, EMPRISE.z0, EMPRISE.z1); } // on n'escalade pas le toit de la salle
      else if (dansEmprise(p, 0.3)) { // on y marche, sans courir ni sauter
        e.saut = false; e.courir = false; e.siffler = false;
        if (priere.etape === 'office' && etat === LIBRE) { // jamais devant quelqu'un qui prie
          const r = rangs.hommes; if (r >= 0) repousser(p, avant, NEFS[2].x0 - 0.3, NEFS[12].x1 + 0.3, PREMIER_RANG - r * PAS_RANG - 0.4, SALLE.z1); if (rangs.cour) repousser(p, avant, NEFS[1].x0, NEFS[11].x1, COUR.z1 - 1.3 - (rangs.cour - 1) * PAS_RANG - 0.4, COUR.z1 + 0.2);
        }
      }
    }
    if (!J.aCheval && c?.visible && c.mode === 'vient' && dansEmprise(p) && bas) c.allerA(PARVIS.x, PARVIS.z);
    if (!J.aCheval && c?.visible && c.position.y < SOL + 3.5 && dansEmprise(c.position)) c.teleporter(PARVIS.x, PARVIS.z, 2.4); // une partie reprise dans la salle : Barq est resté au parvis
    avant.copy(p); if (c) avantC.copy(c.position);
  }
  const rangs = { hommes: -1, cour: 0 };
  function dechausser() {
    const p = J.position, la = !J.aCheval && !!priere.petite?.dedans(p), oui = !J.aCheval && p.z > SALLE.z0 - 0.75 && p.x < SALLE.x1 && p.x > SALLE.x0 && p.z < SALLE.z1 && p.y < SOL + 3; priere.petite?.dechausser(la);
    if ((oui || la) !== nus) { nus = oui || la; if (oui) { let n = NEFS[0]; for (const q of NEFS) if (Math.abs(q.cx - p.x) < Math.abs(n.cx - p.x)) n = q; priere.seuil.heros({ x: borner(p.x + 0.45, n.cx - 0.9, n.cx + 0.95), z: SALLE.z0 - 0.95, a: 0.25 }); } else priere.seuil.heros(null); }
    if (!maillage) J.humain.groupe.traverse((o) => { if (!maillage && o.isSkinnedMesh) maillage = o; }); if (!maillage) return; const g = maillage.geometry; let v = lus.get(g); if (v === undefined) lus.set(g, (v = lirePieds(g))); peindrePieds(g, v, nus); priere.halo = nus ? 0 : 1; // dedans, la lumière est la même pour lui que pour les autres
  }

  return {
    get etat() { return etat; }, get nus() { return nus; }, place, rejoindre, quitter, peutRejoindre,
    /** Avant le pas du héros. */
    maj(dt) {
      if (!branche && ctx.recit?.moteur?.interactions) { branche = true; ctx.recit.moteur.interactions.ajouter({ id: 'priere_rang', objet: J, rayon: 1, texte: 'Prier avec eux', si: () => possible, faire: rejoindre }); }
      if ((tPossible -= dt) < 0) { tPossible = 0.4; possible = peutRejoindre(); if (priere.etape === 'office' && rangs.hommes < 0) { rangs.hommes = dernierRang(); rangs.cour = 0; for (const f of flux.fideles) if (f.dehors && f.etat) rangs.cour = Math.max(rangs.cour, f.rang - 29); } else if (priere.etape !== 'office') rangs.hommes = -1; }
      garder(); dechausser(); if (etat === LIBRE) return;
      const e = ctx.entrees, bouge = Math.hypot(e.avant, e.cote) > 0.3; if (!bouge) lache = true; t += dt;
      if ((bouge && lache) || ctx.sceneActive || J.aCheval) { quitter(); return; }
      if (etat === VA) {
        const l = etape === 0 ? aller(place.couloir, place.passe) : etape === 1 ? aller(place.x, place.passe) : aller(place.x, place.z);
        cale = J.vitesse.x ** 2 + J.vitesse.z ** 2 < 0.02 ? cale + dt : 0; if (cale > 1.2) { cale = 0; if (etape < 2) etape++; }
        if (l < (etape < 2 ? 0.28 : 0.1) || (etape === 2 && t > 25)) { if (etape < 2) etape++; else { e.avant = e.cote = 0; installer(); } }
        return;
      }
      J.position.x = amortir(J.position.x, place.x, 4, dt); J.position.z = amortir(J.position.z, place.z, 4, dt); J.angle -= Math.atan2(Math.sin(J.angle), Math.cos(J.angle)) * Math.min(1, dt * 3);
      gestes(dt); filmer(dt); if (!montre && priere.etape !== 'appel' && priere.etape !== 'office' && depuis > 8) { montre = true; ctx.interface?.hudVisible?.(true); }
    },
  };
}
