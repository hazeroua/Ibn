/**
 * Le chien de Bab Jedid. Personne ne l'a appelé : on partage son pain, il suit. Le lendemain, il vous reconnaît. [F]
 * Il traîne au pied de la porte, court derrière Barq tant qu'il peut, gronde quand un prédateur rôde, et rentre quand on le sème.
 */
import * as THREE from 'three';
import { amortir, amortirAngle } from '../coeur/hasard.js';
import { suivreDetail } from '../coeur/detail.js';
import { creerChien } from '../personnages/campagne_betes.js';
import { ETAT } from './conduite.js';

const GITE = { x: 18.5, z: 177, angle: 0.6 }, PRUDENT = 0, SUIT = 1, RENTRE = 2, ACCOURT = 3;
export function creerCompagnon(ctx, peuplement) {
  const b = creerChien({ graine: 2, detail: 2, taille: 1.02 }), approcher = suivreDetail(b), e = { vitesse: 0, tourne: 0, auSol: true }, p = new THREE.Vector3(GITE.x, 0, GITE.z), v3 = new THREE.Vector3(), ombres = [];
  for (const n of [2, 1, 0]) b.reglerDetail?.(n); b.groupe.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; ombres.push(o); } }); b.groupe.visible = false; ctx.scene.add(b.groupe);
  let m = ctx.sauvegarde?.lire('chien') ?? null, etat = PRUDENT, angle = GITE.angle, v = 0, repos = 0, aboie = 6, branche = false, bloque = 0, seme = 0, tick = 0, retard = 0, pose = false;
  const objet = { position: p }, dire = (t) => { if (ctx.interface?.rumeur && !ctx.recit?.occupe) ctx.interface.rumeur('Abd al-Rahman', t, 0); };
  const connu = () => !!m, voix = (volume = 0.8) => { const c = ctx.camera.position, d = Math.hypot(p.x - c.x, p.z - c.z); ctx.son?.jouer('chien', { distance: d, volume, pan: peuplement.cote(p.x, p.z, d) }); };
  function nourrir() {
    const premier = !m; m = { jour: ctx.temps.jour, fois: (m?.fois ?? 0) + 1 }; ctx.sauvegarde?.ecrire('chien', m); etat = SUIT; seme = 0; b.coucher?.(false); b.content = 1; ctx.joueur.humain?.geste?.('ramasser'); voix(0.6);
    dire(premier ? 'Doucement. C’est du pain de ma mère, pas une souris.' : 'Tu n’as donc pas dîné, toi non plus.'); ctx.evenements.emettre('chien_nourri', { fois: m.fois });
  }
  function brancher() {
    const i = ctx.recit?.moteur?.interactions; if (!i) return; branche = true;
    i.ajouter({ id: 'chien_porte', objet, rayon: 2.6, priorite: 0, texte: () => (connu() ? 'Partager encore un bout de pain' : 'Partager un bout de pain avec le chien'), si: () => b.groupe.visible && !ctx.joueur.aCheval && !!ctx.sac?.possede('pain') && m?.jour !== ctx.temps.jour, faire: nourrir });
  }
  /** Un prédateur à portée de nez ? */
  function menace() { for (const g of peuplement.groupes) if (g.actif && (g.E.chasse || g.E.nom === 'sanglier') && g.E.nom !== 'renard' && Math.hypot(g.membres[0].x - p.x, g.membres[0].z - p.z) < 60) return g.membres[0]; return null; }
  function avancer(dt, but, cap, vire) {
    const avant = angle; if (but > 0.02) angle = amortirAngle(angle, cap, vire, dt); v = amortir(v, but, but > v ? 3 : 6, dt); v3.set(Math.sin(angle) * v, Math.min(0, v3.y) - 14 * dt, Math.cos(angle) * v);
    const x = p.x, z = p.z; ctx.collisions.deplacer(p, v3, dt, 0.24, 0.6); if (v > 0.5 && Math.hypot(p.x - x, p.z - z) < v * dt * 0.3) bloque += dt; else bloque = Math.max(0, bloque - dt); e.vitesse = v; e.tourne = dt > 0 ? (angle - avant) / dt : 0; if (Math.abs(e.tourne) > 6) e.tourne = 0;
  }
  return {
    bete: b, position: p, get etat() { return etat; }, get memoire() { return m; },
    maj(dt) {
      tick++; if (!branche && tick % 30 === 0) brancher(); if (!ctx.terrain.LIEUX?.tunis) return;
      const j = ctx.joueur.position, c = ctx.camera.position, dc = Math.hypot(p.x - c.x, p.z - c.z), dj = Math.hypot(p.x - j.x, p.z - j.z), monte = ctx.joueur.aCheval, vj = Math.hypot(ctx.joueur.vitesse?.x ?? 0, ctx.joueur.vitesse?.z ?? 0);
      if (!pose) { pose = true; p.y = ctx.collisions.sol(p.x, ctx.terrain.hauteur(p.x, p.z) + 0.5, p.z); } const vis = dc < 150 && !ctx.sceneActive; if (b.groupe.visible !== vis) b.groupe.visible = vis;
      if (!vis && etat !== SUIT) { if (dc > 150 && etat === RENTRE) { p.set(GITE.x, 0, GITE.z); pose = false; etat = PRUDENT; v = 0; } return; }
      retard += dt; if (dc > 30 && tick % 2) return; dt = Math.min(0.1, retard); retard = 0; aboie -= dt; let but = 0, cap = angle, vire = 5;
      if (etat === PRUDENT) {
        // Le lendemain, il reconnaît son homme de loin
        if (connu() && m.jour < ctx.temps.jour && dj < 28 && !m.salue) { m.salue = true; etat = ACCOURT; b.coucher?.(false); voix(); dire('Tu te souviens donc du pain.'); } else {
          b.coucher?.(dj > 7); b.content = amortir(b.content ?? 0, dj < 6 ? 0.6 : 0.15, 2, dt); if (dj < 9) { b.regarder?.(ctx.joueur.groupe ?? null); if (dj < 6) angle = amortirAngle(angle, Math.atan2(j.x - p.x, j.z - p.z), 1.5, dt); } else b.regarder?.(null);
          const g = Math.hypot(GITE.x - p.x, GITE.z - p.z); if (g > 1.2 && dj > 7) { b.coucher?.(false); but = 1.1; cap = Math.atan2(GITE.x - p.x, GITE.z - p.z); }
        }
      } else if (etat === ACCOURT) { but = dj > 2.2 ? 6 : 0; cap = Math.atan2(j.x - p.x, j.z - p.z); vire = 8; b.content = 1; if (aboie < 0) { voix(); aboie = 0.7 + Math.random(); } if (dj < 2.2) { etat = SUIT; seme = 0; } } else if (etat === SUIT) {
        const M = tick % 20 === 0 ? (this.m = menace()) : this.m;
        if (M && M.g) { // il se plante entre vous et la bête, et il gronde
          const dm = Math.hypot(M.x - p.x, M.z - p.z); cap = Math.atan2(M.x - p.x, M.z - p.z); vire = 7; but = dj < 7 && dm > 18 ? 3 : 0; b.content = 0; if (!but) angle = amortirAngle(angle, cap, 6, dt); if (aboie < 0) { voix(1); aboie = 0.5 + Math.random() * 1.2; if (dm < 34 && M.etat !== ETAT.fuir) peuplement.conduite.fuir(M.g, p.x, p.z); }
        } else {
          // Au pied gauche, un peu en arrière ; il court quand on s'éloigne, se couche quand on s'attarde
          const a = ctx.joueur.angle ?? 0, l = monte ? 3.4 : 1.7, x = j.x + Math.cos(a) * l - Math.sin(a) * 1.4, z = j.z - Math.sin(a) * l - Math.cos(a) * 1.4, d = Math.hypot(x - p.x, z - p.z); cap = Math.atan2(x - p.x, z - p.z); vire = 7;
          but = d < 1 + (vj < 0.3 ? 1.4 : 0) ? Math.min(vj, 1) : Math.min(10.5, vj * 0.9 + (d - 0.8) * 1.3); repos = vj < 0.2 && d < 4 ? repos + dt : 0; b.coucher?.(repos > 9); b.content = amortir(b.content ?? 0, vj < 0.5 && dj < 3.5 ? 1 : 0.55, 2, dt); b.regarder?.(repos > 1 && repos < 9 ? ctx.joueur.groupe ?? null : null); if (repos > 9) but = 0;
          seme = dj > 70 || bloque > 5 ? seme + dt : 0; if (seme > 12 || dj > 170) { etat = RENTRE; seme = 0; bloque = 0; } // on l'a semé : il rentre à sa porte
        }
      } else { cap = Math.atan2(GITE.x - p.x, GITE.z - p.z); but = 3.2; b.content = 0.1; if (Math.hypot(GITE.x - p.x, GITE.z - p.z) < 1.5) etat = PRUDENT; if (dj < 14 && connu()) etat = SUIT; }
      avancer(dt, but, cap, vire); b.groupe.position.copy(p); b.groupe.rotation.y = angle; approcher(dc); b.maj(dt, e);
    },
  };
}
