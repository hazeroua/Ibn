/**
 * Lumière du monde au fil des heures. Les couleurs sont écrites comme on les voit (sRGB) et rendues en linéaire.
 *   force : soleil ou lune · hemi : ciel · densite : brume par kilomètre · nappe : brume basse
 *   halo, exposant : lueur autour de l'astre · nuage, ombre : dessus et dessous des nuages
 * Rapport de force : au soleil, sept fois la lumière de l'ombre ; la lune, quarante fois moins que le soleil.
 */
const CLES = [
  { h: 0, zenith: 0x05080f, milieu: 0x0a0f1a, horizon: 0x131a27, soleil: 0x2c3a52, lumiere: 0xb4c8ee, force: 0.23, cielH: 0x7f97c4, solH: 0x46454c, hemi: 0.085, densite: 0.42, nappe: 0.05, halo: 0.5, exposant: 9, etoiles: 1, nuage: 0x1a2230, ombre: 0x080c14 },
  { h: 4.6, zenith: 0x080d1a, milieu: 0x121a2c, horizon: 0x2a3144, soleil: 0x4d4a5c, lumiere: 0xb4c8ee, force: 0.12, cielH: 0x7f97c4, solH: 0x46454c, hemi: 0.09, densite: 0.46, nappe: 0.12, halo: 0.5, exposant: 7, etoiles: 0.8, nuage: 0x232b3c, ombre: 0x0d1220 },
  { h: 5.6, zenith: 0x1f3052, milieu: 0x56678a, horizon: 0xb08c7c, soleil: 0xe08a58, lumiere: 0xff9a5c, force: 0.12, cielH: 0x8fa3cc, solH: 0x6b5a58, hemi: 0.32, densite: 0.50, nappe: 0.34, halo: 0.9, exposant: 5, etoiles: 0.1, nuage: 0xb48478, ombre: 0x4a5068 },
  { h: 6.6, zenith: 0x35608f, milieu: 0x86a0ba, horizon: 0xdcbb98, soleil: 0xffbe7c, lumiere: 0xffae6a, force: 4.0, cielH: 0x9db6dc, solH: 0x8a6c52, hemi: 0.74, densite: 0.46, nappe: 0.30, halo: 1.1, exposant: 5, etoiles: 0, nuage: 0xffdcb8, ombre: 0x8f90a4 },
  { h: 8.5, zenith: 0x2f6ba6, milieu: 0x7aa6c8, horizon: 0xcfd0c4, soleil: 0xffe4b8, lumiere: 0xffdcae, force: 6.2, cielH: 0xa4c0e6, solH: 0x9c7f5c, hemi: 0.98, densite: 0.30, nappe: 0.08, halo: 0.8, exposant: 5, etoiles: 0, nuage: 0xffffff, ombre: 0x9fabbd },
  { h: 12, zenith: 0x2865a6, milieu: 0x6a9dc8, horizon: 0xc2cfd2, soleil: 0xfff0d4, lumiere: 0xfff0da, force: 7.4, cielH: 0xacc6ea, solH: 0xa58862, hemi: 1.12, densite: 0.26, nappe: 0, halo: 0.6, exposant: 5, etoiles: 0, nuage: 0xffffff, ombre: 0xa6b2c2 },
  { h: 15, zenith: 0x2c68a4, milieu: 0x769fc2, horizon: 0xd2cdb8, soleil: 0xffe6b8, lumiere: 0xffe4b8, force: 6.8, cielH: 0xa4bfe4, solH: 0x9e8058, hemi: 1.0, densite: 0.28, nappe: 0, halo: 0.8, exposant: 5, etoiles: 0, nuage: 0xfffaf0, ombre: 0xa0a8b6 },
  { h: 16.6, zenith: 0x33618f, milieu: 0x8499a8, horizon: 0xdcc09a, soleil: 0xffc67c, lumiere: 0xffc584, force: 6.0, cielH: 0x94aed8, solH: 0x8c6c4c, hemi: 0.98, densite: 0.36, nappe: 0.03, halo: 1.15, exposant: 4.5, etoiles: 0, nuage: 0xffe6c4, ombre: 0x8c8e9e },
  { h: 17.4, zenith: 0x304f7c, milieu: 0x8c8a94, horizon: 0xdca878, soleil: 0xffa650, lumiere: 0xffa35a, force: 5.0, cielH: 0x949ec8, solH: 0x80604a, hemi: 0.98, densite: 0.42, nappe: 0.06, halo: 1.3, exposant: 4, etoiles: 0, nuage: 0xffc692, ombre: 0x6e6c82 },
  { h: 18.1, zenith: 0x21355e, milieu: 0x665f78, horizon: 0xc08060, soleil: 0xff8142, lumiere: 0xff8448, force: 1.8, cielH: 0x9c94bc, solH: 0x7a5a54, hemi: 1.0, densite: 0.42, nappe: 0.08, halo: 1.2, exposant: 4, etoiles: 0.03, nuage: 0xe08a64, ombre: 0x40425c },
  { h: 18.9, zenith: 0x101b36, milieu: 0x323a56, horizon: 0x6c545c, soleil: 0xa06050, lumiere: 0xc08a88, force: 0.05, cielH: 0x8a90c0, solH: 0x5c4c5a, hemi: 0.66, densite: 0.42, nappe: 0.08, halo: 0.85, exposant: 5, etoiles: 0.35, nuage: 0x6a4e5c, ombre: 0x1c2236 },
  { h: 19.5, zenith: 0x0b1326, milieu: 0x1f273e, horizon: 0x40394a, soleil: 0x685058, lumiere: 0xb4b4d4, force: 0.08, cielH: 0x7f94c4, solH: 0x4e4854, hemi: 0.38, densite: 0.42, nappe: 0.07, halo: 0.7, exposant: 6, etoiles: 0.7, nuage: 0x3c3648, ombre: 0x121828 },
  { h: 20.2, zenith: 0x060a13, milieu: 0x0c1220, horizon: 0x181f2e, soleil: 0x323e56, lumiere: 0xb4c8ee, force: 0.22, cielH: 0x7f97c4, solH: 0x46454c, hemi: 0.095, densite: 0.42, nappe: 0.05, halo: 0.55, exposant: 8, etoiles: 1, nuage: 0x1c2434, ombre: 0x090d16 },
];
CLES.push({ ...CLES[0], h: 24 });

const COULEURS = ['zenith', 'milieu', 'horizon', 'soleil', 'lumiere', 'cielH', 'solH', 'nuage', 'ombre'];
const NOMBRES = ['force', 'hemi', 'densite', 'nappe', 'halo', 'exposant', 'etoiles'];
const lineaire = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
for (const k of CLES) for (const n of COULEURS) { const c = k[n]; k[n] = [lineaire((c >> 16) / 255), lineaire(((c >> 8) & 255) / 255), lineaire((c & 255) / 255)]; }

/** Écrit dans `sortie` la palette interpolée à l'heure donnée (couleurs linéaires : {x, y, z}). */
export function palette(heure, sortie) {
  let i = 0;
  while (i < CLES.length - 2 && CLES[i + 1].h <= heure) i++;
  const a = CLES[i], b = CLES[i + 1], t = Math.max(0, Math.min(1, (heure - a.h) / (b.h - a.h)));
  for (const n of COULEURS) {
    const u = a[n], v = b[n], s = sortie[n];
    s.x = u[0] + (v[0] - u[0]) * t; s.y = u[1] + (v[1] - u[1]) * t; s.z = u[2] + (v[2] - u[2]) * t;
  }
  for (const n of NOMBRES) sortie[n] = a[n] + (b[n] - a[n]) * t;
  return sortie;
}

export function paletteVide(creerVecteur) {
  const s = {};
  for (const n of COULEURS) s[n] = creerVecteur();
  for (const n of NOMBRES) s[n] = 0;
  return s;
}
