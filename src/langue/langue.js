/**
 * La langue du jeu. Tout est écrit en français dans le code ; l'arabe arrive au moment d'afficher.
 *
 *   tr('Reprendre')        -> « متابعة » si l'on joue en arabe, sinon la phrase telle quelle
 *   ctx.langue = { code, t(texte), changer(code), enseigne(texte, style), manquantes }
 *
 * Une phrase sans traduction s'affiche en français, sans erreur ; `node outils/langue_manquants.mjs` en donne la liste.
 */
import { FICHIERS, lire, trouver } from './lexique.js';
import { enseigne, LIEUX } from './enseignes.js';

const CLE = 'ibn.langue';
export const LANGUES = { fr: { nom: 'Français', sens: 'ltr' }, ar: { nom: 'العربية', sens: 'rtl' } };

let code = 'fr', lexique = null, chargement = null;
const vers = new Map(), sources = new Map(), manquantes = new Set(), abonnes = new Set();

/** Joue-t-on dans une langue qui s'écrit de droite à gauche ? */
export const rtl = () => code === 'ar';
/** La ponctuation qui suit un nom : « Rachid : » en français, « رشيد: » en arabe. */
export const deuxPoints = () => (code === 'ar' ? ': ' : ' : ');

/** Une parole citée : « comme ça » en français, «هكذا» en arabe, sans espaces. Déjà entre guillemets, elle reste telle quelle ; une citation à l'intérieur passe entre “ ”. */
export function citer(t) {
  if (/^«[^«»]*»$/.test(t)) return t;
  const d = String(t).replace(/«\s?/g, '“').replace(/\s?»/g, '”');
  return code === 'ar' ? `«${d}»` : `« ${d} »`;
}

/** Traduit une phrase au moment de l'afficher. Appelable à chaque image : une phrase déjà vue ne coûte qu'une lecture. */
export function tr(texte) {
  if (code === 'fr' || !lexique || !texte) return texte;
  let v = vers.get(texte); if (v !== undefined) return v;
  if (typeof texte !== 'string' || texte.length < 2 || !/\p{Script=Latin}/u.test(texte)) return texte;   // une touche reste une touche
  v =trouver(lexique, texte);
  if (v === undefined) { manquantes.add(texte); v = texte; }
  if (vers.size > 4000) vers.clear();                                // les phrases à nombres ne s'entassent pas
  vers.set(texte, v); if (v !== texte) sources.set(v, texte); return v;
}

function charger() {
  return (chargement ??= Promise.all(FICHIERS.map((f) => fetch(new URL(`ar/${f}.txt`, import.meta.url)).then((r) => (r.ok ? r.text() : '')).catch(() => '')))
    .then((t) => { lexique = lire(t); }));
}

/** Retraduit ce qui est déjà à l'écran, mot pour mot : le joueur change de langue sans rien rouvrir. */
export function retraduire(racine) {
  const p = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), l = []; while (p.nextNode()) l.push(p.currentNode);
  for (const n of l) { const s = n.nodeValue.trim(); if (!s) continue; const v = tr(sources.get(s) ?? s); if (v !== s) n.nodeValue = v; }
}

function habiller() {
  document.documentElement.lang = code; document.documentElement.classList.toggle('rtl', rtl());
  for (const r of document.querySelectorAll('#ibn, #chargement')) { r.dir = LANGUES[code].sens; r.lang = code; retraduire(r); }
  document.title = tr('IBN — Tunis, 1347');
}

/** Change de langue tout de suite, et s'en souvient. */
export async function changer(neuf) {
  if (!LANGUES[neuf] || neuf === code) return;
  if (neuf !== 'fr') await charger();
  code = neuf; vers.clear();
  try { localStorage.setItem(CLE, neuf); } catch { /* stockage indisponible */ }
  habiller(); for (const f of abonnes) f(code);
}
export const langue = () => code;

/** À appeler tout au début, avant le premier mot affiché. */
export async function preparer() {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('langue.css', import.meta.url).href; document.head.append(l);
  let voulue = new URLSearchParams(location.search).get('langue');
  if (!LANGUES[voulue]) try { voulue = localStorage.getItem(CLE); } catch { voulue = 'fr'; }
  if (voulue && voulue !== 'fr' && LANGUES[voulue]) { await charger(); code = voulue; habiller(); }
}

export async function creerLangue(ctx) {
  await preparer();
  abonnes.add((c) => ctx.evenements?.emettre('langue', c));
  return {
    get code() { return code; }, get rtl() { return rtl(); }, t: tr, changer, LANGUES,
    /** Une phrase restée en français pendant cette partie y laisse son nom. */
    manquantes, enseigne, LIEUX,
  };
}
