/**
 * Un fil doré qui avance pendant que la carte graphique fabrique ses programmes, au bas de l'écran titre, du noir ou d'un carton.
 * Il n'apparaît qu'après une seconde et demie : une attente courte ne se signale pas.
 *
 *   const fil = creerPatience();  fil.suivre(renderer)  ·  fil.avancer(0..1)  ·  fil.finir()
 */
export function creerPatience() {
  let el = null, trait = null, horloge = 0, debut = 0, reste = 0, part = 0, plancher = 0;
  function montrer() {
    el = document.createElement('div'); el.setAttribute('role', 'progressbar'); el.style.cssText = 'position:fixed;left:50%;bottom:7vh;width:min(340px,60vw);height:2px;transform:translateX(-50%);background:rgba(244,234,214,.16);z-index:99999;pointer-events:none;opacity:0;transition:opacity .8s';
    trait = document.createElement('i'); trait.style.cssText = 'display:block;height:100%;background:#d9a441;transform-origin:0 50%;transform:scaleX(0);transition:transform .5s linear'; el.append(trait); document.body.append(el); requestAnimationFrame(() => { if (el) el.style.opacity = 1; });
  }
  const api = {
    suivre(renderer) {
      if (horloge) return; debut = performance.now(); reste = part = plancher = 0;
      horloge = setInterval(() => {
        let manque = 0; for (const p of renderer.info.programs) if (!p.isReady()) manque++;
        reste = Math.max(reste, manque); const s = (performance.now() - debut) / 1000;
        if (!el && s > 1.5) montrer();
        // Ce qui est prêt compte pour l'essentiel ; le temps fait avancer un peu le reste, sans jamais atteindre le bout ni reculer
        part = Math.max(part, plancher, Math.min(0.78, 0.6 * (reste ? 1 - manque / reste : 0) + 0.18 * (1 - Math.exp(-s / 12)))); if (trait) trait.style.transform = `scaleX(${part})`;
      }, 200);
    },
    /** Dernière partie du chemin, 0 à 1 : la scène se dessine morceau par morceau. */
    avancer(x) { plancher = 0.78 + 0.2 * x; },
    finir() { clearInterval(horloge); horloge = 0; const v = el; el = trait = null; if (!v) return; v.firstChild.style.transform = 'scaleX(1)'; v.style.opacity = 0; setTimeout(() => v.remove(), 900); },
  };
  return api;
}
