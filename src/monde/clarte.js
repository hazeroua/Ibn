/**
 * Carte de lumière de la ville : un volume lu par tous les matériaux (voir `uClarte` dans coeur/brume.js).
 *
 *   const clarte = creerClarte({ solides, lampes });
 *   solides : boîtes de collision { x, y, z, lx, ly, lz, rotY, jour? }  (y : base ; jour : part de lumière qui passe)
 *   lampes  : { x, y, z, force }, force en candelas
 *   clarte.maj(ciel, force des lampes)   suit le soleil ; le calcul se fait dans un autre fil et arrive quand il est prêt
 *
 * Ajouter un bâtiment ou une lanterne ne demande rien de plus : ses boîtes et ses lampes sont prises en compte.
 * Hors de la ville, `declarerLieu` donne la même lumière au village, à l'oasis, au campement… Un seul volume sert à tous :
 * il suit le joueur, et la lumière du lieu monte en deux secondes, bien avant que l'on y soit.
 */
import * as THREE from 'three';
import { uClarte, CLARTE_MAX, cielGris } from '../coeur/brume.js';
import { SOL } from './batiments/plan.js';

const PAS = 1.25, HAUT = 1.4;
const GRILLE = { x0: -177.5, y0: SOL - 0.05, z0: -157.5, pas: PAS, haut: HAUT, nx: 284, ny: 11, nz: 252 };

let courante = null;
/** Toiles tendues de la ville : [x, y, z, aire] par morceau. Le soleil qui les traverse éclaire ce qu'il y a dessous. */
export function declarerToiles(liste) { courante?.toiles(liste); }
const lieux = [];
/** Lieu éclairé hors de la ville. x, z : centre ; y : sol ; R : rayon bâti (mètres). */
export function declarerLieu({ x, y, z, R, solides, lampes }) { lieux.push({ x, y, z, R, solides, lampes }); }

/** centre : { x, z, y, R, ville: false, haut? } quand le lieu principal n'est pas Tunis (autres régions) ; haut : hauteur d'une case, pour une ville en pente. */
export function creerClarte({ solides, lampes, renderer = null, centre = null }) {
  const ville = { x: 0, z: 0, y: SOL, R: 210, solides, lampes, ville: true, ...centre }; let lieu = ville, montee = 1, instant = performance.now();
  const { nx, ny, nz } = GRILLE;
  // Toujours les mêmes textures, dont on change le contenu : un matériau déjà compilé garde la sienne et ne verrait pas une remplaçante
  const remplir = (t, d) => { if (t.image.width !== nx) { t.dispose(); t.image = { data: d, width: nx, height: ny, depth: nz }; } else t.image.data.set(d); t.needsUpdate = true; };
  /** Le soleil tourne : la nouvelle lumière part par tranches, une par image. Envoyée d'un bloc, elle arrêtait l'image. */
  const TRANCHES = 14, source = new THREE.Data3DTexture(null, nx, ny, nz), bloc = new THREE.Box3(), coin = new THREE.Vector3(); source.format = THREE.RGBAFormat; source.unpackAlignment = 1; let tranche = TRANCHES;
  const couler = (d) => { source.image.data = d; tranche = 0; };
  const envoyerTranche = () => { const t = uClarte.uClCiel.value, z0 = Math.floor(nz * tranche / TRANCHES), z1 = Math.floor(nz * ++tranche / TRANCHES); bloc.min.set(0, 0, z0); bloc.max.set(nx, ny, z1); renderer.copyTextureToTexture(source, t, bloc, coin.set(0, 0, z0)); if (tranche === TRANCHES) t.image.data.set(source.image.data); };
  const envoye = new THREE.Vector3(0, -9, 0), dir = new THREE.Vector3(), LARGE = nx * PAS, LONG = nz * PAS;
  const batir = (l) => {
    const g = l.ville ? GRILLE : { ...GRILLE, x0: l.x - LARGE / 2, y0: l.y - 0.05, z0: l.z - LONG / 2, haut: l.haut ?? HAUT }; uClarte.uClEchelle.value.y = 1 / (ny * g.haut);
    fil.postMessage({ type: 'batir', grille: g, max: CLARTE_MAX, dehors: !l.ville, lampes: l.lampes, solides: l.solides.map((s) => ({ x: s.x, y: s.y, z: s.z, lx: s.lx, ly: s.ly, lz: s.lz, rotY: s.rotY ?? 0, jour: s.jour ?? 0 })) });
  };
  /** Change de lieu : le volume s'efface (origine hors du monde) jusqu'à ce que le nouveau calcul soit là. */
  const suivre = (p) => {
    if (occupe || !fil) return;
    for (const l of [ville, ...lieux]) if (l !== lieu && Math.hypot(p.x - l.x, p.z - l.z) < l.R + 110) {
      lieu = l; montee = 0; uClarte.uClOrigine.value.x = 1e7; envoye.set(0, -9, 0); occupe = true; batir(l); return;
    }
  };
  let occupe = true, fil = null; const cote = new THREE.Vector3();
  const api = {
    toiles(liste) { if (!fil || centre) return; fil.postMessage({ type: 'toiles', liste }); envoye.set(0, -9, 0); },
    /** `ciel` : { directionSoleil, palette, nuit } */
    maj(ciel, lampes = ciel.nuit, position = null) {
      if (tranche < TRANCHES) envoyerTranche();
      if (position) suivre(position);
      const t = performance.now(); if (uClarte.uClOrigine.value.x < 1e6) montee = Math.min(1, montee + (t - instant) / 2000); instant = t;
      uClarte.uClLieu.value.set(lieu.ville ? 0.02 : 0.22, lieu.ville ? 0 : 1, montee);
      const p = ciel.palette, f = p.force * (1 - ciel.nuit) * 0.56;
      uClarte.uClRebond.value.set(p.lumiere.x * f, p.lumiere.y * f * 0.86, p.lumiere.z * f * 0.68); // chaux et terre réchauffent ce qu'elles renvoient
      const j = p.force * (1 - ciel.nuit) * Math.max(0, ciel.directionSoleil.y) * 0.17, b = p.hemi, c = p.cielH;
      uClarte.uClSol.value.set(p.lumiere.x * j, p.lumiere.y * j * 0.84, p.lumiere.z * j * 0.62);
      const k = p.hemi * (1 - ciel.nuit) * 0.21; uClarte.uClNuit.value.set(0.085 * ciel.nuit + k, 0.105 * ciel.nuit + k * 0.88, 0.155 * ciel.nuit + k * 0.74);
      const lune = 1 + 1.6 * ciel.nuit; // sans lampe, on doit lire le chemin, les portes et les gens
      uClarte.uClBord.value.set(c.x * b * 0.13 + 0.024 * ciel.nuit, c.y * b * 0.13 + 0.03 * ciel.nuit, c.z * b * 0.13 + 0.042 * ciel.nuit).multiplyScalar(1 - 0.5 * ciel.nuit); // discret la nuit : l'œil s'ouvre déjà, un bord plus vif ferait un fantôme
      // Entre chien et loup, le ciel encore clair éclaire les visages plus que les murs ; cela dure bien après le coucher du soleil
      const h = ciel.directionSoleil.y, crep = 1 + 2 * Math.max(0, 1 - (h > 0 ? h / 0.2 : -h / 0.45)) * (1 - 0.6 * ciel.nuit)
        + (position && !centre ? 1.1 * Math.min(1, Math.max(0, h - 0.3) / 0.35) * Math.min(1, Math.max(0, Math.abs(position.x) - 150, Math.abs(position.z) - 130) / 45) : 0); // en rase campagne, à midi, la terre claire éclaire aussi celui qui tourne le dos au soleil
      uClarte.uClPlein.value.set(c.x * b * 0.42 * crep + 0.02 * ciel.nuit, c.y * b * 0.42 * crep + 0.026 * ciel.nuit, c.z * b * 0.42 * crep + 0.04 * ciel.nuit).multiplyScalar(lune);
      uClarte.uClEchelle.value.w = lampes;
      const L = ciel.directionLumiere ?? ciel.directionSoleil; cote.set(L.x * 0.75, 0.62, L.z * 0.75).normalize(); uClarte.uClCle.value.set(cote.x, cote.y, cote.z, (1 - 0.5 * ciel.nuit) * (1 - 0.5 * cielGris())); // sous la pluie, le jour vient de tout le ciel
      const q = p.force * (1 - ciel.nuit) * 0.24; uClarte.uClToile.value.set(p.lumiere.x * q, p.lumiere.y * q * 0.74, p.lumiere.z * q * 0.46, 0);
      if (occupe || !fil) return;
      dir.copy(ciel.directionSoleil); if (dir.y < 0) dir.set(0, -1, 0);
      if (dir.distanceToSquared(envoye) < 0.0016) return;
      envoye.copy(dir); occupe = true; fil.postMessage({ type: 'soleil', dir: dir.toArray() });
    },
  };
  uClarte.uClEchelle.value.set(1 / (nx * PAS), 1 / (ny * HAUT), 1 / (nz * PAS), 0);
  uClarte.uClOrigine.value.set(GRILLE.x0, GRILLE.y0, GRILLE.z0, 0);
  if (typeof Worker === 'undefined') return api; // contrôles hors navigateur
  fil = new Worker(new URL('./clarte_calcul.js', import.meta.url), { type: 'module' });
  fil.onerror = (e) => { console.error('Carte de lumière :', e.message); fil = null; };
  fil.onmessage = ({ data: m }) => {
    occupe = false;
    if (m.type === 'feux') remplir(uClarte.uClFeux.value, m.feux); else { if (renderer && uClarte.prete && uClarte.uClOrigine.value.x < 1e6 && uClarte.uClCiel.value.image.width === nx) couler(m.ciel); else { tranche = TRANCHES; remplir(uClarte.uClCiel.value, m.ciel); } uClarte.prete = true; if (lieu.ville) uClarte.uClOrigine.value.set(GRILLE.x0, GRILLE.y0, GRILLE.z0, 0); else uClarte.uClOrigine.value.set(lieu.x - LARGE / 2, lieu.y - 0.05, lieu.z - LONG / 2, 0); }
  };
  batir(ville); if (!centre) courante = api;
  return api;
}
