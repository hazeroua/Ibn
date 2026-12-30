/**
 * Chargeur de vrais enregistrements. Il lit `ressources/sons/index.json` ; s'il est vide, rien ne change.
 *
 *   { "qanun":       [ { "fichier": "corde_466.flac", "hz": 465.9 }, … ],     une prise par hauteur
 *     "mains.seule": [ { "fichier": "mains_seule_1.flac" }, … ],              une paire de mains
 *     "mains.foule": [ … ] }                                                  un groupe, au loin
 *
 * Un « gain » facultatif corrige le niveau d'un fichier. Les fichiers doivent être libres de droits, et embarqués.
 */
const DOSSIER = new URL('../../ressources/sons/', import.meta.url);

/** @param {BaseAudioContext} ac @param {{vrais:Function}} atelier @returns {Promise<string[]>} instruments remplacés */
export async function chargerEchantillons(ac, atelier) {
  let index;
  try { const r = await fetch(new URL('index.json', DOSSIER)); if (!r.ok) return []; index = await r.json(); } catch { return []; }
  const faits = [];
  for (const [nom, fiches] of Object.entries(index)) {
    if (!Array.isArray(fiches)) continue;
    const liste = [];
    for (const f of fiches) {
      try {
        const b = await ac.decodeAudioData(await (await fetch(new URL(f.fichier, DOSSIER))).arrayBuffer());
        const s = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < s.length; i++) s[i] += d[i] / b.numberOfChannels; }
        niveler(s, b.sampleRate, nom.includes('.'), f.gain ?? 1);
        liste.push({ hz: f.hz || 261.6, sr: b.sampleRate, s });
      } catch (e) { console.warn(`Musique : échantillon illisible, ${f.fichier}`, e.message); }
    }
    if (liste.length) { atelier.vrais(nom, liste); faits.push(nom); }
  }
  return faits;
}

/** Ramène un enregistrement au niveau des modèles : crête pour un coup, énergie moyenne pour une note. */
function niveler(s, sr, coup, gain) {
  let c = 0, e = 0; const n = Math.min(s.length, Math.floor(sr * 1.2));
  for (let i = 0; i < s.length; i++) { c = Math.max(c, Math.abs(s[i])); if (i < n) e += s[i] * s[i]; }
  const k = gain * (coup ? 0.6 / (c || 1) : Math.min(0.12 / (Math.sqrt(e / n) || 1), 0.9 / (c || 1)));
  for (let i = 0; i < s.length; i++) s[i] *= k;
}
