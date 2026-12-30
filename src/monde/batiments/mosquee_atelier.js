// Atelier des intérieurs de mosquée : ce qui se voit de dedans, avec ses propres matières (mosquee_matieres.js), hors des quartiers de la
// ville. Les murs du dehors, les collisions et les lampes restent au chantier commun ; on dessine ici avec les mêmes outils et le même repère.
//   const A = ouvrirAtelier(B, { x0, x1, tranches })   A.en(x) choisit la tranche ; A.g : toujours visible ; A.d : de près seulement
//   installerInterieurs(ctx) → { groupe, pretes, maj(camera) }   appelé une fois la ville bâtie
import * as THREE from 'three';
import { Maille } from './maille.js';
import { MQ, creerMatiereMosquee, lesUniformes, poserSuie, preparerMatieres } from './mosquee_matieres.js';
import { creerColonnes } from './mosquee_colonnes.js';
import { SALLE } from './mosquee_plan.js';

const ateliers = [], PRES = 13;
/** Matière de mosquée prête à poser : nom, clarté, teinte, drapeaux de fil du bois. */
export function mq(nom, k = 1, teinte = null, drapeaux = 0) { const c = teinte ? [teinte[0] * k, teinte[1] * k, teinte[2] * k] : [k, k, k]; c.m = MQ[nom] + drapeaux; return c; }

export function ouvrirAtelier(B, { x0, x1, tranches = 1, suie = false, portee = Infinity, zone = null }) {
  B.repere.matieres.q = MQ.chaux; const L = []; for (let i = 0; i < tranches; i++) L.push({ g: new Maille(B.repere, { couche: 'q' }), d: new Maille(B.repere, { couche: 'q' }) });
  const A = { L, x0, x1, suie, portee, zone, centre: B.monde(0, 0, 0), g: L[0].g, d: L[0].d, colonnes: [], lampes: [], tisses: { P: [], N: [], U: [], K: [], M: [] }, repere: B.repere,
    en(x) { const t = L[Math.min(tranches - 1, Math.max(0, Math.floor((x - x0) / (x1 - x0) * tranches)))]; A.g = t.g; A.d = t.d; return A; },
    /** Quadrilatère d'étoffe ou de natte : quatre points locaux, quatre points d'image en mètres, une couleur. */
    tisser(a, b, c, d, ua, ub, uc, ud, k) {
      const e = B.repere.e, T = A.tisses, p = (v) => [e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]], q = [p(a), p(b), p(c), p(d)], u = [ua, ub, uc, ud], x = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], y = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1;
      for (const i of [0, 1, 2, 0, 2, 3]) { T.P.push(...q[i]); T.N.push(n[0] / l, n[1] / l, n[2] / l); T.U.push(...u[i]); T.K.push(k[0], k[1], k[2]); T.M.push(k.m); }
    } };
  ateliers.push(A); return A;
}

const DEVANT = -5;
/** Dedans, la mosquée se dessine avant la ville : ses murs cachent alors le dehors, que la carte graphique n'a plus à colorier. Dehors, c'est l'inverse. */
function ordonner(t, dedans) { const o = dedans ? DEVANT : 1; if (t.g.renderOrder === o) return; t.g.renderOrder = o; if (t.colonnes) t.colonnes.groupe.renderOrder = o; }
/** Distance d'un point à un rectangle du sol. */
export const horsZone = (z, p) => Math.hypot(Math.max(z.x0 - p.x, 0, p.x - z.x1), Math.max(z.z0 - p.z, 0, p.z - z.z1));

export function installerInterieurs(ctx) {
  const groupe = new THREE.Group(), mat = creerMatiereMosquee(), matUv = creerMatiereMosquee('uv'), L = []; groupe.name = 'interieurs-mosquees';
  for (const A of ateliers) {
    const lot = { g: new THREE.Group(), fins: [], centre: A.centre, portee: A.portee, zone: A.zone, colonnes: null }; if (A.suie) poserSuie(A.lampes);
    const mettre = (m, ombre) => { if (!m.n) return null; const g = m.geometrie(); g.computeBoundingBox(); const o = new THREE.Mesh(g, mat); o.castShadow = ombre; o.receiveShadow = true; o.matrixAutoUpdate = false; lot.g.add(o); m.pos = m.nor = m.cou = m.mat = null; m.n = m.place = 0; return o; };
    for (const t of A.L) { mettre(t.g, true); const f = mettre(t.d, false); if (f) lot.fins.push({ o: f, b: f.geometry.boundingBox }); }
    const T = A.tisses; if (T.P.length) { const g = new THREE.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), k)); a('position', T.P, 3); a('normal', T.N, 3); a('uv', T.U, 2); a('color', T.K, 3); a('aMat', T.M, 1); g.computeBoundingSphere(); const o = new THREE.Mesh(g, matUv); o.receiveShadow = true; o.matrixAutoUpdate = false; lot.g.add(o); A.tisses = null; }
    if (A.colonnes.length) { lot.colonnes = creerColonnes(A.colonnes); lot.g.add(lot.colonnes.groupe); }
    groupe.add(lot.g); L.push(lot);
  }
  ateliers.length = 0; ctx.scene.add(groupe);
  return {
    groupe, pretes: preparerMatieres(ctx.renderer),
    maj(camera) { lesUniformes().mqHeure.value = ctx.temps?.heure ?? 12; const p = camera.position; for (let i = 0; i < L.length; i++) { const t = L[i], vu = t.zone ? horsZone(t.zone, p) < 16 : Math.hypot(p.x - t.centre.x, p.z - t.centre.z) < t.portee; if (t.g.visible !== vu) t.g.visible = vu; if (!vu) continue; ordonner(t, p.y < t.centre.y + 7 && (t.zone ? horsZone(t.zone, p) === 0 && p.z > SALLE.z0 : Math.hypot(p.x - t.centre.x, p.z - t.centre.z) < 5.4)); for (let k = 0; k < t.fins.length; k++) { const f = t.fins[k]; f.o.visible = f.b.distanceToPoint(p) < PRES; } t.colonnes?.maj(p); } },
    liberer() { groupe.removeFromParent(); groupe.traverse((o) => { o.geometry?.dispose(); o.dispose?.(); }); mat.dispose(); matUv.dispose(); },
  };
}
