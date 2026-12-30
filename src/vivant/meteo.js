/**
 * Le temps qu'il fait à Tunis, fin d'été : brume du lac, midi blanc, vent du sud, gros nuages, orage de septembre.
 *
 *   ctx.meteo.etat        nom de l'état vers lequel le ciel va
 *   ctx.meteo.vent        force du souffle (1 : brise ordinaire) · .pluie 0 à 1 · .mouille 0 à 1
 *   ctx.meteo.forcer(etat, { net })   impose un état jusqu'à forcer(null) ; `net` : sans fondu
 * Événement « meteo » : { etat, avant } à chaque changement.
 *
 * Rien ne bascule : chaque grandeur glisse vers celle de l'état voulu. Le ciel (monde/ciel.js) appelle `teinter` juste après
 * avoir lu la palette de l'heure, et prend ici la force du vent.
 */
import { uVent, uClarte } from '../coeur/brume.js';
import { uMeteo } from './uniformes.js';

const E = (o) => ({ couverture: 0.53, soleil: 1, gris: 0, roux: 0, blanc: 0, densite: 1, nappe: 0, vent: 1, pluie: 0, front: 0, ombres: 0.4, poussiere: 1, ...o });
export const ETATS = {
  clair: E({ couverture: 0.42, ombres: 0.22, vent: 0.9 }),
  brume: E({ couverture: 0.36, densite: 3.2, nappe: 3.4, soleil: 0.62, blanc: 0.3, vent: 0.35, ombres: 0, poussiere: 2.2 }),
  blanc: E({ couverture: 0.32, densite: 2.1, blanc: 0.6, soleil: 1.04, vent: 0.55, ombres: 0, poussiere: 2.4 }),
  sirocco: E({ couverture: 0.5, densite: 3.4, roux: 0.85, soleil: 0.62, vent: 2.3, ombres: 0.15, poussiere: 5 }),
  nuages: E({ couverture: 0.64, soleil: 0.97, gris: 0.08, vent: 1.35, ombres: 0.86 }),
  menace: E({ couverture: 0.8, soleil: 0.5, gris: 0.58, front: 1, vent: 1.7, ombres: 0.8, densite: 1.2 }),
  orage: E({ couverture: 0.98, soleil: 0.02, gris: 1, front: 0.55, vent: 2.2, pluie: 1, ombres: 0, densite: 5.5, poussiere: 0 }),
  pluie: E({ couverture: 0.9, soleil: 0.08, gris: 0.72, front: 0.2, vent: 1.1, pluie: 0.36, ombres: 0, densite: 3, poussiere: 0 }),
  apres: E({ couverture: 0.6, soleil: 1, gris: 0.14, front: 0.45, vent: 0.7, ombres: 0.45, densite: 0.75, poussiere: 0.5 }),
};
const CHAMPS = Object.keys(ETATS.clair);
/** Secondes pour faire les deux tiers du chemin. La pluie éclate plus vite qu'elle ne s'en va. */
const DUREE = 16;

const lum = (c) => c.x * 0.27 + c.y * 0.6 + c.z * 0.13;
/** Tire une couleur vers sa propre lumière teintée : garde l'heure, change l'humeur. */
function tirer(c, k, r, v, b) { const l = lum(c); c.x += (l * r - c.x) * k; c.y += (l * v - c.y) * k; c.z += (l * b - c.z) * k; }

export function creerMeteo(ctx) {
  const v = { ...ETATS.clair }, u = uMeteo.uMeteo.value, ombre = uClarte.uClNuages.value, vent = uVent.uVent.value;
  let voulu = 'clair', force = null, net = true, eclair = 0, tEclair = 6, secousse = 0, rafale = 1, angle = 0.64, angleVoulu = 0.64;
  const orage = { x: -0.72, z: 0.69, eclat: 0, cote: 0, graine: 0 }, annonce = { etat: '', avant: '' };
  const signal = { distance: 0, force: 0 };

  function viser(etat, brusque = false) {
    if (!ETATS[etat] || (etat === voulu && !brusque)) return;
    annonce.avant = voulu; annonce.etat = voulu = etat; if (brusque) net = true;
    // Le vent du sud souffle du désert ; l'orage arrive du couchant ; la brise vient du lac
    angleVoulu = etat === 'sirocco' ? -1.35 : etat === 'menace' || etat === 'orage' ? -0.76 : 0.64;
    ctx.evenements.emettre('meteo', annonce);
  }

  /** Un éclair ; le tonnerre suit à la vitesse du son (orage_son.js écoute « eclair »). */
  function foudroyer() {
    const pres = v.pluie; signal.distance = pres > 0.5 ? 250 + Math.random() * 1700 : 2600 + Math.random() * 3800; signal.force = Math.min(1, 900 / signal.distance + 0.25);
    eclair = 1; secousse = 0.05 + Math.random() * 0.09; orage.cote = (Math.random() - 0.5) * 1.3; orage.graine = Math.random() * 50; ctx.evenements.emettre('eclair', signal);
  }

  return {
    get etat() { return voulu; }, get force() { return force; },
    /** Force du souffle, rafales comprises. */
    get vent() { return v.vent * rafale; },
    get pluie() { return v.pluie; }, get mouille() { return u.x; }, get flaques() { return u.z; }, get poussiere() { return v.poussiere; },
    get gris() { return v.gris; },
    /** Air chargé de pluie, de poussière ou de brume, 0 à 1 : le lointain disparaît. */
    get voile() { return Math.max(0, Math.min(1, Math.max((v.densite - 1.2) / 2, v.gris * 0.7))); }, get front() { return v.front; }, valeurs: v, orage,
    viser(etat) { if (!force) viser(etat); }, foudroyer,
    forcer(etat, { net: n = false } = {}) { force = etat && ETATS[etat] ? etat : null; if (force) viser(force, n); return force; },
    /** Après un saut dans le temps : le ciel est tout de suite ce qu'il doit être ; `eau` : 0 à 1, ce qu'il reste de la dernière pluie. */
    poser(etat, eau = 0) { if (!force) viser(etat, true); net = true; u.x = Math.max(eau, ETATS[voulu].pluie); u.z = eau; u.w = ETATS[voulu].pluie; },
    maj(dt) {
      const E = ETATS[voulu], k = net ? 1 : 1 - Math.exp(-dt / DUREE), kp = net ? 1 : 1 - Math.exp(-dt / (E.pluie > v.pluie ? 5 : 13));
      for (let i = 0; i < CHAMPS.length; i++) { const n = CHAMPS[i]; v[n] += (E[n] - v[n]) * (n === 'pluie' ? kp : k); }
      if (net && v.pluie > 0.2) { u.x = 1; u.z = 0.8 * v.pluie; }
      net = false;
      // L'eau : la rue noircit en quelques secondes, les flaques se remplissent, puis tout sèche lentement, plus vite au soleil
      const p = v.pluie > 0.03 ? v.pluie : 0, sec = 0.55 + 0.45 * v.soleil;
      u.y = p; u.x += p ? (Math.min(1, 0.55 + p) - u.x) * (1 - Math.exp(-dt * (0.02 + p * 0.16))) : -u.x * (1 - Math.exp((-dt * sec) / 170));
      u.z += p ? (Math.min(1, p * 1.1) - u.z) * (1 - Math.exp((-dt * p) / 26)) * (p * 1.1 > u.z ? 1 : 0.1) : -u.z * (1 - Math.exp((-dt * sec) / 210));
      u.w += (p - u.w) * (1 - Math.exp(-dt / (p > u.w ? 7 : 42))); if (u.x < 0.004) u.x = 0; if (u.w < 0.004) u.w = 0;
      // Souffle : les rafales sont plus nettes quand l'orage approche
      const t = vent.z; rafale = 1 + (0.16 + 0.22 * Math.min(1, v.front + v.roux)) * (Math.sin(t * 0.43) * Math.sin(t * 0.17 + 2) + 0.4 * Math.sin(t * 1.3));
      angle += (angleVoulu - angle) * (1 - Math.exp(-dt / 45)); vent.x = Math.cos(angle); vent.y = Math.sin(angle);
      ombre.x += vent.x * dt * 5.5 * v.vent; ombre.y += vent.y * dt * 5.5 * v.vent; ombre.z = 0.047; ombre.w = v.ombres;
      // Éclairs : au loin d'abord, puis au-dessus de nous
      if (v.front > 0.7 || v.pluie > 0.55) { if ((tEclair -= dt) < 0) { tEclair = v.pluie > 0.55 ? 5 + Math.random() * 9 : 6 + Math.random() * 8; foudroyer(); } } else tEclair = Math.min(tEclair, 5);
      if (eclair > 0) { secousse -= dt; if (secousse < 0) { secousse = 0.04 + Math.random() * 0.07; eclair *= Math.random() < 0.35 ? 1.25 : 0.42; eclair = Math.min(1, eclair); } if (eclair < 0.02) eclair = 0; }
      orage.eclat = eclair;
    },
    /** Appelé par le ciel, juste après la palette de l'heure. */
    teinter(q) {
      const g = v.gris, r = v.roux, b = v.blanc;
      if (b > 0.01) { tirer(q.zenith, b * 0.6, 1.35, 1.45, 1.5); tirer(q.milieu, b * 0.8, 1.12, 1.12, 1.06); tirer(q.horizon, b * 0.8, 1.1, 1.06, 0.95); tirer(q.cielH, b * 0.5, 1.12, 1.08, 1); q.hemi *= 1 + 0.22 * b; }
      if (r > 0.01) { tirer(q.zenith, r * 0.85, 2.0, 1.45, 0.95); tirer(q.milieu, r * 0.9, 1.45, 1.0, 0.56); tirer(q.horizon, r * 0.9, 1.28, 0.86, 0.45); tirer(q.nuage, r * 0.7, 1.05, 0.8, 0.52); tirer(q.ombre, r * 0.7, 1.15, 0.88, 0.62); tirer(q.lumiere, r * 0.6, 1.25, 0.94, 0.55); tirer(q.cielH, r * 0.8, 1.32, 1.0, 0.66); q.hemi *= 1 + 0.12 * r; }
      if (g > 0.01) {
        tirer(q.zenith, g * 0.95, 0.72, 0.82, 0.9); tirer(q.milieu, g * 0.95, 0.42, 0.48, 0.5); tirer(q.horizon, g * 0.95, 0.225, 0.25, 0.245); tirer(q.nuage, g * 0.97, 0.36, 0.39, 0.40); tirer(q.ombre, g * 0.97, 0.17, 0.20, 0.23);
        tirer(q.cielH, g * 0.85, 0.96, 1.02, 1.05); tirer(q.solH, g * 0.5, 0.95, 0.98, 1); tirer(q.soleil, Math.min(1, g * 1.6) * 0.95, 0.36, 0.37, 0.34); q.hemi *= (1 - 0.18 * g) * (1 + 0.38 * v.pluie); /* la pluie laisse voir les visages : ciel couvert plus clair, même gris */ q.halo *= 1 - 0.75 * g; q.etoiles *= 1 - g;
      }
      q.force *= v.soleil; q.densite *= v.densite; q.nappe += v.nappe; if (v.nappe > 0.05) { const k = Math.min(0.9, v.nappe * 0.26); q.milieu.lerp(q.horizon, k); q.zenith.lerp(q.horizon, k * 0.35); }
      if (eclair > 0) { const e = eclair * (0.35 + 0.65 * Math.min(1, v.pluie + 0.15)); q.hemi += e * 1.5; q.cielH.x += 0.25 * e; q.cielH.y += 0.32 * e; q.cielH.z += 0.45 * e; q.nuage.x += 0.22 * e; q.nuage.y += 0.26 * e; q.nuage.z += 0.34 * e; q.ombre.x += 0.10 * e; q.ombre.y += 0.12 * e; q.ombre.z += 0.17 * e; }
    },
  };
}
