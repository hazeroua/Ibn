/** L'eau des bassins : des ronds qui s'élargissent là où l'on touche, quelques gouttes, une flaque qui sèche. Rien n'est dessiné sans raison. */
import * as THREE from 'three';

const N = 24, GOUTTES = 60, FLAQUES = 12, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Vector3();

export function creerEau(ctx, traces) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), vie = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('vie', vie);
  const ronds = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    name: 'ronds dans l’eau', transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { ciel: { value: new THREE.Color(0.5, 0.55, 0.6) } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: /* glsl */`attribute vec2 vie; varying vec2 vP; varying vec2 vV; varying vec3 vM; void main() { vP = position.xz; vV = vie; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); vM = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    // Trois rides : le flanc tourné vers le ciel s'éclaire, l'autre s'assombrit
    fragmentShader: /* glsl */`uniform vec3 ciel; varying vec2 vP; varying vec2 vV; varying vec3 vM; void main() { float d = length(vP), u = vV.x; if (d > 1.0) discard; float o = (d - u) * 26.0, w = sin(o) * exp(-o * o * 0.022) * smoothstep(1.0, 0.8, d) * (1.0 - u) * vV.y; vec2 n = d > 0.0 ? vP / d : vec2(0.0); vec3 v = normalize(cameraPosition - vM); float f = w * (0.45 + 0.55 * dot(n, v.xz)); gl_FragColor = vec4(f > 0.0 ? ciel : vec3(0.0), clamp(abs(f) * 0.75, 0.0, 0.7)); }`,
  }), N); ronds.name = 'ronds dans l’eau'; ronds.frustumCulled = false; ronds.visible = false; ronds.renderOrder = 2; ctx.scene.add(ronds);
  const perles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9aa4a6, roughness: 0.08, transparent: true, opacity: 0.6 }), GOUTTES); perles.name = 'gouttes'; perles.frustumCulled = false; perles.visible = false; ctx.scene.add(perles);
  /** D : durée, avancement (-1 : éteint), force. G : position, vitesse, taille. */
  const D = new Float32Array(N * 3).fill(-1), G = new Float32Array(GOUTTES * 7); let suivant = 0, actifs = 0, goutte = 0, vives = 0; const sol = []; for (let i = 0; i < N; i++) vie.setXY(i, 1, 0);
  return {
    ronds,
    rond(x, y, z, force = 1, taille = 0.8) { const i = suivant; suivant = (suivant + 1) % N; D[i * 3] = 1.1 + taille; D[i * 3 + 1] = 0; D[i * 3 + 2] = force; ronds.setMatrixAt(i, M.compose(P.set(x, y + 0.012, z), Q.identity(), T.set(taille, 1, taille))); ronds.instanceMatrix.needsUpdate = true; actifs = 1; },
    gerbe(x, y, z, n = 12) { for (let k = 0; k < n; k++) { const i = goutte * 7, a = Math.random() * 6.283, v = 0.3 + Math.random() * 0.9; goutte = (goutte + 1) % GOUTTES; G[i] = x; G[i + 1] = y + 0.03; G[i + 2] = z; G[i + 3] = Math.sin(a) * v; G[i + 4] = 1 + Math.random() * 1.4; G[i + 5] = Math.cos(a) * v; G[i + 6] = 0.005 + Math.random() * 0.01; } vives = 1; },
    /** Le pavé se mouille là où l'eau tombe (ville seulement : les taches sont au niveau de ses rues). */
    flaque(x, z) { if (Math.abs(ctx.collisions.sol(x, 12.3, z) - 12) > 0.05) return; const f = sol.length < FLAQUES ? traces?.tache({ genre: 0, x, z, a: 0, l: 0.95, p: 0.7, force: 0 }) : null; if (f) { f.reste = 1; sol.push(f); } },
    maj(dt) {
      if (actifs) {
        actifs = 0; const c = ctx.ciel?.palette?.milieu; if (c) ronds.material.uniforms.ciel.value.setRGB(c.x, c.y, c.z);
        for (let i = 0; i < N; i++) { const k = i * 3; if (D[k + 1] < 0) continue; const u = (D[k + 1] += dt / D[k]); if (u >= 1) { D[k + 1] = -1; vie.setXY(i, 1, 0); } else { actifs++; vie.setXY(i, u, D[k + 2]); } } vie.needsUpdate = true; ronds.visible = actifs > 0;
      }
      if (vives) {
        vives = 0; for (let k = 0; k < GOUTTES; k++) { const i = k * 7; if (G[i + 6] > 0) { G[i + 4] -= 9.8 * dt; for (let c = 0; c < 3; c++) G[i + c] += G[i + 3 + c] * dt; if (G[i + 4] < -3.4) G[i + 6] = 0; else vives++; } const s = G[i + 6]; perles.setMatrixAt(k, M.compose(P.set(G[i], G[i + 1], G[i + 2]), Q.identity(), T.set(s, s * 1.5, s))); }
        perles.instanceMatrix.needsUpdate = true; perles.visible = vives > 0;
      }
      for (let i = 0; i < sol.length; i++) { const f = sol[i]; if (f.reste > 0) { f.reste -= dt / 70; traces.regler(f, Math.max(0, Math.min(1, f.reste * 2))); } }
    },
  };
}
