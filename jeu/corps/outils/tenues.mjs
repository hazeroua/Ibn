// Ce que portent les passants : voile et haïk, calotte, tablier de métier ; et l'assemblage d'une tenue complète.
import { adoucir, borner, mixer } from './maths.mjs';
import { PARTS, Piece, TAU, ZONES, babouche, burnous, cacher, ceinture, dessous, envelopper, meler, part, peserCape, peserComme, suivreBras, peserJupe, plisser, rayon, robe, tomber } from './habits.mjs';
import { lisiere, orienter, turban } from './tete.mjs';
import { RANG } from './squelette.mjs';

/** Tour du visage laissé libre par le voile, à la hauteur y : demi-angle vu du centre de la tête. */
export const ouverture = (m, y) => { const u = (y - (m.ye - 0.03)) / 0.098; return Math.abs(u) < 1 ? 0.98 * Math.sqrt(1 - u * u) : 0; };
/**
 * Voile : une seule étoffe, du sommet de la tête aux épaules, fermée sous le menton. `long` : le haïk, qui descend dans le dos et sur les bras.
 */
export function voile(c, H, m, o = {}) {
  const X = new Piece(ZONES.coiffe), n = o.n ?? 44, g = o.graine ?? 2, zc = 0.02, P = Float64Array.from(H.P, (x, i) => (i % 3 === 2 ? x - zc : x)), grand = !!o.long;
  const nue = envelopper(P, c.tris, (i) => c.poids[i] && P[3 * i + 1] > 0.6 && part(c.poids[i], PARTS.jambe) < 0.3, { y0: 0.55, y1: m.haut, pas: 0.01, n: 72 });
  const E = tomber(nue, { aisance: (y) => (y > 1.44 ? 0.011 : mixer(0.055, 0.02, adoucir(1.28, 1.42, y)) + 0.045 * adoucir(1.05, 0.8, y)), rentre: 0.28, evase: 0.02 }), pres = peserComme(c, H), lie = suivreBras(c, H), tete = [[RANG.tete, 1]], torse = [[RANG.torse, 1]];
  const cime = m.haut - 0.045, R = (y, a) => (y > cime ? rayon(E, cime, a) * Math.sqrt(Math.max(0.02, 1 - ((y - cime) / 0.06) ** 2)) : rayon(E, y, a));
  const bas = (a) => { const d = adoucir(0.35, -0.75, Math.cos(a)); return grand ? mixer(1.2, 0.6, d) : mixer(1.33, 1.22, d); }, epaules = 1.43, nh = 21, nb = grand ? 13 : 6, top = X.sommet(0, m.haut + 0.014, zc, tete); let av = null;
  for (let r = 1; r <= nh + nb; r++) {
    const l = [];
    for (let k = 0; k <= n; k++) {
      const y0 = r <= nh ? mixer(m.haut + 0.012, epaules, (r / nh) ** 1.15) : 0, a0 = r <= nh ? ouverture(m, y0) : 0, a = mixer(a0, TAU - a0, k / n), y = r <= nh ? y0 : mixer(epaules, bas(a), (r - nh) / nb);
      const pli = y < 1.5 ? Math.max(-0.004, 1.3 * plisser(a, y, 1.55, g)) : 0.0015 * Math.sin(11 * a + 40 * y + g), q = R(y, a) + pli, x = Math.sin(a) * q, z = Math.cos(a) * q + zc;
      let w = tete; if (y < 1.57) w = meler(tete, torse, adoucir(1.57, 1.46, y)); if (y < 1.47) w = meler(torse, pres(x, y, z), adoucir(1.47, 1.4, y));
      if (grand && y < 1.4) w = meler(w, peserCape(x, y), adoucir(-0.25, -0.6, Math.cos(a)) * adoucir(1.4, 1.28, y));
      if (y < 1.42) w = lie(x, y, z, w, y);
      l.push(X.sommet(x, y, z, w, 1, r === nh + nb ? 0.6 : 0, y > 1.5 ? 0.45 : 0.9));
    }
    if (av) X.coudre(av, l, false); else for (let k = 0; k < n; k++) X.t.push([top, l[k], l[k + 1]]); av = l;
  }
  return X;
}

/** Calotte de laine ou de feutre, posée haut sur le crâne. */
export function calotte(m, o = {}) {
  const X = new Piece(ZONES.coiffe), n = o.n ?? 26, w = [[RANG.tete, 1]], haut = m.haut + 0.012 + (o.haut ?? 0); let av = null;
  for (let r = -1; r < 7; r++) {
    const t = (Math.max(0, r) / 7) * 0.5 * Math.PI, l = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU, y0 = lisiere(m, a) + 0.03, C = (rayon(m.E, Math.min(y0, m.haut - 0.045), a) + (r < 0 ? 0.001 : 0.006)) * Math.cos(t) ** 0.5; l.push(X.sommet(Math.sin(a) * C, mixer(y0, haut, Math.sin(t)), Math.cos(a) * C + m.zc, w, r < 0 ? 0.6 : 1, 0, 0.15)); }
    if (av) X.coudre(av, l, true); av = l;
  }
  const q = X.sommet(0, haut, m.zc, w, 1, 0, 0.1); for (let i = 0; i < n; i++) X.t.push([av[i], q, av[(i + 1) % n]]); return X;
}

/** Tablier de cuir : un pan devant, de la poitrine aux genoux, tenu par la ceinture. */
export function tablier(c, H, E, o = {}) {
  const X = new Piece(ZONES.cuir), pres = peserComme(c, H, (w) => part(w, PARTS.bras) < 0.05), nr = 16, nk = 12; let av = null;
  for (let r = 0; r <= nr; r++) {
    const y = mixer(1.27, o.bas ?? 0.56, r / nr), large = mixer(0.5, 0.95, adoucir(1.22, 1.04, y)), l = [];
    for (let k = 0; k <= nk; k++) { const a = mixer(-large, large, k / nk), R = rayon(E, y, a) + 0.011 + Math.max(0, plisser(a, y, 1.15, o.graine ?? 1)), x = Math.sin(a) * R, z = Math.cos(a) * R; l.push(X.sommet(x, y, z, meler(pres(x, y, z), peserJupe(x, y), adoucir(1.02, 0.94, y)), 1, 0, 0.35)); }
    if (av) X.coudre(av, l, false); av = l;
  }
  return X;
}

/** t : { coupe, ourlet, poignet, manche, aisance, ceinture, manteau, tablier, coiffe, graine } -> pièces d'une tenue. */
export function habiller(c, H, m, t) {
  const serre = t.ceinture || t.tablier, bas = dessous(c, H, t.ourlet + 0.3), R = robe(c, H, { ourlet: t.ourlet, poignet: t.poignet, manche: t.manche ?? 0.07, aisance: t.aisance ?? 0.034, ceinture: serre, graine: t.graine, rangs: 15, evase: t.evase ?? 0.1, fente: t.fente }), L = [R.piece];
  if (t.tablier) L.push(tablier(c, H, R.E, { graine: t.graine, bas: Math.max(0.5, t.ourlet + 0.12) }));
  if (serre) { const C = ceinture(R.E, { n: 34 }); if (t.tablier) for (let i = 0; i < C.n; i++) { const r = Math.hypot(C.p[3 * i], C.p[3 * i + 2]), k = 1 + 0.012 / r; C.p[3 * i] *= k; C.p[3 * i + 2] *= k; } L.push(C); }
  if (t.manteau) L.push(burnous(R.E, H, c, { nu: 40, nr: 24, bas: 0.42, nc: 18, graine: t.graine + 3 }));
  if (t.coiffe === 'turban') L.push(turban(m, { n: 26, m: 7, tours: t.tours ?? 5, gros: t.gros ?? 1, graine: t.graine }));
  if (t.coiffe === 'calotte') L.push(calotte(m, { haut: t.haut }));
  if (t.coiffe === 'foulard' || t.coiffe === 'haik') L.push(voile(c, H, m, { long: t.coiffe === 'haik', graine: t.graine }));
  L.push(bas, babouche(1, t.semelle ?? 9), babouche(-1, t.semelle ?? 9)); const pieces = L.map((X, i) => (i && X !== bas ? orienter(X) : X)), dessus = pieces.filter((X) => X.zone === ZONES.manteau || (X.zone === ZONES.coiffe && /foulard|haik/.test(t.coiffe)));
  if (dessus.length) cacher(R.piece, dessus, 0.07); return { pieces, E: R.E };
}
export { borner };
