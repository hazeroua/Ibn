// Étape 1 de Docs/METHODE-GENS.md : un vrai corps, avec son propre squelette.
// Le corps libre de MakeHuman est composé puis écrit tel quel, en mètres, axe Z vers le haut.
// Aucune retouche de proportions ici ni plus loin : pour changer un corps, changer la morphologie.
// node outils/gens/corps.mjs <data MakeHuman> <sortie.json>
import fs from 'node:fs';
import { ouvrir, composer } from '../makehuman.mjs';

export const HOMME = {
  taille: 1.74,
  m: { sexe: 'male', age: 1.18, muscle: 0.12, poids: 0.05, origines: { caucasian: 0.72, african: 0.28 },
    cibles: { 'nose/nose-hump-incr': 0.35, 'cheek/*-cheek-bones-incr': 0.25 } }
};

const [, , data, sortie] = process.argv;
const mh = ouvrir(data), p = composer(mh, HOMME.m);
const corps = mh.base.groupes.get('body');
let bas = Infinity, haut = -Infinity;
for (const i of corps) { bas = Math.min(bas, p[3 * i + 1]); haut = Math.max(haut, p[3 * i + 1]); }
const k = HOMME.taille / (haut - bas);
const poser = ([x, y, z]) => [k * x, -k * z, k * (y - bas)].map((v) => +v.toFixed(6));
const sommets = [];
for (let i = 0; i < p.length; i += 3) sommets.push(poser([p[i], p[i + 1], p[i + 2]]));
const os = {};
for (const [nom, b] of Object.entries(mh.squelette.bones)) {
  const { tete, bout } = mh.os(p, nom);
  os[nom] = { parent: b.parent, tete: poser(tete), bout: poser(bout) };
}
const faces = {};
for (const f of mh.base.faces) if (/^body$|^helper-[lr]-eye$/.test(f.g)) (faces[f.g] ??= []).push(f.v);
fs.writeFileSync(sortie, JSON.stringify({ sommets, faces, os, poids: mh.poids }));
const d = (a, b) => Math.hypot(...os[a].tete.map((v, j) => v - os[b].tete[j]));
console.log('sommets', sommets.length, Object.entries(faces).map(([g, l]) => g + ' ' + l.length).join(', '));
console.log('épaules', (2 * os['upperarm01.L'].tete[0]).toFixed(3), 'bras', d('upperarm01.L', 'lowerarm01.L').toFixed(3), 'avant-bras', d('lowerarm01.L', 'wrist.L').toFixed(3), 'cuisse', d('upperleg01.L', 'lowerleg01.L').toFixed(3), 'jambe', d('lowerleg01.L', 'foot.L').toFixed(3));
