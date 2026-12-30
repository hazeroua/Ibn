/**
 * Ce que l'on entend de l'orage : la pluie, et le tonnerre qui suit l'éclair à la vitesse du son. De vraies prises (audio/table.js).
 */
export function creerSonOrage(ctx) {
  let attente = 0, doux = 1;
  ctx.evenements.on('eclair', ({ distance, force }) => ctx.son?.jouer('tonnerre', { volume: Math.min(1.1, 0.35 + force * 0.8) * doux, distance, delai: Math.min(9, distance / 340), pan: (Math.random() - 0.5) * 0.9, ambiant: true }));
  return {
    maj(dt) {
      if ((attente -= dt) > 0) return; attente = 0.2; const M = ctx.son?.moteur; if (!M?.tenir) return;
      // La prière passe avant tout : l'orage se tient en retrait. Sous un toit, la pluie s'éloigne.
      doux += ((ctx.priere?.enCours ? 0.3 : 1) - doux) * 0.1; const c = ctx.camera.position, abri = ctx.meteo.pluie > 0.02 && ctx.collisions.plafond(c.x, c.y, c.z) < 60;
      M.tenir('pluie', 'pluie', ctx.meteo.pluie * doux * (abri ? 0.45 : 1), 0, 0.8);
    },
  };
}
