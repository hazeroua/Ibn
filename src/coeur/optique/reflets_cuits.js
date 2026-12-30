/**
 * Reflets de Damas, cuits une fois pour toutes par outils/cuire_reflets.mjs dans ressources/reflets/damas.bin.
 * Les fabriquer en jeu dessinait la scène vingt-quatre fois et demandait une vingtaine de programmes qui ne servaient plus ensuite.
 * Décor ou lumières de Damas changés : recuire. Fichier absent ou d'une autre taille : le jeu fabrique les reflets comme avant.
 *
 * Fichier : pour chaque version de VERSIONS, chaque niveau du plus net au plus flou, six faces, RVBA en demi-flottants.
 */
import * as THREE from 'three';

export const VERSIONS = ['nuit', 'tente'], TAILLE = 128;
let cuits; // promesse, puis les cibles : elles servent au prologue et à la tente

/** Une cible vide, de la même forme que celles de PMREMGenerator : mêmes programmes. */
export function cibleVide(renderer) {
  const f = new THREE.PMREMGenerator(renderer); f._setSize(TAILLE); const c = f._allocateTarget(); f.dispose();
  renderer.initRenderTarget(c); return c;
}
const poids = (cible) => cible.texture.mipmaps.reduce((s, m) => s + m.width * m.height * 24, 0); // en demi-flottants

async function charger(renderer) {
  const r = await fetch(new URL('../../../ressources/reflets/damas.bin', import.meta.url)); if (!r.ok) return null;
  const d = new Uint16Array(await r.arrayBuffer()), gl = renderer.getContext(), res = {}; let i = 0;
  for (const v of VERSIONS) {
    const c = cibleVide(renderer); if (v === VERSIONS[0] && d.length !== poids(c) * VERSIONS.length) { c.dispose(); return null; }
    renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_CUBE_MAP, renderer.properties.get(c.texture).__webglTexture);
    renderer.state.pixelStorei?.(gl.UNPACK_FLIP_Y_WEBGL, false); renderer.state.pixelStorei?.(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); renderer.state.pixelStorei?.(gl.UNPACK_ALIGNMENT, 4);
    c.texture.mipmaps.forEach((m, niveau) => { for (let f = 0; f < 6; f++) { const n = m.width * m.height * 4; gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, niveau, 0, 0, m.width, m.height, gl.RGBA, gl.HALF_FLOAT, d, i); i += n; } });
    renderer.state.unbindTexture(); res[v] = c;
  }
  return res;
}

/** Donne à la scène ses reflets déjà faits. Rend faux s'il faut les fabriquer. */
export async function poserReflets(renderer, scene) {
  const s = scene.userData.sonde; if (!s || !VERSIONS.includes(s.version)) return false;
  cuits ??= charger(renderer).catch((e) => { console.warn('Reflets cuits :', e.message); return null; });
  const l = await cuits; if (!l) return false;
  s.cuits = l; scene.environment = l[s.version].texture; scene.environmentIntensity = s.force ?? 1; return true;
}
