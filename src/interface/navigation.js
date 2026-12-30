/**
 * Navigation des écrans au clavier, à la souris et à la manette.
 * Une pile d'écrans : seul celui du dessus reçoit les touches, et le jeu n'en voit aucune.
 */
const SENS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const VALIDER = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyE']);
const ANNULER = new Set(['Escape', 'Backspace']);

/** @param {object} ctx contexte du jeu */
export function creerNavigation(ctx) {
  const pile = [];
  let boucle = 0, boutons = 0, repos = 0, verrouPerdu = false;

  const sommet = () => pile[pile.length - 1];
  const cibles = (e) => [...e.el.querySelectorAll('[data-nav]')].filter((n) => n.offsetParent !== null);
  const son = (n) => ctx.son && ctx.son.jouer(n);

  function viser(e, noeud, muet) {
    if (!noeud || e.vise === noeud) return;
    if (e.vise) e.vise.classList.remove('vise');
    e.vise = noeud; noeud.classList.add('vise');
    if (!muet) son('survol');
    if (e.surVise) e.surVise(noeud);
  }

  /** Déplace la visée vers l'élément le plus proche dans la direction donnée. */
  function bouger(dx, dy) {
    const e = sommet(); if (!e) return;
    if (e.surDirection && e.surDirection(dx, dy)) return;
    const l = cibles(e); if (!l.length) return;
    if (!e.vise || !l.includes(e.vise)) { viser(e, l[0]); return; }
    const r = e.vise.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    let mieux = null, note = Infinity, loin = null, noteLoin = Infinity;
    for (const n of l) {
      if (n === e.vise) continue;
      const q = n.getBoundingClientRect(), ax = q.left + q.width / 2 - x, ay = q.top + q.height / 2 - y;
      const av = ax * dx + ay * dy, cote = Math.abs(ax * dy) + Math.abs(ay * dx);
      if (av > 4 && av + cote * 2.2 < note) { note = av + cote * 2.2; mieux = n; }
      if (av < -4 && av + cote * 0.5 < noteLoin) { noteLoin = av + cote * 0.5; loin = n; }   // on boucle par l'autre bord
    }
    viser(e, mieux || (dy ? loin : null));
  }
  function valider() {
    const e = sommet(); if (!e) return;
    if (e.surValider && e.surValider(e.vise) === true) return;
    if (e.vise && e.vise.isConnected) e.vise.click();
  }
  function annuler() { const e = sommet(); if (e && e.surAnnuler) { son('annuler'); e.surAnnuler(); } }

  function touche(ev) {
    const e = sommet(); if (!e) return;
    if (ev.code === 'F5' || ev.code === 'F11' || ev.code === 'F12' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (e.touches && e.touches[ev.code]) { if (!ev.repeat) e.touches[ev.code](); return; }
    if (SENS[ev.code]) bouger(...SENS[ev.code]);
    else if (ev.repeat) return;
    else if (VALIDER.has(ev.code)) valider();
    else if (ANNULER.has(ev.code)) annuler();
    else if (/^(Digit|Numpad)[1-9]$/.test(ev.code)) { const n = cibles(e)[+ev.code.slice(-1) - 1]; if (n && e.chiffres) { viser(e, n, true); n.click(); } }
  }
  window.addEventListener('keydown', touche, true);

  /** Manette standard : sondée seulement quand un écran est ouvert. */
  function sonder() {
    boucle = pile.length ? requestAnimationFrame(sonder) : 0;
    const m = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!m) return;
    let b = 0; m.buttons.forEach((q, i) => { if (q.pressed) b |= 1 << i; });
    const neuf = b & ~boutons; boutons = b;
    const t = performance.now(), ax = m.axes[0] || 0, ay = m.axes[1] || 0;
    if (Math.abs(ax) < 0.4 && Math.abs(ay) < 0.4) repos = 0;
    else if (t > repos) { repos = t + (repos ? 160 : 320); if (Math.abs(ax) > Math.abs(ay)) bouger(Math.sign(ax), 0); else bouger(0, Math.sign(ay)); }
    if (neuf & 5) valider(); // A, ou X : la touche montrée à l’écran
    if (neuf & 2) annuler();
    if (neuf & (1 << 12)) bouger(0, -1); if (neuf & (1 << 13)) bouger(0, 1);
    if (neuf & (1 << 14)) bouger(-1, 0); if (neuf & (1 << 15)) bouger(1, 0);
    const e = sommet();
    if (e && e.epaules) { if (neuf & 16) e.epaules(-1); if (neuf & 32) e.epaules(1); }
  }

  function brancherSouris(e) {
    e.el.addEventListener('pointermove', (ev) => {
      const n = ev.target.closest && ev.target.closest('[data-nav]');
      if (n && e.el.contains(n)) viser(e, n);
    });
  }

  /** Libère la souris sans que le jeu y voie une demande de pause. @returns {boolean} elle était capturée */
  function rendreSouris() {
    if (!document.pointerLockElement) return false;
    if (ctx.entrees?.liberer) ctx.entrees.liberer(); else document.exitPointerLock();
    return true;
  }
  function reprendreSouris() {
    if (ctx.entrees?.capturer) { ctx.entrees.capturer(); return; }
    try { ctx.renderer?.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch { /* refusé sans geste : un clic suffira */ }
  }

  return {
    rendreSouris, reprendreSouris,
    get ouvert() { return pile.length > 0; },
    get sommet() { return sommet(); },
    viser(noeud, muet = true) { const e = sommet(); if (e) viser(e, noeud, muet); },
    /**
     * @param {{el:HTMLElement, surAnnuler?:Function, surValider?:Function, surVise?:Function, surDirection?:Function,
     *          epaules?:Function, touches?:Object, chiffres?:boolean, souris?:boolean, libre?:boolean}} e
     */
    ouvrir(e) {
      if (!e.branche) { brancherSouris(e); e.branche = true; }
      pile.push(e);
      if (ctx.entrees) { ctx.entrees.geler?.(true); if ('captureAuClic' in ctx.entrees) ctx.entrees.captureAuClic = false; }
      if (e.souris !== false && rendreSouris()) verrouPerdu = true;
      const l = cibles(e); if (l.length && !e.libre) viser(e, e.premier || l[0], true);
      boutons = ~0;                                    // les boutons déjà enfoncés ne comptent pas
      if (!boucle) boucle = requestAnimationFrame(sonder);
    },
    fermer(e) {
      const i = pile.indexOf(e); if (i < 0) return;
      pile.splice(i, 1);
      if (e.vise) { e.vise.classList.remove('vise'); e.vise = null; }
      if (pile.length) return;
      if (ctx.entrees) { ctx.entrees.geler?.(false); if ('captureAuClic' in ctx.entrees) ctx.entrees.captureAuClic = true; }
      if (verrouPerdu) { verrouPerdu = false; reprendreSouris(); }
    },
  };
}
