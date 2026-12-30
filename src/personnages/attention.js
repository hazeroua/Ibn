// L'attention : chaque personne proche regarde toujours quelque chose de vrai, et son visage en découle. [F]
// Son ouvrage d'abord ; puis celui à qui elle parle, un passant, une bête, un enfant qui court, un bruit, le ciel, le joueur.
// On ne fixe jamais longtemps : deux à cinq secondes, puis on revient à ce qu'on faisait. Rien n'est écrit nulle part : tout se joue dans l'instant.
import { creerHasard, ecartAngle } from '../coeur/hasard.js';
import { GESTES_EMUS } from './corps/emotions.js';
import { MINARET } from './priere/muezzin.js';

const MARCHE = 1, HALTE = 2;
const RIEN = 0, POINT = 1, GENS = 2, MAINS = 3, JOUEUR = 4, CHEVAL = 5;
/** Ce que l'on fait des mains, et ce que cela met sur le visage. */
const OUVRAGES = {
  peser: 'concentration', compter: 'concentration', recoudre: 'concentration', lire: 'concentration', ecrire: 'concentration', polir: 'concentration', etaler: 'concentration', jongler: 'concentration',
  marteler: 'effort', porter_long: 'effort', soutenir_long: 'effort', balayer: 'lassitude', manger: 'calme', accroupi: 'concentration', egrener: 'recueil', prendre: 'concentration', corde: 'effort',
};
/** Gestes qui commandent déjà la tête : on ne les contredit pas. */
const LIBRES = new Set(['somnoler', 'eclairer', 'saluer', 'peur', 'rire', 'ranger']);
const DISPUTES = new Set(['disputer']);
const NB = 6;

/** @param {{ actifs: object[], point: (x: number, y: number, z: number) => object }} corps les corps proches (ville/corps.js) */
export function creerAttention(ctx, corps, scenes = null) {
  const h = creerHasard(907), entre = (a, b) => a + h() * (b - a), bruits = [];
  for (let i = 0; i < NB; i++) bruits.push({ x: 0, y: 0, z: 0, ne: -99, force: 0, portee: 0, emotion: 'curiosite', arrete: false, id: 0 });
  let temps = 0, tour = 0, numero = 0, office = false, ax = 0, az = 0, vite = 0, bruitPas = 0, pluie = 0, connu = false, casse = -1;
  /** Le compte des objets cassés ou renversés (vivant/objets_vifs), s'il y en a. */
  const casseurs = () => ctx.vivant?.parties?.['objets vifs']?.choses;

  /** Quelque chose vient d'arriver là : une vague de têtes, chacune avec son retard. force : part de ceux qui se retournent. */
  function signaler(x, y, z, { force = 0.6, portee = 14, emotion = 'curiosite', arrete = false } = {}) {
    const b = bruits[tour = (tour + 1) % NB]; b.x = x; b.y = y; b.z = z; b.ne = temps; b.force = force; b.portee = portee; b.emotion = emotion; b.arrete = arrete; b.joueur = false; b.id = ++numero;
  }
  const fins = [], sur = (nom, f) => { const fin = ctx.evenements?.on(nom, f); if (fin) fins.push(fin); };
  sur('atterrir', (d) => { if (d && d.force > 5) signaler(d.x, d.y + 0.5, d.z, { force: 0.7, portee: 11, emotion: d.force > 8 ? 'inquietude' : 'curiosite' }); });
  sur('remous', (d) => signaler(d.x, d.y, d.z, d));
  sur('siffler', (p) => { if (p) signaler(p.x, p.y + 1.5, p.z, { force: 0.55, portee: 20 }); });
  sur('eclair', () => { const p = ctx.joueur.position; signaler(p.x - 60, p.y + 45, p.z + 60, { force: 0.75, portee: 60, emotion: 'inquietude' }); });
  sur('priere', (d) => { office = d?.etape === 'debut'; if (d?.etape === 'appel') signaler(MINARET.x, MINARET.y, MINARET.z, { force: 0.6, portee: 90, emotion: 'recueil' }); });

  /** Ce qui rend celui-ci différent des autres, toujours pareil pour lui. */
  function naitre(g) {
    const s = (g.modele?.graine ?? g.graine ?? 1) * 0.6180339, k = (n) => { const v = Math.sin(s * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const taille = g.modele?.taille ?? 1.7;
    return { genre: RIEN, qui: null, x: 0, y: 0, z: 0, fin: 0, emotion: 'calme', force: 0, vu: 0, bruit: null, bruitA: 1e9, sursis: 0, curieux: 0.35 + 0.65 * k(1), gai: k(2), nerveux: 0.4 + 0.6 * k(3), enfant: taille < 1.4, montre: '', montreF: -1, suit: 0, lasse: 0, bruitId: 0, vuBarq: -99, hoche: 1e9, geste: null, vif: null, vifFin: 0, scene: null, posture: null, postureFin: 0, tourne: 0, retour: 0, su: undefined, tx: 0, tz: 0, dit: -99, parlait: false };
  }
  const yeux = (c) => c.corps.humain.os.tete.matrixWorld.elements;
  const poser = (m, genre, duree, emotion, force) => { m.genre = genre; m.fin = temps + duree; m.emotion = emotion; m.force = force; };

  /** Celui à qui il a affaire : son client, son marchand, le plus proche de son cercle. */
  function vis(g) {
    const c = g.poste?.client; if (c && c.etat === HALTE && c.corps) return c;
    const a = g.avec ?? g.suivi; if (a?.corps && Math.hypot(a.x - g.x, a.z - g.z) < 1.6) return a; if (g.etat === MARCHE) return null;
    let q = null, dq = 2.9; const l = corps.actifs;
    for (let i = 0; i < l.length; i++) {
      const o = l[i]; if (o === g || o.vitesse > 0.4) continue; const dx = o.x - g.x, dz = o.z - g.z; let d = Math.hypot(dx, dz); if (d > 2.9 || Math.abs(o.y - g.y) > 1.6) continue;
      const a = Math.atan2(dx, dz); if (Math.abs(ecartAngle(g.angle, a)) > 1.45 || Math.abs(ecartAngle(o.angle, a + Math.PI)) > 1.7) continue; // face à face, ou presque
      if (o.corps.humain.parle) d -= 1.3; else if (g.corps.humain.parle && o.am) d -= Math.max(0, 1.1 - (temps - o.am.dit) / 10); if (d < dq) { dq = d; q = o; }
    }
    return q;
  }
  /** Celui qui se tient juste à droite, épaule contre épaule. */
  function voisin(g) {
    const l = corps.actifs, c = Math.cos(g.angle), s = Math.sin(g.angle);
    for (let i = 0; i < l.length; i++) { const o = l[i]; if (o === g || o.scene || o.assis || o.vitesse > 0.3) continue; const dx = o.x - g.x, dz = o.z - g.z, x = dx * c - dz * s, z = dx * s + dz * c; if (x < -0.35 && x > -1.15 && Math.abs(z) < 0.5 && Math.abs(ecartAngle(g.angle, o.angle)) < 0.9) return o; }
    return null;
  }
  /** Quelqu'un qui passe : l'enfant qui court d'abord, puis le plus proche. */
  function passant(g) {
    let q = null, note = 0; const l = corps.actifs;
    for (let i = 0; i < l.length; i++) {
      const o = l[i]; if (o === g) continue; const dx = o.x - g.x, dz = o.z - g.z, d = Math.hypot(dx, dz); if (d > 11 || d < 0.7 || Math.abs(ecartAngle(g.angle, Math.atan2(dx, dz))) > 1.35) continue;
      const enfant = o.am?.enfant, n = ((o.vitesse > 0.4 ? 1 : 0.35) + (enfant ? 0.7 : 0) + (o.vitesse > 2 ? 0.9 : 0) + (o.corps.humain.gesteActuel ? 0.3 : 0)) * (1.25 - d / 11) * (0.6 + 0.8 * h()); if (n > note) { note = n; q = o; }
    }
    return note > 0.2 ? q : null;
  }

  const POSTURES = ['guetter', 'se_pencher', null, null, 'guetter', null];
  /** La scène que l'on regarde : jouée, proche, devant soi. Celui qui parle ou qui court prend les yeux. */
  function spectacle(g, m) {
    m.scene = null; if (!scenes || g.scene || g.etat === MARCHE || g.poste?.manies || g.role === 'marchand' || g.role === 'aide' || g.role === 'balai') return null;
    let S = null, ds = 8.5; const l = scenes.scenes;
    for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.etat !== 1 || !s.montree) continue; const dx = s.x - g.x, dz = s.z - g.z, d = Math.hypot(dx, dz); if (d < ds && Math.abs(ecartAngle(g.angle, Math.atan2(dx, dz))) < 1.2) { ds = d; S = s; } }
    if (!S) return null; m.scene = S; let q = null, n = 0;
    for (let i = 0; i < S.noms.length; i++) { const o = S.noms[i]; if (!o.corps) continue; const v = (o.corps.humain.parle ? 1.4 : 0) + (o.vitesse > 0.6 ? 0.9 : 0) + (o.corps.humain.gesteActuel ? 0.5 : 0) + h(); if (v > n) { n = v; q = o; } }
    return q;
  }
  /** Que regarder maintenant ? Appelé toutes les deux à cinq secondes par personne. */
  function choisir(g, m) {
    const ouvrage = OUVRAGES[g.geste], j = ctx.joueur.position, dj = Math.hypot(j.x - g.x, j.z - g.z), aj = Math.abs(ecartAngle(g.angle, Math.atan2(j.x - g.x, j.z - g.z)));
    if (office) { m.x = g.x + Math.sin(g.angle) * 1.1; m.y = g.y + 0.1; m.z = g.z + Math.cos(g.angle) * 1.1; poser(m, POINT, 6, 'recueil', 0.8); return; }
    const avait = m.genre, p = h();
    // On revient toujours à son ouvrage
    if (ouvrage && avait !== MAINS && p < 0.86) { poser(m, MAINS, entre(3, 7.5), ouvrage, 0.75 + 0.25 * m.nerveux); return; }
    // Au spectacle : les yeux sur celui qui joue, et de temps en temps sur le voisin, pour voir s'il rit aussi
    const star = spectacle(g, m); if (star && p < 0.78) { m.qui = star; const e = star.am?.vif && temps < star.am.vifFin ? star.am.vif : star.ressent; poser(m, GENS, entre(1.8, 4.5), e === 'rire' || e === 'colere' || e === 'jubile' ? (m.gai > 0.25 ? 'rire' : 'amusement') : e === 'crainte' ? 'surprise' : m.gai > 0.6 ? 'amusement' : m.gai > 0.3 ? 'curiosite' : 'ecoute', 1); return; }
    const v = g.scene && g.vers ? g.vers : null, face = v?.corps ? v : v ? null : vis(g);
    if (v && !v.corps && p < 0.7) { const f = v.m?.position; m.x = f ? f.x : v.x; m.y = f ? f.y + 0.3 : g.y + 1.2; m.z = f ? f.z : v.z; poser(m, POINT, entre(1.8, 4.5), 'curiosite', 0.6); return; }
    if (face && avait === GENS && !face.corps.humain.parle && !g.corps.humain.parle && h() < 0.45) { const k = 0.45 + 0.3 * h(); m.x = g.x + (face.x - g.x) * k; m.y = g.y + 0.75; m.z = g.z + (face.z - g.z) * k; m.suit = 0; poser(m, POINT, entre(0.9, 2.2), 'calme', 0.6); return; }
    if (face && p < (avait === GENS ? 0.5 : 0.85) * (g.vitesse > 0.3 ? 0.55 : 1)) {
      m.qui = face; const parle = face.corps.humain.parle, dispute = DISPUTES.has(g.geste) || DISPUTES.has(face.geste) || face.geste === 'disputer', petit = face.am?.enfant && !m.enfant;
      poser(m, GENS, entre(2, 5), dispute ? 'agacement' : petit ? 'tendresse' : face.am?.emotion === 'rire' || face.corps.humain.gesteActuel === 'rire' ? 'rire' : g.geste === 'heler' ? 'curiosite' : m.gai > 0.55 ? 'amusement' : 'ecoute', parle || dispute ? 0.9 : 0.6); m.hoche = parle && !dispute ? temps + entre(0.5, 1.8) : 1e9; return;
    }
    // Un marchand voit celui qui hésite devant son étal
    if (dj < 5 && aj < 1.4 && Math.abs(j.y - g.y) < 2 && avait !== JOUEUR && h() < (g.poste ? 0.75 : dj < 3 ? 0.5 : 0.22) * (0.5 + 0.6 * m.curieux)) { poser(m, JOUEUR, entre(1.2, g.poste ? 4 : 2.6), g.craint ? 'mefiance' : g.poste ? 'curiosite' : m.gai > 0.6 ? 'amusement' : 'curiosite', g.poste ? 0.8 : 0.5); return; }
    if (pluie > 0.15 && h() < 0.3) { m.x = g.x + Math.sin(g.angle) * 9; m.y = g.y + 9; m.z = g.z + Math.cos(g.angle) * 9; poser(m, POINT, entre(1, 2.2), m.enfant ? 'jubile' : m.gai > 0.8 ? 'amusement' : 'agacement', m.enfant ? 1 : 0.6); return; }
    const o = h() < (g.etat === MARCHE ? 0.45 : 0.8) * (0.55 + 0.45 * m.curieux) ? passant(g) : null;
    if (o) { m.qui = o; const petit = o.am?.enfant && !m.enfant; poser(m, GENS, entre(1.6, 3.8), petit ? (o.vitesse > 2 && m.nerveux > 0.75 ? 'agacement' : 'tendresse') : 'curiosite', petit ? 0.8 : 0.4); return; }
    // Rien de spécial : où l'on met les pieds, où l'on va, ce que l'on vend, ce que l'on tient
    const s = Math.sin(g.angle), c = Math.cos(g.angle), k = (h() - 0.5) * 1.3;
    if (g.etat === MARCHE || g.vitesse > 0.3) { const loin = h() < 0.55, r = loin ? 9 : 2.6; m.x = g.x + s * r + c * k * r * 0.35; m.y = g.y + (loin ? 1.35 : 0.05); m.z = g.z + c * r - s * k * r * 0.35; m.suit = r; poser(m, POINT, entre(1.4, 3.2), g.porte ? 'effort' : m.gai < 0.25 ? 'lassitude' : 'calme', g.porte ? 0.8 : 0.6); return; }
    const etal = !!g.poste && h() < 0.6, r = etal ? 0.9 : 1.6 + 5 * h(); m.x = g.x + s * r + c * k; m.y = g.y + (etal ? 0.75 : h() < 0.4 ? 0.1 : 1.1); m.z = g.z + c * r - s * k; m.suit = 0; poser(m, POINT, entre(1.8, 4), m.gai < 0.25 ? 'lassitude' : 'calme', 0.6);
  }

  return {
    signaler,
    /** Le dernier bruit : le héros aussi se retourne. */
    get dernier() { return bruits[tour]; },
    get temps() { return temps; },
    /** Une fois par image. */
    debut(dt) {
      const o = casseurs?.(); if (o) { const n = o.casses + o.verses; if (n > casse && casse >= 0) { const p = ctx.joueur.position; signaler(p.x, p.y + 0.2, p.z, { force: 1.1, portee: 20, emotion: 'surprise', arrete: true }); } casse = n; }
      temps += dt; const j = ctx.joueur.position; pluie = ctx.meteo?.pluie ?? 0;
      if (connu && dt > 0) { const v = Math.hypot(j.x - ax, j.z - az) / dt; vite = v > 30 ? 0 : vite + (v - vite) * Math.min(1, dt * 6); } ax = j.x; az = j.z; connu = true;
      // On court, on galope dans la rue : cela s'entend
      if (vite > (ctx.joueur.aCheval ? 5 : 4.2) && temps - bruitPas > 2.6) { bruitPas = temps; signaler(j.x, j.y + 1.5, j.z, ctx.joueur.aCheval ? { force: 0.85, portee: 20, emotion: 'inquietude' } : { force: 0.5, portee: 9, emotion: 'curiosite' }); bruits[tour].joueur = true; } else if (bruits[tour].ne === temps) bruits[tour].joueur = false;
    },
    /** Le point que g regarde, 'mains', ou null si son geste commande sa tête. `force` : point imposé par une réaction. */
    regard(g, impose) {
      const m = (g.am ??= naitre(g)), H = g.corps.humain, libre = !LIBRES.has(g.geste) && !LIBRES.has(H.gesteActuel);
      // Un bruit neuf : il se retourne, ou non, après son propre retard
      for (let i = 0; i < NB; i++) {
        const b = bruits[i]; if (b.id <= m.vu || temps - b.ne > 0.4) continue; const d = Math.hypot(b.x - g.x, b.z - g.z);
        if (d < b.portee && !office && ((b.arrete && d < 8) || h() < b.force * (0.55 + 0.6 * m.curieux) * (1.25 - 0.6 * d / b.portee))) { m.bruit = b; m.bruitA = temps + 0.12 + 0.75 * h() * (1.3 - m.nerveux) + d * 0.025; m.bruitId = b.id; }
      }
      m.vu = numero;
      // Barq passe : on se retourne sur un si beau cheval, un instant, et pas tout le monde
      const b = ctx.cheval, bp = b?.position;
      if (bp && b.groupe?.visible && !office && temps - m.vuBarq > 20 && (ctx.joueur.aCheval || Math.abs(b.vitesse ?? 0) > 0.5) && Math.hypot(bp.x - g.x, bp.z - g.z) < 10) { m.vuBarq = temps; if (h() < 0.45 + 0.4 * m.curieux) poser(m, CHEVAL, entre(1.6, 3.6), m.enfant ? 'amusement' : 'curiosite', 0.8); }
      if (m.bruit && temps >= m.bruitA) {
        const b = m.bruit; m.bruit = null;
        if (b.id === m.bruitId) { m.lasse++; if (b.joueur) poser(m, JOUEUR, entre(1.1, 2.4), m.lasse > 2 ? 'agacement' : b.emotion, 0.9); else { m.x = b.x; m.y = b.y; m.z = b.z; m.suit = 0; poser(m, POINT, entre(1.3, 3), b.emotion, 0.9); }
          // De près, l'affaire arrête les passants : on se retourne, on a peur, on montre du doigt, et les gais en rient
          if (b.arrete && !ctx.priere?.enCours) { // dès l'appel, on lève la tête et l'on poursuit son chemin
            const d = Math.hypot(b.x - g.x, b.z - g.z); m.fin = temps + entre(3.5, 6.5); m.emotion = m.gai > 0.55 ? 'rire' : b.emotion; m.force = 1;
            if (d < 17 && g.etat === MARCHE && h() < (d < 8 ? 0.95 : 0.7)) { const q = g.avec ?? g; if (q.etat === MARCHE) q.pause = Math.max(q.pause, entre(6, 9)); m.tourne = q.am ? (q.am.tourne = temps + q.pause) : temps + q.pause; m.tx = b.x; m.tz = b.z; if (q !== g && q.am) { q.am.tx = b.x; q.am.tz = b.z; } m.retour = h() < 0.35 ? m.tourne + entre(0.9, 1.8) : 0; }
            if (!H.gesteActuel && !g.scene && h() < 0.55) H.geste(d < 4.5 && m.gai < 0.5 ? 'peur' : m.gai > 0.55 ? 'rire' : 'montrer');
          } }
      } else if (m.retour && temps >= m.retour) { // il est reparti, et se retourne une dernière fois
        m.retour = 0; const e = ecartAngle(g.angle, Math.atan2(m.tx - g.x, m.tz - g.z)), a = g.angle + Math.sign(e || 1) * Math.min(1.75, Math.abs(e));
        if (g.etat === MARCHE && !office) { m.x = g.x + Math.sin(a) * 7; m.y = g.y + 0.9; m.z = g.z + Math.cos(a) * 7; m.suit = 0; poser(m, POINT, entre(1.2, 2), m.gai > 0.55 ? 'amusement' : 'curiosite', 0.9); }
      } else if (temps >= m.fin || (m.genre === MAINS && !OUVRAGES[g.geste]) || (m.genre === GENS && !m.qui?.corps)) choisir(g, m);
      // Il prend la parole : ses yeux quittent l'autre le temps de trouver ses mots, puis y reviennent
      const pa = !!H.parle; if (pa) m.dit = temps; if (pa !== m.parlait) { m.parlait = pa; if (pa && m.genre === GENS && m.qui?.corps && !office && !g.scene) { const q = m.qui, c = Math.cos(g.angle), s = Math.sin(g.angle), k = m.gai > 0.5 ? 0.9 : -0.9; m.x = q.x + c * k; m.y = q.y + 1.1; m.z = q.z - s * k; m.suit = 0; poser(m, POINT, entre(0.55, 0.95), m.emotion, m.force); } }
      if (temps > m.hoche) { m.hoche = m.genre === GENS && m.qui?.corps?.humain.parle ? temps + entre(1.6, 4) : 1e9; if (m.hoche < 1e9 && !H.parle && !office) H.hocher?.(); } // celui qui écoute répond de la tête
      // Le geste vient avec son visage, et la scène dit ce que ses acteurs éprouvent
      const ga = H.gesteActuel; if (ga !== m.geste) { m.geste = ga; if (GESTES_EMUS[ga]) { m.vif = GESTES_EMUS[ga]; m.vifFin = temps + 3.4; } }
      if (g.ressent !== m.su) { m.su = g.ressent; m.vifFin = 0; } // ce que dit la scène chasse le premier réflexe
      const vif = !office && temps < m.vifFin ? m.vif : null, e = vif ?? (office ? 'recueil' : g.ressent ?? m.emotion), fo = vif || (g.ressent && !office) ? 1 : m.force;
      if (m.montre !== e || m.montreF !== fo) { m.montre = e; m.montreF = fo; H.ressentir?.(e, fo); }
      if (impose) return impose;
      if (!libre) return null;
      if (g.scene && g.lie) { // une main posée sur lui : l'un cherche son visage, l'autre garde les yeux baissés
        if (g.baisse > 0) return corps.point(g.x + Math.sin(g.angle) * 0.75, g.y + 0.35, g.z + Math.cos(g.angle) * 0.75);
        if (g.vers?.corps) { const e = yeux(g.vers); return corps.point(e[12], e[13] + 0.05, e[14]); }
      }
      const j = ctx.joueur;
      switch (m.genre) {
        case MAINS: return 'mains';
        case JOUEUR: return corps.point(j.position.x, j.position.y + (j.aCheval ? 2.4 : 1.58), j.position.z);
        case CHEVAL: if (!bp) { m.fin = 0; return null; } return corps.point(bp.x, bp.y + (j.aCheval ? 2.3 : 1.6), bp.z);
        case GENS: { if (!m.qui?.corps) { m.fin = 0; return null; } const e = yeux(m.qui); return corps.point(e[12], e[13] + 0.05, e[14]); }
        case POINT: if (m.suit) { const s = Math.sin(g.angle), c = Math.cos(g.angle), r = m.suit; m.x += (g.x + s * r - m.x) * 0.03; m.z += (g.z + c * r - m.z) * 0.03; } return corps.point(m.x, m.y, m.z);
      }
      return null;
    },
    /** Sous la pluie, on presse le pas, chacun selon son caractère ; quelques-uns s'en moquent. */
    hate: (g) => (pluie > 0.12 && g.am && !office ? 1 + Math.min(0.5, pluie) * Math.max(0, g.am.nerveux - 0.5) * 1.6 : 1),
    /** Comment se tient un spectateur : haussé, penché, ou tourné vers son voisin. Un geste en boucle, ou null. */
    posture(g) {
      const m = g.am; if (m && pluie > 0.12 && !office && g.etat === MARCHE && !g.porte && !m.enfant && m.nerveux > 0.66 && !g.modele?.fiche?.burnous && !(g.avec || g.suivi)) return 'sous_la_pluie';
      if (!m?.scene || office || g.assis || g.vitesse > 0.3) return null;
      if (temps > m.postureFin) {
        m.postureFin = temps + entre(7, 18); const p = POSTURES[Math.floor(h() * POSTURES.length)]; m.posture = m.enfant ? 'guetter' : p; const H = g.corps?.humain, o = voisin(g);
        if (H && !H.gesteActuel) { if (o && !o.corps.humain.gesteActuel && h() < 0.5) { m.posture = null; H.geste('a_l_oreille'); H.parler(true, 2.6); o.corps.humain.geste('tendre_oreille'); m.qui = o; poser(m, GENS, 4.5, 'amusement', 1); } else if (h() < 0.18) H.geste('se_pousser'); }
      }
      return m.posture;
    },
    liberer() { for (const fin of fins) fin(); },
  };
}
