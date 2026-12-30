/**
 * Ce que le temps qu'il fait change dans les matières : une seule valeur, lue par le sol, les murs, l'eau et la pluie.
 *   uMeteo : x surfaces mouillées (0 à 1) · y pluie qui tombe (0 à 1) · z flaques (0 à 1) · w eau qui coule des toits (0 à 1)
 * Aucune dépendance au jeu : les nuanceurs du socle peuvent l'importer sans boucle.
 */
import * as THREE from 'three';

/** Vecteur que Three.js ne clone pas : la même valeur pour tous les matériaux. */
class V4Partage extends THREE.Vector4 { clone() { return this; } }

export const uMeteo = { uMeteo: { value: new V4Partage(0, 0, 0, 0) } };

/** Ronds de gouttes dans une nappe d'eau : pente (x, z) à ajouter aux rides. */
export const GLSL_GOUTTES = /* glsl */`
uniform vec4 uMeteo;
vec2 rondsDePluie(vec2 p, float t) {
  vec2 s = vec2(0.0); if (uMeteo.y < 0.02) return s;
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (k == 0 ? 3.1 : 4.7) + float(k) * 7.3, i = floor(q), f = q - i; vec3 h = fract(sin(vec3(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)), dot(i, vec2(419.2, 371.9)))) * 43758.5);
    float v = t * (1.1 + h.z * 0.7) + h.x * 9.0, n = floor(v), u = v - n; vec2 c = 0.3 + 0.4 * fract(h.xy + n * vec2(0.37, 0.61)); if (fract(h.z * 7.0 + n * 0.29) > uMeteo.y * 1.1) continue;
    vec2 d = f - c; float r = length(d), o = (r - u * 0.42) * 26.0; s += d / max(r, 0.02) * sin(o) * exp(-o * o * 0.10) * (1.0 - u) * 0.34;
  }
  return s;
}`;
