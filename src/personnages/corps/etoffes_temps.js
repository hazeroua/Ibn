// Ce que le temps et la route laissent sur les habits. Chaque personne a son eau et sa poussière : elle se mouille sous la pluie,
// reste mouillée sous l'abri où elle a couru, sèche lentement, et rapporte la poussière des chemins jusqu'à la ville.
// La ville dit elle-même où l'on voit le ciel (carte de lumière, monde/clarte.js) ; le nuanceur fait le reste (GLSL_TEMPS).
import { uMeteo } from '../../vivant/uniformes.js';
import { uClarte } from '../../coeur/brume.js';
import { adoucir } from './maths.js';

/** Part de ciel au-dessus d'un point du monde (0 à l'abri, 1 dehors), et : est-on dans la ville ? */
const lieu = { ciel: 1, ville: false };
function regarder(x, y, z) {
  const O = uClarte.uClOrigine.value, E = uClarte.uClEchelle.value, im = uClarte.uClCiel.value?.image; lieu.ciel = 1; lieu.ville = false;
  if (O.w < 0.5 || !im?.data) return lieu;
  const a = Math.floor((x - O.x) * E.x * im.width), b = Math.floor((y - O.y) * E.y * im.height), c = Math.floor((z - O.z) * E.z * im.depth); if (a < 0 || c < 0 || a >= im.width || c >= im.depth) return lieu;
  lieu.ville = true; if (b < 0 || b >= im.height) return lieu;
  const n = im.data.length / (im.width * im.height * im.depth), r = im.data[(((c * im.height) + b) * im.width + a) * n] / 255; lieu.ciel = adoucir(0.2, 0.55, r * r); return lieu;
}

/** Tient l'eau et la poussière d'une personne ; `sale` : ce que son métier y met déjà. */
export function creerTemps(sale = 1, hasard = 0.5) {
  let attente = 0, dehors = 1, ville = true, dernier = -1e9;
  const s = {
    eau: 0, poussiere: 0,
    maj(dt, matrice, vitesse, monte) {
      const t = performance.now(), u = uMeteo.uMeteo.value, m = matrice.elements; attente -= dt;
      const revient = t - dernier > 4000; dernier = t;
      if (attente < 0 || revient) { attente = 0.4 + 0.3 * hasard; const l = regarder(m[12], m[13] + 1.7, m[14]); dehors = l.ciel; ville = l.ville; }
      // On ne l'a pas vu depuis un moment : il a vécu ce qu'a vécu la rue
      if (revient) { s.eau = Math.max(s.eau * 0.5, u.x * dehors * (0.75 + 0.25 * hasard)); if (!ville) s.poussiere = Math.max(s.poussiere, (0.15 + 0.4 * hasard) * (1 - u.x)); }
      if (u.y > 0.03 && dehors > 0.02) s.eau += (Math.min(1, 0.5 + u.y) - s.eau) * (1 - Math.exp(-dt * dehors * (0.012 + 0.085 * u.y)));
      else s.eau *= Math.exp(-dt / (dehors > 0.5 ? 150 : 260));
      if (s.eau < 0.003) s.eau = 0;
      const sec = 1 - Math.min(1, u.x * 3), route = Math.min(vitesse, 6) * dt * sec;
      s.poussiere = Math.min(1, Math.max(0, s.poussiere + (1 - s.poussiere) * route * (ville ? 0.0002 : 0.0022) * (monte ? 0.6 : 1) * (0.7 + 0.3 * sale) - s.poussiere * dt * (s.eau * 0.02 + (ville ? 0.0016 : 0))));
    },
  };
  return s;
}

/** Dans le nuanceur des étoffes, après la teinture : vMesure.x eau, vMesure.y poussière ; bas_, n1, n2, n3 viennent de ETOFFE_FRAGMENT. */
export const GLSL_TEMPS = /* glsl */`
float eau_ = 0.0;
if (vMesure.y > 0.01) {
  float haut_ = mix(0.2, 0.9, vMesure.y), d_ = smoothstep(haut_, haut_ * 0.25, vMatP.y + 0.35 * (n1 - 0.5) + 0.18 * (n2 - 0.5)) + 0.35 * smoothstep(0.35, 0.9, vMatN.y) * (0.5 + n2);
  // Plus sombre que le sol, et l'étoffe garde sa couleur dessous : sinon l'ourlet se confond avec la terre et la robe semble transparente
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.215, 0.13) * (0.75 + 0.35 * n2) * 0.6 + diffuseColor.rgb * 0.4, clamp(d_, 0.0, 1.0) * 0.45 * sqrt(vMesure.y));
}
if (vMesure.x > 0.005) {
  // La pluie prend d'abord le dessus de la tête, les épaules et le dos ; l'ourlet boit la rue ; le reste vient par grandes taches
  float prise_ = 0.62 * smoothstep(0.1, 0.8, vMatN.y) + 0.55 * smoothstep(1.05, 1.42, vMatP.y) + 0.22 * smoothstep(0.2, -0.8, vMatN.z) + 0.62 * smoothstep(0.42, 0.1, vMatP.y);
  eau_ = smoothstep(0.0, 0.3, vMesure.x * 1.75 - 1.0 + min(prise_, 0.95) + 0.42 * (n1 - 0.5) + 0.2 * (n2 - 0.5));
  float boue_ = smoothstep(0.3, 0.02, vMatP.y + 0.22 * (n1 - 0.5) + 0.3 * (n3 - 0.5)) * vMesure.x;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.078, 0.045), 0.7 * boue_ + 0.55 * step(0.79, n3) * smoothstep(0.6, 0.15, vMatP.y) * vMesure.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.18)) * vec3(0.44, 0.43, 0.43), eau_);
}`;
