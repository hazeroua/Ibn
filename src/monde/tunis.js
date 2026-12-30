// Tunis, 1347 : assemble la médina, ses monuments, le parcours des toits et la vie des rues.
import { alea, C, ton } from './batiments/outils.js';
import { Chantier, creerFumees, nuit, reglerDetail } from './batiments/chantier.js';
import { Plantation } from './batiments/arbres.js';
import { ANCRES, EMPRISES, RUES, SOL, TERRASSES, dansRect, distanceRue } from './batiments/plan.js';
import { implanter, maison, sabat } from './batiments/maisons.js';
import { enceinte } from './batiments/enceinte.js';
import { kasbah } from './batiments/kasbah.js';
import { zitouna, place } from './batiments/zitouna.js';
import { souk } from './batiments/souk.js';
import { maisonFamiliale, madrasa, funduq, boutique } from './batiments/interieurs.js';
import { toits } from './batiments/toits.js';
import { mosqueesDeQuartier } from './batiments/mosquee_quartier.js';
import { maisonsEtMosquee } from './batiments/mosquee_andalous.js';
import { habillerMurs, lampesDeRue, toitsHabites } from './batiments/facades.js';
import * as E from './batiments/elements.js';
import { creerClarte } from './clarte.js';
import { uClarte } from '../coeur/brume.js';
import { creerSolVille } from './sol_ville.js';
import { creerDecorsTunis } from './decors/tunis_decors.js';
import { creerMasque } from '../regions/masque.js';
import * as VUES from './batiments/vues_tunis.js';
import { creerVuesArbres } from './batiments/arbres_vus.js';

export { ANCRES };

/**
 * Construit la ville.
 * @param {object} ctx contexte commun (scene, camera, collisions, temps…)
 * @returns {{groupe, ANCRES, maj(dt:number):void, statistiques:object}}
 */
export function creerTunis(ctx) {
  const r = alea(1347), sol = SOL;
  // Les limites des quartiers tombent entre les grandes rues est-ouest : on n'en voit ainsi qu'une rangée de près.
  const B = new Chantier({ x0: -170, z0: -148, lx: 340, lz: 301, nx: 5, nz: 14, tranches: 5, base: sol, series: true, collisions: ctx.collisions, plantation: new Plantation() });
  const plan = implanter(r);
  maisonsEtMosquee(B, plan.maisons, (m) => maison(B, m, r, sol));
  passages(B, plan, r, sol);
  enceinte(B, sol); kasbah(B, sol, r); zitouna(B, sol, r); place(B, sol, r); souk(B, sol, r);
  maisonFamiliale(B, sol, r); madrasa(B, sol, r); funduq(B, sol, r); boutique(B, sol, r); toits(B, sol, r);
  mobilier(B, plan, r, sol);
  B.lampes.push({ x: 40, y: sol + 0.6, z: 20.1, force: 7 }); // la lampe des musiciens du soir (ville/spectacles/musiciens.js)
  habillerMurs(B, plan, sol); lampesDeRue(B, plan, sol); toitsHabites(B, plan, sol); mosqueesDeQuartier(B, plan.maisons, sol);

  const { groupe, morceaux, triangles, appels } = B.finaliser('tunis', 3, 90), arbres = B.plantation.finaliser();
  const cheminees = plan.maisons.filter(m => m.l * m.p > 60 && !dansRect(m.x, m.z, [-100, 14, 36, 100])).filter((m, i) => i % 17 === 0).slice(0, 14);
  const fumees = creerFumees([...cheminees.map(m => ({ x: m.x, y: sol + m.h + 0.4, z: m.z, force: 0.8 })), { x: 110, y: sol + 7, z: -70, force: 1.3 }, { x: -120, y: sol + 6, z: -90, force: 1.2 }]);
  const solVille = creerSolVille(B.solides, ctx, B.lampes); groupe.add(fumees, arbres.groupe, solVille);
  ctx.scene?.add(groupe);

  const clarte = creerClarte({ solides: B.solides, lampes: B.lampes, renderer: ctx.renderer });
  const lueur = B.matieres.lueur, masque = creerMasque([{ groupe, morceaux }], VUES, () => sol, 'Tunis'); let attente = 0; // des toits, ou si la ville a changé depuis le calcul, tout se montre
  const decors = creerDecorsTunis(ctx, groupe, plan.maisons); solVille.userData.accueillir?.(decors); arbres.vues = creerVuesArbres(arbres, decors.ville.lots, sol); const vu = { x: 1e9, z: 1e9 };
  return {
    decors, groupe, arbres, morceaux, masque, ANCRES, solides: B.solides, maisons: plan.maisons,
    statistiques: { triangles, appels: appels + 1 + arbres.groupe.children.length, maisons: plan.maisons.length },
    maj(dt) {
      const u = B.matieres.uniformes.temps; u.value = ctx.temps?.ecoule ?? u.value + dt;
      const heros = ctx.joueur?.position; if (heros) uClarte.uClHeros.value.set(heros.x, heros.y, heros.z, ctx.priere?.halo ?? 1);
      if (ctx.camera) decors.maj(ctx.camera.position, dt);
      if (ctx.camera) morceaux.series.regler(ctx.camera); // à chaque image : une coupe de caméra ne trouve jamais une rue vide
      const o = ctx.camera.position, saut = (o.x - vu.x) ** 2 + (o.z - vu.z) ** 2 > 9; if ((attente -= dt) > 0 && !saut) return; // une coupe de caméra refait le tri aussitôt
      attente = 0.25; vu.x = o.x; vu.z = o.z;
      const n = nuit(ctx.temps?.heure ?? 17), p = ctx.camera.position; if (ctx.ciel) clarte.maj(ctx.ciel, n, p);
      lueur.color.setScalar(0.02 + 1.6 * n); B.matieres.uniformes.heure.value = ctx.temps?.heure ?? 17;
      reglerDetail(morceaux, p, 12, 34); masque.regler(p); arbres.maj(p, n); arbres.vues.marquer(p);
      fumees.visible = Math.hypot(p.x, p.z) < 900;
      B.matieres.fond.visible = Math.abs(p.x) < 300 && Math.abs(p.z) < 280; // hors des murs, peu de façades se cachent : poser la profondeur d’avance dessinait tout deux fois
    },
  };
}

/** Passages voûtés au-dessus des ruelles, là où les deux côtés sont bâtis. */
function passages(B, plan, r, sol) {
  let n = 0;
  for (const ru of RUES) {
    if (ru.l > 4.3 || /saut|Planches|Escalier|Maison|pied/.test(ru.nom)) continue;
    for (let i = 0; i < ru.p.length - 1 && n < 13; i++) {
      const [ax, az] = ru.p[i], [bx, bz] = ru.p[i + 1], L = Math.hypot(bx - ax, bz - az), t = r.entre(0.4, 0.6);
      if (L < 15 || !r.chance(0.42)) continue;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t, k = ru.l / 2 + 0.9, ux = (bx - ax) / L, uz = (bz - az) / L;
      if (dansRect(x, z, [-68, 14, 36, 100]) || ![-2, 2].every(s => plan.couvert(x + uz * k + ux * s, z - ux * k + uz * s) && plan.couvert(x - uz * k + ux * s, z + ux * k + uz * s))) continue;
      sabat(B, x, z, Math.atan2(ux, uz), ru.l, r, sol); n++;
    }
  }
}

/** Vie des rues : amphores, ballots, charrettes, bancs, posés contre les façades sans gêner le passage. */
function mobilier(B, plan, r, sol) {
  for (const ru of RUES) {
    if (/saut|Planches|Escalier/.test(ru.nom)) continue;
    for (let i = 0; i < ru.p.length - 1; i++) {
      const [ax, az] = ru.p[i], [bx, bz] = ru.p[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let s = 5; s < L - 4; s += r.entre(7, 13)) {
        const c = r.chance(0.5) ? 1 : -1, k = ru.l / 2 - 0.42, x = ax + ux * s + uz * k * c, z = az + uz * s - ux * k * c;
        if (Math.abs(x) > 160 || Math.abs(z) > 142) { if (!r.chance(0.4)) continue; }
        if (x < -90 && z > -14 && z < 0 || Math.abs(x) < 9 && Math.abs(z) > 132 || Math.abs(z) < 9 && x > 152 || dansRect(x, z, [62, 72, 42, 49])) continue;
        if (Object.values(EMPRISES).some(q => dansRect(x, z, q, 0.6))) continue;
        B.ici(x, z).pose(x, sol, z, Math.atan2(-uz * c, ux * c));
        const v = r();
        if (v < 0.25) { for (let q = -1; q < 2; q++) E.jarre(B, q * 0.62, 0, 0, r.entre(0.7, 1.1), r.parmi([C.terre, C.brique, C.sable, C.turquoise])); B.solide(0, 0, 0, 1.7, 0.8, 0.5); }
        else if (v < 0.45) { E.caisse(B, 0, 0, 0, 0.8, 0.6, 0.6, C.boisClair, r.entre(-0.2, 0.2)); E.caisse(B, 0.1, 0.6, 0, 0.5, 0.4, 0.45, C.bois, 0.3); E.panier(B, -0.8, 0, 0, 0.3, 0.36, C.paille, r.parmi([C.safran, C.olive, 0xd9642c])); B.solide(0, 0, 0, 0.8, 1, 0.6); }
        else if (v < 0.62) { for (let q = 0; q < 3; q++) E.sac(B, -0.6 + q * 0.6, 0, 0, 1.05, r.parmi([C.paille, C.safran, C.terre, C.olive])); B.solide(0, 0, 0, 1.7, 0.6, 0.5); }
        else if (v < 0.74) { B.d.boite(0, 0.4, 0, 1.5, 0.07, 0.4, C.boisClair, { faces: 'EOSNHB' }); for (const q of [-0.6, 0.6]) B.d.boite(q, 0, 0, 0.1, 0.4, 0.34, C.bois); B.solide(0, 0, 0, 1.5, 0.47, 0.4); }
        else if (v < 0.86) for (let q = 0; q < 7; q++) B.d.poutre([-0.8 + r() * 0.2, 0.08 + Math.floor(q / 3) * 0.13, -0.2 + (q % 3) * 0.16], [0.8, 0.08 + Math.floor(q / 3) * 0.13, -0.2 + (q % 3) * 0.16], 0.13, q % 2 ? C.bois : C.boisSombre, C.boisClair);
        else if (ru.l > 5) E.charrette(B, 0, 0.05, Math.PI / 2, r);
        B.fin();
      }
    }
  }
}
