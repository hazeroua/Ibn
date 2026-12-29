// Fabrique de volumes low-poly : tout un personnage finit dans une seule géométrie,
// à couleurs par sommet, dont chaque sommet suit un à quatre os.
import * as THREE from 'three';

/** Matériau unique partagé par tous les personnages et animaux. */
export const MATIERE = new THREE.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  side: THREE.DoubleSide,
});
MATIERE.name = 'personnages';

const cacheCouleurs = new Map();
/** Couleur hexadécimale vers triplet linéaire (mis en cache). */
export function teinte(hex) {
  let c = cacheCouleurs.get(hex);
  if (!c) {
    const k = new THREE.Color(hex);
    c = [k.r, k.g, k.b];
    cacheCouleurs.set(hex, c);
  }
  return c;
}
const melange = new THREE.Color();
const autre = new THREE.Color();
/** Mélange deux couleurs hexadécimales, renvoie une chaîne #rrggbb. */
export const nuance = (a, b, t) => '#' + melange.set(a).lerp(autre.set(b), t).getHexString();

export class Batisseur {
  /** @param {string[]} os noms des os, dans l'ordre du squelette */
  constructor(os) {
    this.rang = new Map(os.map((n, i) => [n, i]));
    this.p = []; this.c = []; this.si = []; this.sw = []; this.f = [];
    /** Assombrissement par sommet (occlusion peinte) : (x, y, z) -> facteur. */
    this.ombrage = null;
    /** Transformation appliquée à tout nouveau sommet. */
    this.matrice = null;
  }

  get triangles() { return this.f.length / 3; }

  /** Ajoute un sommet. `os` : 'nom' ou ['nom', poids, 'nom', poids...]. */
  sommet(x, y, z, couleur, os) {
    if (this.matrice) {
      const e = this.matrice.elements;
      const X = e[0] * x + e[4] * y + e[8] * z + e[12];
      const Y = e[1] * x + e[5] * y + e[9] * z + e[13];
      z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y;
    }
    const o = this.ombrage ? this.ombrage(x, y, z) : 1;
    const c = teinte(couleur);
    this.p.push(x, y, z);
    this.c.push(c[0] * o, c[1] * o, c[2] * o);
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
   * Grille de facettes. point(i, j) -> [x, y, z] ; i le long (0..nu), j autour (0..nv).
   * couleur : hex ou (i, j) -> hex|null (null = pas de facette) ; os : idem ou (i, j, p) -> os.
   * Les arêtes entre deux couleurs restent nettes, les sommets de même couleur sont partagés.
   */
  grille(nu, nv, point, couleur, os, { ferme = true, bas = false, haut = false } = {}) {
    const pts = [], memo = new Map(), debut = this.f.length;
    const cols = ferme ? nv : nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j < cols; j++) pts.push(point(i, j));
    const coul = typeof couleur === 'function' ? couleur : () => couleur;
    const osDe = typeof os === 'function' ? os : () => os;
    const som = (i, j, c) => {
      const jj = ferme ? j % nv : j;
      const cle = i * 1000 + jj + c;
      let r = memo.get(cle);
      if (r === undefined) {
        const p = pts[i * cols + jj];
        r = this.sommet(p[0], p[1], p[2], c, osDe(i, jj, p));
        memo.set(cle, r);
      }
      return r;
    };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const c = coul(i, j);
        if (!c) continue;
        const a = som(i, j, c), b = som(i, j + 1, c), d = som(i + 1, j, c), e = som(i + 1, j + 1, c);
        // La diagonale alterne : les plis paraissent moins mécaniques.
        if ((i + j) % 2) this.f.push(a, b, d, b, e, d); else this.f.push(a, b, e, a, e, d);
      }
    }
    for (const [bout, i] of [[bas, 0], [haut, nu]]) {
      if (!bout) continue;
      const m = [0, 0, 0];
      for (let j = 0; j < cols; j++) { const p = pts[i * cols + j]; m[0] += p[0] / cols; m[1] += p[1] / cols; m[2] += p[2] / cols; }
      if (Array.isArray(bout)) { m[0] += bout[0]; m[1] += bout[1]; m[2] += bout[2]; }
      const c = coul(i ? nu - 1 : 0, 0) || coul(i ? nu - 1 : 0, Math.floor(nv / 2));
      const centre = this.sommet(m[0], m[1], m[2], c, osDe(i, 0, m));
      for (let j = 0; j < nv; j++) {
        const a = som(i, j, c), b = som(i, j + 1, c);
        if (i) this.f.push(centre, a, b); else this.f.push(centre, b, a);
      }
    }
    this._orienter(debut);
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
   * { c:[x,y,z], rx, av, ar?, incl?, os?, coul? } — `av`/`ar` : demi-profondeurs avant et arrière,
   * `incl` : inclinaison de la section autour de X. axe 'y' : sections horizontales ; 'z' : verticales.
   */
  fuseau(anneaux, { n = 8, couleur = '#ffffff', os, axe = 'y', carre = 2, forme = null, bas = true, haut = true, decale = 0, arc = null } = {}) {
    const point = (i, j) => {
      const r = anneaux[i];
      const a = arc ? arc[0] + ((arc[1] - arc[0]) * j) / n : ((j + decale) / n) * Math.PI * 2;
      let s = Math.sin(a), k = Math.cos(a);
      const e = 2 / (r.carre || carre);
      if (e !== 1) { s = Math.sign(s) * Math.abs(s) ** e; k = Math.sign(k) * Math.abs(k) ** e; }
      const m = forme ? forme(a, i, r) : 1;
      const x = s * r.rx * m;
      const v = k * (k > 0 ? r.av ?? r.rx : r.ar ?? r.av ?? r.rx) * m;
      const inc = r.incl || 0;
      if (axe === 'y') return [r.c[0] + x, r.c[1] - v * Math.sin(inc), r.c[2] + v * Math.cos(inc)];
      return [r.c[0] + x, r.c[1] + v * Math.cos(inc), r.c[2] + v * Math.sin(inc)];
    };
    const coul = typeof couleur === 'function' ? couleur : (i) => anneaux[i].coul || couleur;
    const osF = (i, j, p) => {
      const o = anneaux[i].os || os;
      return typeof o === 'function' ? o(i, j, p) : o;
    };
    this.grille(anneaux.length - 1, n, point, coul, osF, { ferme: !arc, bas: arc ? false : bas, haut: arc ? false : haut });
  }

  /** Ellipsoïde facetté. */
  boule(c, rx, ry, rz, couleur, os, n = 8, m = 5) {
    this.grille(m, n, (i, j) => {
      const t = -Math.PI / 2 + (Math.PI * i) / m, a = (j / n) * Math.PI * 2;
      return [c[0] + rx * Math.cos(t) * Math.sin(a), c[1] + ry * Math.sin(t), c[2] + rz * Math.cos(t) * Math.cos(a)];
    }, couleur, os);
  }

  /** Membre entre deux points quelconques : rayons r0 -> r1, section à n côtés. */
  tige(a, b, r0, r1, couleur, os, n = 5, osB = os) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const vertical = Math.abs(d.y) > 0.9;
    const u = new THREE.Vector3(vertical ? 1 : 0, vertical ? 0 : 1, 0).cross(d).normalize();
    const v = d.clone().cross(u);
    this.grille(1, n, (i, j) => {
      const t = (j / n) * Math.PI * 2, r = i ? r1 : r0, q = i ? b : a;
      const s = Math.sin(t) * r, k = Math.cos(t) * r;
      return [q[0] + u.x * s + v.x * k, q[1] + u.y * s + v.y * k, q[2] + u.z * s + v.z * k];
    }, couleur, (i) => (i ? osB : os), { bas: r0 > 0.0005, haut: r1 > 0.0005 });
  }

  /** Boîte, éventuellement effilée vers le haut (`eff` : facteur du dessus). */
  boite(c, lx, ly, lz, couleur, os, eff = 1) {
    this.grille(1, 4, (i, j) => {
      const e = i ? eff : 1, sx = j === 0 || j === 3 ? -1 : 1, sz = j < 2 ? 1 : -1;
      return [c[0] + (sx * lx * e) / 2, c[1] + (i ? ly : -ly) / 2, c[2] + (sz * lz * e) / 2];
    }, couleur, os, { bas: true, haut: true });
  }

  /** Anneau torique (rouleau de turban, corde, collier) ; incliné par rotation (ix, iz). */
  rouleau(c, rx, rz, tube, couleur, os, { n = 14, m = 5, ix = 0, iz = 0, aplat = 1, bosse = 0.1 } = {}) {
    const cx = Math.cos(ix), sx = Math.sin(ix), cz = Math.cos(iz), sz = Math.sin(iz);
    this.grille(m, n, (i, j) => {
      const a = (j / n) * Math.PI * 2, t = (i / m) * Math.PI * 2;
      const g = tube * (1 + bosse * Math.sin(a * 3 + ix * 9));
      const r = Math.cos(t) * g, y0 = Math.sin(t) * g * aplat;
      const x = Math.sin(a) * (rx + r), z = Math.cos(a) * (rz + r);
      const y1 = y0 * cx - z * sx, z1 = y0 * sx + z * cx;
      return [c[0] + x * cz - y1 * sz, c[1] + x * sz + y1 * cz, c[2] + z1];
    }, couleur, os);
  }

  /** Ruban à deux bords le long de points [[x, y, z, demiLargeurX, demiLargeurZ, os], ...]. */
  ruban(pts, couleur, os) {
    this.grille(pts.length - 1, 1, (i, j) => {
      const q = pts[i], s = j ? 1 : -1;
      return [q[0] + s * q[3], q[1], q[2] + s * (q[4] || 0)];
    }, couleur, (i) => pts[i][5] || os, { ferme: false });
  }

  geometrie(avecOs = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (avecOs) {
      g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.f);
    g.computeVertexNormals();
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
