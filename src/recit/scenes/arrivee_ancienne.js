/** Mission 2, retournement : du rempart ouest, Abd al-Rahman et Rachid voient l'armée arriver. */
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
  const a = m.ancres.ancre('rempart_ouest'), r = m.ancres.ancre('rempart_rachid'), L = repere(a);
  ctx.temps.reglerHeure(17.55); ctx.temps.vitesse = 0;
  const rendre = doubler(ctx, ['ibn', 'rachid'], k), foule = await creerArmee(ctx).catch((e) => { rendre(); throw e; });
  const ibn = comedien(ctx.scene, { tenue: 'etudiant', graine: 1332 }, a), rachid = comedien(ctx.scene, { tenue: 'gamin', graine: 7 }, r);
  // Les boucles de Rachid comptent plus de triangles que toute la tête de colonne : elles se passent d'ombre
  const couperOmbre = (o) => { if (o.customDepthMaterial || o.material?.name === 'peau-gros-plan') o.castShadow = false; };
  const sansOmbre = () => { rachid.h.groupe.traverse(couperOmbre); ibn.h.groupe.traverse(couperOmbre); };         // à chaque image : le gros plan monte ses pièces en cours de route
  const loin = [-420, 24, foule.CZ], YI = ibn.yeux().clone(), YR = rachid.yeux().clone(), H = (x, z) => Math.max(0, ctx.terrain.hauteur(x, z));
  const horizon = new k.THREE.Vector3(...loin);
  ibn.h.regarder(horizon); rachid.h.regarder(horizon); rachid.h.humeur('joie');
  // Au ras du sol, on cherche la place d'où aucun olivier ne bouche la vue
  const RAS = { x: foule.TETE + 48, z: foule.CZ }, o = new k.THREE.Vector3(), dir = new k.THREE.Vector3();
  { let mieux = -1; for (let z = foule.CZ - 80; z <= foule.CZ + 80; z += 4) { let libre = 1e9; for (let i = -4; i <= 4; i++) { const an = -Math.PI / 2 + i * 0.09; o.set(RAS.x, H(RAS.x, z) + 1.5, z); dir.set(Math.sin(an), 0, Math.cos(an)); libre = Math.min(libre, ctx.collisions.rayon(o, dir, 45)); } if (libre - Math.abs(z - foule.CZ) * 0.05 > mieux) { mieux = libre - Math.abs(z - foule.CZ) * 0.05; RAS.z = z; } } }

  const plans = [
    // 1. De dos, puis on glisse au-dessus d'eux vers l'horizon
    { d: 7, de: L(1.2, 2.5, -4.4), a: L(1.2, 2.55, -2.5), vise: L(1.2, 0.9, 12), vers: L(1.2, -4, 110), fov: 46, fovA: 40 },
    // 2. Longue focale : la tête de colonne sort de la poussière
    { d: 7, courbe: 'lin', de: [a.x - 12, a.y + 6, 34], a: [a.x - 18, a.y + 5, 30], vise: (v) => v.set(foule.tete - 10, H(foule.tete, foule.CZ) + 4, foule.CZ + 14), vers: (v) => v.set(foule.tete - 10, H(foule.tete, foule.CZ) + 6, foule.CZ - 6), fov: 13, fovA: 10.5, main: 0.03 },
    // 3. Au ras des lances
    { d: 6, courbe: 'lin', de: [RAS.x, H(RAS.x, RAS.z) + 1.4, RAS.z], a: [RAS.x, H(RAS.x, RAS.z) + 1.8, RAS.z - 2], vise: [RAS.x - 24, H(RAS.x - 24, RAS.z) + 2.9, RAS.z - 1], fov: 34, main: 0.06 },
    // 4. Vol au-dessus de la plaine couverte de cavaliers
    { d: 8.5, courbe: 'lin', de: [-330, 44, 150], par: [-420, 58, 110], a: [-520, 66, 60], vise: [-520, 8, 10], vers: [-820, 4, -40], fov: 52 },
    // 5. Leurs visages
    { d: 9.5, courbe: 'lin', de: L(-1.5, 1.6, 0.5), a: L(-1.3, 1.6, 0.5), vise: L(1.35, 1.42, -0.15), fov: 45, fovA: 42 },
    { d: 6.2, courbe: 'lin', de: L(0.95, 1.58, 1.55), a: L(0.8, 1.58, 1.42), vise: (v) => v.copy(YI).setY(YI.y - 0.06), fov: 31 },
    // 6. Rachid, les yeux brillants
    { d: 6.6, courbe: 'lin', de: L(1.35, 1.5, 0.95), a: L(1.5, 1.5, 0.95), vise: (v) => v.copy(YR).setY(YR.y - 0.05), fov: 32, fovA: 29 },
    // 7. Ce qu'il regarde
    { d: 5.6, de: L(1.7, 1.95, -1.6), a: L(1.75, 1.9, -1.1), vise: L(2, 0.6, 30), vers: loin, fov: 42, fovA: 30 },
  ];
  const FIN = plans.reduce((x, p) => x + p.d, 0), M = await rencontre(ctx, k, FIN, { ibn, rachid, a, YI, YR, L }); plans.push(...M.plans);
  // Vue du rempart ou du ciel, la plaine se contente d'oliviers simples : végétation au niveau léger pendant la scène
  const q = ctx.qualite; let niveau = null;
  const leger = (oui) => { if (oui) { niveau = q.niveau; q.niveau = 0; } else if (niveau !== null) { if (q.niveau === 0) q.niveau = niveau; niveau = null; } };
  const deDos = (oui) => { ibn.recul = rachid.recul = oui ? 20 : 0; };
  deDos(true); k.a(27.5, () => { ibn.recul = 0; }); k.a(50.8, () => deDos(true));
  // Gros plans : ce qui est hors du cadre ne se dessine pas
  const campagne = [ctx.vegetation?.groupe, ctx.lieux?.groupe].filter(Boolean), voirCampagne = (oui) => { for (const g of campagne) g.visible = oui; };
  k.a(28.5, () => voirCampagne(false)); k.a(38.05, () => { rachid.h.groupe.visible = false; });
  k.a(43.2, () => { rachid.h.groupe.visible = true; }); k.a(44.15, () => { rachid.recul = 0; });              // une seconde d’avance : sa pose est installée à la coupe
  const sol = ctx.scene.getObjectByName('terrain'), voirSol = (oui) => { if (sol) sol.visible = oui; };          // derrière Rachid, le mur cache le sol
  k.a(44.25, () => { ibn.h.groupe.visible = false; voirSol(false); });
  k.a(50.8, () => { ibn.h.groupe.visible = true; voirCampagne(true); voirSol(true); });
  leger(true); k.a(13.6, () => foule.premierRang(true, RAS.z - 1)); k.a(20, () => foule.premierRang(false)); k.a(28.5, () => foule.montrer(false)); k.a(50.8, () => { foule.montrer(true); });
  const rendreVille = allegerVille(ctx);
  k.musique(0, 'tension', 2); k.son(0.5, 'tambours', { volume: 0.7 }); k.son(7, 'tambours', { volume: 1 }); k.son(14, 'tambours', { volume: 1 });
  for (let i = 0; i < 26; i++) k.a(14 + i * 0.23, () => ctx.son?.jouer('sabot', { sol: 'terre', volume: 0.9, hauteur: 0.8 + Math.random() * 0.3, pan: Math.random() - 0.5 }));
  k.son(21, 'tambours', { volume: 0.8 }); k.son(31, 'tambours', { volume: 0.4 });
  k.dire(29, 'ibn', 'Pas trois cent mille. Trente mille.', 3.2, ibn.h);
  k.dire(32.6, 'ibn', 'Et c’est assez pour prendre Tunis.', 3, ibn.h);
  k.dire(35.8, 'rachid', 'Tu avais raison, alors.', 2.2, rachid.h); k.a(35.6, () => rachid.h.regarder(YI));
  k.a(37.6, () => { ibn.h.humeur('triste'); }); k.musique(37.6, 'emotion', 3);
  k.dire(38.6, 'ibn', 'Je leur ai dit de rester, Rachid. À tous.', 4, ibn.h);
  k.a(42.5, () => rachid.h.regarder(horizon)); k.a(44.4, () => ibn.h.regarder(YR));
  k.dire(44.4, 'rachid', 'Regarde-les.', 1.6, rachid.h);
  k.dire(46.2, 'rachid', 'Moi, je veux être de ce côté-là.', 4.2, rachid.h);
  k.son(51, 'tambours', { volume: 0.6 });
  // La mule : Rachid ne la verra pas. La lumière a baissé, l'armée est déjà sous les murs
  k.a(FIN - 0.05, () => { ctx.temps.reglerHeure(17.8); rachid.h.regarder(horizon); ibn.h.humeur(null); }); k.a(FIN + 5.6, () => { ibn.recul = 0; });
  k.a(FIN + 6.45, () => { rachid.h.groupe.visible = false; }); k.a(FIN + 27.8, () => { rachid.h.groupe.visible = true; rachid.recul = 0; }); k.a(FIN + 34.2, () => foule.montrer(false));

  return {
    plans,
    maj(dt, t) { foule.maj(dt, Math.min(1, t / 60)); ibn.maj(dt); rachid.maj(dt); M.maj(dt, t); sansOmbre(); },
    sortir() { leger(false); voirCampagne(true); voirSol(true); M.liberer(); foule.liberer(); rendreVille(); ibn.retirer(); rachid.retirer(); rendre(); },
  };
}
