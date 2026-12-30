// Modeleur générique des quadrupèdes à partir d'une fiche de sections (dromadaire, chèvre, mouton, chat).
import { Batisseur, MATIERES, eclat, niveau, nuance, teinte, virer } from './batisseur.js';
import { planOs, MEMBRES } from './quadrupede.js';
import { TAU, adoucir, bosse, courbeDouce, hasard } from './maths.js';
import { vetirDePres } from './toison.js';
import { bruit } from './cheval_chair.js';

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
  const c = Math.cos(a);
  return [Math.sin(a) * (courbeDouce(S, z, 2) + e), courbeDouce(S, z, 1) + c * (courbeDouce(S, z, c > 0 ? 3 : 4) + e), z];
}

/** Garde une section sur deux pour la foule, extrémités comprises. */
const alleger = (l, detail) => (detail ? l : l.filter((_, i) => i % 2 === 0 || i === l.length - 1));

/**
 * f : { mesures, corps, cou:[[y,z,rx,avant,arriere,incl,os]], tete:[[l,rx,av,ar]], nuque:[y,z], incl,
 *       ant:[[y,z,rx,av,ar,seg]], post, couleurs:{robe,ventre,dos,bas,sabot,nez,oeil}, laine, peindre(z,h,k,a), plus(b, outils) }
 * seg : 0 tronc/haut, 0.5 mélange, 1 haut, 1.5, 2 milieu, 2.5, 3 canon ou boulet, etc.
 * poils : zones de mèches (toison.js) ; avec elles, la bête vue de près a une seule peau tendue sur ses muscles.
 * gonfle : [épaisseur, bosses, retombée sous le ventre] en mètres : volume du poil quand les mèches n'y sont pas.
 * ras : poil court et fin de petite bête (chien, chat) ; tête et pattes sont presque lisses chez toutes.
 * laine : relief de toison (0 à 1) ; peindre : retouche le triplet k, h = 1 sur le dos et -1 sous le ventre.
 */
export function modelerBete(f, detail = 2) {
  const m = f.mesures, b = new Batisseur(planOs(m).map((l) => l[0])), c = f.couleurs, peser = peserCorps(m), sub = niveau(detail, 1, 1, 2), n = niveau(detail, 7, 12, 20);
  const dos = c.dos || nuance(c.robe, '#2a1712', 0.2), ventre = c.ventre || c.robe, hv = m.hanche[1], laine = detail ? f.laine || 0 : 0;
  const ras = MATIERES.poil + 0.2; b.matiere = f.laine ? MATIERES.laine + 0.45 : MATIERES.poil + (f.ras ? 0.1 : 0); const robeM = b.matiere; b.parCouleur = { [c.oeil || '#1a0f0c']: MATIERES.oeil, [c.sabot]: MATIERES.cuir, [c.nez]: MATIERES.cuir };
  b.ombrage = (x, y) => 1 - 0.16 * adoucir(hv * 0.82, hv * 0.5, y);
  // Toison : grosses boucles rondes, en relief et en lumière.
  const boucle = (a, y, z) => Math.sin(a * 6 + z * 21) * Math.cos(z * 34 + a * 2.5) + 0.5 * Math.sin(a * 11 - z * 27 + y * 9);
  const toison = (p, a, k) => { const w = boucle(a, p[1], p[2]); virer(k, w < 0 ? nuance(c.robe, '#6b4630', 0.55) : '#ffffff', (w < 0 ? 0.3 : 0.12) * Math.abs(w)); };
  // Sans mèches, le corps prend le volume du poil ; la matière en effiloche le contour (matiere.js, décimale 0,4)
  const gonfler = f.gonfle && detail < 2 ? (a, q) => { const [e, w, s] = f.gonfle, h = Math.cos(a), x = Math.sin(a) * q.rx, y = q.c[1] + h * q.av, v = bruit(x * 13 + 7, y * 13, q.c[2] * 13) - 0.5; return 1 + (e + 2 * w * v + (s || 0) * adoucir(0.1, -0.7, h)) / Math.max(0.05, h > 0 ? q.av : q.ar); } : null;
  const pres = detail > 1 && f.poils ? vetirDePres(b, f, c, dos, ras) : null;
  if (!pres) {
  b.zone = 'corps'; if (gonfler) b.matiere = (f.laine ? MATIERES.laine : MATIERES.poil) + 0.4;
  b.fuseau(alleger(f.corps, detail).map(([z, y, rx, av, ar]) => ({ c: [0, y, z], rx, av, ar })), {
    n, sub, axe: 'z', couleur: c.robe, pli: 120, os: (x, y, z) => peser(z), forme: gonfler ?? (laine ? (a, q) => 1 + 0.045 * laine * boucle(a, q.c[1], q.c[2]) : null),
    nuancer(q, a, p, k) {
      const h = Math.cos(a);
      virer(k, dos, 0.8 * adoucir(0.6, 1, h)); virer(k, ventre, 0.9 * adoucir(-0.15, -0.85, h));
      if (f.peindre) f.peindre(p[2], h, k, a);
      if (laine) toison(p, a, k);
    },
  });
  b.zone = 'cou'; if (gonfler) b.matiere = (f.laine ? MATIERES.laine : MATIERES.poil) + 0.45;
  b.fuseau(alleger(f.cou, detail).map(([y, z, rx, av, ar, incl, os]) => ({ c: [0, y, z], rx, av, ar, incl, os })), {
    n: niveau(detail, 6, 9, 16), sub, couleur: c.cou || c.robe, bas: false, pli: 120, forme: gonfler ? (a, q) => 1 + (gonfler(a, q) - 1) * 0.75 : laine ? (a, q) => 1 + 0.05 * laine * boucle(a, 0, q.c[1]) : null,
    nuancer(q, a, p, k) { const h = Math.cos(a); virer(k, dos, 0.7 * adoucir(-0.55, -1, h)); virer(k, ventre, 0.5 * adoucir(0.4, 1, h)); if (laine) toison(p, a, k); },
  });
  }
  const si = Math.sin(f.incl), co = Math.cos(f.incl);
  // Repère de la tête : l le long du museau, v vers le chanfrein.
  const surTete = (l, v, x = 0) => [x, f.nuque[0] - co * l - si * v, f.nuque[1] - si * l + co * v];
  const bout = f.tete[f.tete.length - 1][0];
  if (!pres) {
  b.zone = 'tete'; b.matiere = ras;
  b.fuseau(alleger(f.tete, detail).map(([l, rx, av, ar]) => ({ c: surTete(l, 0), rx, av, ar, incl: f.incl, os: 'tete' })), {
    n: niveau(detail, 6, 9, 16), sub: f.grand ? 1 : sub, couleur: c.face || c.robe, pli: 120, haut: 'rond', bas: true,
    nuancer(q, a, p, k) { const l = -(p[1] - f.nuque[0]) * co - (p[2] - f.nuque[1]) * si; virer(k, c.nez, adoucir(bout * 0.66, bout * 0.92, l)); if (f.masque) f.masque(l / bout, a, k); },
  });
  b.zone = 'membre';
  for (const [i, nom] of MEMBRES.entries()) {
    const l = i < 2 ? m.ant : m.post, s = i % 2 ? -1 : 1, x = s * l.x, R = i < 2 ? f.ant : f.post;
    const chaine = [i < 2 ? 'poitrail' : 'bassin', 'haut' + nom, 'milieu' + nom, ...(i > 1 ? ['canon' + nom] : []), 'boulet' + nom, 'sabot' + nom];
    const A = R.map(([y, z, rx, av, ar, q, coul]) => {
      const k = Math.floor(q), t = q - k;
      return { c: [x * (q < 0.1 ? 0.62 : q < 0.7 ? 0.9 : 1), y, z], rx: q < 0.1 ? rx * 0.85 : rx, av: q < 0.1 ? av * 0.7 : av, ar: q < 0.1 ? ar * 0.7 : ar, os: t > 0.01 ? [chaine[k], 1 - t, chaine[k + 1], t] : chaine[k], coul: c[coul || 'robe'] || coul };
    });
    b.fuseau(alleger(A, detail), { n: niveau(detail, 4, 6, 10), sub: f.grand ? 1 : sub, bas: 'rond', haut: true, fondre: true, nuancer: (q, a, p, k) => eclat(k, 1 + 0.08 * Math.sin(a) * s) });
  }
  b.zone = ''; b.matiere = robeM;
  b.souder('corps', 'cou', f.fondu * 1.2); b.souder('corps', 'membre', f.fondu); b.souder('cou', 'tete', f.fondu * 0.5);
  }
  b.matiere = ras;
  if (f.oeil) for (const s of [1, -1]) {
    const p = surTete(f.oeil[0], f.oeil[1], s * f.oeil[2]), r = f.oeil[3];
    b.boule(p, r * 0.6, r, r, c.oeil || '#1a0f0c', 'tete', niveau(detail, 4, 6, 12), niveau(detail, 3, 4, 8));
    if (detail > 1) b.boule([p[0] + s * r * 0.52, p[1] + r * 0.4, p[2] + r * 0.35], r * 0.12, r * 0.17, r * 0.17, '#ffffff', 'tete', 6, 4);
    if (pres && f.pupille) b.boule([p[0] + s * r * 0.36, p[1] - r * 0.05, p[2] + r * 0.18], r * 0.3, r * 0.24, r * 0.62, '#120c0a', 'tete', 10, 6); // pupille couchée des chèvres
    if (pres && f.amande) for (const [v, q] of [[0.7, 'paupieres'], [-0.86, 'tete']]) { const e = surTete(f.oeil[0] - r * 0.5, f.oeil[1] + r * v, s * f.oeil[2] * 0.93); b.boule(e, r * 0.72, r * 0.56, r * 1.18, nuance(c.robe, '#1a1210', v > 0 ? 0.1 : 0.05), q, 14, 9); } // œil en amande, enfoncé entre ses paupières
    if (detail && f.paupiere !== false) b.boule([p[0] + s * r * 0.02, p[1] + r * (pres ? 0.4 : 0.95), p[2] - r * 0.1], r * (pres ? 0.61 : 0.62), r * (pres ? 0.62 : 0.42), r * (pres ? 1.04 : 1.15), pres ? c.face || c.robe : dos, 'paupieres', niveau(detail, 4, 5, 10), niveau(detail, 3, 3, 6));
  }
  if (f.oreille) for (const s of [1, -1]) {
    const e = m.oreille, [dx, dy, dz, w] = f.oreille, creux = c.oreille || nuance(c.robe, '#e0a090', 0.4), P = (t, rx, av) => ({ c: [s * (e[0] + dx * t), e[1] + dy * t, e[2] + dz * t], rx: w * rx, av: w * av });
    b.fuseau([P(-0.08, 0.6, 0.45), P(0.3, 0.98, 0.56), P(0.62, 0.86, 0.48), P(0.9, 0.42, 0.26), P(1.02, 0.08, 0.08)], { n: niveau(detail, 4, 5, 10), sub, couleur: c.face || c.robe, bas: false, os: s > 0 ? 'oreilleG' : 'oreilleD', forme: (a) => 1 - 0.45 * bosse((Math.cos(a) - 1) ** 2, 0.3), nuancer: (q, a, p, k) => virer(k, creux, adoucir(0.72, 0.97, Math.cos(a))) });
  }
  b.matiere = f.laine ? MATIERES.laine + 0.4 : robeM;
  // Queue qui part à l'horizontale : construite le long de son tracé, sinon ses anneaux se retournent
  if (f.queue && f.ras) { const Q = f.queue.map((q) => teinte(c[q[4] || 'robe'])), fin = Q.length - 1; b.meche(f.queue.map(([y, z, w, os]) => [0, y, z, w, os]), { n: niveau(detail, 4, 6, 10), sub: niveau(detail, 1, 1, 3), couleur: '#ffffff', nuancer(t, a, p, k) { const x = Math.min(fin - 1e-4, Math.max(0, t * fin)), i = Math.floor(x); for (let j = 0; j < 3; j++) k[j] = Q[i][j] + (Q[i + 1][j] - Q[i][j]) * (x - i); } }); }
  else if (f.queue) b.fuseau(f.queue.map(([y, z, w, os, coul]) => ({ c: [0, y, z], rx: w, av: w, os, coul: c[coul || 'robe'] || coul })), { n: niveau(detail, 4, 6, 10), sub: niveau(detail, 1, 1, 3), fondre: true, pli: 120, forme: laine ? (a, q) => 1 + 0.07 * boucle(a, 0, q.c[1]) : null });
  if (f.plus) f.plus(b, { surTete, peser, surface: (z, a, e) => surfaceSections(f.corps, z, a, e), TAU }, detail);
  return pres ? pres(b.geometrie(), hasard(7)) : b.geometrie();
}
