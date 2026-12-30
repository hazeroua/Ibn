/**
 * Prépare les sons du jeu : lit de vraies prises, les coupe, les égalise, les range dans `ressources/sons/`, écrit `index.json` et la table des licences.
 *
 *   node outils/preparer_sons.mjs --ffmpeg <ffmpeg.exe> <dossier> [<dossier>…]        ajouter --voir pour tout lister sans rien écrire
 *
 * Chaque dossier contient des sons et, si possible, `liste.tsv` (nom, besoin, licence, auteur). Une prise sans licence CC0 ou domaine public est refusée.
 * L'appel à la prière (`ressources/sons/adhan/`) n'est jamais lu ni écrit ici.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boucle, coups, egaliser, entier } from './sons/decoupe.mjs';

const SR = 44100, BUDGET = 8e6, SORTIE = fileURLToPath(new URL('../ressources/sons/', import.meta.url)), LICENCES = fileURLToPath(new URL('../ressources/LICENCES.md', import.meta.url));
/** son du jeu -> [prises, découpe, réglages, filtre]. Une même prise peut servir deux fois : le marché de loin, c'est le marché sans ses aigus. */
const PIED = { n: 6, min: 0.08, max: 0.45 }, SABOT = { n: 6, min: 0.05, max: 0.3, ecart: 0.03 }, CRI = { n: 3, min: 0.3, max: 3, ecart: 0.35 }, LIT = { duree: 24 };
const RECETTES = {
  pas_pierre: [['pas_pierre', 'course_dur'], coups, PIED], pas_terre: [['pas_terre', 'pas_galets'], coups, PIED], pas_sable: [['pas_terre'], coups, PIED, 'asetrate=38800,aresample=44100,lowpass=f=1500'], pas_bois: [['pas_bois'], coups, PIED], reception: [['saut_dur', 'saut_terre'], coups, { n: 2, min: 0.08, max: 0.6 }],
  sabot_pierre: [['cheval_pas_dur', 'cheval_trot'], coups, SABOT], sabot_terre: [['cheval_pas_terre'], coups, SABOT], galop_pierre: [['cheval_galop_dur'], coups, SABOT], galop_terre: [['cheval_galop_herbe'], coups, SABOT],
  hennir: [['cheval_hennir'], coups, CRI], ebrouer: [['cheval_ebroue'], entier, { max: 2 }], souffle: [['cheval_souffle'], entier, { max: 2 }],
  ane: [['ane'], coups, { n: 2, min: 1, max: 6, ecart: 0.9 }], chevre: [['chevres'], coups, CRI], mouton: [['moutons'], coups, CRI], coq: [['coq'], coups, CRI], chien: [['chiens'], coups, { ...CRI, min: 0.15 }, 'lowpass=f=2200'], pigeons: [['pigeons'], coups, CRI], hirondelles: [['hirondelles'], coups, CRI],
  marteau: [['forgeron', 'enclume'], coups, { n: 4, min: 0.12, max: 1.1, ecart: 0.12 }], porte: [['porte_bois'], coups, { n: 3, min: 0.3, max: 3, ecart: 0.3 }], casse: [['jarre_cassee'], entier, { max: 3 }], objet: [['objet_tombe'], coups, { n: 5, min: 0.06, max: 0.8 }],
  tissu: [['tissu_secoue'], entier, { max: 1, vif: true }], page: [['page_tournee'], entier, { max: 1.5, vif: true }], clic: [['menu_clic'], entier, { max: 0.3 }], tonnerre: [['tonnerre'], entier, { max: 16 }],
  foule_proche: [['marche_foule'], boucle, LIT], foule_loin: [['marche_foule'], boucle, LIT, 'lowpass=f=1400'], rue: [['rue_calme'], boucle, LIT], vent: [['vent_leger'], boucle, LIT], oiseaux: [['oiseaux_matin'], boucle, { duree: 40 }], grillons: [['grillon'], boucle, LIT],
  rivage: [['mer_calme'], boucle, { duree: 40 }], fontaine: [['fontaine'], boucle, LIT, 'volume=8dB,alimiter=limit=0.7:level=false'], feu: [['feu_bois'], boucle, LIT, 'volume=18dB,alimiter=limit=0.7:level=false'], pluie: [['pluie_sol'], boucle, LIT, 'volume=14dB,alimiter=limit=0.7:level=false'],
};
/** Prises téléchargées sans liste (voir LISEZ-MOI.md des téléchargements). */
const BSB = { licence: 'CC0', auteur: 'bigsoundbank.com (Joseph Sardin, Clarisse, Pablo Bergel)', page: '' };

const args = process.argv.slice(2), voir = args.includes('--voir'), f = args.indexOf('--ffmpeg'), FFMPEG = f >= 0 ? args[f + 1] : 'ffmpeg', dossiers = args.filter((a, i) => a !== '--voir' && !(f >= 0 && (i === f || i === f + 1)));
if (!dossiers.length) { console.error('Donnez au moins un dossier de sons.'); process.exit(1); }

function ffmpeg(options, entree) { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...options], { input: entree, maxBuffer: 1 << 30 }); if (r.error || r.status) throw new Error(r.error?.message ?? r.stderr.toString().trim()); return r.stdout; }
/** Une voie, 44,1 kHz, grondement ôté. */
function lire(fichier, filtre) { const b = ffmpeg(['-i', fichier, '-t', '180', '-ac', '1', '-ar', String(SR), '-af', 'highpass=f=45' + (filtre ? ',' + filtre : ''), '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); }
const ecrire = (s, fichier) => ffmpeg(['-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', fichier], Buffer.from(s.buffer, s.byteOffset, s.byteLength));

// ——— Quelles prises, pour quels sons ———
const trouvees = new Map(), prises = [];
for (const d of dossiers) {
  const tsv = path.join(d, 'liste.tsv'), fiches = new Map(); if (existsSync(tsv)) for (const l of readFileSync(tsv, 'utf8').split(/\r?\n/)) { const [nom, , licence = '', auteur = '', , page = ''] = l.split('\t').map((x) => x.trim()); if (nom) fiches.set(nom, { licence, auteur, page }); }
  for (const n of readdirSync(d).filter((x) => /\.(wav|flac|ogg|mp3)$/i.test(x)).sort()) {
    const nom = path.parse(n).name, q = fiches.get(nom) ?? (path.basename(path.resolve(d)) === 'bigsoundbank' ? BSB : null);
    if (!q || !/^(cc0|domaine public|public domain)/i.test(q.licence)) console.log('refusée, licence absente ou non libre :', n); else trouvees.set(nom, { fichier: path.join(d, n), n, ...q });
  }
}
for (const son in RECETTES) for (const nom of RECETTES[son][0]) if (trouvees.has(nom)) prises.push({ son, ...trouvees.get(nom) }); else console.log('prise absente :', nom, 'pour', son);
for (const p of prises) console.log(p.son.padEnd(13), '←', p.n); console.log('sans emploi :', [...trouvees.keys()].filter((n) => !prises.some((p) => path.parse(p.n).name === n)).join(', '));
if (voir) process.exit(0);

// ——— Couper, égaliser, ranger ———
mkdirSync(SORTIE, { recursive: true }); const index = {}, sources = [];
for (const p of prises) {
  const [, decoupe, o, filtre] = RECETTES[p.son];
  let r; try { r = decoupe(lire(p.fichier, filtre), SR, o); } catch (e) { console.log(`illisible : ${p.n} (${e.message})`); continue; } const l = (Array.isArray(r) ? r : [r]).filter((s) => s.length > SR * 0.03); if (!l.length) { console.log('rien à garder dans', p.n); continue; }
  const liste = (index[p.son] ??= []); for (const s of l) { if (liste.length >= 8) break; const nom = `${p.son}_${liste.length + 1}.ogg`; ecrire(egaliser(s, SR, decoupe === boucle ? 0.1 : 0.16), path.join(SORTIE, nom)); liste.push(nom); } sources.push(p);
}
const gardes = new Set(Object.values(index).flat()); for (const n of readdirSync(SORTIE)) if (n.endsWith('.ogg') && !gardes.has(n)) unlinkSync(path.join(SORTIE, n));
writeFileSync(path.join(SORTIE, 'index.json'), JSON.stringify(index, null, 1) + '\n');
let t = readFileSync(LICENCES, 'utf8'); const A = '<!-- prises : début -->', B = '<!-- prises : fin -->', a = t.indexOf(A), b = t.indexOf(B); if (a < 0 || b < 0) throw new Error('Repères absents de LICENCES.md');
t = t.slice(0, a + A.length) + '\n| Son du jeu | Prise d\'origine | Licence | Auteur | Page |\n|---|---|---|---|---|\n' + sources.map((p) => `| ${p.son} | ${p.n} | ${p.licence} | ${p.auteur} | ${p.page} |`).join('\n') + '\n' + t.slice(b); writeFileSync(LICENCES, t);
const total = [...gardes].reduce((x, n) => x + statSync(path.join(SORTIE, n)).size, 0); console.log(`${gardes.size} fichiers, ${(total / 1e6).toFixed(2)} Mo`); if (total > BUDGET) { console.error('Plus de 8 Mo : raccourcir les lits.'); process.exit(1); }
