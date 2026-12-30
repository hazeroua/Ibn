// La campagne habitée : ceux qui passent, ceux qui travaillent, la caravane, les troupeaux, la petite faune.
// Même principe qu'en ville : personne n'apparaît sous les yeux du joueur, et tout corps est prêté puis rendu.
import { amortir, amortirAngle, ecartAngle } from '../../coeur/hasard.js';
import { suivreDetail } from '../../coeur/detail.js';
import { creerAne, creerChat, creerChevre } from '../animaux.js';
import { creerChien } from '../campagne_betes.js';
import { creerDromadaire } from '../dromadaire.js';
import { fiche, vetir } from '../ville/habitants.js';
import { dansPlages } from '../ville/horaires.js';
import { creerScenes } from '../ville/scenes.js';
import { creerConvois } from './convois.js';
import { creerReserve } from './reserve.js';
import { creerCaravane } from './caravane.js';
import { creerTroupeaux } from './troupeau.js';
import { creerPetiteFaune } from './petite_faune.js';
import { SCENES_CHAMPS } from './scenes_champs.js';

const POSTE = 6;
/** @param corps la réserve de corps de la ville, partagée */
export function creerCampagne(ctx, corps, { fabrique, creerFoule }) {
  const H = ctx.terrain.hauteur, reserve = creerReserve(ctx, fabrique, fiche); let bulle = 0, tick = 0;
  /** Une phrase au passage, si le joueur est assez près et que rien d'autre ne parle. */
  function dire(g, texte, portee) {
    g.corps?.humain.parler(texte); const j = ctx.joueur.position; if (g.x !== undefined && Math.hypot(g.x - j.x, g.z - j.z) > portee) return;
    if (bulle > 0 || !ctx.interface?.rumeur || ctx.interface.ouvert || ctx.recit?.occupe || ctx.cameraJeu.prise) return; bulle = 7; ctx.interface.rumeur(g.voix ?? 'Un voyageur', texte, 0, { murmure: true });
  }
  const sol = (x, z) => ctx.collisions.sol(x, H(x, z) + 1.4, z, 0.4);
  const convois = creerConvois(ctx, corps, reserve, { fiche, dire }), caravane = creerCaravane(ctx, corps, reserve, fabrique, fiche, dire), troupeaux = creerTroupeaux(ctx, corps, reserve, reserve.preparer(creerChien({ graine: 7, detail: 1 })), fiche, dire), faune = creerPetiteFaune(ctx, reserve);
  const scenes = creerScenes(ctx, SCENES_CHAMPS.map((s) => (typeof s.lieu === 'function' ? { ...s, lieu: s.lieu(H) } : s)), { fiche, sol, cle: 'scenes_champs', betes: { creerAne, creerChat, creerChevre, creerChien } }); scenes.monter();
  // Au campement des nomades, les bêtes sont couchées là où le camp leur a fait place
  const couches = (ctx.ANCRES_LIEUX?.dromadaires ?? []).slice(0, 6).map((a, i) => { const b = creerDromadaire({ couche: true, charge: false, selle: i === 1, graine: i + 3, detail: 0 }); b.groupe.position.set(a.x, a.y, a.z); b.groupe.rotation.y = a.angle ?? 0; b.groupe.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); b.groupe.visible = false; ctx.scene.add(b.groupe); return { b, x: a.x, z: a.z, detail: suivreDetail(b), etat: { vitesse: 0, tourne: 0 }, retard: 0 }; });
  const gens = [...convois.gens, ...caravane.gens, ...troupeaux.gens, ...scenes.gens];
  vetir(gens, 23); const loin = creerFoule?.(gens.map((g) => g.modele)); if (loin) ctx.scene.add(loin.groupe);

  /** Marche en terrain nu, sans réseau de rues. */
  function marcher(g, x, z, dt) {
    const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz), cap = l > 0.02 ? Math.atan2(dx, dz) : g.angle; g.angle = amortirAngle(g.angle, cap, 7, dt); g.vitesse = amortir(g.vitesse, Math.min(g.allure, 0.35 + l * 2) * Math.max(0.2, Math.cos(ecartAngle(g.angle, cap))), 5, dt);
    g.x += Math.sin(g.angle) * g.vitesse * dt; g.z += Math.cos(g.angle) * g.vitesse * dt; return l;
  }
  function tenirPlace(g, x, z, dt) { const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz); g.vitesse = amortir(g.vitesse, 0, 8, dt); if (l > 1e-3) { const k = Math.min(1, (Math.min(l * 5, 1.1) * dt) / l); g.x += dx * k; g.z += dz * k; } }
  function acteurs(dt, c) {
    const heure = ctx.temps.heure;
    for (const g of scenes.gens) {
      const S = g.scene, d = S.d, R = S.def.rentre, lheure = dansPlages(heure, g.plages), oui = d < 210 && (lheure || (g.etat === POSTE && d < 120)) && (g.etat === POSTE || d > 90 || api.neuf || !!R);
      if (!oui) { if (g.etat) { corps.rendre(g); g.etat = 0; g.visible = false; } continue; }
      if (!g.etat) { g.etat = POSTE; g.x = g.sx = g.base.x; g.z = g.sz = g.base.z; g.angle = g.base.angle; g.vitesse = 0; if (R && d <= 90 && !api.neuf) { g.x = S.x + R[0]; g.z = S.z + R[1]; } }
      if (R) { // sous les yeux du joueur, ils se lèvent, rentrent sous la tente à l'heure dite, et en ressortent plus tard
        if (!lheure) { g.rentre = true; g.assisS = false; g.sx = S.x + R[0] + (g.base.x - S.x) * 0.4; g.sz = S.z + R[1]; g.sv = 1.1; if (Math.hypot(g.sx - g.x, g.sz - g.z) < 0.8) { corps.rendre(g); g.etat = 0; g.visible = false; continue; } }
        else if (g.rentre) { g.rentre = false; g.sx = g.base.x; g.sz = g.base.z; g.assisS = g.base.assis; }
      }
      scenes.tenir(g, dt, d, marcher, tenirPlace); g.y = sol(g.x, g.z); g.visible = true; g.dCam = Math.hypot(g.x - c.x, g.z - c.z); corps.accorder(g, g.dCam, true); if (g.corps) corps.animer(g, g.dCam, dt, g.tient, scenes.regard(g, corps.point));
    }
  }
  const der = { x: 1e9, z: 0, h: 0 }; // où et quand la campagne a été vue la dernière fois
  const api = {
    gens, loin, convois, caravane, troupeaux, scenes, faune, reserve, actif: true, neuf: true, cout: 0,
    maj(dt) {
      if (!this.actif) return; const c = ctx.camera.position; tick++; bulle -= dt;
      // Au cœur de la ville, les murs cachent la campagne : elle avance sans se montrer
      const dedans = Math.abs(c.x) < 150 && Math.abs(c.z) < 130 && c.y < 24; if (dedans && tick % 6) return; const pas = dedans ? dt * 6 : dt;
      // Un voyage, une cinématique, une nuit passée : on arrive d'un coup, et le lieu doit déjà être habité
      const h = ctx.temps.heure, dh = Math.abs(h - der.h); if (Math.hypot(c.x - der.x, c.z - der.z) > 60 || (dh > 0.3 && dh < 23.7)) this.neuf = true; der.x = c.x; der.z = c.z; der.h = h;
      corps.nouvelleImage(); convois.neuf = this.neuf; convois.maj(pas); caravane.maj(pas); troupeaux.maj(pas); faune.maj(pas);
      scenes.maj(pas); acteurs(Math.min(0.1, pas), c); this.neuf = false;
      for (let i = 0; i < couches.length; i++) { const q = couches[i], d = Math.hypot(q.x - c.x, q.z - c.z), v = d < 260; if (q.b.groupe.visible !== v) q.b.groupe.visible = v; if (!v) continue; q.retard += dt; if ((tick + i) % (d < 40 ? 2 : 6)) continue; q.detail(d); q.b.maj(Math.min(0.1, q.retard), q.etat); q.retard = 0; }
      if (loin) { for (let i = 0; i < gens.length; i++) { const g = gens[i], f = loin.membres[i]; f.visible = !!g.visible && !g.corps; if (f.visible) { f.x = g.x; f.y = g.y; f.z = g.z; f.angle = g.angle; f.vitesse = g.vitesse; f.assis = g.assis; } } loin.maj(pas); }
    },
    liberer() { loin?.liberer?.(); reserve.liberer(); scenes.liberer(); caravane.liberer(); faune.liberer(); for (const q of couches) q.b.groupe.removeFromParent(); },
  };
  return api;
}
