/**
 * La lanterne d'Abd al-Rahman (touche L) : une seule vraie flamme, qui se balance avec son pas et jette de vraies ombres.
 *
 *   ctx.lanterne.allumer() · .eteindre() · .allumee      .portee : vrai tant qu'elle est sortie du sac, même soufflée
 *   ctx.lanterne.objet     le modèle, pour le regarder ou le montrer
 * Sa lumière est greffée dans l'éclairage commun : voir lanterne_lumiere.js.
 * À pied, elle pend au poing gauche ; à cheval, à la selle. Le vent fort ou le grand galop la soufflent : L la rallume.
 * Ce qu'elle attire (papillons, chien, veilleur) est dans objets/nuit.js. Traces : lanterne_soufflee.
 */
import * as THREE from 'three';
import { creerFeux } from './rendu/flammes.js';
import { amortir, borner } from './hasard.js';
import { uVent } from './brume.js';
import { preparerLampe } from './lanterne_lumiere.js';
import { modele } from '../objets/modeles.js';
import { LANTERNE } from '../objets/formes_gens.js';
import { avecLampe } from '../objets/gestes_objets.js';
import { creerNuit } from '../objets/nuit.js';

/** VENT : une brise ordinaire monte à 1,4 et ne lui fait rien ; il faut une rafale de gros temps, loin des murs. */
const FORCE = 4.7, GALOP = 11, VENT = 1.85;
/** Bruit lissé : le vacillement n'a ni rythme ni raccord. */
const bruit = (t, g) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), h = (n) => { const s = Math.sin(n * 127.1 + g * 311.7) * 43758.5453; return s - Math.floor(s); }; return h(i) * (1 - u) + h(i + 1) * u - 0.5; };
/** Où elle pend à la selle : devant le genou gauche. */
const SELLE = [0.4, 0.02, 0.34];

export function creerLanterne(ctx) {
  const { joueur, evenements } = ctx, H = joueur.humain, lampe = ctx.lampe ?? preparerLampe(ctx.renderer, ctx.scene), temps = { value: 0 };
  // Le pivot est l'anneau : tout le reste pend dessous
  const pivot = new THREE.Group(), corps = modele('lanterne', { finesse: 0 }), feu = creerFeux([{ x: 0, y: LANTERNE.meche - 0.008 - LANTERNE.anneau, z: 0, type: 'huile', taille: 0.62 }], temps, { particules: false }), P = new THREE.Vector3(), avant = new THREE.Vector3();
  corps.position.y = -LANTERNE.anneau; pivot.add(corps, feu); pivot.name = 'lanterne'; feu.visible = false; corps.castShadow = false; // trop près de la flamme : voir lanterne_lumiere.js
  let portee = false, allumee = false, eclat = 0, menace = 0, occupe = false, bx = 0, bz = 0, vbx = 0, vbz = 0, support = null, age = 0, sauter = false, dit = false, allume = false;
  const minuteurs = [], attendre = (s) => new Promise((fin) => minuteurs.push({ s, fin }));

  function accrocher() {
    const ou = !portee ? null : joueur.aCheval ? ctx.cheval.selle : H.os.pendant; if (ou === support) return; support = ou;
    if (!ou) { pivot.removeFromParent(); return; } ou.add(pivot); if (joueur.aCheval) { pivot.position.fromArray(SELLE); H.prise('G', null); if (H.gesteActuel === 'porter_lampe') H.geste(null); } else pivot.position.set(0, 0.012, 0.026);
  }
  async function basculer() {
    if (occupe) return; if (!ctx.sac?.possede('lanterne')) return; occupe = true;
    try {
      if (portee && allumee) { if (!joueur.aCheval) { H.geste('souffler_lampe'); await attendre(0.45); } api.eteindre(); return; }
      if (!portee) { portee = true; accrocher(); if (!joueur.aCheval) { H.geste('porter_lampe', { boucle: true }); await attendre(0.35); } }
      if (!joueur.aCheval) { H.geste('souffler_lampe'); await attendre(0.5); } api.allumer();
    } finally { occupe = false; }
  }
  /** Le vent la prend : la flamme se couche, puis plus rien. */
  function souffler(raison) {
    allumee = false; menace = 0; ctx.son?.jouer('etoffe', { volume: 0.6 }); evenements.emettre('trace', 'lanterne_soufflee'); evenements.emettre('lanterne', { allumee: false, raison });
    if (!dit) { dit = true; ctx.interface?.rumeur?.('ibn', raison === 'galop' ? 'Trop vite pour elle. Et peut-être pour moi.' : 'Le vent. Il attendait son heure.'); ctx.interface?.aide?.([['L', 'rallumer la lanterne']], 6); }
  }

  const api = {
    get allumee() { return allumee; }, get portee() { return portee && !joueur.aCheval; }, get sortie() { return portee; }, objet: pivot, position: P, basculer,
    allumer() { portee = true; accrocher(); allumee = true; feu.visible = true; ctx.son?.jouer('valider', { volume: 0.25 }); evenements.emettre('lanterne', { allumee: true }); },
    /** Éteinte et rangée. */
    eteindre() { const etait = allumee; allumee = false; portee = false; feu.visible = false; accrocher(); H.prise('G', null); if (/lampe$/.test(H.gesteActuel ?? '')) H.geste(null); if (etait) evenements.emettre('lanterne', { allumee: false }); },
    maj(dt) {
      temps.value += dt; for (let i = minuteurs.length - 1; i >= 0; i--) if ((minuteurs[i].s -= dt) <= 0) minuteurs.splice(i, 1)[0].fin();
      if (ctx.entrees.lanterne && !joueur.fige && !ctx.sceneActive && !ctx.recit?.occupe && !ctx.interface?.ouvert) basculer();
      const v = Math.hypot(joueur.vitesse.x, joueur.vitesse.z), j = joueur.position;
      if (portee) {
        accrocher(); const g = H.gesteActuel;
        // Le bras reprend la lampe dès qu'aucun autre geste ne l'occupe
        if (!joueur.aCheval && !g && !ctx.sac?.enMain && joueur.auSol) H.geste('porter_lampe', { boucle: true });
        if (!joueur.aCheval && g === 'tenir_objet') H.geste(avecLampe('tenir_objet', true), { boucle: true });
        if (!joueur.aCheval) H.prise('G', 'poing');
        // Un pendule : le pas le pousse, l'élan le retient, le vent s'en mêle
        const pas = Math.sin(H.phase * Math.PI * 4) * Math.min(1, v / 2.3), k = joueur.aCheval ? 0.6 : 1, ax = joueur.vitesse.x - avant.x, az = joueur.vitesse.z - avant.z, s = Math.sin(joueur.angle), c = Math.cos(joueur.angle), i = dt > 0 ? 0.045 / Math.max(dt, 0.008) : 0;
        const cx = pas * 0.1 * k + borner((ax * s + az * c) * i, -0.5, 0.5), cz = Math.cos(H.phase * Math.PI * 2) * 0.09 * Math.min(1, v / 2.3) * k - borner((ax * c - az * s) * i, -0.4, 0.4) + 0.02 * Math.sin(temps.value * 1.3); avant.copy(joueur.vitesse);
        vbx += ((cx - bx) * 42 - vbx * 3.2) * dt; vbz += ((cz - bz) * 42 - vbz * 3.2) * dt; bx = borner(bx + vbx * dt, -0.7, 0.7); bz = borner(bz + vbz * dt, -0.6, 0.6); pivot.rotation.set(bx, 0, bz);
        if (allumee) {
          const dehors = Math.abs(j.x) > 172 || Math.abs(j.z) > 152 || j.y > 15, vent = uVent.uVent.value.w, souffle = (dehors && vent > VENT ? 0.3 + (vent - VENT) * 0.9 : 0) + (joueur.aCheval && Math.abs(ctx.cheval.vitesse ?? 0) > GALOP ? 0.75 : 0);
          menace = borner(menace + (souffle > 0 ? souffle : -0.6) * dt, 0, 1.2); if (menace >= 1.2) souffler(joueur.aCheval && v > GALOP ? 'galop' : 'vent');
        }
      }
      eclat = amortir(eclat, allumee ? 1 : 0, allumee ? 5 : 14, dt); feu.visible = allumee && portee;
      if (eclat > 0.01) {
        P.set(0, LANTERNE.meche + 0.014 - LANTERNE.anneau, 0); pivot.updateWorldMatrix(true, false); P.applyMatrix4(pivot.matrixWorld);
        const peur = menace > 0.15 ? 1 - Math.min(0.85, menace * 0.65) * (0.62 + 0.38 * bruit(temps.value * 5.2, 11)) : 1, jour = 1 - 0.55 * (1 - (ctx.ciel?.nuit ?? 1));
        const T = temps.value, vac = 1 + 0.17 * bruit(T * 1.3, 1) + 0.13 * bruit(T * 3.7, 2) + 0.11 * bruit(T * 6.1, 3);
        lampe.poser(P.x + 0.005 * bruit(T * 4.3, 5), P.y + 0.006 * bruit(T * 5.1, 6), P.z + 0.005 * bruit(T * 3.9, 7), FORCE * eclat * peur * jour * vac); age += dt; sauter = !sauter; if (sauter && age > 0.045) { age = 0; lampe.ombres(); } lampe.axe.set(0, -1, 0).transformDirection(pivot.matrixWorld); allume = true;
      } else if (allume) { allume = false; lampe.poser(0, -9000, 0, 0); }
      nuit.maj(dt, eclat);
    },
  };
  lampe.poser(joueur.position.x, joueur.position.y + 1, joueur.position.z, 0); lampe.ombres(); // ses ombres sont prêtes avant la première fois
  const nuit = creerNuit(ctx, api); api.nuit = nuit;
  return api;
}
