/**
 * Ce qui reste à traduire. Lit tout le code, y repère les phrases que le joueur peut voir, et les cherche dans src/langue/ar/.
 *   node outils/langue_manquants.mjs            compte et liste, fichier par fichier
 *   node outils/langue_manquants.mjs --tout     toutes les phrases trouvées, traduites ou non
 *   node outils/langue_manquants.mjs --modele   au format du lexique, prêt à remplir
 *   node outils/langue_manquants.mjs --inutiles les traductions dont la phrase française a changé ou disparu
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FICHIERS, lire, nette, trouver } from '../src/langue/lexique.js';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..'), options = new Set(process.argv.slice(2));
/** Dossiers dont aucune phrase n'arrive à l'écran, ou bancs d'essai. */
const IGNORES = /^(langue|audio)\/|^monde\/(decors|damas)|^regions\/(fes\/metiers|route\/scenes)\.js$|^vivant\/(journee|pluie|traces|vivant)\.js$|ville\/(absences|lampions)\.js$|lanterne_lumiere|cheval_jupon\.js$|^coeur\/(ombres|rendu\/bois_feu)\.js$|^monde\/bassins\.js$|^regions\/masque\.js$|^vivant\/objets_vifs\/(eau|lieux|paille|reserve)\.js$|\/demo|demo_|(^|\/)(atelier|maquette|banc)[^/]*\.js$|personnages\/corps\/|batiments\/maquette/;
/** Clés dont la valeur est lue par le joueur, même quand elle tient en un mot. */
const CLES = 'texte t nom titre sous mot detail objectif invite note carnet su rachid rachidFin gain phrase ligne dos pluriel dit apres textes voix mission abandon lignes'.split(' ');
const CLES_PRES = new RegExp(`(?:^|[{,\\s])(${CLES.join('|')}):\\s*(\\[[^\\]]*)?$`);
/** Appels dont les textes arrivent à l'écran. */
const APPELS = /\b(rumeur|encre|objectif|detailObjectif|invite|suggerer|carton|ouvrirCarton|dire|bouton|ligneChoix|ligneGlissiere|avancement|aide|tr|D|moi|P|F|H|f|pense|ligne|depart|parle|crie|annoncer|dit|bulle)\($/;
/** Petits mots français qui prouvent qu'une suite de mots est une phrase. */
const FRANCAIS = /(^|[\s«])(le|la|les|un|une|des|du|de|et|est|à|au|aux|en|on|il|elle|je|tu|ne|pas|que|qui|pour|dans|sur|avec|ce|ça|mon|ma|ton|ta|son|sa|plus|vous|nous|ils)([\s,.!?…»]|$)|[a-zà-ÿ]’[a-zà-ÿ]/i;

/** Découpe un fichier : chaque chaîne avec ce qui la précède. Les morceaux calculés deviennent {x1}, {x2}… */
function chaines(source) {
  const l = [], n = source.length; let i = 0, avant = '';
  const pousse = (c) => { avant = (avant + c).slice(-60); };
  function gabarit() {
    let s = '', k = 0; i++;
    while (i < n && source[i] !== '`') {
      if (source[i] === '\\') { s += source[i + 1] === 'n' ? '\n' : source[i + 1]; i += 2; continue; }
      if (source[i] === '$' && source[i + 1] === '{') { i += 2; s += `{x${++k}}`; code('}'); i++; continue; }
      s += source[i++];
    }
    i++; return s;
  }
  function chaine(c) {
    let s = ''; i++;
    while (i < n && source[i] !== c) {
      if (source[i] !== '\\') { s += source[i++]; continue; }
      const e = source[i + 1]; if (e === 'u') { s += String.fromCharCode(parseInt(source.slice(i + 2, i + 6), 16)); i += 6; } else { s += e === 'n' ? '\n' : e; i += 2; }
    }
    i++; return s;
  }
  function motif() {
    let cl = false; i++;
    while (i < n && (source[i] !== '/' || cl)) { if (source[i] === '\\') i++; else if (source[i] === '[') cl = true; else if (source[i] === ']') cl = false; i++; }
    i++;
  }
  function code(fin) {
    let prof = 0;
    while (i < n) {
      const c = source[i], d = source[i + 1];
      if (fin && c === fin && prof === 0) return;
      if (c === '{') prof++; else if (c === '}') prof--;
      if (c === '/' && d === '/') { while (i < n && source[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i = source.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && /(^|[=(,:;!&|?{}[]|return|=>)\s*$/.test(avant)) { motif(); pousse('/r/'); continue; }
      if (c === "'" || c === '"') { l.push([chaine(c), avant]); pousse("'s'"); continue; }
      if (c === '`') { const a = avant; l.push([gabarit(), a]); pousse("'g'"); continue; }
      if (!/\s/.test(c) || !/\s$/.test(avant)) pousse(c);
      i++;
    }
  }
  code(null); return l;
}

/** Touches du clavier et noms de police : jamais lus par le joueur. */
const TECHNIQUES = /^(Space|Enter|Escape|Backspace|Tab|Alt|Amiri.*|Arabe|Z Q S D|(Arrow|Key|Shift|Numpad|Digit)\w*)$/;

function visible(s, avant, f) {
  if (/console\.\w+\($|Error\($|import\($|from $|querySelector(All)?\($|createElement\($|add\($|toggle\($|matchMedia\($|font = $|cssText = $/.test(avant)) return false;
  if (/[{};]\s*\n|gl_|uniform |varying |vec[234]|#include|^\s*[.#][\w-]+|rgba?\(|\d(rem|px|vh|vw)\b|^[MmLlHhVvCcSsQqTtAaZz][\d\s.,-]+/.test(s)) return false;
  if (!/\p{L}/u.test(s) || /\p{Script=Arabic}/u.test(s)) return false;
  if (TECHNIQUES.test(s)) return false;
  // Un mot seul ou un nom propre (« Nord », « Carthage », « Un pèlerin en retard »)
  if (/^[A-ZÀ-Ý][\p{L}’-]+( [\p{L}’-]+)*[.!?…]?$/u.test(s) && !/^[A-Z][A-Z_]+$/.test(s) && (/^(interface|voyage|recit|regions|personnages)\//.test(f) && (/[ ’À-ÿ]|-/.test(s) || /^(interface|voyage)\//.test(f)))) return true;
  const cle = CLES_PRES.test(avant);
  if (/^[\w./:@-]+$/.test(s) && !/^[A-Z][a-z]+\.?$/.test(s)) return cle && /[A-Z]/.test(s[0]) && !/[_/]/.test(s);
  if (cle && /[A-Za-zÀ-ÿ]{2}/.test(s)) return /[A-ZÀ-Ý’.!?…\s]/.test(s);
  if (APPELS.test(avant)) return /[A-ZÀ-Ý ’]/.test(s);
  if (/^[«…]?\s*[A-ZÀ-Ý][\p{L}\d’ ,;:«»….!?-]+[.!?…]( »)?$/u.test(s)) return true;   // une majuscule, un point : une phrase
  return FRANCAIS.test(s) && /\s/.test(s);
}

/** @returns {Map<string, string[]>} fichier -> phrases que le joueur peut voir */
export function releve() {
  const par = new Map();
  const fichiers = readdirSync(join(RACINE, 'src'), { recursive: true }).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.js') && !IGNORES.test(f)).sort();
  for (const f of fichiers) {
    const vus = new Set();
    for (const [s, avant] of chaines(readFileSync(join(RACINE, 'src', f), 'utf8'))) {
      if (!visible(s, avant, f)) continue;
      // Du HTML : chaque morceau de texte entre deux balises arrive seul à l'écran
      for (const m of /<\w/.test(s) ? s.replace(/<[^>]*>/g, '\u0001').split('\u0001') : [s]) {
        const p = nette(m); if (/\p{L}{2}/u.test(p.replace(/\{x\d+\}/g, '')) && !/^[a-z-]+$/.test(p)) vus.add(p);
      }
    }
    if (vus.size) par.set(f, [...vus]);
  }
  return par;
}

export const lexique = () => lire(FICHIERS.map((f) => join(RACINE, 'src/langue/ar', `${f}.txt`)).filter(existsSync).map((f) => readFileSync(f, 'utf8')));

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const lex = lexique(), par = releve(), vues = new Set(), sortie = []; let total = 0, faits = 0;
  const proteger = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Un {x1} trouvé dans le code correspond à n'importe quel {nom} du lexique
  const libres = new Set(lex.modeles.map((m) => m.motif.source));
  const connue = (p) => (/\{x\d+\}/.test(p) && libres.has(`^${p.split(/\{x\d+\}/).map(proteger).join('(.+?)')}$`)) || trouver(lex, p) !== undefined;
  for (const [f, l] of par) {
    const reste = l.filter((p) => { if (vues.has(p)) return false; vues.add(p); total++; const ok = connue(p); if (ok) faits++; return options.has('--tout') || !ok; });
    if (reste.length) sortie.push(options.has('--modele') ? `# ${f}\n\n${reste.map((p) => `${p}\n= `).join('\n\n')}\n` : `\n${f} (${reste.length})\n${reste.map((p) => `  ${p}`).join('\n')}`);
  }
  if (options.has('--inutiles')) console.log([...lex.exactes.keys()].filter((k) => !vues.has(k)).join('\n'));
  else {
    console.log(sortie.join('\n'));
    if (!options.has('--modele')) console.log(`\n${faits} phrases traduites sur ${total}. Il en reste ${total - faits}, affichées en français en attendant.`);
  }
}
