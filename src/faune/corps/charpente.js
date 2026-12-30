// Charpente des bêtes sauvages : une fiche courte (mesures vraies, en mètres) devient squelette, volumes et pelage.
// S'appuie sur le modeleur des quadrupèdes (personnages/corps) ; le pelage de près est dans pelage.js.
import * as THREE from 'three';
import { MATIERES, lireDetail, munirDetail, niveau, nuance } from '../../personnages/corps/batisseur.js';
import { MATIERE_POIL, OMBRE_POIL } from '../../personnages/corps/matiere.js';
import { Poils } from '../../personnages/corps/poils.js';
import { modelerBete } from '../../personnages/corps/betes_corps.js';
import { animerQuadrupede, planOs } from '../../personnages/corps/quadrupede.js';
import { adoucir, mixer } from '../../personnages/corps/maths.js';
import { vetirPelage } from './pelage.js';

const cache = new Map();
export const garder = (cle, fn) => (n) => { const k = cle + '/' + n; if (!cache.has(k)) cache.set(k, fn(n)); return cache.get(k); };
export const choisir = (l, g) => l[Math.abs(Math.floor(g * 1.618 * 10)) % l.length];

/** Repère de la tête : l le long du museau, v vers le chanfrein, x de côté. */
export const repereTete = (nuque, incl) => { const s = Math.sin(incl), c = Math.cos(incl); return (l, v, x = 0) => [x, nuque[0] - c * l - s * v, nuque[1] - s * l + c * v]; };

/** Pied : sabot fendu, ou patte à coussinets. w : rayon du canon ; z : aplomb ; q : rang d'os du boulet. */
function pied(p, w, y, z, q) {
  if (p.sabot) return [[y * 1.45, z - w * 0.2, w * 1.06, w * 1.2, w * 1.15, q + 0.4, 'sabot'], [y * 0.5, z + w * 0.15, w * 1.2, w * 1.5, w * 1.2, q + 0.8, 'sabot'], [0, z + w * 0.3, w * 1.25, w * 1.75, w * 1.25, q + 1, 'sabot']];
  const l = p.patte, f = p.fin ?? 0.8; // fin : pied étroit et bas (lièvre) ou rond (lion)
  return [[l * 0.6 * f, z + l * 0.1, Math.max(w, l * 0.42 * f), Math.max(w, l * 0.52 * f), Math.max(w, l * 0.46 * f), q + 0.4, 'pied'], [l * 0.24 * f, z + l * 0.34, l * 0.5 * f, l * 0.78, l * 0.5, q + 0.8, 'pied'], [0, z + l * 0.34, l * 0.46 * f, l * 0.72, l * 0.46, q + 1, 'pied']];
}

/**
 * Sections d'un membre. p : { y, z : articulations (4 devant, 5 derrière), x : écart, haut : naissance dans le corps,
 * m : demi-épaisseur du muscle, w : rayon du canon, sabot | patte : longueur du pied }
 */
function devant(p) {
  const [c, g, b, s] = p.y, [zc, zg, zb, zs] = p.z, { m, w } = p;
  return [[p.haut, zc + 0.01, m * 0.52, m, m, 0], [mixer(c, p.haut, 0.12), zc, m * 0.52, m * 0.72, m * 0.76, 0.6], [mixer(c, g, 0.42), mixer(zc, zg, 0.42), w * 1.3, w * 1.55, w * 1.7, 1], [g + (c - g) * 0.1, zg, w * 1.05, w * 1.2, w * 1.2, 1.4], [g - (g - b) * 0.12, zg, w * 1.02, w * 1.16, w * 1.08, 1.7, 'bas'], [mixer(g, b, 0.6), mixer(zg, zb, 0.6), w * 0.78, w * 0.85, w * 0.98, 2, 'bas'], [b, zb, w * 0.98, w * 1.06, w * 1.14, 2.5, 'bas'], ...pied(p, w, s, zs, 3)];
}
function derriere(p) {
  const [h, g, j, b, s] = p.y, [zh, zg, zj, zb, zs] = p.z, { m, w } = p;
  return [[p.haut, zh, m * 0.56, m * 1.05, m * 1.1, 0], [mixer(h, g, 0.12), zh + 0.004, m * 0.62, m * 1.08, m * 1.06, 0.55], [mixer(h, g, 0.72), mixer(zh, zg, 0.6), m * 0.5, m * 0.72, m * 0.8, 1], [mixer(g, j, 0.3), mixer(zg, zj, 0.36), mixer(m * 0.4, w * 1.4, 0.4), mixer(m * 0.5, w * 1.6, 0.4), mixer(m * 0.55, w * 1.9, 0.4), 1.75], [mixer(g, j, 0.72), mixer(zg, zj, 0.74), w * 1.1, w * 1.25, w * 1.6, 2.1], [j, zj, w * 1.02, w * 1.18, w * 1.5, 2.5, 'bas'], [mixer(j, b, 0.45), mixer(zj, zb, 0.45), w * 0.85, w * 0.92, w * 1.05, 3, 'bas'], [b, zb, w * 1.0, w * 1.08, w * 1.14, 3.5, 'bas'], ...pied(p, w, s, zs, 4)];
}

/** L'œil : paupière sombre tout autour, iris, pupille large, et une paupière du haut qui cligne. */
function regard(b, T, d, [l, v, x, r], c, contour, peau) {
  b.parCouleur[c] = b.parCouleur['#0b0706'] = MATIERES.oeil;
  for (const s of [1, -1]) {
    const p = T(l, v, s * x), n = niveau(d, 5, 9, 16), m = niveau(d, 3, 5, 10); b.boule(p, r * 0.62, r, r, c, 'tete', n, m); if (!d) continue;
    b.boule([p[0] + s * r * 0.17, p[1], p[2] + r * 0.12], r * 0.5, r * 0.66, r * 0.66, '#0b0706', 'tete', n, m);
    const k = niveau(d, 6, 9, 16); b.meche(Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * Math.PI * 2; return [p[0] + s * r * 0.12, p[1] + Math.sin(a) * r * 0.86, p[2] + Math.cos(a) * r * (1.08 + 0.22 * Math.cos(a)), r * 0.26]; }), { n: 5, sub: 1, couleur: contour, os: 'tete' });
    b.boule([p[0] + s * r * 0.06, p[1] + r * 0.62, p[2] - r * 0.02], r * 0.66, r * 0.5, r * 1.12, peau, 'paupieres', niveau(d, 4, 7, 12), niveau(d, 3, 4, 7));
  }
}

/**
 * f : { nom, hanche:[y,z], epaule:[y,z], dos:[y,z], couche, corps, couOs, cou, nuque, incl, tete, oeil:[l,v,x,r],
 *       oreille:{ l, v, x, vers:[dx,dy,dz], w }, queueOs:[[y,z]x3], queue, ant, post, couleurs, peindre, masque, plus, fondu,
 *       poil(x, y, z) -> longueur en m, allures : réglages d'animerQuadrupede, hauteur, rayon, cle }
 */
export function dresser(f, options = {}) {
  const T = repereTete(f.nuque, f.incl), o = f.oreille, bout = f.tete[f.tete.length - 1][0], ma = T(bout * 0.3, -f.tete[2][3] * 0.55);
  const m = {
    hanche: [0, ...f.hanche], epaule: [0, ...f.epaule], dos: f.dos, cou: f.couOs, tete: f.nuque, machoire: [ma[1], ma[2]], oreille: T(o.l, o.v, o.x), oeil: T(f.oeil[0], f.oeil[1], f.oeil[2]), queue: f.queueOs, couche: f.couche,
    ant: { x: f.ant.x, y: f.ant.y, z: f.ant.z }, post: { x: f.post.x, y: f.post.y, z: f.post.z },
  };
  const c = { sabot: '#231a16', pied: f.couleurs.bas || f.couleurs.robe, ...f.couleurs };
  // Le cou entre dans le crâne au lieu de s'arrêter à la nuque ; les détails rapportés (yeux, truffe, cornes) ne portent pas de poil
  const fin = f.cou[f.cou.length - 1], q = T(bout * 0.2, 0), cou = [...f.cou, [q[1], q[2], f.tete[1][1] * 0.66, f.tete[1][2] * 0.66, f.tete[1][3] * 0.66, mixer(fin[5], -f.incl, 0.5), 'tete']];
  const plus = (b, k, d) => { const poil = b.matiere; b.matiere = MATIERES.cuir; regard(b, T, d, f.oeil, c.oeil, f.contour ?? '#1a110d', nuance(f.couleurs.face ?? f.couleurs.robe, '#20140e', 0.3)); f.plus?.(b, k, d); b.matiere = poil; };
  const fiche = { ...f, cou, oeil: null, plus, mesures: m, couleurs: c, oreille: [...o.vers, o.w], ant: devant(f.ant), post: derriere(f.post) };
  const graine = options.graine ?? 1, g = garder(f.cle ?? f.nom, (d) => modelerBete(fiche, d)), depart = lireDetail(options);
  const bete = animerQuadrupede(g(depart), m, { repos: false, ...f.allures, echelle: options.taille || f.echelle || 1 }, { rayon: f.rayon, graine });
  munirDetail(bete, g, depart);
  if (f.poil) {
    // Ras sur le museau, court sur les joues et les oreilles
    const si = Math.sin(f.incl), co = Math.cos(f.incl), large = f.tete[2][1] * 1.5, eo = m.oreille, lo = Math.hypot(...o.vers), yo = eo[1] + o.vers[1] * 0.12;
    vetirPelage(bete, (x, y, z) => {
      const dy = y - f.nuque[0], dz = z - f.nuque[1], l = -co * dy - si * dz, v = -si * dy + co * dz; let k = 1;
      if (l > 0 && l < bout * 1.1 && Math.abs(v) < large) k = mixer(0.75, 0.16, adoucir(0.1, 0.62, l / bout)) * (Math.hypot(l - f.oeil[0], v - f.oeil[1]) < f.oeil[3] * 1.7 ? 0.3 : 1);
      if (y > yo && Math.hypot(Math.abs(x) - eo[0], y - eo[1], z - eo[2]) < lo * 1.25) k = 0.22;
      return f.poil(x, y, z) * k;
    }, () => g(2));
  }
  if (f.meches) {
    const geo = garder((f.cle ?? f.nom) + '/meches', () => { const rang = new Map(planOs(m).map((e, i) => [e[0], i])), P = new Poils(rang); f.meches(P, T, (...a) => a.map((e) => (typeof e === 'string' ? rang.get(e) : e))); const r = P.geometrie(); r.morphAttributes = {}; return r; })(0);
    const p = new THREE.SkinnedMesh(geo, MATIERE_POIL); p.bind(bete.maille.skeleton, bete.maille.bindMatrix); p.boundingSphere = bete.maille.boundingSphere; p.boundingBox = bete.maille.boundingBox; p.scale.copy(bete.maille.scale); p.customDepthMaterial = OMBRE_POIL; p.castShadow = p.receiveShadow = true; p.name = 'meches'; bete.groupe.add(p); bete.meches = p;
  }
  bete.groupe.name = f.nom; bete.hauteur = f.hauteur;
  return bete;
}

/** Truffe : une petite boule brillante au bout du museau. */
export const truffe = (b, k, d, l, v, r, couleur = '#17110f') => b.boule(k.surTete(l, v), r, r * 0.85, r * 0.8, couleur, 'tete', niveau(d, 4, 6, 10), niveau(d, 3, 4, 7));
/** Moustaches : quelques brins, de près seulement. */
export function moustaches(b, k, d, l, v, x, long, couleur = '#d8cdb8') {
  if (d < 2) return;
  for (const s of [1, -1]) for (let i = -1; i < 2; i++) { const a = k.surTete(l - 0.004 * i, v, s * x); b.tige(a, [a[0] + s * long, a[1] + i * long * 0.22 - long * 0.12, a[2] - long * 0.3], long * 0.012, long * 0.004, couleur, 'tete', 3); }
}
/** Trait de la bouche, sombre, de chaque côté du museau. points : [l, v, x]. */
export function gueule(b, k, d, points, r, couleur = '#1d1412') {
  if (!d) return;
  for (const s of [1, -1]) b.meche(points.map(([l, v, x], i) => [...k.surTete(l, v, s * x), i === points.length - 1 ? r * 0.3 : r]), { n: 4, sub: 2, couleur, os: 'tete' });
}
