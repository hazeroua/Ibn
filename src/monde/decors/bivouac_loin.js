/**
 * Le bivouac vu d'où l'on arrive : ce qui dit « une armée a dormi ici » à cent cinquante mètres, avant tout détail. [P]
 *   debout  : ossatures de tentes, cordes à chevaux encore tendues, un étendard déchiré resté planté (celui-ci [F])
 *   au sol  : larges allées d'herbe couchée et ronds de tentes, visibles de partout
 *   vivant  : fumées bleues que le vent couche, corbeaux, étoffes qui battent, un homme seul qui remue des cendres [F]
 *
 *   const L = creerBivouacLoin(ctx, { x, z, foyers, lignes, sol });   L.scenes à confier à creerDecors · L.groupe · L.maj(oeil, dt)
 * Coordonnées locales : x vers l'est, z vers le sud.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { suivreDetail } from '../../coeur/detail.js';
import { creerCorbeaux } from './corbeaux.js';
import { Traces } from './traces.js';
import { creerEtoffes, creerFumees } from './vent.js';

const NIL = [0.25, 0, 0], ETENDARD = [15, -13];
/** Allées : [points, largeur]. La première part de la piste ; toutes mènent au feu du chef. */
const ALLEES = [
  [[[92, -5], [70, -4], [48, -5], [26, -3], [6, 0]], 7.5], [[[8, 0], [22, -14], [37, -30], [52, -52]], 5.5], [[[-6, -2], [-24, -14], [-44, -33], [-60, -46]], 5], [[[-6, 4], [-22, 14], [-44, 32], [-60, 48]], 5],
  [[[0, 8], [1, 28], [0, 52], [-2, 74]], 6], [[[24, 2], [42, 14], [60, 29]], 3.6], [[[0, -10], [-3, -40], [-8, -70]], 3.4], [[[-10, 0], [-40, -2], [-74, -3]], 2.4],
];
/** Tentes dont la toile est partie et les perches restées : [x, z, angle, longueur, penchée, haillon]. */
const OSSATURES = [[13, 12, 0.5, 3.6, false, 0x8a7a5a], [-10, 13.5, 2.3, 3.4, true, 0], [-15.5, -7, 1.2, 3.8, false, 0x7a2a22], [19.5, -1.5, -0.4, 3.2, true, 0x9a8258], [3, -17.5, 0.1, 3.4, false, 0], [31, -52, 0.9, 2.8, false, 0x6a4436], [-38, 24, 1.9, 2.9, false, 0xa08a64], [52, 21, 0.2, 2.4, true, 0],
  [71, -17, 1.0, 3.8, false, 0x7a2a22], [66, 10, 0.3, 3.4, false, 0x8a7a5a], [83, 9, 1.7, 3.2, true, 0x9a8258]]; // les trois dernières gardent l'entrée

export function creerBivouacLoin(ctx, { x: X0, z: Z0, foyers, lignes, sol, homme: PLACE }) {
  const r = creerHasard(1348), groupe = new THREE.Group(), H = (x, z) => sol(X0 + x, Z0 + z), scenes = [], etoffes = []; groupe.name = 'bivouac, de loin';
  const scene = (nom, x, z, a, objets, o = {}) => scenes.push({ nom, x: X0 + x, z: Z0 + z, a, sale: NIL, objets, traces: [], ombre: true, portee: 1.5, ...o });

  // ——— Debout ———
  /** À l'écart des feux et des couches. */
  const ecarter = (x, z) => { for (let e = 0; e < 40; e++) for (const f of foyers) { const d = Math.hypot(x - f.x, z - f.z); if (d < 4.6) { x += ((x - f.x) / (d || 1)) * 0.4; z += ((z - f.z) / (d || 1)) * 0.4; } } return [x, z]; }, tentes = OSSATURES.map(([x, z, ...o]) => [...ecarter(x, z), ...o]);
  for (const [x, z, a, l, penche, haillon] of tentes) {
    scene('la tente dont il reste les perches', x, z, a, [['ossature', 0, 0, { a: 0, l, h: 2.7 + r() * 0.5, penche }]], { solides: [[-l / 2, 0, 0.12, 0.4, 2], ...(penche ? [] : [[l / 2, 0, 0.12, 0.4, 2]])] });
    // Un pan de toile oublié sur la faîtière : le vent le retourne
    if (haillon) etoffes.push({ sorte: 'linge', x: X0 + x - Math.cos(a) * l * 0.2, y: H(x, z) + (penche ? 2.2 : 2.85), z: Z0 + z + Math.sin(a) * l * 0.2, a, l: 1.9 + r() * 0.7, h: 1.5 + r() * 0.6, couleur: haillon, dechire: 0.8 });
  }
  for (const [z, x0, x1] of lignes) { const l = (x1 - x0) * 0.46, c = r() < 0.5 ? x0 + l / 2 + 1 : x1 - l / 2 - 1; scene('la corde à chevaux', c, z, 0, [['corde_tendue', 0, 0, { a: 0.01, l, n: 4 }]]); }
  scene('l’étendard qu’on n’a pas repris', ...ETENDARD, 0, [['hampe', 0, 0, { a: 0, rz: -0.07, h: 10.5 }]], { solides: [[0, 0, 0.12, 0.12, 3]], portee: 1.8 });
  { const [x, z] = ETENDARD, y = H(x, z); etoffes.push({ x: X0 + x + 0.7, y: y + 10.1, z: Z0 + z, l: 4.8, h: 2.5, couleur: 0x9a3a2a, raie: 0xc09038, dechire: 0.85 }); }
  // Des haillons noués aux piquets, à la couleur de chacun
  for (const [i, c] of [[4, 0xa87a28], [15, 0x7a2a22], [20, 0x7a2a22], [28, 0xa87a28], [41, 0xc0b294], [50, 0x2c3f66]]) { const f = foyers[i], x = f.x + 2.9, z = f.z - 2.2; scene('le piquet au haillon', x, z, 0, [['piquet', 0, 0, { h: 3.3 }]], { ombre: false }); etoffes.push({ x: X0 + x, y: H(x, z) + 3.24, z: Z0 + z, l: 1.7, h: 0.6, couleur: c, dechire: 0.6 }); }
  // De part et d'autre de l'allée d'entrée : on suit ces perches des yeux jusqu'au feu du chef
  for (const [x, z, h, c] of [[90, -10.2, 3.6, 0x7a2a22], [79, 0.6, 3.1, 0xa87a28], [67, -9.4, 3.4, 0x46562e], [55, 0.2, 2.9, 0x7a2a22], [43, -9.6, 3.3, 0xa87a28], [31, 1.8, 3.0, 0x46562e]]) { scene('la perche de l’allée', x, z, 0, [['piquet', 0, 0, { h }]], { ombre: false }); etoffes.push({ x: X0 + x, y: H(x, z) + h - 0.06, z: Z0 + z, l: 1.9, h: 0.6, couleur: c, dechire: 0.7 }); }
  groupe.add(creerEtoffes(etoffes, { nom: 'étoffes du bivouac', graine: 21 }));

  // ——— Au sol : couché par six cents hommes ———
  const T = new Traces((x, z) => sol(x, z) + 0.05, 31), w = (L) => L.map(([x, z]) => [X0 + x, Z0 + z]);
  for (const [L, l] of ALLEES) { T.trainee(w(L), l, 'foulee', { force: 1 }); T.trainee(w(L.map(([x, z], i) => [x + 0.3 * Math.sin(i * 2), z + 0.4 * Math.cos(i * 3)])), l * 0.5, 'foulee', { force: 0.8 }); }
  for (const [x, z, , l] of tentes) anneau(x, z, l * 0.85);
  for (let i = 0; i < 8; i++) anneau(foyers[i].x * 1.32, foyers[i].z * 1.32, 2.7);
  for (const [L, l] of ALLEES) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3.5); for (let k = 0; k < n; k++) ctx.vegetation?.exclure?.(X0 + ax + ((bx - ax) * k) / n, Z0 + az + ((bz - az) * k) / n, l * 0.46); }
  /** Rond de tente : dedans l'herbe est morte et pâle, autour court la rigole. */
  function anneau(x, z, q) { T.tache(X0 + x, Z0 + z, q, 'foulee', { force: 1 }); T.trainee(w(Array.from({ length: 9 }, (_, i) => { const a = 0.5 + i * 0.68; return [x + Math.cos(a) * q * 1.08, z + Math.sin(a) * q]; })), 0.8, 'boue_seche', { force: 0.42 }); }
  const marques = T.maille(); marques.name = 'herbe couchée'; groupe.add(marques);

  // ——— Fumées : une quinzaine de feux ont gardé des braises ———
  const tiedes = [1, 3, 6, 9, 13, 17, 20, 23, 26, 30, 38, 43, 47, 52, 58, 59].map((i) => foyers[i]).filter(Boolean);
  const fumees = creerFumees(tiedes.map((f, i) => ({ x: X0 + f.x, y: H(f.x, f.z) + 0.1, z: Z0 + f.z, force: 0.75 + ((i * 7) % 5) * 0.17 })), { couleur: 0xb2bfd0, clarte: 1.75, opacite: 0.4, bouffees: 30, monte: 13, file: 27, taille: 1.75, vitesse: 0.03, nom: 'fumées du bivouac' }); groupe.add(fumees);

  // ——— Corbeaux ———
  const restes = [2, 9, 12, 16, 19, 24, 27, 33, 37, 42, 46, 55].map((i) => foyers[i]).filter(Boolean).map((f, i) => [X0 + f.x + 1.6 * Math.cos(i * 2.4), Z0 + f.z + 1.6 * Math.sin(i * 2.4)]);
  const corbeaux = creerCorbeaux({ x: X0, z: Z0, places: restes, sol, enVol: 4 }); groupe.add(corbeaux.groupe);

  // ——— L'homme resté seul : accroupi devant son feu, il remue la cendre. Il lève la tête quand on vient, puis y retourne ———
  const P = { x: X0 + PLACE[0], z: Z0 + PLACE[1], a: PLACE[2] }, etat = { vitesse: 0, tourne: 0, auSol: true, vy: 0, assis: false, monte: false }, tete = new THREE.Vector3(); const FEU = new THREE.Vector3(X0 - 78, sol(X0 - 78, Z0 - 3) + 0.05, Z0 - 3); let h = null, detail = null, remue = 0, leve = 0, baton = null;
  if (typeof document !== 'undefined') import('../../personnages/humain.js').then(({ creerHumain }) => {
    h = creerHumain({ tenue: 'nomade', graine: 47, detail: 1 }); detail = suivreDetail(h); h.groupe.position.set(P.x, sol(P.x, P.z), P.z); h.groupe.rotation.y = P.a; h.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); h.groupe.visible = false;
    baton = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.85, 5).rotateX(Math.PI / 2).translate(0, 0, 0.32), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 })); baton.castShadow = true; groupe.add(baton);
    h.geste('accroupi', { boucle: true }); groupe.add(h.groupe);
  }).catch((e) => console.warn('Décors : homme du bivouac', e.message));
  function homme(oeil, dt) {
    if (!h) return; const d = Math.hypot(oeil.x - P.x, oeil.z - P.z), vu = d < 190; if (h.groupe.visible !== vu) h.groupe.visible = baton.visible = vu; if (!vu || !(dt > 0)) return; if ((remue += dt) < (d < 45 ? 0 : 0.06)) return;
    const j = ctx.joueur?.position ?? oeil, dj = Math.hypot(j.x - P.x, j.z - P.z); leve = dj < 13 ? leve + remue : 0; h.regarder(leve > 0 && leve % 11 < 4.5 ? tete.set(j.x, j.y + 1.6, j.z) : null); detail(d); h.maj(Math.min(remue, 0.1), etat); remue = 0; const m = h.ancre('mainG'); if (m) { m.getWorldPosition(baton.position); baton.lookAt(FEU); } // le bout reste dans la cendre
  }
  return {
    groupe, scenes, corbeaux, tiedes: tiedes.length, etendard: { x: X0 + ETENDARD[0], z: Z0 + ETENDARD[1] },
    maj(oeil, dt) { const d = Math.hypot(oeil.x - X0, oeil.z - Z0); corbeaux.groupe.visible = d < 260; if (d < 260) corbeaux.maj(dt, ctx.joueur?.position && d < 120 ? ctx.joueur.position : oeil); homme(oeil, dt); },
  };
}
