/** Fil de calcul de l'atelier : reçoit des commandes, rend des signaux, sans jamais gêner l'image. */
import { rendre, definirEchantillons } from './rendu.js';

self.onmessage = ({ data: m }) => {
  if (m.genre === 'vrais') { definirEchantillons(m.nom, m.liste); return; }
  const t = performance.now(); let s;
  try { s = rendre(m); } catch (e) { console.error('Atelier :', m.nom, e); s = new Float32Array(1); }
  self.postMessage({ id: m.id, s, voies: s.voies, ms: performance.now() - t }, [s.buffer]);
};
