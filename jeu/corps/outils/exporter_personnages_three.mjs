// Exporte les maillages de src/personnages vers le squelette animé de Godot, sans navigateur.
// node jeu/corps/outils/exporter_personnages_three.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const racine = fileURLToPath(new URL('../../../', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
registerHooks({ resolve(nom, contexte, suivant) {
  if (nom === 'three') return { url: pathToFileURL(racine + '/vendor/three/three.module.js').href, format: 'module', shortCircuit: true };
  if (nom.startsWith('three/addons/')) return { url: pathToFileURL(racine + '/vendor/three/addons/' + nom.slice(13)).href, format: 'module', shortCircuit: true };
  const resultat = suivant(nom, contexte);
  return resultat.url.startsWith(pathToFileURL(racine).href) && resultat.url.endsWith('.js') ? { ...resultat, format: 'module' } : resultat;
} });
globalThis.fetch = async (adresse) => {
  const chemin = fileURLToPath(adresse);
  return new Response(readFileSync(chemin));
};
const contexte = new Proxy(function () {}, { get: (cible, cle) => cle === 'getImageData' || cle === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || x || 1) * (h || y || 1)), width: w || x, height: h || y }) : contexte, apply: () => contexte, set: () => true });
const toile = () => ({ width: 1, height: 1, style: {}, getContext: () => contexte, addEventListener() {}, setAttribute() {} });
globalThis.document = { createElement: toile, createElementNS: toile, body: toile(), fonts: { ready: Promise.resolve() } };
globalThis.window = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
globalThis.OffscreenCanvas = class { constructor(w, h) { Object.assign(this, toile(), { width: w, height: h }); } };
const { modeler } = await import(pathToFileURL(racine + '/src/personnages/humain.js').href);
const { composer } = await import(pathToFileURL(racine + '/src/personnages/corps/tenues.js').href);
const { PLAN } = await import(pathToFileURL(racine + '/src/personnages/corps/squelette.js').href);
const { OS } = await import('./squelette.mjs');
const { GENS } = await import('./gens.mjs');
const os = new Map(OS.map(([nom], i) => [nom, i]));
const rabattre = (nom) => {
  if (os.has(nom)) return nom;
  if (/^(m|o)\d+$/.test(nom)) return 'bassin';
  if (/^manche/.test(nom)) return nom.replace('manche', 'avantBras');
  if (/^deltoide/.test(nom)) return nom.replace('deltoide', 'bras');
  if (/^coude/.test(nom)) return nom.replace('coude', 'avantBras');
  if (/^(barbe|pan|portee)$/.test(nom)) return 'tete';
  if (nom === 'charge') return 'torse';
  if (nom === 'outil') return 'mainD';
  if (nom === 'pendant') return 'auriculaireG';
  return 'torse';
};
const correspondance = PLAN.map(([nom]) => os.get(rabattre(nom)));
const profils = [
  ['heros', 'etudiant', 1332, 2], ['marchand', 'marchand', 3, 1],
  ['porteur', 'porteur', 8, 1], ['boulanger', 'marchand', 19, 1],
  ['paysan', 'nomade', 23, 1], ['forgeron', 'garde', 29, 1],
  ['ancien', 'abd_salam', 31, 1], ['lettre', 'savant', 37, 1],
  ['apprenti', 'gamin', 41, 1], ['tisseuse', 'femme', 43, 1],
  ['mere', 'femme', 47, 1], ['porteuse', 'femme', 53, 1],
  ['garcon', 'gamin', 59, 1], ['fillette', 'femme', 61, 1],
];
const choix = profils.flatMap(([nom, tenue, graine, detail]) => nom === 'heros' ? [[nom, nom, tenue, '', graine, detail]] : GENS[nom].tenues.flatMap(({ nom: habit }) => Array.from({ length: 4 }, (_, variante) => [`${nom}_${habit}_${variante}`, nom, tenue, habit, graine + variante * 101, detail])));

for (const [sortie, nom, tenue, habit, graine, detail] of choix) {
  const options = { tenue, graine };
  if (nom === 'garcon') options.taille = 1.36;
  if (nom === 'fillette') options.taille = 1.31;
  const personnage = composer(options), variante = sortie === 'heros' ? 0 : Number(sortie.at(-1));
  // Les rôles récurrents gardent leur habit de référence, avec des visages réellement distincts.
  const visages = {
    ancien: ['homme3', 'savant', 'vieux_rachid', 'tamerlan'],
    lettre: ['savant', 'homme3', 'homme1', 'vieux_rachid'],
    apprenti: ['jeune_rachid', 'jeune_ibn', 'homme1', 'homme4'],
    garcon: ['jeune_rachid', 'jeune_ibn', 'homme1', 'homme4'],
    fillette: ['femme1', 'femme2', 'femme3', 'femme1:60,femme3:40/nez:2'],
  };
  if (visages[nom]) {
    const enfant = personnage.visage.forme.match(/enfant:[^,]*/)?.[0];
    personnage.visage.forme = visages[nom][variante];
    if (enfant) personnage.visage.forme += (personnage.visage.forme.includes('/') ? ',' : ':100/') + enfant;
  }
  if (habit === 'tablier') personnage.tablier = { couleur: '#684d36', cuir: nom === 'forgeron' || nom === 'porteur', bas: 0.53, bavette: true };
  if (habit === 'burnous' && !personnage.burnous) personnage.burnous = { couleur: '#343a44', bord: '#6b5533', bas: 0.29, ouverture: 0.62, capuche: 'basse' };
  if (habit === 'ample' || habit === 'robe') personnage.robe.ampleur = 1.12;
  if (habit === 'ceinte2') personnage.robe.couleur = '#857860';
  if (habit === 'haik' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'long', bas: 0.5 });
  if (habit === 'foulard' && personnage.coiffe?.type === 'voile') Object.assign(personnage.coiffe, { style: 'court', bas: 1.2 });
  const g = modeler(personnage, detail), a = g.attributes, n = a.position.count;
  const p = Float32Array.from(a.position.array), no = Float32Array.from(a.normal.array);
  const couleurs = Float32Array.from(a.color.array), osJeu = new Int32Array(n * 4);
  const poids = Float32Array.from(a.skinWeight.array), matieres = Float32Array.from(a.aMat.array);
  const index = Int32Array.from(g.index.array);
  for (let i = 0; i < n; i++) {
    p[3 * i] *= -1; p[3 * i + 2] *= -1;
    no[3 * i] *= -1; no[3 * i + 2] *= -1;
    for (let k = 0; k < 4; k++) osJeu[4 * i + k] = correspondance[a.skinIndex.array[4 * i + k]] ?? 0;
    // L'étoffe du dos retrouve les trois brins animés par Godot, sans modifier la robe devant.
    if (nom === 'heros' && couleurs[3 * i + 2] > couleurs[3 * i] * 1.15 && p[3 * i + 2] > 0.02 && p[3 * i + 1] < 1.38) {
      const x = p[3 * i], y = p[3 * i + 1];
      const colonne = x < -0.06 ? 0 : x > 0.06 ? 2 : 1;
      const rang = y > 1.14 ? 0 : y > 0.83 ? 1 : 2;
      const part = Math.min(0.65, Math.max(0, (1.38 - y) * 1.1));
      poids[4 * i] = 1 - part; poids[4 * i + 1] = part;
      poids[4 * i + 2] = poids[4 * i + 3] = 0;
      osJeu[4 * i + 1] = os.get(`cape${colonne}${rang}`);
    }
  }
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const donnees = {}, blocs = []; let debut = 0;
  for (const [cle, tableau] of Object.entries({ p, no, couleurs, osJeu, poids, matieres, index })) {
    const b = Buffer.from(tableau.buffer, tableau.byteOffset, tableau.byteLength);
    donnees[cle] = [debut, b.length]; blocs.push(b); debut += b.length;
  }
  const entete = Buffer.from(JSON.stringify({ nom: sortie, tenue, sommets: n, triangles: index.length / 3, donnees }));
  const longueur = Math.ceil(entete.length / 4) * 4, h = Buffer.alloc(4 + longueur, 32);
  h.writeUInt32LE(longueur, 0); entete.copy(h, 4);
  writeFileSync(fileURLToPath(new URL(`sortie/three_${sortie}.bin`, import.meta.url)), Buffer.concat([h, ...blocs]));
  console.log(sortie, n, 'sommets,', index.length / 3, 'triangles');
}
