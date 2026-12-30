/**
 * Lecteur de cinématiques. Une scène est une fabrique (ctx, m, k) qui renvoie :
 * { plans, scene?, maj(dt, t)?, cadre(oeil, dt)?, preparer()?, lieux?, sortir()? }.
 *   cadre : appelé une fois la caméra posée · preparer : travail lourd, fait avant le lever de rideau
 *   lieux : points de vue dont l'éclairage diffère, à compiler d'avance
 *
 * Un plan : { d, de, a?, par?, vise, vers?, fov, fovA?, courbe?, main?, flou? }
 *   d : durée · de, a : positions de la caméra · par : point de passage courbe
 *   vise, vers : points visés · fov, fovA : focales (ou fov(u)) · main : tremblé d'épaule
 *   flou : { foyer en mètres | sur : point net, ouverture } ; sans lui, tout est net
 * Un point est [x, y, z], un Vector3, ou une fonction (cible, u, t) qui le remplit.
 */
import * as THREE from 'three';
import { debit } from '../interface/debit.js';
import { attendre, ecouler, annoncerReflets } from '../coeur/programmes.js';
import { poserReflets } from '../coeur/optique/reflets_cuits.js';
import { creerPatience } from '../coeur/optique/patience.js';
import { filmer } from './scenes/outils.js';
import { prologue } from './scenes/prologue.js';
import { tente } from './scenes/tente.js';
import { serment } from './scenes/serment.js';
import { revelation } from './scenes/revelation.js';
import { armee } from './scenes/arrivee.js';
import { JOUER } from './jouer.js';
import { prologue as prologueAncien } from './scenes/prologue_ancien.js';
import { tente as tenteAncienne } from './scenes/tente_ancienne.js';
import { armee as armeeAncienne } from './scenes/arrivee_ancienne.js';

const NUIT = '#080605', MAINTIEN = 1.1, PATIENCE = 180000, RETARD = 40000, ROBES = 8000, VIDE = new THREE.Scene(); // ms. PATIENCE : garde-fou seulement, car dessiner avec un programme pas prêt fige la page jusqu'à ce qu'il le soit ; attendre ne la fige pas. RETARD : ce qu'on laisse à la carte pour finir ses images

/** avant : carton tenu le temps de bâtir une scène lourde · sansFondu : on entre directement depuis le jeu · fin : couleur du fondu de sortie, ou null · robes : des assis dès la première image, leur étoffe doit être posée avant. */
const SCENES = {
  prologue: { creer: JOUER.prologue ? prologue : prologueAncien, ambiance: 'damas', fin: '#f6e6bd', ouverture: 2.4, apres: (ui) => ui.carton('Tunis, 1347', { sous: 'Cinquante-trois ans plus tôt.', duree: 2.6, jour: true }) },
  serment: { creer: serment, fin: NUIT },
  revelation: { creer: revelation, fin: null, sansFondu: true },
  armee: { creer: JOUER.rempart ? armee : armeeAncienne, fin: NUIT },
  tente: { creer: JOUER.tente ? tente : tenteAncienne, fin: NUIT, ouverture: 1.8, robes: true, avant: ['Damas, 1401', 'Cinquante-trois ans plus tard.'] },
};

/** Proportions de l'image au cinéma : les bandes de la feuille de style cachent le reste. */
const CADRE = 2.388;

const COURBES = { lin: (u) => u, doux: (u) => u * u * (3 - 2 * u), sortie: (u) => 1 - (1 - u) * (1 - u), entree: (u) => u * u };

function lire(p, cible, u, t) {
  if (typeof p === 'function') p(cible, u, t); else if (Array.isArray(p)) cible.set(p[0], p[1], p[2]); else cible.copy(p);
  return cible;
}

export function creerCinematiques(ctx, m) {
  let c = null, appui = false, relache = false, reserve = null;
  const fil = creerPatience(); // montre que ça avance, dès que l'attente se sent
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), vise = new THREE.Vector3(), net = new THREE.Vector3(), flou = { foyer: 0, ouverture: 2.8 };
  addEventListener('keydown', (e) => { if (e.code !== 'Space' && e.code !== 'Enter') return; appui = true; if (!e.repeat) relache = true; });   // un nouvel appui compte, même pendant le noir du chargement
  addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') appui = false; });
  addEventListener('blur', () => { appui = false; });

  /** Boîte à outils donnée aux scènes. */
  function outils(moi) {
    const k = {
      THREE,
      /** Appelle fn quand la scène atteint l'instant t. */
      a(t, fn) { moi.actes.push({ t, fn }); },
      son(t, nom, o) { k.a(t, () => ctx.son?.jouer(nom, o)); },
      musique(t, nom, fondu) { k.a(t, () => ctx.son?.musique(nom, fondu)); },
      /** Réplique sous-titrée ; `h` bouge les lèvres. Sans `qui`, c'est la voix du récit. Si une prise existe, le souffle part un peu avant t, et la scène attend la voix. */
      dire(t, qui, texte, d = debit(texte, qui).duree + 1.7, h = null, ecouteur = null) {
        const jeton = {}, avance = Math.min(t, ctx.voix?.avance(qui, texte) ?? 0); let v = null; ctx.voix?.preparer([{ qui, texte }]);
        k.a(t - avance, () => { v = ctx.voix?.dire(qui, texte, { humain: h, ecouteur, avance }) ?? null; if (v) { moi.voix = v; moi.borne = t + d; } });
        k.a(t, () => { moi.parole = jeton; ctx.interface.sousTitre({ qui, texte, duree: d, voix: v?.reste }); if (!v) h?.parler?.(texte, debit(texte, qui).duree); });
        k.a(t + Math.min(d - 0.4, debit(texte, qui).duree), () => { if (!v) h?.parler?.(false); });
        k.a(t + d, () => { if (moi.parole === jeton) ctx.interface.sousTitre(null); });
      },
    };
    return k;
  }

  /** Place ctx.camera selon l'instant courant. */
  function cadrer() {
    const { plans } = c.s, cam = ctx.camera;
    let i = 0, t0 = 0;
    while (i < plans.length - 1 && c.t >= t0 + plans[i].d) t0 += plans[i++].d;
    const p = plans[i], brut = Math.min(1, Math.max(0, (c.t - t0) / p.d)), u = COURBES[p.courbe || 'doux'](brut);
    lire(p.de, A, u, c.t);
    if (p.a) {
      lire(p.a, B, u, c.t);
      if (p.par) { lire(p.par, C, u, c.t); const v = 1 - u; A.multiplyScalar(v * v).addScaledVector(C, 2 * u * v).addScaledVector(B, u * u); } else A.lerp(B, u);
    }
    lire(p.vise, vise, u, c.t);
    if (p.vers) vise.lerp(lire(p.vers, B, u, c.t), u);
    const e = ctx.confort?.secousses === false ? 0 : p.main ?? 0.004, t = c.t;
    A.x += e * Math.sin(t * 0.9 + i); A.y += e * 0.7 * Math.sin(t * 1.3 + i * 2); vise.y += e * 0.8 * Math.sin(t * 0.7 + 1);
    cam.position.copy(A); cam.up.set(0, 1, 0); cam.lookAt(vise);
    const fov = typeof p.fov === 'function' ? p.fov(u) : p.fov + ((p.fovA ?? p.fov) - p.fov) * u;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    // Mise au point : ce qu'on regarde est net, le reste s'efface
    const decor = (c.s.scene ?? ctx.scene).userData;
    if (p.flou) { flou.ouverture = p.flou.ouverture ?? 2.8; if (p.flou.sur) { lire(p.flou.sur, net, u, c.t); flou.foyer = Math.max(0.2, -net.applyMatrix4(cam.matrixWorldInverse).z); } else flou.foyer = p.flou.foyer ?? 0; decor.profondeur = flou; } else decor.profondeur = null;
    if (c.plan !== i) { c.plan = i; ctx.rendu?.adapter?.(); }        // à chaque coupe, l'œil s'habitue d'un coup
  }

  /** Tout ce que la scène montrera, ombres comprises, fabriqué sans figer la page. */
  async function demanderTout(scene, oeil) { ctx.rendu.demander(scene, oeil); await attendre(ctx.renderer, null, PATIENCE); }
  /**
   * Les reflets changent les programmes. On compile donc d'abord, sans bloquer la page, avec des reflets vides de même taille :
   * sinon la fabrication des vrais reflets attend chaque programme, et le menu se fige plusieurs secondes.
   */
  async function devancer(scene, oeil) {
    if (!scene.userData.sonde || scene.environment ) return;
    if (await poserReflets(ctx.renderer, scene)) { await demanderTout(scene, oeil); return; } // déjà cuits : rien à fabriquer, moitié moins de programmes
    annoncerReflets(ctx.renderer);
    await demanderTout(scene, oeil); if (scene.environment) return; // le premier passage des reflets voit la scène sans eux
    const fabrique = new THREE.PMREMGenerator(ctx.renderer), vide = fabrique.fromScene(new THREE.Scene(), 0, 0.1, 10, { size: 128 });
    scene.environment = vide.texture;
    try { await demanderTout(scene, oeil); } finally { if (scene.environment === vide.texture) scene.environment = null; vide.dispose(); fabrique.dispose(); }
  }

  /** Compile la scène et fabrique ses reflets ; puis encore une fois, au cas où un éclairage aurait changé. */
  async function chauffer(scene, oeil = ctx.camera) {
    if (!ctx.rendu?.preparer) { await ctx.renderer?.compileAsync?.(scene, oeil); return; }
    await devancer(scene, oeil); await ctx.rendu.preparer(scene, oeil); await demanderTout(scene, oeil);
  }

  /**
   * Une image de la scène, puis on attend que la carte l'ait finie, en ne lui montrant que du vide : lui envoyer quoi que ce soit
   * pendant qu'elle travaille figerait la page jusqu'à quatorze secondes. Rend la durée, en millisecondes.
   */
  async function dessiner(moi, fin) {
    const t = performance.now(), scene = moi.s.scene; if (c !== moi) return 0; if (scene) ctx.sceneActive = scene;
    await new Promise(requestAnimationFrame); if (c !== moi) return 0;
    if (scene) ctx.sceneActive = VIDE; await ecouler(ctx.renderer, Math.max(0, fin - performance.now())); return performance.now() - t;
  }
  /** Le premier dessin d'une matière est lent : quelques matières nouvelles par image. */
  async function devoiler(moi, fin) {
    const l = []; moi.s.scene?.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { const m = Array.isArray(o.material) ? o.material[0] : o.material; l.push({ o, masque: o.layers.mask, ecarte: o.frustumCulled, cle: `${m?.name}|${m?.uuid}|${!!o.isSkinnedMesh}|${!!o.isInstancedMesh}|${!!o.morphTargetInfluences}` }); } });
    if (!l.length) return; l.sort((a, b) => (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0)); for (const x of l) { x.o.layers.mask = 0; x.o.frustumCulled = false; }
    try {
      await dessiner(moi, fin);
      for (let i = 0, n = 2; i < l.length && c === moi && performance.now() < fin;) {
        for (let k = 0, objets = 0; i < l.length && objets < 40; i++, objets++) { if (!i || l[i].cle !== l[i - 1].cle) { if (k === n) break; k++; } l[i].o.layers.mask = l[i].masque; }
        const ms = await dessiner(moi, fin); n = ms > 500 ? Math.max(1, n >> 1) : ms < 200 ? Math.min(16, n * 2) : n; fil.avancer(i / l.length);
      }
    } finally { for (const x of l) { x.o.layers.mask = x.masque; x.o.frustumCulled = x.ecarte; } }
  }

  /**
   * Sous le noir, une vraie image du début de chaque plan, puis on attend que la carte graphique n'ait plus rien en retard.
   * Sans cela, elle finit ce travail rideau levé : la scène restait figée jusqu'à neuf secondes.
   */
  async function repeter(moi, fin) {
    const caches = []; moi.s.scene?.traverse((o) => { if (!o.visible && o.name.startsWith('humain:')) { o.visible = true; caches.push(o); } }); // ceux qui n'entrent que plus tard
    let t = 0; const poser = (a) => { moi.t = a; cadrer(); moi.s.cadre?.(ctx.camera.position, 0); };
    try { poser(0.01); await devoiler(moi, fin); for (const p of moi.s.plans) { if (c !== moi) return; if (performance.now() > fin) break; poser(t + 0.01); await dessiner(moi, fin); t += p.d; } } finally { moi.t = 0; moi.plan = undefined; for (const o of caches) o.visible = false; }
    if (c !== moi) return; poser(0); await dessiner(moi, fin); if (c === moi) ctx.sceneActive = moi.s.scene ?? null;
  }

  const neuve = (id) => ({ id, def: SCENES[id], t: 0, actes: [], s: null, tenue: 0 });
  /** Construit la scène d'une cinématique ; rien ne se voit ni ne s'entend encore. */
  async function construire(moi) {
    if (ctx.voix) await Promise.race([ctx.voix.pret, new Promise((ok) => setTimeout(ok, 300))]);
    filmer(null); const s = await moi.def.creer(ctx, m, outils(moi));
    moi.duree = s.plans.reduce((x, p) => x + p.d, 0); moi.actes.sort((x, y) => x.t - y.t);
    await s.preparer?.(); return s;
  }

  /** La voix commande : si elle déborde de sa place, l'horloge de la scène ralentit un peu, puis attend. Les silences d'après restent entiers. */
  function auPasDeLaVoix(dt) {
    const v = c.voix; if (!v) return dt; if (v.fini) { c.voix = null; return dt; }
    const place = c.borne - c.t - 0.02, u = place / Math.max(0.01, v.reste); return u >= 1 ? dt : Math.max(0, Math.min(place, dt * Math.max(0.6, u)));
  }
  function avancer(reel) {
    const dt = auPasDeLaVoix(reel); c.t += dt;
    while (c.actes.length && c.actes[0].t <= c.t) { const x = c.actes.shift(); try { x.fn(); } catch (e) { console.error(`Cinématique ${c.id} :`, e); } }
    c.s.maj?.(dt || reel, c.t);                                 // la scène attend, les gens respirent
    cadrer(); c.s.cadre?.(ctx.camera.position, dt);
  }

  function demonter(moi) {
    if (moi.demonte) return; moi.demonte = true;
    const ui = ctx.interface; moi.voix?.couper(); moi.voix = null;
    ui.sousTitre(null); ui.passer(null); ui.bandes(false);
    ctx.sceneActive = null; delete ctx.scene.userData.profondeur; delete ctx.scene.userData.cadre; ctx.rendu?.adapter?.();
    try { moi.s?.sortir?.(); } catch (e) { console.error(`Cinématique ${moi.id} :`, e); }
    ctx.son?.imposerAmbiance?.(null);
    ctx.temps.vitesse = moi.vitesse;
    ctx.joueur.figer(false);
    if (c === moi) c = null;
    ctx.cameraJeu?.reprendre(!moi.def.fin && !moi.interrompue);
  }

  async function terminer(moi) {
    if (moi.sortie) return; moi.sortie = true;
    const { def } = moi, ui = ctx.interface; moi.voix?.couper(); moi.voix = null;
    ui.sousTitre(null); ui.passer(null);
    if (def.fin) await ui.fondu(1, moi.passee ? 0.45 : 1.3, def.fin);
    if (moi.demonte) return;
    demonter(moi);
    if (def.apres) { m.masque = true; try { await def.apres(ui); } finally { m.masque = false; } }
    moi.fin();
  }

  return {
    /** Prépare une cinématique à l'avance, pendant que l'écran montre autre chose. Tenue quand la première image est prête. */
    preparer(id) {
      if (reserve?.id === id) { fil.suivre(ctx.renderer); return reserve.scene; } if (reserve) this.oublier(); // redemandée : le joueur attend
      const moi = neuve(id), r = { id, moi }, oeil = new THREE.PerspectiveCamera(45, ctx.camera.aspect, ctx.camera.near, ctx.camera.far); reserve = r;
      r.scene = (async () => {
        const s = await construire(moi);
        if (s.scene) for (const [x, y, z] of (s.lieux || [[0, 2, 0]]).toReversed()) { if (reserve !== r && c !== moi) break; oeil.position.set(x, y, z); oeil.updateMatrixWorld(); s.cadre?.(oeil.position, 0); await Promise.race([chauffer(s.scene, oeil), new Promise((ok) => setTimeout(ok, PATIENCE))]); }
        return s;
      })();
      r.scene.catch((e) => { console.error(`Cinématique ${id} :`, e); if (reserve === r) reserve = null; }); return r.scene;
    },
    /** Rend ce qui avait été préparé pour rien. */
    oublier() { const r = reserve; reserve = null; r?.scene.then((s) => s.sortir?.(), () => {}); },
    get active() { return !!c; },
    get id() { return c?.id ?? null; },
    get temps() { return c?.prete ? c.t : 0; },
    get duree() { return c?.duree ?? 0; },
    /** Joue une scène ; la promesse est tenue quand elle est finie, passée ou arrêtée. */
    async jouer(id) {
      const def = SCENES[id];
      if (!def) { console.warn(`Cinématique inconnue « ${id} »`); return; }
      if (c) { c.interrompue = true; const v = c; demonter(v); v.fin?.(); }
      const ui = ctx.interface, prete = reserve?.id === id ? reserve : null, moi = prete?.moi || neuve(id); reserve = null; moi.vitesse = ctx.temps.vitesse;
      let fin; const promesse = new Promise((ok) => { fin = ok; }); moi.fin = fin;
      c = moi; relache = false;
      ctx.joueur.figer(true); ui.invite(null); ui.objectif(null); ui.bandes(true);
      if (!def.sansFondu && ui.opaciteFondu < 0.99) await ui.fondu(1, 0.6, NUIT);
      if (c !== moi) return promesse;
      let fermer = null; const t0 = performance.now(), pause = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
      if (def.avant && !prete) { fermer = ui.ouvrirCarton(def.avant[0], { sous: def.avant[1] }); await pause(1.5); }
      if (!def.sansFondu) fil.suivre(ctx.renderer);
      try {
        const s = await (prete ? prete.scene : construire(moi)); filmer(ctx.camera);
        if (c !== moi) { fil.finir(); fermer?.(); s.sortir?.(); return promesse; }
        ctx.cameraJeu?.prendre();
        moi.s = s; cadrer(); s.cadre?.(ctx.camera.position, 0); if (!def.sansFondu) (s.scene ?? ctx.scene).userData.cadre = CADRE;
        // Compile avant de lever le rideau. La scène n'est branchée qu'ensuite : la dessiner entre-temps referait tout, en bloquant.
        if (s.scene && !prete) { s.maj?.(1e-4, 0); await Promise.race([chauffer(s.scene), new Promise((ok) => setTimeout(ok, PATIENCE))]).catch(() => {}); }
        else if (!s.scene && !def.sansFondu && ctx.rendu?.demander) await Promise.race([demanderTout(ctx.scene, ctx.camera), new Promise((ok) => setTimeout(ok, 8000))]).catch(() => {}); // jouée dans le monde : ce qu'elle y ajoute se prépare sous le noir
        if (c === moi) ctx.sceneActive = s.scene ?? null;
        if (c === moi && !def.sansFondu) { if (def.ambiance) ctx.son?.imposerAmbiance?.(def.ambiance); await repeter(moi, performance.now() + RETARD); } // on entend le lieu avant de le voir : jamais un noir muet
        const robes = def.robes && s.scene?.userData.robes; if (robes) for (const t = performance.now(); c === moi && !robes() && performance.now() - t < ROBES;) await pause(0.05); // l'étoffe des assis se calcule à part : brute, elle gâcherait leur plan
      } catch (e) {                                               // une scène en panne ne bloque jamais l'histoire
        console.error(`Cinématique ${id} :`, e); fil.finir(); fermer?.(); moi.interrompue = true; demonter(moi); fin(); return promesse;
      }
      fil.finir();
      if (c === moi && fermer) {                                   // le carton s'efface sur la scène
        await pause(Math.max(0, 3.4 - (performance.now() - t0) / 1000)); fermer(); await pause(0.35);
      }
      if (c !== moi) { fermer?.(); return promesse; }
      moi.prete = true;
      if (!def.sansFondu) ui.fondu(0, def.ouverture ?? 1.2);
      return promesse;
    },
    /** Coupe net, sans fondu (saut d'étape, retour au titre). */
    arreter() { if (!c) return; const moi = c; moi.interrompue = true; demonter(moi); moi.fin?.(); },
    passer() { if (c?.prete) { c.passee = true; terminer(c); } },
    /** Avance de s secondes d'un coup, par petits pas (mise au point et tests). */
    avancer(s) { while (c?.prete && !c.sortie && s > 0) { avancer(Math.min(s, 1 / 30)); s -= 1 / 30; if (c && c.t >= c.duree) break; } },
    maj(dt) {
      if (!c?.prete) return;
      const moi = c, ui = ctx.interface;
      if (!ctx.joueur.fige) ctx.joueur.figer(true);               // un dialogue coupé à la reprise peut avoir rendu la main
      avancer(dt);
      if (moi.sortie) return;
      const tenu = appui || !!ctx.entrees?.passer;
      if (!tenu) relache = true;
      if (!moi.invite && moi.t > 1.2) { moi.invite = true; ui.passer(0); }
      if (tenu && relache) { moi.tenue += dt; ui.passer(Math.min(1, moi.tenue / MAINTIEN)); if (moi.tenue >= MAINTIEN) { moi.passee = true; terminer(moi); return; } } else if (moi.tenue) { moi.tenue = 0; ui.passer(0); }
      if (moi.t >= moi.duree) terminer(moi);
    },
  };
}
