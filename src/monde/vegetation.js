/**
 * Végétation instanciée : arbres du monde entier (trois niveaux de détail), buissons et rochers
 * à moyenne distance, herbes et fleurs au premier plan. Tout est déterministe et mis en cases ;
 * ce que les remparts de Tunis cachent n'est pas dessiné.
 */
import * as THREE from 'three';
import { creerHasard, hacher, bruit, fbm } from '../coeur/hasard.js';
import {
  DEMI, LIEUX, interieur, distanceLac, distanceSebkha, poidsDunes, poidsMassifs, profilDjebel,
} from '../coeur/relief.js';
import { OLIVAIE, JARDIN, FRICHE, JACHERE, parcelle, toutesParcelles, distanceOued } from '../coeur/terroir.js';
import { creerEspeces } from '../coeur/especes.js';
import { Lot, Semis, uContre } from '../coeur/lots.js';
import { Prairie } from '../coeur/prairie.js';
import { uContreJour, uOeil } from '../coeur/flore_matiere.js';
import { creerFloreMonde, SemisFlore } from './flore_monde.js';
import { creerCouvert } from './couvert.js';
import { creerTraces } from './traces.js';
import { creerSemis, COTE_BUISSONS, COTE_HERBES } from './semis.js';

const nor = new THREE.Vector3();

export function creerVegetation(ctx) {
  const { terrain, collisions } = ctx;
  const { hauteur, distancePiste } = terrain;
  const E = creerEspeces();
  const groupe = new THREE.Group();
  groupe.name = 'végétation';
  ctx.scene.add(groupe);
  const exclusions = new Map();
  const lieux = Object.values(LIEUX).filter((l) => l.plat);

  /** Vrai si rien ne doit pousser ici. `part` : fraction du rayon des lieux à laisser libre. */
  function interdit(x, z, part, marge) {
    if (part > 0.5 ? x * x + z * z < 238 * 238 : Math.abs(x) < 177 && Math.abs(z) < 157) return true; // herbe et cailloux vont jusqu'au pied des remparts
    if (Math.abs(x) > DEMI - 6 || Math.abs(z) > DEMI - 6) return true;
    if (distancePiste(x, z) < marge) return true;
    for (const l of lieux) if ((x - l.x) ** 2 + (z - l.z) ** 2 < (l.plat * part) ** 2) return true;
    const pres = exclusions.get(Math.floor(z / 32) * 4096 + Math.floor(x / 32));
    if (pres) for (const e of pres) if ((x - e.x) ** 2 + (z - e.z) ** 2 < e.r * e.r) return true;
    return false;
  }

  // ───────────── Arbres : plantés une fois pour toutes ─────────────
  const CA = 50, cases = new Map();
  const alea = creerHasard(1347);
  const troncs = [];
  function arbre(espece, x, z, echelle, teinte = 1, rayonTronc = 0.3, angle = alea() * 6.283) {
    const y = hauteur(x, z);
    if (y < 0.7) return;
    // L'eau et la main de l'homme choisissent l'espèce : tamaris au bord des oueds et du sel, figuiers dans les jardins
    const lot = (hacher(Math.floor(x * 4), Math.floor(z * 4), 17) % 100) / 100;
    if (/^(olivierB|tordu)$/.test(espece)) {
      if ((distanceOued(x, z) < 9 && lot < 0.6) || (distanceSebkha(x, z) < 1.6 && lot < 0.8)) espece = 'tamaris';
      else if (espece === 'olivierB' && lot < 0.45 && parcelle(x, z).p.type === JARDIN) espece = 'figuier';
      else if (espece === 'tordu' && lot > 0.72) espece = 'caroubier';
    }
    const i =Math.floor((x + DEMI) / CA), j = Math.floor((z + DEMI) / CA), cle = j * 1000 + i;
    let c = cases.get(cle);
    if (!c) cases.set(cle, (c = { x: (i + 0.5) * CA - DEMI, z: (j + 0.5) * CA - DEMI, semis: new Semis(), blocs: null, arbres: [] }));
    const v = 0.88 + alea() * 0.24; if (c.arbres.some((b) => Math.hypot(b.x - x, b.z - z) < 1.6)) return;
    const a = { espece, x, y, z, angle, e: echelle, r: v * teinte, v, b: v * (2 - teinte) };
    c.arbres.push(a);
    a.collision = collisions?.ajouterCylindre({ x, y: y - 0.5, z, r: rayonTronc * echelle, h: 2.4 * echelle });
    troncs.push(a);
  }
  const plat = (x, z, max) => { terrain.normale(x, z, nor); return nor.y > max; };

  function planterArbres() {
    // Oliveraies : des rangs par parcelle, dans le sens du champ ; vergers et palmiers au bord des jardins irrigués
    for (const p of toutesParcelles()) {
      if (p.type !== OLIVAIE && p.type !== JARDIN) continue;
      const co = Math.cos(p.angle), si = Math.sin(p.angle), pas = p.type === OLIVAIE ? 9.6 + alea() * 2.4 : 8, trous = 0.05 + alea() * 0.14;
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
        const u = i * pas + (alea() - 0.5) * 1.7, w = j * pas + (alea() - 0.5) * 1.7, x = p.x + u * co - w * si, z = p.z + u * si + w * co, tir = alea(), e = alea(), l = parcelle(x, z), bord = l.bord;
        if (l.p !== p || interdit(x, z, 1, 2) || distanceOued(x, z) < 5 || !plat(x, z, 0.92)) continue;
        if (p.type === OLIVAIE) { if (bord > 2.6 && tir > trous) arbre(tir < 0.55 ? 'olivierA' : 'olivierB', x, z, 0.72 + e * e * 0.75, 0.95 + alea() * 0.08); }
        else if (bord > 1.5 && bord < 8 && tir < 0.3) arbre(tir < 0.05 ? 'palmierA' : 'olivierB', x, z, tir < 0.05 ? 0.9 + e * 0.3 : 0.6 + e * 0.35, 0.8);
      }
    }
    // Allées de cyprès à la sortie des portes et vers l'Ariana
    for (const p of terrain.PISTES) {
      if (p.id === 'montagne' || p.id === 'cote' || p.id === 'oliveraie') continue;
      const lim = p.id === 'ariana' ? 640 : 420;
      for (let s = 1; s < p.points.length - 1; s++) {
        if (s % 2) continue;
        const a = p.points[s], b = p.points[s + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        if (Math.hypot(a.x, a.z) > lim) break;
        for (const c of [-1, 1]) {
          const e = p.largeur + 3.6, x = a.x + ((b.z - a.z) / l) * e * c, z = a.z - ((b.x - a.x) / l) * e * c;
          if (alea() > 0.12 && !interdit(x, z, 1.02, 2.2)) arbre('cypres', x, z, 0.78 + alea() * 0.42, 1, 0.22);
        }
      }
    }
    // Palmeraie de l'oasis, dense, ouverte en son centre et du côté de la piste
    const o = LIEUX.oasis;
    for (let k = 0; k < 1500; k++) {
      const t = alea() * 6.283, r = 24 + Math.pow(alea(), 0.8) * 150, x = o.x + Math.cos(t) * r, z = o.z + Math.sin(t) * r;
      const bosquet = bruit(x / 24, z / 24 + 7);
      if (bosquet < -0.12 + (r / 175) * 0.5 || interdit(x, z, 0, 2.5)) continue;
      arbre(alea() < 0.5 ? 'palmierA' : 'palmierB', x, z, 0.72 + alea() * 0.62, 0.97 + alea() * 0.06);
    }
    // Arbres isolés et bosquets, selon le biome
    for (let k = 0; k < 24000; k++) {
      const x = (alea() - 0.5) * 3960, z = (alea() - 0.5) * 3960, tir = alea();
      if (interdit(x, z, 1.15, 2.5)) continue;
      const it = interieur(x, z);
      if (it < 40 || poidsDunes(x, z) > 0.25 || distanceSebkha(x, z) < 1.25) continue;
      const lac = distanceLac(x, z);
      if (lac < 6) continue;
      const bois = fbm(x / 170 + 30, z / 170, 2), mont = Math.max(profilDjebel(x, z), poidsMassifs(x, z));
      const y = hauteur(x, z);
      if (mont > 0.06) {
        if (y < 175 && bois > -0.05 && tir < 0.55 && plat(x, z, 0.78)) arbre('pin', x, z, 0.7 + alea() * 0.6, 1, 0.26);
      } else if (it < 480 || (x > 850 && z < -400)) {
        if (bois > 0.2 && tir < 0.34 && plat(x, z, 0.88)) arbre(tir < 0.2 ? 'pin' : 'tordu', x, z, 0.8 + alea() * 0.6, 1, 0.26, tir < 0.2 ? alea() * 6 : -0.75 + alea() * 0.5);
        else if (tir > 0.985) arbre('palmierA', x, z, 0.8 + alea() * 0.5);
      } else if (lac < 90) {
        if (tir < 0.16) arbre(alea() < 0.5 ? 'palmierA' : 'palmierB', x, z, 0.75 + alea() * 0.5);
      } else {
        const t = parcelle(x, z), libre = t.p.type === FRICHE || t.p.type === JACHERE;
        // Le vent du nord-ouest couche les arbres seuls : tous penchent vers le sud-est
        if (!libre && t.bord > 3) continue;
        if (distanceOued(x, z) < 9) { if (tir < 0.3) arbre('olivierB', x, z, 0.8 + alea() * 0.6, 0.9); }
        else if (bois > 0.26 && tir < 0.3) arbre(tir < 0.1 ? 'olivierB' : 'tordu', x, z, 0.8 + alea() * 0.6, 0.95, 0.3, -0.75 + (alea() - 0.5) * 0.7);
        else if (tir < 0.05) arbre(tir < 0.034 ? 'tordu' : tir < 0.042 ? 'mort' : 'olivierA', x, z, 0.85 + alea() * 0.75, 0.97, 0.3, -0.75 + (alea() - 0.5) * 0.7);
      }
    }
  }
  function figerCase(c) {
    const s = new SemisFlore();
    for (const a of c.arbres) s.planter(a.espece, a.x, a.y, a.z, a.angle, a.e, a.r, a.v, a.b);
    c.blocs = s.figer();
    c.haut = c.arbres.reduce((m, a) => Math.max(m, a.y + a.e * (/olivier|tordu|mort/.test(a.espece) ? 4 : 9)), 0);
  }
  planterArbres();
  for (const c of cases.values()) figerCase(c);
  const listeCases = [...cases.values()];

  const flore = creerFloreMonde(groupe), roseaux = new Lot(groupe, E.roseau, 900, [190, 262], false);
  let usure = () => 0; // la carte des passages vient du sol, quand elle est prête
  import('./sol_micro.js').then((m) => { usure = m.usure ?? usure; }).catch(() => {});
  const prairie = new Prairie(groupe, creerCouvert({ terrain, usure: (x, z) => usure(x, z), libre: (x, z) => !interdit(x, z, 0.3, -9) }));

  // ───────────── Sous-bois : cases semées à la demande ─────────────
  const { semerBuissons, semerHerbes } = creerSemis({ terrain, interdit });
  function couche(taille, graine, semer) {
    const cache = new Map();
    return {
      taille, cache,
      bloc(i, j) {
        const cle = (j + 4096) * 8192 + i + 4096;
        let b = cache.get(cle);
        if (!b) {
          const s = new SemisFlore(), r = new Semis(), tri = { planter(e, ...a) { (e === 'roseau' ? r : s).planter(e, ...a); } };
          semer(i * taille, j * taille, taille, creerHasard(hacher(i, j, graine)), tri);
          b = { formes: s.figer(), roseau: r.figer().roseau };
          cache.set(cle, b);
          if (cache.size > 1400) cache.delete(cache.keys().next().value);
        }
        return b;
      },
    };
  }
  const buissons = couche(COTE_BUISSONS, 11, semerBuissons), herbes = couche(COTE_HERBES, 23, semerHerbes);

  // ───────────── Affichage autour de la caméra ─────────────
  const avant = new THREE.Vector3();
  let ax = 0, az = 1, cosLim = 0;
  /** Test rapide : la case est-elle dans le cône de vue (large marge) ? */
  function visible(x, z, rayon, cx, cz, toujours) {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    if (d < toujours + rayon) return true;
    return (dx * ax + dz * az) / d > cosLim - rayon / d;
  }

  // ───────────── Ce que cachent les remparts ─────────────
  const MUR_X = 170, MUR_Z = 150, CRETE = LIEUX.tunis.y + 7.2; // haut des courtines, un peu en dessous par prudence
  /** Vrai si le rayon caméra → point traverse une courtine sous sa crête, hors des trois portes. */
  function derriere(cx, cy, cz, x, y, z) {
    const dx = x - cx, dz = z - cz;
    for (let k = 0; k < 4; k++) {
      const surX = k < 2, m = (k & 1 ? 1 : -1) * (surX ? MUR_X : MUR_Z), d = surX ? dx : dz;
      if (Math.abs(d) < 1e-3) continue;
      const t = (m - (surX ? cx : cz)) / d;
      if (t <= 0 || t >= 1) continue;
      const long = surX ? cz + dz * t : cx + dx * t;
      if (Math.abs(long) > (surX ? MUR_Z : MUR_X) || cy + (y - cy) * t > CRETE) continue;
      if (Math.abs(long) < 10 && !(surX && m < 0)) continue; // une porte : on voit au travers
      return true;
    }
    return false;
  }
  /** Une case est cachée si son centre et ses deux flancs le sont. */
  function cachee(cx, cy, cz, x, y, z, demi) {
    const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, a = (-dz / l) * demi, b = (dx / l) * demi;
    if (l < demi * 2) return false;
    return derriere(cx, cy, cz, x, y, z) && derriere(cx, cy, cz, x + a, y, z + b) && derriere(cx, cy, cz, x - a, y, z - b);
  }

  function remplirArbres(cx, cy, cz) {
    const max = [1500, 2300, 3200][ctx.qualite.niveau];
    for (const c of listeCases) {
      if (Math.hypot(c.x - cx, c.z - cz) > max || !visible(c.x, c.z, 45, cx, cz, 60) || cachee(cx, cy, cz, c.x, c.haut, c.z, 34)) continue;
      flore.ajouter(c.blocs, cx, cz, max);
    }
  }
  function remplirCouche(co, cx, cy, cz, rayon, toujours) {
    const t = co.taille, r = Math.ceil(rayon / t), ci = Math.floor(cx / t), cj = Math.floor(cz / t);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = (ci + i + 0.5) * t, z = (cj + j + 0.5) * t;
      if (Math.hypot(x - cx, z - cz) > rayon + t * 0.5 || !visible(x, z, t * 0.8, cx, cz, toujours)) continue;
      if (cachee(cx, cy, cz, x, hauteur(x, z) + 2.5, z, t * 0.7)) continue;
      const b = co.bloc(ci + i, cj + j);
      flore.ajouter(b.formes, cx, cz, rayon + t);
      if (b.roseau) roseaux.ajouter(b.roseau);
    }
  }
  /** Ceux qui foulent l'herbe : le héros et sa monture. */
  const pieds = [{ x: 0, y: 0, z: 0, r: 0 }, { x: 0, y: 0, z: 0, r: 0 }], poser = (c, p, r) => { c.x = p.x; c.y = p.y; c.z = p.z; c.r = r; };
  const verte = (x, z, r) => visible(x, z, r, ctx.camera.position.x, ctx.camera.position.z, 3);

  let px = 1e9, pz = 1e9, pa = 0, niveau = -1;
  const vegetation = {
    groupe, arbres: troncs, flore, prairie,
    /** Une fois les planches envoyées : photographie les silhouettes lointaines. */
    photographier(renderer) { flore.photographier(renderer); px = 1e9; },
    /** Interdit la végétation dans un disque (à appeler pendant la construction d'un lieu). */
    exclure(x, z, r, scene = false) {
      // Rangées par cases : une campagne pleine de scènes en compte des milliers
      for (let j = Math.floor((z - r) / 32); j <= (z + r) / 32; j++) for (let i = Math.floor((x - r) / 32); i <= (x + r) / 32; i++) { const c = j * 4096 + i; if (!exclusions.has(c)) exclusions.set(c, []); exclusions.get(c).push({ x, z, r }); }
      if (scene && !listeCases.some((c) => Math.hypot(c.x - x, c.z - z) < r + 40)) return;
      for (const c of listeCases) {
        if (Math.hypot(c.x - x, c.z - z) > r + 40) continue;
        const garde = c.arbres.filter((a) => (a.x - x) ** 2 + (a.z - z) ** 2 >= r * r);
        if (garde.length === c.arbres.length) continue;
        for (const a of c.arbres) if (!garde.includes(a)) collisions?.retirer(a.collision);
        c.arbres = garde;
        figerCase(c);
      }
      buissons.cache.clear(); herbes.cache.clear();
      px = 1e9;
    },
    maj(dt = 0.016) {
      const cam = ctx.camera, p = cam.position;
      cam.getWorldDirection(avant);
      const l = Math.hypot(avant.x, avant.z);
      const angle = l > 0.05 ? Math.atan2(avant.x, avant.z) : pa;
      const tourne = Math.abs(Math.atan2(Math.sin(angle - pa), Math.cos(angle - pa)));
      const bouge = Math.hypot(p.x - px, p.z - pz);
      const force = niveau !== ctx.qualite.niveau || bouge > 60;
      uContre.value = 0.34 * Math.min(1, ctx.ciel.palette.force / 4) * (1 - ctx.ciel.nuit);
      uContreJour.uContreJour.value = 0.85 * (1 - ctx.ciel.nuit * 0.7); uOeil.uOeil.value.copy(p);
      const jp = ctx.joueur?.position, cp = ctx.cheval?.position;
      if (jp) poser(pieds[0], jp, ctx.joueur.aCheval ? 0 : 0.55);
      if (cp) poser(pieds[1], cp, 1.15);
      prairie.fouler(pieds, dt, p.x, p.z);
      const sol = prairie.suivre(p.x, p.z);
      if (!force && bouge < 7 && tourne < 0.13) { if (sol) prairie.remplir(p.x, p.z, niveau, verte); return; }
      if (niveau !== ctx.qualite.niveau) flore.regler(ctx.qualite.niveau);
      px = p.x; pz = p.z; pa = angle; niveau = ctx.qualite.niveau;
      ax = Math.sin(angle); az = Math.cos(angle);
      const demiH = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
      cosLim = Math.cos(Math.min(3, demiH + 0.3));
      if (avant.y < -0.75) cosLim = -2; // vue plongeante : tout autour
      flore.vider(); roseaux.vider();
      remplirArbres(px, p.y, pz);
      remplirCouche(buissons, px, p.y, pz, [170, 230, 290][niveau], 45);
      remplirCouche(herbes, px, p.y, pz, [22, 30, 38][niveau], 6);
      flore.valider(px, pz); roseaux.valider(); prairie.remplir(px, pz, niveau, verte);
    },
  };
  vegetation.semerTraces = () => { const t = creerTraces(ctx, { interdit }); vegetation.traces = t; return t; };
  return vegetation;
}
