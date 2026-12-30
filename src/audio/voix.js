/**
 * Les voix : de vraies prises, une par réplique, dans `ressources/voix/ar/`. Toujours en arabe, quelle que soit la langue des sous-titres.
 * Sans fichier pour une réplique, `dire` renvoie null et le jeu parle par écrit, comme avant.
 *
 *   ctx.voix.dire(qui, texte, { humain, ecouteur, geste })   -> jeu | null
 *     jeu : { t, duree, reste, fini, fin: Promise, couper() }     t < 0 : il prend son souffle, le mot part à 0
 *   ctx.voix.preparer(lignes) · avance(qui, texte) · courante(qui, texte) · couper()
 *
 * index.json : { "repliques": [ { qui, texte, ar, fichier, duree, force, hauteur, mots } ] }. `texte` est la phrase française du jeu, mot pour mot.
 * Il est écrit par `outils/voix/preparer.mjs`, et lu une seule fois.
 */
import { nette } from '../langue/lexique.js';
import { lecture } from './voix_lecture.js';

const DOSSIER = new URL('../../ressources/voix/ar/', import.meta.url);
/** Al-Abili a deux noms à l'écran, et une seule voix. */
const MEME = { vieux: 'abili' };
const cle = (qui, texte) => `${MEME[qui] || qui || 'recit'}|${nette(texte)}`;
/** Prises gardées décodées en mémoire (environ 1 Mo chacune). */
const GARDEES = 24;
const borner = (x, a, b) => (x < a ? a : x > b ? b : x);

/** @param {object} ctx @param {() => object|null} lireMoteur moteur audio, créé au premier geste du joueur */
export function creerVoix(ctx, lireMoteur) {
  const fiches = new Map(), decodees = new Map(), attente = new Set();
  let oui = true, actif = null, dernier = null, tPlace = 0, baisse = false, tBaisse = 0;
  const bouche = { x: 0, y: 0, z: 0, setFromMatrixPosition(m) { const e = m.elements; this.x = e[12]; this.y = e[13]; this.z = e[14]; return this; } };

  const pret = fetch(new URL('index.json', DOSSIER)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((index) => {
    for (const r of index.repliques || []) if (r.fichier) fiches.set(cle(r.qui, r.texte), r);
  });
  const trouver = (qui, texte) => (oui && texte && fiches.size ? fiches.get(cle(qui, texte)) : undefined);
  const lue = (r) => (r.lu ??= lecture(r));

  function charger(r) {
    const d = decodees.get(r.fichier); if (d) { decodees.delete(r.fichier); decodees.set(r.fichier, d); return d.attendre; }     // la plus récente passe à la fin
    const m = lireMoteur(); if (!m) { attente.add(r); return Promise.resolve(); }
    const n = { tampon: null, attendre: null }; decodees.set(r.fichier, n);
    n.attendre = fetch(new URL(encodeURIComponent(r.fichier), DOSSIER)).then((x) => { if (!x.ok) throw new Error('introuvable'); return x.arrayBuffer(); }).then((b) => m.ac.decodeAudioData(b)).then((b) => { n.tampon = b; lue(r); })
      .catch((e) => { console.warn(`Voix : ${r.fichier} ne peut pas être lu.`, e.message); fiches.delete(cle(r.qui, r.texte)); });
    for (const k of decodees.keys()) { if (decodees.size <= GARDEES) break; if (k !== r.fichier && decodees.get(k).tampon) decodees.delete(k); }
    return n.attendre;
  }

  /** Le temps de souffle avant le premier mot : rien avant un « oui », sept dixièmes avant une longue phrase. */
  function souffle(r, qui) { const court = dernier?.qui === qui && performance.now() - dernier.quand < 1500 ? 0.5 : 1; return r.duree < 0.9 ? 0 : (r.duree < 2.4 ? 0.3 : 0.7) * court; }

  /** Où est la bouche, vue par la caméra. En scène, on ne perd jamais une parole dans la distance. */
  function placer(a, vif) {
    const cam = ctx.camera, h = a.humain, t = a.m.ac.currentTime, tau = vif ? 0.001 : 0.12; let d = 1.5, cote = 0;
    if (h && cam) {
      const o = h.ancre('bouche'); bouche.setFromMatrixPosition(o.matrixWorld);
      const e = cam.matrixWorld.elements, dx = bouche.x - e[12], dy = bouche.y - e[13], dz = bouche.z - e[14]; d = Math.hypot(dx, dy, dz);
      cote = borner((dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(1.2, d), -1, 1) * 0.7;
    }
    const scene = !!ctx.sceneActive || ctx.interface?.dialogueActif || ctx.recit?.occupe, loin = Math.max(0, d - 2.5);
    a.g.gain.setTargetAtTime(Math.max(scene ? 0.5 : 0, 1 / (1 + (loin / 9) ** 1.3)) * a.gain, t, tau); a.pan.pan.setTargetAtTime(cote, t, tau);
    a.air.frequency.setTargetAtTime(1500 + 16000 * Math.exp(-loin / 30), t, tau); a.echo.gain.setTargetAtTime(0.2 + 0.5 * Math.min(1, loin / 30), t, tau);
  }

  function finir(a) {
    if (a.fini) return; a.fini = true; if (actif === a) actif = null; tBaisse = 0.5;
    dernier = { qui: a.qui, quand: performance.now() }; a.tenir(); setTimeout(() => { a.src.disconnect(); a.pan.disconnect(); a.echo.disconnect(); }, 300);
  }
  /** Coupe net, sans claquement : la voix s'éteint en quelques centièmes de seconde. */
  function eteindre(a) {
    if (a.fini) return; const t = a.m.ac.currentTime; a.porte.gain.cancelScheduledValues(t); a.porte.gain.setTargetAtTime(0, t, 0.015);
    try { a.src.stop(t + 0.12); } catch { /* déjà arrêtée */ } a.humain?.parler?.(false); finir(a);
  }

  function dire(qui, texte, { humain = null, ecouteur = null, geste = null, avance } = {}) {
    if (!qui && !humain) qui = 'recit';
    const r = trouver(qui, texte), m = lireMoteur(); if (!r || !m || m.ac.state !== 'running') return null;
    if (actif?.r === r) return actif;
    const n = decodees.get(r.fichier); if (!n?.tampon) { charger(r); return null; }                             // pas encore prête : cette fois, on la lit
    if (actif) eteindre(actif);
    const lu = lue(r), ac = m.ac, av = avance ?? souffle(r, qui), src = ac.createBufferSource(), air = ac.createBiquadFilter(), g = ac.createGain(), porte = ac.createGain(), pan = ac.createStereoPanner(), echo = ac.createGain();
    humain ??= qui === 'ibn' ? ctx.joueur?.humain ?? null : ctx.pnj?.obtenir?.(MEME[qui] || qui)?.humain ?? null;
    src.buffer = n.tampon; air.type = 'lowpass'; air.Q.value = 0.3; src.connect(air).connect(porte).connect(g).connect(pan).connect(m.bus.voix); g.connect(echo).connect(m.espaces.entree);
    const a = {
      r, qui, m, src, air, g, porte, pan, echo, humain, ecouteur, geste, gain: r.gain ?? 1, depart: ac.currentTime + av, t: -av, avance: av, duree: n.tampon.duration, fini: false, fin: null, tenir: null, phrase: 0,
      get reste() { return a.fini ? 0 : a.duree - a.t; }, couper: () => eteindre(a),
    };
    a.fin = new Promise((ok) => { a.tenir = ok; }); src.onended = () => finir(a);
    actif = a; placer(a, true); src.start(a.depart); tPlace = 0.1;
    if (!baisse) { baisse = true; m.parole(true, true); }
    humain?.suivreVoix?.(lu, a); if (ecouteur && humain && !humain.cible) humain.regarder?.(ecouteur.ancre('tete'));  // le regard d'abord, le souffle ensuite, puis le mot
    a.quandGeste = Math.max(-av, (lu.accents[0] ?? lu.premier) - 0.4);                                               // la main part avant la syllabe qu'elle souligne
    return a;
  }

  ctx.evenements?.on('reglages', (x) => { oui = x.parler !== false; if (!oui && actif) eteindre(actif); });
  ctx.evenements?.on('retour_titre', () => { if (actif) eteindre(actif); });

  return {
    /** L'index est lu. */
    pret, dire, trouver: (qui, texte) => !!trouver(qui, texte),
    get enCours() { return actif; }, get nombre() { return fiches.size; }, activer(b) { oui = !!b; if (!oui && actif) eteindre(actif); },
    /** La voix qui dit cette phrase en ce moment, ou null. */
    courante: (qui, texte) => (actif && actif.r === trouver(qui, texte) ? actif : null),
    avance(qui, texte) { const r = trouver(qui, texte); return r ? souffle(r, qui) : 0; },
    /** Va chercher les prises à l'avance, réponses au choix comprises. Tenue quand elles sont prêtes, ou après `patience` ms. */
    async preparer(lignes, patience = 400) {
      await pret; const l = [];
      const voir = (x) => { for (const q of x || []) { if (!q) continue; const r = trouver(q.qui, q.texte); if (r) l.push(charger(r)); if (q.souffle) voir([q.souffle]); for (const c of q.choix || []) voir(typeof c.suite === 'function' ? null : c.suite); } };
      voir(lignes); if (l.length) await Promise.race([Promise.all(l), new Promise((ok) => setTimeout(ok, patience))]);
    },
    couper() { if (actif) eteindre(actif); },
    /** À chaque image, après les personnages. */
    maj(dt) {
      if (attente.size && lireMoteur()) { for (const r of attente) charger(r); attente.clear(); }
      if (!actif) { if (baisse && (tBaisse -= dt) < 0) { baisse = false; lireMoteur()?.parole(false, true); } return; }
      const a = actif, ac = a.m.ac;
      const arret = !!ctx.enPause; if (arret !== !!a.arret) { a.arret = arret; if (a.t < 0) { eteindre(a); return; } a.src.playbackRate.setValueAtTime(arret ? 0 : 1, ac.currentTime); if (arret) a.depuis = ac.currentTime; else a.depart += ac.currentTime - a.depuis; }
      if (arret) return;
      a.t = Math.min(a.duree, ac.currentTime - a.depart - Math.min(0.25, ac.outputLatency || 0));  // ce qu'on entend, pas ce qu'on envoie
      if (a.geste && a.t >= a.quandGeste) { a.humain?.geste?.(a.geste); a.geste = null; }
      const fins = a.humain ? a.r.lu.fins : null; if (fins && a.ecouteur && a.phrase < fins.length && a.t > fins[a.phrase] - 0.05) { const derniere = ++a.phrase === fins.length; if (derniere || Math.random() < 0.55) a.ecouteur.hocher?.(); }
      if ((tPlace -= dt) < 0) { tPlace = 0.1; placer(a, false); }
    },
  };
}
