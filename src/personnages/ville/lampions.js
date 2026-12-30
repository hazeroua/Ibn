// Lampes portées dans la rue : une lueur face à l'œil et une flaque de lumière au sol. Deux appels pour toutes, aucune vraie lumière.
import * as THREE from 'three';
import { LAMPES } from '../corps/matiere.js';

const VERTEX = `
  attribute float eclat; uniform float temps; uniform float sol; varying vec2 vP; varying float vE;
  void main() {
    vP = position.xy; vec3 c = instanceMatrix[3].xyz; float a = temps * 7.0 + c.x * 3.1 + c.z * 1.7;
    vE = eclat * (0.9 + 0.07 * sin(a) + 0.05 * sin(a * 2.3 + 1.0));
    vec4 p;
    if (sol > 0.5) p = viewMatrix * vec4(c.x + position.x * 3.2, c.y - 0.9, c.z + position.y * 3.2, 1.0), p.xyz *= 1.0 - min(0.3, 0.1 / length(p.xyz)); // un peu vers l’œil : les bosses du pavé ne la découpent plus
    else { p = viewMatrix * vec4(c, 1.0); float l = length(p.xyz); p.xy += position.xy * (0.5 + 0.006 * l); p.xyz *= 1.0 - min(0.3, 0.12 / l); }
    gl_Position = projectionMatrix * p;
  }`;
const FRAGMENT = `
  uniform float sol; varying vec2 vP; varying float vE;
  void main() {
    float d = length(vP); if (d > 1.0) discard;
    float h = 1.0 - d;
    vec3 k = sol > 0.5 ? vec3(0.08, 0.032, 0.009) * h * h * (3.0 - 2.0 * h) : vec3(1.0, 0.5, 0.17) * (0.13 * h * h * h + 3.0 * smoothstep(0.05, 0.01, length(vP * vec2(1.5, 0.8)))) ;
    gl_FragColor = vec4(k * vE, 1.0);
  }`;

/** @param {number} max nombre de lampes portées en même temps */
export function creerLampions(scene, max = 14) {
  const plan = new THREE.PlaneGeometry(2, 2), temps = { value: 0 }, eclat = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
  plan.setAttribute('eclat', eclat);
  const lots = [0, 1].map((sol) => {
    const m = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { temps, sol: { value: sol } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    m.name = sol ? 'flaque de lampe' : 'lueur de lampe';
    const i = new THREE.InstancedMesh(plan, m, max); i.frustumCulled = false; i.count = 0; i.visible = false; i.name = m.name; i.renderOrder = 5; scene.add(i); return i;
  });
  // Les deux lots partagent les mêmes places.
  lots[1].instanceMatrix = lots[0].instanceMatrix; lots[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const T = lots[0].instanceMatrix.array, pris = new Uint8Array(max); let n = 0;
  /** Les trois lampes les plus proches de l'œil éclairent vraiment les corps. */
  function eclairer(c) {
    for (let k = 0; k < 3; k++) {
      let m = -1, dm = 45; for (let i = 0; i < n; i++) { const j = i * 16, d = Math.hypot(T[j + 12] - c.x, T[j + 13] - c.y, T[j + 14] - c.z); if (d < dm && !pris[i]) { dm = d; m = i; } }
      const v = LAMPES.value[k]; if (m < 0) { v.w = 0; continue; }
      pris[m] = 1; v.set(T[m * 16 + 12], T[m * 16 + 13], T[m * 16 + 14], 0.2 * eclat.array[m]);
    }
    pris.fill(0);
  }
  return {
    vider() { n = 0; },
    /** Lampe tenue à la main, en (x, y, z). */
    poser(x, y, z, force = 1) { if (n >= max) return; const j = n * 16; T[j] = T[j + 5] = T[j + 10] = T[j + 15] = 1; T[j + 12] = x; T[j + 13] = y; T[j + 14] = z; eclat.array[n++] = force; },
    maj(dt, camera) { eclairer(camera); temps.value = (temps.value + dt) % 1000; for (const l of lots) { l.count = n; l.visible = n > 0; } if (n) { lots[0].instanceMatrix.needsUpdate = true; eclat.needsUpdate = true; } },
    liberer() { for (const l of lots) { l.removeFromParent(); l.material.dispose(); } plan.dispose(); },
  };
}
