/** Les touches que le joueur connaît déjà : on ne les lui rappelle plus. Gardé d'une partie à l'autre. */
const CLE = 'ibn.appris';
/** Touche affichée -> [entrée du jeu, nombre d'usages pour la savoir]. */
const TOUCHES = { 'Z Q S D': ['avant', 2], Maj: ['courir', 3], Espace: ['saut', 3], E: ['action', 4], C: ['observer', 2], F: ['monter', 2], H: ['siffler', 1], Tab: ['carnet', 1], M: ['carte', 1] };

export function creerAppris(ctx) {
  let n = {}; const avant = {};
  try { n = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch { /* stockage indisponible */ }
  const noter = (t) => { n[t] = (n[t] || 0) + 1; if (n[t] <= 5) try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* idem */ } };
  return {
    noter,
    /** Cette touche est-elle connue ? */
    sait: (t) => (n[t] || 0) >= (TOUCHES[t]?.[1] ?? 2),
    /** @param {boolean} joue on est dans le jeu, pas dans un menu @param {boolean} invite une action est proposée */
    maj(joue, invite) {
      const e = ctx.entrees; if (!e) return;
      for (const t in TOUCHES) {
        const v = !!e[TOUCHES[t][0]], f = v && !avant[t]; avant[t] = v;
        if (f && joue && (t !== 'E' || invite) && (n[t] || 0) < 6) noter(t);
      }
    },
  };
}
