/**
 * Le public de Bou Saïd : de vrais habitants, prêtés par la ville (vivant/figurants.js), sur les trente places posées par DÉCORS
 * (tunis.decors.badauds) : par terre, sur les bancs, perchés, debout. Ils partent prier ou s'abriter, puis reviennent. [F]
 */
const SOL = 12, CENTRE = { x: 38, z: 4.5 }, LOIN = 60;
const GESTES = { terre: ['reflechir', null, 'montrer', null], assis: ['parler', null, 'reflechir', null], perche: ['montrer', null, 'rire', null], debout: ['parler', 'reflechir', null, 'montrer', null] };

/** @param {object} m moteur du récit */
export function creerBadauds(m) {
  const { ctx } = m, fiches = []; let tic = 0, humeur = null;
  const preteur = () => ctx.vivant?.parties?.figurants, places = () => ctx.tunis?.decors?.badauds;
  /** Combien viennent écouter : le matin on s'attroupe, au duel on se bouscule, ensuite il reste les fidèles. */
  function voulus() {
    const r = m.rang(); if (r < m.rang('m2_matin')) return 0;
    return r < m.rang('m2_retour') ? 16 : r <= m.rang('m2_convaincre') ? 30 : r < m.rang('libre') ? 0 : 7;
  }
  function prendre(i, net) {
    const p = places()[i], perche = p.pose === 'perche', enfant = p.pose === 'terre' ? i % 3 !== 2 : perche && i % 2 === 0;
    // Perché : un sur deux se tient debout pour mieux voir, l'autre s'assoit en tailleur sur sa caisse
    const f = preteur().prendre({ x: p.x, z: p.z, angle: p.angle, assis: p.pose === 'terre' ? true : p.pose === 'assis' ? p.y : perche && i % 2 === 1, tenue: enfant ? 'gamin' : null, gestes: GESTES[p.pose], rythme: 6 }, net);
    if (f && perche) { f.g.poste.y = SOL + p.y; if (net) f.g.y = SOL + p.y; } return f;
  }
  return {
    get nombre() { let n = 0; for (const f of fiches) if (f && preteur()?.arrive(f)) n++; return n; },
    /** Écran noir : tout le monde est déjà là, serré, quand l'image revient. */
    remplir() {
      const P = preteur(), L = places(); if (!P || !L || ctx.priere?.enCours) return; const n = Math.min(voulus(), L.length);
      for (let i = 0; i < n; i++) { const f = fiches[i]; if (f && P.arrive(f)) continue; if (f) P.rendre(f); fiches[i] = prendre(i, true); }
    },
    /** Un passant s'est planté entre les deux parleurs : il recule parmi les curieux. À n'appeler que dans le noir ou sur un changement de plan. */
    degager(a, b) {
      const gens = ctx.pnj.foule?.gens ?? [], C = ctx.collisions, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let n = 0;
      for (const g of gens) {
        if (!g.etat || g.scene || g.poste || Math.abs(g.y - a.y) > 1.5) continue;
        const s = (g.x - a.x) * ux + (g.z - a.z) * uz, t = (g.x - a.x) * -uz + (g.z - a.z) * ux; if (s < -0.5 || s > l + 0.5 || Math.abs(t) > 1.35) continue;
        place: for (let r = 2.4; r < 6; r += 0.4) for (const c of t < 0 ? [-1, 1] : [1, -1]) {
          const x = a.x - uz * r * c, z = a.z + ux * r * c; if (!C.libre(x, a.y + 0.1, z, 0.3, 1.5) || gens.some((q) => q !== g && q.etat && Math.hypot(q.x - x, q.z - z) < 0.75)) continue;
          if (g.halte) { if (g.halte.pris === g) g.halte.pris = null; g.halte = null; } g.assis = false; g.etat = 1; g.n = 0; g.pause = 40; g.vitesse = 0; g.x = x; g.z = z; g.angle = Math.atan2(b.x - x, b.z - z); n++; break place;
        }
      }
      return n;
    },
    /** 'attentive' | 'hilare' | 'convaincue' | 'inquiete' | null. */
    reagir(h) { humeur = h; ctx.pnj.foule?.(h ? CENTRE : null, h); },
    maj(dt) {
      if ((tic -= dt) > 0) return; tic = 0.8; const P = preteur(), L = places(); if (!P || !L) return;
      const j = ctx.joueur.position, calme = !ctx.priere?.enCours && !(ctx.meteo?.pluie > 0.15), n = Math.min(voulus(), L.length), net = Math.hypot(j.x - CENTRE.x, j.z - CENTRE.z) > LOIN || ctx.interface.opaciteFondu > 0.9;
      let quota = net ? 30 : 4;
      for (let i = 0; i < L.length; i++) {
        const f = fiches[i], la = f && P.pris.get(f.g) === f; if (f && !la) fiches[i] = null;
        if (i >= n) { if (la) { P.rendre(f); fiches[i] = null; } continue; }
        if (!la && calme && quota-- > 0) fiches[i] = prendre(i, net);
      }
      if (humeur && m.courante()?.type !== 'duel') { humeur = null; ctx.pnj.foule?.(null); }
    },
  };
}
