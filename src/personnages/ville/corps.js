// Les corps des gens proches. Chacun a le sien, à lui seul (g.modele, voir corps/variete.js) : il est modelé d'avance, un petit bout
// par image, avant qu'on ne le voie de près ; en attendant, il reste dans la foule lointaine. Sans modèle, on prête un corps par habit.
// Les places sont rares : elles vont d'abord à ceux qu'on voit. Dans le dos ou derrière un mur, on cède la sienne et l'on s'anime moins souvent.
import * as THREE from 'three';
import { suivreDetail } from '../../coeur/detail.js';
import { HABITS as HABITANTS } from './habitants.js';

const BOUCLE = { boucle: true }, PRES = 27, LOIN = 32, AVANCE = 48, RESERVE = 84, CACHE = 14, TENU = 15; // CACHE : mètres de rang perdus quand on n'est pas vu ; TENU : sous les yeux et plus près que cela, on garde son corps
const tete = new THREE.Vector3(), main = new THREE.Vector3();

/**
 * @param {(options: object) => object} fabrique creerHumain, ou son remplaçant
 * @param {{ preparer?: (options: object) => Generator, oublier?: (options: object) => void }} atelier fabrication par étapes et mise au rebut (humain.js)
 */
export function creerCorps(ctx, fabrique, atelier = {}, max = 16, HABITS = HABITANTS) {
  const reserve = [], etat = { vitesse: 0, auSol: true, tourne: 0, assis: false }, actifs = [], oeil = { x: 0, y: 0, z: 0 }, dir = { x: 0, y: 0, z: 0 }; let fabriques = 0, ax = 0, az = 0, rayons = 0;
  const options = (h) => { const { voix, ...o } = HABITS[h]; return o; };
  function fabriquer(opt, habit, g) {
    const humain = fabrique(opt); humain.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    humain.groupe.visible = false; ctx.scene.add(humain.groupe);
    humain.grosPlan?.(false); const cr = { humain, habit, a: g, pris: false, detail: suivreDetail(humain), retard: 0, regarde: false }; reserve.push(cr); if (g) g.sien = cr; return cr;
  }
  function rendre(g) { const cr = g.corps; if (!cr) return; cr.pris = false; cr.humain.groupe.visible = false; cr.humain.geste(null); cr.humain.parler(false); g.corps = null; const i = actifs.indexOf(g); if (i >= 0) { actifs[i] = actifs[actifs.length - 1]; actifs.pop(); } }
  function prendre(g) {
    let cr = g.sien ?? null;
    if (!cr && g.modele) return; // son corps n'est pas encore prêt : il attend dans la foule
    if (!cr) { for (let i = 0; i < reserve.length; i++) if (!reserve[i].pris && !reserve[i].a && reserve[i].habit === g.habit) { cr = reserve[i]; break; } if (!cr) { if (fabriques > 0) return; fabriques++; cr = fabriquer(options(g.habit), g.habit, null); } }
    cr.pris = true; cr.humain.groupe.visible = true; cr.retard = 1; g.corps = cr; g.geste = null; actifs.push(g);
  }

  /** Vrai si g est dans le dos du joueur, ou derrière un mur. Le mur se vérifie de temps en temps, trois rayons par image au plus. */
  function cache(g, d) {
    if (d < 3.5) return false; const c = ctx.camera.position, dx = g.x - c.x, dz = g.z - c.z; if (dx * ax + dz * az < d * 0.5) return true;
    if ((g.guet = (g.guet ?? 0) - 1) < 0 && rayons > 0 && d < LOIN) {
      rayons--; g.guet = g.mur ? 5 : 12; oeil.x = c.x; oeil.y = c.y; oeil.z = c.z; dir.x = dx; dir.y = g.y + 1.5 - c.y; dir.z = dz; const l = Math.hypot(dir.x, dir.y, dir.z) || 1; dir.x /= l; dir.y /= l; dir.z /= l;
      g.mur = ctx.collisions.rayon(oeil, dir, l) > l - 0.5 ? 0 : Math.min(3, (g.mur ?? 0) + 1);
    }
    return g.mur > 1;
  }

  // ——— L'atelier : un corps à la fois, quelques millisecondes par image ———
  let ouvrage = null, vise = null, visee = 1e9, credit = 0; // credit : le temps qu'on s'accorde ; une étape trop longue se rembourse sur les images suivantes
  function commencer(g) { ouvrage = { g, etapes: atelier.preparer ? atelier.preparer(g.modele) : null }; }
  /** Avance l'ouvrage pendant `ms` millisecondes ; vrai s'il est fini. */
  function avancer(ms) {
    const t0 = performance.now(); let fini = false;
    do fini = !ouvrage.etapes || ouvrage.etapes.next().done; while (!fini && performance.now() - t0 < ms);
    if (fini) { fabriquer(ouvrage.g.modele, -1, ouvrage.g); ouvrage = null; if (reserve.length > RESERVE) alleger(); }
    return fini;
  }
  /** La réserve est pleine : on se défait du corps le plus loin de nous. */
  function alleger() {
    let k = -1, d = 28; for (let i = 0; i < reserve.length; i++) { const c = reserve[i]; if (c.a && !c.pris && (c.a.dCam ?? 1e9) > d) { d = c.a.dCam ?? 1e9; k = i; } } if (k < 0) return;
    const c = reserve[k]; reserve[k] = reserve[reserve.length - 1]; reserve.pop(); c.humain.groupe.removeFromParent(); c.humain.liberer?.(); atelier.oublier?.(c.a.modele); c.a.sien = null;
  }
  const api = {
    actifs, reserve, options,
    nouvelleImage() { fabriques = 0; },
    /** Une fois par image : le corps de la personne la plus proche avance. Plus elle est près, plus on se presse. */
    travailler() {
      const e = ctx.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; ax = -e[8] / l; az = -e[10] / l; rayons = 3; // où l'on regarde, à plat
      if (ouvrage && ouvrage.g.dCam > AVANCE + 30 && vise) { ouvrage = null; }
      if (!ouvrage && vise) commencer(vise);
      const part = ctx.interface?.ouvert ? 10 : visee < 14 ? 5 : visee < 18 ? 2.5 : 0.8; /* derrière un menu, personne ne voit une image plus lente */ credit = Math.min(part, credit + part);
      if (ouvrage && credit > 0) { const t = performance.now(); avancer(credit); credit -= performance.now() - t; } vise = null; visee = 1e9;
    },
    /** D'un coup, à l'arrivée quelque part (chargement, nuit passée) : les corps des plus proches, pendant `ms` au plus. */
    combler(gens, ms, rayon = 34) {
      const t0 = performance.now(), l = gens.filter((g) => g.etat && g.modele && !g.sien && g.dCam < rayon).sort((a, b) => a.dCam - b.dCam); ouvrage = null; let n = 0;
      for (const g of l) { if (n++ >= 6 && performance.now() - t0 > ms) break; commencer(g); while (!avancer(1e3)); }
    },
    /** Prête un corps aux plus proches, ceux qu'on voit d'abord, et le reprend aux autres. */
    accorder(g, d, vu) {
      g.cache = d < AVANCE && cache(g, d); const rang = g.rang = g.cache ? d + CACHE : d;
      if (vu && g.modele && !g.sien && d < (reserve.length >= RESERVE ? 20 : AVANCE) && rang < visee && ouvrage?.g !== g) { vise = g; visee = rang; }
      if (g.corps) { if (!vu || d > LOIN) rendre(g); return; }
      if (!vu || d > PRES || (g.modele && !g.sien)) return;
      if (actifs.length >= max) { let p = null, dp = Math.max(TENU, rang + 4); for (let i = 0; i < actifs.length; i++) if (actifs[i].rang > dp) { dp = actifs[i].rang; p = actifs[i]; } if (p?.cache && p.dCam < TENU) { p.guet = 0; rayons++; if (!cache(p, p.dCam)) { p.rang = p.dCam; return; } } /* il vient peut-être de sortir de derrière son mur : on regarde avant de lui prendre son corps */ if (!p) return; rendre(p); }
      prendre(g);
    },
    rendre,
    /** Pose et anime le corps de g. `boucle` : geste tenu ; `vers` : point regardé, ou null. */
    animer(g, d, dt, boucle, vers) {
      const cr = g.corps, H = cr.humain; H.groupe.position.set(g.x, g.y, g.z); H.groupe.rotation.y = g.angle;
      cr.retard += dt; if (cr.retard < (g.cache ? 0.09 : d > 20 ? 0.062 : d > 14 ? 0.045 : 0)) return; // la place est juste à chaque image ; le geste attend un peu, loin ou hors de vue
      const pas = Math.min(0.1, cr.retard); cr.retard = 0; cr.detail(d * 1.17); /* le plus fin sous 12 m */
      if (boucle !== g.geste || (boucle && H.gesteActuel === null)) H.geste(boucle, BOUCLE);
      g.geste = boucle;
      if (vers) { H.regarder(vers); cr.regarde = true; } else if (cr.regarde) { H.regarder(null); cr.regarde = false; }
      etat.sol = d < 14 ? ctx.collisions.sol : null; etat.vitesse = g.vitesse; etat.assis = g.assis; H.maj(pas, etat); // sous les yeux et de près, à chaque image : un pied posé ne glisse plus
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
