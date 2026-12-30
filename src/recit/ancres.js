/**
 * Tous les endroits dont l'histoire a besoin, par nom.
 * Priorité : ANCRES (tunis.js), puis ANCRES_LIEUX (lieux.js), puis le repli écrit ici.
 */
const PI = Math.PI;

/** Placements propres au récit, et positions de repli (section 3 de la conception). */
const REPLI = {
  maison_terrasse: { x: 70.5, y: 16.4, z: 64.6, angle: PI }, terrasse_rachid: { x: 68.2, y: 16.4, z: 64.9, angle: PI / 2 },
  maison_porte: { x: 67, y: 12, z: 46.6, angle: PI }, rue_maison: { x: 45, y: 12, z: 46.2, angle: -PI / 2 },
  souk_entree: { x: 31, y: 12, z: 47, angle: 0 }, souk_centre: { x: 30, y: 12, z: 50, angle: 0 },
  etal_figues: { x: 28.1, y: 12, z: 66, angle: -PI / 2 }, hamdan: { x: 25.2, y: 12, z: 66, angle: PI / 2 }, etal_rachid: { x: 29.4, y: 12, z: 69.2, angle: -2.2 }, garde_souk: { x: 31.2, y: 12, z: 57, angle: 0 },
  escalier_toits: { x: 20.4, y: 12, z: 70, angle: -PI / 2 }, toit_serment: { x: -91.6, y: 24.6, z: 77.5, angle: -PI / 2 }, toit_rachid: { x: -91.6, y: 24.6, z: 79.2, angle: -PI / 2 },
  zitouna_place: { x: 33, y: 12, z: -4, angle: -PI / 2 }, conteur: { x: 38, y: 12, z: 8.5, angle: PI }, abd_salam: { x: 52.6, y: 12, z: -14.5, angle: -PI / 2 }, zitouna_porte: { x: 11.4, z: -4, angle: -PI / 2 },
  cheval_de_bois: { x: 75.6, y: 12, z: -57.1, angle: 0 },
  vieux_mule: { x: 82.9, y: 12, z: -84.8, angle: 0 }, mule: { x: 81.6, y: 12, z: -88, angle: 2.4 }, soldat1: { x: 24, y: 12, z: -8.5, angle: 1.2 }, soldat2: { x: 25.6, y: 12, z: -6.9, angle: -2.4 }, soldat3: { x: -2, y: 12, z: 151.9, angle: 0.3 },
  auditeur1: { x: 36.3, y: 12, z: 5.3, angle: 0.45 }, auditeur2: { x: 38.4, y: 12, z: 4.4, angle: 0 }, auditeur3: { x: 40.3, y: 12, z: 5.6, angle: -0.6 }, auditeur4: { x: 35.2, y: 12, z: 7.2, angle: 1.1 },
  auditeur5: { x: 34.6, y: 12, z: 4.2, angle: 0.6 }, auditeur6: { x: 41.9, y: 12, z: 3.8, angle: -0.7 }, auditeur7: { x: 37.2, y: 12, z: 2.4, angle: 0.15 }, duel_rachid: { x: 39.7, y: 12, z: 3.6, angle: -0.35 },
  nuit_rachid: { x: -83, y: 12, z: -4.7, angle: -PI / 2 }, nuit_ziyan: { x: -85.6, y: 12, z: -5, angle: PI / 2 }, idriss_nuit: { x: -417.4, z: 645, angle: -2.4 }, idriss_jour: { x: -414.2, z: 645.4, angle: -2.2 },
  tunnel_ville: { x: -165.8, z: 249.7, angle: 2.6 }, tunnel_mont: { x: -738, z: 1281, angle: -0.5 }, oasis_arrivee: { x: 1150, z: 1282, angle: 0.8 },
  barq_attache: { x: 46.5, y: 12, z: -24.5, angle: PI / 2 }, bab_jedid: { x: 0, y: 12, z: 158, angle: 0 }, bab_bhar: { x: 178, y: 12, z: 0, angle: PI / 2 },
  kasbah_porte: { x: -89.5, y: 12, z: -8, angle: -PI / 2 }, rempart_carrefour: { x: -96, y: 12, z: 25, angle: -PI / 2 }, rempart_rue: { x: -160, y: 12, z: 39.5, angle: 0 }, rempart_escalier: { x: -166.2, y: 12, z: 74, angle: PI }, rempart_ouest: { x: -169.6, y: 20, z: 50, angle: -PI / 2 },
  porteur_eau: { x: 22.5, y: 12, z: 14, angle: PI / 2 }, marchande_epices: { x: 35.2, y: 12, z: 34, angle: -PI / 2 }, enfant_chat: { x: -49, y: 12, z: 14, angle: PI },
  bavard1: { x: 28.4, y: 12, z: 28.5, angle: PI / 2 }, bavard2: { x: 60, y: 12, z: 47.4, angle: PI }, bavard3: { x: 62, y: 12, z: -26.4, angle: PI }, bavard4: { x: 31.4, y: 12, z: 81, angle: -PI / 2 },
  bavard5: { x: 17, y: 12, z: 2, angle: PI / 2 }, bavard6: { x: 92, y: 12, z: 1.2, angle: PI }, bavard7: { x: 158, y: 12, z: 1.7, angle: PI }, bavard8: { x: 18.9, y: 12, z: 109, angle: -2.4 },
  gardienne_puits: { x: -418, z: 637.5, angle: PI }, chef_nomades: { x: 640, z: 934, angle: PI }, berger: { x: -285, z: 262, angle: 0.6 }, pecheur_lac: { x: 428, z: 52, angle: PI / 2 }, guide_caravane: { x: 420, z: 640, angle: 0 },
  noria: { x: -180, z: -640 }, pressoir: { x: -350, z: 330 }, sommet: { x: -1000, z: 1550 },
};
/** Noms possibles dans lieux.js pour un même endroit. */
const SYNONYMES = {
  gardienne_puits: ['gardienne_puits', 'gardienne', 'puits_gardienne', 'puits'], chef_nomades: ['chef_nomades', 'chef', 'nomades_chef', 'nomades'], berger: ['berger'], pecheur_lac: ['pecheur_lac', 'pecheur', 'lac_pecheur'],
  guide_caravane: ['guide_caravane'], noria: ['noria', 'village_noria'], pressoir: ['pressoir', 'oliveraie_pressoir'], sommet: ['sommet', 'montagne_sommet', 'djebel_sommet'],
};

/** Descente de la terrasse familiale : l'anneau, l'escalier du patio, la porte. */
const DESCENTE = [[60, 64.6], [60, 54.7], [63.1, 54.6], [63.1, 62.6], [65.6, 61], [66.8, 57.6], [66.9, 54], [67, 50.5]];

async function charger(chemin) { try { return await import(chemin); } catch { return {}; } }

/** @param {object} ctx */
export async function creerAncres(ctx) {
  const [tunis, lieux, jour] = await Promise.all([charger('../monde/tunis.js'), charger('../monde/lieux.js'), charger('../personnages/priere/journee.js')]);
  const T = tunis.ANCRES || {}, L = lieux.ANCRES_LIEUX || {}, LIEUX = ctx.terrain.LIEUX || {};
  const estPoint = (p) => p && typeof p.x === 'number' && typeof p.z === 'number';
  const sur = (p) => ({ x: p.x, y: p.y ?? ctx.collisions.sol(p.x, ctx.terrain.hauteur(p.x, p.z) + 0.5, p.z), z: p.z, angle: p.angle ?? 0 });

  /** @returns {{x:number, y:number, z:number, angle:number}} jamais nul */
  function ancre(nom) {
    if (typeof nom === 'object') return sur(nom);
    if (estPoint(T[nom])) return sur(T[nom]);
    for (const s of SYNONYMES[nom] || [nom]) if (estPoint(L[s])) return sur(L[s]);
    // Rachid se tient à côté d'Abd al-Rahman, où que le rempart soit bâti.
    if (nom === 'rempart_rachid') { const a = ancre('rempart_ouest'); return { ...a, z: a.z - 2.4 }; }
    if (nom === 'lecon_place') return sur(ecole().place);
    if (REPLI[nom]) return sur(REPLI[nom]);
    if (LIEUX[nom]) return sur(LIEUX[nom]);
    console.warn(`Récit : ancre inconnue « ${nom} »`);
    return sur({ x: 33, z: -4 });
  }
  /** Suite de points à partir de noms ; « maison_descente » se déplie. */
  const chemin = (noms) => noms.flatMap((n) => (n === 'maison_descente' ? DESCENTE.map(([x, z], i) => ({ x, y: i < 3 ? 16.4 : 12, z, angle: 0 })) : [ancre(n)]));

  /** Parcours des toits ; à défaut, une ligne droite dans la rue. */
  function parcours() {
    const p = Array.isArray(T.parcours) ? T.parcours : (tunis.PARCOURS || []);
    if (p.length > 2) return p.map((q) => ({ ...sur(q), saut: !!q.saut, nom: q.nom || '' }));
    const a = ancre('escalier_toits'), b = ancre('toit_serment');
    return Array.from({ length: 10 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 9, y: a.y + ((b.y - a.y) * i) / 9, z: a.z + ((b.z - a.z) * i) / 9, angle: -PI / 2, saut: false, nom: '' }));
  }

  /** Les soixante foyers du bivouac, donnés par lieux.js ou semés en spirale. */
  function foyers() {
    const f = L.foyers || L.foyers_bivouac || L.feux || lieux.FOYERS;
    if (Array.isArray(f) && f.length) return f.map((q) => (Array.isArray(q) ? sur({ x: q[0], z: q[1] }) : sur(q)));
    const c = LIEUX.campement_armee || { x: -980, z: 720 };
    return Array.from({ length: 60 }, (_, i) => { const a = i * 2.39996, r = 8 + 7.2 * Math.sqrt(i); return sur({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }); });
  }

  /** Le cercle de la leçon, dans la salle de la Zitouna. Si elle n'est pas prête : la cour, sur le même dessin. */
  function ecole() {
    const E = jour.ANCRES_ECOLE, P = E?.place_abd_al_rahman, M = E?.abd_al_rahman_maitre;
    if (P && M && Math.abs(ctx.collisions.sol(P.x, 13, P.z) - P.y) < 0.3 && ctx.collisions.libre(P.x, P.y + 0.1, P.z, 0.2, 1.2)) {
      const pres = jour.placesDuJour().filter((q) => q.cercle === 0 && !q.maitre).map((q) => ({ x: q.x, y: M.y, z: q.z, angle: q.angle, d: Math.hypot(q.x - P.x, q.z - P.z) })).sort((a, b) => a.d - b.d).slice(0, 4);
      if (pres.length === 4) return { salle: true, maitre: M, place: P, voisins: pres };
    }
    const c = { x: 1, y: 12.04, z: -20 }, tour = (a, r) => { const p = { x: c.x + Math.sin(a) * r, y: c.y, z: c.z - Math.cos(a) * r }; return { ...p, angle: Math.atan2(c.x - p.x, c.z - p.z) }; };
    return { salle: false, maitre: { ...c, angle: PI }, place: tour(0.5, 1.75), voisins: [0.95, 0, -0.5, -1].map((a) => tour(a, 1.75)) };
  }

  return { ecole, ancre, chemin, parcours, foyers, lieu: (id) => LIEUX[id] || ancre(id), existe: (n) => n in T || n in L || n in REPLI };
}
