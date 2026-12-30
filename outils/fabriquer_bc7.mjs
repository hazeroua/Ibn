// Compresse d'avance les grands tableaux d'images pour la carte graphique : node outils/fabriquer_bc7.mjs [nom…]
//
// --brut=<dossier> : y garde aussi les points de départ, pour comparer.
// Les matières (couleurs et reliefs) et les reliefs de la mosquée restent ordinaires : la roche, la peau et la pierre taillée y perdaient à l'œil.
// À relancer quand une image de ressources/matieres, objets, vegetation ou mosquee change : le jeu lit ces fichiers-ci en premier.
// Les modules du jeu chargent eux-mêmes leurs images dans une page Edge, sans carte graphique ; on compresse ce qu'ils ont rangé.
// Sortie : ressources/bc7/<nom>.bin = u32 longueur, JSON { largeur, hauteur, couches }, aligné sur 16, puis chaque étage de réduction, couche après couche.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { etages } from '../src/coeur/optique/bc7.js';

if (!isMainThread) parentPort.on('message', ({ k, d, l, h, srgb }) => { const e = etages(d, l, h, srgb).map((q) => q.data); parentPort.postMessage({ k, e }, e.map((q) => q.buffer)); });
else {
  const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), sortie = path.join(racine, 'ressources/bc7'), voulus = process.argv.slice(2).filter((a) => !a.startsWith('--')), brut = process.argv.find((a) => a.startsWith('--brut='))?.slice(7); fs.mkdirSync(sortie, { recursive: true });
  const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/vendor/three/three.module.js","three/addons/":"/vendor/three/addons/"}}</script><script type="module">
globalThis.IBN_IMAGES_ORDINAIRES = true; const voulus = ${JSON.stringify(voulus)}, veut = (n) => !voulus.length || voulus.includes(n);
const envoyer = async (nom, l, h, n, srgb, d) => { if (!veut(nom)) return; const r = await fetch('/recevoir?' + new URLSearchParams({ nom, l, h, n, srgb: srgb ? 1 : 0 }), { method: 'POST', body: d }); if (!r.ok) throw new Error(nom + ' : ' + await r.text()); };
const tableau = (nom, t, srgb) => envoyer(nom, t.image.width, t.image.height, t.image.depth, srgb, t.image.data);
try {
  if (veut('objets_couleurs') || veut('objets_reliefs')) { const m = await import('/src/monde/decors/scans.js'); await m.scansPrets; await tableau('objets_couleurs', m.uniformesScans.objCouleurs.value, true); await tableau('objets_reliefs', m.uniformesScans.objReliefs.value); }
  if (veut('mosquee_couleurs')) { const m = await import('/src/monde/batiments/mosquee_matieres.js'); await m.preparerMatieres(); const u = m.lesUniformes(); await tableau('mosquee_couleurs', u.mqCouleurs.value, true); }
  if (veut('flore_couleurs') || veut('flore_reliefs')) {
    const b = await (await fetch('/ressources/vegetation/formes.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), { couches } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), C = 1024, C4 = C * C * 4, A = new Uint8Array(C4 * couches.length), B = new Uint8Array(C4 * couches.length);
    const f = new Worker('/src/coeur/flore_decodeur.js'); for (let k = 0; k < couches.length; k++) { const d = await new Promise((ok) => { f.onmessage = (e) => ok(e.data); f.postMessage({ url: location.origin + '/ressources/vegetation/' + couches[k] + '.webp', k, cote: C }); }); if (d.erreur) throw new Error(d.erreur); A.set(d.couleur, C4 * k); B.set(d.relief, C4 * k); }
    await envoyer('flore_couleurs', C, C, couches.length, true, A); await envoyer('flore_reliefs', C, C, couches.length, false, B);
  }
  await fetch('/fini', { method: 'POST' });
} catch (e) { await fetch('/fini', { method: 'POST', body: String(e.stack ?? e) }); }
</script>`;

  const fils = Array.from({ length: Math.min(4, Math.max(1, os.cpus().length >> 1)) }, () => new Worker(fileURLToPath(import.meta.url)));
  /** Une image par couche, chaque fil prend la suivante. */
  async function ranger({ nom, l, h, n, srgb }, d) {
    l = +l; h = +h; n = +n; const t0 = Date.now(), T = l * h * 4, faits = []; if (d.length !== T * n) throw new Error(`${nom} : ${d.length} octets au lieu de ${T * n}`); if (brut) fs.writeFileSync(path.join(brut, nom + '.brut'), d); let k = 0;
    await Promise.all(fils.map((f) => new Promise((ok, non) => { const suite = () => { if (k >= n) return ok(); const i = k++; f.postMessage({ k: i, d: new Uint8Array(d.subarray(T * i, T * (i + 1))), l, h, srgb: srgb === '1' }); }; f.removeAllListeners('message'); f.removeAllListeners('error'); f.on('message', (r) => { faits[r.k] = r.e; suite(); }); f.on('error', non); suite(); })));
    const tete = Buffer.from(JSON.stringify({ largeur: l, hauteur: h, couches: n })), avant = Buffer.alloc((4 + tete.length + 15) & ~15); avant.writeUInt32LE(tete.length); tete.copy(avant, 4);
    const blocs = [avant]; for (let e = 0; e < faits[0].length; e++) for (const c of faits) blocs.push(c[e]);
    const tout = Buffer.concat(blocs); fs.writeFileSync(path.join(sortie, nom + '.bin'), tout); console.log(`${nom} : ${n} images de ${l} × ${h}, ${(tout.length / 1048576).toFixed(1)} Mo, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }

  const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' }; let finir; const fini = new Promise((ok) => { finir = ok; });
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    if (q.method === 'POST') { const b = []; q.on('data', (c) => b.push(c)); q.on('end', async () => { const d = Buffer.concat(b); if (u.pathname === '/fini') { r.end(); return finir(d.toString()); } try { await ranger(Object.fromEntries(u.searchParams), d); r.end('ok'); } catch (e) { r.writeHead(500); r.end(e.message); } }); return; }
    if (u.pathname === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(PAGE); }
    const f = path.join(racine, decodeURIComponent(u.pathname)); if (!f.startsWith(path.join(racine, path.sep))) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); r.end(e ? '' : d); });
  }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bc7-')), edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f)); if (!edge) { console.error('Edge introuvable'); process.exit(1); }
  const p = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, `http://127.0.0.1:${srv.address().port}/`], { stdio: 'ignore' }), garde = setTimeout(() => finir('Edge ne répond pas'), 170000);
  const erreur = await fini; clearTimeout(garde); p.kill(); srv.close(); for (const f of fils) f.terminate();
  await new Promise((ok) => setTimeout(ok, 700)); try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 3 }); } catch { /* Edge finit de se fermer */ }
  if (erreur) { console.error('Échec :', erreur); process.exit(1); } process.exit(0);
}
