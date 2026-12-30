/**
 * Des prises de voix aux fichiers du jeu.
 *
 *   node outils/voix/preparer.mjs <dossier de prises wav> [--ffmpeg <chemin>] [--sortie <dossier>] [--silence 0.7] [--essai] [--tout]
 *
 * Une prise s'appelle comme sa réplique dans repliques.json : `m1-hamdan-vieux.wav`. S'il y en a plusieurs (`m1-hamdan-vieux_1.wav`, `_2.wav`…),
 * on garde celle dont le nom finit par `_ok`, sinon la dernière. Les prises d'origine ne sont jamais modifiées.
 * Pour chaque réplique : silences trop longs raccourcis (les souffles restent), volume égalisé d'un seul gain, Opus 48 kb/s, hauteur et force mesurées, index à jour.
 * Une prise déjà préparée et inchangée est laissée telle quelle ; --tout refait tout.
 * Un fichier `<id>.mots.json` à côté de la prise, [["mot", début, fin], …] en secondes de la prise, donne le moment de chaque mot.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mesurer, resserrer, egaliser, SR } from './mesures.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };

/** @param {{prises:string, sortie:string, ffmpeg:string, silence?:number, essai?:boolean, tout?:boolean, repliques?:object[]}} o */
export async function preparer({ prises, sortie, ffmpeg, silence = 0.7, essai = false, tout = false, repliques }) {
  repliques ??= JSON.parse(fs.readFileSync(path.join(ICI, 'repliques.json'), 'utf8')).repliques;
  const appel = (args, entree) => new Promise((ok, non) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-threads', '1', ...args]), sorti = []; let plainte = '';
    p.stdout.on('data', (d) => sorti.push(d)); p.stderr.on('data', (d) => { plainte += d; }); p.on('error', non); p.stdin.on('error', () => {});
    p.on('close', (c) => (c ? non(new Error(plainte.trim())) : ok(Buffer.concat(sorti)))); p.stdin.end(entree);
  });
  const wavs = fs.readdirSync(prises).filter((f) => /\.wav$/i.test(f)).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })), choisies = new Map(), inconnues = [];
  for (const f of wavs) {
    const nom = f.replace(/\.wav$/i, ''), r = repliques.find((x) => nom === x.id || nom.startsWith(x.id + '_')); if (!r) { inconnues.push(f); continue; }
    if (!/_ok$/.test(choisies.get(r)?.nom ?? '') || /_ok$/.test(nom)) choisies.set(r, { f, nom });
  }
  const fichierIndex = path.join(sortie, 'index.json'); let index = { repliques: [] }; try { index = JSON.parse(fs.readFileSync(fichierIndex, 'utf8')); } catch { /* premier passage */ }
  index.repliques ||= []; const bilan = []; let gardees = 0;
  if (!essai) fs.mkdirSync(sortie, { recursive: true });
  async function une(r, f) {
    if (r.muette) { bilan.push({ id: r.id, refus: 'réplique religieuse : elle reste muette' }); return; }
    const deja = index.repliques.find((x) => x.qui === r.qui && x.texte === r.fr), fait = path.join(sortie, r.id + '.opus');
    if (!tout && !essai && deja?.prise === f && deja.ar === r.vocalise && fs.existsSync(fait) && fs.statSync(fait).mtimeMs > fs.statSync(path.join(prises, f)).mtimeMs) { gardees++; return; }
    // Mono, 48 kHz, et rien sous 60 Hz : un coup dans le micro ou un moteur
    const brut = await appel(['-i', path.join(prises, f), '-af', 'highpass=f=60', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']);
    const s = new Float32Array(brut.buffer.slice(brut.byteOffset, brut.byteOffset + (brut.length & ~3)));
    const net = resserrer(s, silence); if (!net.son.length) { bilan.push({ id: r.id, refus: 'aucune voix trouvée' }); return; }
    const gain = egaliser(net.son), m = mesurer(net.son), sortieSon = `${r.id}.opus`;
    let mots = null; const fm = path.join(prises, f.replace(/\.wav$/i, '.mots.json')); if (fs.existsSync(fm)) mots = JSON.parse(fs.readFileSync(fm, 'utf8')).map(([w, a, b]) => [w, net.ou(a), net.ou(b)]);
    if (!essai) await appel(['-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '48k', '-application', 'audio', '-map_metadata', '-1', '-fflags', '+bitexact', path.join(sortie, sortieSon)], Buffer.from(net.son.buffer, net.son.byteOffset, net.son.byteLength));
    const ligne = { qui: r.qui, texte: r.fr, ar: r.vocalise, fichier: sortieSon, prise: f, duree: +(net.son.length / SR).toFixed(3), force: Buffer.from(m.force).toString('base64'), hauteur: Buffer.from(m.hauteur).toString('base64'), mots };
    const i = index.repliques.findIndex((x) => x.qui === r.qui && x.texte === r.fr); if (i < 0) index.repliques.push(ligne); else index.repliques[i] = ligne;
    bilan.push({ id: r.id, prise: f, duree: ligne.duree, retire: +((s.length - net.son.length) / SR).toFixed(2), gain: +(20 * Math.log10(gain)).toFixed(1), hauteur: Math.round(m.milieu) });
  }
  // Trois à la fois : ffmpeg met plus de temps à démarrer qu'à travailler
  const file = [...choisies]; await Promise.all([0, 1, 2].map(async () => { while (file.length) { const [r, { f }] = file.shift(); await une(r, f); } }));
  if (!essai) { const ordre = new Map(repliques.map((r, i) => [r.qui + '|' + r.fr, i])); index.repliques.sort((a, b) => (ordre.get(a.qui + '|' + a.texte) ?? 1e9) - (ordre.get(b.qui + '|' + b.texte) ?? 1e9)); fs.writeFileSync(fichierIndex, `{ "repliques": [\n${index.repliques.map((x) => JSON.stringify(x)).join(',\n')}\n] }\n`); }
  return { bilan, inconnues, gardees, total: index.repliques.length, attendues: repliques.filter((r) => !r.muette).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const prises = process.argv[2]; if (!prises || prises.startsWith('--')) { console.log('usage : node outils/voix/preparer.mjs <dossier de prises wav> [--ffmpeg <chemin>] [--sortie <dossier>] [--silence 0.7] [--essai] [--tout]'); process.exit(1); }
  const r = await preparer({ prises, sortie: arg('--sortie', path.join(ICI, '../../ressources/voix/ar')), ffmpeg: arg('--ffmpeg', process.env.FFMPEG || 'ffmpeg'), silence: Number(arg('--silence', 0.7)), essai: process.argv.includes('--essai'), tout: process.argv.includes('--tout') });
  for (const b of r.bilan) console.log(b.refus ? `${b.id} : ${b.refus}` : `${b.id} : ${b.duree} s (${b.retire} s de silence en moins, ${b.gain > 0 ? '+' : ''}${b.gain} dB, voix vers ${b.hauteur} Hz) d'après ${b.prise}`);
  if (r.inconnues.length) console.log(`Sans réplique à ce nom : ${r.inconnues.join(', ')}`);
  if (r.gardees) console.log(`${r.gardees} prises inchangées, laissées telles quelles.`);
  console.log(`${r.total} répliques prêtes sur ${r.attendues}.`);
}
