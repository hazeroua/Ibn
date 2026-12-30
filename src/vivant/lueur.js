/**
 * Un feu allumé par la ville vivante éclaire pour de bon les murs, le sol et les gens : on l'ajoute au volume de lumière de la ville
 * (uClFeux, voir monde/clarte.js), qui ne compte que les lampes connues au démarrage. Aucune lumière de plus, aucun appel de dessin.
 * Le calcul se fait une tranche par image, une seule fois par feu ; il se refait seul si le volume a été remplacé entre-temps.
 */
import * as THREE from 'three';
import { uClarte, CLARTE_MAX } from '../coeur/brume.js';

const NX = 14, NY = 5, NZ = 14, R = 8.2;

/** lampes : [{ x, y, z, force }] proches les unes des autres, force en candelas. */
export function creerLueur(ctx, lampes) {
  const source = new THREE.Data3DTexture(new Uint8Array(NX * NY * NZ * 4), NX, NY, NZ); source.format = THREE.RGBAFormat; source.unpackAlignment = 1;
  const bloc = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(NX, NY, NZ)), coin = new THREE.Vector3(), o = { x: 0, y: 0, z: 0 }, d = { x: 0, y: 0, z: 0 }; let k = 0, temoin = -1, valeur = 0, tableau = null;
  return {
    maj() {
      const t = uClarte.uClFeux.value, O = uClarte.uClOrigine.value, E = uClarte.uClEchelle.value, I = t.image, V = I.data; if (!uClarte.prete || O.x > 1e6 || I.width < 200 || O.x > -100) return; // la ville n'est pas le lieu éclairé
      if (k >= NZ) { if (tableau === V && V[temoin] === valeur) return; k = 0; }
      const px = 1 / (E.x * I.width), py = 1 / (E.y * I.height), pz = 1 / (E.z * I.depth), l0 = lampes[0], S = source.image.data;
      if (k === 0) { coin.set(Math.round((l0.x - O.x) / px - NX / 2), 0, Math.round((l0.z - O.z) / pz - NZ / 2)); tableau = V; if (coin.x < 0 || coin.z < 0 || coin.x + NX > I.width || coin.z + NZ > I.depth) return; }
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const s = (i + NX * (j + NY * k)) * 4, q = (coin.x + i + I.width * (j + I.height * (coin.z + k))) * 4; let e = CLARTE_MAX * (V[q + 3] / 255) ** 2, ex = (V[q] / 127.5 - 1) * e, ey = (V[q + 1] / 127.5 - 1) * e, ez = (V[q + 2] / 127.5 - 1) * e;
        const cx = O.x + (coin.x + i + 0.5) * px, cy = O.y + (j + 0.5) * py, cz = O.z + (coin.z + k + 0.5) * pz;
        for (const l of lampes) {
          const X = cx - l.x, Y = cy - l.y, Z = cz - l.z, d2 = X * X + Y * Y + Z * Z, D = Math.sqrt(d2) || 0.01; if (D > R) continue; o.x = l.x; o.y = l.y; o.z = l.z; d.x = X / D; d.y = Y / D; d.z = Z / D;
          const manque = D - ctx.collisions.rayon(o, d, D), vu = Math.max(0, 1 - manque / 1.3), fin = 1 - (d2 / (R * R)) ** 2, f = (l.force / (d2 + 0.6)) * vu * fin * fin; e += f; ex -= d.x * f; ey -= d.y * f; ez -= d.z * f;
        }
        const w = e > 1e-5 ? 127.5 / e : 0; S[s] = 127.5 + ex * w; S[s + 1] = 127.5 + ey * w; S[s + 2] = 127.5 + ez * w; S[s + 3] = Math.min(255, 255 * Math.sqrt(e / CLARTE_MAX));
      }
      if (++k < NZ) return;
      let fort = 0; for (let c = 0; c < NZ; c++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const s = (i + NX * (j + NY * c)) * 4, q = (coin.x + i + I.width * (j + I.height * (coin.z + c))) * 4; if (S[s + 3] - V[q + 3] > fort) { fort = S[s + 3] - V[q + 3]; temoin = q + 3; valeur = S[s + 3]; } V[q] = S[s]; V[q + 1] = S[s + 1]; V[q + 2] = S[s + 2]; V[q + 3] = S[s + 3]; }
      source.needsUpdate = true; ctx.renderer.copyTextureToTexture(source, t, bloc, coin);
    },
  };
}
