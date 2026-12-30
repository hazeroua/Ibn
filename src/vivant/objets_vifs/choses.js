/**
 * Les choses : chaque corps du solveur, sa pièce affichée, et ce qui lui arrive (il verse, il se brise, il tinte, on le range).
 * Une chose posée dans lieux.js a une place : au matin elle y revient, sans que personne ne le voie faire.
 */
import { FORMES } from './formes.js';
import { creerSolveur, EVEILLE, LIBRE, TENU } from './solveur.js';

/** sorte -> [son, force, hauteur, sol] */
const BRUITS = { fruit: ['gravier', 0.5, 0.8, 'pierre'], panier: ['cuir', 1.6, 0.8, 'pierre'], jarre: ['atterrissage', 0.35, 1.5, 'pierre'], eclat: ['boutique', 0.35, 1.9, 'pierre'], siege: ['atterrissage', 0.6, 1.25, 'bois'], bois: ['atterrissage', 0.5, 1.4, 'bois'], metal: ['marteau', 0.4, 1.5, 'pierre'], mou: ['tissu', 1.3, 0.8, 'pierre'] };

export function creerChoses(ctx, reserve, { zonesEau, eau }) {
  const S = creerSolveur(ctx.collisions, { max: 200, zonesEau }), liste = [], par = new Array(S.max).fill(null), file = [], ordre = { volume: 1, distance: 0, hauteur: 1, sol: 'pierre' }; let bruit = 0, neuf = 0;
  function sonner(nom, x, z, volume = 1, hauteur = 1, sol = 'pierre') { const c = ctx.camera.position; ordre.volume = volume; ordre.distance = Math.hypot(c.x - x, c.z - z); ordre.hauteur = hauteur; ordre.sol = sol; if (ordre.distance < 30) ctx.son?.jouer?.(nom, ordre); }

  /** @returns une chose, ou null si la réserve est vide */
  function creer(nom, x, y, z, cap = 0, place = null) {
    const F = FORMES[nom], i = S.creer(F.corps, x, y, z, cap); if (i < 0) return null; const p = reserve.piece(nom, 0.86 + ((neuf++ * 0.37) % 1) * 0.26); if (p < 0) { S.oter(i); return null; }
    const o = { i, p, nom, F, plein: !!F.vide && !!F.fruit, mouille: !!F.eau, casse: false, debris: false, panier: null, place, x: 0, y: 0, z: 0, position: null, bouge: false, doux: 0, abri: 0 }; o.position = o; par[i] = o; liste.push(o); suivre(o); return o;
  }
  function suivre(o) { const k = o.i * 3; o.x = S.P[k]; o.y = S.P[k + 1]; o.z = S.P[k + 2]; reserve.suivre(o.p, S, o.i); }
  function oter(o) { if (o.i < 0) return; const n = liste.indexOf(o); if (n >= 0) liste.splice(n, 1); par[o.i] = null; S.oter(o.i); reserve.rendre(o.p); o.i = -1; o.p = -1; }
  /** Change de forme sans changer de place : un panier plein devient vide. */
  function changer(o, nom) { const F = FORMES[nom], k = o.i * 3, dc = F.corps.c - S.forme[o.i].c, a = S.axeDe(o.i); o.nom = nom; o.F = F; S.P[k] += a[0] * dc; S.P[k + 1] += a[1] * dc; S.P[k + 2] += a[2] * dc; S.forme[o.i] = F.corps; reserve.forme(o.p, nom); suivre(o); }

  /** Ce qu'il y avait dedans s'en va rouler, dans le sens de la chute. */
  function verser(o) {
    const F = o.F, k = o.i * 3;
    if (o.plein) {
      o.plein = false; const f = F.fruit[0], n = F.fruit[1], a = S.axeDe(o.i), ax = a[0], ay = a[1], az = a[2], px = S.P[k], py = S.P[k + 1], pz = S.P[k + 2], fond = S.bas(o.i); changer(o, F.vide); api.verses++;
      for (let j = 0; j < n; j++) {
        const t = j * 2.4, q = 0.05 + 0.05 * (j % 3), d = 0.16 + 0.05 * (j % 4), e = creer(f, px + ax * d + Math.cos(t) * q, Math.max(py + ay * 0.15 + 0.02 * j, fond + 0.02), pz + az * d + Math.sin(t) * q, t); if (!e) return;
        e.panier = o; S.vientDe(e.i, o.i); if (!S.reveiller(e.i)) { oter(e); return; } const v = e.i * 3, g = 0.7 + 0.9 * ((j * 0.618) % 1); S.V[v] = S.V[k] * 0.6 + ax * g + Math.cos(t) * 0.35; S.V[v + 1] = 0.5; S.V[v + 2] = S.V[k + 2] * 0.6 + az * g + Math.sin(t) * 0.35;
      }
    }
    if (o.mouille) { o.mouille = false; if (F.vide) changer(o, F.vide); eau.gerbe(S.P[k], S.bas(o.i) + 0.05, S.P[k + 2], 18); eau.flaque(S.P[k], S.P[k + 2]); sonner('eau', S.P[k], S.P[k + 2], 0.9); }
  }
  /** Une jarre vole en éclats : son col roule encore, les tessons s'éparpillent. */
  function briser(o) {
    if (o.casse || o.i < 0) return; o.casse = true; if (o.mouille) verser(o); const k = o.i * 3, x = S.P[k], y = S.P[k + 1], z = S.P[k + 2], vx = S.V[k], vz = S.V[k + 2], place = o.place;
    sonner('boutique', x, z, 1.4, 1.7); sonner('atterrissage', x, z, 1, 1.3); ctx.particules?.emettre('poussiere', x, y - 0.15, z, 2, 0.4); oter(o); api.casses++; if (place) { place.objet = null; place.casse = ctx.temps.jour; }
    for (let j = 0; j < 9; j++) {
      const t = j * 2.4, e = creer(j ? (j % 2 ? 'eclat_a' : 'eclat_b') : 'col', x + Math.cos(t) * 0.12, y - 0.1 + 0.04 * (j % 4), z + Math.sin(t) * 0.12, t); if (!e) break; e.debris = true; if (!S.reveiller(e.i)) { oter(e); break; }
      const v = e.i * 3, g = 0.6 + 1.3 * ((j * 0.618) % 1); S.V[v] = vx * 0.45 + Math.cos(t) * g; S.V[v + 1] = 0.8 + g * 0.6; S.V[v + 2] = vz * 0.45 + Math.sin(t) * g; for (let c = 0; c < 3; c++) S.W[v + c] = Math.sin(t * 3 + c * 2) * 7;
    }
    api.surCasse?.(x, z, place);
  }
  S.choc = (i, v) => {
    const o = par[i]; if (!o) return; if (o.F.casse && !(o.doux > 0) && v > o.F.casse) { if (!file.includes(o)) file.push(o); return; }
    if (bruit > 0 || v < 0.9) return; bruit = 0.07; const B = BRUITS[o.F.sorte] ?? BRUITS.bois; sonner(B[0], o.x, o.z, Math.min(1.3, v * 0.35) * B[1], B[2] * (0.94 + 0.12 * ((i * 0.37) % 1)), B[3]);
  };
  S.eau = (i, Z, v) => { const o = par[i], k = i * 3; eau.rond(S.P[k], Z.y, S.P[k + 2], Math.min(1, 0.35 + v * 0.2)); if (v > 1.2) { eau.gerbe(S.P[k], Z.y, S.P[k + 2], 10); sonner('eau', S.P[k], S.P[k + 2], Math.min(1.2, v * 0.3)); } if (o) o.trempe = true; };

  const api = {
    S, liste, par, creer, oter, changer, verser, briser, sonner, suivre, casses: 0, verses: 0, surCasse: null,
    couche: (o) => !o.F.corps.boule && S.axeDe(o.i)[1] < 0.75,
    tenir(o) { S.tenir(o.i); }, lacher(o, vif) { S.lacher(o.i, vif); },
    // `doux` : bousculée au pas, une jarre se couche et se vide sans se briser. `abri` : tout juste déposée, ni le joueur ni son cheval ne la touchent
    /** Un cheval lancé ne pousse pas une jarre : il la brise. */
    heurter(o) { if (o.F.casse && !file.includes(o)) file.push(o); },
    maj(dt) {
      bruit -= dt; S.maj(dt); while (file.length) briser(file.pop());
      for (let n = liste.length - 1; n >= 0; n--) {
        const o = liste[n]; if (!o || o.i < 0) continue; if (o.doux > 0) o.doux -= dt; if (o.abri > 0) o.abri -= dt; const e = S.etat[o.i]; if (e !== LIBRE && (e === EVEILLE || o.bouge)) { suivre(o); if ((o.plein || o.mouille) && e !== TENU && S.axeDe(o.i)[1] < 0.6) verser(o); } o.bouge = e === EVEILLE || e === TENU;
        if (o.y < -50) { if (o.place) o.place.objet = null; oter(o); }
      }
    },
  };
  return api;
}
