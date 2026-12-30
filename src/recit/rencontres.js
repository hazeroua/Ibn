/** Ce qui vit autour de l'histoire : interactions, rencontres, observations, murmures de la rue, musique du monde. */
import { RENCONTRES, RETROUVAILLES } from './donnees/repliques_ville.js';
import { VOIX } from './donnees/repliques_rue.js';
import { OBSERVATIONS } from './donnees/savoirs.js';
import { REMARQUABLE, versAqueduc } from './paroles.js';
import { debit } from '../interface/debit.js';

const dist = (p, a) => Math.hypot(p.x - a.x, p.z - a.z);

/** Registre des actions à portée : une seule invite à la fois, la plus proche ou la plus importante. */
export function creerInteractions(ctx) {
  const liste = new Map(); let occupe = false, suggestion = null, repos = 0;
  const position = (i) => (i.pnj ? ctx.pnj.obtenir(i.pnj)?.position : i.objet ? i.objet.position : i);
  return {
    /** @returns {Function} pour retirer l'interaction */
    ajouter(i) { liste.set(i.id, i); return () => { if (liste.get(i.id) === i) liste.delete(i.id); }; },
    suggerer(texte, touche) { suggestion = { texte, touche }; },
    get occupe() { return occupe; },
    maj(dt, bloque) {
      repos -= dt; const s = suggestion; suggestion = null;
      if (bloque || occupe || ctx.interface.ouvert) { ctx.interface.invite(null); repos = Math.max(repos, 0.25); return; }
      let mieux = null, note = 1e9; const j = ctx.joueur;
      for (const i of liste.values()) {
        const p = position(i); if (!p || (i.pnj && ctx.pnj.obtenir(i.pnj).actif === false)) continue;
        const d = dist(j.position, p); if (d > i.rayon + (j.aCheval ? 1.4 : 0) || Math.abs((p.y ?? j.position.y) - j.position.y) > 2.6) continue;
        if (i.si && !i.si()) continue;
        const v = d - (i.priorite || 0) * 3; if (v < note) { note = v; mieux = i; }
      }
      if (!mieux) { ctx.interface.invite(s ? s.texte : null, s?.touche); return; }
      const texte = typeof mieux.texte === 'function' ? mieux.texte() : mieux.texte;
      ctx.interface.invite(texte, mieux.touche || 'E');
      if (repos <= 0 && ctx.entrees.action) { occupe = true; repos = 0.4; ctx.interface.invite(null); Promise.resolve(mieux.faire()).catch((e) => console.error('Interaction :', e)).finally(() => { occupe = false; repos = 0.4; }); }
    },
  };
}

/** Peuple le monde de ceux qu'on salue, et de ceux qui vous interpellent. */
export function creerRencontres(m) {
  const { ctx } = m, noms = [...RENCONTRES, ...RETROUVAILLES], dispo = new Map(), muets = [];
  let tAppel = 12;
  // Le ciel change : ceux qu'on croise ont tout de suite quelque chose à en dire
  ctx.evenements.on('meteo', (e) => { if (['orage', 'pluie', 'sirocco'].includes(e.etat)) tAppel = Math.min(tAppel, 3); });

  /** Fait bouger les lèvres le temps de la phrase, en temps de jeu. */
  function murmurer(h, texte, qui) { const t = debit(texte, qui).duree; h?.parler?.(texte, t); muets.push({ h, t }); }
  /** Une phrase au passage, sans arrêter le jeu. */
  function auPassage(id, p) {
    const q = ctx.pnj.obtenir(id); m.paroles.dite(p, id); q?.tournerVers?.(ctx.joueur.position); q?.humain?.geste?.('parler');
    murmurer(q?.humain, p.t, id); ctx.interface.rumeur(id, p.t); ctx.son?.jouer('dialogue');
  }
  async function dire(r) {
    const p = m.paroles.de(r.id, { repeter: true }); if (!p) return;
    dispo.delete(r.id); tAppel = Math.max(tAppel, 20);
    if (r.bavard && p.t) { auPassage(r.id, p); await m.attendre(0.8); return; }
    await m.acteurs.converser(p.d || [{ qui: r.id, texte: p.t }], { autre: ctx.pnj.obtenir(r.id) ? r.id : null });
    m.paroles.dite(p, r.id);
  }
  /** A-t-il quelque chose à dire ? Vérifié toutes les deux secondes, pas à chaque image. */
  function peutParler(r) {
    if ((r.des && m.rang() < m.rang(r.des)) || (r.fait && !m.etat.faits[r.fait]) || m.priere.absent(r.id)) return false;
    const t = m.etat.temps, d = dispo.get(r.id); if (d && t - d.t < 2 && t >= d.t) return d.oui;
    const oui = !!m.paroles.de(r.id, { repeter: true }); if (d) { d.t = t; d.oui = oui; } else dispo.set(r.id, { t, oui }); return oui;
  }
  /** La caravane bouge : son guide marche avec elle. */
  const caravane = () => ctx.caravane || ctx.lieux?.caravane || null;
  const fixe = (r) => { const c = r.caravane && caravane(); return !(c && (c.guide || c.position)); };
  const faireNaitre = (r) => { if (!ctx.pnj.obtenir(r.id)) m.acteurs.placer(r.id, { ancre: r.ancre, geste: r.geste, role: r.bavard ? 'bavard' : 'rencontre' }); };
  return {
    murmurer,
    /** Avant installer(), pour ne pas arrêter l'image : un personnage par étape. */
    *naitre() { for (const r of RENCONTRES) if (fixe(r)) { faireNaitre(r); yield; } },
    installer() {
      for (const r of RENCONTRES) {
        const c = r.caravane && caravane(), si = () => peutParler(r), base = { id: r.id, texte: r.invite, si, faire: () => dire(r) };
        if (c && (c.guide || c.position)) { m.interactions.ajouter({ ...base, objet: c.guide?.position ? c.guide : c, rayon: 6 }); continue; }
        faireNaitre(r);
        m.interactions.ajouter({ ...base, pnj: r.id, rayon: r.bavard ? 2.6 : 3 });
      }
      for (const r of RETROUVAILLES) m.interactions.ajouter({ id: `re_${r.id}`, pnj: r.id, rayon: 3, texte: r.invite, si: () => peutParler(r), faire: () => dire(r) });
    },
    caravane,
    /** On passe à côté de quelqu'un qui a justement une chose à vous dire : il la dit. */
    maj(dt, calme) {
      for (let i = muets.length - 1; i >= 0; i--) if ((muets[i].t -= dt) <= 0) muets.splice(i, 1)[0].h?.parler?.(false);
      if (tAppel > 0) tAppel -= dt;
      if (!calme || tAppel > 0 || m.priere.enCours()) return; tAppel = 0.7;
      const j = ctx.joueur.position;
      for (const r of noms) {
        const q = ctx.pnj.obtenir(r.id); if (!q || q.endormi || !q.actif || dist(q.position, j) > 5 || Math.abs(q.position.y - j.y) > 2 || (r.des && m.rang() < m.rang(r.des)) || (r.fait && !m.etat.faits[r.fait])) continue;
        if (m.etat.temps - m.paroles.personne(r.id).t < 150) continue;
        const p = m.paroles.choisir((x) => x.qui === r.id && !!x.t, { id: r.id, seuil: REMARQUABLE }); if (!p) continue;
        auPassage(r.id, p); tAppel = 38 + Math.random() * 30; return;
      }
    },
  };
}

/** Les douze trouvailles : s'approcher, maintenir C, et regarder pour de bon. */
export function creerObservations(m) {
  const { ctx } = m; let courante = null, t = 0, actif = false;
  const place = { village: 'noria', oliveraie: 'pressoir', montagne: 'sommet' };
  const ouEst = (o) => { if (o.id === 'caravane') { const c = m.rencontres.caravane(); return c?.position || c?.guide?.position || ctx.pnj.obtenir('guide')?.position || null; } return o.pos || (o.pos = { ...m.ancres.lieu(o.id), ...(place[o.id] && m.ancres.existe(place[o.id]) ? (({ x, z, y }) => ({ x, z, y }))(m.ancres.ancre(place[o.id])) : {}) }); };
  const obs = OBSERVATIONS.map((o) => ({ ...o }));
  const portee = (o) => (o.id === 'caravane' ? 45 : o.id === 'aqueduc' ? 70 : o.id === 'lac' ? 290 : o.id === 'sebkha' ? 270 : o.id === 'montagne' ? 75 : Math.max(38, (ouEst(o).rayon || 40) + 12));
  function noter(o) {
    m.etat.observations.push(o.id); ctx.interface.observation(null); actif = false;
    if (o.note) m.paroles.noter(o.note);
    ctx.interface.encre(o.phrase, o.gain); ctx.son?.jouer('observation'); ctx.son?.jouer('plume', { delai: 0.3 }); ctx.evenements.emettre('observation', o.id); m.sauver();
  }
  return {
    maj(dt, bloque) {
      if (bloque) { if (actif) { actif = false; ctx.interface.observation(null); } return; }
      courante = null; let mieux = 1e9;
      for (const o of obs) {
        if (m.etat.observations.includes(o.id)) continue;
        const p = ouEst(o); if (!p) continue; const d = o.id === 'aqueduc' ? versAqueduc(ctx.joueur.position) : dist(ctx.joueur.position, p);
        if (d < portee(o) && d < mieux && (o.id !== 'montagne' || ctx.joueur.position.y > (p.y ?? 250) - 45)) { mieux = d; courante = o; }
      }
      const regarde = ctx.entrees.observer && !ctx.interface.ouvert;
      if (!regarde) { if (actif) { actif = false; ctx.interface.observation(null); } t = 0; if (courante) m.interactions.suggerer(courante.invite, 'C'); return; }
      actif = true; if (courante) { t += dt; ctx.interface.observation({ texte: courante.nom, progres: Math.min(1, t / 1.7) }); if (t > 1.7) { t = 0; noter(courante); } } else ctx.interface.observation({ texte: '' });
    },
    /** Lieux encore à observer, pour la boussole. */
    reperes() { return obs.filter((o) => !m.etat.observations.includes(o.id)).map((o) => { const p = ouEst(o); return p && { x: p.x, z: p.z, type: 'lieu', portee: 600 }; }).filter(Boolean); },
    essai: { obs, ouEst, noter },
  };
}

/** Murmures de la rue, et choix de la musique et de l'ambiance selon l'endroit et le moment. */
export function creerAmbianceDuMonde(m) {
  const { ctx } = m; let tRumeur = 14, tTheme = 0, theme = null, galop = 0, tAmb = 0;
  /** Le passant le plus proche qui a un visage : c'est lui qui parle, et personne d'autre. */
  function passant() {
    const g = ctx.pnj.foule?.gens; if (!g) return null; const j = ctx.joueur.position; let mieux = null, dm = 7.5;
    for (const x of g) { if (!x.corps) continue; const d = dist(x, j); if (d < dm && Math.abs(x.y - j.y) < 2) { dm = d; mieux = x; } }
    return mieux;
  }
  function murmure() {
    if (m.priere.office) { tRumeur = 6; return; }                 // pendant l'office, la rue se tait
    const g = passant(); if (!g) { tRumeur = 0.8; return; }
    const p = m.paroles.dansLaRue(g.tenue, m.priere.appel ? { seuil: 5 } : {}); if (!p) { tRumeur = 8; return; }
    tRumeur = 17 + Math.random() * 17; m.paroles.dite(p);
    const d = debit(p.t, g.tenue).duree; g.pause = Math.max(g.pause || 0, d + 0.6);          // il s'arrête pour le dire
    m.rencontres.murmurer(g.corps.humain, p.t, g.tenue); ctx.interface.rumeur(VOIX[g.tenue] || 'Quelqu’un', p.t, 0, { murmure: true });
  }
  return {
    /** Une étape impose son thème ; null rend la main au monde. */
    imposer: null,
    maj(dt, calme) {
      const j = ctx.joueur, h = ctx.temps.heure, ville = Math.abs(j.position.x) < 172 && Math.abs(j.position.z) < 152, biome = ville ? 'ville' : ctx.terrain.biome(j.position.x, j.position.z);
      galop = j.aCheval && Math.hypot(j.vitesse?.x || 0, j.vitesse?.z || 0) > 5 ? Math.min(14, galop + dt * 3) : Math.max(0, galop - dt);
      if ((tAmb -= dt) < 0) { tAmb = 1; const lieu = (id, r) => dist(j.position, m.ancres.lieu(id)) < r; ctx.son?.ambiance(ville && j.position.y > 15.5 ? 'toits' : lieu('lac', 260) ? 'lac' : lieu('oasis', 100) ? 'oasis' : lieu('nomades', 55) ? 'camp' : biome, h, true); }
      if ((tTheme -= dt) < 0) {
        tTheme = 2; const nuit = h < 5.6 || h > 19.6;
        const v = this.imposer || (galop > 2 && !ville ? 'chevauchee' : nuit ? 'nuit' : ville ? 'medina' : 'desert');
        if (v !== theme || ctx.son?.theme !== v) { theme = v; ctx.son?.musique(v, 4); }
      }
      if (calme && ville && j.position.y < 14.5 && (tRumeur -= dt) < 0) murmure();
    },
  };
}
