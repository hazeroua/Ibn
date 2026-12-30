// Tous les lieux hors de Tunis. Chaque lieu a son chantier : gros œuvre visible de loin, détails masqués à distance.
import * as THREE from 'three';
import { Maille, alea } from './batiments/outils.js';
import { creerPierresSeches } from './decors/pierres_seches.js';
import { Chantier, creerFumees, lesMatieres, nuit, reglerDetail } from './batiments/chantier.js';
import { Plantation } from './batiments/arbres.js';
import { declarerLieu } from './clarte.js';
import { AQUEDUC, aqueduc, carthage } from './batiments/antique.js';
import { chevre, dessinBarque, marabout, mobile, muret, pistes, pressoir, puits, rive, village } from './batiments/campagne.js';
import { cairn, campement, jardinsOasis, ksar, salines } from './batiments/steppe.js';
import { creerBivouacAbandonne } from './decors/bivouac_abandonne.js';
import { creerFeux } from '../coeur/rendu/flammes.js';
import { creerLumiereFeu } from '../coeur/rendu/feu_lumiere.js';
import { creerCampagneVive } from './decors/campagne_vive.js';
import { LIEUX as LIEUX_RELIEF, PISTES as PISTES_RELIEF } from '../coeur/relief.js';

const PI = Math.PI;
/**
 * Points utiles au récit. Les hauteurs `y` sont fixées par `creerLieux` (sol réel).
 * `observation[id]` : où se placer et vers où regarder pour l'observation de chaque lieu.
 */
export const ANCRES_LIEUX = {
  gardienne_puits: { x: -416.6, y: 0, z: 643.4, angle: PI }, chef_nomades: { x: 640, y: 0, z: 941.2, angle: 0 },
  berger: { x: -285, y: 0, z: 262, angle: 0.6 }, pecheur_lac: { x: 428, y: 0, z: 52, angle: PI / 2 },
  centre_foyers: { x: -980, y: 0, z: 724, angle: 0 }, foyers: [], dromadaires: [], noria: { x: -186, y: 0, z: -632, angle: 2.4 },
  pressoir: { x: -350, y: 0, z: 346, angle: PI }, sommet: { x: -1000, y: 0, z: 1544.2, angle: PI }, ksar_tour: { x: 1212, y: 0, z: 1240, angle: 0 },
  caravane: [],
  observation: {
    carthage: { x: 1113, y: 0, z: -738, angle: 0.95 }, sebkha: { x: -560, y: 0, z: -400, angle: -2.2 }, oliveraie: { x: -350, y: 0, z: 346, angle: PI }, village: { x: -186, y: 0, z: -632, angle: 2.4 },
    puits: { x: -424, y: 0, z: 643, angle: 0.8 }, aqueduc: { x: 0, y: 0, z: 0, angle: 0 }, montagne: { x: -1000, y: 0, z: 1544.2, angle: PI }, campement_armee: { x: -980, y: 0, z: 724, angle: 0 },
    marabout: { x: 360.7, y: 0, z: 469.5, angle: PI - 0.9 }, nomades: { x: 644.5, y: 0, z: 947, angle: -2.5 }, oasis: { x: 1158, y: 0, z: 1290, angle: 1.9 }, lac: { x: 428, y: 0, z: 52, angle: PI / 2 },
  },
};
/** Le marabout se tient au bord de la piste de l'oasis, façade tournée vers elle : la caravane passe devant, pas à travers. */
const MARABOUT = { x: 373.7, z: 459.2, angle: -0.9 };
/** Disques où la végétation ne doit pas pousser (transmis à ctx.vegetation.exclure si elle existe déjà). */
export const EXCLUSIONS = [
  { x: 1232, z: 1262, r: 33 }, { x: -420, z: 647, r: 16 }, { x: 373.7, z: 459.2, r: 20 }, { x: -350, z: 332, r: 24 }, { x: 416, z: 52, r: 16 }, { x: -285, z: 262, r: 9 }, { x: -555, z: -395, r: 20 },
  { x: 1146, z: 1270, r: 8 }, { x: 1150, z: 1302, r: 8 }, { x: 1186, z: 1240, r: 8 }, { x: 1184, z: 1320, r: 8 },
  ...Array.from({ length: 105 }, (_, i) => ({ x: AQUEDUC.x0 + (AQUEDUC.x1 - AQUEDUC.x0) * (i / 104), z: AQUEDUC.z0 + (AQUEDUC.z1 - AQUEDUC.z0) * (i / 104), r: 9 })),
];

/**
 * @param {object} ctx contexte commun
 * @returns {{groupe, ANCRES_LIEUX, maj(dt:number):void, statistiques:object}}
 */
export function creerLieux(ctx) {
  const H = (x, z) => ctx.terrain.hauteur(x, z), LIEUX = ctx.terrain.LIEUX ?? LIEUX_RELIEF, PISTES = ctx.terrain.PISTES ?? PISTES_RELIEF;
  const groupe = new THREE.Group(); groupe.name = 'lieux'; ctx.scene?.add(groupe);
  const lieux = [], animes = [], fumees = [], arbres = new Plantation(); let triangles = 0, appels = 0, foyersN = 0;
  const distPiste = (x, z) => { let m = 1e9; for (const p of PISTES) for (const q of p.points) { const d = Math.hypot(q.x - x, q.z - z) - p.largeur; if (d < m) m = d; } return m; };

  /** Ouvre un chantier centré en (x, z), le construit dans un repère posé au sol, puis le fusionne. */
  function lieu(nom, x, z, R, construire, { angle = 0, loin = 2600, pres = 130, cache = Infinity, chantier = {}, lumiere = false, y = H(x, z) } = {}) {
    const B = new Chantier({ x0: x - R, z0: z - R, lx: 2 * R, lz: 2 * R, base: y, collisions: ctx.collisions, plantation: arbres, ...chantier });
    B.ici(x, z).pose(x, y, z, angle);
    const retour = construire(B, y);
    B.fin();
    const f = B.finaliser(nom, 99); groupe.add(f.groupe); triangles += f.triangles; appels += f.appels;
    if (lumiere) declarerLieu({ x, y, z, R, solides: B.solides, lampes: B.lampes });
    lieux.push({ x, z, R, loin, pres, cache, groupe: f.groupe, morceaux: f.morceaux });
    return { B, retour, y, objet: f.groupe };
  }
  /** Place un objet mobile du repère local d'un lieu dans le monde. */
  function animer(l, x, z, angle, mecanisme, portee = 500) {
    mecanisme.objet.position.set(x, l.y, z); mecanisme.objet.rotation.y = angle; l.objet.add(mecanisme.objet);
    mecanisme.objet.traverse(o => { if (o.isMesh) { triangles += o.geometry.attributes.position.count / 3; appels++; } });
    animes.push({ x, z, portee, objet: mecanisme.objet, maj: mecanisme.maj });
  }

  // Aqueduc : six tronçons
  let obsAqueduc = null;
  { const cx = (AQUEDUC.x0 + AQUEDUC.x1) / 2, cz = (AQUEDUC.z0 + AQUEDUC.z1) / 2;
    const B = new Chantier({ x0: AQUEDUC.x1 - 10, z0: AQUEDUC.z0 - 10, lx: 680, lz: 1210, nx: 1, nz: 14, collisions: ctx.collisions });
    obsAqueduc = aqueduc(B, H, PISTES, alea(130)).obs;
    const f = B.finaliser('aqueduc', 99); groupe.add(f.groupe); triangles += f.triangles; appels += f.appels; lieux.push({ x: cx, z: cz, R: 700, loin: 9e9, pres: 160, cache: Infinity, groupe: f.groupe, morceaux: f.morceaux }); }

  const L = LIEUX, CLOS = [[-34, -26, 30, -26], [-34, -26, -34, 30], [-34, 30, -8, 34], [16, 34, 30, 30]];
  lieu('carthage', L.carthage.x, L.carthage.z, 100, B => carthage(B, alea(146)), { lumiere: true, loin: 9e9, chantier: { nx: 2, nz: 2 } });

  const vil = lieu('village', L.village.x, L.village.z, 85, (B, y) => village(B, alea(77), y, L.village.x, L.village.z, distPiste), { lumiere: true });
  animer(vil, L.village.x, L.village.z, 0, vil.retour);
  fumees.push({ x: L.village.x + 30, y: vil.y + 5, z: L.village.z - 42, force: 0.8 }, { x: L.village.x - 48, y: vil.y + 5, z: L.village.z + 2, force: 0.7 });

  const vp = lieu('puits', L.puits.x, L.puits.z + 7, 24, B => puits(B, alea(400)), { lumiere: true });
  animer(vp, L.puits.x, L.puits.z + 7, 0, vp.retour);

  { const { x, z, angle } = MARABOUT, c = Math.cos(angle), s = Math.sin(angle); lieu('marabout', x, z, 20, (B, y) => marabout(B, alea(33), (u, w) => Math.min(0, H(x + c * u + s * w, z - s * u + c * w) - y)), { lumiere: true, loin: 9e9, angle }); }
  lieu('oliveraie', L.oliveraie.x, L.oliveraie.z, 40, (B, y) => {
    const r = alea(29), G = (x, z) => H(L.oliveraie.x + x, L.oliveraie.z + z) - y; pressoir(B, r);
    for (const [a, b, c, d] of CLOS) muret(B, G, a, b, c, d, 0.9, r);
  });
  const seches = creerPierresSeches(ctx, { puits: { x: L.puits.x, z: L.puits.z + 7 }, clos: CLOS.map(([a, b, c, d]) => [L.oliveraie.x + a, L.oliveraie.z + b, L.oliveraie.x + c, L.oliveraie.z + d]) }); groupe.add(seches.groupe);
  const nom = lieu('nomades', L.nomades.x, L.nomades.z, 70, B => campement(B, alea(64), (x, z, R) => distPiste(L.nomades.x + x, L.nomades.z + z) > R), { lumiere: true, loin: 1800 });
  const biv = creerBivouacAbandonne(ctx, L.campement_armee); groupe.add(biv.groupe);
  foyersN = biv.foyers.length;
  lieu('ksar', 1232, 1262, 34, B => ksar(B, alea(88)), { lumiere: true, angle: 0.5, loin: 9e9 });
  lieu('jardins', L.oasis.x, L.oasis.z, 50, (B, y) => jardinsOasis(B, (x, z) => H(L.oasis.x + x, L.oasis.z + z), y, L.oasis.source?.r ?? 15, alea(12)), { loin: 700 });
  lieu('sebkha', -555, -395, 20, (B, y) => salines(B, (x, z) => H(-555 + x, -395 + z) - y, alea(9)), { loin: 900 });
  lieu('sommet', L.montagne.x, L.montagne.z, 8, B => cairn(B, alea(5)), { loin: 9e9 });
  lieu('berger', -285, 262, 14, (B, y) => { const r = alea(21); for (let i = 0; i < 13; i++) { const x = r.entre(-10, 10), z = r.entre(-9, 11); if (Math.hypot(x, z) > 2) chevre(B, x, H(-285 + x, 262 + z) - y, z, r() * 6, r); } }, { loin: 400 });
  lieu('pistes', 0, 0, 2000, B => pistes(B, H, PISTES, alea(71)), { loin: 9e9, cache: 420, y: 0, chantier: { nx: 9, nz: 9 } });

  // Rive du lac : on cherche le trait d'eau, puis des barques qui dansent
  let xr = 400; const zr = 52; while (xr < 480 && H(xr, zr) > 0.3) xr += 0.5;
  lieu('lac', xr, zr, 24, B => rive(B, alea(17)), { y: 0, loin: 900 });
  const barques = creerBarques([[xr + 9, zr - 3, 1.5], [xr + 15, zr + 3.2, 1.7], [xr + 48, zr - 34, 0.6], [xr + 70, zr + 46, 2.4], [xr + 120, zr + 12, 0.2], [xr + 160, zr - 60, 1.1]]);
  groupe.add(barques.objet); triangles += barques.triangles; appels++;

  // Feu des nomades
  const pf = L.nomades, feu = creerFeu(1, -0.2); feu.objet.position.set(pf.x + nom.retour.feu.x, nom.y + 0.2, pf.z + nom.retour.feu.z); groupe.add(feu.objet); animes.push({ x: pf.x, z: pf.z, portee: 700, objet: feu.objet, maj: feu.maj }); appels++;
  const lumiereFeu = creerLumiereFeu(ctx, [{ x: feu.objet.position.x, y: feu.objet.position.y + 0.75, z: feu.objet.position.z }]);
  fumees.push({ x: pf.x, y: nom.y + 0.9, z: pf.z + 4, force: 1.1 });
  const vive = creerCampagneVive(ctx, { PISTES }); groupe.add(vive.groupe); // champs, séguia, roue à eau, fours : le long des pistes
  const volutes = creerFumees(fumees); groupe.add(volutes, arbres.finaliser().groupe); appels += 1 + arbres.groupe.children.length;

  // Ancres : hauteurs réelles et listes
  const A = ANCRES_LIEUX, O = A.observation, poser = p => { p.y = ctx.collisions?.sol?.(p.x, H(p.x, p.z) + 0.6, p.z) || H(p.x, p.z); };
  Object.assign(O.aqueduc, obsAqueduc); A.pecheur_lac.x = O.lac.x = xr + 2.4; A.pecheur_lac.z = O.lac.z = zr;
  for (const v of Object.values(A)) if (typeof v.x === 'number') poser(v);
  for (const v of Object.values(O)) poser(v);
  A.foyers = biv.foyers; Object.assign(A, biv.ancres);
  A.dromadaires = nom.retour.dromadaires.map(([x, z, angle]) => ({ x: pf.x + x, y: H(pf.x + x, pf.z + z), z: pf.z + z, angle }));
  A.caravane = (PISTES.find(p => p.id === 'oasis')?.points ?? []).filter((p, i) => i > 3 && i % 2 === 0).map(p => ({ x: p.x, y: H(p.x, p.z), z: p.z }));
  for (const e of EXCLUSIONS) ctx.vegetation?.exclure?.(e.x, e.z, e.r);

  const u = lesMatieres().uniformes.temps, lueur = lesMatieres().lueur; let attente = 0;
  return {
    groupe, arbres, ANCRES_LIEUX, statistiques: { triangles: Math.round(triangles), appels, foyers: foyersN },
    maj(dt) {
      u.value = ctx.temps?.ecoule ?? u.value + dt;
      const p = ctx.camera.position, t = u.value;
      for (let i = 0; i < animes.length; i++) { const a = animes[i], v = Math.hypot(p.x - a.x, p.z - a.z) < a.portee; a.objet.visible = v; if (v) a.maj(t); }
      lumiereFeu.maj(dt, nuit(ctx.temps?.heure ?? 17));
      if (barques.objet.visible) barques.maj(t); biv.maj(p, dt); seches.maj(p); vive.maj(p, dt);
      if ((attente -= dt) > 0) return;
      attente = 0.3; const n = nuit(ctx.temps?.heure ?? 17); lueur.color.setScalar(0.02 + 1.6 * n); lesMatieres().uniformes.heure.value = ctx.temps?.heure ?? 17; arbres.maj(p, n);
      for (const l of lieux) {
        const d = Math.hypot(p.x - l.x, p.z - l.z) - l.R; l.groupe.visible = d < l.loin;
        if (l.groupe.visible) reglerDetail(l.morceaux, p, 24, l.pres, l.cache);
      }
      barques.objet.visible = Math.hypot(p.x - 560, p.z - 40) < 900;
    },
  };
}

/** Barques instanciées, bercées par l'eau. */
function creerBarques(places) {
  const modele = mobile(m => dessinBarque(m)), objet = new THREE.InstancedMesh(modele.geometry, modele.material, places.length); objet.castShadow = objet.receiveShadow = true; objet.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  places.forEach((p, i) => objet.setColorAt(i, c.set([0xffffff, 0xffd9c0, 0xd5f0e6, 0xffe9b0][i % 4])));
  const maj = t => { for (let i = 0; i < places.length; i++) { const [x, z, a] = places[i]; e.set(Math.sin(t * 0.9 + i) * 0.035, a + Math.sin(t * 0.2 + i * 2) * 0.06, Math.sin(t * 1.2 + i * 1.7) * 0.06); m.compose(pos.set(x, 0.06 + Math.sin(t * 1.1 + i * 2.1) * 0.05, z), q.setFromEuler(e), un); objet.setMatrixAt(i, m); } objet.instanceMatrix.needsUpdate = true; };
  maj(0);
  return { objet, maj, triangles: modele.geometry.attributes.position.count / 3 * places.length };
}

/** Feu de camp : flammes, bûches, braises et fumée du moteur. `echelle` 1 = foyer de campement ; `sol` : hauteur du terrain sous la flamme. */
let rangFeu = 0;
export function creerFeu(echelle = 1, sol = -0.1) {
  const temps = { value: 0 }, objet = creerFeux([{ x: 0, y: 0, z: 0, type: 'feu', taille: echelle, sol, phase: (rangFeu += 11.7) }], temps);
  return { objet, maj(t) { temps.value = t; } };
}
