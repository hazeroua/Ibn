/**
 * Fabrique la Tunis de Godot à partir de celle de Three.js (src/, ressources/) : formes, lumière, sol, couleurs, chemins.
 *
 *   node outils/fabriquer_ville.mjs            refait tout, une à deux minutes
 *   node outils/fabriquer_ville.mjs --manque   seulement si jeu/fabrique/ est vide ou incomplet
 *
 * Résultat dans jeu/fabrique/, hors du dépôt : ces fichiers se refont, on ne les corrige jamais à la main.
 */
import { spawn } from 'node:child_process'; import { existsSync, mkdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RACINE = fileURLToPath(new URL('..', import.meta.url)), VERS = path.join(RACINE, 'jeu/fabrique'), OU = 'jeu/ville/outils/three/';
const TOUT = ['quartiers.scn', 'series.scn', 'decors.scn', 'mosquees.scn', 'solides.scn', 'ecrans.scn', 'reperes.scn', 'arbres.res', ...['matieres_couleurs', 'matieres_reliefs', 'scans_couleurs', 'scans_reliefs', 'clarte', 'feux', 'bruit', 'rues', 'pierres', 'tables', 'mosquee_couleurs', 'mosquee_reliefs', 'mosquee_sculpture', 'mosquee_suie', 'mosquee_nuage'].map((n) => n + '.res')];
if (process.argv.includes('--manque') && ['assises.scn','assemblage.res','quartiers_lies.scn','decors_lies.scn','series_liees.scn'].every(f => existsSync(path.join(RACINE,'jeu/ville',f))) && TOUT.every((f) => existsSync(path.join(VERS, f)))) process.exit(0);
mkdirSync(VERS, { recursive: true }); mkdirSync(path.join(RACINE, '.moteur/export'), { recursive: true });
const GODOT = ['outils/godot.mjs', 'script', 'res://ville/outils/three/'], godot = (f) => [...GODOT.slice(0, 2), GODOT[2] + f];
const lancer = (nom, args) => new Promise((fini) => {
  console.log('  ' + nom + '...'); let dit = ''; const p = spawn(process.execPath, args, { cwd: RACINE }); p.stdout.on('data', (d) => { dit += d; }); p.stderr.on('data', (d) => { dit += d; });
  p.on('close', (code) => { if (!code && !/SCRIPT ERROR/.test(dit)) return fini(); console.error(dit + '\nFabrication arrêtée : ' + nom); process.exit(1); });
});
// Les couleurs ne dépendent pas de la ville : elles se calculent pendant ce temps. Godot, lui, ne fait qu'une chose à la fois.
await Promise.all([lancer('La ville', [OU + 'exporter.mjs']).then(() => lancer('Sa lumière et ses rues', [OU + 'exporter_lumiere.mjs'])), lancer('Ses couleurs', [OU + 'fabriquer_tables.mjs'])]);
await lancer('Rangement des formes', godot('importer_three.gd')); await lancer('Rangement des images', godot('importer_images.gd')); await lancer('Chemins et places', godot('importer_reperes.gd'));
await lancer('Assemblage et intégrité', ['outils/integrite.mjs','--assembler']);
const manque = TOUT.filter((f) => !existsSync(path.join(VERS, f))); if (manque.length) { console.error('Il manque ' + manque.join(', ')); process.exit(1); } console.log('  La ville est prête.');
