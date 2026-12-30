/** Le plateau de Damas : habille la scène de src/monde/damas.js pour y tourner. */
import { construireDamas } from '../../monde/damas.js';
import { diriger } from './jeu.js';
import { comedien, repere } from './outils.js';

/** @returns {{scene, ancres, E, maj(dt), liberer(), exposition:number}} E : repère local de l'échiquier */
export async function plateau() {
  const etapes = construireDamas(); let r = etapes.next(), debut = performance.now();
  while (!r.done) { if (performance.now() - debut > 120) { await souffle(); debut = performance.now(); } r = etapes.next(); }
  const D = r.value, e = D.ancres.echiquier; await souffle();
  // L'heure de Tunis règle l'exposition du rendu : ici, la nuit de Damas a la sienne.
  // La foule range matrices et couleurs dans un tampon commun, qui ne sait pas se libérer seul : sans ceci, three s'arrête en chemin
  const rien = () => {}, liberer = () => { D.scene.traverse((o) => { if (!o.isInstancedMesh) return; o.instanceMatrix.dispose ??= rien; if (o.instanceColor) o.instanceColor.dispose ??= rien; }); D.liberer(); };
  const p = { scene: D.scene, ancres: D.ancres, sol: D.sol, soldats: D.soldats, exposition: 1.25, E: repere({ x: e.x, y: 0, z: e.z, angle: 0 }), maj: (dt, oeil) => D.maj(dt, oeil), liberer };
  // Sur un visage en gros plan, la danse du feu se voit trop : elle est réduite de moitié le temps du plan
  const feux = D.lampes.sources.filter((s) => s.zone === 'dedans').map((s) => ({ s, vif: s.reglage, calme: { ...s.reglage, danse: s.reglage.danse / 2, vif: s.reglage.vif / 2 } }));
  p.calmer = (oui) => { for (const f of feux) f.s.reglage = oui ? f.calme : f.vif; };
  D.scene.onBeforeRender = (r) => { r.toneMappingExposure = p.exposition; };
  return p;
}

/**
 * Place de caméra relative à deux personnes : à `d` mètres du sujet vers l'autre, décalée de `cote`
 * (positif : à droite du sujet) et de `h` en hauteur. Suit les ancres du décor, où qu'elles soient.
 */
export function champ(sujet, autre, d, cote = 0, h = 0) {
  const dx = autre.x - sujet.x, dz = autre.z - sujet.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
  return [sujet.x + x * d - z * cote, sujet.y + h, sujet.z + z * d + x * cote];
}

/** Laisse passer une vraie image : une simple pause ne suffit pas, le navigateur enchaîne parfois plusieurs étapes sans rien afficher. Onglet caché : un quart de seconde. */
const souffle = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 250); });
/** Fabrique d'avance les visages de gros plan, un par un, pour laisser respirer la page, et les attache, cachés : ils seront compilés avec le reste. Un assis y demande aussitôt sa robe de gros plan : sinon elle ne se calcule qu'à son plan, sous nos yeux. */
export async function maquiller(...gens) { for (const g of gens) { g.h.preparer?.(); await souffle(); g.h.grosPlan?.(true); if (g.etat.assis) g.h.maj(1e-4, g.etat); g.h.grosPlan?.(null); await souffle(); } }

/** Les plans de référence du banc d'image (damas.js) : mêmes place, focale et mise au point, avec une avancée de quelques centimètres. */
export function planDuBanc(A, nom, d, avance = 0.05, plus) {
  const p = A.plans[nom], a = p.position.clone().addScaledVector(p.cible.clone().sub(p.position).normalize(), avance);
  return { d, courbe: 'lin', de: p.position, a, vise: p.cible, fov: p.fov, flou: { foyer: p.flou.foyer, ouverture: p.flou.ouverture }, ...plus };
}

/** Installe les trois hommes dans la tente ; Rachid se tient à la lisière de la lumière, la main sur le sabre. */
export async function sousLaTente(P) {
  const A = P.ancres, T = A.tamerlan;
  const tam = diriger(comedien(P.scene, { tenue: 'tamerlan', graine: 1336 }, T)); await souffle(); const ibn = diriger(comedien(P.scene, { tenue: 'vieil_ibn', graine: 1332, neige: 0.6 }, A.ibn_tente)); await souffle();
  const rachid = diriger(comedien(P.scene, { tenue: 'soldat', graine: 7, barbe: 'pleine', couleurs: { cheveux: '#cfc8bc', robe: '#4a4658' } }, { ...A.rachid_lumiere, angle: Math.atan2(A.ibn_tente.x - A.rachid_lumiere.x, A.ibn_tente.z - A.rachid_lumiere.z) }));
  tam.etat.assis = T.siege || true; ibn.etat.assis = true;
  tam.geste('piece', { boucle: true }); rachid.joue('pommeau', { boucle: true });
  for (const g of [tam, ibn, rachid]) { await souffle(); for (let i = 0; i < 70; i++) g.maj(1 / 30); }
  P.scene.userData.robes = () => tam.h.drape && ibn.h.drape; // le lecteur l'attend avant de lever le rideau
  P.scene.userData.sonde?.cacher?.push(tam.h.groupe, ibn.h.groupe, rachid.h.groupe);
  // Les yeux viennent de la tête réelle : la hauteur assise dépend du siège.
  const oeil = (a) => { const v = a.yeux().clone(); a.h.groupe.updateWorldMatrix(true, true); a.h.ancre('tete').getWorldPosition(v); return v; };
  const Y = { tam: oeil(tam), ibn: oeil(ibn), rachid: oeil(rachid) };
  tam.h.regarder(Y.ibn); ibn.h.regarder(Y.tam); rachid.h.regarder(Y.ibn);
  return { tam, ibn, rachid, Y, oeil, maj(dt) { tam.maj(dt); ibn.maj(dt); rachid.maj(dt); }, retirer() { tam.retirer(); ibn.retirer(); rachid.retirer(); } };
}
