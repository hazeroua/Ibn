/**
 * Objets scannés (Poly Haven, CC0), rangés par outils/fabriquer_objets.mjs dans ressources/objets/.
 * Les formes sont là dès l'import du module ; les images arrivent en arrière-plan (attendre `scansPrets` avant une capture).
 * Un fichier absent ne casse rien : l'objet fabriqué par le code prend la place du modèle.
 */
import * as THREE from 'three';

const FAMILLES = ['poterie', 'cuivre', 'bois', 'table', 'nature', 'plantes', 'etoffe'], COTE = 1024;
/** nom → { p, n, u, c, niveaux: [Uint16Array x3], couche (0 : sans image), transparent, taille: [x, y, z] } */
export const SCANS = new Map();
const images = [];

function ouvrir(tampon) {
  const lt = new DataView(tampon).getUint32(0, true), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(tampon, 4, lt))), aligne = (v) => (v + 3) & ~3; let o = 4 + lt;
  const image = tete.image ? new Uint8Array(tampon, o, tete.image) : null; o = aligne(o + tete.image);
  let couche = 0; if (image) { images.push(image); couche = images.length; }
  for (const [nom, d] of Object.entries(tete.objets)) {
    const n = d.sommets, prendre = (T, k) => { const a = new T(tampon, o, k); o = aligne(o + a.byteLength); return a; };
    const q = prendre(Int16Array, n * 3), m = prendre(Int8Array, n * 4), v = prendre(Uint16Array, n * 2), c = prendre(Uint8Array, n * 4), total = d.niveaux.reduce((a, b) => a + b, 0), idx = prendre(Uint16Array, total);
    const p = new Float32Array(n * 3), N = new Float32Array(n * 3), u = new Float32Array(n * 2), taille = d.max.map((x, k) => x - d.min[k]);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[3 * i + k] = d.min[k] + ((q[3 * i + k] + 32768) / 65535) * taille[k]; N[3 * i + k] = m[4 * i + k] / 127; } u[2 * i] = v[2 * i] / 65535; u[2 * i + 1] = v[2 * i + 1] / 65535; }
    let de = 0; SCANS.set(nom, { nom, p, n: N, u, c, niveaux: d.niveaux.map((k) => { const s = idx.subarray(de, de + k); de += k; return s; }), couche, transparent: tete.transparence, taille });
  }
}
await Promise.all(FAMILLES.map(async (f) => { const r = await fetch(new URL(`../../../ressources/objets/${f}.bin`, import.meta.url)); if (!r.ok) throw new Error(`${f} : ${r.status}`); return r.arrayBuffer(); })
  .map((p) => p.catch((e) => { console.warn('Objets scannés :', e.message); return null; }))).then((l) => { for (const t of l) if (t) ouvrir(t); });

function tableau(d, cote, n, srgb) {
  const t = new THREE.DataArrayTexture(d, cote, cote, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
/** Couleur ; relief x, relief y, rugosité, métal (ou transparence pour les plantes). */
export const uniformesScans = { objCouleurs: { value: tableau(new Uint8Array([74, 60, 47, 255]), 1, 1, true) }, objReliefs: { value: tableau(new Uint8Array([128, 128, 190, 0]), 1, 1, false) } };

async function decoder() {
  if (!images.length) return;
  const n = COTE * COTE * 4, coul = new Uint8Array(n * images.length), rel = new Uint8Array(n * images.length), g = new OffscreenCanvas(COTE, COTE * 5).getContext('2d', { willReadFrequently: true });
  for (let k = 0; k < images.length; k++) {
    const b = await createImageBitmap(new Blob([images[k]], { type: 'image/webp' }), { colorSpaceConversion: 'none' }); g.drawImage(b, 0, 0); b.close();
    coul.set(g.getImageData(0, 0, COTE, COTE).data, n * k);
    for (let v = 0; v < 4; v++) { const s = g.getImageData(0, COTE * (v + 1), COTE, COTE).data, o = n * k; for (let i = 0; i < n; i += 4) rel[o + i + v] = s[i]; }
    await new Promise((o) => setTimeout(o)); // laisse passer une image entre deux familles
  }
  images.length = 0;
  for (const [u, d, s] of [['objCouleurs', coul, true], ['objReliefs', rel, false]]) { uniformesScans[u].value.dispose(); uniformesScans[u].value = tableau(d, COTE, coul.length / n, s); }
}
/** Tenue quand les images sont en place. Ne rejette jamais. */
export const scansPrets = decoder().catch((e) => console.warn('Objets scannés :', e.message));
