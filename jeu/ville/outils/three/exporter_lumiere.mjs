/**
 * Sort ce que la lumière et le sol de Three.js calculent : node jeu/ville/outils/three/exporter_lumiere.mjs
 * Dans `.moteur/export/` : la carte de lumière au fil du jour, les lanternes, le bruit des nuages, la carte des rues, les pierres.
 */
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
import { messages, monter, RACINE, THREE } from './monter.mjs'; import { pierres } from './pierres.mjs';
const OU = RACINE + '/.moteur/export/', src = (f) => import(pathToFileURL(RACINE + '/src/' + f).href), t0 = Date.now();
const { dessiner, ecrireGrimpantes } = await import('./grimpantes.mjs');
const { ecrireNappe } = await import('./nappe.mjs');
const dessins = dessiner();
const { tunis, scene, ctx } = monter(), sol = await src('monde/sol_micro_ville.js'), { x0, z0, pas, nx, nz, portee } = sol.CARTE, dist = sol.lesDistances(), carte = new Uint8Array(nx * nz * 4), un = (v) => Math.max(0, Math.min(1, v)) * 255;
for (let k = 0, o = 0; k < nz; k++) for (let i = 0; i < nx; i++, o++) carte.set([un((dist[o] + 0.5) / (portee + 0.5)), un(sol.pave[o]), sol.genre[o] ? 255 : 0, un(sol.usureVille(x0 + (i + 0.5) * pas, z0 + (k + 0.5) * pas))], o * 4);
ecrireNappe(sol, OU, THREE);
ecrireGrimpantes(tunis, dessins, OU);
writeFileSync(OU + 'carte.bin', carte); const { textureBruit } = await src('coeur/textures.js'); writeFileSync(OU + 'bruit.bin', textureBruit().image.data);

// Même relevé que dans le navigateur, une fois les décors posés. Il inclut aussi les auvents
// des îlots et les toiles simplifiées du bâti, absents du seul premier niveau de détail.
scene.updateMatrixWorld(true);
const { creerAtmosphere } = await src('monde/atmosphere.js');
const air = creerAtmosphere({ ...ctx, ciel: { nuit: 0 } });
let releve;
for (let i = 0; i < 1000 && !releve; i++) {
  air.maj(0);
  releve = messages.find(m => m.type === 'toiles');
}
if (!releve?.liste.length) throw new Error('Relevé des toiles vide');
const L = releve.liste;

// Le calcul tourne d'ordinaire dans un autre fil ; ici, il répond tout de suite
const recus = []; globalThis.onmessage = null; globalThis.postMessage = (m) => recus.push(m); await src('monde/clarte_calcul.js'); const dire = (data) => { recus.length = 0; globalThis.onmessage({ data }); return recus[0]; };
const batir = messages.find((m) => m.type === 'batir'); dire({ type: 'toiles', liste: L }); writeFileSync(OU + 'feux.bin', dire(batir).feux);
// À midi et au couchant, éviter de fondre deux positions éloignées des taches de soleil.
const { directionSoleil } = await src('monde/ciel.js');
const HEURES = [6, 6.6, 7.44, 8.64, 9.96, 11.28, 12, 12.72, 14.04, 15.36, 16.56, 17, 17.4, 17.8];
const d = new THREE.Vector3();
HEURES.forEach((h, i) => {
  const dir = i ? directionSoleil(h, d).toArray() : [0, -1, 0];
  writeFileSync(OU + `clarte_${i}.bin`, dire({ type: 'soleil', dir }).ciel);
});
writeFileSync(OU + 'lumiere.json', JSON.stringify({ carte: { x0, z0, pas, nx, nz, portee }, grille: batir.grille, heures: HEURES })); console.log('lumière', Date.now() - t0, 'ms ; toiles', L.length / 4);
for (const m of ['paves', 'dalles']) writeFileSync(OU + m + '.bin', await pierres(m)); console.log('pierres', Date.now() - t0, 'ms ; carte', nx, nz, x0, z0, pas, portee); process.exit(0);
