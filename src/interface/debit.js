/**
 * Le débit de la parole. Il n'y a pas de voix : c'est le texte qui respire à leur place.
 * Les mots arrivent à l'allure de celui qui parle, et s'arrêtent où il reprendrait son souffle.
 */
/** Caractères par seconde. */
const ALLURES = { abili: 25, vieux: 25, abd_salam: 21, rachid: 38, bousaid: 33, hamdan: 35, gardienne: 26, chef: 22, crieur: 36, enfant: 34, tamerlan: 16, vieil_ibn: 20, vieux_rachid: 18, recit: 25 };
const ORDINAIRE = 30;
/** Silence après un mot, en secondes. */
const SOUFFLES = [[/…$/, 0.6], [/[.!?؟](\s?»)?$/, 0.42], [/[;:؛]$/, 0.3], [/[,،]$/, 0.17]];

/**
 * @param {string} texte @param {string|null} qui
 * @returns {{duree:number, lu(t:number):number, parle(t:number):boolean}}
 *   duree : temps pour tout dire · lu(t) : nombre de caractères montrés · parle(t) : les lèvres bougent-elles ?
 */
export function debit(texte, qui) {
  const allure = (ALLURES[qui || 'recit'] || ORDINAIRE) * (/[ء-ي]/.test(texte) ? 0.8 : 1), fins = [], debuts = [], tus = [];
  let t = 0; const mots = texte.matchAll(/\S+\s*/g);
  for (const m of mots) {
    const mot = m[0].trimEnd(), seul = /^[.,;:!?…»«]+$/.test(mot);
    debuts.push(t); fins.push(m.index + m[0].length); t += seul ? 0 : (mot.length + 1) / allure; tus.push(t);
    const s = SOUFFLES.find(([r]) => r.test(mot)); if (s) t += s[1] * Math.min(1.35, ORDINAIRE / allure);
  }
  const duree = tus.length ? tus[tus.length - 1] : 0;
  let i = 0;
  const avancer = (x) => { if (i && x < debuts[i]) i = 0; while (i < debuts.length - 1 && x >= debuts[i + 1]) i++; };
  return {
    duree,
    lu(x) { if (!fins.length || x >= duree) return texte.length; avancer(x); return fins[i]; },
    parle(x) { if (!fins.length || x >= duree) return false; avancer(x); return x < tus[i]; },
  };
}
/** Temps pour qu'un passant pressé lise la phrase jusqu'au bout. */
export const tempsDeLecture = (texte, qui) => Math.max(2.6, debit(texte, qui).duree + 1.6);
