/**
 * Les grands moments : de vrais morceaux, déposés par l'auteur dans `ressources/musiques/`.
 * Un fichier nommé comme son emplacement (`serment.mp3`) suffit. Sans fichier, il ne se passe rien : le monde continue.
 * `index.json` permet, en plus, de choisir un autre nom, le volume, le point de départ, les fondus et le crédit.
 */
const DOSSIER = new URL('../../ressources/musiques/', import.meta.url), FORMATS = ['mp3', 'ogg', 'm4a', 'flac'];

/** Les sept emplacements. `retard` : attente en s après l'appel du récit, pour tomber sur la bonne image · `reste` : le jeu ne le coupe pas en reprenant. */
export const EMPLACEMENTS = {
  titre: { moment: 'Écran titre' },
  serment: { moment: 'Le toit, le coucher de soleil, les figues' },
  premiere_sortie: { moment: 'L’horizon s’ouvre après Bab Jedid, une seule fois', retard: 3.4, reste: true },
  idee: { moment: 'L’idée naît au tableau', reste: true },
  armee: { moment: 'L’armée apparaît' },
  separation: { moment: '« Je veux être de ce côté-là. »', retard: 8.4 },
  generique: { moment: 'Fin du premier chapitre', reste: true },
};
const DEFAUT = { volume: 0.8, debut: 0, entree: 1.5, sortie: 4 };

/** @param {BaseAudioContext} ac @param {AudioNode} sortie */
export function creerMorceaux(ac, sortie) {
  let index = null, actuel = null, attente = null; const joues = new Set();

  async function lireIndex() { if (index) return index; try { const r = await fetch(new URL('index.json', DOSSIER)); index = r.ok ? await r.json() : {}; } catch (e) { console.warn('Musique : index.json illisible, réglages par défaut.', e.message); index = {}; } return index; }
  const existe = async (nom) => { try { return (await fetch(new URL(encodeURIComponent(nom), DOSSIER), { method: 'HEAD' })).ok; } catch { return false; } };
  /** Réglages d'un emplacement, avec son fichier s'il existe. @returns {Promise<{fichier:string|null}>} */
  async function trouver(nom) {
    const r = { ...DEFAUT, ...((await lireIndex())[nom] || {}) }, voulu = r.fichier; r.fichier = null;
    if (voulu) { if (await existe(voulu)) r.fichier = voulu; else console.warn(`Musique : « ${voulu} » est annoncé dans index.json mais n'est pas dans ressources/musiques/.`); }
    for (const f of FORMATS) if (!r.fichier && await existe(`${nom}.${f}`)) r.fichier = `${nom}.${f}`;
    return r;
  }
  function eteindre(p, d) { if (p.fini) return; p.fini = true; const m = ac.currentTime; const v = p.g.gain.value; p.g.gain.cancelScheduledValues(m); p.g.gain.setValueAtTime(v, m); p.g.gain.setTargetAtTime(0, m, d / 4); setTimeout(() => { p.el.pause(); p.el.removeAttribute('src'); p.el.load(); if (p.local) URL.revokeObjectURL(p.local); p.src.disconnect(); p.g.disconnect(); }, d * 1000 + 300); if (actuel === p) actuel = null; }

  return {
    /** Lance l'emplacement. `encore` : même s'il a déjà été entendu dans cette partie. */
    async jouer(nom, { encore = false, retard = EMPLACEMENTS[nom]?.retard ?? 0 } = {}) {
      if (!EMPLACEMENTS[nom] || actuel?.nom === nom || attente?.nom === nom || (joues.has(nom) && !encore)) return false;
      const a = attente = { nom }, r = await trouver(nom); if (attente !== a) return false; if (!r.fichier) { attente = null; return false; }
      if (retard) await new Promise((ok) => setTimeout(ok, retard * 1000)); if (attente !== a) return false;
      // En flux d'ordinaire. Pour commencer au milieu, il faut le fichier entier : le petit serveur du jeu ne sait pas l'envoyer par morceaux.
      let url = new URL(encodeURIComponent(r.fichier), DOSSIER).href, local = null; if (r.debut) { try { url = local = URL.createObjectURL(await (await fetch(url)).blob()); } catch { local = null; } }
      if (attente !== a) { if (local) URL.revokeObjectURL(local); return false; } attente = null; if (actuel) eteindre(actuel, 2.5);
      const el = new Audio(); el.preload = 'auto'; el.src = url;
      const p = { nom, el, local, src: ac.createMediaElementSource(el), g: ac.createGain(), fini: false }; p.g.gain.value = 0; p.src.connect(p.g).connect(sortie); actuel = p; joues.add(nom);
      if (r.debut) el.currentTime = r.debut;
      el.ontimeupdate = () => { if (el.duration && el.duration - el.currentTime < r.sortie) eteindre(p, Math.max(0.3, el.duration - el.currentTime)); };
      el.onended = () => eteindre(p, 0.1); el.onerror = () => { console.warn(`Musique : ${r.fichier} ne peut pas être lu par ce navigateur.`); eteindre(p, 0.1); };
      try { await el.play(); } catch { eteindre(p, 0.1); return false; }
      if (p.fini) return false; const m = ac.currentTime; p.g.gain.setValueAtTime(0, m); p.g.gain.linearRampToValueAtTime(r.volume, m + Math.max(0.05, r.entree)); return true;
    },
    /** Se retire en douceur. `reprise` : le jeu reprend la main ; les morceaux faits pour rester continuent. */
    arreter(d = 4, reprise = false) { if (attente && !(reprise && EMPLACEMENTS[attente.nom].reste)) attente = null; if (actuel && !(reprise && EMPLACEMENTS[actuel.nom].reste)) eteindre(actuel, d); },
    /** Nouvelle partie : tout peut se réentendre. */
    oublier() { joues.clear(); },
    pause(b) { if (!actuel) return; if (b) actuel.el.pause(); else actuel.el.play().catch(() => {}); },
    /** Pour le banc d'écoute : quel fichier pour chaque emplacement. */
    async inventaire() { index = null; const l = []; for (const nom in EMPLACEMENTS) l.push({ nom, moment: EMPLACEMENTS[nom].moment, ...(await trouver(nom)) }); return l; },
    get enCours() { return actuel?.nom ?? null; },
  };
}
