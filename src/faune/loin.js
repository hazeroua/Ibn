/**
 * Les bêtes au loin : le corps le plus simple, dont les poses sont calculées une fois et rangées dans une image.
 * Un seul dessin par espèce, autant de bêtes qu'on veut, et elles marchent encore.
 *
 *   debut() · poser(rang, x, y, z, angle, pose, cycle, taille) · fin()      pose : 'marche' | 'course' | 'broute' | 'debout' | 'couche'
 */
import * as THREE from 'three';

const CYCLE = 8, BROUTE = 3, POSES = CYCLE * 2 + BROUTE + 2, DT = 1 / 60;
export const POSE = { marche: 0, course: CYCLE, broute: CYCLE * 2, debout: CYCLE * 2 + BROUTE, couche: CYCLE * 2 + BROUTE + 1 };

/** Joue le corps à une allure donnée et rend la durée d'un cycle, lue sur le balancement des deux membres avant (ou des deux pattes). */
function regler(b, etat) {
  const g = b.os.hautAG ?? b.os.cuisseG, d = b.os.hautAD ?? b.os.cuisseD; let t = 0, avant = 0, debut = -1;
  for (let i = 0; i < 90; i++) b.maj(DT, etat); if (!g || !d) return 0.8; // hérisson et tortue : à cette distance, on ne voit plus leurs pattes
  for (let i = 0; i < 420; i++) { b.maj(DT, etat); t += DT; const e = g.rotation.x - d.rotation.x; if (avant < 0 && e >= 0) { if (debut >= 0) return t - debut; debut = t; } avant = e; }
  return 0.8;
}

function cuire(E) {
  const b = E.fait({ graine: 1, detail: 0 }), g = b.maille.geometry, N = g.attributes.position.count, data = new Float32Array(N * POSES * 4), v = new THREE.Vector3();
  const saisir = (k) => { b.groupe.updateMatrixWorld(true); b.maille.skeleton.update(); for (let i = 0; i < N; i++) { b.maille.getVertexPosition(i, v).applyMatrix4(b.maille.matrixWorld); const o = (k * N + i) * 4; data[o] = v.x; data[o + 1] = v.y; data[o + 2] = v.z; data[o + 3] = 1; } };
  const etat = { vitesse: 0, tourne: 0, auSol: true }, foulee = [0, 0];
  b.brouter?.(false); for (let i = 0; i < 60; i++) b.maj(DT, etat); saisir(POSE.debout);
  for (let a = 0; a < 2; a++) { etat.vitesse = a ? E.course : E.pas; const T = regler(b, etat); foulee[a] = T * etat.vitesse; for (let k = 0; k < CYCLE; k++) { saisir(a * CYCLE + k); const n = Math.max(1, Math.round(T / CYCLE / DT)); for (let i = 0; i < n; i++) b.maj(T / CYCLE / n, etat); } }
  etat.vitesse = 0; b.brouter?.(true); for (let i = 0; i < 150; i++) b.maj(DT, etat); for (let k = 0; k < BROUTE; k++) { saisir(POSE.broute + k); for (let i = 0; i < 17; i++) b.maj(DT, etat); }
  b.brouter?.(false); if (b.coucher) { b.coucher(true); for (let i = 0; i < 240; i++) b.maj(DT, etat); } else for (let i = 0; i < 60; i++) b.maj(DT, etat); saisir(POSE.couche);
  const image = new THREE.DataTexture(data, N, POSES, THREE.RGBAFormat, THREE.FloatType); image.needsUpdate = true;
  const G = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) if (g.attributes[n]) G.setAttribute(n, g.attributes[n]); G.setIndex(g.index); b.liberer?.();
  return { G, image, foulee, triangles: (g.index?.count ?? N) / 3 };
}

export function creerLointains(scene, liste, max = 34) {
  const lots = liste.map((E) => {
    const { G, image, foulee, triangles } = cuire(E), pose = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage); G.setAttribute('aPose', pose);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), poses = { value: image }; mat.name = 'loin';
    mat.onBeforeCompile = (s) => { s.uniforms.poses = poses; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPose; uniform highp sampler2D poses;').replace('#include <begin_vertex>', 'vec3 transformed = texelFetch(poses, ivec2(gl_VertexID, int(aPose + 0.5)), 0).xyz;'); };
    mat.customProgramCacheKey = () => 'faune-loin';
    const im = new THREE.InstancedMesh(G, mat, max); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.visible = false; im.frustumCulled = false; im.name = 'loin:' + E.nom; scene.add(im);
    return { im, pose, foulee, n: 0, triangles };
  });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return {
    lots,
    debut() { for (let i = 0; i < lots.length; i++) lots[i].n = 0; },
    /** cycle : distance parcourue depuis toujours (allures) ou temps (brouter). */
    poser(rang, x, y, z, angle, pose, cycle, taille = 1) {
      const l = lots[rang]; if (l.n >= max) return; const i = l.n++; let k = pose;
      if (pose === POSE.marche || pose === POSE.course) { const f = cycle / l.foulee[pose ? 1 : 0]; k += Math.floor((f - Math.floor(f)) * CYCLE); } else if (pose === POSE.broute) k += Math.floor(cycle * 1.6) % BROUTE;
      l.im.setMatrixAt(i, m.compose(P.set(x, y, z), q.setFromAxisAngle(Y, angle), S.set(taille, taille, taille))); l.pose.array[i] = k;
    },
    fin() { for (let i = 0; i < lots.length; i++) { const l = lots[i]; l.im.count = l.n; l.im.visible = l.n > 0; if (l.n) { l.im.instanceMatrix.needsUpdate = true; l.pose.needsUpdate = true; } } },
  };
}
