// Lecture du corps libre de MakeHuman (CC0) : maillage, cibles de morphologie, squelette et poids.
// Unités d'origine : le décimètre. Rien ici n'est utilisé par le jeu, seulement par la fabrication hors ligne.
import fs from 'node:fs';
import path from 'node:path';

/** @returns {{ sommets: Float64Array, uv: number[], faces: {g: string, v: number[], t: number[]}[], groupes: Map<string, number[]> }} */
export function lireObj(fichier) {
  const p = [], uv = [], faces = [], groupes = new Map();
  let g = '';
  for (const l of fs.readFileSync(fichier, 'utf8').split('\n')) {
    const m = l.trim().split(/\s+/);
    if (m[0] === 'v') p.push(+m[1], +m[2], +m[3]);
    else if (m[0] === 'vt') uv.push(+m[1], +m[2]);
    else if (m[0] === 'g') g = m[1];
    else if (m[0] === 'f') {
      const v = [], t = [];
      for (const c of m.slice(1)) { const [a, b] = c.split('/'); v.push(a - 1); t.push(b ? b - 1 : -1); }
      faces.push({ g, v, t });
      if (!groupes.has(g)) groupes.set(g, new Set());
      for (const i of v) groupes.get(g).add(i);
    }
  }
  return { sommets: new Float64Array(p), uv, faces, groupes: new Map([...groupes].map(([k, s]) => [k, [...s]])) };
}

const INTERDITES = /genital|breast/i;

/** Ouvre le dossier `data` de MakeHuman. */
export function ouvrir(racine) {
  const base = lireObj(path.join(racine, '3dobjs/base.obj'));
  const squelette = JSON.parse(fs.readFileSync(path.join(racine, 'rigs/default.mhskel'), 'utf8'));
  const poids = JSON.parse(fs.readFileSync(path.join(racine, 'rigs/default_weights.mhw'), 'utf8')).weights;
  const cache = new Map();
  /** Cible : liste [indice, dx, dy, dz, ...]. Les corps restent habillés : cibles intimes refusées. */
  function cible(nom) {
    if (INTERDITES.test(nom)) throw new Error('Cible refusée : ' + nom);
    let c = cache.get(nom);
    if (!c) {
      c = [];
      for (const l of fs.readFileSync(path.join(racine, 'targets', nom + '.target'), 'utf8').split('\n')) {
        if (!l || l[0] === '#') continue;
        const m = l.trim().split(/\s+/);
        if (m.length === 4) c.push(+m[0], +m[1], +m[2], +m[3]);
      }
      cache.set(nom, c);
    }
    return c;
  }
  /** Ajoute sur place une cible pondérée. « l-x » vaut aussi pour « r-x » si le nom commence par « * ». */
  function ajouter(p, nom, k) {
    if (!k) return;
    if (nom.includes('*')) { ajouter(p, nom.replace('*', 'l'), k); ajouter(p, nom.replace('*', 'r'), k); return; }
    const c = cible(nom);
    for (let i = 0; i < c.length; i += 4) { const o = c[i] * 3; p[o] += c[i + 1] * k; p[o + 1] += c[i + 2] * k; p[o + 2] += c[i + 3] * k; }
  }
  /** Position d'une articulation : centre des sommets repères. */
  function articulation(p, nom) {
    const l = squelette.joints[nom], c = [0, 0, 0];
    for (const i of l) for (let k = 0; k < 3; k++) c[k] += p[3 * i + k] / l.length;
    return c;
  }
  const os = (p, nom) => ({ tete: articulation(p, squelette.bones[nom].head), bout: articulation(p, squelette.bones[nom].tail) });
  return { base, squelette, poids, cible, ajouter, os };
}

/**
 * Compose une morphologie.
 * m : { sexe: 'male'|'female', age: -1 bébé (1 an), 0 enfant (12 ans), 1 jeune (25), 2 vieux (90), muscle: -1..1, poids: -1..1,
 *       origines: { caucasian, african, asian }, cibles: { 'nose/nose-hump-incr': 0.4, ... } }
 */
export function composer(mh, m) {
  const p = Float64Array.from(mh.base.sommets), s = m.sexe || 'male', a = m.age ?? 1;
  const ages = [['baby', Math.max(0, -a)], ['child', Math.max(0, 1 - Math.abs(a))], ['young', Math.max(0, 1 - Math.abs(a - 1))], ['old', Math.max(0, a - 1)]];
  const trois = (v, n) => [['min' + n, Math.max(0, -v)], ['average' + n, 1 - Math.abs(v)], ['max' + n, Math.max(0, v)]];
  for (const [nom, w] of ages) {
    if (w <= 0) continue;
    for (const [o, k] of Object.entries(m.origines)) mh.ajouter(p, `macrodetails/${o}-${s}-${nom}`, w * k);
    for (const [mu, x] of trois(m.muscle || 0, 'muscle')) for (const [po, y] of trois(m.poids || 0, 'weight')) if (x * y > 0) mh.ajouter(p, `macrodetails/universal-${s}-${nom}-${mu}-${po}`, w * x * y);
  }
  for (const [nom, k] of Object.entries(m.cibles || {})) mh.ajouter(p, nom, k);
  return p;
}

/** Part de chaque sommet dans les os que `motif` reconnaît. */
export function partDes(mh, motif) { const r = new Float64Array(mh.base.sommets.length / 3); for (const [o, l] of Object.entries(mh.poids)) if (motif.test(o)) for (const [i, w] of l) r[i] += w; return r; }
/**
 * Bras écartés d'origine -> bras le long du corps, comme au repos dans le jeu : la clavicle descend un peu, le bras tourne à l'épaule.
 * Q : positions, changées sur place ; clavicle, epaule, coude : articulations gauches dans le même repère. Rend l'épaule baissée [x, y].
 */
export function baisserBras(mh, Q, clavicle, epaule, coude) {
  const BRAS = 'upperarm|lowerarm|wrist|metacarpal|finger', P = (mh.partsBras ??= ['L', 'R'].map((c) => [partDes(mh, new RegExp(`^(clavicle|shoulder01|${BRAS}).*\\.${c}$`)), partDes(mh, new RegExp(`^(${BRAS}).*\\.${c}$`))]));
  const tourner = (i, w, c, a, s) => { const t = a * Math.min(1, w), x = s * Q[3 * i] - c[0], y = Q[3 * i + 1] - c[1], co = Math.cos(t), si = Math.sin(t); Q[3 * i] = s * (c[0] + x * co + y * si); Q[3 * i + 1] = c[1] - x * si + y * co; };
  const aC = 0.2, x = // bras à 45 degrés, l'omoplate est montée d'un tiers : elle redescend d'une douzaine de degrés
     epaule[0] - clavicle[0], y = epaule[1] - clavicle[1], E = [clavicle[0] + x * Math.cos(aC) + y * Math.sin(aC), clavicle[1] - x * Math.sin(aC) + y * Math.cos(aC)], aB = Math.atan2(coude[0] - epaule[0], epaule[1] - coude[1]) - aC;
  for (const i of mh.base.groupes.get('body')) P.forEach(([pc, pb], k) => { const c = k ? -1 : 1; if (pc[i] > 0) tourner(i, pc[i], clavicle, aC, c); if (pb[i] > 0) tourner(i, pb[i], E, aB, c); });
  return E;
}
