/**
 * Monte la Tunis de la version Three.js (../../../../src) sans navigateur : même code, mêmes tirages au sort, même ville.
 * Ce que seule une page sait faire (toiles de dessin, images, carte graphique) est remplacé par des objets muets.
 */
import { readFileSync, existsSync } from 'node:fs'; import { registerHooks } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';

export const RACINE = fileURLToPath(new URL('../../../../', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
registerHooks({ resolve(s, c, n) { if (s === 'three') return { url: pathToFileURL(RACINE + '/vendor/three/three.module.js').href, shortCircuit: true, format: 'module' }; if (s.startsWith('three/addons/')) return { url: pathToFileURL(RACINE + '/vendor/three/addons/' + s.slice(13)).href, shortCircuit: true, format: 'module' }; const r = n(s, c); return r.url.startsWith(pathToFileURL(RACINE).href) && r.url.endsWith('.js') ? { ...r, format: 'module' } : r; } });
globalThis.fetch = async (u) => { let p = String(u); if (p.startsWith('file:')) p = decodeURIComponent(new URL(p).pathname).replace(/^\/([A-Z]:)/i, '$1'); else p = RACINE + p; if (!existsSync(p)) throw new Error('absent ' + p); return new Response(readFileSync(p.split('?')[0])); };
const rien = () => {}, ctx2d = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'measureText' ? () => ({ width: 10, actualBoundingBoxAscent: 5, actualBoundingBoxDescent: 2 }) : k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || x || 1) * (h || y || 1)), width: w || x, height: h || y }) : ctx2d, apply: () => ctx2d, set: () => true });
const toile = (w = 1, h = 1) => ({ width: w, height: h, style: {}, getContext: () => ctx2d, addEventListener: rien, append: rien, setAttribute: rien });
globalThis.window = globalThis; globalThis.document = { createElement: () => toile(), createElementNS: () => toile(), addEventListener: rien, body: toile(), documentElement: toile(), fonts: { load: async () => [], ready: Promise.resolve() } };
globalThis.OffscreenCanvas = class { constructor(w, h) { Object.assign(this, toile(w, h)); } }; globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close: rien }); globalThis.location = { search: '', href: 'http://x/' }; globalThis.addEventListener = rien; globalThis.FontFace = class { load() { return Promise.resolve(this); } };
const warn = console.warn; console.warn = (...a) => { if (!/Mati|scann/.test(a[0])) warn(...a); };
/** Le calcul de la lumière part d'ordinaire dans un autre fil : on garde ce qu'il reçoit. */
export const messages = []; globalThis.Worker = class { postMessage(m) { messages.push(m); } };
export const THREE = await import('three');
await import(pathToFileURL(RACINE + '/src/coeur/brume.js').href);
export const relief = await import(pathToFileURL(RACINE + '/src/coeur/relief.js').href), plan = await import(pathToFileURL(RACINE + '/src/monde/batiments/plan.js').href);
const { creerTunis } = await import(pathToFileURL(RACINE + '/src/monde/tunis.js').href);
const { creerCollisions } = await import(pathToFileURL(RACINE + '/src/coeur/collisions.js').href);
const { micro } = await import(pathToFileURL(RACINE + '/src/monde/sol_micro.js').href);
const { enVille, lesDistances, placerRegards } = await import(pathToFileURL(RACINE + '/src/monde/sol_micro_ville.js').href);
import { terrain } from './relief.mjs';
let dehors;
const detail = {};
// terrain.js, hauteur : le pavage et les objets suivent le même petit relief après la pose des murs.
function hauteur(x, z) {
  if (!enVille(x, z)) return (dehors ??= terrain())(x, z);
  if (!lesDistances()) return relief.hauteurAnalytique(x, z);
  return plan.SOL + micro(x, z, plan.SOL, 0, detail).h;
}
export const cylindres = [], boites = [];
const doux = (o) => new Proxy(o, { get: (t, k) => k in t ? t[k] : typeof k === 'symbol' ? undefined : undefined });
export function monter() {
  // adosser() et debord.mur() cherchent les façades avec libre(). Sans grille, toute rue devient une esplanade.
  const grille = creerCollisions(relief.hauteurAnalytique);
  boites.length = cylindres.length = 0;
  const collisions = {
    ...grille,
    ajouterBoite(b) { boites.push(b); return grille.ajouterBoite(b); },
    reserver(b) { return grille.ajouterBoite(b); },
    contact(b) { boites.push(b); },
    ajouterCylindre(c) { cylindres.push(c); return grille.ajouterCylindre(c); },
  };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 5000);
  const ctx = doux({ scene, camera, renderer: new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'capabilities' ? { getMaxAnisotropy: () => 4, maxTextureSize: 8192 } : () => null }), temps: { heure: 11, jour: 1, vitesse: 1, dt: 0, ecoule: 0 }, qualite: { niveau: 3, ombres: true, menus: 1 }, ciel: null,
    terrain: { oublier: rien, enraciner: rien, hauteur, biome: relief.biome, LIEUX: relief.LIEUX, PISTES: relief.PISTES, normale: (x, z, v) => v.set(0, 1, 0), nappe: { habiller: (m, n) => { globalThis.SOL_MAT = m; }, uniformes: {}, oublier: rien } },
    collisions, evenements: { emettre: rien, sur: rien, on: rien } });
  const tunis = creerTunis(ctx);
  placerRegards();
  tunis.decors.maj(camera.position, true);
  return { tunis, scene, ctx };
}
