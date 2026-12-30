/**
 * Clavier, souris et manette réunis en intentions de jeu.
 *
 * Maintenus : avant, cote (−1..1), courir, observer, passer.
 * Impulsions (vraies pendant une seule image) : saut, action, monter, siffler, carnet, carte,
 * pause, valider, annuler, haut, bas, gauche, droite ; `choix` vaut 1 à 9, ou 0.
 * regardX, regardY : rotation demandée pendant l'image, en radians.
 */
const IMPULSIONS = ['saut', 'action', 'monter', 'siffler', 'carnet', 'carte', 'pause', 'valider', 'annuler', 'haut', 'bas', 'gauche', 'droite', 'sac', 'lanterne'];
const TOUCHES = {
  Space: ['saut', 'valider'], KeyE: ['action', 'valider'], Enter: ['valider'], NumpadEnter: ['valider'],
  KeyF: ['monter'], KeyH: ['siffler'], Tab: ['carnet'], KeyM: ['carte'], KeyI: ['sac'], KeyL: ['lanterne'], Escape: ['pause', 'annuler'], Backspace: ['annuler'],
  ArrowUp: ['haut'], ArrowDown: ['bas'], ArrowLeft: ['gauche'], ArrowRight: ['droite'],
  KeyW: ['haut'], KeyS: ['bas'], KeyA: ['gauche'], KeyD: ['droite'],
};
// Boutons de manette standard
const BOUTONS = {
  0: ['saut', 'valider'], 2: ['action', 'valider'], 3: ['monter'], 1: ['annuler'], 12: ['siffler', 'haut'], 13: ['bas'], 14: ['gauche'], 15: ['droite'],
  8: ['carnet'], 9: ['pause'], 5: ['carte'], 4: ['sac'], 11: ['lanterne'],
};
const GELABLES = ['saut', 'action', 'monter', 'siffler', 'sac', 'lanterne'];

export function creerEntrees(element, { test = false } = {}) {
  const enfoncees = new Set(), attente = new Set();
  let choixAttente = 0, sourisX = 0, sourisY = 0, gele = false, liberation = false, dernierePause = 0;
  const boutonsAvant = [];
  let axeMenu = 0;

  const e = {
    avant: 0, cote: 0, courir: false, observer: false, passer: false, choix: 0, regardX: 0, regardY: 0,
    manette: false, gele: false, verrouille: false,
    sensibilite: 1, inverserY: false,
    /** Gèle les commandes du personnage ; les menus et dialogues restent actifs. */
    geler(v) { gele = e.gele = !!v; if (gele) for (const n of GELABLES) attente.delete(n); },
    maintenue: (code) => enfoncees.has(code),
    /** Capture la souris (à appeler pendant un clic ou une touche). */
    capturer() {
      if (test || document.pointerLockElement === element) return;
      try { element.requestPointerLock()?.catch?.(() => {}); } catch { /* refusé : le glisser reste possible */ }
    },
    /** Rend la souris (menus, carnet, carte). */
    liberer() { if (document.pointerLockElement) { liberation = true; document.exitPointerLock(); } },
    /** Bloque la capture au clic pendant qu'un écran d'interface est ouvert. */
    captureAuClic: true,
    maj, finImage,
  };
  for (const n of IMPULSIONS) e[n] = false;

  const demander = (noms) => { for (const n of noms) if (!(gele && GELABLES.includes(n))) attente.add(n); };
  const demanderPause = () => {
    if (performance.now() - dernierePause < 350) return;
    dernierePause = performance.now();
    demander(['pause', 'annuler']);
  };
  const dansChamp = (c) => c && /^(INPUT|TEXTAREA|SELECT)$/.test(c.tagName) && c.type !== 'range' && c.type !== 'checkbox';

  addEventListener('keydown', (ev) => {
    if (dansChamp(ev.target)) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(ev.code) || (ev.code.startsWith('Alt') && !ev.ctrlKey)) ev.preventDefault();
    if (ev.repeat || ev.ctrlKey || ev.metaKey) return;
    enfoncees.add(ev.code);
    e.manette = false;
    if (ev.code === 'Escape') { demanderPause(); return; }
    if (TOUCHES[ev.code]) demander(TOUCHES[ev.code]);
    if (ev.code === 'Semicolon' && ev.key.toLowerCase() === 'm') demander(['carte']); // M sur clavier français
    const c = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code);
    if (c) choixAttente = +c[1];
  });
  addEventListener('keyup', (ev) => enfoncees.delete(ev.code));
  const toutLacher = () => { enfoncees.clear(); glisse = false; };
  addEventListener('blur', toutLacher);
  document.addEventListener('visibilitychange', () => document.hidden && toutLacher());

  let glisse = false;
  element.addEventListener('mousedown', () => {
    if (!e.captureAuClic) return;
    glisse = true;
    e.capturer();
  });
  addEventListener('mouseup', () => { glisse = false; });
  addEventListener('mousemove', (ev) => {
    if (!e.verrouille && !glisse) return;
    // Certains pilotes envoient des sauts aberrants à la capture
    if (Math.abs(ev.movementX) > 400 || Math.abs(ev.movementY) > 400) return;
    sourisX += ev.movementX; sourisY += ev.movementY;
  });
  element.addEventListener('contextmenu', (ev) => ev.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    e.verrouille = document.pointerLockElement === element;
    if (!e.verrouille && !liberation && document.hasFocus()) demanderPause(); // Échap rend la souris : on ouvre la pause
    liberation = false;
  });

  const zoneMorte = (v) => { const a = Math.abs(v); return a < 0.16 ? 0 : Math.sign(v) * Math.min(1, (a - 0.16) / 0.8); };

  /** À appeler une fois au début de chaque image. */
  function maj(dt) {
    let av = 0, co = 0;
    if (enfoncees.has('KeyW') || enfoncees.has('ArrowUp')) av += 1;
    if (enfoncees.has('KeyS') || enfoncees.has('ArrowDown')) av -= 1;
    if (enfoncees.has('KeyD') || enfoncees.has('ArrowRight')) co += 1;
    if (enfoncees.has('KeyA') || enfoncees.has('ArrowLeft')) co -= 1;
    let courir = enfoncees.has('ShiftLeft') || enfoncees.has('ShiftRight');
    let observer = enfoncees.has('KeyC');
    let passer = enfoncees.has('Space') || enfoncees.has('Enter');
    let rx = sourisX * 0.0023, ry = sourisY * 0.0021;
    sourisX = sourisY = 0;

    const m = navigator.getGamepads?.().find((g) => g && g.connected && g.mapping === 'standard');
    if (m) {
      const gx = zoneMorte(m.axes[0]), gy = zoneMorte(m.axes[1]), dx = zoneMorte(m.axes[2]), dy = zoneMorte(m.axes[3]);
      if (gx || gy || dx || dy || m.buttons.some((b) => b.pressed)) e.manette = true;
      if (gx || gy) { co = gx; av = -gy; }
      rx += dx * Math.abs(dx) * 3.4 * dt; ry += dy * Math.abs(dy) * 2.3 * dt;
      courir ||= m.buttons[7]?.value > 0.3 || m.buttons[10]?.pressed;
      observer ||= m.buttons[6]?.value > 0.3;
      passer ||= m.buttons[0]?.pressed;
      for (const b in BOUTONS) {
        const p = !!m.buttons[b]?.pressed;
        if (p && !boutonsAvant[b]) demander(BOUTONS[b]);
        boutonsAvant[b] = p;
      }
      const sens = gy < -0.6 ? -1 : gy > 0.6 ? 1 : 0;
      if (sens && sens !== axeMenu) demander([sens < 0 ? 'haut' : 'bas']);
      axeMenu = sens;
    }

    const l = Math.hypot(av, co);
    if (l > 1) { av /= l; co /= l; }
    e.avant = gele ? 0 : av;
    e.cote = gele ? 0 : co;
    e.courir = !gele && courir;
    e.observer = !gele && observer;
    e.passer = passer;
    e.regardX = gele ? 0 : rx * e.sensibilite;
    e.regardY = gele ? 0 : ry * e.sensibilite * (e.inverserY ? -1 : 1);
    for (const n of IMPULSIONS) e[n] = attente.has(n);
    e.choix = choixAttente;
    attente.clear();
    choixAttente = 0;
  }
  /** À appeler en fin d'image : une impulsion ne vit qu'une fois. */
  function finImage() { for (const n of IMPULSIONS) e[n] = false; e.choix = 0; }
  return e;
}
