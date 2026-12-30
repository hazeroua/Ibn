/**
 * L'arabe écrit sur les murs de Tunis : quelques enseignes au pinceau, jamais plus d'une par vue. Textes et statut [P] : langue/enseignes.js.
 *
 *   const enseignes = creerEnseignesVille(ctx, batiments);   quand tous les murs existent
 *
 * Chaque enseigne vise un mur depuis la rue : elle se colle là où le regard touche, à plat, et renonce si le mur n'est pas plan.
 */
import * as THREE from 'three';
import { MATIERES, habiller } from '../../coeur/matieres.js';
import { SOL } from '../batiments/plan.js';

const PORTEE = 9, DECOLLE = 0.012, PRES = 70;
/** texte, style, d'où l'on vise (x, z), vers où (dx, dz), hauteur du milieu, largeur, encre ; `planche` : clouée sur un mur trop rugueux pour être peint */
const POSEES = [
  { nom: 'apothicaire', texte: 'عطّار', style: 'peinte', x: 37.25, z: -24.5, dx: 0, dz: -1, h: 2.0, l: 1.3, encre: '#4a180f' },
  { nom: 'libraires', texte: 'ورّاق', style: 'peinte', x: -22.4, z: -34, dx: 0, dz: 1, h: 2.05, l: 1.35, encre: '#24404e' },
  { nom: 'funduq', texte: 'فندق الزيت', style: 'peinte', x: 52, z: 16, dx: 1, dz: 0, h: 5.0, l: 2.3 },
  { nom: 'hammam', texte: 'حمّام', style: 'peinte', x: 24.9, z: 19.5, dx: 0, dz: 1, h: 2.9, l: 1.9, encre: '#7a2416' },
  { nom: 'porte', texte: 'باب الجديد', style: 'gravee', x: 6.2, z: 158, dx: 0, dz: -1, h: 3.0, l: 1.9, planche: true },
];

export function creerEnseignesVille(ctx, batiments) {
  const groupe = new THREE.Group(), refusees = []; groupe.name = 'enseignes en arabe';
  const peindre = ctx.langue?.enseigne; if (!peindre || !batiments) return { groupe, posees: [], refusees, maj() {} };
  const rayon = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), posees = []; rayon.far = PORTEE; batiments.updateMatrixWorld(true);
  // Une seule lecture de la ville par enseigne : on garde les quelques triangles que le regard peut rencontrer
  const mailles = [], zone = new THREE.Box3(), locale = new THREE.Box3(), M = new THREE.Matrix4(), inverse = new THREE.Matrix4(), point = new THREE.Vector3();
  batiments.traverse((q) => { if (q.isMesh && !q.material.transparent && q.material.colorWrite !== false && q.geometry.attributes.position) mailles.push(q); });
  function ramasser() {
    const T = []; for (const q of mailles) {
      const g = q.geometry, A = g.attributes.position, X = g.index, fin = Math.min(X ? X.count : A.count, g.drawRange.start + g.drawRange.count), recto = q.material.side === THREE.FrontSide; if (!g.boundingBox) g.computeBoundingBox();
      for (let n = 0; n < (q.isInstancedMesh ? q.count : 1); n++) {
        M.copy(q.matrixWorld); if (q.isInstancedMesh) { q.getMatrixAt(n, inverse); M.multiply(inverse); } if (Math.abs(M.determinant()) < 1e-12) continue; locale.copy(zone).applyMatrix4(inverse.copy(M).invert()); if (!locale.intersectsBox(g.boundingBox)) continue;
        const { min, max } = locale; for (let i = g.drawRange.start; i + 2 < fin; i += 3) {
          const a = X ? X.getX(i) : i, b = X ? X.getX(i + 1) : i + 1, c = X ? X.getX(i + 2) : i + 2, x = A.getX(a), x1 = A.getX(b), x2 = A.getX(c); if ((x < min.x && x1 < min.x && x2 < min.x) || (x > max.x && x1 > max.x && x2 > max.x)) continue;
          const z = A.getZ(a), z1 = A.getZ(b), z2 = A.getZ(c); if ((z < min.z && z1 < min.z && z2 < min.z) || (z > max.z && z1 > max.z && z2 > max.z)) continue; const y = A.getY(a), y1 = A.getY(b), y2 = A.getY(c); if ((y < min.y && y1 < min.y && y2 < min.y) || (y > max.y && y1 > max.y && y2 > max.y)) continue;
          T.push([new THREE.Vector3(x, y, z).applyMatrix4(M), new THREE.Vector3(x1, y1, z1).applyMatrix4(M), new THREE.Vector3(x2, y2, z2).applyMatrix4(M), recto]);
        }
      }
    } return T;
  }
  let devant = []; const toucher = (x, y, z) => { rayon.set(o.set(x, y, z), d); let m = Infinity; for (const [a, b, c, recto] of devant) if (rayon.ray.intersectTriangle(a, b, c, recto, point)) { const l = point.distanceTo(o); if (l <= PORTEE && l < m) m = l; } return m; };
  for (const P of POSEES) {
    const e = peindre(P.texte, P.style, P.encre ? { encre: P.encre } : {}), H = P.l / e.rapport, ux = P.dz, uz = -P.dx; d.set(P.dx, 0, P.dz);
    zone.makeEmpty(); for (const s of [-0.5, 0.5]) for (const t of [0, PORTEE]) for (const v of [-0.5, 0.5]) zone.expandByPoint(o.set(P.x + ux * s * P.l + P.dx * t, SOL + P.h + v * H, P.z + uz * s * P.l + P.dz * t)); devant = ramasser();
    let min = Infinity, max = 0; for (const u of [-0.42, 0, 0.42]) for (const v of [-0.35, 0.35]) { const t = toucher(P.x + ux * u * P.l, SOL + P.h + v * H, P.z + uz * u * P.l); min = Math.min(min, t); max = Math.max(max, t); }
    if (max - min > (P.planche ? 0.45 : 0.05)) { refusees.push(`${P.nom} : mur inégal (${min.toFixed(2)} à ${max.toFixed(2)} m)`); continue; }
    if (P.planche) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(P.l * 1.04, H * 0.92, 0.05), habiller(new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 1 }), { matiere: MATIERES.bois })); min -= 0.05;
      b.position.set(P.x + P.dx * (min + 0.025), SOL + P.h, P.z + P.dz * (min + 0.025)); b.rotation.y = Math.atan2(-P.dx, -P.dz); b.castShadow = b.receiveShadow = true; b.name = 'planche'; groupe.add(b); posees.push(b);
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(P.l, H), habiller(new THREE.MeshStandardMaterial({ map: e.texture, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { simple: true }));
    m.position.set(P.x + P.dx * (min - DECOLLE), SOL + P.h, P.z + P.dz * (min - DECOLLE)); m.rotation.y = Math.atan2(-P.dx, -P.dz); m.receiveShadow = true; m.renderOrder = 1; m.name = `enseigne ${P.nom}`; m.updateMatrix(); m.matrixAutoUpdate = false;
    groupe.add(m); posees.push(m);
  }
  return { groupe, posees, refusees, maj(oeil) { for (const m of posees) m.visible = (oeil.x - m.position.x) ** 2 + (oeil.z - m.position.z) ** 2 < PRES * PRES; } };
}
