// L'habit des gens assis. Au premier siège, le modèle de la personne est posé une fois pour toutes sur ses cuisses et sur le sol
// (etoffes_assis_fil.js, dans un fil à part) ; le résultat est un simple écart par sommet, dosé quand elle s'assied ou se lève.
// Le même os sans chair, « mesure », porte ce que la personne a sur elle : assise (x), eau (y), poussière (z). Voir MESURE_SOMMET.
import * as THREE from 'three';
import { PLAN, NOMS_OS, D, I, appliquer, creerRobe, osDeRobe } from './squelette.js';
import { assis, repos } from './poses.js';
import { affiner } from './etoffes_assis_fin.js';

import { MESURE_SOMMET, MESURE_PLACE, MESURE_PARS } from './etoffes_mesure.js';

const NB = NOMS_OS.length, MOUS = Uint8Array.from(NOMS_OS, (n) => (/^[mo]\d$/.test(n) ? 1 : 0));

/** Ombre portée d'un corps : l'étoffe assise y est comme à l'image. */
export const OMBRE_CORPS = new THREE.MeshDepthMaterial();
OMBRE_CORPS.name = 'ombre-corps';
OMBRE_CORPS.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MESURE_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MESURE_SOMMET + MESURE_PLACE); };
OMBRE_CORPS.customProgramCacheKey = () => 'ombre-corps';

// ——— Une ossature d'essai, qui prend la pose à la place de la personne ———
let essai = null;
function ossature() {
  if (essai) return essai;
  const os = {}, abs = {}; for (const [nom, parent, x, y, z] of PLAN) { const o = new THREE.Bone(), q = parent ? abs[parent] : [0, 0, 0]; abs[nom] = [x, y, z]; o.position.set(x - q[0], y - q[1], z - q[2]); if (parent) os[parent].add(o); os[nom] = o; }
  return essai = { os, liste: osDeRobe(os), abs, P: new Float32Array(I.TAILLE), m: new THREE.Matrix4() };
}
const a = new THREE.Vector3(), b = new THREE.Vector3();
const DEBOUT = new Float32Array(I.TAILLE); repos(DEBOUT, 0, { voute: 0, carrure: 1, decalage: 0, saillie: 0 }); DEBOUT.fill(0, 0, I.EG);
for (const [j, s] of [[I.JAMBEG, 1], [I.JAMBED, -1]]) { DEBOUT[j + 1] = 0.086; DEBOUT[j + 2] = 0; DEBOUT[j + 4] = 0; DEBOUT[j + 6] = 0.12 * s; }
const ETAPES = 12;
/** Matrices des os et volumes du corps pour une façon d'être assis. */
function prendrePose(t, forme, carac, facon, siege, part = 1) {
  const { os, liste, abs, P, m } = ossature(), M = new Float32Array(16 * NB), robe = creerRobe(), corps = [], c = { ...carac, port: carac.port && { ...carac.port, mains: 0 } };
  assis(P, 0, siege, c, facon); if (part < 1) { DEBOUT[I.JAMBEG] = 0.09; DEBOUT[I.JAMBED] = -0.09; const k = part * part * (3 - 2 * part); for (let i = 0; i < I.TAILLE; i++) P[i] = DEBOUT[i] + (P[i] - DEBOUT[i]) * k; for (const j of [I.JAMBEG, I.JAMBED]) P[j + 1] += 0.05 * Math.sin(Math.PI * k); }
  for (let k = 0; k < (part < 1 ? 1 : 40); k++) appliquer(os, liste, P, forme, robe, 0.05, 0, 0, 0);
  os.racine.updateMatrixWorld(true);
  for (let i = 0; i < NB; i++) { const q = abs[NOMS_OS[i]]; m.makeTranslation(-q[0], -q[1], -q[2]).premultiply(os[NOMS_OS[i]].matrixWorld).toArray(M, 16 * i); }
  const boudin = (oa, pa, ra, ob, pb, rb) => { a.set(...pa).applyMatrix4(os[oa].matrixWorld); b.set(...pb).applyMatrix4(os[ob].matrixWorld); corps.push(a.x, a.y, a.z, ra, b.x, b.y, b.z, rb); };
  const g = t.carrure, am = t.jambes.nues ? 1 : t.jambes.ample ?? 1, k = 0.8 + 0.2 * g, v = t.ventre;
  for (const c of ['G', 'D']) {
    boudin('cuisse' + c, [0, 0.0, 0], 0.078 * k, 'cuisse' + c, [0, D.genou - D.hanche[1], 0.004], 0.058 * k * am);
    boudin('tibia' + c, [0, -0.02, 0], 0.056 * k * am, 'tibia' + c, [0, D.cheville - D.genou + 0.04, -0.004], 0.05 * am);
    boudin('pied' + c, [0, -0.05, -0.04], 0.038, 'pied' + c, [0, -0.045, 0.155], 0.034);
  }
  // Bassin large et plat, puis ventre : deux boudins couchés et un debout
  boudin('bassin', [-0.075 * g, -0.03, -0.01], 0.092 * g, 'bassin', [0.075 * g, -0.03, -0.01], 0.092 * g);
  boudin('bassin', [-0.045 * g, 0.06, 0.012 + v * 0.35], 0.098 * g + v * 0.4, 'bassin', [0.045 * g, 0.06, 0.012 + v * 0.35], 0.098 * g + v * 0.4);
  // La taille et les bras, en dernier : seuls le burnous et le voile s'y posent
  boudin('ventre', [-0.075 * g, 0.045, v * 0.3], 0.122 * g + v * 0.45, 'ventre', [0.075 * g, 0.045, v * 0.3], 0.122 * g + v * 0.45);
  for (const c of ['G', 'D']) { boudin('bras' + c, [0, -0.03, 0], 0.036, 'bras' + c, [0, D.coude - D.epaule[1], 0], 0.058); boudin('avantBras' + c, [0, 0, 0], 0.058, 'avantBras' + c, [0, D.poignet - D.coude + 0.03, 0], 0.046); }
  const mains = []; for (const c of ['G', 'D']) for (const y of [0, -0.16]) { a.set(0, y, 0).applyMatrix4(os['main' + c].matrixWorld); mains.push(a.x, a.y, a.z); } // du poignet au bout des doigts
  return { M, corps: Float32Array.from(corps), mains: Float32Array.from(mains) };
}

// ——— Les fils à part ———
// Deux calculs à la fois, et les gens proches passent devant : personne ne reste avec sa jupe brute sous nos yeux.
let fils = null, numero = 0; const attendent = [];
const seul = async (T) => T.ok((await import('./etoffes_assis_fil.js')).poser(T.d));
function ouvrirFils() {
  fils = []; const nb = (globalThis.navigator?.hardwareConcurrency ?? 4) >= 8 ? 2 : 1;
  for (let i = 0; i < nb; i++) try {
    const f = new Worker(new URL('./etoffes_assis_fil.js', import.meta.url), { type: 'module' }); f.tache = null; fils.push(f);
    f.onmessage = ({ data }) => { const T = f.tache; f.tache = null; servir(); T?.ok(data); };
    f.onerror = () => { const T = f.tache; fils.splice(fils.indexOf(f), 1); if (T) seul(T); servir(); };
  } catch { break; }
}
function servir() {
  if (!fils.length) { for (const T of attendent.splice(0)) seul(T); return; }
  for (const f of fils) {
    if (f.tache || !attendent.length) continue; let m = 0; for (let i = 1; i < attendent.length; i++) if (attendent[i].rang > attendent[m].rang) m = i;
    const T = f.tache = attendent.splice(m, 1)[0]; f.postMessage({ ...T.d, numero: ++numero });
  }
}
/** Met un calcul en file ; T.rang : la finesse du modèle qui l'attend (2 proche, 1 moyen), tenue à jour tant qu'il n'est pas prêt. */
function envoyer(T, d) { if (!fils) ouvrirFils(); return new Promise((ok) => { T.d = d; T.ok = ok; attendent.push(T); servir(); }); }

/** Ampleur d'étoffe que chaque façon d'être assis fait déborder : autant de plis au sol. */
const AMPLE = { tailleur: 0.6, genou: 0.5, genoux: 0.34, talons: 0.1, accroupi: 0.3, siege: 0.2 };
/** Jambes croisées sous une robe longue : assez d'ampleur pour faire le tour des deux genoux, et une étoffe souple qui se creuse entre eux au lieu de gonfler. */
const TENDUE = 0.8, tendue = (t, facon) => (facon === 'tailleur' || facon === 'genou') && (t.robe.bas ?? 0.13) < 0.42;
/** Pose sur une géométrie les écarts calculés. */
function coudre(g, r, dp, dn, neuve) {
  if (g.userData.jete) return; const A = g.attributes, P = new THREE.BufferAttribute(dp, 3), N = new THREE.BufferAttribute(dn, 4, true);
  let q = g; if (neuve) (g.userData.soeurs ??= []).push(q = neuve); else if (A.aAssisP) { // déjà assis d'une autre façon : une géométrie soeur, qui partage tout le reste
    q = new THREE.BufferGeometry(); for (const n in A) q.setAttribute(n, A[n]); q.setIndex(g.index); q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = g.morphTargetsRelative; q.userData = { triangles: g.userData.triangles, visibles: g.userData.visibles, debout: g }; q.setDrawRange(g.drawRange.start, g.drawRange.count); (g.userData.soeurs ??= []).push(q);
  }
  q.setAttribute('aAssisP', P); q.setAttribute('aAssisN', N); r.geo = q; r.pret = true;
}
/** Qui passe d'abord : les héros, puis le plus proche. */
const rang = (g, t) => g.userData.detail + (t.heros ? 2 : 0);
/** Écarts d'une géométrie pour une façon d'être assis ; null tant qu'ils ne sont pas prêts. */
function demander(g, t, forme, carac, facon, siege) {
  const l = g.userData.assises ??= new Map(), cle = facon + Math.round(siege * 40); let r = l.get(cle); if (r) { if (r.tache) r.tache.rang = rang(g, t); return r; }
  // Corps proche et corps moyen d'une même personne : un seul calcul, sur le plus fin, pour que rien ne bouge quand on approche
  const jumelle = g.userData.jumelle?.() ?? null, fine = jumelle && g.userData.detail === 1 ? jumelle : g, moyenne = fine === g ? jumelle : g, inscrire = (h) => { const m = h.userData.assises ??= new Map(); if (m.has(cle)) return null; const q = { geo: null, pret: false }; m.set(cle, q); return q; };
  const r1 = inscrire(fine), r2 = moyenne && inscrire(moyenne); r = l.get(cle);
  const cles = { nb: ETAPES, os: new Float32Array(16 * NB * ETAPES), corps: null }; let fin; for (let k = 0; k < ETAPES; k++) { fin = prendrePose(t, forme, carac, facon, siege, k / (ETAPES - 1)); cles.os.set(fin.M, 16 * NB * k); (cles.corps ??= new Float32Array(fin.corps.length * ETAPES)).set(fin.corps, fin.corps.length * k); }
  const { M, corps } = fin, decrire = (h) => ({ p: h.attributes.position.array, no: h.attributes.normal.array, index: h.userData.visibles ? h.index.array.slice(0, h.userData.visibles) : h.index.array, si: h.attributes.skinIndex.array, sw: h.attributes.skinWeight.array, habits: h.userData.habits, rejete: !!t.burnous?.rejete, tendue: tendue(t, facon) && siege <= 0.05 });
  const large = siege <= 0.05 && tendue(t, facon), neuve = r1 && large ? affiner(fine) : null, loin = r2 && large ? affiner(moyenne, 0.07) : null;
  const T = { rang: rang(g, t), d: null, ok: null }; for (const q of [r1, r2]) if (q) q.tache = T;
  envoyer(T, { ...decrire(neuve ?? fine), moyen: r2 ? decrire(loin ?? moyenne) : null, os: M, cles, mous: MOUS, corps, mains: neuve && !carac.port?.mains ? fin.mains : null, siege: siege > 0.05 ? [siege, 0.17, 0.15, -0.07] : null, ample: tendue(t, facon) ? TENDUE : AMPLE[facon] ?? 0.3, graine: Math.floor(t.graine) + 3 }).then(({ dp, dn, dp2, dn2 }) => { T.d = null; for (const q of [r1, r2]) if (q) q.tache = null; if (r1) coudre(fine, r1, dp, dn, neuve); if (r2) coudre(moyenne, r2, dp2, dn2, loin); });
  return r;
}
/** À la mise au rebut d'un modèle : ses soeurs partent avec lui. */
export function jeterAssises(g) { if (!g) return; g.userData.jete = true; for (const q of g.userData.soeurs ?? []) q.dispose(); g.userData.soeurs = g.userData.assises = null; }

/** L'étoffe assise d'une personne : `maj` chaque image, avec le poids de l'assise (0 debout, 1 assis), la façon et le siège. */
export function creerAssise(maille, os, t, forme, carac) {
  let k = 0, dernier = null; const m = os.mesure.scale, demandes = [];
  return {
    /** Eau et poussière sur l'habit, de 0 à 1 (etoffes_temps.js les tient). */
    eau: 0, poussiere: 0,
    maj(dt, poids, facon, siege) {
      const g = maille.geometry, base = g.userData.debout ?? g; let vise = 0;
      if (poids > 0.02 && base.userData.habits) {
        const r = demander(base, t, forme, carac, facon, siege); if (r !== dernier) { dernier = r; if (!demandes.includes(r)) demandes.push(r); } vise = r.pret ? poids : 0;
        if (r.pret) { if (r.geo !== g) maille.geometry = r.geo; } else if (g !== base) maille.geometry = base;
        if (k === 0 && vise > 0.98) k = maille.userData.vuAssis ? 0 : 1; // déjà assis quand on le découvre : pas de mise en place sous nos yeux
        maille.userData.vuAssis = true;
      } else if (g !== base) maille.geometry = base;
      k = vise < k ? vise : Math.min(vise, k + dt * 3.5); m.set(1 + k, 1 + this.eau, 1 + this.poussiere);
    },
    get dose() { return k; },
    /** Vrai quand tout ce que cette personne a demandé est calculé, gros plan compris. */
    get prete() { return demandes.every((r) => r.pret); },
  };
}
