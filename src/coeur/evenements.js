/** Bus d'événements minimal : on(nom, fn) renvoie la fonction de désabonnement. */
export function creerEvenements() {
  const abonnes = new Map();
  const api = {
    on(nom, fn) {
      if (!abonnes.has(nom)) abonnes.set(nom, new Set());
      abonnes.get(nom).add(fn);
      return () => abonnes.get(nom)?.delete(fn);
    },
    une(nom, fn) {
      const fin = api.on(nom, (d) => { fin(); fn(d); });
      return fin;
    },
    emettre(nom, donnees) {
      const liste = abonnes.get(nom);
      if (!liste) return;
      for (const fn of [...liste]) {
        try { fn(donnees); } catch (e) { console.error(`Événement « ${nom} » :`, e); }
      }
    },
  };
  return api;
}
