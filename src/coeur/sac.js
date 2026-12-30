/**
 * Le sac d'Abd al-Rahman : ce qu'il porte, ce qu'il a en main, ce qu'il ramasse, montre et donne. Touche I.
 *
 * ── Pour les missions ──────────────────────────────────────────────────────────────────────────
 *   ctx.sac.ajouter('licol')                 met un objet dans le sac (n facultatif) ; retirer(id, n) l'enlève
 *   ctx.sac.possede('licol')  .nombre('figue')
 *   ctx.sac.poser('licol', { x, z, y?, angle?, cle?, texte?, si? })   le pose dans le monde, à ramasser avec E.
 *                                            Rend de quoi l'enlever. `cle` : ramassé une fois, il ne reviendra pas.
 *   await ctx.sac.choisir({ qui, texte, accepte? })        le sac s'ouvre, le joueur répond avec un objet → id, ou null
 *   await ctx.sac.repondre({ qui, texte, juste: 'licol' | [..], rate(id) })   insiste jusqu'au bon objet → id, ou null s'il renonce.
 *                                            `rate` peut jouer une réplique (promesse) et rendre la question suivante.
 *   await ctx.sac.montrer('licol', 'garde')  il le montre à quelqu'un, qui réagit         → la réaction
 *   await ctx.sac.donner('pain', 'enfant')   il le donne ; l'échange prévu revient dans le sac
 *   ctx.sac.tenir('licol') / .ranger()       en main, sans rien faire d'autre             .enMain → id ou null
 * Pendant un dialogue : `await acteurs.converser(début)`, puis `await ctx.sac.repondre(…)`, puis `await acteurs.converser(suite)`.
 * Exemple complet et jouable : objets/demo_duel.js.
 *
 *   ctx.evenements.on('objet', ({ id, action, n, a }) => …)   action : ajouter | retirer | montrer | donner | ouvrir
 *   Traces laissées au récit : objet_<id>, montre_<id>_<qui>, donne_<id>_<qui>.
 * Tout est sauvegardé sous « sac ». Les objets eux-mêmes sont décrits dans objets/definitions.js.
 */
import * as THREE from 'three';
import { amortirAngle, lisse } from './hasard.js';
import { DEPART, NOMS, OBJETS, PAR_ETAPE, PAR_TERRE } from '../objets/definitions.js';
import { modele } from '../objets/modeles.js';
import { avecLampe } from '../objets/gestes_objets.js';
import { reagir } from '../objets/reactions.js';
import { creerEcranSac } from '../interface/sac.js';

const VOIX = { femme: 'Une passante', porteur: 'Un porteur', gamin: 'Un gamin', garde: 'Un garde', nomade: 'Un nomade', savant: 'Un vieil homme', soldat: 'Un soldat', etudiant: 'Un étudiant' };
const PORTEE = 2.7, petit = (t) => t.charAt(0).toLowerCase() + t.slice(1);

export async function creerSac(ctx) {
  const { evenements, joueur } = ctx, H = joueur.humain, garder = !ctx.test || new URLSearchParams(location.search).has('recit');
  const lu = (garder && ctx.sauvegarde.lire('sac')) || {}, etat = { stock: { ...(lu.stock ?? DEPART) }, pris: lu.pris ?? {}, dons: lu.dons ?? {}, dites: lu.dites ?? [] }, dites = new Set(etat.dites);
  const ecran = creerEcranSac(ctx); ctx.rendu?.demander?.(ecran.etoffe.scene, ecran.etoffe.camera); // prête avant la première ouverture
  const main = new Map(), poses = new Map(), minuteurs = [], regards = [];
  let enMain = null, occupe = false, cible = null, offre = null, tic = 0, moteur = null, aLaMain = null;
  const face = { position: new THREE.Vector3() }, depart = new THREE.Vector3(), but = new THREE.Vector3(), W = new THREE.Vector3();

  const sauver = () => { if (garder) { etat.dites = [...dites].slice(-80); ctx.sauvegarde.ecrire('sac', etat); } };
  const annoncer = (id, action, n = 1, a = null) => { evenements.emettre('objet', { id, action, n, a }); };
  const attendre = (s) => new Promise((fin) => minuteurs.push({ s, fin }));
  const connu = (id) => { if (!OBJETS[id]) console.warn(`Sac : objet inconnu « ${id} »`); return !!OBJETS[id]; };
  const lampe = () => !!ctx.lanterne?.portee;

  // ───────────── En main ─────────────
  function maille(id) {
    let o = main.get(id); if (!o) { o = modele(id); const m = OBJETS[id].main; o.position.fromArray(m.p); o.rotation.set(...m.r); o.scale.setScalar(m.k ?? 1); main.set(id, o); } return o;
  }
  function attacher(id) { aLaMain?.removeFromParent(); aLaMain = null; if (!id) { H.prise('D', null); return; } const o = maille(id), m = OBJETS[id].main; o.position.fromArray(m.p); o.rotation.set(...m.r); H.ancre('mainD').add(o); H.prise('D', OBJETS[id].prise); aLaMain = o; }
  function tenir(id) {
    if (!id) { ranger(); return false; } if (!connu(id) || !api.possede(id)) return false;
    if (OBJETS[id].gauche) { ranger(); ctx.lanterne?.allumer(); return true; }
    enMain = id; attacher(id); if (!joueur.aCheval) H.geste(avecLampe('tenir_objet', lampe()), { boucle: true }); return true;
  }
  function ranger() { if (!enMain) return; enMain = null; offre = null; attacher(null); if (/^tenir_objet/.test(H.gesteActuel ?? '')) H.geste(null); }

  // ───────────── Ouvrir ─────────────
  const liste = () => NOMS.filter((id) => etat.stock[id] > 0).map((id) => ({ id, n: etat.stock[id] }));
  async function ouvrir(demande = null) {
    if (occupe || ecran.actif) return null; occupe = true; const libre = !joueur.fige; if (libre) joueur.figer(true);
    try {
      const tenait = enMain; if (tenait) { enMain = null; attacher(null); }
      if (!joueur.aCheval && !demande) { H.geste('denouer'); ctx.son?.jouer('cuir'); await attendre(0.6); }
      annoncer(null, 'ouvrir'); const r = await ecran.ouvrir({ objets: liste(), demande });
      if (r && !demande) tenir(r.id); return r?.id ?? null;
    } finally { occupe = false; if (libre) joueur.figer(false); }
  }

  // ───────────── Les autres ─────────────
  /** Personnage du récit ou passant de la foule, vus de la même façon. */
  function personne(p) {
    if (typeof p === 'string') p = ctx.pnj.obtenir(p); if (!p) return null;
    if (p.humain) return { id: p.id, tenue: p.tenue, humain: p.humain, position: p.position, voix: p.id, source: p, tourner() { p.tournerVers(joueur.position); } };
    const h = p.corps?.humain; if (!h) return null; const t = p.tenue;
    return { id: null, tenue: t, humain: h, position: p, voix: p.voix ?? VOIX[t] ?? 'Un passant', source: p, tourner() { p.pause = 4.5; p.face = true; } };
  }
  function chercher() {
    const j = joueur.position, a = joueur.angle; let m = null, note = 1e9;
    const voir = (p, x, y, z) => { const dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz); if (d > PORTEE || d < 0.2 || Math.abs(y - j.y) > 1.6) return; const n = d - 1.2 * ((dx * Math.sin(a) + dz * Math.cos(a)) / d); if (n < note) { note = n; m = p; } };
    for (const p of ctx.pnj.tous.values()) if (p.actif && !p.endormi) voir(p, p.position.x, p.position.y, p.position.z);
    for (const g of ctx.pnj.foule?.gens ?? []) if (g.corps && !g.assis && g.etat) voir(g, g.x, g.y, g.z);
    if (m !== cible) { cible = m; if (offre && offre.a !== m) offre = null; } if (m) { const q = m.position ?? m; face.position.set(q.x, q.y, q.z); }
  }
  const monde = () => ({ nuit: ctx.ciel.nuit > 0.5, phase: moteur?.phase?.(), faits: moteur?.etat?.faits ?? {} });
  function dire(q, texte, geste, humeur) { const t = 1.4 + texte.length * 0.05; if (geste) q.humain.geste(geste); q.humain.humeur(humeur ?? null); q.humain.parler(texte, t); ctx.interface.rumeur(q.voix, texte, t + 1); ctx.son?.jouer('dialogue'); minuteurs.push({ s: t, fin() { q.humain.parler(false); q.humain.humeur(null); } }); return t; }
  /** Se place à portée de bras et face à face. */
  async function approcher(x, z, portee, duree = 0.3) {
    const d = Math.hypot(x - joueur.position.x, z - joueur.position.z); depart.copy(joueur.position); const k = d > portee && d < 4 ? (d - portee) / d : 0; but.set(depart.x + (x - depart.x) * k, depart.y, depart.z + (z - depart.z) * k);
    if (k && !ctx.collisions.libre(but.x, but.y + 0.05, but.z, joueur.RAYON, joueur.TAILLE)) but.copy(depart); const angle = Math.atan2(x - depart.x, z - depart.z); let t = 0;
    await new Promise((fin) => minuteurs.push({ s: duree, fin, pas(dt) { t += dt; const u = lisse(0, 1, Math.min(1, t / duree)); joueur.position.x = depart.x + (but.x - depart.x) * u; joueur.position.z = depart.z + (but.z - depart.z) * u; joueur.angle = amortirAngle(joueur.angle, angle, 14, dt); } }));
  }
  const tranquille = async (f) => { const libre = !joueur.fige; if (libre) joueur.figer(true); try { return await f(); } finally { if (libre) joueur.figer(false); } };

  async function montrer(id, pnj) {
    const q = personne(pnj); if (!q || !connu(id) || !api.possede(id)) return null;
    return tranquille(async () => {
      if (enMain !== id && !OBJETS[id].gauche) tenir(id); q.tourner(); await approcher(q.position.x, q.position.z, 1.35);
      H.geste(avecLampe('montrer_objet', lampe())); H.regarder(q.humain.ancre('tete')); regards.push({ h: q.humain, o: aLaMain ?? ctx.lanterne?.objet ?? H.groupe, t: 3 }); await attendre(0.75);
      const r = reagir(id, q.id, q.tenue, monde(), dites); dites.add(r.texte); offre = r.veut ? { id, a: q.source, r } : null; const t = dire(q, r.texte, r.geste, r.humeur);
      annoncer(id, 'montrer', 1, q.id ?? q.tenue); if (q.id) evenements.emettre('trace', `montre_${id}_${q.id}`); sauver(); await attendre(Math.min(1.6, t)); H.regarder(null); return r;
    });
  }
  async function donner(id, pnj, r = offre?.r) {
    const q = personne(pnj); if (!q || !api.possede(id)) return false;
    return tranquille(async () => {
      if (enMain !== id) tenir(id); q.tourner(); await approcher(q.position.x, q.position.z, 1.02, 0.4); H.geste(avecLampe('donner_objet', lampe())); H.regarder(q.humain.ancre('tete')); await attendre(0.35); q.humain.geste('prendre'); await attendre(0.6);
      // L'objet change de main
      const o = aLaMain; aLaMain = null; enMain = null; offre = null; H.prise('D', null); if (o) { q.humain.ancre('mainD').add(o); q.humain.prise('D', OBJETS[id].prise); minuteurs.push({ s: 2.2, fin() { if (o !== aLaMain) o.removeFromParent(); q.humain.prise('D', null); } }); }
      api.retirer(id, 1, 'donner', q.id ?? q.tenue); ctx.son?.jouer('prendre'); evenements.emettre('trace', `donne_${id}_${q.id ?? q.tenue}`); await attendre(0.5);
      const t = dire(q, r?.merci ?? 'Pour moi ? Dieu te le rende.', 'saluer', 'joie');
      if (r?.contre) { await attendre(Math.min(1.5, t)); q.humain.geste('donner_objet'); await attendre(0.5); H.geste(avecLampe('prendre', lampe())); await attendre(0.55); for (const c in r.contre) api.ajouter(c, r.contre[c]); } else await attendre(0.8);
      H.regarder(null); return true;
    });
  }

  // ───────────── Par terre ─────────────
  let numero = 0;
  function poser(id, { x, y, z, angle = 0, cle = null, texte = null, si = null, n = 1 } = {}) {
    if (!connu(id) || (cle && etat.pris[cle])) return () => {};
    const o = modele(id), no = ++numero, p = { id, n, o, cle, texte, si, position: o.position, retirer: null }; o.position.set(x, y ?? ctx.collisions.sol(x, ctx.terrain.hauteur(x, z) + 1, z), z); o.rotation.y = angle; ctx.scene.add(o); poses.set(no, p);
    p.oter = () => { o.removeFromParent(); p.retirer?.(); poses.delete(no); }; brancher(p, no); return p.oter;
  }
  function brancher(p, no) { if (moteur && !p.retirer) p.retirer = moteur.interactions.ajouter({ id: `sac_terre_${no}`, objet: p, rayon: 2.4, priorite: 2, texte: p.texte ?? `Ramasser ${petit(OBJETS[p.id].nom)}`, si: () => !joueur.aCheval && !occupe && (!p.si || p.si()), faire: () => ramasser(p) }); }
  function ramasser(p) {
    return tranquille(async () => {
      const bas = p.position.y - joueur.position.y < 0.55; ranger(); await approcher(p.position.x, p.position.z, bas ? 0.62 : 0.68); H.geste(avecLampe(bas ? 'ramasser' : 'prendre', lampe())); await attendre(bas ? 0.78 : 0.62);
      // Du sol à la paume : l'objet rejoint la main en deux images, sans saut
      const a = p.o; H.ancre('mainD').attach(a); H.prise('D', OBJETS[p.id].prise); const p0 = a.position.clone(), q0 = a.quaternion.clone(), m = OBJETS[p.id].main, q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...m.r)), p1 = new THREE.Vector3().fromArray(m.p); let t = 0;
      await new Promise((fin) => minuteurs.push({ s: 0.16, fin, pas(dt) { t += dt; const u = Math.min(1, t / 0.14); a.position.lerpVectors(p0, p1, u); a.quaternion.slerpQuaternions(q0, q1, u); } }));
      ctx.son?.jouer('prendre'); await attendre(bas ? 0.75 : 0.6); H.prise('D', null); p.oter(); if (p.cle) etat.pris[p.cle] = 1; api.ajouter(p.id, p.n); ctx.interface.rumeur('ibn', OBJETS[p.id].ligne, 0);
    });
  }
  /** Ce que l'histoire a déjà donné, et ce qui traîne encore par terre. */
  function suivreEtape({ id }) {
    if (!moteur) return; if (moteur.rang(id) === 0) { etat.stock = { ...DEPART }; etat.pris = {}; etat.dons = {}; dites.clear(); semer(); }
    for (const e in PAR_ETAPE) if (!etat.dons[e] && moteur.rang(e) >= 0 && moteur.rang(e) < moteur.rang(id)) { etat.dons[e] = 1; for (const o in PAR_ETAPE[e]) api.ajouter(o, PAR_ETAPE[e][o], { discret: true }); } sauver();
  }
  let semes = [];
  function semer() {
    for (const f of semes) f(); semes = [];
    for (const t of PAR_TERRE) { if (!moteur.ancres.existe?.(t.ancre)) continue; const a = moteur.ancres.ancre(t.ancre); semes.push(poser(t.id, { x: a.x + (t.dx ?? 0), z: a.z + (t.dz ?? 0), angle: t.angle ?? 0.7, cle: `terre_${t.id}`, si: t.des ? () => moteur.rang() >= moteur.rang(t.des) : null })); }
  }

  const api = {
    ecran, etat, get enMain() { return enMain; }, get ouvert() { return ecran.actif; }, get occupe() { return occupe; }, get cible() { return cible; }, maille,
    ajouter(id, n = 1, { discret = false } = {}) { if (!connu(id)) return false; const neuf = !etat.stock[id]; etat.stock[id] = (etat.stock[id] ?? 0) + n; sauver(); annoncer(id, 'ajouter', n); if (neuf) evenements.emettre('trace', `objet_${id}`); if (!discret) ctx.interface.encre?.(n > 1 && OBJETS[id].pluriel ? OBJETS[id].pluriel : OBJETS[id].nom, 'dans le sac'); return true; },
    retirer(id, n = 1, action = 'retirer', a = null) { if (!(etat.stock[id] >= n)) return false; if ((etat.stock[id] -= n) <= 0) { delete etat.stock[id]; if (enMain === id) ranger(); } sauver(); annoncer(id, action, n, a); return true; },
    possede: (id) => (etat.stock[id] ?? 0) > 0, nombre: (id) => etat.stock[id] ?? 0,
    ouvrir: () => ouvrir(), tenir, ranger, poser, montrer, donner,
    choisir: ({ qui, texte, accepte } = {}) => ouvrir({ qui, texte, accepte }),
    async repondre({ qui, texte, juste, rate }) {
      const bons = [].concat(juste); let q = texte;
      for (;;) { const id = await api.choisir({ qui, texte: q }); if (!id) return null; if (bons.includes(id)) { tenir(id); H.geste(avecLampe('montrer_objet', lampe())); ctx.son?.jouer('idee'); annoncer(id, 'montrer', 1, qui); evenements.emettre('trace', `montre_${id}_${qui}`); return id; } tenir(id); H.geste('montrer_objet'); q = (await rate?.(id)) ?? texte; }
    },
    /** La petite scène d'essai : le duel de Bou Saïd, licol en main. */
    demo: async () => (await import('../objets/demo_duel.js')).jouerDemo(ctx),
    /** Une fois par image, en temps réel. */
    maj(reel) {
      const dt = ctx.enPause ? 0 : reel * (ctx.ralenti ?? 1);
      for (let i = minuteurs.length - 1; i >= 0; i--) { const m = minuteurs[i]; m.pas?.(dt); if ((m.s -= dt) <= 0) { minuteurs.splice(i, 1); m.fin(); } }
      for (let i = regards.length - 1; i >= 0; i--) { const r = regards[i]; r.h.regarder(r.o); if ((r.t -= dt) <= 0) { r.h.regarder(null); regards.splice(i, 1); } }
      ecran.maj(reel); if (ecran.actif || ctx.enPause) return;
      const e = ctx.entrees, libre = !occupe && !joueur.fige && !ctx.sceneActive && !ctx.recit?.occupe && !ctx.interface?.ouvert;
      if (e.sac && libre && joueur.auSol) { ouvrir(); return; }
      if (!enMain) { cible = null; return; }
      if ((tic -= dt) < 0) { tic = 0.12; chercher(); }
      if (e.annuler && libre) { ranger(); ctx.son?.jouer('tissu'); return; }
      // En courant ou en grimpant, le bras se libère ; au pas, il ramène l'objet devant lui
      const v = Math.hypot(joueur.vitesse.x, joueur.vitesse.z), vite = v > 3.6 || !joueur.auSol || joueur.aCheval, g = H.gesteActuel;
      if (vite && /^tenir_objet/.test(g ?? '')) H.geste(null); else if (!vite && !g && !joueur.fige) H.geste(avecLampe('tenir_objet', lampe()), { boucle: true });
    },
  };

  evenements.on('etape', suivreEtape);
  evenements.on('monter', () => ranger());
  ctx.recit?.pret?.then?.(() => {
    moteur = ctx.recit.moteur; if (!moteur?.interactions) { moteur = null; return; } for (const [no, p] of poses) brancher(p, no); semer(); if (ctx.recit.etat?.etape && ctx.recit.demarre) suivreEtape({ id: ctx.recit.etat.etape });
    moteur.interactions.ajouter({ id: 'sac_montrer', objet: face, rayon: PORTEE + 0.2, priorite: 4, si: () => !!enMain && !!cible && !occupe && !joueur.aCheval, texte: () => (offre ? `Donner ${petit(OBJETS[enMain].nom)}` : `Montrer ${petit(OBJETS[enMain].nom)}`), faire: () => (offre && offre.id === enMain ? donner(enMain, cible) : montrer(enMain, cible)) });
  });
  void W; return api;
}
