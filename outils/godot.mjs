/**
 * Godot sans fenêtre, pour vérifier le jeu sans rien ouvrir sur l'ordinateur de l'auteur.
 *
 *   node outils/godot.mjs importer                          prépare les ressources
 *   node outils/integrite.mjs                              contrôle long des villes après fabrication
 *   node outils/godot.mjs verifier                          importe, puis charge tous les scripts et toutes les scènes
 *   node outils/godot.mjs lancer [res://scene.tscn] [s]     joue s secondes de jeu, aussi vite que possible
 *   node outils/godot.mjs script res://outils/x.gd [...]    lance un script d'outil
 *   node outils/godot.mjs doc <Classe> [mot]                la documentation du moteur, hors ligne
 *
 * Une seule commande à la fois sur le projet : les autres attendent leur tour. Moteur : dossier `.moteur/`, hors du dépôt.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url)), MOTEUR = path.join(RACINE, '.moteur'), JEU = path.join(RACINE, 'jeu'), VERROU = path.join(MOTEUR, 'occupe'), DOC = path.join(MOTEUR, 'extension_api.json');
const exe = existsSync(MOTEUR) && readdirSync(MOTEUR).find((f) => /^Godot.*console.*(exe|64)$/.test(f)), [quoi, ...reste] = process.argv.slice(2), dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
if (!exe) { console.error('Godot manque dans .moteur/ (voir README).'); process.exit(2); }

function vivant(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
/** Attend son tour, quatre minutes au plus. */
function prendre() {
  for (const fin = Date.now() + 240000; Date.now() < fin; dormir(500)) {
    try { mkdirSync(VERROU); writeFileSync(path.join(VERROU, 'pid'), String(process.pid)); return; } catch { /* occupé */ }
    try { const pid = +readFileSync(path.join(VERROU, 'pid'), 'utf8'); if (!vivant(pid)) rmSync(VERROU, { recursive: true, force: true }); } catch { try { if (Date.now() - statSync(VERROU).mtimeMs > 10000) rmSync(VERROU, { recursive: true, force: true }); } catch { /* libéré entre-temps */ } }
  }
  console.error('Godot est resté occupé quatre minutes.'); process.exit(3);
}
/** Toujours `--headless` : aucune fenêtre, aucun son. */
function godot(args, secondes = 100) {
  const r = spawnSync(path.join(MOTEUR, exe), ['--headless', ...args], { cwd: RACINE, encoding: 'utf8', timeout: secondes * 1000, maxBuffer: 1 << 28 }), s = `${r.stdout ?? ''}${r.stderr ?? ''}`.split(/\r?\n/).filter((l) => l.trim() && !/^Godot Engine v|^\s*$/.test(l));
  if (r.error?.code === 'ETIMEDOUT') s.push(`ERREUR : arrêté après ${secondes} s`); return { code: r.status, lignes: s };
}
const mauvaises = (l) => l.filter((x) => /ERROR|ERREUR|WARNING: .*(leak|null)|Parse Error|Invalid|at: /.test(x));
/** Une même erreur répétée ne s'écrit qu'une fois, avec son nombre : le verdict reste lisible. */
function regrouper(lignes) {
  const blocs = [], vus = new Map();
  for (const l of lignes) {
    if (/^\s/.test(l) && blocs.at(-1)?.erreur) { blocs.at(-1).texte.push(l); continue; }
    blocs.push({ erreur: /ERROR|WARNING/.test(l), texte: [l], fois: 1 });
  }
  return blocs.filter((b) => {
    if (!b.erreur) return true;
    const cle = b.texte.join('\n').replace(/\d+/g, '#'), deja = vus.get(cle);
    if (deja) { deja.fois++; return false; }
    vus.set(cle, b); return true;
  }).flatMap((b) => (b.fois > 1 ? [...b.texte, `   (${b.fois} fois, aux nombres près)`] : b.texte));
}

if (/display-driver|rendering-driver|--editor|^-e$/.test(reste.join(' '))) { console.error('Sans fenêtre seulement.'); process.exit(2); }
prendre(); let code = 0;
try {
  if (quoi === 'importer') { const r = godot(['--path', JEU, '--import']); console.log(mauvaises(r.lignes).slice(0, 60).join('\n') || 'import : aucune erreur'); code = mauvaises(r.lignes).length ? 1 : 0; }
  else if (quoi === 'integrite') {
    // Une seule réservation pour l'import, la marche et le relevé.
    const commandes = [];
    if (reste.includes('--grille')) commandes.push(['-s','res://ville/outils/three/importer_three.gd','--','--grille']);
    if (reste.includes('--secours')) commandes.push(['res://ville/outils/integrite/essai_secours.tscn','--fixed-fps','60','--quit-after','90']);
    if (reste.includes('--charge')) for(const temoin of [true,false,false,true])
      commandes.push(['res://ville/outils/integrite/releve.tscn','--','--charge',...(temoin?['--avant']:[])]);
    if (reste.includes('--assembler')) commandes.push(['-s','res://ville/outils/three/importer_three.gd','--','--assembler']);
    if (!reste.includes('--seul')) commandes.push(['res://ville/outils/integrite/releve.tscn','--fixed-fps','60','--quit-after','20','--',...reste]);
    if (reste.includes('--trajets')) commandes.push(['res://ville/outils/essai_ville.tscn','--fixed-fps','30','--quit-after','4500']);
    if (reste.includes('--photos')) commandes.push(['res://ville/outils/photos_integrite.tscn','--fixed-fps','30','--quit-after','2700']);
    for (const args of commandes) {
      const debut=Date.now();
      const r=godot(['--path',JEU,...args],args[0].includes('photos')?90:args[0].includes('essai_ville')?180:60);
      console.log(regrouper(r.lignes).slice(-45).join('\n'));
      const erreurs=mauvaises(r.lignes.filter(l=>!/Failed to read the root certificate store|at: get_system_ca_certificates/.test(l)));
      console.log('Durée moteur, arrêt compris',args[0],Date.now()-debut,'ms');
      if(args[0].includes('essai_ville')&&!r.lignes.some(l=>l.includes('essai ville : tout passe'))){code=1;break;}
      if(args[0].includes('photos')&&(!r.lignes.some(l=>l.includes('Huit vues en'))||r.lignes.filter(l=>/^int-[1-8]\.jpg /.test(l)).length!==8)){code=1;break;}
      if(args[0].includes('essai_secours')&&!r.lignes.some(l=>l.includes('Secours validé'))) {code=1;break;}
      if (erreurs.length||r.code!==0||args[0].includes('releve')&&!r.lignes.some(l=>l.startsWith(reste.includes('--charge')?'Montage ':reste.includes('--marche')?'Marches ':'Relevé '))) {code=1;break;}
    }
  }
  else if (quoi === 'verifier') { const a = godot(['--path', JEU, '--import']), b = godot(['--path', JEU, '-s', 'res://outils/verifier.gd']), m = [...mauvaises(a.lignes), ...mauvaises(b.lignes)]; console.log([...m.slice(0, 60), ...b.lignes.filter((l) => /^verifier/.test(l)), `erreurs : ${m.length}`].join('\n')); code = m.length ? 1 : 0; }
  else if (quoi === 'lancer') { const scene = reste.find((x) => x.startsWith('res://')), s = Number(reste.find((x) => /^\d+$/.test(x)) ?? 20), r = godot(['--path', JEU, ...(scene ? [scene] : []), '--fixed-fps', '30', '--quit-after', String(s * 30), '--', ...reste.filter((x) => x.startsWith('--'))]); if (reste.includes('--essai') && !r.lignes.some((l) => l.startsWith('essai : '))) r.lignes.push('ERREUR : essai coupé avant son verdict, donner plus de secondes'); if (scene?.includes('/essais/') && !r.lignes.some((l) => l.startsWith('VERDICT'))) r.lignes.push('ERREUR : essai sans verdict, donner plus de secondes'); const L = regrouper(r.lignes); console.log(L.slice(0, 40).concat(L.length > 90 ? ['…', ...L.slice(-50)] : L.slice(40)).join('\n')); console.log('erreurs :', mauvaises(r.lignes).length, '| sortie', r.code); code = r.code || (mauvaises(r.lignes).length ? 1 : 0); }
  else if (quoi === 'script') { const r = godot(['--path', JEU, '-s', ...reste]); console.log(r.lignes.slice(-200).join('\n')); code = r.code ?? 1; }
  else if (quoi === 'doc') {
    if (!existsSync(DOC)) spawnSync(path.join(MOTEUR, exe), ['--headless', '--dump-extension-api-with-docs'], { cwd: MOTEUR, timeout: 100000 });
    const A = JSON.parse(readFileSync(DOC, 'utf8')), T = [...A.classes, ...A.builtin_classes], net = (t) => (t ?? '').replace(/\[\/?(codeblocks?|gdscript|csharp|b|i|code|param|member|method|constant|enum|signal|url[^\]]*)\]/g, '').replace(/\s+/g, ' ').trim(), mot = reste[1]?.toLowerCase();
    let c = T.find((x) => x.name.toLowerCase() === (reste[0] ?? '').toLowerCase());
    if (!c) console.log('Classes proches :', T.map((x) => x.name).filter((n) => n.toLowerCase().includes((reste[0] ?? '').toLowerCase())).slice(0, 80).join(', '));
    else {
      const type = (m) => m.return_value?.type ?? m.return_type ?? 'void', args = (m) => (m.arguments ?? []).map((a) => a.name + ': ' + a.type + (a.default_value !== undefined ? ' = ' + a.default_value : '')).join(', '), L = [];
      for (let k = c; k; k = mot ? T.find((x) => x.name === k.inherits) : null) for (const [q, l] of [['prop', k.properties ?? k.members], ['fonc', k.methods], ['signal', k.signals], ['enum', k.enums?.flatMap((e) => e.values)]]) for (const m of l ?? []) if (!mot || m.name.toLowerCase().includes(mot)) L.push(`${q} ${k.name}.${m.name}${q === 'fonc' || q === 'signal' ? '(' + args(m) + ') -> ' + type(m) : q === 'prop' ? ': ' + m.type : ' = ' + m.value}  ${net(m.description).slice(0, mot ? 700 : 130)}`);
      console.log(`${c.name} < ${c.inherits ?? ''}\n${net(c.description).slice(0, mot ? 300 : 1800)}\n` + L.join('\n').slice(0, 14000));
    }
  } else console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
} finally { rmSync(VERROU, { recursive: true, force: true }); }
process.exit(code);
