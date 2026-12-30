/**
 * Mission 2, retournement : du rempart ouest, Abd al-Rahman et Rachid voient l'armée arriver.
 * Ibn veut que les siens aient été prévenus ; il cache qu'il se sent coupable ; ce qui le trahit : il compte encore, les lèvres et les doigts.
 * Rachid veut descendre ; il le cache à son ami ; ce qui le trahit : il se penche. Ibn le voit.
 */
import { diriger } from './jeu.js';
import { comedien, doubler, repere } from './outils.js';
import { creerArmee } from './armee.js';
import { rencontre } from './mule.js';

/**
 * Pendant cette scène, la ville est dans le dos de la caméra : ses ombres et ses détails ne se voient pas.
 * On les met de côté, et on rend tout en partant.
 */
function allegerVille(ctx) {
  const ombres = [], foule = ctx.pnj.foule;
  for (const g of [ctx.tunis?.groupe, ctx.vegetation?.groupe, ctx.lieux?.groupe]) g?.traverse((o) => { if (o.castShadow) { ombres.push(o); o.castShadow = false; } });
  if (foule) foule.actif = false;
  const barq = ctx.cheval?.groupe, vu = barq?.visible; if (barq) barq.visible = false;
  return () => { if (barq) barq.visible = vu; for (const o of ombres) o.castShadow = true; if (foule) foule.actif = true; };
}

export async function armee(ctx, m, k) {
  const a = m.ancres.ancre('rempart_ouest'), L = repere(a), [rx, ry, rz] = L(0.68, 0, 0.1), r = { x: rx, y: ry, z: rz, angle: a.angle };
  ctx.temps.reglerHeure(17.55); ctx.temps.vitesse = 0;
  const rendre = doubler(ctx, ['ibn', 'rachid'], k), foule = await creerArmee(ctx).catch((e) => { rendre(); throw e; });
  const ibn = diriger(comedien(ctx.scene, { tenue: 'etudiant', graine: 1332 }, a)), rachid = diriger(comedien(ctx.scene, { tenue: 'gamin', graine: 7 }, r));
  // Les boucles de Rachid comptent plus de triangles que toute la tête de colonne : elles se passent d'ombre
  const couperOmbre = (o) => { if (o.customDepthMaterial || o.material?.name === 'peau-gros-plan') o.castShadow = false; };
  const sansOmbre = () => { rachid.h.groupe.traverse(couperOmbre); ibn.h.groupe.traverse(couperOmbre); };         // à chaque image : le gros plan monte ses pièces en cours de route
  const loin = [-420, 24, foule.CZ], YI = ibn.yeux().clone(), YR = rachid.yeux().clone(), H = (x, z) => Math.max(0, ctx.terrain.hauteur(x, z));
  const horizon = new k.THREE.Vector3(...loin);
  ibn.h.regarder(horizon); rachid.vit('curiosite', 1, horizon);
  // Au ras du sol, on cherche la place d'où aucun olivier ne bouche la vue
  const RAS = { x: foule.TETE + 48, z: foule.CZ }, o = new k.THREE.Vector3(), dir = new k.THREE.Vector3();
  { let mieux = -1; for (let z = foule.CZ - 80; z <= foule.CZ + 80; z += 4) { let libre = 1e9; for (let i = -4; i <= 4; i++) { const an = -Math.PI / 2 + i * 0.09; o.set(RAS.x, H(RAS.x, z) + 1.5, z); dir.set(Math.sin(an), 0, Math.cos(an)); libre = Math.min(libre, ctx.collisions.rayon(o, dir, 45)); } if (libre - Math.abs(z - foule.CZ) * 0.05 > mieux) { mieux = libre - Math.abs(z - foule.CZ) * 0.05; RAS.z = z; } } }

  const plans = [
    // 1. De dos, puis on glisse au-dessus d'eux vers l'horizon
    { d: 7, de: L(0.34, 2.3, -3.6), a: L(0.34, 2.4, -2.1), vise: L(0.34, 0.9, 12), vers: L(0.34, -4, 110), fov: 46, fovA: 40 },
    // 2. Longue focale : la tête de colonne sort de la poussière
    { d: 7, courbe: 'lin', de: [a.x - 12, a.y + 6, 34], a: [a.x - 18, a.y + 5, 30], vise: (v) => v.set(foule.tete - 10, H(foule.tete, foule.CZ) + 4, foule.CZ + 14), vers: (v) => v.set(foule.tete - 10, H(foule.tete, foule.CZ) + 6, foule.CZ - 6), fov: 13, fovA: 10.5, main: 0.03 },
    // 3. Au ras des lances
    { d: 6, courbe: 'lin', de: [RAS.x, H(RAS.x, RAS.z) + 1.4, RAS.z], a: [RAS.x, H(RAS.x, RAS.z) + 1.8, RAS.z - 2], vise: [RAS.x - 24, H(RAS.x - 24, RAS.z) + 2.9, RAS.z - 1], fov: 34, main: 0.06 },
    // 4. Vol au-dessus de la plaine couverte de cavaliers
    { d: 8.5, courbe: 'lin', de: [-330, 44, 150], par: [-420, 58, 110], a: [-520, 66, 60], vise: [-520, 8, 10], vers: [-820, 4, -40], fov: 52 },
    // 5. Leurs visages
    { d: 9.5, courbe: 'lin', de: L(0.8, 1.6, 2.25), a: L(0.76, 1.58, 2.1), vise: L(0.34, 1.4, 0.05), fov: 33, fovA: 32 },
    { d: 6.2, courbe: 'lin', de: L(0.95, 1.58, 1.55), a: L(0.8, 1.58, 1.42), vise: (v) => v.copy(YI).lerp(YR, 0.14).setY(YI.y - 0.08), fov: 31 },
    // 6. Rachid, les yeux brillants
    { d: 6.6, courbe: 'lin', de: L(1.05, 1.5, 1.6), a: L(1.0, 1.5, 1.52), vise: (v) => v.copy(YR).lerp(YI, 0.45).setY(YR.y - 0.03), fov: 27, fovA: 26 },
    // 7. Ce qu'il regarde
    { d: 5.6, de: L(0.34, 2.12, -4.1), a: L(0.34, 2.08, -3.5), vise: L(0.34, 0.5, 30), vers: [-420, 6, foule.CZ], fov: 31, fovA: 28 },
  ];
  const FIN = plans.reduce((x, p) => x + p.d, 0), M = await rencontre(ctx, k, FIN, { ibn, rachid, a, YI, YR, L }); plans.push(...M.plans);
  // Vue du rempart ou du ciel, la plaine se contente d'oliviers simples : végétation au niveau léger pendant la scène
  const q = ctx.qualite; let niveau = null;
  const leger = (oui) => { if (oui) { niveau = q.niveau; q.niveau = 0; } else if (niveau !== null) { if (q.niveau === 0) q.niveau = niveau; niveau = null; } };
  const deDos = (oui) => { ibn.recul = rachid.recul = oui ? 20 : 0; };
  deDos(true); k.a(27.5, () => { ibn.recul = 0; }); k.a(50.8, () => deDos(true));
  // Gros plans : ce qui est hors du cadre ne se dessine pas
  const campagne = [ctx.vegetation?.groupe, ctx.lieux?.groupe].filter(Boolean), voirCampagne = (oui) => { for (const g of campagne) g.visible = oui; };
  k.a(28.5, () => voirCampagne(false)); k.a(27.5, () => { rachid.recul = 0; });
  const sol = ctx.scene.getObjectByName('terrain'), voirSol = (oui) => { if (sol) sol.visible = oui; };          // derrière Rachid, le mur cache le sol
  k.a(44.25, () => voirSol(false));
  k.a(50.8, () => { voirCampagne(true); voirSol(true); });
  leger(true); k.a(13.6, () => foule.premierRang(true, RAS.z - 1)); k.a(20, () => foule.premierRang(false)); k.a(28.5, () => foule.montrer(false)); k.a(50.8, () => { foule.montrer(true); });
  const rendreVille = allegerVille(ctx);
  k.musique(0, 'tension', 2); k.son(0.5, 'tambours', { volume: 0.7 }); k.son(7, 'tambours', { volume: 1 }); k.son(14, 'tambours', { volume: 1 });
  for (let i = 0; i < 26; i++) k.a(14 + i * 0.23, () => ctx.son?.jouer('sabot', { sol: 'terre', volume: 0.9, hauteur: 0.8 + Math.random() * 0.3, pan: Math.random() - 0.5 }));
  k.son(21, 'tambours', { volume: 0.8 }); k.son(31, 'tambours', { volume: 0.4 });
  k.dire(29, 'ibn', 'Pas trois cent mille. Trente mille.', 3.2, ibn.h);
  k.dire(32.6, 'ibn', 'Et c’est assez pour prendre Tunis.', 3, ibn.h);
  k.dire(35.8, 'rachid', 'Tu avais raison, alors.', 2.2, rachid.h); k.a(35.6, () => rachid.h.regarder(YI));
  // Il compte encore ; Rachid l'écoute à peine, il est déjà en bas
  k.a(28.4, () => { ibn.main('D', [0.1, 1.22, 0.27], { coude: [0.8, -0.6, -0.1], tourne: [0, 1, 0], doigts: 0.5, vif: 20 }); ibn.vit('concentration', 1, horizon); rachid.corps({ avant: 0.14 }, 9); }); k.a(30.2, () => rachid.h.regarder(YI)); k.a(31.6, () => { rachid.vit('surprise', 0.5, horizon); });
  k.a(32.4, () => { ibn.main('D', null, { vif: 12 }); ibn.vit('inquietude', 0.8, horizon); }); k.a(34.4, () => ibn.corps({ epaules: -0.02, baisse: 0.06 }, 8)); k.a(36.6, () => { rachid.vit('tendresse', 0.7, YI); rachid.corps({ cote: -0.14, avant: 0 }, 18); }); k.a(37, () => ibn.choc({ cote: -0.6 }));
  k.a(37.6, () => { ibn.vit('accable', 0.7, 'mains'); ibn.corps({ avant: 0.08, baisse: 0.1 }, 9); }); k.a(39.4, () => ibn.h.regarder(YR)); k.a(41.4, () => { ibn.h.regarder(horizon); ibn.corps({ baisse: 0 }, 9); });
  // Il se penche vers les bannières ; Ibn le regarde, et il se reprend
  k.a(44.2, () => { rachid.vit('jubile', 0.7, horizon); rachid.corps({ avant: 0.26, cote: 0, baisse: -0.08 }, 8); }); k.a(45.7, () => ibn.vit('inquietude', 1, YR));
  k.a(47.2, () => ibn.corps({ cote: 0.07, tourne: -0.12, avant: 0.03 }, 40));
  k.a(47.5, () => { rachid.choc({ avant: -0.9, cote: -0.8 }); rachid.corps({ avant: 0.03, tourne: 0.16, baisse: 0 }, 30); }); k.a(48.1, () => rachid.vit('surprise', 0.5, YI)); k.a(48.9, () => rachid.vit('tendresse', 0.5, YI)); k.a(49.3, () => { ibn.vit('inquietude', 0.8, horizon); ibn.corps({ cote: 0.03, tourne: -0.05 }, 12); }); k.a(50, () => { rachid.vit('curiosite', 1, horizon); rachid.corps({ tourne: 0, avant: 0.1 }, 12); }); k.musique(37.6, 'emotion', 3);
  k.dire(38.6, 'ibn', 'Je leur ai dit de rester, Rachid. À tous.', 4, ibn.h);
  k.a(42.5, () => rachid.h.regarder(horizon)); k.a(44.4, () => ibn.h.regarder(YR));
  k.dire(44.4, 'rachid', 'Regarde-les.', 1.6, rachid.h);
  k.dire(46.2, 'rachid', 'Moi, je veux être de ce côté-là.', 4.2, rachid.h);
  k.son(51, 'tambours', { volume: 0.6 });
  // La mule : Rachid ne la verra pas. La lumière a baissé, l'armée est déjà sous les murs
  k.a(FIN - 0.05, () => { ctx.temps.reglerHeure(17.8); rachid.h.regarder(horizon); ibn.vit('curiosite', 0.6, horizon); ibn.corps({ avant: 0.1, baisse: 0 }); rachid.corps({ avant: 0.12, baisse: 0, cote: 0.04 }); }); k.a(FIN + 5.6, () => { ibn.recul = 0; });
  k.a(FIN + 6.45, () => { rachid.h.groupe.visible = false; }); k.a(FIN + 27.8, () => { rachid.h.groupe.visible = true; rachid.recul = 0; }); k.a(FIN + 34.2, () => foule.montrer(false));

  return {
    plans,
    maj(dt, t) { foule.maj(dt, Math.min(1, t / 60)); ibn.maj(dt); rachid.maj(dt); M.maj(dt, t); sansOmbre(); },
    sortir() { leger(false); voirCampagne(true); voirSol(true); M.liberer(); foule.liberer(); rendreVille(); ibn.retirer(); rachid.retirer(); rendre(); },
  };
}
