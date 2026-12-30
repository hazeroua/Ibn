// Les étals dont le tenancier s'absente : son tabouret reste, et un linge couvre sa marchandise, une planche posée en travers.
// Dans le souk, tout le monde comprend : il revient. [P]
import { poserLieu } from '../../monde/decors/pose.js';
import { ABSENCES, SOL } from './vendeurs.js';

const PI = Math.PI, sol = () => SOL;

/** gens : les habitants ; R : les rues (R.vu dit si un point est sous les yeux du joueur). */
export function creerAbsences(ctx, gens, R) {
  const l = ABSENCES.map((v, i) => {
    const o = v.cote === 'O', x = o ? 27 : 33, z = 26 + v.rang * 4, a = o ? PI / 2 : -PI / 2, s = o ? -1 : 1, lieu = { x, z, a, sale: [0.15, 0, 0], ombre: true };
    const siege = poserLieu([{ ...lieu, nom: 'le tabouret de l’absent', objets: [['tabouret', s * -1.15, 0.42, { a: 0.3 + i }], ['babouches', s * -0.7, 0.36, { a: 0.4 - i }], ['cruche_haute', s * -1.55, 0.3, { t: 0.8 }]] }], { sol, graine: 61 + i });
    const signe = poserLieu([{ ...lieu, nom: 'le linge de l’absent', objets: [['tissu_jete', s * -0.1, -0.32, { y: 1.27, l: 2.2, p: 0.8, h: 0.07, couleur: i ? 0xb3a684 : 0xa8987a }], ['planche', s * -0.1, -0.42, { y: 1.24, l: 3.1, a: 0.02 }], ['planche', s * -0.1, -0.2, { y: 1.24, l: 2.9, a: -0.03 }]] }], { sol, graine: 71 + i });
    signe.visible = false; ctx.scene.add(siege, signe); return { g: gens.find((g) => g.modele === v.qui), siege, signe, x, z, neuf: true };
  });
  return {
    etals: l,
    /** Le linge ne se pose et ne s'enlève que hors de la vue du joueur. */
    maj() { for (const e of l) { const parti = !e.g || e.g.etat === 0; if (parti !== e.signe.visible && (e.neuf || !R.vu(e.x, SOL, e.z))) e.signe.visible = parti; e.neuf = false; } },
    /** L'heure a sauté : tout peut se remettre en ordre d'un coup. */
    sauter() { for (const e of l) e.neuf = true; },
    liberer() { for (const e of l) for (const o of [e.siege, e.signe]) { o.traverse((m) => m.geometry?.dispose()); o.removeFromParent(); } },
  };
}
