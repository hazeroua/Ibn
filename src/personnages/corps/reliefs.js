// Reliefs fins calculés au démarrage : rides, cicatrice, plis d'étoffe, froissement.
// Un tableau de six images : normale (rouge, vert) et profondeur du creux (bleu). Le calcul se fait dans un fil séparé (reliefs_fil.js).
import * as THREE from 'three';

export { deplier } from './reliefs_fil.js';
export const RELIEFS = { vieux: 0, dur: 1, balafre: 2, plis: 3, froisse: 4, mailles: 5 };
const N = 1024;

export const RIDES = new THREE.DataArrayTexture(null, N, N, 6);
RIDES.format = THREE.RGBAFormat; RIDES.type = THREE.UnsignedByteType; RIDES.wrapS = RIDES.wrapT = THREE.RepeatWrapping;
RIDES.magFilter = THREE.LinearFilter; RIDES.minFilter = THREE.LinearMipmapLinearFilter; RIDES.generateMipmaps = true; RIDES.anisotropy = 4;

/** Tenue quand les reliefs sont là ; avant, la carte graphique lit du noir. */
export const reliefsPrets = (async () => {
  const image = typeof Worker === 'undefined' ? (await import('./reliefs_fil.js')).calculerReliefs() : await new Promise((ok) => {
    const secours = async () => ok((await import('./reliefs_fil.js')).calculerReliefs());
    try { const fil = new Worker(new URL('./reliefs_fil.js', import.meta.url), { type: 'module' }); fil.onmessage = ({ data }) => { ok(data); fil.terminate(); }; fil.onerror = secours; } catch { secours(); }
  });
  RIDES.image.data = image; RIDES.needsUpdate = true;
})();
