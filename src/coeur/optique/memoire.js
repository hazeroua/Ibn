/**
 * Mémoire vive : ce qui est déjà dans la carte graphique n'a pas besoin d'y rester en double.
 *
 *   suivreEnvois()                       à appeler avant la première image : note chaque tampon envoyé
 *   rendreFormes(racine, { sauf? })      rend la copie des géométries fixes de `racine`, tout de suite ou dès leur envoi
 *   rendreImage(texture)                 même chose pour une image calculée ou décodée
 *   bilanMemoire()                       { rendus: Mo libérés, relectures: [noms] }
 *
 * Ne concerne que ce qui ne bouge plus : un tampon « dynamique », d'instances, ou modifié depuis son envoi garde sa copie.
 * Les corps (géométries à os) gardent la leur : on en fabrique d'autres à partir d'eux.
 * Relire une copie rendue ne casse rien, mais se voit dans la console : il faut alors exclure l'objet, ou lire avant.
 */
import * as THREE from 'three';

const envoyes = new WeakSet(), aRendre = new WeakSet(), VIDES = new Map(), relectures = [];
let octets = 0;

function vide(T) { let v = VIDES.get(T); if (!v) VIDES.set(T, (v = new T(0))); return v; }

function rendre(attribut) {
  const a = attribut.array; if (!a?.byteLength) return;
  const T = a.constructor; octets += a.byteLength;
  Object.defineProperty(attribut, 'array', {
    configurable: true, enumerable: true,
    get() { signaler(attribut); return vide(T); },
    set(v) { Object.defineProperty(attribut, 'array', { value: v, writable: true, configurable: true, enumerable: true }); },
  });
}
function signaler(attribut) {
  const nom = attribut.name || `${attribut.count} × ${attribut.itemSize}`; if (relectures.includes(nom)) return;
  relectures.push(nom); console.warn(`Mémoire : tampon « ${nom} » relu après avoir été rendu.`, new Error().stack?.split('\n').slice(3, 6).join(' '));
}

let suivi = false;
export function suivreEnvois() {
  if (suivi) return; suivi = true;
  // Three.js appelle ceci juste après chaque envoi ; la version de l'attribut dit s'il a changé depuis
  THREE.BufferAttribute.prototype.onUploadCallback = function () { if (aRendre.has(this)) { aRendre.delete(this); queueMicrotask(() => rendre(this)); } else envoyes.add(this); };
}

const fixe = (a) => a && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && !a.isGLBufferAttribute && a.usage === THREE.StaticDrawUsage && a.version === 0;

function rendreAttribut(a, nom) {
  if (!fixe(a) || Object.getOwnPropertyDescriptor(a, 'array')?.get) return;
  if (!a.name) a.name = nom;
  if (envoyes.has(a)) rendre(a); else aRendre.add(a);
}

/** `sauf(objet)` : vrai pour garder la copie de cet objet et de ce qu'il contient. */
export function rendreFormes(racine, { sauf = null } = {}) {
  const visiter = (o) => {
    if (sauf?.(o)) return;
    const g = o.geometry;
    if (g?.isBufferGeometry && !o.isSkinnedMesh && !g.attributes.skinIndex && !Object.keys(g.morphAttributes).length) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      const nom = o.name || o.parent?.name || o.material?.name || '';
      for (const k in g.attributes) rendreAttribut(g.attributes[k], `${nom} ${k}`);
      if (g.index) rendreAttribut(g.index, `${nom} index`);
    }
    for (const e of o.children) visiter(e);
  };
  visiter(racine);
}

/** L'image reste dans la carte graphique ; seule la copie en mémoire vive part. À n'utiliser que pour une image définitive. */
export function rendreImage(texture, renderer = null) {
  const jeter = () => {
    const im = texture.source?.data; if (!im) return;
    if (im.data?.byteLength) { octets += im.data.byteLength; im.data = null; }
    for (const m of texture.mipmaps ?? []) if (m.data?.byteLength) { octets += m.data.byteLength; m.data = null; }
    texture.source.dataReady = false; // si un réglage change, la place est refaite mais rien n'est envoyé par-dessus
  };
  if (renderer && texture.version > 0 && renderer.properties.get(texture).__version === texture.version) return jeter(); // déjà dans la carte
  const avant = texture.onUpdate; texture.onUpdate = (t) => { avant?.(t); texture.onUpdate = avant; queueMicrotask(jeter); };
}

/** Une cible qu'on ne redessinera plus n'a besoin que de son image : sa profondeur pèse autant qu'elle. */
export function rendreProfondeur(renderer, cible) {
  const p = renderer.properties.get(cible), gl = renderer.getContext(), avant = renderer.getRenderTarget(); if (!p.__webglDepthbuffer) return;
  renderer.setRenderTarget(cible); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); gl.deleteRenderbuffer(p.__webglDepthbuffer); renderer.setRenderTarget(avant);
}

/** Si la carte graphique perd tout (veille, pilote relancé), il n'y a plus de copie à renvoyer : on recharge, la sauvegarde ramène au même endroit. */
export function surveillerCarte(renderer) { renderer.domElement.addEventListener('webglcontextrestored', () => location.reload()); }

export const bilanMemoire = () => ({ rendus: Math.round(octets / 1048576), relectures });
