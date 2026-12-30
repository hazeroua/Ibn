// Barbes, cheveux, sourcils et fourrures : des cartes de mèches fines à découpe, plantées sur la peau.
// Toutes les cartes d'un personnage forment une seule géométrie, portée par le même squelette.
import * as THREE from 'three';
import { EXPRESSIONS, NOMS_EXPRESSIONS, lireTete } from './donnees.js';
import { teinte } from './batisseur.js';
import { BANDE } from './matiere.js';
import { zoneBarbe, zoneCheveux } from './tete.js';
import { adoucir, hasard, mixer } from './maths.js';

const denses = new Map();
/** Écart d'une expression pour chaque sommet (zéro ailleurs). */
function dense(nom) {
  let d = denses.get(nom);
  if (!d) { const e = EXPRESSIONS[nom]; d = new Float32Array(3 * 4500); e.rangs.forEach((i, k) => { for (let w = 0; w < 3; w++) d[3 * i + w] = e.d[3 * k + w]; }); denses.set(nom, d); }
  return d;
}
const unite = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Poils {
  constructor(rang) { this.rang = rang; this.p = []; this.n = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.f = []; this.d = NOMS_EXPRESSIONS.map(() => []); this.suit = false; }

  /**
   * Une carte : p racine, n normale de la peau, dir départ, l longueur, w largeur, seg tronçons, chute vers `bas`.
   * pointu : la carte finit en un seul point, comme une mèche qui se rassemble.
   * os : [rang, poids, ...] à la racine ; bout : [rang, part] gagné vers la pointe ; ecarts : déplacements par expression.
   */
  carte({ p, n, dir, l, w, seg = 2, chute = 0.5, bas = [0, -1, 0], bande, racine, pointe, os, bout = null, ecarts = null, tour = 0, pointu = false }) {
    const q = [...p], d = unite([...dir]), base = this.p.length / 3;
    let t = unite(croix(n, d)); if (tour) { const u = croix(d, t), c = Math.cos(tour), s = Math.sin(tour); t = [0, 1, 2].map((k) => t[k] * c + u[k] * s); }
    const plein = bande === BANDE.brin, u0 = (bande + (plein ? 0.3 : 0.02)) / BANDE.total, u1 = (bande + (plein ? 0.7 : 0.98)) / BANDE.total, miroir = !plein && (Math.floor(p[0] * 1e5) & 1) === 1;
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, k = (w / 2) * (plein ? 1 - 0.35 * s : 0.5 + 1.3 * s - 1.05 * s * s);
      for (const e of pointu && i === seg ? [0] : [-1, 1]) {
        this.p.push(q[0] + t[0] * k * e, q[1] + t[1] * k * e, q[2] + t[2] * k * e);
        const N = unite([n[0] + 0.45 * e * t[0], n[1] + 0.45 * e * t[1] + 0.12, n[2] + 0.45 * e * t[2]]);
        this.n.push(...N); this.uv.push(e ? ((e < 0) !== miroir ? u0 : u1) : (u0 + u1) / 2, 0.01 + 0.97 * s);
        for (let x = 0; x < 3; x++) this.c.push(mixer(racine[x], pointe[x], s));
        const g = bout ? bout[1] * s : 0;
        for (let x = 0; x < 3; x++) { this.si.push(os[2 * x] ?? 0); this.sw.push((os[2 * x + 1] ?? 0) * (1 - g)); }
        this.si.push(bout ? bout[0] : 0); this.sw.push(g);
        for (let x = 0; x < this.d.length; x++) if (ecarts) this.d[x].push(ecarts[3 * x], ecarts[3 * x + 1], ecarts[3 * x + 2]); else this.d[x].push(0, 0, 0);
      }
      const pas = l / seg; for (let x = 0; x < 3; x++) { q[x] += d[x] * pas; d[x] = d[x] * (1 - chute / seg) + bas[x] * (chute / seg); } unite(d);
    }
    for (let i = 0; i < seg; i++) { const a = base + 2 * i; this.f.push(a, a + 1, a + 2); if (!pointu || i < seg - 1) this.f.push(a + 1, a + 3, a + 2); }
    if (ecarts) this.suit = true;
  }

  /** Bande continue de poils : colonnes[j] = rangs de { p, n, c }, de la racine à la pointe. Sans bord latéral, rien n'y ressemble à une feuille. */
  bandeau(colonnes, bande, os) {
    const base = this.p.length / 3, h = colonnes[0].length, u0 = (bande + 0.01) / BANDE.total, u1 = (bande + 0.99) / BANDE.total;
    colonnes.forEach((col, j) => col.forEach(({ p, n, c }, i) => {
      this.p.push(...p); this.n.push(...n); this.c.push(...c); this.uv.push(j % 2 ? u1 : u0, 0.01 + (0.97 * i) / (h - 1)); // l'image va et vient : elle se raccorde partout
      for (let x = 0; x < 4; x++) { this.si.push(os[2 * x] ?? 0); this.sw.push(os[2 * x + 1] ?? 0); }
      for (const d of this.d) d.push(0, 0, 0);
    }));
    for (let j = 0; j < colonnes.length - 1; j++) for (let i = 0; i < h - 1; i++) { const a = base + j * h + i; this.f.push(a, a + h, a + 1, a + h, a + h + 1, a + 1); }
  }

  geometrie() {
    if (!this.f.length) return null;
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4));
    g.morphAttributes.position = this.d.map((d) => F(d, 3)); g.morphTargetsRelative = true;
    g.setIndex(this.f); g.userData.triangles = this.f.length / 3;
    return g;
  }
}

/** Teinte d'une mèche : chacune a sa clarté, quelques-unes blanchissent, la neige se prend dans les pointes. */
function teinter(couleur, r, blanc, neige) {
  const c = teinte(couleur), k = 0.62 + 0.7 * r(), b = r() < blanc ? 0.15 + 0.5 * r() : 0, p = [0, 1, 2].map((x) => mixer(c[x] * k, 0.3, b));
  const n = neige && r() < neige * 0.5 ? 0.35 + 0.6 * r() : 0;
  return { racine: p.map((x) => x * 0.58), pointe: p.map((x) => mixer(x * 1.12, 0.72, n)) };
}

/** À distance de jeu, un trait noir sur la peau se lit comme de l'encre : la mèche prend un peu de la teinte du visage. */
function estomper(c, peau, k) { const q = teinte(peau); for (const n of ['racine', 'pointe']) c[n] = c[n].map((x, i) => mixer(x, q[i] * 0.45, k)); return c; }

/** Plante barbe, moustache, sourcils et cheveux d'un visage. finesse : 3 (héros), 2 ou 1. */
export function planter(P, t, finesse) {
  const v = t.visage, q = lireTete(v.forme, finesse), C = q.canon, r = hasard(11 + v.forme.length * 5 + (t.graine || 0)), os = ['tete', 'cou', 'torse'].map((o) => P.rang.get(o)), barbe = P.rang.get('barbe');
  const D = NOMS_EXPRESSIONS.map(dense), dose = [0, 0.24, 1, 1][finesse], large = [0, 2.1, 1.15, 1][finesse], neige = t.neige || 0;
  // Triangles susceptibles de porter du poil, pesés par leur aire.
  const lots = { barbe: [], cheveux: [] }, A = [0, 0, 0], c0 = [0, 0, 0];
  const centre = (f) => { for (let w = 0; w < 3; w++) c0[w] = (C[3 * q.index[f] + w] + C[3 * q.index[f + 1] + w] + C[3 * q.index[f + 2] + w]) / 3; return c0; };
  // Chez un passant, les cartes sont larges : semées au bord, elles feraient des taches isolées. Elles restent dans le plein du poil, la peau peinte fait le bord.
  const seuil = finesse < 2 ? 0.45 : finesse < 3 ? 0.24 : 0.08, tempe = t.cheveux === 'longs' ? 0.015 : finesse < 3 ? -0.012 : 0.045;
  const sommes = { barbe: 0, cheveux: 0 };
  for (let f = 0; f < q.index.length; f += 3) {
    const [x, y, z] = centre(f), zb = zoneBarbe(t.barbe, x, y, z, finesse === 2 ? 0.005 : 0), zc = t.cheveux ? zoneCheveux(x, y, z, v.calvitie) : 0;
    if (zb < seuil && zc < seuil) continue;
    const [a, b, c] = [q.index[f] * 3, q.index[f + 1] * 3, q.index[f + 2] * 3], u = [0, 1, 2].map((w) => q.p[b + w] - q.p[a + w]), k = [0, 1, 2].map((w) => q.p[c + w] - q.p[a + w]), aire = Math.hypot(...croix(u, k)) / 2;
    if (zb >= seuil) { sommes.barbe += aire * (0.15 + zb) * (y > 1.5825 && Math.abs(x) < 0.036 ? 0 : 1); lots.barbe.push([f, sommes.barbe]); }
    if (zc >= seuil) { if (t.coiffe && (y > 1.7 || z > tempe)) continue; sommes.cheveux += aire * zc * (finesse < 3 && t.cheveux === 'boucles' && z > 0.03 ? 2.6 : 1); lots.cheveux.push([f, sommes.cheveux]); } // le front se garnit d'abord
  }
  // Un grand triangle déborde de sa zone : on retire tant que la racine tombe hors du poil.
  const tirer = (lot) => { let s; for (let k = 0; k < 8; k++) { s = piocher(lot); if (finesse > 2 || (lot === 'barbe' ? zoneBarbe(t.barbe, ...s.c) : zoneCheveux(...s.c, v.calvitie)) > (finesse > 1 ? 0.2 : 0.4)) break; } return s; };
  const piocher = (lot) => {
    const L = lots[lot], x = r() * sommes[lot]; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b) >> 1; if (L[m][1] < x) a = m + 1; else b = m; }
    let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; } return racineDe(L[a][0], u, w);
  };
  const racineDe = (f, u, w) => {
    const i = [q.index[f], q.index[f + 1], q.index[f + 2]], k = [1 - u - w, u, w], s = { p: [0, 0, 0], n: [0, 0, 0], c: [0, 0, 0], os: [os[0], 0, os[1], 0, os[2], 0], ecarts: new Float32Array(3 * D.length) };
    for (let j = 0; j < 3; j++) for (let x = 0; x < 3; x++) { s.p[x] += q.p[3 * i[j] + x] * k[j]; s.n[x] += q.n[3 * i[j] + x] * k[j]; s.c[x] += C[3 * i[j] + x] * k[j]; s.os[2 * x + 1] += (q.poids[3 * i[j] + x] / 255) * k[j]; for (let e = 0; e < D.length; e++) s.ecarts[3 * e + x] += D[e][3 * i[j] + x] * k[j] * q.echelle; }
    if (s.c[1] > 1.58 && s.c[1] < 1.6 && Math.abs(s.c[0]) < 0.036 && s.c[2] > 0.08) { s.n[1] = Math.max(s.n[1], -0.05); s.n[2] += 0.4; }
    unite(s.n); return s;
  };
  // Poils ras à distance de jeu : des cartes éparses font des copeaux noirs. La peau peinte porte seule une ombre continue.
  const ras = finesse < 3 && (t.cheveux === 'courts' || (t.cheveux === 'boucles' && !t.heros));
  if (t.barbe && lots.barbe.length) planterBarbe(P, t, { tirer, r, finesse, dose, large, neige, os: barbe, peau: peauDevant(q, racineDe, 1.574, 1.6) });
  const couvert = (finesse < 3 || !t.heros) && (t.coiffe?.type === 'voile' || t.burnous?.capuche === 'haute' || (v.femme && t.coiffe?.type === 'foulard')); // l'étoffe tient les cheveux : la peinture suffit
  if (t.cheveux && lots.cheveux.length && !couvert && !ras) {
    const [nb, l0, l1, ondule] = { courts: [340, 0.011, 0.017, 0.18], longs: [260, 0.05, 0.1, 0.16], boucles: t.heros ? [480, 0.032, 0.05, 1.5] : [520, 0.018, 0.028, 0.9] }[t.cheveux], plat = t.cheveux === 'courts';
    for (let i = 0; i < nb * dose * (t.coiffe ? 0.55 : t.cheveux === 'boucles' && finesse === 2 ? 1.9 : 1); i++) {
      const s = tirer('cheveux'), [x, y, z] = s.c, l = mixer(l0, l1, r()), haut = adoucir(1.7, 1.745, y);
      const dir = [s.n[0] * (0.5 + 0.4 * ondule) + (r() - 0.5) * ondule, -0.8 + haut * 0.9 + s.n[1] * 0.4 + (r() - 0.5) * ondule, s.n[2] * (0.4 + 0.4 * ondule) + (z > 0 ? 0.25 : -0.3) + (r() - 0.5) * ondule];
      if (plat) { const v = [x * 9, -0.6 - 0.3 * (1 - haut), (z + 0.045) * 9], d = v[0] * s.n[0] + v[1] * s.n[1] + v[2] * s.n[2], u = unite(v.map((q, w) => q - d * s.n[w])); for (let w = 0; w < 3; w++) dir[w] = u[w] + s.n[w] * 0.16 + (r() - 0.5) * 0.2; } // couchés depuis l'épi
      P.carte({ ...s, dir, l, w: 0.019 * large * (0.8 + 0.5 * r()), seg: finesse < 3 ? 1 : 2, pointu: false, chute: t.cheveux === 'boucles' ? 1.5 : 1, bande: t.cheveux === 'boucles' ? BANDE.boucles : BANDE.cheveux, tour: (r() - 0.5) * 0.8, ...teinter(t.poil, r, v.blanc || 0, 0) });
    }
  }
  if (ras && finesse > 1 && lots.cheveux.length && !couvert) duvet(P, t, { q, racineDe, r, C });
  if (finesse > 1) sourcils(P, t, q, racineDe, r, finesse);
}

/** Cheveux ras à distance de jeu : la peau peinte fait la base, des poils d'un triangle, fins et serrés, fondent le bord du front, des tempes et de la nuque. */
function duvet(P, t, { q, racineDe, r, C }) {
  const L = [], v = t.visage, boucle = t.cheveux === 'boucles'; let somme = 0;
  for (let f = 0; f < q.index.length; f += 3) {
    const [a, b, c] = [q.index[f], q.index[f + 1], q.index[f + 2]], m = (w) => (C[3 * a + w] + C[3 * b + w] + C[3 * c + w]) / 3, z = zoneCheveux(m(0), m(1), m(2), v.calvitie); if (z < 0.06 || (t.coiffe && (m(1) > 1.7 || m(2) > 0.03))) continue;
    const e = [0, 1, 2].map((w) => q.p[3 * b + w] - q.p[3 * a + w]), g = [0, 1, 2].map((w) => q.p[3 * c + w] - q.p[3 * a + w]); somme += Math.hypot(...croix(e, g)) * (z < 0.9 ? 2.6 : 1); L.push([f, somme]);
  }
  for (let i = 0; i < (t.coiffe ? 170 : 520) && L.length; i++) {
    const x = r() * somme; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b) >> 1; if (L[m][1] < x) a = m + 1; else b = m; }
    let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const s = racineDe(L[a][0], u, w), [X, Y, Z] = s.c; if (zoneCheveux(X, Y, Z, v.calvitie, 0.008) < 0.45) continue;
    const d = boucle ? [r() - 0.5, r() - 0.5, r() - 0.5] : [X * 9, -0.5, (Z + 0.045) * 9], k = d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2], c = unite(d.map((y, j) => y - k * s.n[j]));
    P.carte({ ...s, p: s.p.map((y, j) => y + s.n[j] * (boucle ? 0.005 : 0.0015)), dir: c.map((y, j) => y + s.n[j] * (boucle ? 0.8 : 0.22)), l: (boucle ? 0.007 : 0.009) * (0.7 + 0.6 * r()), w: 0.0017 * (0.55 + 0.45 * r()), seg: 1, pointu: true, chute: 0.3, bande: BANDE.brin, ...estomper(teinter(t.poil, r, v.blanc || 0, 0), t.peau, 0.5) });
  }
}

/** [mèches, longueur sur la joue, au menton, poils de moustache] */
const BARBES = { courte: [230, 0.013, 0.015, 70], pleine: [320, 0.026, 0.062, 110], longue: [280, 0.036, 0.175, 110], collier: [210, 0.018, 0.04, 0], bouc: [135, 0.022, 0.09, 150], moustache: [0, 0, 0, 170] };
/** Barbe en trois couches : un cœur sombre qui donne la forme, des mèches effilées, quelques poils fous ; moustache poil à poil. */
function planterBarbe(P, t, { tirer, r, finesse, dose, large, neige, os, peau }) {
  const [nb, l0, l1, poils] = BARBES[t.barbe] || BARBES.courte, n = Math.round(nb * dose * (finesse === 2 ? 1.35 : 1)), v = t.visage, poil = t.poilBarbe || t.poil, coeur = Math.round(n * (l1 > 0.05 ? 0.2 : 0)), folles = finesse > 2 ? Math.round(n * 0.1) : 0;
  const levre = (c) => c[1] > 1.5825 && Math.abs(c[0]) < 0.036;
  const chercher = (ok) => { for (let i = 0; i < 40; i++) { const s = tirer('barbe'); if (ok(s.c)) return s; } return null; };
  const auMenton = ([x, y, z]) => adoucir(0.062, 0.01, Math.abs(x)) * adoucir(1.582, 1.54, y) * adoucir(0.02, 0.07, z);
  if (finesse > 2 || t.barbe !== 'courte') for (let i = 0; i < n + folles; i++) { // la barbe courte de jeu est peinte
    const fond = i < coeur, folle = i >= n, s = chercher((c) => !levre(c) && (!fond || auMenton(c) > 0.35)); if (!s) continue;
    const [x, y, z] = s.c, sg = Math.sign(x) || 1, bord = 0.45 + 0.55 * adoucir(0.05, 0.85, zoneBarbe(t.barbe, x, y, z, finesse === 2 ? 0.005 : 0)), menton = auMenton(s.c);
    const l = mixer(l0, l1, menton ** 1.3) * (fond ? 0.8 + 0.15 * r() : 0.62 + 0.5 * r()) * bord * (folle ? 1.12 : 1), long = l > 0.05, jeu = finesse < 3, e = fond ? 0.12 : folle ? 0.7 : jeu ? 0.14 : 0.3, leve = jeu ? 0.6 : 1;
    const dir = [s.n[0] * 0.34 * leve * bord - sg * 0.16 * menton + (r() - 0.5) * e, -0.95 + 0.15 * r(), s.n[2] * 0.4 * leve * bord + 0.16 * menton + (r() - 0.5) * e];
    const c = teinter(poil, r, v.blanc || 0, neige); if (finesse < 3) estomper(c, t.peau, 0.22 + 0.85 * (1 - bord)); if (fond) { c.racine = c.racine.map((q) => q * 0.55); c.pointe = c.pointe.map((q) => q * 0.7); }
    P.carte({ ...s, p: s.p.map((q, w) => q + s.n[w] * (fond ? -0.001 : 0.0008)), dir, l, w: (fond ? 0.042 : long ? 0.028 : 0.024) * bord * (jeu && !fond ? 0.72 : 1) * large * (0.75 + 0.5 * r()), seg: finesse < 3 ? (long ? finesse : 1) : long ? 3 : 2, pointu: false, chute: long ? 1.15 : 0.6, bas: long ? [-x * (fond ? 4 : 6), -1, 0.1] : [0, -1, 0], bande: folle ? BANDE.folles : i % 2 ? BANDE.barbe : BANDE.barbe2, tour: (r() - 0.5) * (fond ? 0.4 : 0.9), bout: long ? [os, 0.85] : null, ...c });
  }
  // Moustache : chaque poil part du sillon du nez et se couche vers le coin de la bouche.
  const m = Math.round(poils * [0, 0.12, 2.6, 1][finesse]), gros = [0, 3.4, 0.55, 1][finesse], longs = { courte: 0.011, moustache: 0.017, bouc: 0.023 }[t.barbe] ?? 0.02;
  for (let i = 0; i < m; i++) {
    const sg = i % 2 ? 1 : -1, u = r() ** 0.8, a = 0.0022 + 0.031 * u, x = sg * a, s = peau(x, mixer(1.5932 - 0.003 * u, 1.5862 - 0.006 * u, r())); if (!s) continue; // sous la narine, au-dessus de la lèvre
    const l = longs * (0.6 + 0.6 * r()) * (0.75 + 0.35 * adoucir(0.004, 0.02, a));
    // Couché : le départ glisse sur la peau, puis le poil tombe et longe la lèvre jusqu'au coin
    const cap = [sg * (0.25 + 0.75 * adoucir(0, 0.018, a)) + (r() - 0.5) * 0.25, -0.8 + (r() - 0.5) * 0.2, 0], n = s.n, k = cap[0] * n[0] + cap[1] * n[1], couche = unite(cap.map((q, w) => q - k * n[w])).map((q, w) => q + n[w] * (0.1 + 0.1 * r()));
    P.carte({ ...s, p: s.p.map((q, w) => q + s.n[w] * 0.001), dir: couche, l, w: 0.0021 * gros * (0.7 + 0.6 * r()), seg: finesse > 2 ? 2 : 1, pointu: true, chute: 0.75, bas: [sg * 0.1, -1, -0.2], bande: BANDE.brin, ...(finesse > 2 ? teinter(poil, r, v.blanc || 0, neige * 0.6) : estomper(teinter(poil, r, v.blanc || 0, neige * 0.6), t.peau, 0.3)) });
  }
}

/** Retrouve la peau, vue de face, sous un point (x, y) du visage de référence, entre deux hauteurs. */
function peauDevant(q, racineDe, y0, y1) {
  const C = q.canon, zone = []; for (let f = 0; f < q.index.length; f += 3) { const i = q.index[f]; if (C[3 * i + 2] > 0.05 && C[3 * i + 1] > y0 - 0.006 && C[3 * i + 1] < y1 + 0.006) zone.push(f); }
  return (x, y) => {
    let mieux = null, zm = -1;
    for (const f of zone) {
      const [a, b, c] = [q.index[f] * 3, q.index[f + 1] * 3, q.index[f + 2] * 3], d = (C[b] - C[a]) * (C[c + 1] - C[a + 1]) - (C[c] - C[a]) * (C[b + 1] - C[a + 1]); if (Math.abs(d) < 1e-12) continue;
      const u = ((x - C[a]) * (C[c + 1] - C[a + 1]) - (C[c] - C[a]) * (y - C[a + 1])) / d, w = ((C[b] - C[a]) * (y - C[a + 1]) - (x - C[a]) * (C[b + 1] - C[a + 1])) / d;
      if (u >= -0.01 && w >= -0.01 && u + w <= 1.01) { const z = C[a + 2] * (1 - u - w) + C[b + 2] * u + C[c + 2] * w; if (z > zm) { zm = z; mieux = [f, u, w]; } }
    }
    return mieux && racineDe(...mieux);
  };
}

/** Sourcils : des poils un à un, couchés, relevés près du nez, tombants vers la tempe. */
function sourcils(P, t, q, racineDe, r, finesse) {
  const v = t.visage, ep = v.sourcil ?? 1, n = Math.round((finesse > 2 ? 78 : 42) * (0.6 + 0.4 * ep));
  const chercher = peauDevant(q, racineDe, 1.645, 1.69);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const u = (i + 0.6 * r()) / n, x = 0.0105 + 0.04 * u, y = (v.pose ? 1.6586 + 0.0082 * Math.sin(Math.PI * (u * 0.78 + 0.03)) : 1.6595 + 0.0085 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08))) - 0.003 * u + (r() + r() - 1) * 0.0044 * ep * (1 - 0.62 * u), a = chercher(s * x, y);
    if (!a) continue;
    if (v.balafre && s < 0 && Math.abs(u - 0.46) < 0.07) continue; // la cicatrice coupe le sourcil
    const m = (1 - adoucir(0, 0.22, u)) * (v.femme || v.pose ? 0.3 : 1); // relevés près du nez, à peine chez une femme : sinon elle a l'air inquiète
    P.carte({ ...a, p: a.p.map((k, w) => k + a.n[w] * 0.0012), dir: [s * (1 - 0.6 * m) + a.n[0] * 0.18, 0.85 * m - 0.28 * u + (r() - 0.5) * 0.35, a.n[2] * 0.2 - 0.5 * u], l: (0.0075 + 0.0055 * r()) * (0.72 + 0.3 * ep) * (1 - 0.35 * u), w: (finesse > 2 ? 0.0014 : 0.0017) * (0.7 + 0.6 * r()), seg: 1, pointu: true, chute: 0.3, bas: [0, -1, 0], bande: BANDE.brin, ...(finesse > 2 ? teinter(t.poil, r, (v.blanc || 0) * 0.7, 0) : estomper(teinter(t.poil, r, (v.blanc || 0) * 0.7, 0), t.peau, 0.3)) });
  }
}

/** Fourrure : des bandes continues de poils, étagées autour d'un anneau (col, bord de bonnet), puis quelques jarres isolés. */
export function fourrer(P, { c, rx, rz, tube, ix = 0, os, couleur, clair, rangs = 6, tours = 26, l = 0.03, sens = -1, graine = 5, arc = [-1.9, 2.2], leve = 1, travers = 0 }, finesse, neige = 0) {
  if (finesse < 1) return;
  const r = hasard(graine), o = []; for (let i = 0; i < os.length; i += 2) o.push(P.rang.get(os[i]), os[i + 1]);
  const A = teinte(couleur), B = teinte(clair), cx = Math.cos(ix), sx = Math.sin(ix), R = finesse > 2 ? rangs : Math.ceil(rangs / 2), N = finesse > 2 ? tours : finesse > 1 ? 16 : 10, seg = finesse > 2 && l > 0.035 ? 2 : 1;
  const tourner = (v) => [v[0], v[1] * cx - v[2] * sx, v[1] * sx + v[2] * cx];
  /** Racine et normale au point (a, t) de l'anneau. */
  const point = (a, t) => { const k = Math.cos(t), q = rx + tube * k, w = rz + tube * k; return { p: tourner([Math.sin(a) * q, Math.sin(t) * tube * 1.1, Math.cos(a) * w]).map((x, i) => x + c[i]), n: tourner(unite([Math.sin(a) * k, Math.sin(t), Math.cos(a) * k])) }; };
  const pousser = (n, a, e) => unite([n[0] * leve + Math.cos(a) * travers + (r() - 0.5) * e, n[1] * 0.7 * leve + sens * 0.6 + (r() - 0.5) * e, n[2] * leve - Math.sin(a) * travers + (r() - 0.5) * e]);
  const teintes = (t) => { const e = r(), blanc = neige && t > -0.2 && r() < neige * 0.55 ? 0.6 : 0, q = [0, 1, 2].map((w) => mixer(A[w], B[w], e * e) * (0.7 + 0.5 * r())); return [q.map((x) => x * 0.4), q.map((x) => mixer(x * 1.3, 0.72, blanc))]; };
  for (let i = 0; i < R; i++) {
    const t = mixer(arc[0], arc[1], (i + 0.5) / R), decale = r() * 6, cols = [];
    for (let j = 0; j < N; j++) {
      const a = decale + ((j + 0.35 * (r() - 0.5)) / N) * Math.PI * 2, { p, n } = point(a, t + (r() - 0.5) * 0.7), d = pousser(n, a, 0.35), long = l * (0.75 + 0.6 * r()), [bas, haut] = teintes(t), col = [], q = [...p];
      for (let s = 0; s <= seg; s++) { const u = s / seg; col.push({ p: [...q], n: unite(n.map((x, w) => x + 0.35 * d[w] * u)), c: bas.map((x, w) => mixer(x, haut[w], u)) }); for (let w = 0; w < 3; w++) q[w] += (d[w] * long) / seg; d[1] += sens * 0.35; unite(d); }
      cols.push(col);
    }
    P.bandeau([...cols, cols[0]], i % 2 ? BANDE.fourrure : BANDE.fourrure2, o);
  }
  if (finesse > 2) for (let i = 0; i < 18; i++) {
    const a = r() * 6.283, t = mixer(arc[0], arc[1], r()), { p, n } = point(a, t), [racine, pointe] = teintes(t);
    P.carte({ p, n, dir: pousser(n, a, 0.9), l: l * (0.9 + 0.5 * r()), w: 0.03, seg: 1, chute: 0.4, bas: [0, sens, 0], bande: BANDE.folles, os: o, tour: (r() - 0.5) * 2, racine, pointe });
  }
}
