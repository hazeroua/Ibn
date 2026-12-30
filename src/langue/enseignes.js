/**
 * L'arabe écrit sur la ville : enseignes au pinceau, marques de ballots, étiquettes de pots. Identique dans les deux langues.
 *
 *   const e = ctx.langue.enseigne('عطّار', 'peinte');
 *   -> { texture, rapport }   rapport = largeur / hauteur ; le fond est transparent : poser sur un plan, à deux millimètres du support
 *
 * Styles : peinte (chaux colorée sur un mur ou une planche), encre (calame sur toile à sac), etiquette (papier collé sur un pot),
 *          gravee (creusée dans le bois ou la pierre, avec son arête claire).
 * Règles : peu, jamais au sol, jamais de verset ni du nom de Dieu en décor, jamais de lettres isolées. Textes [P].
 */
import * as THREE from 'three';
import { hasard } from '../audio/dsp.js';

const STYLES = {
  peinte: { encre: '#5a2318', usure: 0.3, traits: 1.6, gras: true },
  encre: { encre: '#2a1a10', usure: 0.42, traits: 1.1, bave: 2.2 },
  etiquette: { encre: '#33200f', usure: 0.12, traits: 0.5, papier: '#cdb788', bave: 0.8 },
  gravee: { encre: '#1e130b', usure: 0.16, traits: 0.4, arete: 'rgba(255,232,190,.5)', gras: true },
};
const CORPS = 150, MARGE = 46, faites = new Map();
let police = null;
const chargerPolice = () => (police ??= Promise.all([document.fonts.load(`400 40px Amiri`, 'تونس'), document.fonts.load(`700 40px Amiri`, 'تونس')]).catch(() => {}));

function dessiner(c, texte, s, graine) {
  const g = c.getContext('2d'), al = hasard(graine), L = c.width, H = c.height;
  g.clearRect(0, 0, L, H); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${s.gras ? 700 : 400} ${CORPS}px Amiri`; g.lineJoin = 'round';
  if (s.papier) {
    // Un bout de papier déchiré à la main, un peu roussi aux bords
    g.beginPath(); const n = 26, bord = (t, k) => 9 + al() * 7 + k * 0 * t;
    for (let i = 0; i <= n; i++) g.lineTo(9 + ((L - 18) * i) / n, bord(i, 0)); for (let i = 0; i <= 8; i++) g.lineTo(L - bord(i, 1), 9 + ((H - 18) * i) / 8);
    for (let i = n; i >= 0; i--) g.lineTo(9 + ((L - 18) * i) / n, H - bord(i, 2)); for (let i = 8; i >= 0; i--) g.lineTo(bord(i, 3), 9 + ((H - 18) * i) / 8);
    g.closePath(); g.fillStyle = s.papier; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 40; i++) { const x = al() * L, y = al() * H, r = 20 + al() * 90, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(96,58,22,${0.05 + al() * 0.12})`); d.addColorStop(1, 'rgba(96,58,22,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.restore();
  }
  // Centré sur l'encre réelle : la chadda monte haut, les queues descendent bas
  const m = g.measureText(texte), haut = m.actualBoundingBoxAscent, bas = m.actualBoundingBoxDescent, k = Math.min(1, (H - 44) / (haut + bas), (L - 56) / m.width);
  g.save(); g.translate(L / 2, H / 2); g.rotate((al() - 0.5) * 0.05); g.scale(k, k); g.translate(0, (haut - bas) / 2);
  if (s.bave) { g.globalAlpha = 0.3; g.filter = `blur(${s.bave}px)`; g.fillStyle = s.encre; g.fillText(texte, 0, 0); g.filter = 'none'; g.globalAlpha = 1; }
  if (s.arete) { g.fillStyle = s.arete; g.fillText(texte, 2.4, 3); }
  g.fillStyle = g.strokeStyle = s.encre; g.lineWidth = s.traits; g.fillText(texte, 0, 0); g.strokeText(texte, 0, 0);
  g.restore();
  // Le temps : la peinture s'en va par plaques et par grains, dans le sens du pinceau
  g.globalCompositeOperation = s.papier ? 'source-atop' : 'destination-out';
  const effacer = (a) => (s.papier ? `rgba(205,183,136,${a})` : `rgba(0,0,0,${a})`);
  for (let i = 0; i < 2600 * s.usure; i++) { g.fillStyle = effacer(0.25 + al() * 0.75); const r = 0.6 + al() * al() * 5; g.beginPath(); g.ellipse(al() * L, al() * H, r * (1 + al()), r * 0.7, al() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 34 * s.usure; i++) { const x = al() * L, y = al() * H, r = 14 + al() * 46, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, effacer(0.75)); d.addColorStop(1, effacer(0)); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = effacer(0.3); for (let i = 0; i < 90 * s.usure; i++) { const x = al() * L, y = al() * H; g.lineWidth = 0.6 + al() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 20 - al() * 70, y + (al() - 0.5) * 7); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
}

/** @param {string} texte en arabe @param {'peinte'|'encre'|'etiquette'|'gravee'} style @param {{encre?: string}} o couleur, pour s'accorder au mur */
export function enseigne(texte, style = 'peinte', o = {}) {
  const cle = `${style}|${texte}|${o.encre ?? ''}`; if (faites.has(cle)) return faites.get(cle);
  const s = { ...(STYLES[style] ?? STYLES.peinte), ...o }; let graine = 7; for (const c of texte) graine = (graine * 31 + c.codePointAt(0)) % 99991;
  // Largeur d'avance fixée d'après les lettres : la police peut arriver plus tard sans changer le rapport
  const lettres = [...texte].filter((c) => /[\u0621-\u064a ]/.test(c)).length, c = document.createElement('canvas');
  c.width = Math.min(1024, Math.round(lettres * CORPS * 0.43 + 2 * MARGE + 40)); c.height = Math.round(CORPS * 1.5 + MARGE);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  const e = { texture, rapport: c.width / c.height, texte, pret: chargerPolice().then(() => { dessiner(c, texte, s, graine); texture.needsUpdate = true; return e; }) };
  faites.set(cle, e); return e;
}

/**
 * Où poser quoi : une proposition pour DÉCORS. `sens` : la traduction, pour relire. `h` : hauteur au-dessus du sol, en mètres ; `l` : largeur conseillée.
 * `role` : l'étal, l'atelier ou l'objet voisin. Une douzaine en tout : la ville murmure, elle ne crie pas.
 */
export const LIEUX = [
  { texte: 'عطّار', sens: 'marchand d’épices et de parfums', style: 'peinte', role: 'linteau de l’étal de Lalla Zohra', h: 2.3, l: 0.75 },
  { texte: 'فرن الحومة', sens: 'le four du quartier', style: 'peinte', role: 'mur à côté du four de la boulangère', h: 1.9, l: 1.1, encre: '#3a2a20' },
  { texte: 'ورّاق', sens: 'papetier, copiste et libraire', style: 'peinte', role: 'planche, près de la Zitouna', h: 2.2, l: 0.6, encre: '#24404e' },
  { texte: 'صرّاف', sens: 'changeur', style: 'gravee', role: 'devant du comptoir du changeur', h: 0.8, l: 0.5 },
  { texte: 'حمّام', sens: 'bain', style: 'peinte', role: 'au-dessus de la porte du hammam', h: 2.6, l: 0.9, encre: '#7a3022' },
  { texte: 'فندق الزيت', sens: 'le funduq de l’huile', style: 'peinte', role: 'entrée du funduq', h: 2.8, l: 1.4 },
  { texte: 'باب الجديد', sens: 'Bab Jedid (nom de la porte)', style: 'gravee', role: 'une pierre, sur le côté de la porte', h: 2.4, l: 1.0 },
  { texte: 'زيت الساحل', sens: 'huile du Sahel tunisien', style: 'encre', role: 'jarres ou outres d’huile', h: 0.6, l: 0.34 },
  { texte: 'قمح باجة', sens: 'blé de Béja', style: 'encre', role: 'sacs de blé du souk', h: 0.5, l: 0.4 },
  { texte: 'صوف', sens: 'laine', style: 'encre', role: 'ballots du port ou du funduq', h: 0.6, l: 0.36 },
  { texte: 'تمر الجريد', sens: 'dattes du Djérid', style: 'encre', role: 'charge d’un dromadaire de la caravane', h: 1.4, l: 0.42 },
  { texte: 'كمّون', sens: 'cumin', style: 'etiquette', role: 'pot d’épices', h: 1.1, l: 0.13 },
  { texte: 'قرفة', sens: 'cannelle', style: 'etiquette', role: 'pot d’épices', h: 1.1, l: 0.12 },
  { texte: 'زعفران', sens: 'safran', style: 'etiquette', role: 'le plus petit pot, derrière les autres', h: 1.3, l: 0.12 },
];
