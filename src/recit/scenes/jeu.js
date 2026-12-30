/**
 * Le jeu d'acteur : une couche posée sur la pose du corps (assis, debout, en marche), que la scène dirige.
 * Tout passe par des ressorts : un corps part, dépasse un peu, revient. Une main peut viser un vrai point du monde : l'épaule d'un ami, sa main, une figue.
 */
import * as THREE from 'three';
import { GESTES } from '../../personnages/corps/gestes.js';
import { D, I } from '../../personnages/corps/squelette.js';

/** Ce qu'un corps peut faire. cote : vers sa droite · tourne : vers sa gauche · baisse : le menton · incline : la tête vers sa droite. */
const VOIES = ['avant', 'cote', 'tourne', 'baisse', 'incline', 'epaules', 'glisse'], NV = VOIES.length;
const PAUME = 0.085;                                       // du poignet au creux de la main
let numero = 0;

/** @param {object} c comédien (outils.js) @returns le même, avec de quoi le diriger */
export function diriger(c) {
  const nom = `jeu_${++numero}`, h = c.h, but = new Float32Array(NV), x = new Float32Array(NV), v = new Float32Array(NV), k = new Float32Array(NV).fill(30);
  const secousse = { but: 0, w: 0 }, froid = { but: 0, w: 0 }, essai = new Float32Array(I.TAILLE), w1 = new THREE.Vector3(), coude = new THREE.Vector3(); let avant = -1, emprunt = null;
  const neuve = (s) => ({ s, but: null, monde: false, w: 0, vw: 0, vise: 0, k: 45, p: new THREE.Vector3(), vp: new THREE.Vector3(), pose: null, o: new Float32Array([0.6, -0.7, -0.3, 0, 0.3, 0, 0.4]), vo: new Float32Array([0.6, -0.7, -0.3, 0, 0.3, 0, 0.4]) });
  const mains = { G: neuve(1), D: neuve(-1) };

  /** Où doit aller le poignet, dans le repère du buste au repos. */
  function viser(m, sortie) {
    if (!m.monde) { sortie.set(m.s * m.but[0], m.but[1], m.but[2]); return; }
    if (typeof m.but === 'function') m.but(sortie); else if (m.but.isObject3D) m.but.getWorldPosition(sortie); else sortie.copy(m.but);
    h.os.torse.worldToLocal(sortie); sortie.y += D.torse;
    coude.set(m.s * D.epaule[0], D.epaule[1] - 0.2, 0).sub(sortie); sortie.addScaledVector(coude, PAUME / Math.max(0.12, coude.length())); // c'est la paume qui touche, pas le poignet
  }
  function bras(P, m, dt, dernier) {
    if (m.but) { viser(m, w1); if (m.w < 0.02) { const b = m.s > 0 ? I.BRASG : I.BRASD; m.p.set(P[b], P[b + 1], P[b + 2]); m.vp.set(0, 0, 0); } }
    m.vw += (m.k * (m.vise - m.w) - 2 * Math.sqrt(m.k) * m.vw) * dt; m.w += m.vw * dt; if (m.w < 0.003 && !m.vise) { m.w = m.vw = 0; m.but = null; return; }
    if (m.but) { const a = 1.7 * Math.sqrt(m.k); w1.sub(m.p).multiplyScalar(m.k).addScaledVector(m.vp, -a); m.vp.addScaledVector(w1, dt); m.p.addScaledVector(m.vp, dt); }
    if (!dernier) return;
    const b = m.s > 0 ? I.BRASG : I.BRASD, w = Math.min(1, Math.max(0, m.w)), e = 0.16;
    P[b] += (m.p.x - P[b]) * w; P[b + 1] += (m.p.y - P[b + 1]) * w; P[b + 2] += (m.p.z - P[b + 2]) * w;
    for (let i = 0; i < 7; i++) { m.o[i] += (m.vo[i] - m.o[i]) * e; const j = b + 3 + i, s = i === 0 || i === 4 || i === 5 ? m.s : 1; P[j] += (s * m.o[i] - P[j]) * w; }
  }
  GESTES[nom] = {
    duree: 1e6, boucle: true, libre: 0.35,
    poser(P, u, t, f, car) {
      const total = Math.min(0.1, Math.max(0, avant < 0 ? 0 : t - avant)), n = Math.max(1, Math.ceil(total / 0.017)), dt = total / n; avant = t;
      if (emprunt) {                                        // un geste de la table commune, joué sous la direction de la scène
        emprunt.t += total; const d = emprunt.def, fini = !emprunt.boucle && emprunt.t >= d.duree; if (fini) emprunt.vise = 0;
        emprunt.w += (emprunt.vise - emprunt.w) * (1 - Math.exp(-7 * total)); essai.set(P); d.poser(essai, emprunt.boucle ? (d.tenu ? 0.5 : (emprunt.t / d.duree) % 1) : Math.min(1, emprunt.t / d.duree), emprunt.t, f, car);
        for (let i = 0; i < I.TAILLE; i++) P[i] += (essai[i] - P[i]) * emprunt.w; if (!emprunt.vise && emprunt.w < 0.01) emprunt = null;
      }
      for (let q = 0; q < n; q++) for (let i = 0; i < NV; i++) { v[i] += (k[i] * (but[i] - x[i]) - 1.45 * Math.sqrt(k[i]) * v[i]) * dt; x[i] += v[i] * dt; }
      secousse.w += (secousse.but - secousse.w) * (1 - Math.exp(-6 * total)); const r = secousse.w * (0.6 + 0.4 * Math.sin(t * 2.3)), s = Math.sin(t * 21) * r;
      froid.w += (froid.but - froid.w) * (1 - Math.exp(-5 * total)); const g = froid.w * Math.max(0, 0.35 + Math.sin(t * 1.9) * Math.sin(t * 0.83 + 1)), q1 = g * Math.sin(t * 47), q2 = g * Math.sin(t * 39 + 1); // le froid vient par vagues
      P[I.T + 1] += 0.012 * q1; P[I.H + 1] += 0.014 * q2; P[I.H] += 0.01 * q1; P[I.EG] += 0.03 * froid.w + 0.005 * q1; P[I.ED] += 0.03 * froid.w + 0.005 * q2;
      const mou = c.affaisse; P[I.V] += 0.16 * mou; P[I.T] += 0.13 * mou; P[I.C] -= 0.06 * mou; P[I.H] -= 0.2 * mou; P[I.B + 2] -= 0.02 * mou; P[I.EG] -= 0.012 * mou; P[I.ED] -= 0.018 * mou; // le dos rond de qui se sait entre amis
      P[I.B] -= x[6]; P[I.BR] += x[0] * 0.3; P[I.V] += x[0] * 0.4 + 0.02 * s; P[I.T] += x[0] * 0.3 + 0.03 * s; P[I.H] += x[3] - x[0] * 0.3;
      P[I.V + 2] += x[1] * 0.45; P[I.T + 2] += x[1] * 0.55; P[I.C + 2] -= x[1] * 0.25; P[I.V + 1] += x[2] * 0.4; P[I.T + 1] += x[2] * 0.6; P[I.H + 2] += x[4];
      P[I.EG] += x[5] + 0.018 * s; P[I.ED] += x[5] + 0.018 * s; if (r > 0.05) { f.bouche = Math.max(f.bouche, r * (0.45 + 0.25 * Math.sin(t * 21))); }
      for (let q = 0; q < n; q++) { bras(P, mains.G, dt, q === n - 1); bras(P, mains.D, dt, q === n - 1); }
    },
  };
  h.geste(nom, { boucle: true });
  const retirer = c.retirer;
  return Object.assign(c, {
    /** Après un geste à deux (gestes_vrais.js), qui prend tout le corps : la scène dirige de nouveau. */
    reprendre() { h.geste(nom, { boucle: true }); },
    /** 0 : droit · 1 : le dos rond, les épaules tombées. */
    affaisse: 0,
    /** Déplace le corps vers ces valeurs, en radians (glisse : mètres). `vif` : raideur du ressort, 12 lent, 30 posé, 90 sec. */
    corps(o, vif = 30) { for (const n in o) { const i = VOIES.indexOf(n); but[i] = o[n]; k[i] = vif; } },
    /** Un choc reçu : l'élan, sans changer où l'on veut être. */
    choc(o) { for (const n in o) v[VOIES.indexOf(n)] += o[n]; },
    /**
     * Envoie une main ('D' ou 'G') : vers [dehors, hauteur, devant] dans le repère du buste, ou vers un point du monde (fonction, Object3D, Vector3). null : elle retombe.
     * @param {{coude?: number[], tourne?: number[], doigts?: number, vif?: number}} o
     */
    main(cote, ou, o = {}) {
      const m = mains[cote]; m.k = o.vif ?? 45; if (!ou) { m.vise = 0; return; }
      m.but = ou; m.monde = !Array.isArray(ou); m.vise = 1; if (o.coude) m.vo.set(o.coude, 0); if (o.tourne) m.vo.set(o.tourne, 3); if (o.doigts !== undefined) m.vo[6] = o.doigts;
    },
    /** Le rire qui secoue : 0 à 1. */
    rire(force) { secousse.but = force; },
    /** Le froid qui fait trembler : 0 à 1. */
    frisson(force) { froid.but = force; },
    /** Un geste de la table commune, par-dessus lequel la scène garde la main. */
    joue(n, { boucle = false } = {}) { if (!n) { if (emprunt) emprunt.vise = 0; return; } if (!GESTES[n]) { console.warn('Geste inconnu : ' + n); return; } emprunt = { def: GESTES[n], t: 0, w: 0, vise: 1, boucle }; for (const q in GESTES[n].prise) h.prise(q, GESTES[n].prise[q]); },
    /** Ce qu'il regarde et ce qu'il ressent, d'un seul mouvement. */
    vit(emotion, force = 1, ou) { h.ressentir(emotion, force); if (ou !== undefined) h.regarder(ou); },
    retirer() { if (h.gesteActuel === nom) h.geste(null); delete GESTES[nom]; retirer.call(c); },
  });
}
