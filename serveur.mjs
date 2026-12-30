/**
 * Petit serveur local du jeu, sans dépendance. Il n'écoute que sur cette machine (127.0.0.1)
 * et ne sert que le dossier du jeu.
 *   node serveur.mjs [--sans-ouvrir]      variable PORT pour choisir le port (4173 par défaut)
 */
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = await realpath(path.dirname(fileURLToPath(import.meta.url)));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.opus': 'audio/ogg', '.txt': 'text/plain; charset=utf-8',
};
const premier = Number(process.env.PORT) || 4173;
const ouvrir = !process.argv.includes('--sans-ouvrir');

function refuser(rep, code, texte) {
  rep.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  rep.end(texte);
}

const serveur = http.createServer(async (req, rep) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return refuser(rep, 405, 'Méthode refusée');
  // Refuse les requêtes venues d'un autre nom de domaine pointant vers cette machine
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? '')) return refuser(rep, 403, 'Accès refusé');
  try {
    let chemin = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (chemin.endsWith('/')) chemin += 'index.html';
    if (chemin.includes('\0') || chemin.split(/[\\/]/).some((p) => p.startsWith('.'))) return refuser(rep, 403, 'Accès refusé');
    const fichier = await realpath(path.join(RACINE, chemin));
    if (!fichier.startsWith(RACINE + path.sep)) return refuser(rep, 403, 'Accès refusé');
    const infos = await stat(fichier);
    if (!infos.isFile()) return refuser(rep, 404, 'Introuvable');
    rep.writeHead(200, {
      'Content-Type': TYPES[path.extname(fichier).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': infos.size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') return rep.end();
    createReadStream(fichier).on('error', () => rep.destroy()).pipe(rep);
  } catch (e) {
    refuser(rep, e.code === 'ENOENT' || e.code === 'ENOTDIR' ? 404 : 400, 'Introuvable');
  }
});

function ouvrirNavigateur(url) {
  const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  const p = spawn(cmd, args, { stdio: 'ignore', detached: true });
  p.on('error', () => console.log(`  Ouvrez vous-même cette adresse : ${url}`));
  p.unref();
}

let port = premier;
serveur.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < premier + 20) { port++; serveur.listen(port, '127.0.0.1'); return; }
  console.error(`Impossible de démarrer le serveur : ${e.message}`);
  process.exit(1);
});
serveur.on('listening', () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`\n  IBN — Tunis, 1347\n  Le jeu est prêt : ${url}\n  Laissez cette fenêtre ouverte pendant la partie (Ctrl + C pour quitter).\n`);
  if (ouvrir) ouvrirNavigateur(url);
});
serveur.listen(port, '127.0.0.1');
