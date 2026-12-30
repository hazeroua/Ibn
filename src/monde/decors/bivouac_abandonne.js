/**
 * Le bivouac abandonné de la mission 2 : six cents hommes ont dormi là et sont partis avant l'aube.
 *
 *   const b = creerBivouacAbandonne(ctx, { x, z });
 *   b.foyers   exactement soixante, en coordonnées du monde · b.ancres : objets que le récit commente · b.loin : ce qui se lit de loin (bivouac_loin.js)
 *   b.maj(oeil, dt)
 *
 * Personne ne l'explique au joueur : chaque tribu campe à sa manière, dort à sa manière, et tourne le dos aux autres.
 * Lieu et passage de l'armée [H] ; disposition des feux [P] ; objets perdus, galets et chien [F].
 * Coordonnées locales : x vers l'est, z vers le sud. La piste arrive par l'est, en (70 ; -4).
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { creerDecors } from './pose.js';
import { creerBivouacLoin } from './bivouac_loin.js';

const PI2 = Math.PI * 2, GRENAT = 0x7a2a22, SAFRAN = 0xa87a28, INDIGO = 0x2c3f66, ECRU = 0xc0b294, VERT = 0x46562e, NOIR = 0x241f1c;

/** Feux en rangs, comme on campe : `plan` dit combien par rang ; du le long du rang, dv d'un rang à l'autre, a la direction. Aucun n'est tout à fait à sa place. */
const rangs = (r, cx, cz, plan, du, dv, a) => plan.flatMap((n, j) => Array.from({ length: n }, (_, i) => { const u = (i - (n - 1) / 2) * du + (r() - 0.5) * 1.1, v = (j - (plan.length - 1) / 2) * dv + (r() - 0.5) * 0.9; return [cx + u * Math.cos(a) - v * Math.sin(a), cz + u * Math.sin(a) + v * Math.cos(a)]; }));
/** Dix couches en rayons autour du feu, sur `ouverture` radians, tournées vers `vers`. */
const rayons = (r, sorte, { n = 10, ouverture = PI2, vers = 0, q = 2.15 } = {}) => Array.from({ length: n }, (_, i) => { const t = vers - ouverture / 2 + ((i + 0.5) / n) * ouverture + (r() - 0.5) * 0.12, d = q + (r() - 0.5) * 0.3; return ['couche', Math.cos(t) * d, Math.sin(t) * d, { a: Math.atan2(Math.cos(t), Math.sin(t)) + (r() - 0.5) * 0.16, sorte, l: 1.6 + r() * 0.3, w: 0.56 + r() * 0.1 }]; });

/** Les groupes. feux(r) : places ; autour(r, i, x, z) : ce qui entoure un feu ; perdus : ce qu'ils ont oublié. */
const GROUPES = [
  { nom: 'les gens du sultan', couleur: VERT, // de la place, des tentes, des feux bien ronds
    feux: (r) => [0.62, 1.25, 1.95, 2.7, 3.5, 4.25, 4.95, 5.6].map((a) => { const q = 17 + (r() - 0.5) * 4; return [Math.cos(a) * q, Math.sin(a) * q]; }),
    autour: (r, i, x, z) => { const a = Math.atan2(z, x), O = [['foyer_eteint', 0, 0, { forme: 'double', k: 0.7, pousse: 0.03 }]]; for (const s of [-1, 1]) { const b = a + s * 0.62, X = Math.cos(b) * 4, Z = Math.sin(b) * 4, t = Math.atan2(-X, -Z); O.push(['marque_tente', X, Z, { a: t, l: 3.5, p: 2.7 }]); for (let k = 0; k < 5; k++) { const u = (k - 2) * 0.66; O.push(['couche', X + Math.cos(t) * u, Z - Math.sin(t) * u, { y: 0.015, a: t + (r() - 0.5) * 0.1, sorte: 'alfa', w: 0.54 }]); } for (const [u, v] of [[-1.95, 1.5], [1.95, 1.5], [1.9, -1.5]]) if (r() < 0.75) O.push([r() < 0.6 ? 'piquet_arrache' : 'piquet', X + Math.cos(t) * u + Math.sin(t) * v, Z - Math.sin(t) * u + Math.cos(t) * v, r() < 0.6 ? {} : { h: 0.4 }]); } return O; },
    perdus: [['monnaies', { n: 5, k: 0.2, h: 0 }], ['cruche_haute', {}], ['tissu_jete', { l: 1.1, p: 0.8 }], ['coffre', { ouvert: true }], ['corde_lovee', {}], ['pain', { entame: true }], ['fleches', { n: 3 }], ['grande_jarre', { h: 0.8 }]] },
  { nom: 'ceux qui dorment serrés', couleur: GRENAT, // treize feux l'un contre l'autre, la paille se touche
    feux: (r) => rangs(r, 40, -39, [4, 5, 4], 7.1, 8, -0.25), autour: (r) => [['foyer_eteint', 0, 0, { forme: 'rond', pousse: 0.2 }], ...rayons(r, 'paille')],
    perdus: [['os', { n: 7, t: 1.6 }], ['ecuelle', {}], ['couffin', { couche: true }], ['outre', {}], ['brins', { k: 0.8, n: 60 }], ['roche', { t: 2.2 }], ['tessons', { n: 9 }], ['buches', { n: 4 }], ['sac', { couche: true }]] },
  { nom: 'les cavaliers', couleur: SAFRAN, // entre leurs chevaux : on dort d'un seul côté du feu, la main sur la longe
    feux: (r) => [40, 52, 64].flatMap((z) => [-13.5, -4.6, 4.4, 13.2].map((x) => [x + (r() - 0.5) * 1.6, z + (r() - 0.5) * 0.9])), autour: (r, i) => [['foyer_eteint', 0, i % 2 ? 0.5 : -0.5, { forme: 'petit', pousse: 0.3, tisons: 3 }], ...rayons(r, 'herbe', { ouverture: 3.9, vers: i % 2 ? -Math.PI / 2 : Math.PI / 2, q: 2.35 })],
    perdus: [['selle', {}], ['crottin', {}], ['bride', {}], ['foin', { k: 0.6, h: 0.2 }], ['seau', { rz: 1.4, y: 0.14 }], ['crottin', { n: 10 }], ['botte', {}], ['corde_trainee', { l: 2.4 }]] },
  { nom: 'ceux derrière les épines', couleur: ECRU, // chacun son enclos, tous ouverts du même côté : pas celui des autres
    feux: (r) => rangs(r, -46, 33, [5, 5], 9.8, 10.5, 1.35), autour: (r) => [['foyer_eteint', 0, 0, { forme: 'abri', vent: -0.6, pousse: 0.08 }], ['epineux', 0, 0, { a: -2.2 + (r() - 0.5) * 0.3, k: 3.35, ouvert: 1.3 }], ...rayons(r, 'alfa', { ouverture: 4.7, vers: -0.6, q: 2.1 })],
    perdus: [['branchages', { n: 6, t: 1.4 }], ['outre', {}], ['os', { n: 8, t: 1.7 }], ['pile_peaux', { n: 1 }], ['mortier', {}], ['babouches', { seule: true }], ['ecuelle', {}], ['touffe', {}]] },
  { nom: 'ceux des fosses', couleur: INDIGO, // feux creusés, cachés ; deux rangs face à face, à même la terre
    feux: (r) => rangs(r, -45, -34, [3, 3, 3], 8.9, 8.8, 0.35), autour: (r) => { const b = r() * 3; return [['foyer_eteint', 0, 0, { forme: 'fosse', k: 0.55, pousse: 0.05 }], ...[-1, 1].flatMap((s) => Array.from({ length: 5 }, (_, k) => { const u = (k - 2) * 0.74, v = s * 2.05; return ['couche', Math.cos(b) * u + Math.sin(b) * v, -Math.sin(b) * u + Math.cos(b) * v, { a: b + (r() - 0.5) * 0.14, sorte: 'terre' }]; }))]; },
    perdus: [['marmite_camp', { percee: true }], ['roche', { t: 2 }], ['chiffon_noue', { couleur: INDIGO, h: 0.6 }], ['tessons', { n: 14 }], ['carquois', { n: 1 }], ['os', { n: 5, t: 1.6 }], ['cailloux', { n: 6 }]] },
  { nom: 'ceux qu’on a mis à l’écart', couleur: NOIR, // de l'autre côté d'une ligne de pierres
    feux: (r) => rangs(r, 60, 29, [3, 3], 8, 8, 0.5), autour: (r) => [['foyer_eteint', 0, 0, { forme: 'petit', k: 0.8, pousse: 0.4, tisons: 2 }], ...rayons(r, 'herbe', { q: 2 })],
    perdus: [['os', { n: 3, t: 1.4 }], ['ecuelle', {}], ['branchages', { n: 3 }], ['tissu_jete', { l: 0.7, p: 0.5, couleur: NOIR }], ['babouches', { seule: true }]] },
];
/** Ce qui dépasse du genou, propre à chaque tribu : on la reconnaît de loin. */
const VOLUMES = [
  [['trepied', { plein: false }], ['faisceau', { n: 5, h: 2.5 }], ['abri_effondre', { neige: 0, l: 3.4, p: 2.6, couleur: 0xa08a64 }], ['piquet', { h: 1.7 }], ['charrette', { brisee: false }], ['buches', { n: 14, l: 0.8 }]],
  [['abri_effondre', { neige: 0, l: 2.6, p: 2, couleur: 0x6a4436 }], ['branchages', { n: 16, k: 0.9, t: 1.7 }], ['trepied', {}], ['tas_poteries', { k: 0.8, h: 0.4, n: 16 }], ['foin', { k: 1.1, h: 0.36, couleur: 0xc4aa66 }], ['abri_effondre', { neige: 0, l: 2.2, p: 1.8, couleur: 0x7a5a40 }], ['buches', { n: 12 }]],
  [['foin', { k: 1.6, h: 0.62, couleur: 0xb89c58 }], ['mangeoire', {}], ['foin', { k: 1.2, h: 0.32, couleur: 0xc4aa66 }], ['charrette', { brisee: true }], ['faisceau', { n: 4, h: 2.2 }]],
  [['branchages', { n: 18, k: 1, t: 1.8 }], ['peau_tendue', {}], ['trepied', {}], ['branchages', { n: 14, k: 0.8, t: 2 }], ['roseaux', { n: 20 }]],
  [['eboulis', { k: 1.4, h: 0.6 }], ['abri_effondre', { neige: 0, l: 2.8, p: 2.2, couleur: 0x39425a }], ['eboulis', { k: 1, h: 0.45 }], ['peau_tendue', {}], ['pelle', {}]],
  [['abri_effondre', { neige: 0, l: 2, p: 1.6, couleur: 0x3c342e }], ['branchages', { n: 9, k: 0.7, t: 1.4 }]],
];
/** Lignes à chevaux : z, de x à x. */
const LIGNES = [[34, -17, 17], [46, -18, 15], [58, -15, 17], [70, -16, 13]], NIL = [0.25, 0, 0];

function scenes(X0, Z0) {
  const r = creerHasard(1347), foyers = [], S = [], lieux = {};
  GROUPES.forEach((G, g) => {
    const feux = G.feux(r).map(([x, z], i) => ({ x, z, i, ang: Math.atan2(z, x) })), reste = [...feux], cx = feux.reduce((s, f) => s + f.x, 0) / feux.length, cz = feux.reduce((s, f) => s + f.z, 0) / feux.length;
    for (const f of feux) foyers.push({ x: f.x, z: f.z, groupe: g }); (lieux.g ??= []).push([cx, cz]); let perdu = 0;
    // Trois feux voisins par objet affiché
    while (reste.length) {
      const a = reste.shift(); reste.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); const lot = [a, ...reste.splice(0, 2)], x = lot.reduce((s, f) => s + f.x, 0) / lot.length, z = lot.reduce((s, f) => s + f.z, 0) / lot.length, objets = [], traces = [];
      for (const f of lot) {
        const dx = f.x - x, dz = f.z - z; for (const [n, u, v, o] of G.autour(r, f.i, f.x, f.z)) objets.push([n, dx + u, dz + v, o]);
        for (let k = 0; k < 2; k++) { const [n, o] = G.perdus[perdu++ % G.perdus.length], t = r() * PI2, q = 1.15 + r() * 0.3 + (k ? 2.3 : 0); objets.push([n, dx + Math.cos(t) * q, dz + Math.sin(t) * q, { ...o }]); }
        traces.push(['tache', dx, dz, 1.7 + r() * 0.5, 'cendre', { force: 0.5 }], ['tache', dx + r() - 0.5, dz + r() - 0.5, 3.6 + r() * 0.6, 'poussiere', { force: 0.75 }], ['tache', dx + 1.2, dz - 0.6, 0.5 + r() * 0.5, 'graisse', { force: 0.5 }], ['pas', [[dx + 1, dz + 0.4], [dx + 3 + r() * 2, dz + 2 - r() * 4]], 'boue_seche', { force: 0.8 }]);
      }
      S.push({ nom: G.nom, x: X0 + x, z: Z0 + z, a: 0, sale: NIL, objets, traces });
    }
    // Les gros restes, entre les feux, jamais sur une couche
    { const o = [], places = [...feux]; for (const [n, opt] of VOLUMES[g]) for (let e = 0; e < 300; e++) { const t = r() * PI2, q = Math.sqrt(r()) * (g === 5 ? 15 : 23), x = cx + Math.cos(t) * q, z = cz + Math.sin(t) * q; if (places.some((p) => Math.hypot(p.x - x, p.z - z) < (p.q ?? (g === 0 ? 6 : 3.9))) || (g === 0 && Math.hypot(x, z) < 9) || (g === 2 && LIGNES.some((l) => Math.abs(l[0] - z) < 3)) || (z > -12 && z < 2 && x > 14)) continue; places.push({ x, z, q: 5 }); o.push([n, x - cx, z - cz, { ...opt }]); break; } if (o.length) S.push({ nom: 'les gros restes', x: X0 + cx, z: Z0 + cz, a: 0, sale: NIL, ombre: true, objets: o, traces: o.map(([, x, z]) => ['tache', x, z, 1.8, 'poussiere', {}]) }); // Le menu, partout où l'on a marché
      const menu = [['brins', { k: 0.7, n: 40, couleur: 0xc4aa68 }], ['os', { n: 3, t: 1.5 }], ['crottin', {}], ['cailloux', { n: 5 }], ['branchages', { n: 3 }], ['brins', { k: 1, n: 50, couleur: 0xb09a5c }], ['buches', { n: 2 }], ['tessons', { n: 6 }], ['cendres', { k: 0.2, pierres: false }]], q0 = Math.max(...feux.map((f) => Math.hypot(f.x - cx, f.z - cz))) + 3;
      for (const m of [0, 1]) { const d = []; for (let i = 0; i < 11; i++) { const t = m * Math.PI + r() * Math.PI, q = Math.sqrt(r()) * q0, [n, opt] = menu[(i * 4 + g) % menu.length]; if (feux.every((f) => Math.hypot(cx + Math.cos(t) * q - f.x, cz + Math.sin(t) * q - f.z) > 1.4)) d.push([n, Math.cos(t) * q, Math.sin(t) * q, { ...opt }]); } S.push({ nom: 'ce qui traîne', leger: true, x: X0 + cx, z: Z0 + cz, a: 0, sale: NIL, ombre: false, portee: 0.3, objets: d, traces: d.filter((_, i) => i % 2 === 0).map(([, x, z], i) => ['tache', x + 0.3, z, 0.8 + (i % 4) * 0.3, ['paille', 'poussiere', 'boue_seche', 'cendre'][i % 4], { force: 0.7 }]) }); }
      (lieux.r ??= []).push(Math.max(...feux.map((f) => Math.hypot(f.x - cx, f.z - cz)))); }
    // Leur couleur, nouée à deux piquets oubliés
    for (const s of [-1, 1]) { const t = Math.atan2(-cz, -cx) + s * 0.5, q = 8 + g; S.push({ nom: 'le chiffon', x: X0 + cx * 0.98 + Math.cos(t) * q, z: Z0 + cz * 0.98 + Math.sin(t) * q, a: 0, sale: NIL, ombre: true, objets: [['chiffon_noue', 0, 0, { couleur: G.couleur, h: 1.15 + r() * 0.3 }], ['piquet_arrache', 1.1, 0.5, {}], ['piquet_arrache', -0.8, 1.4, { trou: false }]] }); }
  });
  // Deux feux tout seuls : celui du guetteur, et celui de l'homme au chien
  foyers.push({ x: -9, z: -74, groupe: 6 }, { x: -78, z: -3, groupe: 7 });
  S.push({ nom: 'le feu du guetteur', x: X0 - 9, z: Z0 - 74, a: 0, sale: NIL, objets: [['foyer_eteint', 0, 0, { forme: 'petit', k: 0.8 }], ...rayons(r, 'herbe', { n: 9, ouverture: 4.4, vers: 1.2 }), ['roche', 1.3, -0.4, { t: 3 }], ['lance', -1.6, 0.6, { rx: 1.52, y: 0.03 }], ['os', 0.9, 0.9, { n: 5, t: 1.5 }]], traces: [['tache', 0, 0, 1.6, 'cendre', { force: 0.6 }], ['pas', [[2, -2], [6, -3], [9, 0], [6, 3], [2, 2]], 'boue_seche']] });
  S.push({ nom: 'l’homme au chien', x: X0 - 78, z: Z0 - 3, a: 0, sale: NIL, objets: [['foyer_eteint', 0, 0, { forme: 'petit', k: 0.8, tisons: 3 }], ['couche', 1.9, 0.4, { a: 1.5, sorte: 'paille' }], ['couche', 1.7, 1.25, { a: 1.2, sorte: 'paille', l: 0.8, w: 0.6 }], ['ecuelle', 0.9, 0.95, { plein: 'eau' }], ['ecuelle', 1.1, -0.5, {}], ['os', 1.2, 1.7, { n: 6, t: 1.6 }], ['corde_lovee', 2.6, -0.4, { k: 0.12 }]], traces: [['tache', 0, 0, 1.5, 'cendre', { force: 0.6 }], ['pas', [[2.5, 0], [10, -3], [22, -4]], 'boue_seche']] });

  // Ce que le récit commente
  const pres = (g, x, z) => foyers.filter((f) => f.groupe === g).reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
  const repas = pres(1, 30, -8), de = pres(0, 30, 2), marmite = pres(3, 0, 10), A = { bivouac_repas: [repas.x, repas.z], bivouac_de: [de.x, de.z], bivouac_marmite: [marmite.x + 1.05, marmite.z - 0.55], bivouac_licol: [18.6, 33.4], bivouac_galets: [23.5, 5.5], bivouac_sandale: [33, -7.5], bivouac_chien: [-76.5, -2] };
  const scene = (nom, x, z, objets, traces = [], o = {}) => S.push({ nom, x: X0 + x, z: Z0 + z, a: 0, sale: NIL, objets, traces, ...o });
  scene('dix bols et un petit', repas.x, repas.z, [...Array.from({ length: 10 }, (_, i) => { const t = i * 0.628 + (r() - 0.5) * 0.25, q = 1.02 + r() * 0.16; return ['ecuelle', Math.cos(t) * q, Math.sin(t) * q, { y: 0.02, t: 1.25, rz: i % 4 === 3 ? 0.9 : 0 }]; }), ['ecuelle', 0.93, 0.38, { y: 0.02, t: 0.62 }], ['cuillere', 1.2, 0.1, { y: 0.03 }]], [], { finesse: 0 });
  scene('la partie interrompue', de.x, de.z, [['de', 0.26, -0.3, { y: 0.075, a: 0.4 }], ['de', 0.95, 0.75, { y: 0.02 }], ['monnaies', 1.05, 0.6, { n: 6, k: 0.09, h: 0 }], ['roche', 1.5, 0.5, { t: 2.6 }], ['roche', 0.7, 1.5, { t: 2.3 }]]);
  scene('la marmite pleine', marmite.x + 1.05, marmite.z - 0.55, [['marmite_camp', 0, 0, { y: 0.06, k: 0.27 }], ['roche', 0.22, 0.1, { t: 0.8 }], ['roche', -0.2, 0.14, { t: 0.8 }], ['roche', 0.02, -0.24, { t: 0.75 }], ['couffin', 0.7, -0.3, { couche: true }]], [], { ombre: true });
  scene('le licol tranché', 18.6, 33.4, [['licol_coupe', 0, 0, { a: 0.5 }], ['piquet', -1.1, 0.5, { h: 1.05 }], ['crottin', 0.9, 0.9, {}]], [['tache', 0.2, 0.2, 1.3, 'boue_seche', {}], ['pas', [[0.4, -0.3], [3.4, -2.4], [8, -7], [12, -16]], 'boue_seche', { pas: 1.1 }]]);
  scene('quelqu’un a compté', 23.5, 5.5, [['galets', 0, 0, { a: 0.35, rangs: [10, 10, 10, 10, 10, 4], pas: 0.15 }], ['roche', -0.3, 1.8, { t: 3 }], ['os', 1.1, 1.5, { n: 2 }]], [['tache', 0, 0.4, 1.5, 'poussiere', {}], ['pas', [[-0.2, 1.5], [-3, 4.4], [-8, 5]], 'boue_seche']]);
  scene('la babouche', 33, -7.5, [['babouches', 0, 0, { seule: true, t: 1.1 }]], [['pas', [[-9, 0.4], [-0.4, 0], [7, -1.4]], 'boue_seche', { pas: 0.9 }]]);

  // La place du chef, vidée en vitesse
  scene('la tente qu’on n’a pas eu le temps de plier', -1, 1, [['abri_effondre', 0, 0, { neige: 0, a: 0.4, l: 6, p: 4.6, couleur: 0x9a8258 }], ['corde_trainee', 4, 1.5, { l: 4 }], ['piquet_arrache', 3.9, -2.4, {}], ['piquet_arrache', -3.6, 3, {}], ['piquet', -4, -2.8, { h: 0.5 }], ['tapis_roule', 2.6, 3.4, {}], ['coffre', 3.6, 0.4, { ouvert: true }], ['grande_jarre', -3.9, 0.4, { h: 0.95 }], ['jarre_cassee', -4.5, 1.4, { h: 0.8 }]], [['tache', 0, 0, 5, 'poussiere', {}]], { ombre: true, solides: [[0, 0, 2, 1.6, 0.7, 0.4]] });
  scene('le mât couché', 4, -7, [['banniere', 0, 0, { a: 1.1, rx: 1.5, y: 0.08, h: 6, l: 1.6, couleur: 0x8a7a5a }]], []);
  scene('la charrette sans roue', 9, 6, [['charrette', 0, 0, { a: 0.9, brisee: true }], ['roue', 2, 1.1, { cassee: true }], ['sac', -1.4, 1, { ouvert: 'pois', couche: true }], ['ballot', 1.6, -0.8, {}], ['corde_lovee', -1, -1.2, {}]], [['tache', 0, 0, 2.4, 'paille', {}]], { ombre: true, solides: [[0, 0, 1, 0.7, 0.9, 0.9]] });
  // La ligne de pierres : d'un côté eux, de l'autre tous les autres
  { const o = [], [cx, cz] = lieux.g[5]; for (let i = 0; i < 25; i++) { const t = 2.55 + i * 0.105 + (r() - 0.5) * 0.03, q = 17.5 + (r() - 0.5) * 0.7; if (i === 14) continue; o.push(['roche', Math.cos(t) * q, Math.sin(t) * q, { t: 1.7 + r() * 1.5 }]); } scene('la ligne de pierres', cx, cz, o, [], { ombre: true }); }

  // Lignes à chevaux : les bêtes sont parties, tout est resté rangé
  for (const [z, x0, x1] of LIGNES) for (let m = 0; m < 2; m++) {
    const a = x0 + ((x1 - x0) / 2) * m, b = a + (x1 - x0) / 2, c = (a + b) / 2, o = [], t = [];
    for (let x = a + 0.7; x < b - 0.3; x += 1.45 + r() * 0.2) for (const s of [-1, 1]) if (r() > 0.07) { o.push(['place_cheval', x - c + (r() - 0.5) * 0.3, s * 0.85, { a: s > 0 ? 0 : Math.PI }]); if (r() < 0.5) t.push(['tache', x - c, s * 1.9, 0.35 + r() * 0.3, 'mouille', { force: 0.55 }]); }
    for (let x = a; x <= b; x += 4) o.push(r() < 0.45 ? ['piquet_arrache', x - c, 0, {}] : ['piquet', x - c, 0, { h: 0.9 + r() * 0.25 }]); o.push(['corde_trainee', -2, 0.1, { a: 0.05, l: 6.5 }], ['foin', 3, (r() - 0.5) * 6, { k: 0.8, h: 0.25 }]);
    t.push(['trainee', [[a - c, 0], [0, 0.2], [b - c, 0]], 5.6, 'boue_seche', { force: 0.5 }]); scene('la ligne à chevaux', c, z, o, t, { portee: 0.4 });
  }
  // Le départ : par le nord, à travers champs, pas par la piste
  const route = [[2, -22], [5, -38], [6, -54], [13, -70], [26, -86], [44, -101]], tr = []; for (const e of [-3.2, -1.7, 0.6, 2.1]) tr.push(['trainee', route.map(([x, z]) => [x + e - 6, z + 54]), 0.26, 'orniere', { force: 1 }]); for (let i = 0; i < 5; i++) tr.push(['trainee', route.slice(i, i + 2).map(([x, z]) => [x - 6, z + 54]), 7.5, 'boue_seche', { force: 0.5 }]);
  scene('la route du départ', 6, -54, [['crottin', 1, 4, {}], ['crottin', -2, -9, {}], ['sac', 3.4, -2, { couche: true }], ['crottin', 2, 14, {}], ['roue', -4.6, 8, { cassee: true }], ['outre', 5, 10, {}], ['corde_trainee', -3.5, -4, { l: 2 }], ['crottin', 11, -22, {}]], tr);
  return { S, foyers, A, tribus: lieux.g.map((p, i) => [...p, lieux.r[i]]) };
}

export function creerBivouacAbandonne(ctx, { x: X0, z: Z0 }) {
  const H = (x, z) => ctx.terrain.hauteur(x, z), { S, foyers, A, tribus } = scenes(X0, Z0), loin = creerBivouacLoin(ctx, { x: X0, z: Z0, foyers, lignes: LIGNES, sol: H, homme: [-78, -4.05, 0] }), decors = creerDecors([...S, ...loin.scenes], { sol: H, collisions: ctx.collisions, graine: 1346, portees: [5, 34, 210], relief: 0.045 }), groupe = decors.groupe; groupe.name = 'bivouac abandonné'; groupe.add(loin.groupe);
  // Chez chacun, l'herbe est foulée ; entre deux tribus elle est restée haute : personne n'a traversé
  for (const [x, z, q] of tribus) ctx.vegetation?.exclure?.(X0 + x, Z0 + z, q + 3.4); for (const f of foyers) ctx.vegetation?.exclure?.(X0 + f.x, Z0 + f.z, 4.4); for (const [z, a, b] of LIGNES) for (let x = a; x <= b; x += 4) ctx.vegetation?.exclure?.(X0 + x, Z0 + z, 3.2); ctx.vegetation?.exclure?.(X0, Z0, 9); ctx.vegetation?.exclure?.(X0 + 23.5, Z0 + 5.5, 2.4);
  const point = ([x, z]) => ({ x: X0 + x, y: H(X0 + x, Z0 + z), z: Z0 + z, angle: 0 }), ancres = Object.fromEntries(Object.entries(A).map(([k, p]) => [k, point(p)]));

  // Le chien resté là : il vient voir, jamais trop près, puis retourne garder la place de son maître
  const chez = ancres.bivouac_chien, etat = { vitesse: 0, tourne: 0, auSol: true, vy: 0 }, c = { b: null, x: chez.x, z: chez.z, a: 1.5, v: 0 };
  if (typeof document !== 'undefined') import('../../personnages/campagne_betes.js').then(({ creerChien }) => { c.b = creerChien({ graine: 7, detail: 1, content: 0 }); c.b.groupe.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); c.b.groupe.visible = false; groupe.add(c.b.groupe); }).catch((e) => console.warn('Décors : chien du bivouac', e.message));
  function chien(oeil, dt) {
    if (!c.b) return; const vu = (oeil.x - c.x) ** 2 + (oeil.z - c.z) ** 2 < 14400; c.b.groupe.visible = vu; if (!vu || !(dt > 0)) return;
    const j = ctx.joueur?.position ?? oeil, dj = Math.hypot(j.x - chez.x, j.z - chez.z), suit = dj < 24, bx = suit ? j.x : chez.x, bz = suit ? j.z : chez.z, dx = bx - c.x, dz = bz - c.z, d = Math.hypot(dx, dz), stop = suit ? 3.4 : 0.4;
    c.b.brouter?.(!suit && dj > 48 && c.v < 0.1); // il ronge un os ; il lève la tête dès qu'on entre dans le camp
    const veut = d > stop + (c.v > 0.1 ? 0 : 1.2) ? (suit ? 1.5 : 0.95) : 0; c.v += (veut - c.v) * Math.min(1, dt * 3); let e = d > 0.5 ? Math.atan2(dx, dz) - c.a : 0; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = Math.max(-2.2, Math.min(2.2, e * 2.5)); c.a += w * dt; c.x += Math.sin(c.a) * c.v * dt; c.z += Math.cos(c.a) * c.v * dt;
    c.b.content += ((suit && d < 6 ? 0.8 : 0) - c.b.content) * Math.min(1, dt); etat.vitesse = c.v; etat.tourne = w; c.b.groupe.position.set(c.x, H(c.x, c.z), c.z); c.b.groupe.rotation.y = c.a; c.b.maj(Math.min(dt, 0.1), etat);
  }
  return {
    groupe, decors, ancres, couches: S.reduce((n, s) => n + s.objets.filter((o) => o[0] === 'couche').length, 0),
    foyers: foyers.map((f) => ({ ...point([f.x, f.z]), groupe: f.groupe })), loin,
    maj(oeil, dt = 0) {
      const d = Math.hypot(oeil.x - X0, oeil.z - Z0); groupe.visible = d < 330; if (!groupe.visible) return;
      decors.avancer(); decors.maj(oeil); chien(oeil, dt); loin.maj(oeil, dt);
    },
  };
}
