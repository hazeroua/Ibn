// Fabrique les matières de la mosquée : node outils/fabriquer_mosquee.mjs <dossier des sources ambientCG> [matière… | sculpture]
// Sortie : ressources/mosquee/<matière>.webp (voir `ranger` dans outils/mosquee/recettes.js) et sculpture.webp (relief des pierres taillées).
// Edge, sans fenêtre, dessine et écrit les webp : aucune dépendance.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const [, , SRC, ...choix] = process.argv, RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SORTIE = path.join(RACINE, 'ressources/mosquee'); fs.mkdirSync(SORTIE, { recursive: true });
const PAGE = `<script type="module">
import { ORDRE, RECETTES, ranger } from '/outils/mosquee/recettes.js'; import { PIECES, cuire } from '/src/monde/batiments/mosquee_sculpture.js';
const choix = ${JSON.stringify(choix)}, veut = (n) => !choix.length || choix.includes(n), envoyer = async (n, im, quality) => { const c = new OffscreenCanvas(im.width, im.height); c.getContext('2d').putImageData(im, 0, 0); await fetch('/fini/' + n, { method: 'POST', body: await c.convertToBlob({ type: 'image/webp', quality }) }); };
try {
  if (veut('sculpture')) { const L = Object.values(PIECES), im = new ImageData(512, 256 * L.length); L.forEach((p, k) => im.data.set(cuire(p), k * 512 * 256 * 4)); await envoyer('sculpture', im, 1); }
  for (const n of ORDRE) if (veut(n)) await envoyer(n, ranger(await RECETTES[n]()), 0.86);
  await fetch('/adieu', { method: 'POST' });
} catch (e) { await fetch('/erreur', { method: 'POST', body: e.stack }); }
</script>`;
let fini, rate; const attente = new Promise((o, n) => { fini = o; rate = n; }), t0 = Date.now();
const srv = http.createServer((q, r) => {
  const u = q.url, t = u.split('/');
  if (q.method === 'POST') { const l = []; q.on('data', (d) => l.push(d)); q.on('end', () => { const b = Buffer.concat(l); r.end(); if (t[1] === 'fini') { fs.writeFileSync(path.join(SORTIE, t[2] + '.webp'), b); console.log(t[2].padEnd(10), (b.length / 1024).toFixed(0), 'Ko', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } else if (t[1] === 'erreur') rate(new Error(b.toString())); else if (t[1] === 'adieu') fini(); }); return; }
  if (t[1] === 'photo') { const [nom, carte] = t[2].split('_'); return fs.createReadStream(path.join(SRC, `ambientcg-${nom}`, `${nom}_ouvert`, `${nom}_1K-JPG_${carte}.jpg`)).on('error', (e) => rate(e)).pipe(r); }
  if (u.endsWith('.js')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(RACINE, u)).on('error', (e) => rate(e)).pipe(r); }
  r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGE);
}).listen(0, '127.0.0.1'); await new Promise((o) => srv.on('listening', o));
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'mosquee-')), edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f));
const p = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, `http://127.0.0.1:${srv.address().port}/`], { stdio: 'ignore' }), garde = setTimeout(() => rate(new Error('Edge ne répond pas')), 110000);
try { await attente; } catch (e) { console.error(e.message); process.exitCode = 1; } finally { clearTimeout(garde); p.kill(); srv.close(); srv.closeAllConnections?.(); setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 0 }); } catch { /* Edge finit de se fermer */ } process.exit(); }, 900); }
