// Gros plan : tête et mains subdivisées, vrais yeux, poils brin par brin. Trois à cinq maillages partagent le
// squelette du personnage ; ils ne sont fabriqués et montrés que lorsqu'un visage remplit l'image.
import * as THREE from 'three';
import { NOMS_EXPRESSIONS } from './donnees.js';
import { normales, teteFine } from './subdiviser.js';
import { sculpterTete } from './tete.js';
import { poserMembres } from './mains.js';
import { matierePeau } from './peau.js';
import { geometrieYeux, matiereOeil } from './oeil.js';
import { peigner } from './chevelure.js';
import { poserBrins } from './brins.js';
import { adoucir } from './maths.js';

const g2 = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
/** Zones de la peau, en un point du visage de référence : pores, brillance, minceur, lèvres. */
function zones(x, y, z, o, age, z4) {
  const a = Math.abs(x), f = adoucir(0.0, 0.03, z), oeil = Math.hypot(a - 0.0298, (y - 1.641) * 1.25), paupiere = adoucir(0.021, 0.015, oeil) * f, nez = g2(a, y - 1.604, 0.019, 0.018) * f, aile = g2(a - 0.0155, y - 1.597, 0.0055, 0.007) * f;
  const lv = Math.hypot(a / 0.0245, (y - (1.5748 + 0.0012 * Math.cos(a * 260))) / 0.0092), levre = adoucir(1.08, 0.9, lv) * f, oreille = adoucir(0.074, 0.08, a) * adoucir(1.585, 1.6, y) * adoucir(1.685, 1.67, y) * adoucir(0.035, 0.015, z);
  z4[o] = Math.max(0, (0.55 + 0.75 * nez + 0.35 * g2(a - 0.036, y - 1.605, 0.018, 0.02) * f + 0.25 * age) * (1 - 0.85 * paupiere) * (1 - levre) * (1 - 0.6 * oreille));
  z4[o + 1] = 0.16 + 0.42 * nez + 0.22 * g2(a, y - 1.685, 0.04, 0.02) * f + 0.2 * g2(a - 0.045, y - 1.622, 0.014, 0.012) + 0.5 * paupiere * adoucir(0.0175, 0.0148, Math.hypot(a - 0.0298, y - 1.642, z - 0.078)) + 0.12 * paupiere + levre * (y < 1.5745 ? 0.42 : 0.24) - 0.1 * age;
  z4[o + 2] = Math.min(1, oreille + 0.3 * aile + 0.1 * paupiere);
  z4[o + 3] = levre;
}

const cache = new Map();
/** Géométries d'un gros plan (gardées par tenue). fourrures : anneaux de col et de bonnet. */
export function sculpterGrosPlan(t, rang, fourrures) {
  const cle = JSON.stringify(t); let G = cache.get(cle); if (G) return G;
  const lots = [], b = { _os: (n) => rang.get(n), brut: (q) => lots.push(q) }, q = teteFine(t.visage.forme), age = t.visage.age || 0;
  sculpterTete(b, t, 4); poserMembres(b, t, 4, t.manches.longue === false);
  const n = lots.reduce((s, l) => s + l.n, 0), p = new Float32Array(3 * n), no = new Float32Array(3 * n), c = new Float32Array(3 * n), r = new Float32Array(4 * n), z = new Float32Array(4 * n), si = new Uint8Array(4 * n), sw = new Float32Array(4 * n), index = [];
  let d = 0;
  for (const l of lots) {
    p.set(l.p, 3 * d); no.set(l.no, 3 * d); c.set(l.c, 3 * d); si.set(l.si, 4 * d); sw.set(l.sw, 4 * d); for (const i of l.index) index.push(i + d);
    for (let i = 0; i < l.n; i++) {
      const o = 4 * (i + d), main = !l.r; if (l.r) { r[o] = l.r[3 * i]; r[o + 1] = l.r[3 * i + 1]; r[o + 2] = l.r[3 * i + 2]; } r[o + 3] = age;
      if (l.bouche) { z[o + 1] = 0.3; r[o] = r[o + 1] = 2; } else if (main) { z[o] = 0.6 + 0.5 * age; z[o + 1] = 0.12 + (l.ongle ? 0.6 * l.ongle[i] : 0); z[o + 2] = l.ongle ? 0.25 * l.ongle[i] : 0; r[o] = r[o + 1] = 2; } else zones(q.canon[3 * i], q.canon[3 * i + 1], q.canon[3 * i + 2], o, age, z);
    }
    d += l.n;
  }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(a, k);
  g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(no, 3)); g.setAttribute('color', F(c, 3)); g.setAttribute('aRide', F(r, 4)); g.setAttribute('aPeau', F(z, 4)); g.setAttribute('skinIndex', F(si, 4)); g.setAttribute('skinWeight', F(sw, 4));
  // Les expressions déplacent la peau et tournent ses normales : une paupière qui se ferme doit s'éclairer comme une paupière.
  const pos = [], nor = [], tete = lots[0].p, nt = q.nb, repos = normales(tete, q.index);
  for (let e = 0; e < NOMS_EXPRESSIONS.length; e++) {
    const D = new Float32Array(3 * n), N = new Float32Array(3 * n), P = new Float32Array(3 * nt);
    for (let i = 0; i < 3 * nt; i++) { D[i] = q.ecarts[e][i] * q.echelle; P[i] = tete[i] + D[i]; }
    const m = normales(P, q.index); for (let i = 0; i < 3 * nt; i++) N[i] = m[i] - repos[i];
    pos.push(F(D, 3)); nor.push(F(N, 3));
  }
  g.morphAttributes.position = pos; g.morphAttributes.normal = nor; g.morphTargetsRelative = true; g.setIndex(index); g.userData.triangles = index.length / 3;
  const { longs, courts } = peigner(q, t, rang, fourrures);
  G = { peau: g, yeux: geometrieYeux(q, t, { G: rang.get('oeilG'), D: rang.get('oeilD'), tete: rang.get('tete') }), longs: longs.geometrie(t.cheveux === 'boucles' ? 10 : 5), courts: courts.geometrie(3) };
  G.ombre = t.barbe === 'longue' || t.barbe === 'bouc' ? 0.2 : t.cheveux === 'boucles' ? 0.35 : 0.09; // une barbe courte n'est pas assez dense pour noircir le col
  G.triangles = Object.values(G).reduce((s, x) => s + (x?.userData ? x.userData.triangles : 0), 0);
  cache.set(cle, G);
  return G;
}

/** Pose un gros plan sur un personnage. Renvoie { maillages, triangles, montrer(oui), doser(k) }. */
export function monterGrosPlan(G, maille, expression, echelle, groupe) {
  const poser = (g, m) => { const x = new THREE.SkinnedMesh(g, m); x.bind(maille.skeleton, maille.bindMatrix); x.boundingSphere = maille.boundingSphere; x.boundingBox = maille.boundingBox; x.receiveShadow = true; return x; };
  const paraitre = { value: 1 }, brins = [], peau = poser(G.peau, matierePeau(paraitre)), yeux = poser(G.yeux, matiereOeil(paraitre)), l = [peau, yeux]; peau.morphTargetInfluences = expression; peau.castShadow = true;
  if (G.longs) brins.push(poserBrins(G.longs, maille, expression, { ombre: G.ombre })); if (G.courts) brins.push(poserBrins(G.courts, maille, expression, { ombre: 0, fondu: true })); l.push(...brins);
  for (const x of [peau, yeux]) { x.material.polygonOffsetFactor = -1; x.material.polygonOffsetUnits = -6; }
  for (const x of l) { x.scale.setScalar(echelle); groupe.add(x); }
  return { maillages: l, triangles: G.triangles, montrer(oui) { for (const x of l) x.visible = oui; },
    /** Place du gros plan par rapport au corps de jeu, encore dessiné dessous : 0 absent, 1 seul à l'image. */
    doser(k) { paraitre.value = k; for (const x of [peau, yeux]) x.material.polygonOffset = k < 1; for (const x of brins) x.doser(k); } };
}
