/**
 * Ce qui reste en place mais répond à la main : volets, coffres, couvercles, heurtoirs, tour et meule, lampes et feux, fontaine et puits,
 * étoffes que l'on tâte, bêtes que l'on caresse, charrette que l'on pousse. Un appareil = { x, y, z, rayon, mot(), faire(outils), maj?(dt) }.
 */
const doux = (u) => u * u * (3 - 2 * u), SOL = 12;

export function creerAppareils(ctx, reserve, { traces, eau, dire }) {
  const liste = [], animes = [], J = ctx.joueur;
  const ajouter = (a) => { liste.push(a); if (a.maj) animes.push(a); return a; };
  const face = (l, d) => ({ x: l.x + Math.sin(l.a) * d, z: l.z + Math.cos(l.a) * d });
  const local = (l, u, v) => ({ x: l.x + u * Math.cos(l.a) + v * Math.sin(l.a), z: l.z - u * Math.sin(l.a) + v * Math.cos(l.a) });

  const fabriques = {
    /** Une fenêtre basse et ses deux battants. La nuit, une lampe brûle derrière. */
    volets(l, { h = 0.95, ouvert = 0 } = {}) {
      const y = SOL + h, cadre = reserve.piece('cadre'), g = reserve.piece('battant', 1.05), d = reserve.piece('battant', 0.95), G = local(l, -0.48, 0.07), D = local(l, 0.48, 0.07), F = face(l, 0.5), lampe = traces.lampe({ ...face(l, 0.16), y: y + 0.45, taille: 0.8, mur: l.a }); let k = ouvert, vise = ouvert; reserve.poser(cadre, l.x, y, l.z, l.a);
      const mettre = () => { reserve.poser(g, G.x, y, G.z, l.a - 2.75 * k); reserve.poser(d, D.x, y, D.z, l.a + Math.PI + 2.6 * k, 0, 0); }; mettre();
      return ajouter({ x: F.x, y: SOL, z: F.z, rayon: 1.35, mot: () => (vise ? 'Fermer' : 'Ouvrir'), async faire(M) { await M.tourner(l.x, l.z); M.geste('prendre'); await M.attendre(0.35); vise = vise ? 0 : 1; M.sonner('atterrissage', l.x, l.z, 0.5, 0.8, 'bois'); const a = k; await M.attendre(0.55, (u) => { k = a + (vise - a) * doux(u); mettre(); }); M.sonner('atterrissage', l.x, l.z, 0.6, 1.2, 'bois'); }, tic: 0, maj(dt) { if ((this.tic -= dt) > 0) return; this.tic = 0.5; const H = ctx.temps.heure; if (lampe) traces.allumer(lampe, k > 0.4 && (H > 18.6 || H < 1) ? 0.55 : 0); } });
    },
    /** Un coffre : le couvercle se lève, on regarde, on referme. */
    coffre(l) {
      const y = l.y ?? SOL, b = reserve.piece('coffre'), c = reserve.piece('coffre_couvercle'), A = local(l, 0, -0.23); let k = 0, vise = 0; reserve.poser(b, l.x, y, l.z, l.a); const mettre = () => reserve.poser(c, A.x, y + 0.39, A.z, l.a, -1.75 * k); mettre(); ctx.collisions.ajouterBoite({ x: l.x, y, z: l.z, lx: 0.86, ly: 0.42, lz: 0.46, rotY: l.a, marchable: true });
      const F = face(l, 0.45); return ajouter({ x: F.x, y, z: F.z, rayon: 1.3, mot: () => (vise ? 'Fermer' : 'Ouvrir'), async faire(M) { await M.tourner(l.x, l.z); M.geste('ramasser'); await M.attendre(0.5); vise = vise ? 0 : 1; M.sonner('boucle', l.x, l.z, 2); const a = k; await M.attendre(0.6, (u) => { k = a + (vise - a) * doux(u); mettre(); }); M.sonner('atterrissage', l.x, l.z, vise ? 0.4 : 0.8, 0.9, 'bois'); if (vise) dire('ibn', 'coffre'); } });
    },
    /** Une grande jarre d'olives sous son couvercle de bois. */
    couvercle(l) {
      const b = reserve.piece('grande_jarre'), c = reserve.piece('couvercle'); reserve.poser(b, l.x, SOL, l.z, l.a); ctx.collisions.ajouterCylindre({ x: l.x, y: SOL, z: l.z, r: 0.25, h: 0.86, marchable: false }); let k = 0; const mettre = () => { const s = Math.sin(k * Math.PI * 0.5), p = local(l, 0.33 * s, 0); reserve.poser(c, p.x, SOL + 0.862 + 0.16 * Math.sin(k * Math.PI), p.z, l.a, 0, -0.9 * s * (1 - 0.35 * s)); }; mettre();
      return ajouter({ x: l.x, y: SOL, z: l.z, rayon: 1.25, mot: () => 'Soulever', async faire(M) { await M.tourner(l.x, l.z); M.geste('prendre'); await M.attendre(0.35); M.sonner('atterrissage', l.x, l.z, 0.35, 1.5, 'bois'); await M.attendre(0.45, (u) => { k = doux(u); mettre(); }); M.geste('pencher'); dire('ibn', 'olives'); await M.attendre(1.5); await M.attendre(0.4, (u) => { k = 1 - doux(u); mettre(); }); M.geste(null); M.sonner('atterrissage', l.x, l.z, 0.6, 1.2, 'bois'); } });
    },
    /** Un heurtoir sur une vraie porte de la rue. Quelqu'un répond, sans ouvrir. */
    heurtoir(l) {
      const p = reserve.piece('platine'), h = reserve.piece('heurtoir'), Q = local(l, 0.22, 0.09), F = face(l, 0.6), y = SOL + 1.22; reserve.poser(p, Q.x, y, Q.z, l.a, Math.PI / 2); const mettre = (k) => reserve.poser(h, Q.x + Math.sin(l.a) * 0.02, y, Q.z + Math.cos(l.a) * 0.02, l.a, -k); mettre(0); let quand = -1;
      return ajouter({ x: F.x, y: SOL, z: F.z, rayon: 1.1, mot: () => 'Frapper', async faire(M) { await M.tourner(l.x, l.z); M.geste('prendre'); await M.attendre(0.35); for (let i = 0; i < 3; i++) { await M.attendre(0.2, (u) => mettre(0.75 * Math.sin(u * Math.PI))); M.sonner('atterrissage', l.x, l.z, 0.9, 1.6, 'bois'); M.sonner('marteau', l.x, l.z, 0.16, 0.8); } quand = 1.3; }, maj(dt) { if (quand > 0 && (quand -= dt) <= 0) dire('Derrière la porte', ctx.temps.heure > 21 || ctx.temps.heure < 5.5 ? 'porte_nuit' : 'porte'); } });
    },
    /** Tour du potier : on le lance, il file et ralentit. */
    tour(l) {
      const b = reserve.piece('tour_bati'), t = reserve.piece('tour_plateau'); reserve.poser(b, l.x, SOL, l.z, l.a); reserve.poser(t, l.x, SOL, l.z, l.a); ctx.collisions.ajouterBoite({ x: l.x, y: SOL, z: l.z, lx: 0.7, ly: 0.6, lz: 0.62, rotY: l.a, marchable: false }); let v = 0, a = 0;
      return ajouter({ x: l.x, y: SOL, z: l.z, rayon: 1.5, mot: () => (v < 6 ? 'Tourner' : null), async faire(M) { await M.tourner(l.x, l.z); M.geste('prendre'); await M.attendre(0.3); v = Math.min(13, v + 9); M.sonner('gravier', l.x, l.z, 1, 0.7); await M.attendre(0.4); }, maj(dt) { if (v < 0.02) return; v *= 1 - 0.28 * dt; if (v < 0.25) v = 0; a = (a + v * dt) % 6.2832; reserve.poser(t, l.x, SOL, l.z, l.a + a, 0.006 * Math.sin(a), 0); } });
    },
    meule(l) {
      const b = reserve.piece('meule_bas'), t = reserve.piece('meule_haut'); reserve.poser(b, l.x, SOL, l.z, l.a); reserve.poser(t, l.x, SOL, l.z, l.a); let a = 0;
      return ajouter({ x: l.x, y: SOL, z: l.z, rayon: 1.3, mot: () => 'Moudre', async faire(M) { await M.tourner(l.x, l.z); M.geste('accroupi', { boucle: true }); await M.attendre(0.45); const d = a; let son = 0; await M.attendre(2.6, (u, dt) => { a = d + 12 * doux(u); reserve.poser(t, l.x, SOL, l.z, l.a + a); if ((son -= dt) < 0) { son = 0.32; M.sonner('gravier', l.x, l.z, 1.2, 0.55); } }); ctx.particules?.emettre('poussiere', l.x, SOL + 0.12, l.z, 3, 0.35); M.geste(null); } });
    },
    /** Lampe à huile sur une tablette, au mur ou posée. */
    lampe(l, { h = 1.25, tablette = true } = {}) {
      const y = SOL + h, F = face(l, tablette ? 0.1 : 0), p = reserve.piece('lampe'); if (tablette) reserve.poser(reserve.piece('rebord'), l.x, y, l.z, l.a); reserve.poser(p, F.x, y, F.z, l.a); const feu = traces.lampe({ x: F.x + Math.sin(l.a) * 0.09, y: y + 0.075, z: F.z + Math.cos(l.a) * 0.09, taille: 0.75, ...(tablette ? { mur: l.a } : {}) }); let oui = false, voulu = null;
      return ajouter({ x: F.x + Math.sin(l.a) * 0.3, y: SOL, z: F.z + Math.cos(l.a) * 0.3, rayon: 1.35, mot: () => (oui ? 'Éteindre' : 'Allumer'), async faire(M) { await M.tourner(l.x, l.z); M.geste('prendre'); await M.attendre(0.5); voulu = oui = !oui; if (feu) traces.allumer(feu, oui ? 0.85 : 0); M.sonner(oui ? 'haleine' : 'expirer', l.x, l.z, 0.8, 1.4); await M.attendre(0.35); }, tic: 0, maj(dt) { if ((this.tic -= dt) > 0) return; this.tic = 1; const H = ctx.temps.heure, nuit = H > 18.7 || H < 5; if (this.nuit !== nuit) { this.nuit = nuit; voulu = null; } if (voulu === null && oui !== nuit) { oui = nuit; if (feu) traces.allumer(feu, oui ? 0.85 : 0); } } });
    },
    /** Un brasero qui couve : on souffle, il reprend. */
    feu(l) {
      reserve.poser(reserve.piece('brasero'), l.x, SOL, l.z, l.a); ctx.collisions.ajouterCylindre({ x: l.x, y: SOL, z: l.z, r: 0.2, h: 0.28, marchable: false }); const feu = traces.lampe({ x: l.x, y: SOL + 0.34, z: l.z, taille: 1.5 }); let k = 0.18, vise = 0.18, fum = 0;
      return ajouter({ x: l.x, y: SOL, z: l.z, rayon: 1.35, feu, mot: () => (vise < 0.5 ? 'Souffler' : null), async faire(M) { await M.tourner(l.x, l.z); M.geste('accroupi', { boucle: true }); await M.attendre(0.55); for (let i = 0; i < 2; i++) { M.sonner('expirer', l.x, l.z, 1.1, 1.25); await M.attendre(0.55); vise = 0.6 + 0.4 * i; ctx.particules?.emettre('poussiere', l.x, SOL + 0.35, l.z, 2, 0.3); } await M.attendre(0.4); M.geste(null); }, maj(dt) { if (vise > 0.18) vise = Math.max(0.18, vise - dt / 45); k += (vise - k) * Math.min(1, dt * 3); if (feu && Math.abs(feu.force - k) > 0.01) traces.allumer(feu, k); if ((fum -= dt) < 0) { fum = 1.4; const c = ctx.camera.position; if ((c.x - l.x) ** 2 + (c.z - l.z) ** 2 < 900) ctx.particules?.emettre('poussiere', l.x, SOL + 0.4, l.z, 1, 0.45); } } });
    },
    /** Boire au creux de la main, au bord d'un bassin rond. */
    fontaine(l, { r, y }) {
      return ajouter({ x: l.x, y: SOL, z: l.z, rayon: r + 0.75, poids: r - 0.1, mot: () => (Math.hypot(J.position.x - l.x, J.position.z - l.z) > r - 0.1 ? 'Boire' : null), async faire(M) { await M.tourner(l.x, l.z); M.geste('pencher'); await M.attendre(0.55); const dx = l.x - J.position.x, dz = l.z - J.position.z, d = Math.hypot(dx, dz) || 1, m = Math.min(d, 0.85); for (let i = 0; i < 2; i++) { eau.rond(J.position.x + (dx / d) * m, y, J.position.z + (dz / d) * m, 1, 0.9); eau.gerbe(J.position.x + (dx / d) * m, y, J.position.z + (dz / d) * m, 7); M.sonner('eau', l.x, l.z, 0.5, 1.15); await M.attendre(0.4); } M.geste('manger'); await M.attendre(1); eau.rond(J.position.x + (dx / d) * m, y, J.position.z + (dz / d) * m, 0.5, 0.6); M.geste(null); } });
    },
    /** Tirer l'eau d'un puits : le seau remonte plein, on le trouve à ses pieds. */
    puits(l, { r, y, seau }) {
      return ajouter({ x: l.x, y, z: l.z, rayon: r + 1.1, poids: r - 0.1, mot: () => 'Puiser', async faire(M) { await M.tourner(l.x, l.z); M.geste('puiser', { boucle: true }); M.sonner('cuir', l.x, l.z, 2, 0.8); await M.attendre(1.1); M.sonner('puiser', l.x, l.z, 1); await M.attendre(1.5); M.sonner('cuir', l.x, l.z, 2, 0.8); await M.attendre(0.6); M.geste(null); seau(J.position.x + Math.cos(J.angle) * 0.6, J.position.y, J.position.z - Math.sin(J.angle) * 0.6); M.sonner('eau', l.x, l.z, 0.8); await M.attendre(0.3); } });
    },
    /** Tâter une étoffe : elle bouge sous les doigts. */
    etoffe(E, pendus) { return ajouter({ x: E.x, y: E.y - 2, z: E.z, rayon: 1.15, poids: -0.1, mot: () => 'Tâter', async faire(M) { await M.tourner(E.x, E.z); M.geste('prendre'); await M.attendre(0.4); M.sonner('etoffe', E.x, E.z, 1.4); const s = Math.sin(J.angle), c = Math.cos(J.angle); for (let i = 0; i < 3; i++) { pendus.toucher(E, s * (i % 2 ? -1 : 1), c * (i % 2 ? -1 : 1)); await M.attendre(0.22); } dire('ibn', 'etoffe'); } }); },
    /** Une bête qui se laisse faire. `la()` : est-elle là ? */
    bete(l, { la, son, dit }) { return ajouter({ x: l.x, y: SOL, z: l.z, rayon: son === 'ane' ? 1.7 : 1.3, mot: () => (la() ? 'Caresser' : null), async faire(M) { await M.tourner(l.x, l.z); M.geste(son === 'ane' ? 'prendre' : 'accroupi', son === 'ane' ? undefined : { boucle: true }); await M.attendre(1); if (son) M.sonner(son === 'ane' ? 'ebrouer' : son, l.x, l.z, 0.7, 1.1); await M.attendre(0.7); M.geste(null); dire('ibn', dit); } }); },
    /** La charrette : on s'arc-boute et elle roule devant soi, tant que le passage est libre. On la lâche avec E. */
    charrette(l) {
      const p = reserve.piece('charrette'), L = { x: l.x, z: l.z, a: l.a }; let tient = false, id = 0, son = 0; const solide = () => { id = ctx.collisions.ajouterBoite({ x: L.x, y: SOL, z: L.z, lx: 1.3, ly: 1.05, lz: 1.9, rotY: L.a, marchable: false }); }, mettre = () => reserve.poser(p, L.x, SOL, L.z, L.a); mettre(); solide();
      // Elle reste près de sa place, pour ne jamais boucher une rue, et s'arrête devant quelqu'un
      const devant = (x, z) => { const G = ctx.pnj.foule?.vie?.gens; if (G) for (let i = 0; i < G.length; i++) if (G[i].corps?.humain && (G[i].x - x) ** 2 + (G[i].z - z) ** 2 < 0.8) return true; const b = ctx.cheval?.position; return !!b && (b.x - x) ** 2 + (b.z - z) ** 2 < 2.2; };
      const passe = (x, z, a) => { const s = Math.sin(a), c = Math.cos(a); for (const v of [-0.7, 0, 0.7]) if (!ctx.collisions.libre(x + s * v, SOL + 0.1, z + c * v, 0.62, 1)) return false; if ((x - l.x) ** 2 + (z - l.z) ** 2 > 30 || devant(x + s * 0.7, z + c * 0.7)) return false; return Math.abs(ctx.collisions.sol(x, SOL + 0.3, z, 0.4) - SOL) < 0.1; };
      const lacher = () => { if (!tient) return; tient = false; J.humain.geste(null); solide(); };
      return ajouter({ ...L, y: SOL, rayon: 2.1, poids: -0.2, L, get tient() { return tient; }, lacher, mot: () => (tient ? 'Lâcher' : 'Pousser'), async faire(M) { if (tient) { lacher(); return; } await M.tourner(L.x, L.z); ctx.collisions.retirer(id); const x = J.position.x + Math.sin(J.angle) * 1.75, z = J.position.z + Math.cos(J.angle) * 1.75; if (!passe(x, z, J.angle)) { solide(); return; } L.a = J.angle; const x0 = L.x, z0 = L.z; await M.attendre(0.3, (u) => { L.x = x0 + (x - x0) * u; L.z = z0 + (z - z0) * u; mettre(); }); tient = true; M.geste('pousser', { boucle: true }); },
        maj(dt) { if (tient) { const x = J.position.x + Math.sin(J.angle) * 1.75, z = J.position.z + Math.cos(J.angle) * 1.75, d = Math.hypot(x - L.x, z - L.z); if (J.aCheval || J.etat === 'saut' || J.etat === 'assis' || ctx.recit?.occupe || ctx.priere?.enCours || d > 1.2 || !passe(x, z, J.angle)) { lacher(); } else { L.x = x; L.z = z; L.a = J.angle; mettre(); if (J.humain.gesteActuel !== 'pousser') J.humain.geste('pousser', { boucle: true }); if (d > 0.005 && (son -= dt) < 0) { son = 0.5; ctx.son?.jouer('cuir', { volume: 1.6, hauteur: 0.6 }); } } } this.x = L.x - Math.sin(L.a) * (tient ? 1.4 : 0); this.z = L.z - Math.cos(L.a) * (tient ? 1.4 : 0); } });
    },
  };
  return { liste, ajouter, ...fabriques, maj(dt) { for (let i = 0; i < animes.length; i++) animes[i].maj(dt); } };
}
