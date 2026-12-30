// Œil des gros plans : globe lisse, cornée qui dévie le regard vers un iris en creux, blanc terni,
// ombre des paupières, ligne humide et un seul reflet, là où la source la plus forte se mire vraiment.
import * as THREE from 'three';
import { CILS, EXPRESSIONS } from './donnees.js';
import { teinte } from './batisseur.js';
import { PLUS_FORTE } from './matiere.js';
import { PARAITRE, PARAITRE_PARS } from './peau.js';
import { bornerOmbres } from './matiere.js';
import { VISAGE, VISAGE_PARS, VISAGE_CLE, VISAGE_CIEL } from './lumiere_visage.js';

const IRIS = 0.45; // demi-angle de l'iris, vu du centre du globe

/** Hauteurs des bords de paupières au repos, en rayons d'œil au-dessus du centre. */
function ouverture(q, cote, repos) {
  const { c, r } = q.yeux[cote === 'G' ? 0 : 1], fermer = EXPRESSIONS.cligner, lire = (nom, i) => { const k = fermer.rangs.indexOf(i); return q.p[3 * i + 1] + (k < 0 ? 0 : fermer.d[3 * k + 1] * q.echelle * repos); };
  const milieu = (nom) => { const l = CILS[nom + cote].filter((i) => Math.abs(q.p[3 * i] - c[0]) < 0.005).map((i) => (lire(nom, i) - c[1]) / r); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
  return [milieu('haut'), milieu('bas')];
}

/** Les deux yeux en une géométrie. os : rangs { G, D, tete }. */
export function geometrieYeux(q, t, os) {
  const N = 40, T = [0, 0.1, 0.2, 0.3, 0.38, 0.43, 0.47, 0.52, 0.6, 0.75, 0.95, 1.2, 1.5, 1.8], p = [], n = [], i = [], si = [], sw = [], o = [], e = [], f = [];
  q.yeux.forEach(({ c, r }, k) => {
    const b = p.length / 3, [haut, bas] = ouverture(q, k ? 'D' : 'G', t.visage.paupieres || 0);
    for (const a of T) for (let j = 0; j < N; j++) {
      const u = (j / N) * Math.PI * 2, d = [Math.sin(a) * Math.cos(u), Math.sin(a) * Math.sin(u), Math.cos(a)], R = r * (0.985 + 0.055 * Math.max(0, 1 - (a / 0.52) ** 2));
      for (let w = 0; w < 3; w++) { p.push(c[w] + d[w] * R); n.push(d[w]); o.push((d[w] * R) / r); }
      si.push(k ? os.D : os.G, os.tete, 0, 0); sw.push(1, 0, 0, 0); e.push(haut, bas, k ? -1 : 1, t.visage.age || 0); f.push(...c, r);
    }
    for (let a = 0; a < T.length - 1; a++) for (let j = 0; j < N; j++) { const x = b + a * N + j, y = b + a * N + ((j + 1) % N); if (a) i.push(x, x + N, y); i.push(y, x + N, y + N); }
  });
  const g = new THREE.BufferGeometry(), F = (l, k) => new THREE.BufferAttribute(new Float32Array(l), k);
  g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(n, 3)); g.setAttribute('aOeil', F(o, 3)); g.setAttribute('aPaupiere', F(e, 4)); g.setAttribute('aCentre', F(f, 4));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(si), 4)); g.setAttribute('skinWeight', F(sw, 4)); g.setIndex(i);
  const I = teinte(t.iris); g.setAttribute('color', F(Array.from({ length: p.length }, (_, k) => I[k % 3]), 3));
  g.userData.triangles = i.length / 3;
  return g;
}

const SOMMET = /* glsl */`#include <skinning_vertex>
vOeil = aOeil; vPaupiere = aPaupiere;
#ifndef USE_SKINNING
mat4 bindMatrix = mat4(1.0), bindMatrixInverse = mat4(1.0), boneMatX = mat4(1.0), boneMatY = mat4(1.0);
#endif
mat3 tourne_ = mat3(modelViewMatrix) * mat3(bindMatrixInverse) * mat3(boneMatX); vec3 monde_ = (boneMatX * (bindMatrix * vec4(position, 1.0))).xyz; vRepere = tourne_ / max(length(tourne_[0]), 1e-6);
vec3 dansTete_ = transpose(mat3(boneMatY)) * (monde_ - (boneMatY * (bindMatrix * vec4(aCentre.xyz, 1.0))).xyz);
vTete = dansTete_ / (aCentre.w * dot(boneMatY[0].xyz, boneMatY[0].xyz));`;

const COULEUR = /* glsl */`
vec3 iris_ = vColor.rgb; float jour_ = 1.0, disque_ = 0.0; vec3 cornee_ = normal;
{
  vec3 o = vOeil, v = normalize(transpose(vRepere) * vViewPosition); // regard dans le repère de l'œil : z vers l'avant
  float bord = ${Math.sin(IRIS).toFixed(4)}, fond = ${(Math.cos(IRIS) - 0.02).toFixed(4)};
  // La cornée courbe la ligne de visée jusqu'au plan de l'iris, un peu en retrait
  vec3 n = normalize(o - vec3(0.0, 0.0, 0.4)), d = refract(-v, n, 0.75); float s = min((fond - o.z) / min(d.z, -0.05), 0.5);
  vec2 g = (o.xy + d.xy * max(s, 0.0)) / bord; float l = length(g), a = atan(g.y, g.x), dehors = length(o.xy) / bord;
  float px = fwidth(dehors) + 0.02;
  // Fibres : deux trames d'angles brouillées, collerette plus claire autour de la pupille, anneau sombre au bord
  float f1 = sin(a * 34.0 + 3.0 * sin(a * 7.0 + l * 4.0)) * 0.5 + 0.5, f2 = sin(a * 71.0 - 5.0 * sin(a * 5.0 - l * 6.0) + l * 9.0) * 0.5 + 0.5, fibre = mix(f1, f2, 0.5);
  float collerette = exp(-pow((l - 0.5 - 0.03 * sin(a * 9.0)) / 0.12, 2.0));
  vec3 iris = vColor.rgb * (0.7 + 1.0 * fibre * smoothstep(0.3, 0.6, l) + 0.55 * collerette) * vec3(1.0, 0.95, 0.9);
  iris *= 1.0 - 0.78 * smoothstep(0.7, 1.0, l); float pupille = (1.0 - smoothstep(0.29, 0.35, l)); iris = mix(iris, vec3(0.0015), pupille);
  // Blanc : jamais blanc ; plus rouge vers les coins, des vaisseaux fins, plus jaune avec l'âge
  float coin = abs(o.x), nez = -o.x * vPaupiere.z, age = vPaupiere.w;
  float vaisseau = smoothstep(0.93, 1.0, sin(o.y * 46.0 + 5.0 * sin(o.x * 9.0 + o.y * 5.0) + 2.0 * sin(o.x * 27.0))) * smoothstep(0.5, 0.95, coin);
  vec3 blanc = mix(vec3(0.43, 0.37, 0.32), vec3(0.39, 0.32, 0.235), age * 0.7); blanc = mix(blanc, vec3(0.36, 0.12, 0.085), smoothstep(0.62, 1.0, coin) * 0.45 + vaisseau * (0.28 + 0.2 * age)); blanc = mix(blanc, vec3(0.4, 0.12, 0.09), smoothstep(0.78, 0.9, nez) * 0.7);
  disque_ = 1.0 - smoothstep(1.0 - 0.09, 1.0 + 0.05 + px, dehors);
  blanc *= 1.0 - 0.45 * exp(-pow((dehors - 1.03) / 0.1, 2.0)); // le bord de l'iris se fond dans le blanc
  diffuseColor.rgb = mix(blanc, iris, disque_);
  // Ombre des paupières et des cils, qui suit l'arc de l'ouverture
  float x = vTete.x, arc = 1.0 - x * x * 0.9, haut = vPaupiere.x * arc + 0.02 - 0.16 * x * x, bas = vPaupiere.y * (1.0 - 0.55 * x * x);
  jour_ = mix(0.1, 1.0, smoothstep(-0.02, 0.36, haut - vTete.y)) * mix(0.42, 1.0, smoothstep(-0.02, 0.16, vTete.y - bas)) * mix(1.0, 0.45, smoothstep(0.6, 0.95, abs(x)));
  cornee_ = normalize(vRepere * n); iris_ = vec3(exp(-pow((vTete.y - bas - 0.035) / 0.03, 2.0)), l, dot(o.xy, o.xy));
}`;

const REFLET = /* glsl */`{${PLUS_FORTE}
  if (visage.w > 0.0 && clCiel < 0.5) vers = (viewMatrix * vec4(visage.xyz, 1.0)).xyz + vViewPosition; // à l'ombre, l'œil mire la source du visage
  vec3 l = normalize(vers), v = normalize(vViewPosition), lo = transpose(vRepere) * l;
  reflectedLight.directDiffuse *= jour_; reflectedLight.indirectDiffuse *= jour_ * (1.0 + 0.8 * disque_);
  // La lumière entrée d'un côté de la cornée rallume l'iris du côté opposé
  reflectedLight.directDiffuse *= 1.0 + disque_ * clamp(-dot(vOeil.xy, lo.xy) * 2.2, -0.35, 1.3);
  vec3 r = reflect(-v, cornee_); float c = dot(r, l), eclat = smoothstep(0.984, 0.993, c) * (1.0 - smoothstep(0.55, 0.66, length(vOeil.xy)));
  float ligne = iris_.x * pow(saturate(dot(reflect(-v, normalize(cornee_ + vec3(0.0, 0.45, 0.0))), l) * 0.5 + 0.5), 5.0);
  float voile = 0.02 + 0.3 * pow(1.0 - saturate(dot(cornee_, v)), 5.0);
  reflectedLight.directSpecular = min(recue * mix(1.0, jour_, 0.4), vec3(60.0)) * (eclat * 1.1 + ligne * 0.1);
  reflectedLight.indirectSpecular = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(0.004)) * voile * 0.6;
}`;

export function matiereOeil(paraitre) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0 });
  m.name = 'oeil-gros-plan'; m.customProgramCacheKey = () => 'oeil-gros-plan';
  m.onBeforeCompile = (s) => {
    bornerOmbres(s); s.uniforms.paraitre = paraitre; s.uniforms.visage = VISAGE;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOeil; attribute vec4 aPaupiere; attribute vec4 aCentre; varying vec3 vOeil; varying vec3 vTete; varying vec4 vPaupiere; varying mat3 vRepere;').replace('#include <skinning_vertex>', SOMMET);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil; varying vec3 vTete; varying vec4 vPaupiere; varying mat3 vRepere;' + PARAITRE_PARS + VISAGE_PARS).replace('#include <clipping_planes_fragment>', PARAITRE)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + COULEUR)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + VISAGE_CIEL + VISAGE_CLE + REFLET);
  };
  return m;
}
