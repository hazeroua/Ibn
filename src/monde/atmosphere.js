/**
 * Choisit l'image selon l'heure et le lieu : étalonnage (coeur/rendu/ambiances.js) et poussière dans l'air.
 * Tout se fond : on ne voit jamais de bascule en entrant dans un souk ou quand la nuit tombe.
 *
 * Pour donner son air à un nouveau lieu : une ligne dans LIEUX.
 */
import { EMPRISES, SOL } from './batiments/plan.js';
import { declarerToiles } from './clarte.js';
import { MATIERES } from '../coeur/matieres.js';
import { creerPlafonds } from '../coeur/plafonds.js';

/** Relève une fois les toiles tendues au-dessus des rues : morceaux presque à plat, en matière « toile ». Une étape par morceau de ville. */
function* releverToiles(scene) {
  const l = [], objets = [];
  scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh) objets.push(o); });
  for (const o of objets) {
    const g = o.geometry, fixe = o.material?.defines?.MAT_FIXE === MATIERES.toile, m = g?.attributes?.aMat, P = g?.attributes?.position;
    if (!P || P.isInterleavedBufferAttribute || (!fixe && !(m && o.material?.name === 'decor'))) continue;
    const I = g.index?.array, n = I ? I.length : P.count, e = o.matrixWorld.elements, p = P.array, a = m?.array;
    for (let i = 0; i < n; i += 3) {
      if (i % 24576 === 24573) yield;
      const A = (I ? I[i] : i) * 3, B = (I ? I[i + 1] : i + 1) * 3, C = (I ? I[i + 2] : i + 2) * 3; if (!fixe && a[A / 3] !== MATIERES.toile) continue;
      const u = p[B] - p[A], v = p[B + 1] - p[A + 1], w = p[B + 2] - p[A + 2], U = p[C] - p[A], V = p[C + 1] - p[A + 1], W = p[C + 2] - p[A + 2];
      const plat = Math.abs(w * U - u * W) / 2, vrai = Math.hypot(v * W - w * V, w * U - u * W, u * V - v * U) / 2; if (plat < 0.002 || plat < vrai * 0.7) continue;
      const x = (p[A] + p[B] + p[C]) / 3, y = (p[A + 1] + p[B + 1] + p[C + 1]) / 3, z = (p[A + 2] + p[B + 2] + p[C + 2]) / 3;
      l.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], plat);
    }
    yield;
  }
  return new Float32Array(l);
}

/** Tout le relevé, à avancer un peu à chaque image : fait d'un bloc, il arrêtait le titre plus d'une seconde. */
function* relever(ctx) {
  const l = yield* releverToiles(ctx.scene); declarerToiles(l); yield;
  ctx.plafondToile = yield* creerPlafonds(l, ctx.terrain); yield;
  ctx.evenements?.emettre('releves-finis'); // plus personne ne relit les murs : coeur/optique peut en rendre la copie
}
const PART = 5; // millisecondes de relevé par image

/** zone [x0, x1, z0, z1], plafond (m au-dessus du sol), ambiance de jour, poussière. */
const LIEUX = [
  { zone: EMPRISES.souk, plafond: 6.4, ambiance: 'souk', poussiere: 0.007, amincir: 0.02 },
  { zone: [-46, 9.4, -2.2, 22], plafond: 11, ambiance: 'mosquee', poussiere: 0.024, amincir: 0.01 }, // salle de la Zitouna : la poussière dans les rayons du mihrab
  { zone: [88.4, 97.2, 16.4, 26.6], plafond: 5.2, ambiance: 'mosquee', poussiere: 0.02, amincir: 0.01 }, // mosquée des Andalous
];
const DEHORS = { poussiere: 0.0006, doree: 0.0011, amincir: 0.09 };

export function creerAtmosphere(ctx, rendu) {
  const soleil = { lumiere: ctx.ciel.lumiere, densite: 0, sol: SOL, amincir: 0.1, contact: 0 }, u = ctx.scene.userData;
  u.air = { densite: 0, soleil };
  let net = true, toiles = 90, releve = null; // images avant le relevé : la ville est alors montée
  return {
    maj(dt) {
      const p = ctx.camera.position, h = ctx.temps.heure, nuit = ctx.ciel.nuit;
      if (toiles > 0 && --toiles === 0) releve = relever(ctx);
      if (releve) { const fin = performance.now() + PART; let r; do r = releve.next(); while (!r.done && performance.now() < fin); if (r.done) releve = null; }
      let lieu = null;
      for (const l of LIEUX) if (p.x > l.zone[0] && p.x < l.zone[1] && p.z > l.zone[2] && p.z < l.zone[3] && p.y < SOL + l.plafond) lieu = l;
      const basse = (h > 5.4 && h < 8) || (h > 16 && h < 18.8);
      u.ambiance = nuit > 0.55 ? 'nuit_monde' : lieu ? lieu.ambiance : ctx.meteo?.gris > 0.5 ? 'orage' : basse ? 'dore' : 'jour';
      u.ambianceFondu = net ? 0 : lieu || nuit > 0.55 ? 1.6 : 4;
      const but = (lieu ? lieu.poussiere : (basse ? DEHORS.doree : DEHORS.poussiere) * (ctx.meteo?.poussiere ?? 1)) * (1 - nuit * 0.6), k = net ? 1 : 1 - Math.exp(-dt * 1.4);
      soleil.densite += (but - soleil.densite) * k; soleil.amincir += ((lieu ?? DEHORS).amincir - soleil.amincir) * k;
      soleil.contact = 0.62 * (1 - nuit) * (1 - Math.min(1, ctx.meteo?.gris ?? 0)); // ombre au ras des choses : seulement quand il y a du soleil
      net = false;
    },
    /** Après un saut dans l'espace ou dans le temps : aucun fondu. */
    regler() { net = true; rendu.adapter(); },
  };
}
