/**
 * Détail d'un personnage selon sa distance à la caméra : 2 de près, 1 à mi-distance, 0 au loin.
 * Une marge évite le va-et-vient sur les seuils. Sans effet si le modèle n'a pas `reglerDetail`.
 */
const SEUILS = [40, 14], MARGE = 0.12;

/**
 * Bêtes à vrais poils : la version proche coûte cher, trois au plus la portent à la fois, les plus près de la caméra. Prise sous
 * `modele.detailProche` mètres, rendue un quart plus loin. Un seul changement par image, toutes bêtes confondues : rien ne saute
 * d'un coup. Une bête cachée ou oubliée depuis une seconde cède sa place. Le premier réglage, lui, est immédiat.
 */
const PLACES = 3, RETOUR = 1.25, proches = [], image = () => globalThis.document?.timeline?.currentTime ?? performance.now(); // l'heure du navigateur reste la même pendant toute une image
let change = -1;
function suivreRare(modele) {
  const f = { modele, d: 1e9, t: 0, n: -1 };
  return (d) => {
    const t = image(), i = proches.indexOf(f); f.d = d; f.t = t;
    let n = d < modele.detailProche * (i >= 0 ? RETOUR : 1) ? 2 : d < SEUILS[0] * (f.n === 0 ? 1 - MARGE : 1 + MARGE) ? 1 : 0;
    if (n === 2 && i < 0 && proches.length >= PLACES) {
      n = 1; // complet : la plus lointaine cède sa place, réservée dès maintenant et prise à l'image suivante
      let k = 0, loin = -1; for (let j = 0; j < PLACES; j++) { const q = proches[j], l = t - q.t > 1000 ? 1e9 : q.d; if (l > loin) { loin = l; k = j; } }
      if (loin > d * RETOUR + 1 && change !== t) { const q = proches[k]; change = t; q.n = 1; q.modele.reglerDetail(1); proches[k] = f; }
    }
    if (n === f.n && n < 2 && i >= 0) { proches[i] = proches[proches.length - 1]; proches.length--; } // réservée, puis plus voulue
    if (n === f.n || (f.n >= 0 && change === t)) return;
    if (f.n >= 0) change = t;
    if (n === 2) { if (i < 0) proches.push(f); } else if (i >= 0) { proches[i] = proches[proches.length - 1]; proches.length--; }
    modele.reglerDetail(f.n = n);
  };
}

/** @returns {(distance: number) => void} à appeler à chaque mise à jour du personnage */
export function suivreDetail(modele) {
  if (typeof modele?.reglerDetail !== 'function') return () => {};
  if (modele.detailProche) return suivreRare(modele);
  let niveau = -1;
  return (d) => {
    let n = d < SEUILS[1] ? 2 : d < SEUILS[0] ? 1 : 0;
    if (niveau >= 0 && n !== niveau) {
      const s = SEUILS[Math.min(n, niveau)]; // seuil franchi
      if (Math.abs(n - niveau) === 1 && Math.abs(d - s) < s * MARGE) n = niveau;
    }
    if (n !== niveau) modele.reglerDetail(niveau = n);
  };
}
