/**
 * Images déjà compressées pour la carte graphique (BC7) : six fois moins de place que la même image ordinaire.
 * Fabriquées par outils/fabriquer_bc7.mjs dans ressources/bc7. À refaire quand une image de départ change.
 *
 *   const t = await imagePrete('matieres_couleurs', modele)   → une texture, ou null : l'appelant charge alors l'image ordinaire
 *
 * `modele` : la texture remplacée, dont on reprend les réglages (répétition, filtres, espace de couleur).
 */
import * as THREE from 'three';
import { rendreImage } from './memoire.js';

let possible = null;
/** La carte sait-elle lire ce format ? Demandé une fois, sur un petit écran jetable. */
function lisible() {
  if (possible !== null) return possible; if (globalThis.IBN_IMAGES_ORDINAIRES || typeof document === 'undefined') return (possible = false);
  const gl = document.createElement('canvas').getContext('webgl2'); possible = !!gl?.getExtension('EXT_texture_compression_bptc'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return possible;
}

/** Texture partagée : Three.js ne la clone pas avec les réglages d'un matériau. */
class ImagePrete extends THREE.CompressedArrayTexture { clone() { return this; } }

export async function imagePrete(nom, modele) {
  if (!lisible()) return null;
  try {
    const r = await fetch(new URL(`../../../ressources/bc7/${nom}.bin`, import.meta.url)); if (!r.ok) return null;
    const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), { largeur, hauteur, couches } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), etages = []; let o = (4 + n + 15) & ~15;
    for (let l = largeur, h = hauteur; ; l = Math.max(1, l >> 1), h = Math.max(1, h >> 1)) { const t = Math.ceil(l / 4) * Math.ceil(h / 4) * 16 * couches; etages.push({ data: new Uint8Array(b, o, t), width: l, height: h }); o += t; if (l === 1 && h === 1) break; }
    const t = new ImagePrete(etages, largeur, hauteur, couches, THREE.RGBA_BPTC_Format);
    for (const k of ['wrapS', 'wrapT', 'magFilter', 'minFilter', 'anisotropy', 'colorSpace', 'name']) t[k] = modele[k];
    t.needsUpdate = true; rendreImage(t); return t;
  } catch (e) { console.warn(`Image prête « ${nom} » :`, e.message); return null; }
}
