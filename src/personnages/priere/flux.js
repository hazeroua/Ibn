// Ceux qui viennent à la Zitouna : par les rues, le parvis, la cour et le bassin, jusqu'à leur place dans le rang ; puis le chemin inverse.
// Chaque fidèle n'est qu'une place et un numéro de dessin (foule_priere.js) : rien ne s'alloue en marchant.
import { BANDE, CADENCE, CYCLE } from './foule_priere.js';
import { composerOffice, dessinOffice, prochainDebout } from './office.js';
import { dansPlages } from '../ville/horaires.js';
import { COUR, EMPRISE, FEMMES, NEFS, LIGNES, PORTES, SALLE } from '../../monde/batiments/mosquee_plan.js';
import { SOL } from '../../monde/batiments/plan.js';
import { BASSIN } from '../../monde/batiments/mosquee_cour.js';

const ABSENT = 0, VIENT = 1, ATTEND = 2, SE_LEVE = 3, DEBOUT = 4, OFFICE = 5, RESTE = 6, PART = 7, LAVE = 8, FILE = 9, JOUR = 10;
export const ETATS = { ABSENT, VIENT, ATTEND, SE_LEVE, DEBOUT, OFFICE, RESTE, PART, LAVE, FILE, JOUR };
const PLACES = 40; // points d'une route, deux nombres chacun
const T_TAILLEUR = 1.6, T_LEVER = 2.4, T_LAVER = 11;
const SEUL = composerOffice(2), TOUR_SEUL = SEUL.duree + 26;
const bruit = (a, b) => { const v = Math.sin(a * 53.17 + b * 191.9) * 43758.5453; return v - Math.floor(v); };

/** Hauteur du sol sur le chemin : rue, trois degrés du parvis, seuil, marches vers la cour. */
export function solMosquee(x) {
  if (x > 13.8) return SOL + 0.03; if (x > 13.35) return SOL + 0.24; if (x > 12.9) return SOL + 0.48; if (x > 8.6) return SOL + 0.72; if (x > 7.65) return SOL + 0.72 * (x - 7.65) / 0.95 + 0.03; return SOL + 0.063;
}
/** D'où l'on vient : le bout caché d'une rue, puis le parvis. */
const RUES = [[[-14, 25], [13.6, 25.2]], [[-14, -33], [13.4, -33]], [[30, 60], [30, 27], [16.2, 22]], [[74, -1.5], [50, -1], [17.5, -3]]];

export function creerFlux(fideles, places, { vu = () => false } = {}) {
  const lave = new Float64Array(BASSIN.places); let t = 0, office = null, tOffice = 0, phase = 'repos', sorties = 0;
  fideles.forEach((f, i) => {
    f.i = i; f.route = new Float32Array(PLACES); f.rn = f.rk = 0; f.pas = 0; f.rejoint = 0; f.t0 = 0; f.etat = ABSENT; f.visible = false; f.phase = bruit(i, 1) * 9; f.allure = 1.12 + bruit(i, 2) * 0.4; f.but = 0; f.bassin = -1; f.part = 0; f.jour = null; f.ax = f.angle; f.bord = (bruit(i, 4) - 0.5); f.suite = 0; f.debut = 0; f.pieds = false;
    f.nef = 0; f.q = 0; f.vx = f.vz = 0; f.presse = false; let d = 1e9; for (let k = 0; k < 15; k++) if (Math.abs(NEFS[k].cx - f.px) < d) { d = Math.abs(NEFS[k].cx - f.px); f.nef = k; }
    if (!f.femme && !f.dehors) while (NEFS[f.nef].cx < FEMMES.x1) f.nef++; // les hommes n'entrent jamais par le coin des femmes : ils longent leur rang par derrière
  });
  // Les places de la journée vont aux premiers rangs : ce sont des habitués. Les maîtres sont devant.
  { const libres = fideles.filter((f) => !f.imam && !f.femme && !f.enfant && !f.dehors && f.rang < 5 && f.habit !== 7 && f.habit !== 8); let k = 0; for (const p of places) { const f = libres[(k += p.maitre ? 3 : 5) % libres.length]; if (f.jour) continue; f.jour = p; } }

  const point = (f, x, z) => { if (f.rn * 2 + 2 > PLACES) return; f.route[f.rn * 2] = x; f.route[f.rn * 2 + 1] = z; f.rn++; };
  const large = (f, k) => f.bord * k;
  /** Du parvis au couloir de la nef : par la galerie (porte sud) ou par la cour. */
  function versNef(f, porte) {
    const n = NEFS[f.nef].cx + large(f, 0.7), z = PORTES[porte].z;
    if (porte === 0) { point(f, 7.2, z + large(f, 1.4)); if (n < 5) point(f, n + 1.2, -3.9 + large(f, 1.6)); } else { point(f, 7.2, z + large(f, 1.4)); if (n < 0) { point(f, 0.5, -10.6 + large(f, 2)); } point(f, n, -7.4 + large(f, 1.5)); }
    point(f, n, SALLE.z0 - 0.4);
  }
  /** Derrière un rang, en évitant les colonnes. */
  function derriere(z) { const a = z - 0.72; for (const l of LIGNES) if (Math.abs(a - l) < 0.4) return l - 0.5; return a; }
  function versPlace(f) { if (!f.dehors) { const z = derriere(f.pz); point(f, NEFS[f.nef].cx + large(f, 0.7), z); if (NEFS[f.nef].x0 > f.px) point(f, f.px, z); point(f, f.px + (phase === 'venue' ? f.trou : 0), f.pz - 0.66); } point(f, f.px + (phase === 'venue' ? f.trou : 0), f.pz); }
  function versCour(f, porte) { point(f, 7.2, PORTES[porte].z + large(f, 1.4)); point(f, f.px + 0.5, f.pz - 0.9); }
  const longueur = (f) => { let l = 0, x = f.x, z = f.z; for (let k = 0; k < f.rn; k++) { const a = f.route[2 * k], b = f.route[2 * k + 1]; l += Math.hypot(a - x, b - z); x = a; z = b; } return l; };

  /** Route d'arrivée depuis la rue `q`. */
  function routeArrivee(f, q) {
    const R = RUES[q], porte = f.dehors ? 1 : f.i % 2, z = PORTES[porte].z; f.x = R[0][0] + large(f, 3); f.z = R[0][1] + large(f, 2.4); f.rn = f.rk = 0;
    for (let k = 1; k < R.length; k++) point(f, R[k][0] + large(f, 2), R[k][1] + large(f, 1.6));
    point(f, 14.7 + large(f, 0.9), z + large(f, 1.6) + (R[0][1] > z ? 1.5 : -1.5) * (q < 3 ? 1 : 0)); point(f, 11, z + large(f, 1.3)); point(f, 8.8, z + large(f, 1.2));
    if (f.bassin >= 0) { point(f, 5.4, -10 + large(f, 2)); const a = (f.bassin / BASSIN.places) * Math.PI * 2, d = BASSIN.r + 2.1; point(f, BASSIN.x + Math.sin(a) * d, BASSIN.z + Math.cos(a) * d); f.suite = FILE; } else { f.suite = ATTEND; if (f.dehors) versCour(f, porte); else versNef(f, porte); versPlace(f); }
  }
  function routeDepart(f, dEtude = false) {
    const porte = f.i % 2, z = PORTES[porte].z, R = RUES[Math.floor(bruit(f.i, 7) * 4)]; f.rn = f.rk = 0; f.suite = ABSENT;
    if (!f.dehors) { const zm = dEtude ? milieu(f.jour.z) : derriere(f.pz); point(f, dEtude ? f.jour.x + 0.2 : f.px, dEtude ? zm : f.pz - 0.62); point(f, NEFS[f.nef].cx + large(f, 0.7), zm); point(f, NEFS[f.nef].cx + large(f, 0.7), SALLE.z0 - 0.6); if (porte === 0) point(f, 6.6, -3.9 + large(f, 1.6)); else { point(f, NEFS[f.nef].cx + large(f, 1), -7.4 + large(f, 1.5)); if (NEFS[f.nef].cx < 0) point(f, 0.5, -10.4 + large(f, 2)); point(f, 6.6, z + large(f, 1.4)); } } else { point(f, f.px, f.pz - 0.8); point(f, 6.6, z + large(f, 1.4)); }
    point(f, 8.8, z + large(f, 1.2)); point(f, 11, z + large(f, 1.3)); point(f, 14.8 + large(f, 0.9), z + large(f, 1.6)); for (let k = R.length - 1; k >= 0; k--) point(f, R[k][0] + large(f, 2), R[k][1] + large(f, 1.6));
  }
  /** Milieu de la travée la plus proche : on y passe d'une nef à l'autre sans heurter de colonne. */
  function milieu(z0) { let zm = 0, d = 1e9; for (let k = 0; k <= LIGNES.length; k++) { const z = (k ? LIGNES[k - 1] : SALLE.z0) + 1.7; if (Math.abs(z - z0) < d) { d = Math.abs(z - z0); zm = z; } } return zm; }
  /** Entre sa place du jour et son rang, par le milieu des travées. */
  function routeJour(f, aller) {
    const p = f.jour, n = NEFS[f.nef].cx + large(f, 0.7), zm = milieu(p.z);
    f.rn = f.rk = 0; if (aller) { point(f, p.x + 0.2, zm); point(f, n, zm); versPlace(f); f.suite = ATTEND; } else { point(f, f.px, f.pz - 0.66); if (NEFS[f.nef].x0 > f.px) point(f, f.px, derriere(f.pz)); point(f, n, derriere(f.pz)); point(f, n, zm); point(f, p.x, zm); point(f, p.x, p.z); f.suite = JOUR; }
  }

  const boucle = (nom, s) => { const B = BANDE[nom], n = B.nb - 1, u = (s * CADENCE) % (2 * n); return B.debut + (u < n ? u : 2 * n - u); };
  const tournant = (nom, s) => { const B = BANDE[nom]; return B.debut + ((s * CADENCE) % (B.nb - 1)); };
  /** Celui qui prie seul dans son coin : deux unités à son rythme, puis il reste assis un moment. Personne ne le dérange, lui n'interrompt pas. */
  const seul = { ordre: 3, retard: 0, elan: 0.85, pas: 0, rejoint: 0 }, prierSeul = (s) => { const u = s % TOUR_SEUL; seul.pas = 0; return u < SEUL.duree ? dessinOffice(SEUL, seul, u) : BANDE.asseoir.fin; };
  function asseoirJour(f) { const p = f.jour; f.x = p.x; f.z = p.z; f.y = SALLE.sol; f.angle = p.angle; f.etat = JOUR; f.visible = true; }
  /** Celui qui étudiait ou priait seul rejoint son rang avant que l'office commence : une fois les rangs formés, il passerait devant les autres. Trop loin, il presse le pas ; si personne ne regarde, il y est déjà. */
  function convier(f, delai, net) {
    const p = f.jour, u = (t + f.phase) % TOUR_SEUL; f.but = 1; f.t0 = t + 5 + bruit(f.i, 11) * 14;
    const attente = Math.max(f.t0 - t, p.geste === 'prier' && u < SEUL.duree ? SEUL.duree - u : 0), chemin = Math.abs(p.x - f.px) + Math.abs(p.z - f.pz) + 6, tard = attente + 5 + chemin / f.allure > delai - 14;
    if (tard && net) { installer(f); f.bassin = -1; f.etat = ATTEND; f.debut = t - 30; } else f.presse = tard;
  }
  function installer(f) { f.x = f.px + f.trou; f.z = f.pz; f.y = f.dehors ? SALLE.sol + 0.013 : SALLE.sol; f.angle = f.ax; f.visible = true; }

  function marcher(f, dt) {
    let r = f.allure * (f.presse ? 1.9 : 1) * dt; f.debut += r;
    while (f.rk < f.rn && r > 0) { const bx = f.route[2 * f.rk], bz = f.route[2 * f.rk + 1], dx = bx - f.x, dz = bz - f.z, l = Math.hypot(dx, dz); if (l > 1e-3) { const e = Math.atan2(dx, dz) - f.angle, k = Math.min(1, dt * 7); f.angle += Math.atan2(Math.sin(e), Math.cos(e)) * k; } if (l <= r) { f.x = bx; f.z = bz; r -= l; f.rk++; } else { f.x += dx / l * r; f.z += dz / l * r; r = 0; } }
    f.y = f.x > 7.6 ? solMosquee(f.x) : f.z > SALLE.z0 - 0.8 ? SALLE.sol : SOL + 0.063;
    const B = BANDE.marche; f.dessin = B.debut + ((f.debut / (CYCLE * 1.15 * f.taille)) % 1) * (B.nb - 1); f.pieds = f.z > SALLE.z0 - 1.6 && f.x < 8.6;
    return f.rk >= f.rn;
  }
  /** Se tourne vers son orientation de repos. */
  const orienter = (f, a, dt) => { const e = a - f.angle; f.angle += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 5); };

  /** Avant la prière, le petit s'écarte du rang ; son père se tourne, lui pose la main sur l'épaule, et le ramène à sa place. */
  function ramener(f, dt) {
    const p = f.remuant ? f : f.petit, u = t - Math.max(p.debut, p.pere.debut); if (u > 5.4) return false;
    if (f === p) {
      const doux = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, k = doux(u / 1.1) - doux((u - 2.9) / 1.6), B = BANDE.marche, bouge = (u < 1.1 || (u > 2.9 && u < 4.5)) ? 1 : 0;
      f.x = f.px - 0.06 * k; f.z = f.pz - 0.5 * k; orienter(f, u < 2.4 ? 2.3 * Math.min(1, u) : f.ax, dt); f.dessin = bouge ? B.debut + ((u * 0.9) % 1) * (B.nb - 1) : BANDE.incliner.debut; return true;
    }
    if (u < 0.8 || u > 4.9) return false; orienter(f, Math.atan2(p.x - f.x, p.z - f.z), dt * 0.8); const B = BANDE.ramener; f.dessin = B.debut + Math.min(1, (u - 0.8) / 4) * (B.nb - 1); return true;
  }

  function avancer(f, dt) {
    switch (f.etat) {
      case ABSENT:
        if (f.but === 1 && t >= f.t0) { let q = f.q; for (let k = 0; k < 4; k++, q = (q + 1) % 4) if (!vu(RUES[q][0][0], SOL, RUES[q][0][1])) { routeArrivee(f, q); f.etat = VIENT; f.visible = true; f.debut = f.phase; f.angle = Math.atan2(f.route[0] - f.x, f.route[1] - f.z); break; } }
        return;
      case VIENT: case PART:
        if (!marcher(f, dt)) return;
        if (f.suite === ABSENT) { f.etat = ABSENT; f.visible = false; f.but = 0; sorties++; } else if (f.suite === FILE) f.etat = FILE; else if (f.suite === JOUR) { f.etat = SE_LEVE; f.debut = t; f.suite = JOUR; } else { installerDebout(f); }
        return;
      case FILE: { // chacun attend son tour, debout derrière le tabouret
        const a = (f.bassin / BASSIN.places) * Math.PI * 2; orienter(f, a + Math.PI, dt); f.dessin = BANDE.incliner.debut;
        if (t >= lave[f.bassin]) { lave[f.bassin] = t + T_LAVER + 3; f.etat = LAVE; f.debut = t + 0.6; const d = BASSIN.r + 1.02; f.vx = BASSIN.x + Math.sin(a) * d; f.vz = BASSIN.z + Math.cos(a) * d; }
        return;
      }
      case LAVE: { const k = Math.min(1, dt * 4); f.x += (f.vx - f.x) * k; f.z += (f.vz - f.z) * k; const B = BANDE.laver, u = (t - f.debut) / T_LAVER; f.dessin = B.debut + Math.min(1, Math.max(0, u)) * (B.nb - 1);
        if (u >= 1) { f.rn = f.rk = 0; const n = NEFS[f.nef].cx; if (f.vx < BASSIN.x || n > BASSIN.x) point(f, BASSIN.x + (n > BASSIN.x ? 3.4 : -3.4), BASSIN.z + 1.5); else point(f, BASSIN.x + 1, BASSIN.z + 3.6); if (f.dehors) point(f, f.px + 0.5, f.pz - 0.9); else { point(f, n + large(f, 0.7), -7.4 + large(f, 1.5)); point(f, n + large(f, 0.7), SALLE.z0 - 0.4); } versPlace(f); f.suite = ATTEND; f.etat = VIENT; }
        return; }
      case ATTEND: orienter(f, f.ax, dt); if (f.redresse) { f.dessin = BANDE.tailleur.fin - Math.min(1, Math.max(0, (t - f.debut) / T_TAILLEUR)) * (BANDE.tailleur.nb - 1); return; } if (f.debut < 0) f.dessin = BANDE.incliner.debut; else { const u = (t - f.debut) / 3; f.dessin = u < 1 ? BANDE.lever.fin - u * (BANDE.lever.nb - 1) : u < 1.6 ? BANDE.tailleur.debut + ((u - 1) / 0.6) * (BANDE.tailleur.nb - 1) : boucle('ecouter', t * 0.7 + f.phase); } return;
      case SE_LEVE: { // du tailleur à debout, ou l'inverse quand on regagne sa place d'étude
        let u = t - f.debut; if (u < 0) return; const s = f.suite === JOUR; if (s) { orienter(f, f.jour.angle, dt); u = T_TAILLEUR + T_LEVER - u; if (u <= 0) { asseoirJour(f); return; } }
        f.dessin = u < T_TAILLEUR ? BANDE.tailleur.fin - (u / T_TAILLEUR) * (BANDE.tailleur.nb - 1) : BANDE.lever.debut + Math.min(1, (u - T_TAILLEUR) / T_LEVER) * (BANDE.lever.nb - 1);
        if (!s && u >= T_TAILLEUR + T_LEVER) { if (f.suite === DEBOUT) { f.etat = DEBOUT; f.debut = t; } else if (f.suite === VIENT) { routeJour(f, true); f.etat = VIENT; f.debut = f.phase; } else { routeDepart(f, f.but === 2); f.etat = PART; f.debut = f.phase; } }
        return;
      }
      case DEBOUT: if ((f.remuant && f.pere?.etat === DEBOUT) || (f.petit && f.petit.etat === DEBOUT)) { if (ramener(f, dt)) return; } orienter(f, f.ax, dt); { const d = f.px - f.x, k = Math.min(1, dt * 1.5); f.z += (f.pz - f.z) * k; if (t - f.debut < 0.6 + Math.abs(f.bord) * 1.6 && Math.abs(d) > 0.2) { f.dessin = BANDE.incliner.debut; return; } if (Math.abs(d) > 0.03) { f.x += Math.sign(d) * Math.min(Math.abs(d), dt * 0.3); const B = BANDE.marche; f.dessin = B.debut + ((t * 0.8 + f.phase) % 1) * (B.nb - 1); return; } } f.dessin = BANDE.incliner.debut; return;
      case OFFICE: f.dessin = dessinOffice(office, f, tOffice); if (f.assis) { const n = office.pas[f.pas].nom, but = n === 'incliner' ? 0.24 : n === 'descendre' || n === 'replonger' ? 0.48 : 0; f.pli += (but - f.pli) * Math.min(1, dt * 1.8); if (n !== 'saluer' && n !== 'rendre') f.dessin = BANDE.replonger.debut + f.pli * (BANDE.replonger.nb - 1); return; } if (f.remuant) orienter(f, f.ax + (office.pas[f.pas].debout || office.pas[f.pas].nom === 'redresser' ? 0.55 * Math.sin(t * 0.8) * Math.sin(t * 0.31) : 0), dt); return;
      case RESTE: { const u = t - f.debut; f.dessin = u < 0 ? BANDE.asseoir.fin : u < T_TAILLEUR ? BANDE.tailleur.debut + (u / T_TAILLEUR) * (BANDE.tailleur.nb - 1) : boucle('ecouter', t * 0.7 + f.phase); if (t > f.part) { f.etat = SE_LEVE; f.debut = t; f.suite = f.but === 3 ? PART : ABSENT; if (f.but === 3) { routeJour(f, false); f.etat = VIENT; f.debut = f.phase; } } return; }
      case JOUR: { const p = f.jour, s = t + f.phase; f.dessin = p.geste === 'prier' ? prierSeul(s) : p.geste === 'ecouter' ? boucle('ecouter', s * (p.maitre ? 1.1 : 0.6)) : p.geste === 'ecrire' ? tournant('ecrire', s) : boucle('dormir', s); if (p.geste === 'prier' && s % TOUR_SEUL < SEUL.duree) return; if (f.but === 1 && t >= f.t0) { f.suite = VIENT; f.etat = SE_LEVE; f.debut = p.geste === 'dormir' || p.geste === 'prier' ? t - T_TAILLEUR : t; } else if (f.but === 2 && t >= f.t0) { f.suite = ABSENT; f.etat = SE_LEVE; f.debut = t; } return; }
    }
  }
  /** Arrivé à sa place : on s'assied s'il reste du temps, sinon on suit l'office au prochain geste qui part debout. */
  function installerDebout(f) {
    if (phase === 'office') { f.x = f.px; f.z = f.pz; f.etat = OFFICE; f.pas = 0; f.rejoint = prochainDebout(office, tOffice); while (f.pas + 1 < office.pas.length && office.pas[f.pas + 1].a <= tOffice) f.pas++; } else if (phase === 'debout') f.etat = DEBOUT; else { f.etat = ATTEND; f.debut = bruit(f.i, 9) < 0.95 ? t : -1; }
  }

  return {
    fideles, get phase() { return phase; }, get office() { return office; }, get tOffice() { return tOffice; },
    get presents() { let n = 0; for (const f of fideles) if (f.etat && f.etat !== PART) n++; return n; },
    /**
     * Fait venir l'assemblée. `delai` : secondes avant l'office ; `rangs` : rangs d'hommes ; `cour` : rangs dehors ; `net` : personne ne regarde, tout ce qui devrait être là y est déjà.
     */
    appeler({ delai = 64, rangs = 9, cour = 0, net = false }) {
      phase = 'venue'; for (let i = 0; i < lave.length; i++) lave[i] = 0; let eau = 0; const fin = Math.max(1, rangs), dernier = cour ? 29 + cour : fin - 1;
      for (const f of fideles) {
        // Le dernier rang n'est jamais plein
        const bout = rangs < 11 && f.rang === rangs - 1 && (f.px > SALLE.axe + 13 || f.px < SALLE.axe - 11), la = f.dehors ? f.rang - 30 < cour : f.femme || f.imam || (f.rang < rangs && !bout); if (f.etat === JOUR) { convier(f, delai, net); continue; } if (!la || f.etat !== ABSENT) continue;
        // Les premiers rangs se remplissent d'abord ; quelques-uns arrivent en courant après le début
        const k = f.imam ? 0 : f.dehors ? 0.85 + 0.1 * bruit(f.i, 12) : f.femme ? 0.3 + 0.5 * bruit(f.i, 12) : Math.min(0.97, (f.rang + bruit(f.i, 12) * 1.3) / fin), tard = f.rang === dernier && bruit(f.i, 13) < 0.25; // jamais devant quelqu'un qui prie
        f.but = 1; f.presse = tard; f.bassin = !f.imam && !f.femme && k > 0.3 && k < 0.8 && eau < (delai < 90 ? BASSIN.places : 36) && bruit(f.i, 14) < 0.16 ? eau++ % BASSIN.places : -1;
        f.q = Math.floor(bruit(f.i, 6) * 4); routeArrivee(f, f.q); const duree = longueur(f) / f.allure / (tard ? 1.9 : 1) + (f.bassin >= 0 ? 14 * Math.ceil(eau / BASSIN.places) + 1.25 * Math.hypot(f.px - BASSIN.x, f.pz - BASSIN.z) / f.allure : 0), arrive = (net ? t - 34 + (delai + 24) * k : t + 72 + Math.max(10, delai - 78) * k) + (tard ? 16 + bruit(f.i, 15) * 10 : 0); f.t0 = arrive - duree;
        if (net && arrive < t) { installer(f); f.bassin = -1; f.etat = ATTEND; f.debut = t - 30; } else if (net && f.t0 < t) { f.etat = VIENT; f.visible = true; f.debut = f.phase; f.angle = 0; if (marcher(f, t - f.t0)) { if (f.suite === FILE) f.etat = FILE; else installerDebout(f); } } else f.t0 = Math.max(f.t0, t + (net ? 0 : bruit(f.i, 16) * 18)); // sous les yeux du joueur : ils viennent tous à pied, au fil du temps
      }
    },
    /** On se lève, on serre les rangs. */
    lever() { phase = 'debout'; for (const f of fideles) if (f.etat === ATTEND) { if (f.assis) { f.redresse = true; f.debut = t + bruit(f.i, 23) * 2; } else if (f.debut < 0 || t - f.debut < 5) { f.etat = DEBOUT; f.debut = t; } else { f.etat = SE_LEVE; f.suite = DEBOUT; f.debut = t + (f.imam || f.petit || f.remuant ? 0 : 0.3 + bruit(f.i, 17) * 2.4); } } },
    commencer(partition) { office = partition; tOffice = 0; phase = 'office'; for (const f of fideles) if (f.etat === DEBOUT || (f.etat === SE_LEVE && f.suite === DEBOUT) || f.etat === ATTEND) { f.etat = OFFICE; f.redresse = false; f.pli = 0; f.pas = 0; f.rejoint = 0; f.x = f.px; f.z = f.pz; f.angle = f.ax; } },
    /** Après le salut : les derniers rangs sortent d'abord, d'autres restent assis un moment. */
    rendre(heure) {
      phase = 'repos'; let max = 0; for (const f of fideles) if (f.etat === OFFICE && !f.dehors && !f.femme) max = Math.max(max, f.rang);
      for (const f of fideles) if (f.etat === OFFICE) {
        f.etat = RESTE; f.debut = t + 1 + bruit(f.i, 18) * 5; const couloir = Math.abs(f.px - NEFS[f.nef].cx) < 0.75, reste = !couloir && bruit(f.i, 19) < 0.3;
        f.but = f.jour && dansPlages(heure, f.jour.heures) ? 3 : 0; f.presse = false; f.part = t + 3 + (f.dehors ? 0 : f.femme ? 2 : (max - Math.min(max, f.rang)) * 2.1) + bruit(f.i, 20) * 7 + (f.imam ? 60 : reste ? 25 + bruit(f.i, 21) * 45 : 0);
      } else if (f.etat !== JOUR && f.etat !== PART && f.etat !== ABSENT) { f.x = f.px; f.z = f.pz; routeDepart(f); f.etat = PART; }
    },
    /** Personne ne regarde : la salle se vide ou se peuple d'un coup selon l'heure. */
    poser(heure) { phase = 'repos'; for (const f of fideles) { f.but = 0; if (f.jour && dansPlages(heure, f.jour.heures)) asseoirJour(f); else { f.etat = ABSENT; f.visible = false; } } },
    /** Entre deux prières, sous les yeux du joueur : chacun s'en va ou s'installe à son heure, à pied. */
    tenirJournee(heure) { if (phase !== 'repos') return; for (const f of fideles) { if (!f.jour) continue; const oui = dansPlages(heure, f.jour.heures); if (f.etat === JOUR && !oui && !f.but) { f.but = 2; f.t0 = t + bruit(f.i, 22) * 12; f.x = f.jour.x; } } },
    maj(dt) { t += dt; if (phase === 'office') tOffice += dt; for (let i = 0; i < fideles.length; i++) { const f = fideles[i]; if ((f.etat || f.but === 1) && !f.conduit) avancer(f, dt); } },
  };
}
/** Vrai si (x, z) est dans la mosquée ou assez près pour en voir l'intérieur. */
export const dansMosquee = (x, z) => x > EMPRISE.x0 && x < EMPRISE.x1 + 4.5 && z > EMPRISE.z0 && z < EMPRISE.z1;
export const presMosquee = (x, z, m = 22) => x > EMPRISE.x0 - m && x < EMPRISE.x1 + m * 2.4 && z > COUR.z0 - m && z < EMPRISE.z1 + m;
