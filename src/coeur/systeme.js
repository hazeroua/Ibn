/** Temps du monde, sauvegarde, qualité adaptative et boucle de jeu. */

export const MINUTES_PAR_JOUR = 24;

/** Horloge : 24 minutes réelles par jour quand vitesse = 1. vitesse = 0 fige l'heure. */
export function creerTemps(evenements, heure = 9) {
  return {
    heure, jour: 1, vitesse: 1, dt: 0, ecoule: 0, nuit: 0,
    reglerHeure(h) { this.heure = ((h % 24) + 24) % 24; evenements.emettre('heure', this.heure); },
    avancer(dt) {
      this.dt = dt;
      this.ecoule += dt;
      const avant = Math.floor(this.heure);
      this.heure += (dt * this.vitesse * 24) / (MINUTES_PAR_JOUR * 60);
      if (this.heure >= 24) { this.heure -= 24; this.jour++; evenements.emettre('jour', this.jour); }
      if (Math.floor(this.heure) !== avant) evenements.emettre('heure', this.heure);
    },
  };
}

/** Petit coffre localStorage : un seul objet JSON, tolérant aux erreurs. */
export function creerSauvegarde(cle = 'ibn.partie.v1') {
  let donnees = {}, clos = false;
  try { donnees = JSON.parse(localStorage.getItem(cle)) ?? {}; } catch { donnees = {}; }
  const ecrire = () => { if (!clos) try { localStorage.setItem(cle, JSON.stringify(donnees)); } catch { /* stockage indisponible */ } };
  return {
    lire: (nom, defaut = null) => (nom in donnees ? donnees[nom] : defaut),
    ecrire(nom, valeur) { donnees[nom] = valeur; ecrire(); },
    existe: (nom) => (nom ? nom in donnees : Object.keys(donnees).length > 0),
    effacer(nom) { if (nom) delete donnees[nom]; else donnees = {}; ecrire(); },
    /** Nouvelle partie par-dessus une ancienne : sac, bêtes, ville, routes, tout s'oublie. On recharge, car chacun a déjà lu ses souvenirs. */
    recommencer() { donnees = {}; ecrire(); clos = true; try { sessionStorage.setItem('ibn.neuve', '1'); } catch { /* on repassera par le titre */ } location.replace(location.pathname); },
  };
}

/**
 * Qualité adaptative. Elle part tout de suite de la bonne marche : celle de la dernière partie, sinon une marche sage sur une puce intégrée.
 * Elle descend après deux secondes de lenteur, sans compter les accrocs isolés, et remonte quand la machine a de la marge.
 * Une marche qui vient d'échouer est retentée de plus en plus rarement.
 * `auto` peut être coupé par les réglages (regler(niveau) le coupe, regler('auto') le rétablit).
 */
export function creerQualite(renderer, evenements) {
  const max = Math.min(devicePixelRatio || 1, 1.5), FENETRE = 1, LENT = 34.5, ALAISE = 24, SAGE = 1.4e6, CLE = 'ibn.marche';
  // De la plus belle à la plus légère : le lissage part avant la netteté, les ombres en dernier
  const MARCHES = [{ niveau: 2, ratio: max }, { niveau: 1, ratio: max }];
  for (const r of [1.3, 1.15, 1, 0.85]) if (r < max - 0.01) MARCHES.push({ niveau: 1, ratio: r });
  const bas = MARCHES[MARCHES.length - 1].ratio; MARCHES.push({ niveau: 0, ratio: bas }); for (const r of [0.75, 0.65]) if (r < bas) MARCHES.push({ niveau: 0, ratio: r, nue: true });
  const ecran = () => `${innerWidth}x${innerHeight}x${max}`; // la marche retenue ne vaut que pour cet écran
  function depart() {
    try { const s = JSON.parse(localStorage.getItem(CLE)); if (s?.ecran === ecran() && MARCHES[s.marche]) return s.marche; } catch { /* rien de retenu */ }
    const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), carte = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || '');
    if (!/intel|radeon(\(tm\))? graphics|adreno|mali/i.test(carte)) return 0;
    let m = 1; while (MARCHES[m + 1].niveau === 1 && innerWidth * innerHeight * MARCHES[m].ratio ** 2 > SAGE) m++; return m;
  }
  const essais = MARCHES.map(() => 8); // fenêtres d'aisance à attendre avant de retenter chaque marche
  let ratio = max, marche = 0, somme = 0, n = 0, pire = 0, pire2 = 0, lentes = 0, bonnes = 0, calme = 2, depuis = 1e9, monte = false;
  const q = {
    niveau: 2, ombres: true, auto: true, ips: 60,
    get ratio() { return ratio; },
    get marche() { return marche; },
    regler(v) {
      q.auto = v === 'auto'; marche = q.auto ? depart() : 0; lentes = bonnes = 0; calme = 2; depuis = 1e9; essais.fill(8);
      q.niveau = q.auto ? MARCHES[marche].niveau : Math.max(0, Math.min(2, v | 0));
      q.ombres = q.auto ? !MARCHES[marche].nue : q.niveau > 0;
      appliquer(q.auto ? MARCHES[marche].ratio : [Math.min(0.8, max), Math.min(1, max), max][q.niveau]);
      evenements.emettre('qualite', q);
    },
    /** `reel` : durée de l'image en secondes, non bornée. */
    mesurer(reel) {
      if (reel > 0.25) { somme = n = pire = pire2 = 0; return; } // onglet masqué, chargement
      somme += reel; n++; if (reel > pire) { pire2 = pire; pire = reel; } else if (reel > pire2) pire2 = reel;
      if (somme < FENETRE) return;
      const ms = (n > 6 ? (somme - pire - pire2) / (n - 2) : somme / n) * 1000; // deux accrocs ne font pas une lenteur
      q.ips = (n / somme); somme = n = pire = pire2 = 0; depuis++;
      if (!q.auto) return;
      if (calme > 0) { calme--; return; }
      lentes = ms > LENT ? lentes + 1 : 0; bonnes = ms < ALAISE ? bonnes + 1 : ms < LENT ? bonnes : 0;
      if ((lentes >= 2 || (lentes && ms > 45)) && marche < MARCHES.length - 1) { // deux secondes de suite sous 29 images par seconde, une seule si c'est franc
        if (monte && depuis < 20) essais[marche] = Math.min(80, essais[marche] * 2); // on venait d'y remonter : trop tôt
        aller(marche + 1);
      } else if (marche > 0 && bonnes >= essais[marche - 1]) aller(marche - 1);
    },
  };
  function aller(m) {
    const avant = q.niveau, o = q.ombres, d = MARCHES[m]; monte = m < marche; marche = m; lentes = bonnes = 0; calme = 1; depuis = 0;
    q.niveau = d.niveau; q.ombres = !d.nue; if (d.ratio !== ratio) appliquer(d.ratio); try { localStorage.setItem(CLE, JSON.stringify({ ecran: ecran(), marche: m })); } catch { /* stockage indisponible */ } if (avant !== q.niveau || o !== q.ombres) evenements.emettre('qualite', q);
  }
  function appliquer(r) { ratio = r; renderer.setPixelRatio(r); }
  marche = depart(); q.niveau = MARCHES[marche].niveau; q.ombres = !MARCHES[marche].nue; appliquer(MARCHES[marche].ratio);
  return q;
}

/** Boucle : pas borné à 50 ms ; `image(dt, dtReel)`. */
export function creerBoucle(image) {
  let avant = 0, id = 0;
  const tour = (t) => {
    id = requestAnimationFrame(tour);
    const reel = avant ? (t - avant) / 1000 : 1 / 60;
    avant = t;
    image(Math.min(0.05, Math.max(0.001, reel)), reel);
  };
  return {
    demarrer() { if (!id) { avant = 0; id = requestAnimationFrame(tour); } },
    arreter() { cancelAnimationFrame(id); id = 0; },
  };
}
