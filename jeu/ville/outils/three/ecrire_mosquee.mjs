/**
 * Écrit jeu/ambiance/mosquee.gdshaderinc à partir du nuanceur de Three.js (src/monde/batiments/mosquee_matieres.js) :
 * node jeu/ville/outils/three/ecrire_mosquee.mjs, seulement si ce dernier change. On copie, on ne réécrit pas.
 */
import { readFileSync, writeFileSync } from 'node:fs'; import { RACINE } from './monter.mjs';
const { SALLE, PREMIER_RANG, PAS_RANG } = await import('../../../../src/monde/batiments/mosquee_plan.js'), { lesUniformes } = await import('../../../../src/monde/batiments/mosquee_matieres.js');
const s = readFileSync(RACINE + '/src/monde/batiments/mosquee_matieres.js', 'utf8'), a = s.indexOf('`', s.indexOf('const FRAGMENT_PARS')) + 1, u = lesUniformes();
const valeurs = { SALLE, PREMIER_RANG, PAS_RANG }, calcul = (e) => new Function(...Object.keys(valeurs), 'return ' + e)(...Object.values(valeurs));
let f = s.slice(a, s.indexOf('`;', a)); f = f.slice(f.indexOf('float mqH(')).replace(/\$\{([^}]+)\}/g, (_, e) => calcul(e)).replace(/#ifdef (\w+)/g, '#if defined($1)');
f = f.replace('vec3 mqMatiere(vec3 teinte) {', 'vec3 mqMatiere(vec3 teinte, out vec3 mqDelta, out float mqRug, out float mqAo, out float mqPoli) {\n  mqPoli = 0.0;');
const table = (nom, l) => `const vec4 ${nom}[${l.length}] = {\n${l.map((v) => `\tvec4(${[v.x, v.y, v.z, v.w].map((n) => n.toFixed(5)).join(', ')})`).join(',\n')}\n};\n`;
writeFileSync(RACINE + '/jeu/ambiance/mosquee.gdshaderinc', `// Écrit par ville/outils/three/ecrire_mosquee.mjs à partir de la version Three.js : ne pas corriger à la main.
// Marbres antiques, chaux, jonc, bois peint, stuc : usure, salpêtre, suie des lampes, nattes râpées sous les genoux.
uniform sampler2DArray mqCouleurs : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mqReliefs : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mqSculpt : filter_linear_mipmap, repeat_enable;
uniform sampler2D mqSuie : filter_linear, repeat_disable;
uniform sampler2D mqNuage_ : filter_linear_mipmap, repeat_enable;
const float mqSol = ${u.mqSol.value.toFixed(3)};
varying flat vec4 vMqA;
varying flat vec4 vMqB;
varying flat vec4 vMqC;
varying vec3 vMqP;
varying vec3 vMqN;
varying vec2 vMqUv;
${table('mqA', u.mqA.value)}${table('mqB', u.mqB.value)}
${f}
`);
