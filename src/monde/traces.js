/**
 * Murets et traces humaines de la campagne. Une scène par carré de 54 m environ, choisie selon ce qu'on fait là :
 * meule au bord du chaume, araire en bout de raie, chadouf au jardin, parc d'épines dans la friche. Deux niveaux de
 * détail, instanciés ; rien au-delà de la portée.
 */
import * as THREE from 'three';
import { creerHasard, hacher, bruit } from '../coeur/hasard.js';
import { LIEUX, DEMI, interieur, distanceLac, distanceSebkha, poidsDunes, poidsMassifs, profilDjebel } from '../coeur/relief.js';
import { FRICHE, CHAUME, LABOUR, JACHERE, OLIVAIE, JARDIN, MURET, parcelle, lesLimites, distanceOued, distanceSente } from '../coeur/terroir.js';
import { creerMatiere } from '../coeur/matieres.js';
import { lesModeles } from './batiments/traces_modeles.js';
import { AQUEDUC } from './batiments/antique.js';

const COTE = 54, CASE = 60;
/** Encombrement (rayon) : la scène cherche un sol à peu près plat de cette taille. Les autres font 1,5 m. */
const RAYON = { aire: 5, enclos: 4.6, ruine: 3, gourbi: 3, meule: 2.4, barque: 2.6, antique: 2.2, chadouf: 2.8 };
/** Ce qui se voit de loin et qu'on garde à l'horizon. */
const HAUTS = { meule: 520, gourbi: 520, ruine: 520, guet: 480, chadouf: 420, enclos: 380, aire: 320, muretA: 300, muretB: 300, eboule: 170 };

export function creerTraces(ctx, { interdit }) {
  const { terrain, collisions } = ctx, { hauteur, distancePiste } = terrain, M = lesModeles(), h = creerHasard(1401);
  const groupe = new THREE.Group(); groupe.name = 'traces'; ctx.scene.add(groupe);
  const matiere = creerMatiere({ side: THREE.DoubleSide }), cases = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1), haut = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), qa = new THREE.Quaternion();

  function ranger(nom, x, z, matrice, teinte) {
    const c = Math.floor(z / CASE) * 4096 + Math.floor(x / CASE); let k = cases.get(c);
    if (!k) cases.set(c, (k = { x: (Math.floor(x / CASE) + 0.5) * CASE, z: (Math.floor(z / CASE) + 0.5) * CASE, l: {} }));
    (k.l[nom] ??= []).push(...matrice.elements, teinte, teinte, teinte * 0.97);
  }
  const loinAqueduc = (x, z, d) => { const dx = AQUEDUC.x1 - AQUEDUC.x0, dz = AQUEDUC.z1 - AQUEDUC.z0; return Math.abs((x - AQUEDUC.x0) * dz - (z - AQUEDUC.z0) * dx) / Math.hypot(dx, dz) > d; };

  // Murets : segments de deux mètres qui suivent la pente ; brèches là où passent bêtes et gens
  for (const l of lesLimites()) {
    if (l.genre !== MURET) continue;
    const dx = l.x1 - l.x0, dz = l.z1 - l.z0, L = Math.hypot(dx, dz), N = Math.floor(L / 2), ux = dx / L, uz = dz / L, a = Math.atan2(-uz, ux);
    for (let i = 0; i < N; i++) {
      const s = (i + 0.5) * 2, x = l.x0 + ux * s - uz * Math.sin(s * 0.13 + l.h * 9) * 0.5, z = l.z0 + uz * s + ux * Math.sin(s * 0.13 + l.h * 9) * 0.5, trou = bruit(s / 7 + l.h * 80, l.x0 / 13);
      if (trou > 0.52 || interdit(x, z, 1, 1.4) || distanceOued(x, z) < 1 || distanceSente(x, z) ** 2 < 1.4 || !loinAqueduc(x, z, 11)) continue;
      const y0 = hauteur(x - ux, z - uz), y1 = hauteur(x + ux, z + uz); if (Math.min(y0, y1) < 0.4 || terrain.normale(x, z, n).y < 0.97 || !collisions.libre(x, (y0 + y1) / 2 + 0.3, z, 0.9, 0.4)) continue;
      const eboule = trou > 0.3 || h() < 0.05, c = Math.cos(a), si = Math.sin(a), e = eboule ? 1 : 0.86 + l.h * 0.25;
      m4.set(c, 0, si, x, (y1 - y0) / 2, e, 0, (y0 + y1) / 2 - 0.07, -si, 0, c, z, 0, 0, 0, 1); // la pente cisaille le mur, les pierres restent d'aplomb
      ranger(eboule ? 'eboule' : h() < 0.5 ? 'muretA' : 'muretB', x, z, m4, 0.86 + h() * 0.2);
      if (!eboule) collisions?.ajouterBoite({ x, y: Math.min(y0, y1) - 0.3, z, lx: 2, ly: 0.7, lz: 0.5, rotY: a }); // assez bas pour l'enjamber, à pied ou à cheval
    }
  }

  /** Le genre de scène qui a un sens ici, ou null. */
  function choisir(x, z, tir) {
    const { p, bord } = parcelle(x, z), t = p.type, it = interieur(x, z), lac = distanceLac(x, z), l = (...v) => v[Math.floor(tir * v.length)];
    if (poidsDunes(x, z) > 0.35) return tir < 0.3 ? 'ossements' : tir < 0.42 ? 'foyer' : tir < 0.5 ? 'cassee' : tir < 0.58 ? 'cairn' : null;
    if (distanceSebkha(x, z) < 1.3) return tir < 0.25 ? 'ossements' : null;
    if (lac > 1 && lac < 26) return tir < 0.6 ? 'barque' : l('foyer', 'fagots', 'cassee');
    if (it < 60) return l('barque', 'foyer', 'antique', 'cairn', 'ossements');
    if (Math.max(profilDjebel(x, z), poidsMassifs(x, z)) > 0.05) return l('cairn', 'enclos', 'fagots', 'foyer', 'cairn', 'ruine', 'epierrement');
    if (Math.hypot(x - LIEUX.carthage.x, z - LIEUX.carthage.z) < 420 && tir < 0.45) return 'antique';
    if (t === CHAUME) return l('meule', 'gerbes', 'aire', 'meule', 'charrette', 'gerbes', 'epierrement');
    if (t === LABOUR) return l('araire', 'epierrement', 'epouvantail', 'araire', 'cassee');
    if (t === JARDIN) return l('chadouf', 'guet', 'puisard', 'epouvantail', 'chadouf', 'gourbi');
    if (t === OLIVAIE) return l('cueillette', 'epierrement', 'gourbi', 'ruches', 'cueillette', 'fagots', 'puisard');
    if (t === JACHERE) return l('roue', 'epierrement', 'enclos', 'ruches', 'foyer', 'puisard', 'gourbi');
    if (bord < 6) return l('borne', 'cairn', 'roue');
    return l('enclos', 'foyer', 'ruine', 'cairn', 'fagots', 'ossements', 'cassee', 'roue', 'enclos', 'antique', 'puisard', 'gourbi', 'borne');
  }
  const N = Math.floor((2 * DEMI - 80) / COTE); let nombre = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const tir = hacher(i, j, 41) / 4294967296; let nom = null, x = 0, z = 0, meilleur = 1e9, X = 0, Z = 0;
    for (let e = 0; e < 7; e++) {
      x = -DEMI + 40 + (i + 0.08 + h() * 0.84) * COTE; z = -DEMI + 40 + (j + 0.08 + h() * 0.84) * COTE;
      const g = choisir(x, z, tir); if (!g) continue;
      const r = RAYON[g] ?? 1.5; if (hauteur(x, z) < 0.35 || interdit(x, z, 1.05, r + 1.2) || interdit(x + r, z, 1, r) || distanceOued(x, z) < r + 2 || !loinAqueduc(x, z, r + 12)) continue;
      const v = [hauteur(x + r, z), hauteur(x - r, z), hauteur(x, z + r), hauteur(x, z - r)], ecart = (Math.max(...v) - Math.min(...v)) / r + (/aire|meule|gerbes|araire/.test(g) ? Math.abs(parcelle(x, z).bord - 8) * 0.012 : 0);
      if (ecart < meilleur && ecart < 0.16) { meilleur = ecart; nom = g; X = x; Z = z; }
    }
    if (!nom) continue;
    const r = RAYON[nom] ?? 1.5, a = nom === 'araire' ? -parcelle(X, Z).p.angle + Math.PI / 2 : h() * 6.283, y = hauteur(X, Z);
    terrain.normale(X, Z, n); n.x *= 0.85; n.z *= 0.85; n.normalize();
    if (/gourbi|guet|meule|ruine|puisard|chadouf|epouvantail|gerbes|cueillette/.test(nom)) n.set(0, 1, 0); // ce qui est debout reste d'aplomb
    m4.compose(pos.set(X, y - (n.y === 1 ? meilleur * r * 0.35 : 0.03), Z), q.setFromUnitVectors(haut, n).multiply(qa.setFromAxisAngle(haut, a)), un);
    ranger(nom, X, Z, m4, 0.9 + h() * 0.18); nombre++;
    ctx.vegetation?.exclure?.(X, Z, r + 1.6, true);
    const c = Math.cos(a), s = Math.sin(a);
    for (const b of M[nom].boites) collisions?.ajouterBoite({ x: X + b.x * c + b.z * s, y: y + b.y - 0.3, z: Z - b.x * s + b.z * c, lx: b.lx, ly: b.ly + 0.3, lz: b.lz, rotY: a + b.a });
  }

  const listes = [...cases.values()]; let max = 0;
  for (const c of listes) for (const e in c.l) c.l[e] = new Float32Array(c.l[e]);
  const lots = {};
  for (const nom in M) {
    const mur = /muret|eboule/.test(nom), lot = (geo, cap, ombre) => { const o = new THREE.InstancedMesh(geo, matiere, cap); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.visible = false; o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = ombre; o.receiveShadow = true; o.name = nom; groupe.add(o); return o; };
    lots[nom] = { pres: lot(M[nom].pres, mur ? 90 : 5, true), loin: lot(M[nom].loin, mur ? 900 : 40, mur), seuil: mur ? 24 : 34, portee: HAUTS[nom] ?? 190 }; max = Math.max(max, lots[nom].portee);
  }
  const copier = (o, d, k) => { const i = o.count; if (i >= o.instanceMatrix.count) return; for (let e = 0; e < 16; e++) o.instanceMatrix.array[i * 16 + e] = d[k + e]; for (let e = 0; e < 3; e++) o.instanceColor.array[i * 3 + e] = d[k + 16 + e]; o.count = i + 1; };
  let px = 1e9, pz = 1e9, pa = 0; const avant = new THREE.Vector3();
  return {
    groupe, nombre, modeles: M,
    /** Où est la scène la plus proche de ce nom ? Pour les essais. */
    trouver(nom, x, z) { let r = null, m = 1e12; for (const c of listes) { const d = c.l[nom]; if (d) for (let k = 0; k < d.length; k += 19) { const e = (d[k + 12] - x) ** 2 + (d[k + 14] - z) ** 2; if (e < m) { m = e; r = { x: d[k + 12], y: d[k + 13], z: d[k + 14] }; } } } return r; },
    maj() {
      const p = ctx.camera.position; ctx.camera.getWorldDirection(avant); const an = Math.atan2(avant.x, avant.z), dev = Math.abs(Math.atan2(Math.sin(an - pa), Math.cos(an - pa)));
      if (Math.hypot(p.x - px, p.z - pz) < 6 && dev < 0.13) return;
      px = p.x; pz = p.z; pa = an; const ax = Math.sin(an), az = Math.cos(an), k = [0.6, 0.85, 1.15][ctx.qualite.niveau], lim = Math.cos(1.15);
      for (const e in lots) { lots[e].pres.count = 0; lots[e].loin.count = 0; }
      for (let i = 0; i < listes.length; i++) {
        const c = listes[i], dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz);
        if (d > max * k + 45 || (d > 75 && (dx * ax + dz * az) / d < lim - 45 / d)) continue;
        for (const e in c.l) {
          const t = c.l[e], o = lots[e], s2 = o.seuil * o.seuil, r2 = (o.portee * k) ** 2;
          for (let j = 0; j < t.length; j += 19) { const e2 = (t[j + 12] - px) ** 2 + (t[j + 14] - pz) ** 2; if (e2 < s2) copier(o.pres.count < o.pres.instanceMatrix.count ? o.pres : o.loin, t, j); else if (e2 < r2) copier(o.loin, t, j); }
        }
      }
      for (const e in lots) for (const o of [lots[e].pres, lots[e].loin]) { o.visible = o.count > 0; if (o.visible) for (const [b, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, o.count * w); b.needsUpdate = true; } }
    },
  };
}
