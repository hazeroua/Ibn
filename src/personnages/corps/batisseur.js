// Fabrique de volumes ronds : tout un personnage finit dans une seule géométrie,
// à couleurs par sommet et normales lissées, dont chaque sommet suit un à quatre os.
import * as THREE from 'three';
import { MATIERE, MATIERES } from './matiere.js';
import { lisser, souder } from './lissage.js';

export { MATIERE, MATIERES };

const cacheCouleurs = new Map();
/** Couleur hexadécimale vers triplet linéaire (mis en cache, ne pas modifier). */
export function teinte(hex) {
  if (typeof hex !== 'string') return hex;
  let c = cacheCouleurs.get(hex);
  if (!c) {
    const k = new THREE.Color(hex);
    c = [k.r, k.g, k.b];
    cacheCouleurs.set(hex, c);
  }
  return c;
}
const melange = new THREE.Color();
const autre = new THREE.Color(), nuances = new Map(); // une toison redemande la même teinte à chaque sommet
/** Mélange deux couleurs hexadécimales, renvoie une chaîne #rrggbb. */
export function nuance(a, b, t) {
  const cle = a + b + t; let c = nuances.get(cle); if (c) return c;
  c = '#' + melange.set(a).lerp(autre.set(b), t).getHexString(); if (nuances.size < 4000) nuances.set(cle, c); return c;
}
/** Rapproche sur place le triplet c de la couleur hex. */
export function virer(c, hex, t) {
  const d = teinte(hex);
  c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t;
}
/** Assombrit (k < 1) ou éclaircit sur place le triplet c. */
export function eclat(c, k) { c[0] *= k; c[1] *= k; c[2] *= k; }

/** Choisit une valeur selon le niveau de détail : 0 (foule), 1 (moyen), 2 (proche), 3 (gros plan : proche, en plus fin). */
export const niveau = (detail, foule, moyen, proche) => (detail > 2 && Number.isInteger(proche) && proche > 3 ? Math.round(proche * 1.6) : detail > 1 ? (sobre < 1 && Number.isInteger(proche) && Number.isInteger(moyen) ? Math.round(moyen + (proche - moyen) * sobre) : proche) : detail ? moyen : foule);
let sobre = 1;
/** Un passant vu de près n'a pas besoin de la finesse d'un héros : ses tours comptent moins de facettes. part : 1 = tout garder. */
export const alleger = (part) => { sobre = part; };
/** Une pièce qui se découpe sur le ciel garde tous ses points : `faire` tourne à pleine finesse, puis la part revient. */
export const plein = (faire) => { const part = sobre; sobre = 1; faire(); sobre = part; };

/** Mélange deux pesées d'os et garde les quatre plus fortes. */
export function melerOs(a, b, t) {
  if (t <= 0 || a === b) return a;
  if (t >= 1) return b;
  const m = new Map();
  const verser = (o, k) => { if (typeof o === 'string') m.set(o, (m.get(o) || 0) + k); else for (let i = 0; i < o.length; i += 2) m.set(o[i], (m.get(o[i]) || 0) + o[i + 1] * k); };
  verser(a, 1 - t); verser(b, t);
  return [...m].filter((e) => e[1] > 0.004).sort((x, y) => y[1] - x[1]).slice(0, 4).flat();
}

const PLI = Math.cos((78 * Math.PI) / 180);
const CHAMPS = ['rx', 'av', 'ar', 'incl', 'tz', 'carre'];

/** Densifie une suite d'anneaux par Catmull-Rom : `sub` tranches par intervalle. */
function densifier(A, sub, carre) {
  const R = A.map((r, i) => ({ ...r, i, t: i, ar: r.ar ?? r.av ?? r.rx, av: r.av ?? r.rx, incl: r.incl || 0, tz: r.tz || 0, carre: r.carre || carre }));
  if (sub <= 1 || R.length < 3) return R;
  const u = [0];
  for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i]; u.push(u[i - 1] + Math.max(1e-5, Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2], (b.rx - a.rx) * 0.7))); }
  const lire = (i, t, f) => {
    const a = f(R[i]), b = f(R[i + 1]), h = u[i + 1] - u[i], d = (b - a) / h;
    const pente = (j) => { const v = u[j] - u[j - 1], w = u[j + 1] - u[j], x = f(R[j]); return (((x - f(R[j - 1])) / v) * w + ((f(R[j + 1]) - x) / w) * v) / (v + w); };
    const m0 = i ? pente(i) : d, m1 = i < R.length - 2 ? pente(i + 1) : d, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * m1;
  };
  const S = [];
  for (let i = 0; i < R.length - 1; i++) {
    S.push(R[i]);
    for (let q = 1; q < sub; q++) {
      const t = q / sub, r = { ...R[i], t: i + t, c: [0, 1, 2].map((k) => lire(i, t, (x) => x.c[k])) };
      for (const c of CHAMPS) r[c] = lire(i, t, (x) => x[c]);
      r.rx = Math.max(0, r.rx); r.av = Math.max(0, r.av); r.ar = Math.max(0, r.ar);
      if (R[i].os && typeof R[i].os !== 'function' && R[i + 1].os) r.os = melerOs(R[i].os, R[i + 1].os, t);
      if (R[i].coul && R[i + 1].coul) { const a = teinte(R[i].coul), b = teinte(R[i + 1].coul); r.fondu = a.map((x, k) => x + (b[k] - x) * t); }
      S.push(r);
    }
  }
  S.push(R[R.length - 1]);
  return S;
}

export class Batisseur {
  /** @param {string[]} os noms des os, dans l'ordre du squelette */
  constructor(os) {
    this.rang = new Map(os.map((n, i) => [n, i]));
    this.p = []; this.c = []; this.si = []; this.sw = []; this.f = [];
    this.fp = []; this.fc = []; this.z = []; this.pieces = 0; this.joints = [];
    this.m = []; this.r = []; this.w = []; this.bruts = []; this.a = []; this.accroche = null;
    /** Matière des sommets créés, et exceptions par couleur : { '#d8a93f': MATIERES.metal }. */
    this.matiere = MATIERES.laine; this.parCouleur = {};
    /** Relief fin des nappes : { couche (voir reliefs.js), force, ku : motifs par tour, kv : motifs par mètre ou, avec long, sur la longueur }. */
    this.tissu = null; this._u = 0; this._v = 0;
    /** Pièce d'habit en cours (PIECE, etoffes.js) et couleurs de ses galons : la couture (etoffes_plis.js) s'en sert. */
    this.piece = 0; this.galons = null; this.h = [];
    /** Nom donné aux sommets créés, pour `souder`. */
    this.zone = '';
    /** Assombrissement par sommet (occlusion peinte) : (x, y, z) -> facteur. */
    this.ombrage = null;
    /** Transformation appliquée à tout nouveau sommet. */
    this.matrice = null;
  }

  get triangles() { return this.f.length / 3; }

  /** Ajoute un sommet. `os` : 'nom' ou ['nom', poids, 'nom', poids...]. */
  sommet(x, y, z, couleur, os, source = couleur) {
    if (this.matrice) {
      const e = this.matrice.elements;
      const X = e[0] * x + e[4] * y + e[8] * z + e[12];
      const Y = e[1] * x + e[5] * y + e[9] * z + e[13];
      z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y;
    }
    const o = this.ombrage ? this.ombrage(x, y, z) : 1, c = teinte(couleur);
    this.p.push(x, y, z);
    this.c.push(c[0] * o, c[1] * o, c[2] * o);
    this.z.push(this.zone); this.h.push(this.piece ? this.piece + (this.galons?.has(source) ? 16 : 0) : 0);
    const e = this.tissu;
    this.m.push(this.parCouleur[source] ?? this.matiere); this.a.push(this.accroche);
    if (couleur.disque) this.r.push(couleur.disque[0], couleur.disque[1], 0); else if (e) this.r.push(this._u * e.ku + (e.du || 0), e.long ? this._v * e.kv : y * e.kv, e.couche + Math.min(0.99, e.force)); else this.r.push(0, 0, 0);
    this.w.push(source === couleur || !couleur.neige ? 0 : couleur.neige);
    const i = [0, 0, 0, 0], w = [0, 0, 0, 0];
    if (typeof os === 'string') { i[0] = this._os(os); w[0] = 1; } else {
      let s = 0;
      for (let k = 0; k < os.length && k < 8; k += 2) { i[k / 2] = this._os(os[k]); w[k / 2] = os[k + 1]; s += os[k + 1]; }
      for (let k = 0; k < 4; k++) w[k] /= s || 1;
    }
    this.si.push(...i); this.sw.push(...w);
    return this.p.length / 3 - 1;
  }

  _os(nom) {
    const r = this.rang.get(nom);
    if (r === undefined) throw new Error('Os inconnu : ' + nom);
    return r;
  }

  /**
   * Tout ce que `faire` modèle sera posé sur l'étoffe une fois cousue, et suivra ses os (etoffes_pose.js) : un bouton ne flotte pas, une bourse n'entre pas dans le ventre.
   * centre : son milieu ; e : distance voulue entre ce milieu et l'étoffe ; pieces : les pièces d'habit qui le portent (PIECE, etoffes.js).
   */
  accrocher(centre, e, pieces, faire) { const p = this.piece; this.piece = 0; this.accroche = { c: centre, e, pieces, liste: [] }; faire(); this.accroche = null; this.piece = p; }

  /** Demande que les normales des zones a et b se fondent sur `rayon` mètres. */
  souder(a, b, rayon) { this.joints.push([a, b, rayon]); }

  /**
   * Nappe de facettes. point(i, j) -> [x, y, z] ; i le long (0..nu), j autour (0..nv).
   * couleur : hex ou (i, j) -> hex|null (null = trou). La limite entre deux couleurs reste nette.
   * nuancer(i, j, p, c) : dégradé, modifie sur place le triplet c du sommet.
   * os : pesée ou (i, j, p) -> pesée ; pli : angle (degrés) au-delà duquel l'arête reste vive.
   */
  grille(nu, nv, point, couleur, os, { ferme = true, bas = false, haut = false, nuancer = null, pli = 0 } = {}) {
    const pts = [], memo = new Map(), debut = this.f.length, seuil = pli ? Math.cos((pli * Math.PI) / 180) : PLI;
    const cols = ferme ? nv : nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j < cols; j++) pts.push(point(i, j));
    const coul = typeof couleur === 'function' ? couleur : () => couleur;
    const osDe = typeof os === 'function' ? os : () => os;
    const som = (i, j, c) => {
      const jj = ferme ? j % nv : j, cle = i * 1000 + (this.tissu ? j : jj) + String(c);
      let r = memo.get(cle);
      if (r === undefined) {
        const p = pts[i * cols + jj];
        let t = c;
        if (nuancer) { t = [...teinte(c)]; nuancer(i, jj, p, t); }
        this._u = j / nv; this._v = i / nu;
        r = this.sommet(p[0], p[1], p[2], t, osDe(i, jj, p), c);
        memo.set(cle, r);
      }
      return r;
    };
    const { p, f } = this;
    const ecart = (a, b) => (p[3 * a] - p[3 * b]) ** 2 + (p[3 * a + 1] - p[3 * b + 1]) ** 2 + (p[3 * a + 2] - p[3 * b + 2]) ** 2;
    const face = (a, b, c) => { if (ecart(a, b) > 1e-11 && ecart(b, c) > 1e-11 && ecart(a, c) > 1e-11) f.push(a, b, c); };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const c = coul(i, j);
        if (!c) continue;
        const a = som(i, j, c), b = som(i, j + 1, c), d = som(i + 1, j, c), e = som(i + 1, j + 1, c);
        // La plus courte diagonale suit le mieux la courbure.
        if (ecart(b, d) < ecart(a, e) * 0.999) { face(a, b, d); face(b, e, d); } else { face(a, b, e); face(a, e, d); }
      }
    }
    for (const [bout, i] of [[bas, 0], [haut, nu]]) {
      if (!bout) continue;
      const m = [0, 0, 0];
      for (let j = 0; j < cols; j++) { const q = pts[i * cols + j]; m[0] += q[0] / cols; m[1] += q[1] / cols; m[2] += q[2] / cols; }
      if (Array.isArray(bout)) { m[0] += bout[0]; m[1] += bout[1]; m[2] += bout[2]; }
      const c = coul(i ? nu - 1 : 0, 0) || coul(i ? nu - 1 : 0, Math.floor(nv / 2));
      let t = c;
      if (nuancer) { t = [...teinte(c)]; nuancer(i, 0, m, t); }
      this._u = 0.5; this._v = i / nu;
      const centre = this.sommet(m[0], m[1], m[2], t, osDe(i, 0, m), c);
      for (let j = 0; j < nv; j++) {
        const a = som(i, j, c), b = som(i, j + 1, c);
        if (i) face(centre, a, b); else face(centre, b, a);
      }
    }
    this._orienter(debut);
    this.pieces++;
    for (let i = debut; i < f.length; i += 3) { this.fp.push(seuil); this.fc.push(this.pieces); }
  }

  /** Retourne les facettes créées depuis `debut` si leur volume signé est négatif (normales vers l'intérieur). */
  _orienter(debut) {
    const { f, p } = this;
    let cx = 0, cy = 0, cz = 0, volume = 0;
    const n = f.length - debut;
    for (let i = debut; i < f.length; i++) { cx += p[f[i] * 3] / n; cy += p[f[i] * 3 + 1] / n; cz += p[f[i] * 3 + 2] / n; }
    for (let i = debut; i < f.length; i += 3) {
      const a = f[i] * 3, b = f[i + 1] * 3, c = f[i + 2] * 3;
      const ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[b] - cx, by = p[b + 1] - cy, bz = p[b + 2] - cz;
      const dx = p[c] - cx, dy = p[c + 1] - cy, dz = p[c + 2] - cz;
      volume += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx);
    }
    if (volume < 0) for (let i = debut; i < f.length; i += 3) { const k = f[i + 1]; f[i + 1] = f[i + 2]; f[i + 2] = k; }
  }

  /**
   * Volume à sections elliptiques. Chaque anneau :
   * { c:[x,y,z], rx, av, ar?, incl?, tz?, os?, coul? } — `av`/`ar` : demi-profondeurs avant et arrière,
   * `incl` : inclinaison de la section autour de X, `tz` : autour de Z. axe 'y' : sections horizontales ; 'z' : verticales.
   * sub : tranches de Catmull-Rom par intervalle. arc : [a0, a1] ou (anneau) -> [a0, a1] pour une nappe ouverte.
   * angles : positions imposées des colonnes, de 0 à 1 (bords nets d'un galon).
   * couleur(i, j, r, a) : par facette (i = intervalle d'origine) ; fondre : dégradé entre les `coul` des anneaux.
   * nuancer(r, a, p, c, m) : dégradé par sommet, m = relief local. bas/haut : true (plat), 'rond' ou décalage du centre.
   */
  fuseau(anneaux, { n = 8, couleur = '#ffffff', os, axe = 'y', carre = 2, forme = null, bas = true, haut = true, arc = null, sub = 1, angles = null, fondre = false, nuancer = null, pli = 0, deplacer = null } = {}) {
    const R = densifier(anneaux, sub, carre), nb = angles ? angles.length - 1 : n;
    const arrondir = (fin) => {
      const r = fin ? R[R.length - 1] : R[0], q = fin ? R[R.length - 2] : R[1], d = r.c.map((x, k) => x - q.c[k]), l = Math.hypot(...d) || 1, h = Math.min(r.rx, r.av) * 0.75;
      const s = { ...r, c: r.c.map((x, k) => x + (d[k] / l) * h * 0.62), rx: r.rx * 0.74, av: r.av * 0.74, ar: r.ar * 0.74 };
      if (fin) { R.push(s); s.i = r.i - 1; } else { R.unshift(s); s.i = r.i; }
      return d.map((x) => (x / l) * h * 0.38);
    };
    const finBas = bas === 'rond' ? arrondir(false) : bas, finHaut = haut === 'rond' ? arrondir(true) : haut;
    const angle = (r, j) => {
      const u = angles ? angles[j] : j / nb, b = typeof arc === 'function' ? arc(r) : arc;
      return b ? b[0] + (b[1] - b[0]) * u : u * Math.PI * 2;
    };
    const relief = new Float32Array(R.length * (nb + 1)).fill(1);
    const point = (i, j) => {
      const r = R[i], a = angle(r, j);
      let s = Math.sin(a), k = Math.cos(a);
      const e = 2 / r.carre;
      if (e !== 1) { s = Math.sign(s) * Math.abs(s) ** e; k = Math.sign(k) * Math.abs(k) ** e; }
      const m = forme ? forme(a, r) : 1;
      relief[i * (nb + 1) + j] = m;
      const x = s * r.rx * m, v = k * (k > 0 ? r.av : r.ar) * m, inc = r.incl;
      const X = r.tz ? x * Math.cos(r.tz) : x, Y = r.tz ? x * Math.sin(r.tz) : 0;
      if (axe === 'y') { const q = [r.c[0] + X, r.c[1] + Y - v * Math.sin(inc), r.c[2] + v * Math.cos(inc)]; if (deplacer) deplacer(q, a); return q; } // deplacer : retouche libre du point (ourlet relevé, pan de travers)
      return [r.c[0] + X, r.c[1] + Y + v * Math.cos(inc), r.c[2] + v * Math.sin(inc)];
    };
    const fixe = typeof couleur !== 'function';
    const coul = fondre ? () => '#ffffff' : fixe ? (i) => R[i].coul || couleur : (i, j) => couleur(R[i].i, j, R[i], (angle(R[i], j) + angle(R[i], j + 1)) / 2);
    const nuer = fondre || nuancer ? (i, j, p, c) => {
      const r = R[i];
      if (fondre) { const t = r.fondu || teinte(r.coul || couleur); c[0] = t[0]; c[1] = t[1]; c[2] = t[2]; }
      if (nuancer) nuancer(r, angle(r, j), p, c, relief[i * (nb + 1) + j]);
    } : null;
    const osF = (i, j, p) => { const o = R[i].os || os; return typeof o === 'function' ? o(p[0], p[1], p[2]) : o; };
    this.grille(R.length - 1, nb, point, coul, osF, { ferme: !arc, bas: arc ? false : finBas, haut: arc ? false : finHaut, nuancer: nuer, pli: pli || (nb < 6 ? 110 : 0) });
  }

  /** Ellipsoïde. */
  boule(c, rx, ry, rz, couleur, os, n = 8, m = 5, nuancer = null) {
    this.grille(m, n, (i, j) => {
      const t = -Math.PI / 2 + (Math.PI * i) / m, a = (j / n) * Math.PI * 2;
      return [c[0] + rx * Math.cos(t) * Math.sin(a), c[1] + ry * Math.sin(t), c[2] + rz * Math.cos(t) * Math.cos(a)];
    }, couleur, os, { nuancer, pli: 120 });
  }

  /** Membre droit entre deux points : rayons r0 -> r1, section à n côtés. */
  tige(a, b, r0, r1, couleur, os, n = 5, osB = os) {
    this.meche([[...a, r0, os], [...b, r1, osB]], { n, sub: 1, couleur, bouts: true });
  }

  /**
   * Boyau souple le long de points [x, y, z, rayon, os?] : mèche, sourcil, corne, doigt, courroie.
   * aplat : épaisseur relative dans la direction `ref`.
   */
  meche(pts, { n = 6, sub = 3, couleur, os, aplat = 1, ref = null, bouts = false, nuancer = null } = {}) {
    const A = pts.map((q) => ({ c: [q[0], q[1], q[2]], rx: q[3], os: q[4] || os })), R = densifier(A, sub, 2);
    const T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), reperes = [];
    R.forEach((r, i) => {
      const a = R[Math.max(0, i - 1)].c, b = R[Math.min(R.length - 1, i + 1)].c;
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (i) N.copy(V); else if (ref) N.set(...ref); else N.set(0, Math.abs(T.y) > 0.8 ? 0 : 1, Math.abs(T.y) > 0.8 ? 1 : 0);
      if (ref) N.set(...ref);
      U.crossVectors(N, T).normalize(); V.crossVectors(T, U);
      reperes.push([U.x, U.y, U.z, V.x, V.y, V.z]);
    });
    this.grille(R.length - 1, n, (i, j) => {
      const t = (j / n) * Math.PI * 2, r = R[i], k = reperes[i], s = Math.sin(t) * r.rx, q = Math.cos(t) * r.rx * aplat;
      return [r.c[0] + k[0] * s + k[3] * q, r.c[1] + k[1] * s + k[4] * q, r.c[2] + k[2] * s + k[5] * q];
    }, couleur, (i) => R[i].os, { bas: bouts || A[0].rx > 0.002, haut: bouts || A[A.length - 1].rx > 0.002, pli: bouts ? 0 : 120, nuancer: nuancer && ((i, j, p, c) => nuancer(R[i].t / (R.length > 1 ? A.length - 1 : 1), (j / n) * Math.PI * 2, p, c)) });
  }

  /** Boîte à arêtes vives, éventuellement effilée vers le haut (`eff` : facteur du dessus). */
  boite(c, lx, ly, lz, couleur, os, eff = 1) {
    this.grille(1, 4, (i, j) => {
      const e = i ? eff : 1, sx = j === 0 || j === 3 ? -1 : 1, sz = j < 2 ? 1 : -1;
      return [c[0] + (sx * lx * e) / 2, c[1] + (i ? ly : -ly) / 2, c[2] + (sz * lz * e) / 2];
    }, couleur, os, { bas: true, haut: true, pli: 40 });
  }

  /** Coussin : boîte aux arêtes et aux coins arrondis (sacoche, livre, couffin). */
  coussin(c, lx, ly, lz, couleur, os, { n = 16, m = 6, carre = 4, eff = 1, nuancer = null } = {}) {
    const e = 2 / carre, p = (v) => Math.sign(v) * Math.abs(v) ** e;
    this.grille(m, n, (i, j) => {
      const t = -Math.PI / 2 + (Math.PI * i) / m, a = ((j + 0.5) / n) * Math.PI * 2, y = p(Math.sin(t)), r = p(Math.cos(t)) * (1 + ((eff - 1) * (y + 1)) / 2);
      return [c[0] + (lx / 2) * r * p(Math.sin(a)), c[1] + (ly / 2) * y, c[2] + (lz / 2) * r * p(Math.cos(a))];
    }, couleur, os, { nuancer });
  }

  /** Bourrelet en anneau (turban, corde, collier) ; incliné par (ix, iz). arcTube : part visible de la section. */
  rouleau(c, rx, rz, tube, couleur, os, { n = 14, m = 5, ix = 0, iz = 0, aplat = 1, bosse = 0.06, arcTube = null, nuancer = null, phase = 0 } = {}) {
    const cx = Math.cos(ix), sx = Math.sin(ix), cz = Math.cos(iz), sz = Math.sin(iz), T = arcTube || [0, Math.PI * 2];
    this.grille(m, n, (i, j) => {
      const a = (j / n) * Math.PI * 2, t = T[0] + (i / m) * (T[1] - T[0]);
      const g = tube * (1 + bosse * Math.sin(a * 3 + ix * 9 + phase) + bosse * 0.6 * Math.sin(a * 5 + t + phase));
      const r = Math.cos(t) * g, y0 = Math.sin(t) * g * aplat;
      const x = Math.sin(a) * (rx + r), z = Math.cos(a) * (rz + r);
      const y1 = y0 * cx - z * sx, z1 = y0 * sx + z * cx;
      return [c[0] + x * cz - y1 * sz, c[1] + x * sz + y1 * cz, c[2] + z1];
    }, couleur, os, { pli: 120, nuancer: nuancer && ((i, j, p, k) => nuancer(T[0] + (i / m) * (T[1] - T[0]), (j / n) * Math.PI * 2, p, k)) });
  }

  /** Ruban à deux bords le long de points [[x, y, z, demiLargeurX, demiLargeurZ, os], ...], bombé de `galbe`. */
  ruban(pts, couleur, os, { sub = 1, galbe = 0, nuancer = null } = {}) {
    const L = pts.length - 1, cols = galbe ? 4 : 1;
    const lire = (u, k) => {
      const i = Math.min(L - 1, Math.floor(u)), t = u - i, v = (q) => pts[Math.max(0, Math.min(L, q))][k] || 0, a = v(i - 1), b = v(i), c = v(i + 1), d = v(i + 2);
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)));
    };
    this.grille(L * sub, cols, (i, j) => {
      const u = i / sub, s = (2 * j) / cols - 1;
      return [lire(u, 0) + s * lire(u, 3), lire(u, 1), lire(u, 2) + s * lire(u, 4) + galbe * (1 - s * s)];
    }, couleur, (i) => { const u = i / sub, k = Math.min(L - 1, Math.floor(u)); return melerOs(pts[k][5] || os, pts[k + 1][5] || os, u - k); }, { ferme: false, nuancer });
  }

  /**
   * Ajoute une pièce toute faite (tête, main), normales comprises.
   * q : { n, p, no, c, si, sw, m, r?, index, cibles? : [{ rangs, d }] } — si : rangs d'os, sw : poids.
   */
  brut(q) { this.bruts.push(q); }

  /** Premier temps de geometrie(), facultatif : le lissage seul, pour que l'atelier partage l'effort entre deux images. */
  lisser() { this.lisse = lisser(this.p, this.f, this.fc, this.fp); }

  geometrie(avecOs = true) {
    const { source, normales, index } = this.lisse ?? lisser(this.p, this.f, this.fc, this.fp);
    for (const [a, b, r] of this.joints) souder(this.p, this.z, source, normales, a, b, r);
    const total = this.bruts.reduce((x, q) => x + q.n, source.length);
    const n = source.length, p = new Float32Array(total * 3), c = new Float32Array(total * 3), si = new Uint8Array(total * 4), sw = new Float32Array(total * 4), ma = new Float32Array(total), ri = new Float32Array(total * 4), no = new Float32Array(total * 3);
    const pieces = new Uint8Array(total), accroches = []; no.set(normales);
    for (let i = 0; i < n; i++) {
      const s = source[i];
      for (let k = 0; k < 3; k++) { p[3 * i + k] = this.p[3 * s + k]; c[3 * i + k] = this.c[3 * s + k]; ri[4 * i + k] = this.r[3 * s + k]; }
      if (this.a[s]) { if (!this.a[s].liste.length) accroches.push(this.a[s]); this.a[s].liste.push(i); }
      ma[i] = this.m[s]; pieces[i] = this.h[s]; ri[4 * i + 3] = this.w[s];
      for (let k = 0; k < 4; k++) { si[4 * i + k] = this.si[4 * s + k]; sw[4 * i + k] = this.sw[4 * s + k]; }
    }
    let d = n, cibles = null;
    for (const q of this.bruts) {
      p.set(q.p, d * 3); no.set(q.no, d * 3); c.set(q.c, d * 3); si.set(q.si, d * 4); sw.set(q.sw, d * 4); ma.set(q.m, d); if (q.r) for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) ri[4 * (i + d) + k] = q.r[3 * i + k];
      for (const i of q.index) index.push(i + d);
      if (q.cibles) { cibles ??= q.cibles.map(() => new Float32Array(total * 3)); q.cibles.forEach((e, k) => e.rangs.forEach((i, j) => { for (let x = 0; x < 3; x++) cibles[k][3 * (i + d) + x] = e.d[3 * j + x]; })); }
      d += q.n;
    }
    const g = new THREE.BufferGeometry();
    if (cibles) { g.morphAttributes.position = cibles.map((x) => new THREE.BufferAttribute(x, 3)); g.morphTargetsRelative = true; }
    g.setAttribute('aMat', new THREE.BufferAttribute(ma, 1)); g.setAttribute('aRide', new THREE.BufferAttribute(ri, 4));
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(no, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (avecOs) {
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    }
    g.setIndex(index);
    g.userData.triangles = index.length / 3; g.userData.pieces = pieces; if (accroches.length) g.userData.accroches = accroches;
    return g;
  }
}

/**
 * Assemble squelette et géométrie en un SkinnedMesh (un seul draw call).
 * @param {Array<[string, string|null, number, number, number]>} plan [nom, parent, x, y, z], positions absolues au repos
 */
export function habiller(geometrie, plan, rayon, hauteurCentre) {
  const os = {}, liste = [], abs = {};
  for (const [nom, parent, x, y, z] of plan) {
    const o = new THREE.Bone();
    o.name = nom;
    abs[nom] = [x, y, z];
    if (parent) {
      const q = abs[parent];
      o.position.set(x - q[0], y - q[1], z - q[2]);
      os[parent].add(o);
    } else o.position.set(x, y, z);
    os[nom] = o;
    liste.push(o);
  }
  const inverses = liste.map((o) => new THREE.Matrix4().makeTranslation(-abs[o.name][0], -abs[o.name][1], -abs[o.name][2]));
  const maille = new THREE.SkinnedMesh(geometrie, MATIERE);
  maille.add(liste[0]);
  maille.bind(new THREE.Skeleton(liste, inverses), new THREE.Matrix4());
  maille.castShadow = true;
  maille.receiveShadow = true;
  // Volumes englobants fixes : évite le calcul sommet par sommet pour chaque personnage.
  const centre = new THREE.Vector3(0, hauteurCentre, 0);
  maille.boundingSphere = new THREE.Sphere(centre, rayon);
  maille.boundingBox = new THREE.Box3().setFromCenterAndSize(centre, new THREE.Vector3(2 * rayon, 2 * rayon, 2 * rayon));
  return { maille, os };
}

/**
 * Donne à un être `reglerDetail(n)`, `detail` et `triangles`. Les trois géométries partagent le squelette ;
 * chacune est fabriquée au premier appel puis gardée : changer de niveau n'alloue plus rien.
 */
export function munirDetail(etre, fabriquer, depart, apres = null) {
  const g = [null, null, null];
  let n = depart;
  g[n] = etre.maille.geometry;
  etre.reglerDetail = (d) => {
    d = d > 1 ? 2 : d > 0 ? 1 : 0;
    if (d === n) return;
    n = d;
    etre.maille.geometry = g[d] || (g[d] = fabriquer(d));
    apres?.(d);
  };
  Object.defineProperties(etre, { detail: { get: () => n, enumerable: true }, triangles: { get: () => g[n].userData.triangles, enumerable: true, configurable: true } });
  return etre;
}

/** Niveau de détail demandé dans des options (proche par défaut). */
export const lireDetail = (o) => (o.detail === 0 ? 0 : o.detail === 1 ? 1 : 2);
