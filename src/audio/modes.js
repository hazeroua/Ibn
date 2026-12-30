/**
 * Modes. Les hauteurs sont en centièmes de demi-ton au-dessus de la tonique.
 *
 * Ces valeurs suivent l'usage oriental moderne le plus courant ; l'intonation réelle varie d'une ville et
 * d'un maître à l'autre, et l'on ignore celle du XIVe siècle. C'est donc une évocation [P], pas une reconstitution.
 */

export const MODES = {
  rast: [0, 204, 355, 498, 702, 906, 1055],
  bayati: [0, 150, 294, 498, 702, 792, 996],
  saba: [0, 150, 294, 398, 702, 792, 996],
  // Cousins tunisiens (tubû')
  dhil: [0, 204, 355, 498, 702, 906, 996],        // rast à septième basse
  hsin: [0, 150, 294, 498, 702, 853, 996],        // bayati à sixte haute
  asbain: [0, 112, 386, 498, 702, 853, 1018],     // hijaz à sixte haute
  rasd: [0, 204, 294, 498, 702, 906, 996],        // couleur bédouine, presque à cinq sons
};

/** Hauteur d'un degré (0 = tonique, 7 = octave, négatif = en dessous), en hertz. */
export function hertz(tonique, mode, degre) {
  const g = MODES[mode] || MODES.rast, o = Math.floor(degre / 7);
  return tonique * Math.pow(2, o + g[degre - 7 * o] / 1200);
}

/** Ornements reconnus après un degré : voir `lirePhrase`. */
const ORNEMENTS = { '~': 'tremolo', '^': 'mordant', v: 'appui', '/': 'glisse', x: 'etouffe', '!': 'accent', _: 'lie', '%': 'chante' };
const memoire = new Map();

/**
 * Lit une phrase écrite « degré[ornements]:durée ».
 *   ~ trémolo ou long vibrato · ^ mordant supérieur · v appui par en dessous · / glissé depuis la note d'avant
 *   x étouffée · ! accentuée · _ liée · % chantée (vibrato ample) · r silence · | barre, ignorée
 */
export function lirePhrase(texte) {
  let p = memoire.get(texte);
  if (p) return p;
  p = []; let t = 0;
  for (const mot of texte.trim().split(/\s+/)) {
    if (mot === '|') continue;
    const m = /^(r|-?\d+)([~^v/x!_%]*):(\d*\.?\d+)$/.exec(mot);
    if (!m) throw new Error(`Phrase illisible : « ${mot} » dans « ${texte} »`);
    const n = { deg: m[1] === 'r' ? null : +m[1], t, d: +m[3] };
    for (const c of m[2]) n[ORNEMENTS[c]] = true;
    p.push(n); t += n.d;
  }
  p.duree = t; memoire.set(texte, p);
  return p;
}
