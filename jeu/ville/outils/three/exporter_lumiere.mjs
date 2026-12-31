/**
 * Sort ce que la lumière et le sol de Three.js calculent : node jeu/ville/outils/three/exporter_lumiere.mjs
 * Dans `.moteur/export/` : la carte de lumière à onze moments du jour, les lanternes, le bruit des nuages, la carte des rues, les pierres.
 */
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
import { messages, monter, RACINE, THREE } from './monter.mjs'; import { pierres } from './pierres.mjs';
const OU = RACINE + '/.moteur/export/', src = (f) => import(pathToFileURL(RACINE + '/src/' + f).href), t0 = Date.now();
const { dessiner, ecrireGrimpantes } = await import('./grimpantes.mjs');
const { ecrireNappe } = await import('./nappe.mjs');
const dessins = dessiner();
const { tunis } = monter(), sol = await src('monde/sol_micro_ville.js'), { x0, z0, pas, nx, nz, portee } = sol.CARTE, dist = sol.lesDistances(), carte = new Uint8Array(nx * nz * 4), un = (v) => Math.max(0, Math.min(1, v)) * 255;
for (let k = 0, o = 0; k < nz; k++) for (let i = 0; i < nx; i++, o++) carte.set([un((dist[o] + 0.5) / (portee + 0.5)), un(sol.pave[o]), sol.genre[o] ? 255 : 0, un(sol.usureVille(x0 + (i + 0.5) * pas, z0 + (k + 0.5) * pas))], o * 4);
ecrireNappe(sol, OU, THREE);
ecrireGrimpantes(tunis, dessins, OU);
writeFileSync(OU + 'carte.bin', carte); const { textureBruit } = await src('coeur/textures.js'); writeFileSync(OU + 'bruit.bin', textureBruit().image.data);

// Les toiles tendues au-dessus des rues : leur aire, là où elles sont presque à plat
const L = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
for (const M of tunis.morceaux) { if (M.o.material.defines?.MAT_FIXE !== 25) continue; const p = M.g.attributes.position.array; for (let k = 0; k < M.K; k++) for (let i = M.P[k], f = k + 1 < M.K ? M.P[k + 1] : M.objets; i < f; i += 3) { a.fromArray(p, 3 * i); b.fromArray(p, 3 * i + 3); c.fromArray(p, 3 * i + 6); const plat = Math.abs((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)) / 2, vrai = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; if (plat > 0.002 && plat > vrai * 0.7) L.push((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3 + tunis.morceaux[0].o.position.y, (a.z + b.z + c.z) / 3, plat); } }

// Le calcul tourne d'ordinaire dans un autre fil ; ici, il répond tout de suite
const recus = []; globalThis.onmessage = null; globalThis.postMessage = (m) => recus.push(m); await src('monde/clarte_calcul.js'); const dire = (data) => { recus.length = 0; globalThis.onmessage({ data }); return recus[0]; };
const batir = messages.find((m) => m.type === 'batir'); dire({ type: 'toiles', liste: Float32Array.from(L) }); writeFileSync(OU + 'feux.bin', dire(batir).feux);
/** Même course que commun/heure.gd. */
const LEVER = +process.argv[2] || 6, COUCHER = +process.argv[3] || 18, HEURES = [0, 0.05, 0.12, 0.22, 0.33, 0.44, 0.56, 0.67, 0.78, 0.88, 0.95].map((v) => LEVER + v * (COUCHER - LEVER)), d = new THREE.Vector3();
HEURES.forEach((h, i) => { const s = ((h - LEVER) / (COUCHER - LEVER)) * Math.PI; d.set(Math.cos(s), Math.sin(s) * 0.84, Math.sin(s) * 0.54).normalize(); writeFileSync(OU + `clarte_${i}.bin`, dire({ type: 'soleil', dir: i ? d.toArray() : [0, -1, 0] }).ciel); });
writeFileSync(OU + 'lumiere.json', JSON.stringify({ carte: { x0, z0, pas, nx, nz, portee }, grille: batir.grille, heures: HEURES })); console.log('lumière', Date.now() - t0, 'ms ; toiles', L.length / 4);
for (const m of ['paves', 'dalles']) writeFileSync(OU + m + '.bin', await pierres(m)); console.log('pierres', Date.now() - t0, 'ms ; carte', nx, nz, x0, z0, pas, portee); process.exit(0);
