/** La route de Tunis à Fès, resserrée en une étape de trois à cinq minutes : assemblage de la région. */
import { alea } from '../../monde/batiments/outils.js';
import { creerFeu } from '../../monde/lieux.js';
import { creerDecors } from '../../monde/decors/pose.js';
import { creerDromadaire } from '../../personnages/dromadaire.js';
import { creerAne, creerChat, creerChevre, creerMouton, creerMule } from '../../personnages/animaux.js';
import { creerAtelier } from '../atelier.js';
import { creerBetail, creerGens } from '../foule.js';
import { LIEUX, ROUTE } from './relief.js';
import { caravanserail, FEU } from './caravanserail.js';
import { balcon, pontCoupe, tentes, vergers, vigie } from './reperes.js';
import { auBord, COUR, scenesDuBord } from './scenes.js';
import { creerRencontresRoute, MURMURES, POSTES } from './rencontres.js';

const PI = Math.PI;

export function creerRoute(ctx) {
  const A = creerAtelier(ctx, 'route'), H = A.H, exclure = (x, z, r) => ctx.vegetation.exclure?.(x, z, r);
  /** Sol local d'un lieu posé en (x, z), tourné de a. */
  const sol = (x, z, a, y) => { const c = Math.cos(a), s = Math.sin(a); return (u, w) => H(x + u * c + w * s, z - u * s + w * c) - y; };

  A.lieu('caravansérail', 0, 0, 36, (B) => caravanserail(B), { y: LIEUX.caravanserail.y, loin: 9e9, pres: 150, moyen: 20, chantier: { nx: 3, nz: 3 }, lumiere: 'centre' });
  exclure(0, -2, 31); exclure(0, 24, 14);
  { const p = auBord(1172, 1, 46), y = H(p.x, p.z); A.lieu('tentes', p.x, p.z, 30, (B) => tentes(B, alea(64), sol(p.x, p.z, p.a, y)), { angle: p.a, y, loin: 1500, lumiere: true }); exclure(p.x, p.z, 26);
    A.fumees.push({ x: p.x + Math.sin(p.a) * 9, y: y + 0.8, z: p.z + Math.cos(p.a) * 9, force: 0.9 }); feu(p.x + Math.sin(p.a) * 9, y + 0.1, p.z + Math.cos(p.a) * 9, 0.7); }
  { const p = auBord(962, -1, 8.5), y = H(auBord(1000).x, auBord(1000).z) + 3.1, a = Math.atan2(p.dx, p.dz); A.lieu('pont', p.x, p.z, 22, (B) => pontCoupe(B, alea(18), sol(p.x, p.z, a, y)), { angle: a, y, loin: 1400 }); exclure(p.x, p.z, 12); }
  { const p = auBord(-622, -1, 34), y = H(p.x, p.z); A.lieu('vigie', p.x, p.z, 16, (B) => vigie(B, alea(9), sol(p.x, p.z, p.a, y)), { angle: p.a, y, loin: 9e9, lumiere: true }); exclure(p.x, p.z, 12); }
  { const p = auBord(-1030, -1, 13), y = H(p.x, p.z); A.lieu('balcon', p.x, p.z, 10, (B) => balcon(B, alea(3), sol(p.x, p.z, p.a, y)), { angle: p.a, y, loin: 900 }); exclure(p.x, p.z, 6); }
  A.lieu('vergers', 0, 0, 2000, (B) => vergers(B, alea(51), H, ROUTE), { y: 0, loin: 9e9 });

  function feu(x, y, z, e) { const f = creerFeu(e); f.objet.position.set(x, y, z); A.animer({ objet: f.objet, maj: (t) => { f.maj(t); f.objet.position.set(x, y, z); } }, x, y, z, 0, 500); }
  feu(FEU.x, 126.07, FEU.z, 0.46); // sous la marmite : la flamme la lèche, elle ne la traverse pas
  A.fermer();

  const S = [...COUR.map((s) => ({ ...s, y: (s.y ?? 0) })), ...scenesDuBord()];
  const decors = creerDecors(S, { sol: H, collisions: ctx.collisions, graine: 1354, portees: [7, 38, 170], relief: 0.03 }); ctx.scene.add(decors.groupe);
  for (const s of S) exclure(s.x, s.z, 2.4);

  const troupeau = auBord(1128, -1, 15);
  const betail = creerBetail(ctx, [
    { bete: creerDromadaire({ graine: 7, charge: false, couche: true, detail: 2 }), x: 3.6, z: 4.8, angle: 2.4 }, { bete: creerDromadaire({ graine: 15, charge: true, couche: true, detail: 2 }), x: 7.2, z: 2.9, angle: -0.6 }, { bete: creerDromadaire({ graine: 22, charge: false, couche: true, detail: 1 }), x: -6.4, z: 5.4, angle: 1.2 },
    { bete: creerMule({ graine: 3 }), x: 11.7, z: -11, angle: PI / 2 }, { bete: creerMule({ graine: 8, couleur: '#5d4a3c' }), x: 11.7, z: -8.4, angle: PI / 2 + 0.1 }, { bete: creerAne({ graine: 5, charge: false }), x: 9, z: 23, angle: 2.2 }, { bete: creerChat({ graine: 6 }), x: -13, z: -6.6, angle: 1 },
    { bete: creerDromadaire({ graine: 31, charge: true, detail: 1 }), x: 16.4, z: 24.6, angle: -2 },
    ...Array.from({ length: 13 }, (_, i) => ({ bete: (i % 3 ? creerMouton : creerChevre)({ graine: 60 + i * 7 }), x: troupeau.x + Math.sin(i * 2.4) * (5 + i * 1.25), z: troupeau.z + Math.cos(i * 2.4) * (4 + i * 0.85) + 6, angle: i * 1.9 })),
  ]);
  const berger = auBord(1136, -1, 11), gens = creerGens(ctx, { graine: 27, postes: [
    ...POSTES, { x: berger.x, z: berger.z, angle: berger.a, habit: 18, geste: 'baton', nom: 'Un berger', toujours: true },
    { ...decale(auBord(1172, 1, 35), 1.4), habit: 13, siege: true, cause: true, nom: 'Une femme des tentes', toujours: true }, { ...decale(auBord(1172, 1, 35), -1.6), habit: 16, siege: true, cause: true, nom: 'Un enfant des tentes', toujours: true },
    { ...decale(auBord(-1250, -1, 11), 1.2), habit: 12, geste: 'prendre', nom: 'Une cueilleuse', plages: [[6, 18.5]] }, { ...decale(auBord(-1322, 1, 14), 0), habit: 26, geste: 'faucher', nom: 'Un jardinier', plages: [[6, 18.5]] },
  ] });
  function decale(p, k) { return { x: p.x + p.dx * k, z: p.z + p.dz * k, angle: p.a }; }

  const R = creerRencontresRoute(ctx, betail);
  return {
    groupe: A.groupe, arbres: A.arbres, statistiques: A.statistiques, gens, rencontres: R, decors,
    balade: { gens, murmures: MURMURES, titre: 'La route de Fès', sous: 'Vingt-sept jours, un gué, et quelqu’un qui a perdu sa chamelle', arrivee: (m) => R.commencer(m), maj: (m, dt) => R.maj(m, dt) },
    maj(dt) { A.maj(dt); decors.maj(ctx.camera.position); gens.maj(dt); betail.maj(dt); },
  };
}
