// Ce qu'une personne a sur elle, lu par le nuanceur sans matériau à part : l'échelle d'un os sans chair, « mesure », dit
// combien elle est assise (x), mouillée (y) et empoussiérée (z), chacun de 0 à 1. Les bêtes n'ont pas cet os : elles lisent zéro.
import { NOMS_OS } from './squelette.js';

export const MESURE_PARS = 'attribute vec3 aAssisP; attribute vec4 aAssisN;';
/** À poser dans main() : déclare mes_. */
export const MESURE_SOMMET = /* glsl */`
vec3 mes_ = vec3(0.0);
#ifdef USE_SKINNING
{ mat4 a_ = getBoneMatrix(0.0), b_ = getBoneMatrix(${NOMS_OS.indexOf('mesure')}.0); mes_ = clamp(vec3(length(b_[0].xyz) / max(length(a_[0].xyz), 1e-5), length(b_[1].xyz) / max(length(a_[1].xyz), 1e-5), length(b_[2].xyz) / max(length(a_[2].xyz), 1e-5)) - 1.0, 0.0, 1.0); }
#endif
`; // la ligne vide compte : ce qui suit ne doit pas se coller à #endif
export const MESURE_NORMALE = 'objectNormal = normalize(objectNormal + aAssisN.xyz * 2.0 * mes_.x);';
export const MESURE_PLACE = 'transformed += aAssisP * mes_.x;';
