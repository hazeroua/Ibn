/**
 * Les tambours de la place : de vrais coups enregistrés (VCSL, domaine public, voir ressources/LICENCES.md), joués à l'endroit exact.
 * Rien n'est chargé tant qu'on n'approche pas d'un spectacle ; sans son, rien ne casse.
 */
const DOSSIER = new URL('../../../../ressources/sons/spectacles/', import.meta.url);
/** nom -> [fichiers, niveau] */
const COUPS = { grave: [['terre_grave_1', 'terre_grave_2'], 0.5], clair: [['terre_clair_1', 'terre_clair_2'], 0.34], sec: [['terre_sec_1', 'terre_sec_2'], 0.26], cadre: [['cadre_1', 'cadre_2'], 0.5] };

/**
 * Un musicien de la place : quelques phrases, jouées par les instruments du jeu, à l'endroit exact. Au-delà de `portee` mètres, plus rien.
 * maj(dt, x, z, k) : k = 0 le fait taire (prière, départ) · dire(phrase) : voir audio/phrases.js
 */
export function creerMusique(ctx, portee = 17) {
  let m = null, tic = 0, muet = true;
  return {
    dire(P) { const M = ctx.son?.moteur; if (muet || !M?.musicien || M.ac.state !== 'running') return; m ??= M.musicien(); m.dire({ volume: 0.5, ...P }); },
    maj(dt, x, z, k) {
      if ((tic -= dt) > 0) return; tic = 0.15; const c = ctx.camera, dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz), e = c.matrixWorld.elements, v = k * Math.max(0, 1 - d / portee) ** 1.2 * 0.8; muet = v < 0.01;
      m?.placer(muet ? 0 : v, d > 0.6 ? Math.max(-0.7, Math.min(0.7, (dx * e[0] + dz * e[2]) / d)) : 0, d, false);
    },
    taire() { m?.placer(0, 0, 0, false); muet = true; },
  };
}

export function fabriquerSons(ctx) {
  const tampons = new Map(); let demande = false, tour = 0;
  async function charger(ac) {
    demande = true;
    for (const c in COUPS) for (const f of COUPS[c][0]) try { const r = await fetch(new URL(f + '.wav', DOSSIER)); if (r.ok) tampons.set(f, await ac.decodeAudioData(await r.arrayBuffer())); } catch { /* le spectacle reste muet */ }
  }
  return {
    jouer(nom, { volume = 1, hauteur = 1, pan = 0, distance = 0 } = {}) {
      const M = ctx.son?.moteur, C = COUPS[nom]; if (!M?.ac || !C) return; if (!demande) { charger(M.ac); return; }
      const b = tampons.get(C[0][tour++ % C[0].length]), gain = C[1] * volume / (1 + (distance / 12) ** 1.3); if (!b || gain < 0.002 || M.ac.state !== 'running') return;
      const s = M.ac.createBufferSource(), g = M.ac.createGain(), p = M.ac.createStereoPanner(), f = M.ac.createBiquadFilter(); s.buffer = b; s.playbackRate.value = hauteur * (0.985 + Math.random() * 0.03); g.gain.value = gain; p.pan.value = pan; f.type = 'lowpass'; f.frequency.value = 600 + 13000 * Math.exp(-distance / 26);
      s.connect(f).connect(g).connect(p).connect(M.bus.effets); s.onended = () => p.disconnect(); s.start();
    },
  };
}
