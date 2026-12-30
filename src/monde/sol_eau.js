/**
 * Reflets de l'eau au sol : le ciel du moment, les murs d'en face et les lampes allumées les plus proches.
 *
 * Le rayon réfléchi avance dans la carte des distances aux murs : s'il bute sur une façade assez haute, on y voit le mur,
 * sinon le ciel. Les lampes sont prises une à une : chacune fait sa traînée tremblée dans la flaque.
 */
import * as THREE from 'three';
import { nuit } from './batiments/chantier.js';
import { uMeteo, GLSL_GOUTTES } from '../vivant/uniformes.js';

const N = 6, v3 = () => new THREE.Vector3();
export const uniformesEau = {
  ...uMeteo,
  uEauLampes: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -99, 0, 0)) }, uEauTemps: { value: 0 }, uEauMur: { value: v3() },
  uEauZenith: { value: v3() }, uEauMilieu: { value: v3() }, uEauHorizon: { value: v3() }, uEauSoleil: { value: v3() }, uEauAstre: { value: new THREE.Vector3(0, 1, 0) },
};

/** Partie commune : rides et ciel. Sert aussi à la campagne, qui n'a pas de murs. */
export const GLSL_EAU_CIEL = GLSL_GOUTTES + /* glsl */`
uniform vec4 uEauLampes[${N}]; uniform float uEauTemps; uniform vec3 uEauMur, uEauZenith, uEauMilieu, uEauHorizon, uEauSoleil, uEauAstre;
vec2 solRide(vec2 p) { float t = uEauTemps; return rondsDePluie(p, t) + 0.016 * vec2(sin(p.x * 21.0 + p.y * 9.0 + t * 1.7) + sin(p.y * 33.0 - p.x * 7.0 - t * 2.3), sin(p.y * 24.0 - p.x * 11.0 + t * 1.9) + sin(p.x * 37.0 + p.y * 5.0 + t * 2.7)); }
vec3 solCiel(vec3 r) { float y = max(r.y, 0.0), c = max(dot(r, uEauAstre), 0.0); vec3 k = mix(uEauHorizon, uEauMilieu, smoothstep(0.0, 0.26, pow(y, 0.8))); k = mix(k, uEauZenith, smoothstep(0.10, 0.85, y)); return k + uEauSoleil * (0.25 * pow(c, 24.0) + 1.6 * pow(c, 420.0)); }
vec3 solLampes(vec3 p, vec3 r) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${N}; i++) { vec4 l = uEauLampes[i]; if (l.w <= 0.0) continue; vec3 d = l.xyz - p; float a = dot(d, r); if (a <= 0.0) continue; vec3 e = d - r * a; float q = dot(e.xz, e.xz) * 9.0 + e.y * e.y * 1.6; s += vec3(1.0, 0.58, 0.24) * l.w * (exp(-q) + 0.30 * exp(-q * 0.05)); }
  return s;
}`;
/** En ville : les façades bouchent une partie du ciel. Demande `lireCarte` ; m : distance au mur sous le point. */
export const GLSL_EAU = GLSL_EAU_CIEL + /* glsl */`
vec3 solMiroir(vec3 p, vec3 r, float m) {
  float l = max(length(r.xz), 1e-3), t = 0.0, d = 9.0; vec2 s = r.xz / l;
  for (int i = 0; i < 12; i++) { d = lireCarte(p.xz + s * t).r * 3.5 - 0.5; if (d < 0.1) break; t += max(d * 0.9, 0.12); }
  vec3 c = solCiel(r); float y = p.y + t * r.y / l - 12.0; float q = d < 0.4 ? 1.0 : smoothstep(7.5, 2.5, y); /* rayon bas arrêté en route : il aurait fini sur un mur */ if (q > 0.01) { vec3 ouvert = c; float h = 4.4 + 2.4 * fract(sin(dot(floor((p.xz + s * t) / 6.0), vec2(12.9, 78.2))) * 43758.5); vec2 w = p.xz + s * t; float tache = textureLod(matReliefs, vec3((w.x + w.y) * 0.21, y * 0.24, 0.0), 2.0).a; c = mix(uEauMur * (0.22 + 0.11 * y) * (0.35 + 1.1 * tache) * (0.8 + 0.4 * fract(h * 3.7)), c, smoothstep(h - 0.35, h + 0.35, y)); c = mix(ouvert, c, q); }
  c = mix(c, dot(c, vec3(0.30, 0.55, 0.15)) * vec3(1.06, 1.0, 0.84), 0.55); // eau de rue : un film gras salit le bleu du ciel
  return c + solLampes(p, r);
}`;

/** Suit le ciel et choisit les lampes voisines, trois fois par seconde. */
export function creerRefletsVille(ctx, lampes) {
  const u = uniformesEau, poids = new Float32Array(N); const devant = v3(); let attente = 0, instant = performance.now();
  return {
    maj() {
      const t = performance.now(), dt = Math.min(0.1, (t - instant) / 1000); instant = t; u.uEauTemps.value = (u.uEauTemps.value + dt) % 1000; if ((attente -= dt) > 0) return; attente = 0.3;
      const c = ctx.ciel, p = c?.palette; if (!p) return;
      const voile = 1 - 0.5 * Math.min(1, Math.max(0, p.nappe - 0.4) / 3); /* dans la brume, une flaque ne voit pas si loin : elle reste plus sombre que le ciel */ u.uEauZenith.value.copy(p.zenith).multiplyScalar(voile); u.uEauMilieu.value.copy(p.milieu).multiplyScalar(voile); u.uEauHorizon.value.copy(p.horizon).multiplyScalar(voile); u.uEauSoleil.value.copy(p.lumiere).multiplyScalar(Math.min(p.force, 5)); u.uEauAstre.value.copy(c.directionLumiere);
      const f = p.force * 0.012, h = p.hemi * 0.13; u.uEauMur.value.set(p.lumiere.x * f + p.cielH.x * h, (p.lumiere.y * f + p.cielH.y * h) * 0.86, (p.lumiere.z * f + p.cielH.z * h) * 0.66);
      const n = nuit(ctx.temps?.heure ?? 12), o = ctx.camera.position, L = u.uEauLampes.value; for (let i = 0; i < N; i++) { L[i].w = 0; poids[i] = 0; } if (n <= 0.02) return; ctx.camera.getWorldDirection(devant);
      for (let i = 0; i < lampes.length; i++) {
        const l = lampes[i], d = (l.x - o.x) ** 2 + (l.z - o.z) ** 2; if (d > 1600 || (l.x - o.x) * devant.x + (l.z - o.z) * devant.z < 1) continue; const w = l.force / (6 + d); // derrière l'œil, une lampe ne se reflète pas
         let k = N; while (k > 0 && poids[k - 1] < w) k--; if (k >= N) continue;
        for (let j = N - 1; j > k; j--) { poids[j] = poids[j - 1]; L[j].copy(L[j - 1]); } poids[k] = w; L[k].set(l.x, l.y, l.z, Math.min(3.2, 0.9 + l.force * 0.8) * n);
      }
    },
  };
}
