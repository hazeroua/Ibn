// Modeleur générique des quadrupèdes à partir d'une fiche de sections (dromadaire, chèvre, mouton, chat).
import { Batisseur, nuance } from './batisseur.js';
import { planOs, MEMBRES } from './quadrupede.js';
import { borner, mixer } from './maths.js';

/** Pesée du tronc selon z, entre la hanche et l'épaule. */
export function peserCorps(m) {
  const a = m.hanche[2], b = m.epaule[2], l = b - a;
  return (z) => {
    const t = (z - a) / l;
    if (t < 0.1) return 'bassin';
    if (t < 0.4) return ['bassin', 1 - (t - 0.1) / 0.3, 'tronc', (t - 0.1) / 0.3];
    if (t < 0.6) return 'tronc';
    if (t < 0.9) return ['tronc', 1 - (t - 0.6) / 0.3, 'poitrail', (t - 0.6) / 0.3];
    return 'poitrail';
  };
}

/** Point de la surface du corps (sections [z, y, largeur, haut, bas]) à l'angle a (0 = dos). */
export function surfaceSections(S, z, a, e = 0) {
  let i = 1;
  while (i < S.length - 1 && S[i][0] < z) i++;
  const A = S[i - 1], B = S[i], t = borner((z - A[0]) / (B[0] - A[0]), 0, 1), L = (k) => mixer(A[k], B[k], t), c = Math.cos(a);
  return [Math.sin(a) * (L(2) + e), L(1) + c * ((c > 0 ? L(3) : L(4)) + e), z];
}

/**
 * f : { mesures, corps, cou:[[y,z,rx,avant,arriere,incl,os]], tete:[[l,rx,av,ar]], nuque:[y,z], incl,
 *       ant:[[y,z,rx,av,ar,seg]], post, couleurs:{robe,ventre,dos,bas,sabot,nez,oeil}, n, relief, plus(b, outils) }
 * seg : 0 tronc/haut, 0.5 mélange, 1 haut, 1.5, 2 milieu, 2.5, 3 canon ou boulet, etc.
 */
export function modelerBete(f) {
  const m = f.mesures, b = new Batisseur(planOs(m).map((l) => l[0])), c = f.couleurs, n = f.n || 10, peser = peserCorps(m);
  const dos = c.dos || nuance(c.robe, '#2a1712', 0.2), ventre = c.ventre || c.robe, hv = m.hanche[1];
  b.ombrage = (x, y) => 1 - 0.16 * borner((hv * 0.8 - y) / (hv * 0.3), 0, 1);
  const teinte = (k) => (k === 0 ? dos : k >= Math.floor(n / 2) - 2 ? ventre : c.robe);
  b.fuseau(f.corps.map(([z, y, rx, av, ar]) => ({ c: [0, y, z], rx, av, ar })), {
    n, axe: 'z', forme: f.relief, couleur: f.peindre || ((i, j) => teinte(Math.min(j, n - 1 - j))), os: (i, j, p) => peser(p[2]),
  });
  b.fuseau(f.cou.map(([y, z, rx, av, ar, incl, os]) => ({ c: [0, y, z], rx, av, ar, incl, os })), { n: f.nCou || 8, forme: f.reliefCou, couleur: (i, j) => { const q = Math.min(j, 7 - j); return q >= 3 ? dos : c.cou || c.robe; }, bas: false });
  const si = Math.sin(f.incl), co = Math.cos(f.incl);
  // Repère de la tête : l le long du museau, v vers le chanfrein.
  const surTete = (l, v, x = 0) => [x, f.nuque[0] - co * l - si * v, f.nuque[1] - si * l + co * v];
  const lt = f.tete.length;
  b.fuseau(f.tete.map(([l, rx, av, ar]) => ({ c: surTete(l, 0), rx, av, ar, incl: f.incl, os: 'tete' })), { n: 8, couleur: (i) => (i >= lt - 2 ? c.nez : c.face || c.robe) });
  for (const [i, nom] of MEMBRES.entries()) {
    const l = i < 2 ? m.ant : m.post, x = (i % 2 ? -1 : 1) * l.x;
    const chaine = [i < 2 ? 'poitrail' : 'bassin', 'haut' + nom, 'milieu' + nom, ...(i > 1 ? ['canon' + nom] : []), 'boulet' + nom, 'sabot' + nom];
    const R = i < 2 ? f.ant : f.post;
    b.fuseau(R.map(([y, z, rx, av, ar, s, coul]) => {
      const k = Math.floor(s), t = s - k;
      return { c: [x * (s < 0.7 ? 0.9 : 1), y, z], rx, av, ar, os: t > 0.01 ? [chaine[k], 1 - t, chaine[k + 1], t] : chaine[k], coul: c[coul || 'robe'] || coul };
    }), { n: 6, bas: false, haut: true });
  }
  if (f.oeil) for (const s of [1, -1]) {
    const p = surTete(f.oeil[0], f.oeil[1], s * f.oeil[2]), r = f.oeil[3];
    b.boule(p, r * 0.6, r, r, c.oeil || '#1a0f0c', 'tete', 6, 4);
    b.boite([p[0] + s * r * 0.55, p[1] + r * 0.4, p[2] + r * 0.35], r * 0.2, r * 0.3, r * 0.3, '#ffffff', 'tete');
    b.boule([p[0] + s * r * 0.02, p[1] + r * 0.95, p[2] - r * 0.1], r * 0.62, r * 0.42, r * 1.15, dos, 'paupieres', 5, 3);
  }
  if (f.oreille) for (const s of [1, -1]) {
    const e = m.oreille, [dx, dy, dz, w] = f.oreille;
    b.fuseau([{ c: [s * e[0], e[1], e[2]], rx: w * 0.8, av: w * 0.5 }, { c: [s * (e[0] + dx * 0.5), e[1] + dy * 0.5, e[2] + dz * 0.5], rx: w, av: w * 0.55 }, { c: [s * (e[0] + dx), e[1] + dy, e[2] + dz], rx: w * 0.12, av: w * 0.12 }], { n: 5, couleur: (i, j) => (j === 0 || j === 4 ? c.oreille || nuance(c.robe, '#e0a090', 0.4) : c.robe), os: s > 0 ? 'oreilleG' : 'oreilleD' });
  }
  if (f.queue) b.fuseau(f.queue.map(([y, z, w, os, coul]) => ({ c: [0, y, z], rx: w, av: w, os, coul: c[coul || 'robe'] || coul })), { n: 5 });
  if (f.plus) f.plus(b, { surTete, peser, surface: (z, a, e) => surfaceSections(f.corps, z, a, e) });
  const g = b.geometrie();
  g.userData.triangles = b.triangles;
  return g;
}
