/** Fès, 1354 : assemblage de la région. Le plan est dans plan.js, le relief dans relief.js ; ici on bâtit, on remplit, on anime. */
import { Group } from 'three';
import { alea } from '../../monde/batiments/outils.js';
import { creerFeu } from '../../monde/lieux.js';
import { creerDecors } from '../../monde/decors/pose.js';
import { creerDromadaire } from '../../personnages/dromadaire.js';
import { creerAne, creerChat, creerChevre, creerMouton, creerMule } from '../../personnages/animaux.js';
import { creerAtelier } from '../atelier.js';
import { creerBetail, creerGens } from '../foule.js';
import { ENCEINTE, FES_JDID, PORTES, dedans } from './plan.js';
import { OUED, TERRASSES } from './relief.js';
import { implanter, maison, rues } from './maisons.js';
import { creerEaux, ponts, seuilsDesPonts } from './eaux.js';
import { anesQuiBoivent, berges } from './berges.js';
import { placeCaravanes } from './place.js';
import { creerPavage } from './pavage.js';
import { doubleEnceinte, remparts } from './remparts.js';
import { qarawiyyin } from './qarawiyyin.js';
import { bouInania } from './chantier_inania.js';
import { PORTES_JDID, fesJdid, fondouk, petiteMosquee } from './monuments.js';
import * as VUES from './vues_rues.js';
import { bord, cedresCaches, couvert, scenes, tanneries, teinturiers, treille } from './metiers.js';
import { CEDRES, creerRencontresFes, MURMURES, postes } from './gens.js';

const eau = (x, z) => OUED.pres(x, z).d;

export function creerFes(ctx) {
  const A = creerAtelier(ctx, 'fes'), H = A.H, exclure = (x, z, r) => ctx.vegetation.exclure?.(x, z, r), T = Object.fromEntries(TERRASSES.map((t) => [t.id, t]));
  const L = implanter(H, eau), r = alea(1354), solidesSol = []; seuilsDesPonts(L, ponts(H));
  for (const l of [ENCEINTE, FES_JDID.contour]) l.forEach((a, i) => { const b = l[(i + 1) % l.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 9; for (let k = 0; k < n; k++) exclure(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 9); });
  for (const p of [...PORTES, ...PORTES_JDID]) exclure(p.x, p.z, 17); exclure(T.boujloud.x, T.boujloud.z, 30);
  for (const [l, x0, x1, z0, z1] of [[ENCEINTE, -232, 214, -186, 172], [FES_JDID.contour, -694, -486, -128, 112]]) for (let x = x0; x <= x1; x += 12) for (let z = z0; z <= z1; z += 12) if (dedans(l, x, z)) exclure(x, z, 9); // ni herbe ni buisson dans les rues
  A.groupe.add(creerPavage(H, eau, ctx.renderer, ponts(H)));

  // La vieille ville d'un seul tenant : quartiers fusionnés, trois niveaux de détail
  const medina = A.lieu('medina', -10, -7, 236, (B) => {
    for (const m of L) maison(B, m, r);
    B.enMatiere('pierre_lisse'); berges(B, H, ponts(H));
    remparts(B, H, ENCEINTE, PORTES, eau); B.enMatiere('chaux'); teinturiers(B, H, r); couvert(B, H, 'attarine', r); couvert(B, H, 'ceinture_o', r, { trous: 0.45 });
    cedresCaches(B, H, CEDRES, r); treille(B, H, -54, 20, 0.05, 6, 4.6, r); treille(B, H, 118, 27, 1.5, 5, 3.6, r);
  }, { monde: true, y: 20, loin: 9e9, moyen: 12, pres: 40, paquets: 2, chantier: { x0: -262, z0: -200, lx: 490, lz: 384, nx: 6, nz: 10, tranches: 5, base: 20, series: true }, lumiere: 'centre' });
  const bati = (id, R, f, o = {}) => { const t = T[id]; A.lieu(id, t.x, t.z, R, f, { y: t.y, loin: 9e9, moyen: 12, pres: 45, chantier: { nx: 3, nz: 3 }, ...o }); };
  bati('qarawiyyin', 40, (B) => qarawiyyin(B, alea(859))); bati('bou_inania', 20, (B) => bouInania(B, alea(1350)), { chantier: { nx: 3, nz: 3, tranches: 2 } }); bati('tanneries', 18, (B) => tanneries(B, alea(44)), { chantier: { nx: 2, nz: 1 } }); bati('fondouk', 17, (B) => fondouk(B, alea(7)), { chantier: { nx: 3, nz: 3, tranches: 2 } });
  bati('andalous', 20, (B) => petiteMosquee(B, 30, 24, alea(860), { h: 19, coin: 1, porte: 3 }), { chantier: { nx: 2, nz: 1 } });
  for (const t of TERRASSES) if (t.quartier) bati(t.id, 10, (B) => petiteMosquee(B, t.l, t.p, alea(t.x + 900), { h: t.quartier, coin: t.coin, porte: t.porte }), { chantier: {} });
  A.lieu('fes jdid', FES_JDID.x, FES_JDID.z, 160, (B) => { doubleEnceinte(B, H, FES_JDID.contour, PORTES_JDID); B.enMatiere('chaux'); fesJdid(A, B, H); }, { monde: true, y: FES_JDID.y, loin: 9e9, pres: 130, chantier: { nx: 3, nz: 4, tranches: 2, base: FES_JDID.y } });
  A.lieu('place', -266, 14, 38, (B) => { B.enMatiere('chaux'); placeCaravanes(B, H); }, { monde: true, y: 65, loin: 700, moyen: 24, pres: 90, chantier: { nx: 1, nz: 1 } });
  // Le feu des chameliers : il prend au coucher du soleil, et les histoires avec lui
  const camp = { x: -276, z: 22, y: H(-276, 22) + 0.04 }, flamme = creerFeu(0.75), porteFeu = new Group(); porteFeu.add(flamme.objet);
  A.animer({ objet: porteFeu, maj(t) { const h = ctx.temps.heure; if (flamme.objet.visible = h > 17.6 || h < 5.6) flamme.maj(t); } }, camp.x, camp.y, camp.z, 0, 420); A.fumees.push({ x: camp.x, y: camp.y + 0.9, z: camp.z, force: 0.6 });
  const eaux = creerEaux(A);
  for (const p of eaux.ponts) exclure(p.x, p.z, 9); for (const m of eaux.moulins) exclure(m.x, m.z, 8);
  // Fumées : fours, hammams, quelques toits ; jamais au même moment de la même façon
  for (let i = 0; i < 26; i++) { const m = L[(i * 71 + 13) % L.length]; A.fumees.push({ x: m.x + 0.8, y: m.porte + m.h + 0.6, z: m.z, force: 0.5 + r() * 0.6 }); }

  // Le sol en pente entre dans la carte de lumière : des dalles sous chaque quartier
  const C = medina.B.solides; for (let x = -235; x < 215; x += 7) for (let z = -160; z < 146; z += 7) { const y = Math.min(H(x - 3, z - 3), H(x + 3, z + 3), H(x - 3, z + 3), H(x + 3, z - 3)) - 0.5; C.push({ x, y: y - 30, z, lx: 7, ly: 30, lz: 7, rotY: 0, marchable: false }); }
  A.fermer({ x: -28, y: 31, z: -6, R: 235, haut: 2.6 }); A.masquer(VUES);
  for (const { forme } of A.arbres.scans ?? []) if (forme.nom === 'pistachier') { forme.ombre = 44; forme.regler(1); } // l'oranger d'un patio, deux rues plus loin : personne ne voit son ombre

  const S = scenes(), decors = creerDecors(S, { sol: H, collisions: ctx.collisions, graine: 1354, portees: [6, 26, 90], relief: 0.03 }); ctx.scene.add(decors.groupe);
  const pres = (id, s, c, d, plus = 0) => { const p = bord(id, s, c, d); return { x: p.x, z: p.z, angle: p.a + plus }; }, plein = Math.PI / 2;
  const betail = creerBetail(ctx, [
    { bete: creerDromadaire({ graine: 9, charge: true, detail: 1 }), x: -276, z: 6, angle: 1.9 }, { bete: creerDromadaire({ graine: 17, charge: false, couche: true, detail: 1 }), x: -272, z: 13, angle: 0.7 }, { bete: creerDromadaire({ graine: 26, charge: true, couche: true, detail: 1 }), x: -266, z: 19, angle: 2.6 },
    { bete: creerDromadaire({ graine: 31, charge: false, detail: 1 }), x: -271.4, z: 17.6, angle: -0.6 }, { bete: creerDromadaire({ graine: 38, charge: true, couche: true, detail: 1 }), x: -277, z: 14.4, angle: 2.2 }, { bete: creerMule({ graine: 52 }), x: -257, z: 25.8, angle: 3.3 }, { bete: creerAne({ graine: 57, charge: true }), x: -251, z: 39.4, angle: 3.0 },
    { bete: creerMule({ graine: 4 }), ...pres('talaa_kebira', 30, 1, 0.9, plein) }, { bete: creerAne({ graine: 12, charge: true }), ...pres('talaa_kebira', 104, -1, 0.9, -plein) }, { bete: creerAne({ graine: 21, charge: true }), ...pres('andalous', 40, 1, 0.9, plein) }, { bete: creerMule({ graine: 33, couleur: '#5d4a3c' }), ...pres('jdid', 70, -1, 0.9, plein) }, { bete: creerAne({ graine: 41, charge: false }), ...pres('teinturiers', 52, 1, 1, plein) },
    ...anesQuiBoivent(H).map((p, i) => ({ bete: (i === 1 ? creerMule : creerAne)({ graine: 143 + i * 7, charge: i === 2 }), x: p.x, z: p.z, angle: p.angle + (i - 1) * 0.16 })),
    ...[['attarine', 60, 1], ['seffarine', 6, -1], ['quai_n', 68, 1], ['guissa', 60, 1], ['nord', 80, 1], ['rive_est', 40, -1], ['talaa_seghira', 90, -1]].map(([id, s, c], i) => ({ bete: creerChat({ graine: 70 + i * 3 }), ...pres(id, s, c, 0.5) })),
    ...Array.from({ length: 11 }, (_, i) => ({ bete: (i % 4 ? creerMouton : creerChevre)({ graine: 90 + i * 5 }), x: -106 + Math.sin(i * 2.4) * (4 + i), z: -330 + Math.cos(i * 2.4) * (4 + i * 0.8), angle: i * 1.7 })),
  ]);
  const gens = creerGens(ctx, { rues: rues.map((u) => u.p), passants: 96, postes: postes(H), graine: 1354, portee: 240, feux: [{ x: camp.x, y: camp.y + 0.92, z: camp.z, force: 2.4 }] }), R = creerRencontresFes(ctx);
  return {
    groupe: A.groupe, atelier: A, arbres: A.arbres, statistiques: { ...A.statistiques, maisons: L.length }, gens, decors, eaux,
    balade: { gens, murmures: MURMURES, titre: 'Fès', sous: 'Écoute l’eau, et descends', arrivee: (m) => R.commencer(m), maj: (m, dt) => R.maj(m, dt) },
    maj(dt) { A.maj(dt); eaux.maj(dt); decors.maj(ctx.camera.position); gens.maj(dt); betail.maj(dt); },
  };
}
