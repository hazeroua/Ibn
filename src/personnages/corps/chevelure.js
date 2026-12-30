// Pousse des poils : où naît chaque brin, où il va, avec quelle mèche il se rassemble.
// Barbe, moustache, sourcils, cils, cheveux, duvet, fourrures. Sert les gros plans (brins.js).
import { CILS } from './donnees.js';
import { teinte } from './batisseur.js';
import { Brins } from './brins.js';
import { zoneBarbe, zoneCheveux } from './tete.js';
import { adoucir, hasard, mixer } from './maths.js';

const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const NP = 9; // points d'un brin pendant la pousse
const VIDE = [0, 0, 0, 0];

/** Sème des racines sur la peau. q : tête subdivisée ; poids(x, y, z) : densité entre 0 et 1. */
function semoir(q, r, poids, os) {
  const C = q.canon, L = [], S = []; let somme = 0;
  for (let f = 0; f < q.index.length; f += 3) {
    const a = 3 * q.index[f], b = 3 * q.index[f + 1], c = 3 * q.index[f + 2], d = poids((C[a] + C[b] + C[c]) / 3, (C[a + 1] + C[b + 1] + C[c + 1]) / 3, (C[a + 2] + C[b + 2] + C[c + 2]) / 3); if (d < 0.02) continue;
    const u = [0, 1, 2].map((w) => q.p[b + w] - q.p[a + w]), v = [0, 1, 2].map((w) => q.p[c + w] - q.p[a + w]);
    somme += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) * d; L.push(f); S.push(somme);
  }
  if (!L.length) return null;
  return () => {
    const x = r() * somme; let a = 0, b = S.length - 1; while (a < b) { const m = (a + b) >> 1; if (S[m] < x) a = m + 1; else b = m; }
    let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; } return racine(q, L[a], u, w, os);
  };
}
/** Racine au point barycentrique (u, w) d'un triangle : position, normale, place de référence, os, écarts d'expression. */
function racine(q, f, u, w, os) {
  const i = [q.index[f], q.index[f + 1], q.index[f + 2]], k = [1 - u - w, u, w], s = { p: [0, 0, 0], n: [0, 0, 0], c: [0, 0, 0], si: [os[0], os[1], os[2], os[3]], sw: [0, 0, 0, 0], ecarts: new Float32Array(3 * q.ecarts.length) };
  for (let j = 0; j < 3; j++) for (let x = 0; x < 3; x++) { const o = 3 * i[j] + x; s.p[x] += q.p[o] * k[j]; s.n[x] += q.n[o] * k[j]; s.c[x] += q.canon[o] * k[j]; s.sw[x] += (q.poids[o] / 255) * k[j]; for (let e = 0; e < q.ecarts.length; e++) s.ecarts[3 * e + x] += q.ecarts[e][o] * k[j] * q.echelle; }
  unite(s.n); return s;
}
/** Retrouve la peau vue de face sous (x, y), en coordonnées de référence. */
function devant(q, y0, y1, os) {
  const C = q.canon, zone = []; for (let f = 0; f < q.index.length; f += 3) { const i = 3 * q.index[f]; if (C[i + 2] > 0.04 && C[i + 1] > y0 - 0.004 && C[i + 1] < y1 + 0.004) zone.push(f); }
  return (x, y) => {
    let m = null, zm = -1;
    for (const f of zone) {
      const a = 3 * q.index[f], b = 3 * q.index[f + 1], c = 3 * q.index[f + 2]; if (Math.abs(C[a] - x) > 0.006) continue;
      const d = (C[b] - C[a]) * (C[c + 1] - C[a + 1]) - (C[c] - C[a]) * (C[b + 1] - C[a + 1]); if (Math.abs(d) < 1e-13) continue;
      const u = ((x - C[a]) * (C[c + 1] - C[a + 1]) - (C[c] - C[a]) * (y - C[a + 1])) / d, w = ((C[b] - C[a]) * (y - C[a + 1]) - (x - C[a]) * (C[b + 1] - C[a + 1])) / d;
      if (u >= -0.02 && w >= -0.02 && u + w <= 1.02) { const z = C[a + 2] * (1 - u - w) + C[b + 2] * u + C[c + 2] * w; if (z > zm) { zm = z; m = [f, u, w]; } }
    }
    return m && racine(q, m[0], m[1], m[2], os);
  };
}

/** Fait pousser un brin pas à pas : direction, raideur, chute, sans rentrer dans le menton ni la poitrine. */
function pousser(s, dir, l, chute, bas, obstacle) {
  const d = unite([...dir]), q = [...s.p], P = [[...q]], pas = l / (NP - 1);
  for (let i = 1; i < NP; i++) {
    for (let w = 0; w < 3; w++) q[w] += d[w] * pas;
    if (obstacle) obstacle(q, i / (NP - 1));
    P.push([...q]); for (let w = 0; w < 3; w++) d[w] += bas[w] * chute / (NP - 1); unite(d);
  }
  return P;
}

/** Grille de densité : combien de poils entre un point et l'air libre. */
class Masse {
  constructor(pas = 0.004) { this.pas = pas; this.g = new Map(); }
  cle(p) { return Math.floor(p[0] / this.pas) + 512 + (Math.floor(p[1] / this.pas)) * 1024 + (Math.floor(p[2] / this.pas) + 512) * 1048576; }
  poser(p, w) { const k = this.cle(p); this.g.set(k, (this.g.get(k) || 0) + w); }
  /** 1 à l'air libre, vers 0 au cœur. */
  jour(p, n, force) { let s = 0; const q = [0, 0, 0]; for (let i = 1; i <= 5; i++) { for (let w = 0; w < 3; w++) q[w] = p[w] + (n[w] + (w === 1 ? 0.35 : 0)) * this.pas * i; s += this.g.get(this.cle(q)) || 0; } return Math.exp(-s * force); }
}

/**
 * Plante un lot : { nb, tirer, champ(s, r) -> { dir, l, chute, bas }, meches, serre, fou, largeur, teinter, onde, os bout, obstacle, force }.
 * Chaque brin suit d'abord son propre chemin, puis rejoint celui de la mèche directrice la plus proche.
 */
function planterLot(B, r, o) {
  const guides = [], lot = [], masse = new Masse(o.maille);
  for (let k = 0; k < o.meches; k++) { const s = o.tirer(); if (!s) return; const c = o.champ(s, r, true); guides.push({ s, P: pousser(s, c.dir, c.l, c.chute, c.bas, o.obstacle), ph: r() * 6.28, l: c.l, clair: 0.8 + 0.4 * r() }); }
  for (let i = 0; i < o.nb; i++) {
    const s = o.tirer(); if (!s) continue;
    const c = o.champ(s, r, false), fou = r() < o.fou; if (!(c.l > 0)) continue;
    let g = null, m = 1e9; for (const x of guides) { const d = (x.s.p[0] - s.p[0]) ** 2 + (x.s.p[1] - s.p[1]) ** 2 + (x.s.p[2] - s.p[2]) ** 2; if (d < m) { m = d; g = x; } }
    if (fou) { for (let w = 0; w < 3; w++) c.dir[w] += (r() - 0.5) * 0.9; c.l *= 0.8 + 0.5 * r(); }
    const P = pousser(s, c.dir, c.l, c.chute * (fou ? 0.6 : 1), c.bas, o.obstacle), serre = fou || !g ? 0 : o.serre * (0.75 + 0.35 * r()) * adoucir(0.03, 0.008, Math.sqrt(m) - 0.004), part = g ? Math.min(1, c.l / g.l) : 1;
    if (serre) for (let k = 1; k < NP; k++) {
      const t = k / (NP - 1), v = t * part * (NP - 1), a = Math.min(NP - 2, Math.floor(v)), f = v - a, j = serre * Math.pow(t, 0.8);
      for (let w = 0; w < 3; w++) { const cible = g.P[a][w] + (g.P[a + 1][w] - g.P[a][w]) * f + (s.p[w] - g.s.p[w]) * (1 - 0.72 * t); P[k][w] += (cible - P[k][w]) * j; }
    }
    // Une longue barbe se tient : même un poil fou reste à portée de sa mèche, il ne flotte pas à côté du visage.
    if (o.sage && g && c.l > 0.04) for (let k = 1; k < NP; k++) {
      const t = k / (NP - 1), v = t * part * (NP - 1), a = Math.min(NP - 2, Math.floor(v)), f = v - a, e = [0, 1, 2].map((w) => P[k][w] - (g.P[a][w] + (g.P[a + 1][w] - g.P[a][w]) * f + (s.p[w] - g.s.p[w]) * (1 - 0.72 * t))), l = Math.hypot(e[0], e[1], e[2]), max = 0.003 + 0.013 * t;
      if (l > max) for (let w = 0; w < 3; w++) P[k][w] -= e[w] * (1 - max / l);
    }
    for (let k = 1; k < NP; k += 2) masse.poser(P[k], c.l / NP * 200);
    lot.push({ s, P, c, g, fou });
  }
  for (const { s, P, c, g, fou } of lot) {
    const pts = [0, 1 / 3, 2 / 3, 1].map((t) => { const v = t * (NP - 1), a = Math.min(NP - 2, Math.floor(v)), f = v - a; return [0, 1, 2].map((w) => P[a][w] + (P[a + 1][w] - P[a][w]) * f); });
    const onde = o.onde ? o.onde(c, g, r, fou) : VIDE, sw = [...s.sw]; sw[3] = c.bout ?? 0;
    B.ajouter({ pts, n: o.normale ? o.normale(s, P) : s.n, largeur: o.largeur * (0.75 + 0.5 * r()) * (c.fin ?? 1), ombre: [masse.jour(pts[0], s.n, o.force), 0.25 + 0.75 * masse.jour(pts[2], s.n, o.force)], onde, si: s.si, sw, ecarts: s.ecarts, alea: r(), ...o.teinter(g ? g.clair : 1, s) });
  }
}

/**
 * Bourre : sous les brins fins, une couche courte de poils larges et sombres. La peau ne se voit plus à travers et la masse est continue ;
 * elle reste dans l'épaisseur du poil, on n'en distingue jamais un seul.
 */
function planterBourre(B, r, o, nb, largeur, part, clarte) {
  planterLot(B, r, { ...o, nb, largeur, fou: 0, onde: null, force: o.force * 2.5, champ: (s, r, g) => { const c = o.champ(s, r, g); c.l *= part; c.fin = 1; return c; }, teinter: (k, s) => { const c = o.teinter(k, s); c.couleur = c.couleur.map((x) => x * clarte); c.neige = 0; return c; } });
}
/** Normale commune à toute la barbe : celle du volume, à peine celle de la peau. Joues et menton prennent ainsi la même lumière. */
const normaleBarbe = (s, P) => { const m = P[4]; return unite([m[0] * 7 + s.n[0] * 0.25, 0.12 + s.n[1] * 0.15, 0.55 + s.n[2] * 0.35]); };

/** Couleur d'un brin : la mèche donne sa clarté, quelques brins sont blancs, quelques-uns gardent l'ancienne teinte. */
const teinteur = (r, couleur, blanc, neige = 0, sombre = null) => { const c = teinte(couleur), d = sombre ? teinte(sombre) : null; return (clair) => { const k = clair * (0.8 + 0.4 * r()), b = r() < blanc ? 0.35 + 0.5 * r() : 0, v = d && r() < 0.16 ? d : c; return { couleur: [0, 1, 2].map((x) => mixer(v[x] * k, 0.42 - 0.03 * x, b)), neige: neige && r() < neige * 0.16 ? 0.5 + 0.5 * r() : 0 }; }; };

/** [brins de barbe, longueur sur la joue, au menton, mèches, brins de moustache, longueur] */
const BARBES = { courte: [5200, 0.007, 0.01, 150, 480, 0.008], pleine: [4450, 0.02, 0.05, 210, 560, 0.017], longue: [4350, 0.03, 0.165, 120, 560, 0.021], collier: [4300, 0.014, 0.03, 150, 0, 0.008], bouc: [2700, 0.02, 0.088, 34, 460, 0.025], moustache: [0, 0, 0, 0, 640, 0.017] };

/** Tous les poils d'un visage : { longs, courts }. rang : nom d'os -> numéro. */
export function peigner(q, t, rang, fourrures = []) {
  const r = hasard(23 + (t.graine || 0) + t.visage.forme.length), v = t.visage, os = ['tete', 'cou', 'torse', 'barbe'].map((x) => rang.get(x)), longs = new Brins(), courts = new Brins(), neige = t.neige || 0;
  const poilBarbe = t.poilBarbe || t.poil, sombre = (v.age || 0) > 0.6 && !t.poilBarbe ? '#3f3833' : null;
  if (t.barbe) barbe(q, t, r, os, longs, courts, teinteur(r, poilBarbe, (v.blanc || 0) * 0.8, neige, sombre), neige);
  if (t.cheveux) cheveux(q, t, r, os, longs, courts, teinteur(r, t.poil, (v.blanc || 0) * 0.7, 0, sombre));
  sourcils(q, t, r, os, courts, teinteur(r, t.poil, (v.blanc || 0) * 0.5, 0, sombre));
  cils(q, t, r, os, courts);
  duvet(q, t, r, os, courts);
  for (const f of fourrures) fourrer(courts, r, f, rang, neige);
  return { longs, courts };
}

function barbe(q, t, r, os, longs, courts, teinter, neige) {
  const [nb, l0, l1, meches, nm, lm] = BARBES[t.barbe] || BARBES.courte, bas = l1 > 0.05;
  const auMenton = ([x, y, z]) => adoucir(0.058, 0.008, Math.abs(x)) * adoucir(1.58, 1.54, y) * adoucir(0.02, 0.07, z), levre = (x, y) => y > 1.5815 && Math.abs(x) < 0.037;
  const densite = (x, y, z) => { const d = zoneBarbe(t.barbe, x, y, z); return levre(x, y) ? 0 : d ** 1.5 * (bas ? 1 : adoucir(1.512, 1.538, y)) * (0.7 + 0.3 * Math.sin(x * 330 + 2 * Math.sin(y * 260)) * Math.sin(y * 290 + z * 180)) * (1 + 0.6 * auMenton([x, y, z])); };
  // La barbe repose sur la poitrine au lieu de la traverser.
  const obstacle = !bas ? (p) => { const z = 0.052 + 0.03 * adoucir(1.5, 1.44, p[1]); if (p[1] < 1.51 && p[2] < z) p[2] += (z - p[2]) * 0.6; } : (p, k) => { const z = 0.07 + 0.055 * adoucir(1.5, 1.4, p[1]) + 0.02 * k; if (p[1] < 1.515 && p[2] < z) p[2] += (z - p[2]) * 0.6; };
  if (nb) {
    const tirer = semoir(q, r, densite, os);
    const lot = tirer && {
      nb, tirer, meches, sage: true, serre: { longue: 0.78, bouc: 0.8, pleine: 0.68, courte: 0.4 }[t.barbe] ?? 0.5, fou: t.heros ? 0.06 : 0.015, largeur: bas ? 0.00023 : 0.00016, teinter, obstacle, force: { longue: 0.055, bouc: 0.07, pleine: 0.07, courte: 0.12 }[t.barbe] ?? 0.09, maille: bas ? 0.006 : 0.004,
      champ(s, r, guide) {
        const [x, y, z] = s.c, m = auMenton(s.c), bord = adoucir(0.05, 0.8, zoneBarbe(t.barbe, x, y, z)), e = guide ? 0.16 : 0.28, sg = Math.sign(x) || 1;
        const l = mixer(l0, l1, m ** 1.4) * (guide ? 0.85 + 0.3 * r() : t.heros ? 0.45 + 0.65 * Math.sqrt(r()) : 0.42 + 0.56 * r()) * (0.25 + 0.75 * bord), long = adoucir(0.03, 0.08, l);
        return { l, fin: 0.8 + 0.3 * bord, dir: [s.n[0] * mixer(0.5, 0.75, long) - sg * 0.1 * m + (r() - 0.5) * e, -0.85 + (r() - 0.5) * e, s.n[2] * mixer(0.42, 0.7, long) + (r() - 0.5) * e], chute: mixer(1.1, 2.0, long), bas: [-x * (t.heros ? 5 : 11) * m, -1, 0.05 - 0.2 * (1 - m)], bout: long * 0.8 };
      },
      onde: (c, g, r) => (c.l > 0.03 ? [(0.0014 + 0.0034 * c.l / 0.16) * (t.heros ? 1 : 1.5), 1.1 + c.l * (t.heros ? 8 : 14), g ? g.ph + r() * 0.7 : r() * 6, 0.3] : [0.0004, 1, r() * 6, 0]),
      normale: l1 > 0.03 ? normaleBarbe : null,
    };
    if (lot) { planterLot(l1 > 0.03 ? longs : courts, r, lot); if (l1 > 0.03 && t.barbe !== 'bouc') planterBourre(courts, r, lot, bas ? 1300 : 1000, 0.0011, bas ? 0.62 : 0.7, 0.62); }
  }
  // Moustache : du sillon du nez vers les coins de la bouche ; les brins du dessous frôlent la lèvre.
  const chercher = devant(q, 1.578, 1.602, os), long = t.barbe === 'bouc' || t.barbe === 'moustache';
  const tirer = () => { for (let i = 0; i < 12; i++) { const s = r() < 0.5 ? 1 : -1, u = r() ** 0.85, a = 0.0012 + 0.032 * u, y = mixer(1.5942 - 0.004 * u, 1.5852 - 0.0065 * u, r()), p = chercher(s * a, y); if (p) { p.c[0] = s * a; return p; } } return null; };
  planterLot(courts, r, {
    nb: nm * 2.1, tirer, meches: 34, serre: 0.55, fou: 0.05, largeur: 0.00017, teinter, force: 0.1, maille: 0.003,
    champ(s, r, guide) { const x = s.c[0], sg = Math.sign(x) || 1, a = Math.abs(x), k = adoucir(0.001, 0.02, a), e = guide ? 0.12 : 0.3; return { l: lm * (0.55 + 0.5 * r()) * (0.7 + 0.4 * k), dir: [sg * (0.25 + 0.95 * k) + s.n[0] * 0.3 + (r() - 0.5) * e, -0.75 + (r() - 0.5) * e, s.n[2] * 0.42], chute: long ? 1.5 : 1.0, bas: [sg * 0.35, -1, long ? -0.25 : -0.35] }; },
    onde: () => [0.0003, 0.8, r() * 6, 0],
  });
}

function cheveux(q, t, r, os, longs, courts, teinter) {
  if (!t.heros && (t.coiffe?.type === 'voile' || (t.visage.femme && t.coiffe?.type === 'foulard'))) return; // l'étoffe les tient : une mèche la percerait
  const type = t.burnous?.capuche === 'haute' ? 'courts' : t.cheveux, [nb, l0, l1, meches, serre] = { courts: [3600, 0.0045, 0.0095, 200, 0.15], longs: [4200, t.heros ? 0.08 : 0.06, t.heros ? 0.14 : 0.1, 90, 0.8], boucles: t.heros ? [2240, 0.04, 0.062, 420, 0.95] : [2600, 0.018, 0.028, 520, 0.95] }[type];
  const tirer = semoir(q, r, (x, y, z) => { if (t.coiffe && (y > 1.7 || z > (type === 'longs' ? 0.02 : 0.05))) return 0; return zoneCheveux(x, y, z, t.visage.calvitie) ** 1.2; }, os); if (!tirer) return;
  const boucle = type === 'boucles', serree = boucle && !t.heros;
  const lot = {
    nb: nb * (t.coiffe ? 0.6 : 1), tirer, meches, serre, fou: serree || type === 'longs' ? 0 : boucle ? 0.012 : 0.01, largeur: boucle ? 0.00042 : type === 'longs' ? 0.0003 : 0.00022, teinter, force: boucle ? 0.06 : 0.09, maille: boucle ? 0.006 : 0.004,
    champ(s, r, guide) {
      const [, y, z] = s.c, haut = adoucir(1.69, 1.745, y), e = boucle ? 0.9 : guide ? 0.15 : 0.3, front = adoucir(0.04, 0.09, z);
      const dir = boucle ? [s.n[0] * 0.62 + (r() - 0.5) * e, s.n[1] * 0.55 + 0.1 * haut - 0.15 + (r() - 0.5) * e, s.n[2] * 0.55 + 0.3 * front + (r() - 0.5) * e] : [s.n[0] * 0.45 + (r() - 0.5) * e, -0.85 + haut * 0.9 + (r() - 0.5) * e, s.n[2] * 0.4 - 0.35 + (r() - 0.5) * e];
      if (!boucle) { // couchés sur le crâne, en rayons depuis l'épi : jamais dressés
        const court = type === 'courts', v = [s.c[0] * 9, -0.55 - 0.3 * (1 - haut), (s.c[2] + 0.045) * 9], d = v[0] * s.n[0] + v[1] * s.n[1] + v[2] * s.n[2], u = unite(v.map((x, w) => x - d * s.n[w])), lever = court ? 0.2 : 0.12, ee = court ? 0.35 : 0.14;
        if (!court) { u[2] -= 0.9 * adoucir(-0.02, 0.05, z); unite(u); }
        return { l: mixer(l0, l1, r()) * (court ? 1 : 0.8 + 0.4 * haut), dir: u.map((x, w) => x + s.n[w] * lever + (r() - 0.5) * ee), chute: court ? 0.5 : 2.6, bas: court ? s.n.map((x) => -0.8 * x) : [-s.c[0] * 7, -1, z > -0.03 ? -0.8 : 0.05] };
      }
      return { l: mixer(l0, l1, r()) * (0.75 + 0.45 * haut), dir, chute: boucle ? 2.3 : 1.4, bas: boucle ? [0, -1, 0.15 * front] : [0, -1, -0.1] };
    },
    onde: (c, g, r, fou) => (serree ? [0.0026 + 0.0008 * r(), 2.1 + 0.6 * r(), g ? g.ph + (r() - 0.5) * 0.5 : r() * 6, 0.1] : boucle ? [0.0066 + 0.0014 * Math.sin(g ? g.ph : 0), 2 + 0.35 * Math.sin((g ? g.ph : 0) * 3) + (fou ? 0.4 * r() : 0), g ? g.ph + (r() - 0.5) * 0.5 : r() * 6, 0.05] : type === 'longs' ? [0.0022, 1.3, g ? g.ph + r() : r() * 6, 0.2] : [0.0003, 1, r() * 6, 0]),
  };
  planterLot(longs, r, lot);
  // Boucles serrées : des mèches larges, striées de brins (voir STRIES), enroulées en hélice ; les brins fins ne font que les duveter.
  if (boucle) planterLot(longs, r, { ...lot, nb: serree ? 1700 : 1450, meches: 60, serre: 0, fou: 0, largeur: serree ? 0.0026 : 0.0036, onde: () => (serree ? [0.003 + 0.0011 * r(), 1.8 + 0.8 * r(), r() * 6.28, 0.15] : [0.0044 + 0.0016 * r(), 1.7 + 0.8 * r(), r() * 6.28, 0.35]), champ: (s, r) => { const c = lot.champ(s, r, false), e = 0.5; c.dir = [s.n[0] * 0.75 + (r() - 0.5) * e, s.n[1] * 0.7 - 0.1 + (r() - 0.5) * e, s.n[2] * 0.75 + (r() - 0.5) * e]; c.l *= 0.92; return c; } });
  if (boucle) planterBourre(courts, r, { ...lot, champ: (s, r, g) => { const c = lot.champ(s, r, g); c.dir = c.dir.map((x, w) => x * 0.45 + s.n[w] * 0.35 + (w === 1 ? -0.25 : 0)); return c; } }, 2000, 0.0034, 0.42, 0.45);
}

function sourcils(q, t, r, os, B, teinter) {
  const v = t.visage, ep = v.sourcil ?? 1, chercher = devant(q, 1.645, 1.69, os), n = Math.round(520 * (0.5 + 0.5 * ep)), vieux = (v.age || 0) > 0.6;
  const tirer = () => { for (let i = 0; i < 12; i++) { const s = r() < 0.5 ? 1 : -1, u = r() ** 0.9, x = 0.0095 + 0.042 * u, y = (v.pose ? 1.6588 + 0.0082 * Math.sin(Math.PI * (u * 0.78 + 0.03)) : 1.6598 + 0.0085 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08))) - 0.003 * u + (r() + r() - 1) * 0.0052 * ep * (1 - 0.68 * u) * adoucir(-0.08, 0.12, u); if (v.balafre && s < 0 && Math.abs(u - 0.46) < 0.06) continue; const p = chercher(s * x, y); if (p) { p.u = u; for (let w = 0; w < 3; w++) p.p[w] += p.n[w] * 0.0005; return p; } } return null; };
  planterLot(B, r, {
    nb: n, tirer, meches: 40, serre: 0.35, fou: vieux ? 0.12 : 0.05, largeur: 0.00016, teinter, force: 0.14, maille: 0.0025,
    champ(s, r) { const sg = Math.sign(s.c[0]), u = s.u, m = (1 - adoucir(0, 0.2, u)) * (t.visage.pose ? 0.4 : 1), long = vieux && r() < 0.14 ? 1.7 : 1; return { l: (0.0062 + 0.0045 * r()) * (0.75 + 0.3 * ep) * (1 - 0.35 * u) * long, dir: [sg * (1 - 0.65 * m) + s.n[0] * 0.25, 0.9 * m + 0.1 - 0.35 * u + (r() - 0.5) * 0.35, s.n[2] * 0.5 - 0.26 * u], chute: 0.6, bas: [sg * 0.4, -0.7, -0.2] }; },
  });
}

/** Cils : un rang serré en haut, un rang clairsemé en bas, courbés vers l'extérieur. */
function cils(q, t, r, os, B) {
  const C = q.canon, jeune = t.visage.jeune || t.visage.femme, noir = teinte(t.visage.age > 0.8 ? '#3a322c' : '#0d0907');
  for (const [nom, l0, n] of [['hautG', jeune ? 0.0095 : 0.0075, 95], ['hautD', jeune ? 0.0095 : 0.0075, 95], ['basG', 0.0045, 42], ['basD', 0.0045, 42]]) {
    const sg = /G$/.test(nom) ? 1 : -1, haut = /^haut/.test(nom) ? 1 : -1, tri = [...CILS[nom]].sort((a, b) => sg * (C[3 * a] - C[3 * b])), ligne = [];
    // Arête la plus avancée du bord de la paupière
    for (const i of tri) { const d = ligne[ligne.length - 1]; if (d !== undefined && Math.abs(q.canon[3 * d] - q.canon[3 * i]) < 0.0018) { if (q.canon[3 * i + 2] > q.canon[3 * d + 2]) ligne[ligne.length - 1] = i; } else ligne.push(i); }
    const L = ligne.length - 1;
    for (let k = 0; k < n; k++) {
      const u = 0.06 + 0.92 * ((k + r()) / n), a = Math.min(L - 1, Math.floor(u * L)), f = u * L - a, i = ligne[a], j = ligne[a + 1], M = (T, m = 3) => Array.from({ length: m }, (_, w) => T[3 * i + w] * (1 - f) + T[3 * j + w] * f);
      const p = M(q.p), l = l0 * (0.7 + 0.4 * r()) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.1))), x = sg * (u - 0.42) * 1.1 + (r() - 0.5) * 0.25, e = new Float32Array(3 * q.ecarts.length);
      q.ecarts.forEach((T, z) => { const d = M(T); for (let w = 0; w < 3; w++) e[3 * z + w] = d[w] * q.echelle; });
      const pts = [[0, 0, 0], [x * 0.3, -0.12 * haut, 0.36], [x * 0.66, 0.05 * haut, 0.7], [x, 0.42 * haut, 0.92]].map((c) => c.map((y, w) => p[w] + y * l));
      B.ajouter({ pts, n: [0, 0.3 * haut, 0.95], largeur: 0.0002 * (haut > 0 ? 1 : 0.7), couleur: noir, ombre: [0.7, 0.9], onde: VIDE, si: os, sw: [1, 0, 0, 0], ecarts: e, alea: r() });
    }
  }
}

/** Duvet : presque rien de face, un liseré à contre-jour sur les joues, les tempes et les oreilles. */
function duvet(q, t, r, os, B) {
  const tirer = semoir(q, r, (x, y, z) => (y > 1.52 && y < 1.7 && Math.hypot(Math.abs(x) - 0.03, y - 1.642) > 0.02 && !(y > 1.555 && y < 1.592 && Math.abs(x) < 0.03) ? adoucir(0.03, 0.06, Math.abs(x)) * 0.9 + 0.12 : 0), os), c = teinte(t.peau).map((x) => Math.min(0.5, x * 1.15 + 0.03));
  for (let i = 0; i < 1000; i++) { const s = tirer(), l = 0.0016 + 0.0022 * r(), d = unite([s.n[0] * 0.9 + (r() - 0.5) * 0.5, s.n[1] * 0.6 - 0.55, s.n[2] * 0.9 - 0.2]); B.ajouter({ pts: [0, 1 / 3, 2 / 3, 1].map((k) => s.p.map((x, w) => x + d[w] * l * k - (w === 1 ? l * 0.3 * k * k : 0))), n: s.n, largeur: 0.000045, couleur: c, ombre: [1, 1], onde: VIDE, si: s.si, sw: s.sw, ecarts: s.ecarts, alea: r() }); }
}

/** Fourrure autour d'un anneau (col, bord de bonnet) : bourre courte et serrée, longs jarres par-dessus. */
function fourrer(B, r, { c, rx, rz, tube, ix = 0, os, couleur, clair, l, sens = -1, nb = 4200, arc = [-1.9, 2.2], travers = 0 }, rang, neige) {
  const cx = Math.cos(ix), sx = Math.sin(ix), tourner = (v) => [v[0], v[1] * cx - v[2] * sx, v[1] * sx + v[2] * cx], A = teinte(couleur), Z = teinte(clair), si = [0, 0, 0, 0], sw = [0, 0, 0, 0]; for (let i = 0; i < os.length; i += 2) { si[i / 2] = rang.get(os[i]); sw[i / 2] = os[i + 1]; }
  const tirer = () => { const a = r() * 6.2832, t = mixer(arc[0], arc[1], r()), k = Math.cos(t), q = rx + tube * 0.9 * k, w = rz + tube * 0.9 * k; return { p: tourner([Math.sin(a) * q, Math.sin(t) * tube, Math.cos(a) * w]).map((x, i) => x + c[i]), n: tourner(unite([Math.sin(a) * k, Math.sin(t), Math.cos(a) * k])), c: [0, 0, 0], a, t, si, sw, ecarts: null }; };
  for (const [part, long, large] of [[0.55, 0.6, 0.00047], [0.45, 1, 0.00037]]) planterLot(B, r, {
    nb: nb * part, tirer, meches: 260, serre: 0.72, fou: 0.06, largeur: large, force: 0.022, maille: 0.005,
    teinter: (clarte) => { const e = r() ** 2, k = clarte * (0.7 + 0.5 * r()); return { couleur: [0, 1, 2].map((x) => mixer(A[x], Z[x], e * long) * k), neige: neige && r() < neige * 0.13 ? 0.6 : 0 }; },
    champ(s, r, guide) { const e = guide ? 0.7 : 0.4; return { l: l * long * (0.7 + 0.5 * r()), dir: [s.n[0] * 0.75 + Math.cos(s.a) * travers + (r() - 0.5) * e, s.n[1] * 0.7 + sens * 0.6 + (r() - 0.5) * e, s.n[2] * 0.75 - Math.sin(s.a) * travers + (r() - 0.5) * e], chute: 1.6, bas: [0, sens, 0] }; },
    onde: (c, g, r) => [0.0008, 0.9, g ? g.ph + r() * 0.6 : 0, 0],
  });
}
