/**
 * La pluie que l'on voit : gouttes dans l'air, éclaboussures au sol, filets qui tombent des toits et des parasols.
 * Trois appels de dessin quand il pleut, aucun par temps sec. Tout s'anime sur la carte graphique. La carte de lumière de la
 * ville (uClCiel) dit ce qui est à couvert : il ne pleut ni dans le souk, ni sous la galerie de la mosquée.
 */
import * as THREE from 'three';
import { uClarte, uVent } from '../coeur/brume.js';
import { creerHasard } from '../coeur/hasard.js';
import { uMeteo } from './uniformes.js';
import { GLSL_TOILES, GOUTTIERES, dessinerToiles } from '../monde/abri_toiles.js';

const N = 5200, BOITE = 24, HAUT = 15, ECLATS = 1500, LARGE = 26, SOL = 12;

const COUVERT = /* glsl */`
uniform lowp sampler3D uClCiel; uniform vec4 uClOrigine; uniform vec4 uClEchelle; uniform vec4 uMeteo; uniform vec3 uLueur; uniform float uT; ${GLSL_TOILES}
/** 1 à ciel ouvert, 0 sous un toit. */
float ouvert(vec3 p) {
  float h = abriToile(p.xz); if (h > 0.8 && p.y < h + 12.0) return 0.0; // sous une toile tendue
  if (uClOrigine.w < 0.5) return 1.0; vec3 u = (p - uClOrigine.xyz) * uClEchelle.xyz;
  if (min(u.x, u.z) < 0.0 || max(u.x, max(u.y, u.z)) > 1.0) return 1.0; return smoothstep(0.38, 0.62, textureLod(uClCiel, u, 0.0).r);
}`;

function lot(geometrie, n, vertex, fragment, uniforms, nom, ordre) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geometrie.index; g.setAttribute('position', geometrie.attributes.position); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
  m.name = nom; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ordre; o.name = nom; o.visible = false; o.matrixAutoUpdate = false; return o;
}

/** Bords d'où l'eau tombe : [x, y du bord, z, hauteur de chute, débit]. */
function bords(ctx) {
  const l = [], h = creerHasard(2718);
  // Façades : une gargouille par maison, au bord du toit, du côté de la rue
  for (const m of ctx.tunis?.maisons ?? []) {
    if (!m.facade || m.h < 2.6) continue; const s = Math.sin(m.a), c = Math.cos(m.a), u = (h() - 0.5) * m.l * 0.8, d = m.p / 2 + 0.36;
    l.push([m.x + u * c + s * d, SOL + m.h - 0.15, m.z - u * s + c * d, m.h - 0.15, 0.55 + h() * 0.45]);
  }
  // Galerie de la mosquée : un rideau d'eau devant les arcades
  for (let z = -27.4; z < 19.6; z += 0.62 + h() * 0.7) l.push([13.02 + h() * 0.05, 17.2, z, 5.1, 0.35 + h() * 0.5]);
  // Parasols de la place
  for (const [x, z] of [[23, -22], [30, -23.4], [49.5, -5], [24, 4], [48.8, 6.6]]) for (let k = 0; k < 14; k++) { const a = (k + h() * 0.6) * 0.449; l.push([x + Math.sin(a) * 1.76, 14.3, z + Math.cos(a) * 1.76, 2.3, 0.25 + h() * 0.5]); }
  for (const b of GOUTTIERES) if (b.y > SOL + 1) l.push([b.x, b.y, b.z, b.y - SOL, b.debit]);
  return l;
}

export function creerPluie(ctx) {
  const h = creerHasard(911), quad = new THREE.PlaneGeometry(1, 1), depart = new Float32Array(N * 4), eclats = new Float32Array(ECLATS * 4);
  for (let i = 0; i < depart.length; i++) depart[i] = h(); for (let i = 0; i < eclats.length; i++) eclats[i] = h();
  const commun = { ...uClarte, ...dessinerToiles(), ...uMeteo, ...uVent, uLueur: { value: new THREE.Vector3() }, uT: { value: 0 }, uChute: { value: new THREE.Vector3() }, uVit: { value: new THREE.Vector3(0, -9, 0) }, uSol: { value: SOL } };

  const gouttes = lot(quad, N, /* glsl */`
    attribute vec4 graine; uniform vec3 uChute, uVit; varying vec2 vP; varying float vA; ${COUVERT}
    void main() {
      vec3 B = vec3(${BOITE.toFixed(1)}, ${HAUT.toFixed(1)}, ${BOITE.toFixed(1)}), c = cameraPosition + vec3(0.0, 2.5, 0.0), p = graine.xyz * B + uChute * (0.85 + 0.3 * graine.w * vec3(0.0, 1.0, 0.0));
      p = c + mod(p - c, B) - B * 0.5; vec3 v = normalize(uVit), o = p - cameraPosition; float d = length(o); vec3 s = normalize(cross(v, o));
      float l = 0.34 + 0.42 * graine.w; vP = position.xy * 2.0; p += v * position.y * l + s * position.x * (0.004 + 0.0011 * d);
      vA = (0.16 + 0.20 * graine.w) * smoothstep(0.7, 2.4, d) * (1.0 - smoothstep(9.0, 12.0, d)); if (dot(o, vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)) > 0.5) vA = 0.0; /* derrière l’œil */ if (vA > 0.001) vA *= ouvert(p);
      gl_Position = vA < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`, /* glsl */`uniform vec3 uLueur; varying vec2 vP; varying float vA;
    void main() { float a = (1.0 - vP.x * vP.x) * smoothstep(1.0, 0.2, abs(vP.y)); gl_FragColor = vec4(uLueur * 1.25, a * vA); }`, commun, 'gouttes de pluie', 60);
  gouttes.geometry.setAttribute('graine', new THREE.InstancedBufferAttribute(depart, 4));

  const sauts = lot(quad, ECLATS, /* glsl */`
    attribute vec4 graine; uniform float uSol; varying vec2 vP; varying vec2 vU; ${COUVERT}
    void main() {
      float v = uT * (1.9 + graine.w) + graine.z * 13.0, k = floor(v), u = v - k; vec2 q = fract(graine.xy + k * vec2(0.618, 0.414)) * ${LARGE.toFixed(1)};
      vec2 c = cameraPosition.xz; q = c + mod(q - c, ${LARGE.toFixed(1)}) - ${(LARGE / 2).toFixed(1)}; vec3 p = vec3(q.x, uSol + 0.02, q.y); vec3 vue = normalize(p - cameraPosition), s = normalize(vec3(-vue.z, 0.0, vue.x));
      float t = 0.022 + 0.034 * graine.w, a = step(graine.z, 0.15 + uMeteo.y); vP = vec2(position.x * 2.0, position.y + 0.5); vU = vec2(u, a * 0.34 * (1.0 - smoothstep(9.0, 13.0, length(q - c))));
      if (dot(p - cameraPosition, vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)) > 0.5) vU.y = 0.0; if (vU.y > 0.001) vU.y *= ouvert(p + vec3(0.0, 0.8, 0.0)); p += s * position.x * t * (0.7 + 1.5 * u) + vec3(0.0, vP.y * t * 1.25, 0.0);
      gl_Position = vU.y < 0.002 || u > 0.75 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`, /* glsl */`uniform vec3 uLueur; varying vec2 vP; varying vec2 vU;
    void main() { // une couronne : le bord monte, s'ouvre, retombe
      float u = vU.x / 0.75, h = 1.0 - (vP.x * vP.x) * 0.75, haut = sin(u * 3.0) * h; float a = smoothstep(0.35, 0.0, abs(vP.y - haut * 0.8)) * smoothstep(1.0, 0.8, abs(vP.x)) * (0.45 + 0.55 * step(0.0, sin(vP.x * 17.0)));
      gl_FragColor = vec4(uLueur * 1.35, a * vU.y * (1.0 - u)); }`, commun, 'éclaboussures', 61);
  sauts.geometry.setAttribute('graine', new THREE.InstancedBufferAttribute(eclats, 4));

  const B = bords(ctx), ou = new Float32Array(B.length * 4), chute = new Float32Array(B.length * 2); B.forEach((b, i) => { ou.set([b[0], b[1], b[2], b[3]], i * 4); chute[i * 2] = b[4]; chute[i * 2 + 1] = h() * 20; });
  const filets = lot(new THREE.PlaneGeometry(1, 1, 1, 12), B.length, /* glsl */`
    attribute vec4 lieu; attribute vec2 debit; uniform vec4 uVent; varying vec3 vP; varying vec2 vD; ${COUVERT}
    void main() {
      float k = 0.5 - position.y; vec3 p = vec3(lieu.x, lieu.y - k * lieu.w, lieu.z), o = p - cameraPosition; float d = length(o); vec3 s = normalize(vec3(-o.z, 0.0, o.x));
      p.xz += uVent.xy * uVent.w * 0.10 * k * k * lieu.w; p += s * position.x * (0.010 + 0.022 * k * k + 0.0009 * d + 0.018 * smoothstep(0.965, 1.0, k)) * (0.6 + debit.x);
      vP = vec3(position.x * 2.0, sqrt(k * lieu.w), debit.y); vD = vec2(uMeteo.w * debit.x, (1.0 - smoothstep(34.0, 48.0, d)) * smoothstep(1.2, 5.0, d));
      gl_Position = vD.x < 0.004 || vD.y < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`, /* glsl */`uniform vec3 uLueur; uniform float uT; varying vec3 vP; varying vec2 vD;
    void main() { // l'eau accélère en tombant : le motif se lit sur la racine de la hauteur
      float y = vP.y * 2.6 - uT * 5.6 + vP.z, n = 0.5 + 0.5 * sin(y * 2.1 + 1.6 * sin(y * 0.7 + vP.z)), m = fract(y * 0.5), flot = smoothstep(0.75, 0.15, vD.x);
      float filet = mix(0.55 + 0.45 * n, smoothstep(0.93, 1.0, 1.0 - abs(m - 0.5) * 1.9) * step(0.35, fract(floor(y * 0.5) * 0.618 + vP.z)), flot);
      gl_FragColor = vec4(uLueur * 1.4, filet * (1.0 - vP.x * vP.x) * vD.y * min(0.24, 0.09 + 0.3 * vD.x) * (1.0 - 0.55 * smoothstep(0.6, 2.2, vP.y))); }`, commun, 'filets des toits', 59);
  filets.geometry.setAttribute('lieu', new THREE.InstancedBufferAttribute(ou, 4)); filets.geometry.setAttribute('debit', new THREE.InstancedBufferAttribute(chute, 2));
  ctx.scene.add(gouttes, sauts, filets);

  let attente = 0;
  return {
    bords: B, objets: [gouttes, sauts, filets],
    maj(dt) {
      const m = uMeteo.uMeteo.value, p = m.y > 0.02; if (gouttes.visible !== p) gouttes.visible = sauts.visible = p; filets.visible = m.w > 0.01; if (!p && !filets.visible) return;
      const q = ctx.ciel.palette, c = commun.uLueur.value, i = q.hemi * 0.42, f = q.force * 0.03, w = uVent.uVent.value; c.set(q.cielH.x * i + q.lumiere.x * f, q.cielH.y * i + q.lumiere.y * f, q.cielH.z * i + q.lumiere.z * f);
      commun.uT.value = (commun.uT.value + dt) % 3600; const V = commun.uVit.value.set(w.x * w.w * 0.95, -9.2, w.y * w.w * 0.95), D = commun.uChute.value;
      D.x = (D.x + V.x * dt) % BOITE; D.z = (D.z + V.z * dt) % BOITE; D.y -= 9.2 * dt; if (D.y < -HAUT * 400) D.y = 0;
      gouttes.geometry.instanceCount = Math.ceil(N * Math.min(1, 0.12 + m.y * 0.9));
      if ((attente -= dt) > 0) return; attente = 0.12;
      const j = ctx.joueur.position; commun.uSol.value = ctx.collisions.sol(j.x, j.y, j.z);
    },
  };
}
