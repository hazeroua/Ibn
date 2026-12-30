/** Couleurs et matière du sol : palette par biome (CPU) et détail de près (shader). */
import * as THREE from 'three';
import { bruit, fbm, lisse, borner } from './hasard.js';
import {
  interieur, distanceLac, distanceSebkha, poidsDunes, poidsMassifs, profilDjebel, poidsOliviers,
} from './relief.js';
import { textureBruit } from './textures.js';
import { uniformesMatieres } from './matieres.js';
import { SOL_PARS, SOL_COULEUR, SOL_NORMALE } from './sol_nuanceur.js';

const rvb = (hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const T = {
  paille: rvb(0xb09a6e), herbe: rvb(0x858356), ocre: rvb(0xa98661), terre: rvb(0x946a4a), labour: rvb(0x8c6446),
  prairie: rvb(0x6f7748), maquis: rvb(0x5d6640), plage: rvb(0xcfbd98), dune: rvb(0xcfa36c), duneClaire: rvb(0xdcb98a),
  sel: rvb(0xe6dfd6), selRose: rvb(0xd9c6ba), rocheClaire: rvb(0xb8a68c),
  ville: rvb(0xa58a66), vase: rvb(0x817a58), fond: rvb(0xb09c70),
};
const c = [0, 0, 0];
const vers = (t, k) => { c[0] += (t[0] - c[0]) * k; c[1] += (t[1] - c[1]) * k; c[2] += (t[2] - c[2]) * k; };

/**
 * Écrit la couleur (sRGB 0..255) et les poids de matière d'un point.
 * poids : [-, dune, sebkha, part rocheuse]. La roche elle-même est peinte par pixel, d'après la
 * pente vraie : aucune couleur ne suit les triangles.
 */
export function teinterSol(x, z, h, pente, couleur, poids, k) {
  const n1 = fbm(x / 210 + 5, z / 210, 2), n2 = bruit(x / 47, z / 47 + 90), n3 = bruit(x / 13 + 8, z / 13);
  c[0] = T.paille[0]; c[1] = T.paille[1]; c[2] = T.paille[2];
  vers(T.herbe, lisse(-0.1, 0.45, n1 + n2 * 0.35) * 0.8);
  vers(T.ocre, lisse(0.05, 0.6, -n1 + n2 * 0.3) * 0.75);

  const ol = poidsOliviers(x, z);
  if (ol > 0) { vers(T.labour, ol * 0.3); vers(T.prairie, ol * lisse(0.05, 0.4, n2 + n3 * 0.4) * 0.35); }

  const it = interieur(x, z), lac = distanceLac(x, z);
  const cote = Math.max(lisse(420, 120, it), lisse(170, 50, lac));
  if (cote > 0) {
    vers(T.prairie, cote * (0.5 + 0.35 * n2));
    vers(T.maquis, cote * lisse(0.05, 0.5, n1 + n3 * 0.4) * 0.7);
  }

  const mas = Math.max(lisse(0.02, 0.35, profilDjebel(x, z)), lisse(0.04, 0.3, poidsMassifs(x, z)));
  let roche = 0.35 + 0.65 * mas;
  if (mas > 0) {
    vers(T.maquis, mas * lisse(150, 30, h + n2 * 40) * 0.6);
    vers(T.rocheClaire, mas * lisse(60, 190, h + n2 * 45) * 0.8);
  }

  const du = poidsDunes(x, z);
  if (du > 0) {
    vers(T.dune, du);
    vers(T.duneClaire, du * lisse(8, 32, h) * 0.75);
    vers(T.ocre, du * lisse(0.3, 0.6, pente) * 0.3);
    roche *= 1 - du;
  }

  const os = Math.hypot(x - 1180, z - 1280);
  if (os < 125) { vers(T.vase, lisse(125 + n2 * 20, 55, os) * 0.55); vers(T.prairie, lisse(100 + n2 * 30, 22, os) * 0.8); }

  if (it < 90) { vers(T.plage, lisse(75 + n2 * 22, 24, it)); vers(T.fond, lisse(0, -30, it) * 0.7); }
  if (lac < 26) { vers(T.vase, lisse(26 + n2 * 9, 6, lac) * 0.75); vers(T.plage, lisse(9, 2, lac) * 0.6); }

  const ds = distanceSebkha(x, z);
  let sel = 0;
  if (ds < 1.6) {
    vers(T.vase, lisse(1.45, 1.08, ds + n3 * 0.05) * 0.55);
    sel = lisse(1.08, 0.98, ds + n3 * 0.02);
    vers(T.selRose, sel);
    vers(T.sel, sel * lisse(-0.35, 0.35, n1 * 0.8 + n2));
  }
  const dv = Math.sqrt(x * x + z * z);
  if (dv < 330) vers(T.ville, lisse(300 + n2 * 28, 205, dv) * 0.9);

  const l = 1 + n3 * 0.045;
  for (let i = 0; i < 3; i++) couleur[k + i] = borner(c[i] * l, 0, 1) * 255;
  couleur[k + 3] = 255;
  poids[k + 1] = du * 255;
  poids[k + 2] = sel * 255;
  poids[k + 3] = borner(roche, 0, 1) * 255;
}

/**
 * Matériau du sol : terre, cailloux et roche photographiés (matieres.js), teintés par biome ; pistes à ornières, rides
 * de sable, sel craquelé, pied des remparts. `relief` : texture du monde jouable (normale x et z, distance à la piste,
 * creux), lue par pixel : la lumière ne dépend ni des triangles ni du niveau de détail.
 */
export function creerMateriauSol(relief, [usage, trace]) {
  const m = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }); // le sol de la ville passe devant
  const uniformes = { ...uniformesMatieres, uBruit: { value: textureBruit() }, uRelief: { value: relief }, uUsage: { value: usage }, uTrace: { value: trace } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 couleur; attribute vec4 matiere;
        varying vec3 vSolCouleur; varying vec4 vMatiere; varying vec3 vMonde; varying vec3 vNMonde;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSolCouleur = couleur.rgb * couleur.rgb * (couleur.rgb * 0.305306 + 0.682171) + couleur.rgb * 0.012522878;
        vMatiere = matiere; vMonde = position; vNMonde = normal;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + SOL_PARS)
      .replace('#include <color_fragment>', SOL_COULEUR)
      .replace('#include <normal_fragment_begin>', SOL_NORMALE);
  };
  return m;
}
