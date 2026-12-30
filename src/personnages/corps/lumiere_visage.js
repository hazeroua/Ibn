// Lumière des visages dans les conversations. Le jour, au fond d'une boutique ou devant une porte claire, celui qui parle reçoit
// de côté une source douce, comme celle de la rue ou de la cour. Ce n'est pas une lampe Three.js : une de plus referait tous les
// programmes. Elle ne touche que les corps, à l'ombre, à moins de quatre mètres ; en plein soleil et la nuit, elle ne fait rien.
import * as THREE from 'three';
import { uClarte } from '../../coeur/brume.js';

/** Place de la source (monde), puis sa force ; 0 : éteinte ; -1 : ni source ni remplissage, pour comparer avec avant. */
export const VISAGE = { value: new THREE.Vector4(0, 0, 0, 0) };
export const FORCE = 0.8;
export const VISAGE_PARS = '\nuniform vec4 visage;\n';

/** Après les lumières. Un côté clair, l'autre qui se perd : le visage garde son modelé. */
export const VISAGE_CLE = /* glsl */`
if (visage.w > 0.0 && uClOrigine.w > 0.5) {
  vec3 lv_ = (viewMatrix * vec4(visage.xyz, 1.0)).xyz + vViewPosition; float dv_ = dot(lv_, lv_), kv_ = max(0.0, (dot(normal, lv_) / sqrt(dv_) + 0.3) / 1.3);
  reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * vec3(1.0, 0.90, 0.76) * (visage.w * kv_ * kv_ * min(1.3, 3.6 / (dv_ + 0.2)) * (1.0 - smoothstep(7.0, 16.0, dv_)) * (1.0 - smoothstep(0.3, 0.75, clCiel)));
}`;
/** Les gros plans (peau, yeux, brins) reçoivent aussi, le jour, ce que l'air et le sol donnent au corps : sans cela, la tunique est claire et le visage noir. */
export const VISAGE_CIEL = /* glsl */`
#if NUM_HEMI_LIGHTS > 0
if (uClOrigine.w > 0.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * RECIPROCAL_PI * uClPlein * ((0.6 + 0.4 * clCiel) * (1.0 - clamp(uClEchelle.w, 0.0, 1.0)) * step(0.0, visage.w));
#endif`;

const droite = new THREE.Vector3(), avant = new THREE.Vector3(); let sens = 0, plan = null;
/** p : les yeux de celui qu'on filme ; cle : change à chaque plan, pour que la source ne passe jamais d'un côté à l'autre pendant qu'il parle. */
export function eclairerVisage(p, camera, cle) {
  camera.getWorldDirection(avant); avant.y = 0; avant.normalize(); droite.set(-avant.z, 0, avant.x);
  if (plan !== cle || !sens) { plan = cle; sens = droite.dot(uClarte.uClCle.value) < 0 ? -1 : 1; } // du côté d'où vient le jour
  VISAGE.value.set(p.x + droite.x * 1.5 * sens - avant.x * 0.9, p.y + 0.6, p.z + droite.z * 1.5 * sens - avant.z * 0.9, FORCE * (1 - Math.min(1, uClarte.uClEchelle.value.w)));
}
export function eteindreVisage() { VISAGE.value.w = 0; plan = null; sens = 0; }
