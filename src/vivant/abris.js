/**
 * Quand l'orage éclate : on court sous la galerie de la mosquée, à l'entrée du souk, sous les parasols ; les étals de la place
 * se couvrent. Quand il s'en va, on passe la tête, on attend un peu, on ressort. [F]
 *
 * Les habitants restent ceux de personnages/ville : on leur prête une halte (l'abri) et une allure, puis on leur rend les leurs.
 * La prière passe avant : à l'appel, tout le monde est rendu à lui-même avant de s'y rendre.
 */
import { creerEtals } from '../personnages/priere/etals.js';
import { creerHasard } from '../coeur/hasard.js';

const ABSENT = 0, MARCHE = 1, HALTE = 2, POSTE = 6, JAMAIS = [0, 0];

export function creerAbris(ctx) {
  const vie = ctx.pnj.foule?.vie; if (!vie) return { maj() {}, etals: null, rendre() {} };
  const h = creerHasard(1492), gens = vie.gens, R = vie.rues, places = [], fiches = new Map();
  const place = (x, z, angle) => { const y = ctx.collisions.sol(x, 13.2, z, 0.5); if (ctx.collisions.libre(x, y + 0.05, z, 0.24, 1.5)) places.push({ type: 'abri', x, z, angle, noeud: R.proche(x, z), pris: null, y }); };
  // La galerie : des grappes de deux à cinq, inégales, jamais un rang ; la plupart regardent la pluie, quelques-uns se regardent
  for (let z = -26; z < 19; z += 2.1 + h() * 2.6) { const n = 2 + Math.floor(h() * 4), cx = 10.7 + h() * 1.3; for (let k = 0, m = []; k < n; k++) { const a = h() * 6.283, r = k ? 0.45 + h() * 0.75 : 0, x = Math.min(12.5, Math.max(9.9, cx + Math.sin(a) * r)), w = z + Math.cos(a) * r; if (m.some((q) => Math.hypot(q[0] - x, q[1] - w) < 0.55)) continue; m.push([x, w]); place(x, w, k && h() < 0.4 ? Math.atan2(cx - x, z - w) : Math.PI / 2 + (h() - 0.5) * 1.3); } }
  for (let i = 0; i < 16; i++) place(28.2 + (i % 4) * 1.15 + h() * 0.3, 25.6 + Math.floor(i / 4) * 1.15 + h() * 0.3, Math.PI + (h() - 0.5) * 0.8); // l'entrée du souk
  for (const [x, z] of [[23, -22], [30, -23.4], [49.5, -5], [24, 4], [48.8, 6.6]]) for (const a of [1.1, 3.4, 5.2]) place(x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, a);
  const posts = gens.filter((g) => g.role === 'marchand' && g.poste?.cx !== undefined).map((g) => g.poste), etals = creerEtals(posts); etals.maillage.name = 'étals couverts (temps)'; ctx.scene.add(etals.maillage);

  /** La meilleure place libre à portée de course, sinon null. */
  function choisir(g) { let m = null, dm = 58; for (const p of places) { if (p.pris) continue; const d = Math.hypot(p.x - g.x, p.z - g.z) * (0.8 + h() * 0.5); if (d < dm) { dm = d; m = p; } } return m; }
  /** Rien entre lui et l'abri ? Il coupe tout droit, sans chercher sa route. */
  function droit(g, p) { const d = Math.hypot(p.x - g.x, p.z - g.z), n = Math.ceil(d / 0.8); if (d > 46) return false; for (let i = 1; i < n; i++) if (!ctx.collisions.libre(g.x + ((p.x - g.x) * i) / n, 12.45, g.z + ((p.z - g.z) * i) / n, 0.2, 1)) return false; return true; }
  function aller(f, p, allure) {
    const g = f.g; lacher(g); if (f.abri?.pris === g) f.abri.pris = null; f.abri = p; p.pris = g; g.allure = allure; g.poste = { x: p.x, z: p.z, angle: p.angle, siege: false, client: null, halte: p }; g.etat = MARCHE; g.pause = 0; g.sortie = null; g.lent = 0; g.reste = 1e9; g.accroc = 0; g.n = 0;
    if (droit(g, p)) { g.halte = p; g.n = 1; g.k = 1; }
  }
  const lacher = (g) => { if (g.halte) { if (g.halte.pris === g) g.halte.pris = null; const e = g.halte.etal; if (e !== undefined) { const p = gens.find((q) => q.poste?.client === g); if (p) p.poste.client = null; } g.halte = null; } g.assis = false; };

  /** Les plus proches d'un abri filent tout de suite ; les autres suivent par grappes : ceux d'un même coin se décident ensemble. */
  function depart(g) { let d = 99; for (const p of places) d = Math.min(d, Math.hypot(p.x - g.x, p.z - g.z)); if (d < 15) return 0.15 + h() * 1.6; const c = Math.sin(Math.floor(g.x / 9) * 12.9 + Math.floor(g.z / 9) * 78.2) * 43758.5; return 1 + (c - Math.floor(c)) * 7 + h() * 1.1; }
  function abriter(g) {
    const f = { g, plages: g.plages, allure: g.allure, poste: g.poste, abri: null, quand: depart(g), parti: false, sort: 0, geste: 0 };
    fiches.set(g, f); return f;
  }
  function courir(f) {
    const g = f.g; f.parti = true; if (g.etat === ABSENT || g.role === 'garde') return; g.allure = 2.6 + h() * 0.9;
    const p = g.scene || g.role === 'marchand' || g.role === 'riverain' ? null : choisir(g);
    if (!p) { if (g.role !== 'riverain' && g.role !== 'marchand') { g.plages = JAMAIS; g.pause = 0; } return; } // trop loin d'un abri : on rentre chez soi
    aller(f, p, g.allure);
  }
  function rendre(f) {
    const g = f.g; g.allure = f.allure; if (g.plages === JAMAIS) g.plages = f.plages;
    if (f.abri) { g.poste = f.poste; f.abri.pris = null; if (g.halte === f.abri) { g.halte = null; g.etat = g.etat === HALTE ? MARCHE : g.etat; g.n = 0; g.pause = 0.3 + h() * 1.5; } g.corps?.humain?.regarder?.(null); }
    if (g.etat === POSTE && !g.poste) { g.halte = null; g.assis = false; g.etat = MARCHE; g.n = 0; g.pause = 0.5; } // l'heure a sauté pendant qu'il était à l'abri
    fiches.delete(g);
  }
  function toutRendre() { for (const f of [...fiches.values()]) rendre(f); figer(false); fini = 0; }
  /** Les petites scènes s'arrêtent où elles en sont. */
  let fige = false;
  function figer(oui) { if (fige === oui) return; fige = oui; for (const S of vie.scenes?.scenes ?? []) if (S.etat !== 0) { S.etat = 2; S.repos = oui ? 1e6 : 2 + Math.abs(S.x * 7) % 5; if (oui) for (const g of S.noms) { g.sx = g.x; g.sz = g.z; g.tient = null; } } else if (!oui) S.repos = 3; }
  ctx.evenements.on('priere', (e) => {
    if (e.etape !== 'appel') return;
    for (const p of ctx.priere?.ville?.fiches ?? []) { const f = fiches.get(p.g); if (f) { p.plages = f.plages; p.allure = f.allure; if (f.abri) p.angle = null; } }
    toutRendre();
  });
  let t = 0, tic = 0, fini = 0, couvre = 0; const fermes = new Uint8Array(posts.length), voulus = new Uint8Array(posts.length);
  const regard = { x: 34, y: 24, z: -6 }; const oeil = new ctx.THREE.Vector3();

  return {
    /** fermes[i] = 1 : l’étal i reste couvert, quel que soit le temps (la nuit, ou une boutique fermée). */
    etals, posts, fermes, fiches, places, get abrites() { let n = 0; for (const f of fiches.values()) if (f.abri && f.g.etat === HALTE) n++; return n; }, rendre: toutRendre,
    maj(dt) {
      etals.maj(dt); t += dt; const pluie = ctx.meteo.pluie, priere = !!ctx.priere?.enCours;
      if (pluie > 0.05 && (ctx.meteo.etat === 'orage' || ctx.meteo.etat === 'pluie') && !priere) {
        if (!fini) { fini = 1; figer(true); tic = 0; }
        if ((tic -= dt) < 0) { tic = 0.7; for (const g of gens) if (!fiches.has(g) && g.etat !== ABSENT && g.halte?.type !== 'public') abriter(g); }
      }
      if (fini) for (const f of fiches.values()) {
        const g = f.g;
        if (!f.parti) { if ((f.quand -= dt) < 0) courir(f); continue; }
        if (f.abri && g.etat === HALTE) { // à l'abri : on souffle, on regarde tomber
          g.duree = 9; if (f.abri.y > g.y) g.y = f.abri.y;
          if ((f.geste -= dt) < 0) { f.geste = 2 + h() * 6; const H = g.corps?.humain; if (H && !H.gesteActuel) { const k = h(); if (k < 0.2) H.geste('montrer'); else if (k < 0.75) { H.geste('parler'); H.parler?.(true, 1.8); } else H.regarder?.(oeil.set(regard.x + h() * 12, regard.y, regard.z + h() * 12)); } }
        }
        if (pluie < 0.12) { if (!f.sort) f.sort = 1 + h() * h() * 38; if ((f.sort -= dt) < 0) rendre(f); } else f.sort = 0;
      }
      if (fini && !fiches.size && pluie < 0.12) { fini = 0; figer(false); }
      // Les étals de plein air se couvrent dès les premières gouttes, chacun à son rythme ; on les découvre quand le ciel s'ouvre
      const vers = pluie > 0.10 || ctx.meteo.etat === 'orage' ? 1 : pluie < 0.03 && ctx.meteo.etat !== 'pluie' ? 0 : couvre;
      couvre = vers;
      for (let i = 0; i < posts.length; i++) {
        const p = posts[i], oui = fermes[i] || (couvre && p.siege === true) ? 1 : 0; if (oui !== voulus[i]) { voulus[i] = oui; p.quandCouvrir = fermes[i] === 2 ? 0.01 : fermes[i] || !oui ? 0.5 + h() * 7 : 0.5 + Math.hypot(p.x - ctx.joueur.position.x, p.z - ctx.joueur.position.z) * 0.12 + h() * 1.6; }
        if (p.quandCouvrir > 0 && (p.quandCouvrir -= dt) <= 0) { etals.couvrir(i, voulus[i] === 1, fermes[i] === 2); if (voulus[i]) for (const g of gens) if (g.role === 'marchand' && g.poste === p) { g.corps?.humain?.geste?.('prendre'); break; } }
      }
    },
  };
}
