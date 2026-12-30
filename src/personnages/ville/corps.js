// Les corps des gens proches. Chacun a le sien, à lui seul (g.modele, voir corps/variete.js) : il est modelé d'avance, un petit bout
// par image, avant qu'on ne le voie de près ; en attendant, il reste dans la foule lointaine. Sans modèle, on prête un corps par habit.
import * as THREE from 'three';
import { suivreDetail } from '../../coeur/detail.js';
import { HABITS as HABITANTS } from './habitants.js';

const BOUCLE = { boucle: true }, PRES = 27, LOIN = 32, AVANCE = 48, RESERVE = 84;
const tete = new THREE.Vector3(), main = new THREE.Vector3();

/**
 * @param {(options: object) => object} fabrique creerHumain, ou son remplaçant
 * @param {{ preparer?: (options: object) => Generator, oublier?: (options: object) => void }} atelier fabrication par étapes et mise au rebut (humain.js)
 */
export function creerCorps(ctx, fabrique, atelier = {}, max = 24, HABITS = HABITANTS) {
  const reserve = [], etat = { vitesse: 0, auSol: true, tourne: 0, assis: false }, actifs = []; let fabriques = 0;
  const options = (h) => { const { voix, ...o } = HABITS[h]; return o; };
  function fabriquer(opt, habit, g) {
    const humain = fabrique(opt); humain.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    humain.groupe.visible = false; ctx.scene.add(humain.groupe);
    humain.grosPlan?.(false); const cr = { humain, habit, a: g, pris: false, detail: suivreDetail(humain), retard: 0, ombre: true, regarde: false }; reserve.push(cr); if (g) g.sien = cr; return cr;
  }
  function ombrer(cr, oui) { if (cr.ombre === oui) return; cr.ombre = oui; cr.humain.groupe.traverse((o) => { if (o.isMesh) o.castShadow = oui; }); }
  function rendre(g) { const cr = g.corps; if (!cr) return; cr.pris = false; cr.humain.groupe.visible = false; cr.humain.geste(null); cr.humain.parler(false); g.corps = null; const i = actifs.indexOf(g); if (i >= 0) { actifs[i] = actifs[actifs.length - 1]; actifs.pop(); } }
  function prendre(g) {
    let cr = g.sien ?? null;
    if (!cr && g.modele) return; // son corps n'est pas encore prêt : il attend dans la foule
    if (!cr) { for (let i = 0; i < reserve.length; i++) if (!reserve[i].pris && !reserve[i].a && reserve[i].habit === g.habit) { cr = reserve[i]; break; } if (!cr) { if (fabriques > 0) return; fabriques++; cr = fabriquer(options(g.habit), g.habit, null); } }
    cr.pris = true; cr.humain.groupe.visible = true; cr.retard = 1; g.corps = cr; g.geste = null; actifs.push(g);
  }

  // ——— L'atelier : un corps à la fois, quelques millisecondes par image ———
  let ouvrage = null, vise = null, visee = 1e9, pire = 0, faits = 0, credit = 0; // credit : le temps qu'on s'accorde ; une étape trop longue se rembourse sur les images suivantes
  function commencer(g) { ouvrage = { g, etapes: atelier.preparer ? atelier.preparer(g.modele) : null }; }
  /** Avance l'ouvrage pendant `ms` millisecondes ; vrai s'il est fini. */
  function avancer(ms) {
    const t0 = performance.now(); let fini = false;
    do { const t1 = performance.now(); fini = !ouvrage.etapes || ouvrage.etapes.next().done; pire = Math.max(pire, performance.now() - t1); } while (!fini && performance.now() - t0 < ms);
    if (fini) { fabriquer(ouvrage.g.modele, -1, ouvrage.g); ouvrage = null; faits++; if (reserve.length > RESERVE) alleger(); }
    return fini;
  }
  /** La réserve est pleine : on se défait du corps le plus loin de nous. */
  function alleger() {
    let k = -1, d = 28; for (let i = 0; i < reserve.length; i++) { const c = reserve[i]; if (c.a && !c.pris && (c.a.dCam ?? 1e9) > d) { d = c.a.dCam ?? 1e9; k = i; } } if (k < 0) return;
    const c = reserve[k]; reserve[k] = reserve[reserve.length - 1]; reserve.pop(); c.humain.groupe.removeFromParent(); c.humain.liberer?.(); atelier.oublier?.(c.a.modele); c.a.sien = null;
  }
  const api = {
    actifs, reserve, options,
    get fabrication() { return { pire, faits, enCours: !!ouvrage, reserve: reserve.length }; }, oublierMesure() { pire = 0; faits = 0; },
    nouvelleImage() { fabriques = 0; },
    /** Une fois par image : le corps de la personne la plus proche avance. Plus elle est près, plus on se presse. */
    travailler() {
      if (ouvrage && ouvrage.g.dCam > AVANCE + 30 && vise) { ouvrage = null; }
      if (!ouvrage && vise) commencer(vise);
      const part = ctx.interface?.ouvert ? 10 : visee < 14 ? 5 : visee < 18 ? 2.5 : 0.8; /* derrière un menu, personne ne voit une image plus lente */ credit = Math.min(part, credit + part);
      if (ouvrage && credit > 0) { const t = performance.now(); avancer(credit); credit -= performance.now() - t; } vise = null; visee = 1e9;
    },
    /** D'un coup, à l'arrivée quelque part (chargement, nuit passée) : les corps des plus proches, pendant `ms` au plus. */
    combler(gens, ms, rayon = 34) {
      const t0 = performance.now(), l = gens.filter((g) => g.etat && g.modele && !g.sien && g.dCam < rayon).sort((a, b) => a.dCam - b.dCam); ouvrage = null; let n = 0;
      for (const g of l) { if (n++ >= 6 && performance.now() - t0 > ms) break; commencer(g); while (!avancer(1e3)); }
      pire = 0;
    },
    /** Prête un corps aux plus proches, le reprend aux autres. */
    accorder(g, d, vu) {
      if (vu && g.modele && !g.sien && d < (reserve.length >= RESERVE ? 20 : AVANCE) && d < visee && ouvrage?.g !== g) { vise = g; visee = d; }
      if (g.corps) { if (!vu || d > LOIN) rendre(g); return; }
      if (!vu || d > PRES || (g.modele && !g.sien)) return;
      if (actifs.length >= max) { let p = null, dp = d + 4; for (let i = 0; i < actifs.length; i++) if (actifs[i].dCam > dp) { dp = actifs[i].dCam; p = actifs[i]; } if (!p) return; rendre(p); }
      prendre(g);
    },
    rendre,
    /** Pose et anime le corps de g. `boucle` : geste tenu ; `vers` : point regardé, ou null. */
    animer(g, d, dt, boucle, vers) {
      const cr = g.corps, H = cr.humain; H.groupe.position.set(g.x, g.y, g.z); H.groupe.rotation.y = g.angle;
      cr.retard += dt; if (d > 15 && cr.retard < 0.045) return;
      const pas = Math.min(0.1, cr.retard); cr.retard = 0; cr.detail(d * 1.17); /* le plus fin sous 12 m */ ombrer(cr, d < 14);
      if (boucle !== g.geste || (boucle && H.gesteActuel === null)) H.geste(boucle, BOUCLE);
      g.geste = boucle;
      if (vers) { H.regarder(vers); cr.regarde = true; } else if (cr.regarde) { H.regarder(null); cr.regarde = false; }
      etat.vitesse = g.vitesse; etat.assis = g.assis; H.maj(pas, etat);
    },
    /** Point du monde où pend la lampe de g. */
    lampe(g) {
      if (g.corps?.humain.os?.pendant) { g.corps.humain.os.pendant.getWorldPosition(main); main.y -= 0.13; } else main.set(g.x + Math.cos(g.angle) * 0.2 + Math.sin(g.angle) * 0.3, g.y + 0.95, g.z - Math.sin(g.angle) * 0.2 + Math.cos(g.angle) * 0.3);
      return main;
    },
    point: (x, y, z) => tete.set(x, y, z),
    liberer() { for (const c of reserve) { c.humain.liberer?.(); c.humain.groupe.removeFromParent(); if (c.a) { c.a.sien = null; atelier.oublier?.(c.a.modele); } } reserve.length = actifs.length = 0; ouvrage = null; },
  };
  return api;
}
