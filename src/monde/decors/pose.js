/**
 * La pose : une scène est une petite histoire écrite en données, posée par groupes et simplifiée avec la distance.
 *
 *   { nom: 'l’écritoire du scribe', x, z, a, y?, sale: [poussière, suie, neige]?, ombre?, finesse?,
 *     objets: [[nom, x, z, { a, y, t, rx, rz, sale, l’objet: ses options }], …],
 *     traces: [[méthode de Traces, …arguments]], solides: [[x, z, demi-largeur, demi-profondeur, hauteur, angle?]] }
 *
 * `x, z, a` : place et orientation dans le lieu ; objets, traces et solides se comptent depuis ce repère. Sans `a`, un objet
 * est tourné au hasard, mais toujours de la même façon d'une partie à l'autre. Rien n'est aligné : chaque pose est décalée.
 */
import * as THREE from 'three';
import { Etabli } from './etabli.js';
import { Traces } from './traces.js';
import { objet } from './catalogue.js';

/** Pose les objets d'une scène dans un établi. sol(x, z) : hauteur du terrain au point du monde. */
export function garnir(A, S, sol = () => 0, graine = 1) {
  const c = Math.cos(S.a ?? 0), s = Math.sin(S.a ?? 0);
  S.objets.forEach(([nom, x, z, o = {}, rang], ici) => {
    const i = rang ?? ici; // une scène coupée en deux garde le même tirage au sort
    const { a, y = 0, t = 1, rx = 0, rz = 0, sale, ...options } = o; A.graine(graine * 131 + i * 17 + 3); const dx = a === undefined || options.libre ? 0 : A.r(-0.05, 0.05), wx = S.x + x * c + z * s, wz = S.z - x * s + z * c;
    A.salir(...(sale ?? S.sale ?? [0.15, 0, 0])); A.poser(wx, sol(wx, wz) + (S.y ?? 0) + y, wz, (S.a ?? 0) + (a ?? A.r(0, 6.28)) + dx, rx, rz); if (t !== 1) A.taille(t); if (nom === 'mur_pise' || nom === 'talus') { const ca = Math.cos((S.a ?? 0) + (a ?? 0)), sa = Math.sin((S.a ?? 0) + (a ?? 0)), y0 = sol(wx, wz); options.pente = (u) => sol(wx + u * ca, wz - u * sa) - y0; } if (nom === 'puits_rural') {
      // Même repère pour les fondations, le brin de corde et le seau indépendant.
      const e = A.M.elements;
      const [cx,sx,cz,sz] = [e[0], e[2], e[8], e[10]];
      options.sol = (u,v) => sol(wx+cx*u+cz*v,wz+sx*u+sz*v)-sol(wx,wz);
      const seau = S.objets.find(q=>q[0]==='seau');
      if (seau) {
        const X=(seau[1]-x)*c+(seau[2]-z)*s, Z=(seau[2]-z)*c-(seau[1]-x)*s;
        options.seau = [(X*cx+Z*sx)/(t*t),(X*cz+Z*sz)/(t*t)];
      }
    }
    objet(A, nom, options); A.fin();
  });
  return A;
}
/** Les traces d'une scène, ramenées au monde. */
export function tracer(T, S) {
  const c = Math.cos(S.a ?? 0), s = Math.sin(S.a ?? 0), w = (x, z) => [S.x + x * c + z * s, S.z - x * s + z * c];
  for (const [f, ...p] of S.traces ?? []) {
    if (f === 'tache') { const [x, z, k, sorte, o = {}] = p; T.tache(...w(x, z), k, sorte, { ...o, y: (o.y ?? 0) + (S.y ?? 0) }); }
    else if (f === 'mur') { const [x, y, z, a, ...r] = p, [X, Z] = w(x, z); T.mur(X, y + (S.y ?? 0), Z, a + (S.a ?? 0), ...r); }
    else T[f](p[0].map(([x, z]) => w(x, z)), ...p.slice(1));
  }
}

/** Les solides d'une scène : des boîtes simples, seulement pour ce qui est gros. */
export function solidifier(S, sol, collisions) {
  const c = Math.cos(S.a ?? 0), s = Math.sin(S.a ?? 0);
  for (const [x, z, dx, dz, h, a = 0] of S.solides ?? []) { const X = S.x + x * c + z * s, Z = S.z - x * s + z * c; collisions?.ajouterBoite({ x: X, y: sol(X, Z) + (S.y ?? 0), z: Z, lx: dx * 2, ly: h, lz: dz * 2, rotY: (S.a ?? 0) + a }); }
}

/** Lieu clos : tout est posé d'un coup, une scène par objet affiché pour que le cadre en écarte. */
export function poserLieu(scenes, { sol, graine = 1, finesse = 1 } = {}) {
  const groupe = new THREE.Group(), T = new Traces(sol, graine); let n = 0; groupe.name = 'décors';
  scenes.forEach((S, i) => { const A = garnir(new Etabli({ finesse: S.finesse ?? finesse, graine: 1 }), S, sol, graine + i), o = A.maille({ ombre: !!S.ombre, nom: S.nom }); groupe.add(o); tracer(T, S); n += S.objets.length; });
  if (T.n) groupe.add(T.maille()); groupe.userData.objets = n; return groupe;
}

const v = new THREE.Vector3();
/** Peint du plus proche au plus lointain, avant les murs : tout est posé en repère du monde, le tri du moteur ne sait pas le faire. */
function ranger(o, d) { const k = -49 + Math.min(d, 90) * 0.1; if (o.isMesh) o.renderOrder = k; else for (let i = 0; i < o.children.length; i++) o.children[i].renderOrder = k; }
/**
 * Lieu ouvert : chaque scène a trois finesses, fabriquées à l'approche, une par image au plus.
 * portees : distance où l'on passe au gros plan, à la forme légère, puis où la scène s'efface (elle n'est plus qu'un point).
 * avance : la forme de jeu est fabriquée tout de suite (lieu de récit, où la caméra saute sans prévenir).
 * Une scène `leger` (débris semés au sol) n'a que deux formes : le gros plan, et la même légère partout ailleurs.
 * relief : ce qu'il faut ajouter sous les traces quand le sol affiché est bosselé.
 */
export function creerDecors(scenes, { sol = () => 0, collisions = null, graine = 1, portees = [7, 34, 150], avance = false, relief = 0, differe = false } = {}) {
  const groupe = new THREE.Group(), lots = []; groupe.name = 'décors';
  scenes.forEach((S, i) => {
    let r = 1; for (const [, x, z] of S.objets) r = Math.max(r, Math.hypot(x, z) + 0.6);
    const l = { S, i, r, x: S.x, z: S.z, y: sol(S.x, S.z), niveaux: [null, null, null], montre: -1, voile: null, cache: false }; lots.push(l);
    solidifier(S, sol, collisions);
  });
  const fabriquer = (l, n) => { if (n === 1 && l.S.leger && l.niveaux[2]) { l.niveaux[1] = l.niveaux[2]; return; } const o = garnir(new Etabli({ finesse: n }), l.S, sol, graine + l.i).maille({ ombre: l.S.ombre !== false, nom: l.S.nom }); o.visible = false; groupe.add(o); l.niveaux[n] = o; if (!l.voile && l.S.traces) { const T = new Traces(relief ? (x, z) => sol(x, z) + relief : sol, graine + l.i); tracer(T, l.S); if (T.n) { l.voile = T.maille(); l.voile.visible = false; groupe.add(l.voile); } } };
  /** differe : attend `asseoir()`, quand le sol n'a son vrai relief qu'après la construction (la ville). */
  function* parEtapes() { for (const l of lots) if (!l.niveaux[2]) { l.y = sol(l.x, l.z); fabriquer(l, 2); if (avance) { yield; fabriquer(l, 1); if (l.S.finesse === 0) { yield; fabriquer(l, 0); } } yield; } }
  const asseoir = () => { for (const _ of parEtapes()); };
  if (!differe) asseoir();
  let tour = 0, suivant = 0;
  return {
    asseoir, /** Le même travail, une forme à la fois. */ parEtapes,
    /** Lieu vaste qu'on aborde de loin : fabrique d'avance la forme de jeu, une scène toutes les huit images. */
    avancer() { if (suivant < lots.length * 8 && suivant++ % 8 === 0) { const l = lots[(suivant - 1) / 8]; if (!l.niveaux[1]) fabriquer(l, 1); } },
    groupe, lots, objets: scenes.reduce((n, S) => n + S.objets.length, 0),
    /** position de l'œil ; tout : fabrique sans attendre (captures, écran de chargement). */
    maj(oeil, tout = false) {
      if (!tout && (tour = (tour + 1) % 4)) return; let reste = tout ? 1e9 : 1;
      for (let i = 0; i < lots.length; i++) {
        const l = lots[i], d = Math.max(0, v.set(l.x, l.y + 1, l.z).distanceTo(oeil) - l.r), large = l.S.portee ?? 1, marge = (k) => (l.montre >= 0 && l.montre <= k ? 1.12 : 1);
        let n = d < portees[0] * marge(0) ? 0 : d < portees[1] * marge(1) ? 1 : d < portees[2] * large * marge(2) ? 2 : -1; if (l.cache && d > portees[1]) n = -1; // les murs la cachent (arbres_vus.js)
        for (const k of [0, 1]) if (!avance && reste > 0 && portees[k] && !l.niveaux[k] && d < portees[k] * 1.35 + 3) { fabriquer(l, k); reste--; }
        if (n >= 0 && !l.niveaux[n]) n = l.niveaux[1] ? 1 : 2; if (n >= 0) ranger(l.niveaux[n], d); if (n === l.montre) continue;
        if (l.montre >= 0) l.niveaux[l.montre].visible = false; if (n >= 0) l.niveaux[n].visible = true; if (l.voile) l.voile.visible = n === 0 || n === 1; l.montre = n;
      }
    },
    liberer() { groupe.traverse((o) => o.geometry?.dispose()); groupe.removeFromParent(); },
  };
}
