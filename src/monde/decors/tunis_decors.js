/**
 * Les décors de Tunis et de ses abords : place les scènes, leurs bêtes, leurs traces.
 *
 *   const decors = creerDecorsTunis(ctx, groupe, maisons);   à la fin de creerTunis, quand tous les murs existent
 *   decors.maj(oeil, dt)                            à chaque image ; ne travaille qu'une fois sur quatre
 *
 * Tout est fabriqué au chargement et réuni par matière : rien ne se construit ni ne bouge pendant qu'on joue.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { RUES, SOL } from '../batiments/plan.js';
import { creerDecorsReunis } from './reunis.js';
import { Traces } from './traces.js';
import { creerDebord } from './debord.js';
import { ILOTS } from './ilots.js';
import { creerVolee } from './volee.js';
import { PIEDS, PIGEONS, PLACE, RUELLE, SOUK } from './tunis_scenes.js';
import { FAUBOURG, SEMIS, cimetiere } from './faubourg_scenes.js';
import { BETES_BORD, BETES_PORTE, BORD, PISTE, PORTE } from './piste_scenes.js';
import { BADAUDS, CONTEUR } from './conteur.js';
import { creerPorteVivante } from './porte_vivante.js';
import { creerEnseignesVille } from './enseignes_ville.js';

const RUE = RUES.find((r) => r.nom === 'rue Haute').p;
/** Point et direction à `s` mètres du début d'une ligne brisée. */
function long(P, s) { for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz); if (s <= l || i === P.length - 2) return { x: P[i][0] + (dx / l) * s, z: P[i][1] + (dz / l) * s, dx: dx / l, dz: dz / l }; s -= l; } }

export function creerDecorsTunis(ctx, parent, maisons = []) {
  const libre = (x, z, y, r, h) => ctx.collisions?.libre?.(x, y, z, r, h) ?? true, r = creerHasard(1348), H = ctx.terrain?.hauteur ?? (() => SOL), groupe = new THREE.Group(); groupe.name = 'décors de Tunis';
  const portes = maisons.filter((m) => m.pris).map((m) => { const u = (m.pris[0][0] + m.pris[0][1]) / 2, c = Math.cos(m.a), s = Math.sin(m.a); return [m.x + u * c + (m.p / 2) * s, m.z - u * s + (m.p / 2) * c]; });
  const places = [];
  /** Adosse au mur, loin des portes et des autres scènes : part de l'axe, avance vers `c` jusqu'à la façade, tourne la scène vers la rue. Renvoie null s'il n'y a pas la place. */
  function adosser(S, s, c, large = 0.7) {
    for (const d of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 2.8, -2.8, 3.5, -3.5, 4.2, -4.2, 5, -5]) {
      const q = long(RUE, s + d), nx = q.dz * c, nz = -q.dx * c; if (!c) return { ...S, x: q.x, z: q.z, a: Math.atan2(q.dx, q.dz) };
      let m = 0.8; while (m < 3.4 && libre(q.x + nx * m, q.z + nz * m, SOL + 1.35, 0.04, 0.5)) m += 0.05; if (m >= 3.4) continue; const X = q.x + nx * m, Z = q.z + nz * m; if (portes.some(([a, b]) => Math.hypot(a - X, b - Z) < 0.9 + large) || (S.nom && places.some((e) => Math.hypot(e[0] - X, e[1] - Z) < e[2] + large + 0.25))) continue;
      const pris = [-large, 0, large].some((u) => !libre(q.x + nx * (m - 0.4) + q.dx * u, q.z + nz * (m - 0.4) + q.dz * u, SOL + 0.25, 0.16, 0.5)); if (pris) continue; if (S.nom) places.push([X, Z, large]);
      return { ...S, x: q.x + nx * (m - 0.02), z: q.z + nz * (m - 0.02), a: Math.atan2(-nx, -nz) };
    }
    return null;
  }
  const ruelle = RUELLE.map((S) => adosser(S, S.s, S.c, Math.min(1.25, Math.max(...S.objets.map((o) => Math.abs(o[1]))) - 0.1))).filter(Boolean), pieds = [];
  // Le bas des murs, par tronçons de huit mètres : de l’herbe et des coulures
  for (let t = 0; t < 6; t++) { let base = null; for (let s = t * 8.2 + 1; s < t * 8.2 + 9; s += 1.9) for (const c of [-1, 1]) { const S = adosser({}, s + r() * 0.8, c, 0.1); if (!S) continue; base ??= { nom: 'au pied des murs', x: S.x, z: S.z, a: 0, sale: [0.3, 0, 0], ombre: false, objets: [], traces: [] }; const co = Math.cos(S.a), si = Math.sin(S.a), dans = (x, z) => [S.x + x * co + z * si - base.x, S.z - x * si + z * co - base.z]; for (const [n, x, z, o] of PIEDS[Math.floor(r() * PIEDS.length)]) base.objets.push([n, ...dans(x, z), { ...o, a: S.a + r() * 0.6 }]); if (r() < 0.6) { const [x, z] = dans(0, 0.03); base.traces.push(['mur', x, 0.55 + r() * 0.9, z, S.a, 0.6 + r() * 0.9, 1 + r(), ['coulure', 'suie', 'mousse', 'coulure'][Math.floor(r() * 4)], { coule: true, force: 0.8 }]); } } if (base) pieds.push(base); }

  // Les petites scènes du souk se serrent au pied du comptoir, devant le client ; le grand déballage occupe l'autre moitié (debord.js)
  const ranger = (S) => { if (!S.a) return { ...S, ombre: false }; const i = Math.round((S.z - 26) / 4), rang = i + (S.a > 0 ? (i === 11 ? 1 : 0) : i === 5 ? -1 : i === 14 ? 1 : 0); return { ...S, z: 26 + 4 * rang - 0.35, ombre: false, objets: S.objets.filter((o) => Math.abs(o[1]) < 0.95) }; };

  // Le bord de la piste : talus, cabanes, haltes, puis une souche, une roche ou des branches là où la place est libre
  const bord = BORD.map((S) => { const q = long(PISTE, S.s), nx = q.dz * S.c, nz = -q.dx * S.c; return { ...S, x: q.x + nx * S.d, z: q.z + nz * S.d, a: Math.atan2(-nx, -nz) }; });
  const semis = []; for (let i = 0, s = 24; s < 500; s += 18 + r() * 8, i++) { const q = long(PISTE, s), c = i % 2 ? 1 : -1, d = 4.8 + r() * 3.4; if (bord.some((b) => b.c === c && Math.abs(b.s - s) < 6)) continue; semis.push({ nom: 'au bord de la piste', portee: 0.6, x: q.x + q.dz * d * c, z: q.z - q.dx * d * c, a: r() * 6, sale: [0.4, 0, 0], objets: SEMIS[(i * 3) % SEMIS.length] }); }

  const ville = creerDecorsReunis([...ruelle, ...pieds, ...SOUK.map(ranger), ...PLACE, ...ILOTS, ...CONTEUR], { nom: 'décors de la ville', sol: (x, z) => H(x, z) + 0.004, collisions: ctx.collisions, graine: 1347, portee: 48, relief: 0.012 });
  const debord = creerDebord({ libre, collisions: ctx.collisions, portes, hauteur: (x, z) => H(x, z), occupes: [...ruelle.map((S) => [S.x, S.z, S.objets.some((o) => o[0] === 'linge') ? 0 : 1.1, true]), ...PLACE.map((S) => [S.x, S.z, 1.5]), ...ILOTS.map((S) => [S.x, S.z, 2.7]), [38, 6, 8]] });
  const abords = creerDecorsReunis([...FAUBOURG, ...cimetiere(r), ...PORTE, ...bord, ...semis], { nom: 'décors des abords', sol: (x, z) => H(x, z), collisions: ctx.collisions, graine: 1349, portee: 98, relief: 0.045 }); groupe.add(ville.groupe, abords.groupe, debord.groupe);
  for (const l of abords.lots) if (!/bord de la piste/.test(l.S.nom) && !l.S.degage) ctx.vegetation?.exclure?.(l.x, l.z, l.r + (/four|ratés|roseaux|potier|cimetière|tombes/.test(l.S.nom) ? 1.8 : -0.3));
  for (const S of [...PORTE, ...bord]) if (S.degage) ctx.vegetation?.exclure?.(S.x, S.z, S.degage);
  ctx.vegetation?.exclure?.(-34, 197, 13.5);

  const porte = creerPorteVivante(ctx, { sol: H }); groupe.add(porte.groupe);

  // La piste défoncée : deux ornières, flaques, crottin écrasé
  const T = new Traces((x, z) => H(x, z) + 0.075, 77); for (const e of [-0.85, 0.8]) for (let s = 6; s < 495; s += 13.2) { const L = []; for (let i = 0; i <= 8; i++) { const q = long(PISTE, s + i * 1.75), d = e + 0.45 * Math.sin((s + i * 1.75) * 0.11); L.push([q.x + q.dz * d, q.z - q.dx * d]); } T.trainee(L, 0.2 + r() * 0.14, 'orniere', { force: 0.6 + 0.4 * r() }); }
  for (let s = 12; s < 495; s += 9 + r() * 9) { const q = long(PISTE, s), d = (r() - 0.5) * 4, x = q.x + q.dz * d, z = q.z - q.dx * d; T.tache(x, z, 0.5 + r() * 0.7, 'boue_seche', { etire: 1.8, angle: Math.atan2(q.dz, q.dx) }); if (r() < 0.35) T.tache(x + 0.1, z, 0.3 + r() * 0.3, 'eau', { force: 0.6, etire: 1.7, angle: Math.atan2(q.dz, q.dx) }); }
  const ornieres = T.maille(); groupe.add(ornieres);

  // Bêtes : elles broutent, dorment, attendent ; elles ne vivent que si l'on est près
  const betes = [], repos = { vitesse: 0, tourne: 0, auSol: true, vy: 0 }, bete = (f, x, z, a, o = {}, y = null) => { try { const b = f({ detail: 1, ...o }); b.groupe.position.set(x, y ?? H(x, z), z); b.groupe.rotation.y = a; b.groupe.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); b.maj(0.05, repos); if (o.broute) b.brouter?.(true); groupe.add(b.groupe); betes.push({ b, x, z, age: 0 }); } catch (e) { console.warn('Décors : bête', e.message); } };
  if (ctx.terrain && typeof document !== 'undefined') Promise.all([import('../../personnages/animaux.js'), import('../../personnages/dromadaire.js')]).then(([{ creerAne, creerChat, creerMouton, creerPoule }, { creerDromadaire }]) => { const F = { ane: creerAne, mouton: creerMouton, dromadaire: creerDromadaire }; for (const [f, x, z, a, g] of BETES_PORTE) bete(F[f], x, z, a, { graine: g }); for (const [f, s, c, d, a, g] of BETES_BORD) { const q = long(PISTE, s); bete(F[f], q.x + q.dz * d * c, q.z - q.dx * d * c, a, { graine: g, broute: g % 2 === 1 }); } bete(creerAne, -49.4, 277.6, 2.2, { graine: 4 }); bete(creerAne, 14.6, 176.4, 0.7, { graine: 9, broute: true }); bete(creerMouton, -30.6, 219.5, 1, { graine: 2, broute: true }); bete(creerMouton, -32.4, 221.6, 2.4, { graine: 7, broute: true }); bete(creerMouton, -29.2, 222.8, 4, { graine: 5 }); bete(creerPoule, 1.4, 211.6, 1, { graine: 3 }); bete(creerPoule, 0.3, 217, 3, { graine: 8 }); const c = ruelle.find((S) => /jarres/.test(S.nom)); if (c) bete(creerChat, c.x + Math.sin(c.a) * 0.7 - Math.cos(c.a) * 1.3, c.z + Math.cos(c.a) * 0.7 + Math.sin(c.a) * 1.3, c.a, { graine: 6 }); }).catch((e) => console.warn('Décors : bêtes', e.message)); // chargées à part : les contrôles hors navigateur n'en ont pas besoin

  const pigeons = creerVolee(PIGEONS, (x, z) => H(x, z) + 0.01, { taille: 0.8, couleur: 0x343841, distance: 3.6, revient: 14 }); groupe.add(pigeons.groupe);

  const enseignes = creerEnseignesVille(ctx, parent); groupe.add(enseignes.groupe);

  parent?.add(groupe); let assis = false; // le relief des rues n'est réglé qu'après la pose : tout s'assoit à la première image, pendant le chargement
  return {
    groupe, ville, abords, debord, betes, badauds: BADAUDS, porte, enseignes, etats: porte.etats, scenes: ville.lots.length + abords.lots.length, manquantes: RUELLE.length - ruelle.length, objets: ville.objets + abords.objets,
    maj(oeil, dt = 0) {
      const tout = dt === true, pas = tout ? 0 : dt; if (!assis) { assis = true; ville.asseoir(); abords.asseoir(); } ville.maj(oeil, tout); abords.maj(oeil, tout); porte.maj(oeil, pas, tout); enseignes.maj(oeil); if (ctx.camera) debord.maj(ctx.camera, tout); const pres = Math.hypot(oeil.x - 32, oeil.z + 2) < 60; pigeons.groupe.visible = pres; if (pres) pigeons.maj(pas, oeil);
      ornieres.visible = tout || Math.abs(oeil.x) > 150 || oeil.z < -135 || oeil.z > 84 || oeil.y > 18; // de l’intérieur des murs, la piste ne se voit pas
      ville.groupe.visible = Math.abs(oeil.x) < 230 && Math.abs(oeil.z) < 210;
      for (let i = 0; i < betes.length; i++) { const q = betes[i], d = (oeil.x - q.x) ** 2 + (oeil.z - q.z) ** 2; q.b.groupe.visible = d < 6400; if (d < 3000 && (q.age += pas) > 0.05) { q.b.maj(Math.min(q.age, 0.1), repos); q.age = 0; } }
    },
  };
}
