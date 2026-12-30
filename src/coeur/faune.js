/** Oiseaux en vol : martinets sur la ville, mouettes à la côte, rapaces en montagne et au désert. */
import * as THREE from 'three';
import { creerHasard } from './hasard.js';

const ESPECES = {
  martinet: { couleur: [0.10, 0.09, 0.13], taille: 0.42, vitesse: 13, rayon: 34, haut: 16, nappe: 9, bat: 13 },
  mouette: { couleur: [0.95, 0.95, 0.93], taille: 0.85, vitesse: 7.5, rayon: 30, haut: 17, nappe: 9, bat: 4.6 },
  rapace: { couleur: [0.30, 0.20, 0.13], taille: 1.55, vitesse: 8, rayon: 46, haut: 46, nappe: 16, bat: 1.4 },
  tourterelle: { couleur: [0.72, 0.58, 0.50], taille: 0.5, vitesse: 11, rayon: 55, haut: 11, nappe: 4, bat: 9 },
};
const SELON = { ville: 'martinet', cote: 'mouette', sebkha: 'mouette', montagne: 'rapace', dune: 'rapace', olivier: 'tourterelle', steppe: 'tourterelle' };

function geometrieOiseau() {
  // Corps effilé, queue, deux ailes en deux segments ; `aile` = distance à l'axe
  const v = [
    0, 0, 0.5, -0.09, 0, 0, 0.09, 0, 0, -0.09, 0, 0, 0, 0, -0.45, 0.09, 0, 0, 0, 0, -0.35, -0.13, 0, -0.68, 0.13, 0, -0.68,
  ];
  for (const s of [-1, 1]) v.push(
    s * 0.05, 0, 0.2, s * 0.05, 0, -0.14, s * 0.55, 0, 0.16, s * 0.55, 0, 0.16, s * 0.05, 0, -0.14, s * 0.5, 0, -0.12,
    s * 0.55, 0, 0.16, s * 0.5, 0, -0.12, s * 1.15, 0, -0.2,
  );
  const g = new THREE.BufferGeometry(), n = v.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 1, 0]).flat(), 3));
  return g;
}

export function creerFaune(ctx) {
  const VOLS = 3, PAR = 14, N = VOLS * PAR, h = creerHasard(812);
  const g = geometrieOiseau();
  const battement = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  g.setAttribute('battement', battement);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 battement;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
        float al = abs(position.x);
        transformed.y += sin(battement.x - al * 1.3) * al * 0.62 * battement.y + al * al * 0.10;`);
  };
  const im = new THREE.InstancedMesh(g, mat, N);
  im.frustumCulled = false;
  im.name = 'oiseaux';
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) im.setColorAt(i, c.setRGB(1, 1, 1));
  ctx.scene.add(im);

  const vols = Array.from({ length: VOLS }, (_, k) => ({ x: 0, y: 0, z: 0, a: k * 2.1, espece: null, naitre: true, sens: k % 2 ? 1 : -1 }));
  const oiseaux = Array.from({ length: N }, () => ({ phase: h() * 6.283, r: 0.55 + h() * 0.75, dy: h() * 2 - 1, v: 0.85 + h() * 0.3, bat: h() * 6, e: 0.85 + h() * 0.3 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), e = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ');

  function placerVol(v, k) {
    const j = ctx.joueur.position, a = v.a + h() * 2, d = 45 + h() * 95;
    v.x = j.x + Math.cos(a) * d; v.z = j.z + Math.sin(a) * d;
    v.espece = ESPECES[SELON[ctx.terrain.biome(v.x, v.z)]] ?? ESPECES.tourterelle;
    v.y = Math.max(0, ctx.terrain.hauteur(v.x, v.z)) + v.espece.haut;
    c.setRGB(...v.espece.couleur);
    for (let i = 0; i < PAR; i++) im.setColorAt(k * PAR + i, c);
    im.instanceColor.needsUpdate = true;
    v.naitre = false;
  }

  return {
    maj(dt) {
      im.visible = ctx.ciel.nuit < 0.75;
      if (!im.visible || !ctx.joueur) return;
      const j = ctx.joueur.position, t = ctx.temps.ecoule;
      for (let k = 0; k < VOLS; k++) {
        const v = vols[k];
        if (v.naitre || Math.hypot(v.x - j.x, v.z - j.z) > 260) placerVol(v, k);
        const E = v.espece;
        v.a += dt * 0.05;
        v.x += Math.cos(v.a) * 2.2 * dt; v.z += Math.sin(v.a) * 2.2 * dt;
        const sol = Math.max(0, ctx.terrain.hauteur(v.x, v.z)) + E.haut;
        v.y += (sol - v.y) * Math.min(1, dt * 0.4);
        for (let i = 0; i < PAR; i++) {
          const o = oiseaux[k * PAR + i], id = k * PAR + i, cache = E === ESPECES.rapace && i > 2;
          const R = E.rayon * o.r;
          o.phase += (dt * E.vitesse * o.v * v.sens) / R;
          const a = o.phase, ond = Math.sin(t * 0.7 * o.v + i) * 0.25;
          p.set(v.x + Math.cos(a) * R, v.y + o.dy * E.nappe + Math.sin(a * 2 + i) * 2.5, v.z + Math.sin(a) * R * 0.75);
          eul.set(-Math.cos(a * 2 + i) * 0.12, Math.atan2(-Math.sin(a) * v.sens, Math.cos(a) * 0.75 * v.sens), (0.45 + ond) * v.sens);
          const s = cache ? 0 : E.taille * o.e;
          im.setMatrixAt(id, m.compose(p, q.setFromEuler(eul), e.set(s, s, s)));
          const plane = Math.sin(t * 0.5 * o.v + i * 1.7); // alterne battements et vol plané
          o.bat += dt * E.bat * (plane > 0 ? 1 : 0.25);
          battement.array[id * 2] = o.bat; battement.array[id * 2 + 1] = plane > 0 ? 1 : 0.3;
        }
      }
      im.instanceMatrix.needsUpdate = true;
      battement.needsUpdate = true;
    },
  };
}
