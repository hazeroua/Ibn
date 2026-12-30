/**
 * Plantes et pierres scannées : formes et planches d'images rangées par outils/fabriquer_vegetation.mjs.
 *
 *   await floreFormes            les formes sont là : FORMES.get(nom) → [géométrie proche, moyenne, …]
 *   envoyerFlore(renderer)       envoie les planches une par une ; tenue quand tout est en place (ne rejette jamais)
 *
 * Ajouter un modèle scanné : une ligne dans outils/vegetation/catalogue.mjs, puis son nom dans monde/vegetation.js.
 * Attributs : normal (xyz) · aJour (part de ciel vue) · aFlore : couche, souplesse, genre (0 bois et pierre, 1 feuille, 2 herbe teintée), nuance
 */
import * as THREE from 'three';

export const FORMES = new Map();
const DOSSIER = new URL('../../ressources/vegetation/', import.meta.url);
let couches = [], images = null;

/** Texture partagée : Three.js ne la clone pas avec les réglages d'un matériau. */
class PlanchePartagee extends THREE.DataArrayTexture { clone() { return this; } }
function planche(srgb, cote = 1, n = 1) {
  const t = new PlanchePartagee(cote === 1 ? new Uint8Array(srgb ? [90, 84, 60, 255] : [128, 128, 160, 255]) : null, cote, cote, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (cote === 1) t.needsUpdate = true; return t;
}
/** Mêmes objets pour tous les matériaux : remplacer `value` suffit. */
export const uFlore = { flCouleurs: { value: planche(true) }, flReliefs: { value: planche(false) } };

function lireFormes(tampon) {
  const lt = new DataView(tampon).getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, lt))); let o = 4 + lt; couches = tete.couches;
  const prendre = (T, n) => { const a = new T(tampon, o, n); o = (o + a.byteLength + 3) & ~3; return a; };
  for (const [nom, niveaux] of Object.entries(tete.formes)) FORMES.set(nom, niveaux.map((d) => {
    const n = d.sommets, q = prendre(Uint16Array, n * 3), nn = prendre(Uint8Array, n * 4), u = prendre(Uint16Array, n * 2), x = prendre(Uint8Array, n * 4), i = prendre(d.large ? Uint32Array : Uint16Array, d.indices);
    const p = new Float32Array(n * 3), N = new Int8Array(n * 4), j = new Uint8Array(n * 4), e = d.max.map((v, k) => (v - d.min[k]) / 65535);
    for (let s = 0; s < n; s++) { for (let k = 0; k < 3; k++) { p[3 * s + k] = d.min[k] + q[3 * s + k] * e[k]; N[4 * s + k] = nn[4 * s + k] << 24 >> 24; } j[4 * s] = nn[4 * s + 3]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true));
    g.setAttribute('aFlore', new THREE.BufferAttribute(x, 4)); g.setAttribute('aJour', new THREE.BufferAttribute(j, 4, true)); g.setIndex(new THREE.BufferAttribute(i, 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.min), new THREE.Vector3(...d.max)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g;
  }));
}
/** Tenue quand les formes sont lues. En cas d'échec, FORMES reste vide et le monde se passe de ces plantes. */
export const floreFormes = fetch(new URL('formes.bin', DOSSIER)).then((r) => { if (!r.ok) throw new Error('formes.bin : ' + r.status); return r.arrayBuffer(); }).then(lireFormes).catch((e) => console.warn('Flore :', e.message));

/** Décode dans deux fils, dès l'écran titre ; les planches prêtes attendent leur envoi. */
const pretes = []; let reveil = null;
const decodage = floreFormes.then(() => new Promise((ok) => {
  let reste = couches.length; if (!reste || typeof Worker === 'undefined') return ok(); const file = couches.map((nom, k) => ({ url: new URL(nom + '.webp', DOSSIER).href, k, cote: 1024 }));
  for (let f = 0; f < 3; f++) { const fil = new Worker(new URL('./flore_decodeur.js', import.meta.url)), suite = () => { const t = file.shift(); if (t) fil.postMessage(t); else fil.terminate(); }; fil.onmessage = ({ data }) => { if (data.erreur) console.warn('Flore :', data.erreur); else pretes.push(data); reste--; reveil?.(); if (!reste) ok(); suite(); }; fil.onerror = (e) => { console.warn('Flore :', e.message); reste--; reveil?.(); if (!reste) ok(); suite(); }; suite(); }
}));

/** Envoie les planches à la carte graphique, une par image affichée. `avance(0..1)` */
export function envoyerFlore(renderer, avance) {
  return (images ??= (async () => {
    await floreFormes; const n = couches.length; if (!n) return; const cibles = [planche(true, 1024, n), planche(false, 1024, n)], ou = new THREE.Vector3();
    for (const t of cibles) { t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); t.mipmapsAutoUpdate = false; }
    let finie = false, faites = 0; decodage.then(() => { finie = true; reveil?.(); });
    while (!finie || pretes.length) {
      if (!pretes.length) { await new Promise((r) => { reveil = r; if (finie || pretes.length) r(); }); continue; }
      const { k, couleur, relief } = pretes.shift(); [couleur, relief].forEach((d, i) => { const s = new THREE.DataTexture(d, 1024, 1024, THREE.RGBAFormat, THREE.UnsignedByteType); s.colorSpace = cibles[i].colorSpace; renderer.copyTextureToTexture(s, cibles[i], null, ou.set(0, 0, k)); s.dispose(); });
      avance?.(++faites / n); await new Promise((r) => setTimeout(r));
    }
    const gl = renderer.getContext(); for (const t of cibles) { t.mipmapsAutoUpdate = true; renderer.properties.get(t); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); renderer.state.unbindTexture(); await new Promise((r) => setTimeout(r)); }
    uFlore.flCouleurs.value = cibles[0]; uFlore.flReliefs.value = cibles[1];
  })().catch((e) => console.warn('Flore :', e.message)));
}
