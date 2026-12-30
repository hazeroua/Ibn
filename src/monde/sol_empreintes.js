/**
 * Traces de pas du héros et de sa monture : elles se marquent dans le sable, la boue et la terre meuble, puis s'effacent.
 * Un anneau de 320 empreintes ; chacune est un petit pan posé sur le sol, creusé par la lumière du moment.
 *
 *   creerEmpreintes({ hauteur, molle, evenements, astre })   molle(x, z) : 0 (pierre) à 1 (sable, boue)
 */
import * as THREE from 'three';

const N = 320, DUREE = 150; // secondes dans le sable ; moins dans la poussière

export function creerEmpreintes({ hauteur, molle, evenements, astre, ctx }) {
  // Pan de 3 × 4 mailles : il épouse le creux où l'on marche
  const g = new THREE.PlaneGeometry(1, 1, 2, 3).rotateX(-Math.PI / 2), V = g.attributes.position.count;
  const pos = new Float32Array(N * V * 3), uv = new Float32Array(N * V * 2), vie = new Float32Array(N * V * 4), idx = new Uint16Array(N * g.index.count); // vie : naissance, force, sabot, angle
  for (let i = 0; i < N; i++) { for (let k = 0; k < V; k++) { uv[(i * V + k) * 2] = g.attributes.uv.getX(k); uv[(i * V + k) * 2 + 1] = g.attributes.uv.getY(k); vie[(i * V + k) * 4] = -1e4; } for (let k = 0; k < g.index.count; k++) idx[i * g.index.count + k] = g.index.getX(g.index.count - 1 - k) + i * V; } // sens inversé : le pan est retourné par le repère du marcheur
  const G = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), aV = new THREE.BufferAttribute(vie, 4).setUsage(THREE.DynamicDrawUsage);
  G.setAttribute('position', aP); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * V * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aVie', aV); G.setIndex(new THREE.BufferAttribute(idx, 1));
  const uTemps = { value: 0 }, m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = uTemps; s.uniforms.uAstre = { value: astre };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aVie; varying vec4 vVie; varying vec2 vPas;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVie = aVie; vPas = uv * 2.0 - 1.0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTemps; uniform vec3 uAstre; varying vec4 vVie; varying vec2 vPas;
/** Creux de l'empreinte : semelle de babouche, ou fer en arc. */
float creux(vec2 p) {
  if (vVie.z > 0.5) { float r = length(p * vec2(1.0, 0.92)), a = smoothstep(0.80, 0.66, r), fourchette = smoothstep(0.16, 0.30, abs(p.x) + 0.35 * (p.y + 0.5)); return a * mix(0.45, 1.0, max(smoothstep(0.42, 0.56, r), 0.0)) * mix(1.0, fourchette, step(p.y, -0.1)); }
  float l = mix(0.50, 0.66, smoothstep(-0.9, 0.4, p.y)) - 0.16 * smoothstep(0.1, -0.35, p.y) * smoothstep(-0.75, -0.35, p.y); vec2 q = vec2(p.x / l, p.y / 0.86); return smoothstep(1.0, 0.76, length(vec2(q.x, sign(q.y) * pow(abs(q.y), 1.6)))) * (0.75 + 0.25 * smoothstep(-0.1, 0.5, abs(p.y + 0.1)));
}`).replace('#include <color_fragment>', `{
  float age = uTemps - vVie.x, f = vVie.y * (1.0 - smoothstep(0.35, 1.0, age / (${DUREE.toFixed(1)} * (0.35 + 0.65 * vVie.y)))); float e = 0.09, h = creux(vPas), hx = creux(vPas + vec2(e, 0.0)) - creux(vPas - vec2(e, 0.0)), hy = creux(vPas + vec2(0.0, e)) - creux(vPas - vec2(0.0, e));
  float c = cos(vVie.w), s_ = sin(vVie.w); vec2 a = vec2(uAstre.x * c - uAstre.z * s_, -(uAstre.x * s_ + uAstre.z * c)); // l'astre dans le repère du pied
  float jour = dot(vec2(hx, hy), a); // le bord tourné vers l'astre reste dans l'ombre, l'autre accroche la lumière
  float ombre = clamp(0.40 * h + 0.75 * max(-jour, 0.0), 0.0, 0.8) * f, clair = clamp(0.55 * max(jour, 0.0), 0.0, 0.5) * f; diffuseColor = vec4(mix(vec3(0.05, 0.035, 0.02), vec3(0.62, 0.50, 0.34), clair / max(ombre + clair, 1e-3)), ombre + clair); if (diffuseColor.a < 0.01) discard;
}`);
  };
  m.customProgramCacheKey = () => 'sol-empreintes';
  const o = new THREE.Mesh(G, m); o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = 4; o.name = 'empreintes'; o.visible = false;

  let n = 0, cote = 1;
  function marquer(x, z, a, l, L, force, sabot) {
    const c = Math.cos(a), s = Math.sin(a), d = n * V; n = (n + 1) % N;
    for (let k = 0; k < V; k++) { const u = g.attributes.position.getX(k) * l, v = -g.attributes.position.getZ(k) * L, X = x + u * c + v * s, Z = z - u * s + v * c, q = d + k; pos[q * 3] = X; pos[q * 3 + 1] = hauteur(X, Z) + 0.006; pos[q * 3 + 2] = Z; vie[q * 4] = uTemps.value; vie[q * 4 + 1] = force; vie[q * 4 + 2] = sabot; vie[q * 4 + 3] = a; }
    aP.addUpdateRange(d * 3, V * 3); aV.addUpdateRange(d * 4, V * 4); aP.needsUpdate = aV.needsUpdate = true; o.visible = true;
  }
  /** Repère : a = 0 regarde vers +z ; la droite du marcheur est −x. */
  evenements.on('pas', (e) => { if (e.construit || e.eau) return; const a = ctx.joueur?.angle ?? 0; cote = -cote; const x = e.x + Math.cos(a) * 0.1 * cote, z = e.z - Math.sin(a) * 0.1 * cote, f = molle(x, z); if (f > 0.12) marquer(x, z, a + 0.09 * cote, 0.13, 0.29, Math.min(1, 0.28 + f * (0.7 + 0.06 * (e.vitesse ?? 1))), 0); });
  let rang = 0;
  evenements.on('sabot', (e) => { if (e.eau) return; const a = ctx.cheval?.angle ?? 0, nb = (e.vitesse ?? 0) > 6 ? 4 : 2; for (let i = 0; i < nb; i++) { rang++; const c = rang & 1 ? 0.15 : -0.15, av = (nb === 4 ? 0.9 - i * 0.62 : i ? -0.62 : 0.55) + 0.12 * Math.sin(rang * 2.4), x = e.x + Math.cos(a) * c + Math.sin(a) * av, z = e.z - Math.sin(a) * c + Math.cos(a) * av, f = molle(x, z); if (f > 0.06 && Math.abs(hauteur(x, z) - e.y) < 0.5) marquer(x, z, a, 0.165, 0.18, Math.min(1, 0.32 + f), 1); } });
  return { objet: o, maj(t) { uTemps.value = t; } };
}
