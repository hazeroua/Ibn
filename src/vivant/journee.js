/**
 * La journée laisse des traces : les portes de la ville s'ouvrent à l'aube et se ferment à la nuit, les étals se découvrent un à un,
 * on jette de l'eau devant les seuils, on balaie le soir, on pose des lampes, un enfant saute dans la flaque après la pluie. [P]
 *   Événement « portes » : { etat: 'ouvrent' | 'ouvertes' | 'ferment' | 'fermees' }
 * La porte ne se ferme jamais tout à fait : le veilleur laisse un passage, et personne ne dort dehors.
 */
import * as THREE from 'three';
import { habiller, MATIERES } from '../coeur/matieres.js';
import { fabriquerDecor } from '../personnages/ville/accessoires_scenes.js';
import { creerHasard } from '../coeur/hasard.js';
import { PORTES } from '../monde/batiments/plan.js';
import { EAU, FARINE, FLAQUE } from './traces.js';
import { EVENEMENTS } from './evenements_ville.js';

const SOL = 12, FERME = 19.9, OUVRE = 4.9, LENTEUR = 9;
const lisse = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Un vantail : gros ais de bois, traverses et clous de fer. L'origine est au gond, il s'étend vers -z. */
function vantail(couleur) {
  const g = [], col = new THREE.Color(couleur), fer = new THREE.Color(0x2a2623), c = new THREE.Color(), h = creerHasard(77);
  const boite = (x, y, z, l, H, p, t) => { const b = new THREE.BoxGeometry(l, H, p).toNonIndexed(); b.translate(x, y, z); const n = b.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) t.toArray(k, i * 3); b.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.push(b); };
  for (let i = 0; i < 9; i++) boite(0, 2.33 + (h() - 0.5) * 0.05, -0.14 - i * 0.283, 0.12 + h() * 0.02, 4.6, 0.272, c.copy(col).multiplyScalar(0.8 + h() * 0.35));
  for (let j = 0; j < 5; j++) { boite(-0.08, 0.5 + j * 0.95, -1.27, 0.05, 0.13, 2.5, fer); boite(0.08, 0.5 + j * 0.95, -1.27, 0.05, 0.13, 2.5, fer); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) boite(s * 0.115, 0.5 + j * 0.95, -0.14 - i * 0.283, 0.035, 0.055, 0.055, fer); }
  const T = new THREE.BufferGeometry(); for (const nom of ['position', 'normal', 'color']) { let n = 0; for (const b of g) n += b.attributes[nom].array.length; const a = new Float32Array(n); n = 0; for (const b of g) { a.set(b.attributes[nom].array, n); n += b.attributes[nom].array.length; } T.setAttribute(nom, new THREE.BufferAttribute(a, 3)); } return T;
}

export function creerJournee(ctx, { endroits, figurants, abris, traces }) {
  const h = creerHasard(1406), vie = ctx.pnj.foule.vie, gens = vie.gens, bois = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { matiere: MATIERES.bois, simple: true });

  // ——— Portes de la ville ———
  const portes = Object.values(PORTES).map((P, i) => {
    const s = Math.sin(P.angle), c = Math.cos(P.angle), geo = vantail([0x3d5470, 0x46583c, 0x6a4c36][i]), battants = [-1, 1].map((k) => { const m = new THREE.Mesh(geo, bois); m.name = 'vantail'; m.castShadow = m.receiveShadow = true; const x = k * 2.56, z = 2.86; m.position.set(P.x + x * c + z * s, SOL, P.z - x * s + z * c); m.userData.k = k; ctx.scene.add(m); return m; });
    return { P, battants, k: -1, solides: [] };
  });
  let voulue = 0, etat = '', annonce = { etat: '' };
  const dire = (e) => { if (e === etat) return; etat = annonce.etat = e; ctx.evenements.emettre('portes', annonce); };
  function pousser(D, k) {
    if (D.k === k) return; D.k = k; for (const m of D.battants) { const q = m.userData.k, fin = q < 0 ? 1.12 : 0.4; m.rotation.y = D.P.angle + q * lisse(0, 1, k) * fin; } // l'un se ferme, l'autre reste entrebâillé
    const plein = k > 0.96; if (plein === D.solides.length > 0) return; if (!plein) { for (const id of D.solides) ctx.collisions.retirer(id); D.solides.length = 0; return; }
    for (const m of D.battants) { const a = m.rotation.y; D.solides.push(ctx.collisions.ajouterBoite({ x: m.position.x - Math.sin(a) * 1.27, y: SOL, z: m.position.z - Math.cos(a) * 1.27, lx: 0.2, ly: 4.6, lz: 2.5, rotY: a, marchable: false })); }
  }

  // ——— Étals : chacun a son heure ———
  const lever = abris.posts.map((_, i) => ({ de: 5.7 + h() * 1.5, a: 18.5 + h() * 1.2 + (i % 7 === 0 ? 0.4 : 0) }));

  // ——— Seuils : l'eau du matin, les balayures du soir ———
  const pieds = endroits.murs(38, 10, 78, 5.5).sort((a, b) => Math.hypot(a.x - 38, a.z - 10) - Math.hypot(b.x - 38, b.z - 10)), seuils = pieds.slice(0, 90).map((p) => {
    const a = p.a, x = p.x + Math.sin(a) * 0.7, z = p.z + Math.cos(a) * 0.7; return h() < 0.62 ? { t: traces.tache({ genre: EAU, x, z, a: a + (h() - 0.5) * 0.4, l: 0.9 + h() * 0.7, p: 0.8 + h() * 0.7 }), de: 5.6 + h() * 2.6, seche: 0.5 + h() * 0.7, x, z } : null;
  }).filter((s) => s?.t);
  const tas = pieds.filter((_, i) => i % 3 === 1).slice(0, 18).map((p) => { const a = p.a; return ['brins', p.x + Math.sin(a) * 0.35 - 30, p.z + Math.cos(a) * 0.35 - 20, { k: 0.26, n: 46, l: 0.09, h: 0.07 }]; });
  for (const [x, z] of [[27, 5], [34.6, -9], [45.4, -4.5], [38.6, 14.4], [21.6, -11], [50, 9]]) if (ctx.collisions.libre(x, 12.06, z, 0.3, 1)) tas.push(['brins', x - 30, z - 20, { k: 0.4, n: 80, l: 0.1, h: 0.1 }], ['foin', x - 30, z - 20, { k: 0.26, h: 0.12 }]);
  const balayures = fabriquerDecor(tas.map(([n, x, z, o]) => [n === 'foin' ? 'contenu' : n, x, z, n === 'foin' ? { quoi: 'noix', k: 0.2, h: 0.07 } : o]), { x: 30, y: SOL + 0.02, z: 20 }); balayures.name = 'balayures'; balayures.visible = false; ctx.scene.add(balayures);

  // ——— Lampes posées sur les seuils, la veille du vendredi ———
  const lampes = []; { const l = [...pieds], D = EVENEMENTS.lampes_seuils.lampes; for (const [x, z] of D.pres) for (const p of l.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 4)) if (!lampes.some((q) => q.p === p)) { const q = traces.lampe({ x: p.x + Math.sin(p.a) * 0.12, y: SOL + 0.1, z: p.z + Math.cos(p.a) * 0.12, taille: 1.7 }); if (q) lampes.push({ p, q, de: 18.7 + h() * 0.9, a: 22.4 + h() * 1.1 }); } }
  const huile = fabriquerDecor(lampes.map(({ q }) => ['lampe_huile', q.x - 30, q.z - 20, {}]), { x: 30, y: SOL + 0.01, z: 20 }); huile.name = 'lampes de seuil'; huile.visible = huile.castShadow = false; balayures.castShadow = false; ctx.scene.add(huile);

  // ——— La farine tombée du sac ———
  const farine = []; { const R = vie.rues, r = EVENEMENTS.farine.trainee.route, tampon = new Int16Array(64); for (let i = 1; i < r.length; i++) { const n = R.chemin(R.proche(...r[i - 1]), R.proche(...r[i]), tampon); for (let k = 1; k < n; k++) { const a = tampon[k - 1], b = tampon[k], L = Math.hypot(R.X[b] - R.X[a], R.Z[b] - R.Z[a]); for (let t = 0; t < L && farine.length < 70; t += 1.5 + h() * 0.9) { const c = 0.5 * Math.sin(farine.length * 0.9); const q = traces.tache({ genre: FARINE, x: R.X[a] + ((R.X[b] - R.X[a]) * t) / L + c * 0.6, z: R.Z[a] + ((R.Z[b] - R.Z[a]) * t) / L + c * 0.4, a: h() * 6, l: 0.3 + h() * 0.42, p: 0.2 + h() * 0.3 }); if (q) farine.push(q); } } } }

  // ——— Après la pluie, un enfant ———
  const flaque = (() => { const e = endroits.place(40, -3.4, 12, 2, 2, 0); return e && { e, t: traces.tache({ genre: FLAQUE, x: e.x, z: e.z, a: 0.4, l: 1.25, p: 0.9 }) }; })(); let enfant = null, saut = 0, sauts = 0;
  function sauter(dt) {
    if (!flaque) return; const m = ctx.meteo; traces.regler(flaque.t, Math.min(1, m.flaques * 1.6));
    const peut = m.pluie < 0.05 && m.flaques > 0.3 && !ctx.priere?.enCours && ctx.temps.heure > 6 && ctx.temps.heure < 19; if (!peut) { if (enfant) { figurants.rendre(enfant); enfant = null; } if (m.pluie > 0.3) sauts = 0; return; }
    if (!enfant && sauts < 14) enfant = figurants.prendre({ x: flaque.e.x + 0.1, z: flaque.e.z, angle: 1.4, tenue: 'gamin', allure: 2.1, gestes: ['rire', null] }); if (!enfant) return;
    if (!figurants.pris.has(enfant.g)) { enfant = null; return; } if (!figurants.arrive(enfant)) return;
    const g = enfant.g, avant = saut; saut += dt / 0.62; if (saut < 1) { g.y = SOL + 0.42 * 4 * Math.max(0, saut) * (1 - Math.max(0, saut)); g.angle += dt * 1.1; } else {
      g.y = SOL; if (avant < 1) { traces.gerbe(g.x, g.z, 16); const c = ctx.camera.position, d = Math.hypot(g.x - c.x, g.z - c.z); if (d < 40) ctx.son?.jouer?.('eclaboussure', { volume: 0.6, distance: d }); sauts++; saut = 1.01; } if (saut > 1.5 + (sauts % 5 === 0 ? 4 : (sauts % 3) * 0.5)) saut = sauts < 14 ? 0 : 1.02; if (sauts >= 14) { figurants.rendre(enfant); enfant = null; }
    }
  }

  let tic = 0, heure = ctx.temps.heure, premier = true; const veut = (x, oui, brusque, l) => { if (x.visible !== oui && (brusque || !vie.rues.vu(l.x, SOL, l.z))) x.visible = oui; }, ici = { x: 0, z: 0 };
  return {
    portes, seuils, lampes, huile, balayures, get etat() { return etat; },
    maj(dt) {
      const H = ctx.temps.heure, d = Math.abs(H - heure), brusque = premier || (d > 0.2 && d < 23.8); heure = H; premier = false; sauter(dt);
      const nuit = H >= FERME || H < OUVRE; if (brusque) { voulue = nuit ? 1 : 0; for (const D of portes) pousser(D, voulue); dire(nuit ? 'fermees' : 'ouvertes'); }
      const vers = nuit ? 1 : 0; if (voulue !== vers) {
        if (etat !== (vers ? 'ferment' : 'ouvrent')) { dire(vers ? 'ferment' : 'ouvrent'); for (const D of portes) { const c = ctx.camera.position, l = Math.hypot(D.P.x - c.x, D.P.z - c.z); if (l < 90) { ctx.son?.jouer?.('boutique', { volume: 2.4, distance: l, hauteur: 0.35 }); } } }
        voulue = vers > voulue ? Math.min(1, voulue + dt / LENTEUR) : Math.max(0, voulue - dt / LENTEUR); for (const D of portes) pousser(D, voulue); if (voulue === vers) dire(vers ? 'fermees' : 'ouvertes');
      }
      if ((tic -= dt) > 0 && !brusque) return; tic = 0.5; const J = ctx.jour?.evenements ?? [];
      for (let i = 0; i < lever.length; i++) { const f = H < lever[i].de || H > lever[i].a || ctx.jour?.ferme === i; abris.fermes[i] = f ? (brusque ? 2 : 1) : 0; if (brusque && !f) abris.etals.couvrir(i, false, true); }
      for (const s of seuils) traces.regler(s.t, Math.max(0, H < s.de ? 0 : Math.min(1, (H - s.de) * 26) * (1 - lisse(0.3, 1, (H - s.de) / (s.seche * 2)))) * (1 - ctx.meteo.mouille));
      const f = J.includes('farine') && H > 6.4 && H < 20 ? Math.max(0, 1 - lisse(12, 20, H)) * (1 - ctx.meteo.mouille) : 0; for (const q of farine) traces.regler(q, f);
      const soir = J.includes('lampes_seuils'); let une = false; for (const l of lampes) { const o = soir && H > l.de && H < l.a && ctx.meteo.pluie < 0.2; traces.allumer(l.q, o ? 1 : 0); une ||= o; }
      ici.x = 30; ici.z = 20; veut(huile, soir && H > 18.3, brusque || une, ici); veut(balayures, (H > 17.4 || H < 5) && ctx.meteo.pluie < 0.2, brusque, ici);
      // À l'heure des portes, ceux qui sont dehors pressent le pas
      for (const g of gens) { const p = !nuit && H > 19.2 && !g.poste && !g.scene && (g.etat === 1 || g.etat === 3); if (p && !g.presse) { g.presse = g.allure; g.allure = Math.max(g.allure, 1.75); } else if (!p && g.presse) { g.allure = g.presse; g.presse = 0; } }
    },
  };
}
