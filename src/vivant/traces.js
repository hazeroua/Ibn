/**
 * Les traces d'une journée au sol : eau jetée devant les seuils, farine tombée d'un sac, flaque où l'on saute ; et les petites
 * lampes posées par terre. Trois appels de dessin au plus, aucun quand il n'y a rien.
 */
import * as THREE from 'three';
import { uMeteo } from './uniformes.js';
import { uClarte } from '../coeur/brume.js';

const MAX = 160, LAMPES = 48, GOUTTES = 40, SOL = 12;
export const EAU = 0, FARINE = 1, FLAQUE = 2;

const BRUIT = /* glsl */`
float hac(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gra(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hac(i), hac(i + vec2(1.0, 0.0)), f.x), mix(hac(i + vec2(0.0, 1.0)), hac(i + vec2(1.0, 1.0)), f.x), f.y); }`;

export function creerTraces(ctx) {
  const lueur = { value: new THREE.Vector3() }, temps = { value: 0 }, ciel = { value: new THREE.Vector3() }, plan = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const genre = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage); plan.setAttribute('genre', genre);
  const taches = new THREE.InstancedMesh(plan, new THREE.ShaderMaterial({
    name: 'taches au sol', transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12, uniforms: { ...uClarte, uLueur: lueur, uCiel: ciel, uT: temps, ...uMeteo },
    vertexShader: /* glsl */`attribute vec3 genre; varying vec2 vP; varying vec3 vG, vM; void main() { vP = position.xz; vG = genre; vec4 m = instanceMatrix * vec4(position, 1.0); vM = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uLueur, uCiel; uniform float uT; uniform lowp sampler3D uClCiel; uniform vec4 uClOrigine, uClEchelle; varying vec2 vP; varying vec3 vG, vM; ${BRUIT}
      void main() {
        float d = length(vP), g = vG.y * 40.0, n = gra(vM.xz * 2.3 + g) * 0.6 + gra(vM.xz * 7.0 - g) * 0.3 + gra(vM.xz * 23.0) * 0.1, loin = smoothstep(75.0, 50.0, distance(vM, cameraPosition));
        float a = smoothstep(0.0, 0.16, 1.0 - d - (n - 0.3) * 0.95) * vG.z * loin; if (a < 0.004) discard;
        if (vG.x < 0.5) gl_FragColor = vec4(uLueur * 0.025, a * 0.5); // pierre mouillée
        else if (vG.x < 1.5) { float jour = 1.0; if (uClOrigine.w > 0.5) { vec3 u = (vM + vec3(0.0, 0.8, 0.0) - uClOrigine.xyz) * uClEchelle.xyz; jour = 0.25 + 0.75 * textureLod(uClCiel, u, 0.0).r; } gl_FragColor = vec4(uLueur * 0.62 * jour, a * (0.3 + 0.55 * gra(vM.xz * 31.0)) * smoothstep(0.35, 0.75, n + 0.2)); }
        else { // une vraie flaque : le ciel dedans, ridé
          vec3 v = normalize(cameraPosition - vM); float r = 0.04 * sin(d * 30.0 - uT * 9.0) * exp(-d * 2.0), fr = 0.06 + 0.94 * pow(1.0 - clamp(v.y + r, 0.0, 1.0), 4.0); gl_FragColor = vec4(mix(uLueur * 0.03, uCiel, fr), a * 0.85);
        }
      }`,
  }), MAX); taches.name = 'taches au sol'; taches.frustumCulled = false; taches.count = 0; taches.visible = false; taches.renderOrder = 1;

  const quad = new THREE.PlaneGeometry(2, 2), forceL = new THREE.InstancedBufferAttribute(new Float32Array(LAMPES), 1).setUsage(THREE.DynamicDrawUsage); quad.setAttribute('eclat', forceL); const forme = new THREE.InstancedBufferAttribute(new Float32Array(LAMPES * 2), 2); quad.setAttribute('forme', forme); // taille ; angle du mur éclairé, ou -9 pour le sol
  const feux = [0, 1].map((sol) => {
    const m = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({
      name: sol ? 'lueur au sol' : 'flamme de seuil', uniforms: { temps, sol: { value: sol } }, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      vertexShader: /* glsl */`attribute float eclat; attribute vec2 forme; uniform float temps, sol; varying vec2 vP; varying float vE, vF;
        void main() { vP = position.xy; vF = step(2.3, forme.x); vec3 c = instanceMatrix[3].xyz; float a = temps * 6.0 + c.x * 3.0 + c.z; vE = eclat * (0.9 + 0.08 * sin(a) + 0.05 * sin(a * 2.7)); vec4 p; if (sol > 0.5) { vec2 q = position.xy * 1.7 * forme.x; p = viewMatrix * vec4(forme.y > -8.0 ? c + vec3(cos(forme.y) * q.x, q.y, -sin(forme.y) * q.x) : vec3(c.x + q.x, 12.06, c.z + q.y), 1.0); } else { p = viewMatrix * vec4(c + vec3(0.0, 0.05, 0.0), 1.0); p.xy += (position.xy * mix(0.16 * min(forme.x, 2.2), 0.42, vF) + vec2(0.0, 0.26 * vF)) * (forme.y > -8.0 ? 0.0 : 1.0); } gl_Position = projectionMatrix * p; }`,
      fragmentShader: /* glsl */`uniform float sol, temps; varying vec2 vP; varying float vE, vF;
        /** Une langue de feu : large en bas, tordue en haut. */
        float langue(vec2 p, float g, float h) { float y = (p.y + 0.8) / h; if (y < 0.0 || y > 1.0) return 0.0; float x = p.x + 0.16 * y * sin(p.y * 5.0 - temps * 9.0 + g) + 0.06 * y * sin(p.y * 11.0 - temps * 17.0 + g * 2.0), w = 0.34 * pow(1.0 - y, 0.75) * smoothstep(-0.05, 0.22, y); return smoothstep(w, w * 0.25, abs(x)) * (1.0 - 0.55 * y); }
        void main() { if (sol < 0.5 && vF > 0.5) { float f = langue(vP, 0.0, 1.35 + 0.2 * sin(temps * 7.0)), g = max(langue(vP - vec2(0.26, 0.0), 2.0, 0.8), langue(vP + vec2(0.24, 0.0), 4.0, 0.95 + 0.15 * sin(temps * 11.0))), k = max(f, g), r = max(0.0, 1.0 - length(vP + vec2(0.0, 0.35))); gl_FragColor = vec4((vec3(1.0, 0.30, 0.06) * k * 1.3 + vec3(1.0, 0.62, 0.22) * k * k * 2.2 + vec3(1.0, 0.42, 0.13) * 0.16 * r * r) * vE, 1.0); return; } float d = length(vP), h = max(0.0, 1.0 - d); vec3 k = sol > 0.5 ? vec3(0.42, 0.18, 0.055) * h * h : vec3(1.0, 0.5, 0.16) * (0.10 * h * h * h + 3.0 * smoothstep(0.10, 0.02, length(vP * vec2(1.7, 0.75)))); gl_FragColor = vec4(k * vE, 1.0); }`,
    }), LAMPES); m.name = m.material.name; m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = 5; return m;
  }); feux[1].instanceMatrix = feux[0].instanceMatrix;

  // Gerbe d'eau : quelques gouttes lancées, qui retombent
  const perle = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9aa4a6, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.55 }), GOUTTES); perle.name = 'gerbe'; perle.frustumCulled = false; perle.count = 0; perle.visible = false;
  const G = new Float32Array(GOUTTES * 7); let suivante = 0, vivantes = 0;
  ctx.scene.add(taches, ...feux, perle);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), e = new THREE.Vector3(), T = []; let sale = false, saleL = false; const L = [];
  return {
    taches: T, lampes: L,
    /** Ajoute une tache : { genre, x, z, a, l, p, force }. `force` se change ensuite ; appeler rafraichir(). */
    tache(t) { if (T.length >= MAX) return null; t.force ??= 0; t.i = T.length; T.push(t); taches.setMatrixAt(t.i, M.compose(o.set(t.x, SOL + 0.035, t.z), Q.setFromAxisAngle(Y, t.a ?? 0), e.set(t.l, 1, t.p))); taches.instanceMatrix.needsUpdate = true; genre.setXYZ(t.i, t.genre, (t.x * 0.37 + t.z * 0.91) % 1, t.force); sale = true; return t; },
    regler(t, force) { if (Math.abs(t.force - force) < 0.004 && (force || !t.force)) return; t.force = force; genre.setZ(t.i, force); sale = true; },
    lampe(l) { if (L.length >= LAMPES) return null; l.force = 0; l.i = L.length; forme.setXY(l.i, l.taille ?? 1, l.mur ?? -9); forme.needsUpdate = true; L.push(l); feux[0].setMatrixAt(l.i, M.makeTranslation(l.x, l.y, l.z)); feux[0].instanceMatrix.needsUpdate = true; return l; },
    allumer(l, force) { if (l.force === force) return; l.force = force; forceL.setX(l.i, force); saleL = true; },
    /** Un pied dans l'eau. */
    gerbe(x, z, n = 14) { for (let k = 0; k < n; k++) { const i = suivante * 7, a = Math.random() * 6.283, v = 0.5 + Math.random() * 1.3; suivante = (suivante + 1) % GOUTTES; G[i] = x; G[i + 1] = SOL + 0.05; G[i + 2] = z; G[i + 3] = Math.sin(a) * v; G[i + 4] = 1.4 + Math.random() * 1.7; G[i + 5] = Math.cos(a) * v; G[i + 6] = 0.006 + Math.random() * 0.012; } vivantes = 1; },
    maj(dt) {
      temps.value = (temps.value + dt) % 1000;
      if (sale) { sale = false; genre.needsUpdate = true; taches.count = T.length; let v = false; for (let i = 0; i < T.length; i++) if (T[i].force > 0.004) { v = true; break; } taches.visible = v; }
      if (saleL) { saleL = false; forceL.needsUpdate = true; let v = false; for (let i = 0; i < L.length; i++) if (L[i].force > 0.01) v = true; for (const f of feux) { f.count = L.length; f.visible = v; } }
      if (taches.visible) { const q = ctx.ciel.palette, i = q.hemi * 0.42, f = q.force * 0.11; lueur.value.set(q.cielH.x * i + q.lumiere.x * f, q.cielH.y * i + q.lumiere.y * f, q.cielH.z * i + q.lumiere.z * f); ciel.value.copy(q.milieu); }
      if (vivantes) {
        vivantes = 0; for (let k = 0; k < GOUTTES; k++) { const i = k * 7; if (G[i + 6] > 0) { G[i + 4] -= 9.8 * dt; G[i] += G[i + 3] * dt; G[i + 1] += G[i + 4] * dt; G[i + 2] += G[i + 5] * dt; if (G[i + 1] < SOL) G[i + 6] = 0; else vivantes++; } const s = G[i + 6]; perle.setMatrixAt(k, M.makeScale(s, s * 1.5, s).setPosition(G[i], G[i + 1], G[i + 2])); }
        perle.count = GOUTTES; perle.instanceMatrix.needsUpdate = true; perle.visible = vivantes > 0;
      }
    },
  };
}
