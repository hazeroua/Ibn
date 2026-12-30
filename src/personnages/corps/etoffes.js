// Étoffes : de quoi chaque habit est fait. Une tenue peut choisir la sienne (t.robe.etoffe = 'lin', t.gilet.etoffe = 'soie'…) ;
// sinon le métier et la graine décident. Le tissage est calculé fil par fil (etoffes_fil.js), les plis sont sculptés (etoffes_plis.js).
import * as THREE from 'three';
import { COTE, NB_TISSAGES } from './etoffes_fil.js';
import { GLSL_TEMPS } from './etoffes_temps.js';

/** Pièces d'habit reconnues par la couture. Le batisseur note la pièce de chaque sommet ; + GALON : bord brodé. */
export const PIECE = { aucune: 0, robe: 1, manche: 2, gilet: 3, ceinture: 4, burnous: 5, foulard: 6, coiffe: 7, voile: 8, jambes: 9 }, GALON = 16;

// image de tissage, motif par mètre, relief, contraste | rugosité, duvet éclairé en lisière, reflet, force des plis fins
const TABLE = {
  laine: [0, 21, 0.8, 0.3, 0.92, 0.55, 0.3, 1.5], bouillie: [1, 13, 1, 0.42, 1, 0.8, 0.15, 1.1], lin: [2, 19, 0.8, 0.36, 0.86, 0.22, 0.4, 2], coton: [3, 24, 0.6, 0.24, 0.9, 0.3, 0.32, 1.7],
  soie: [4, 22, 0.45, 0.16, 0.42, 0.75, 1.5, 1.8], sac: [5, 14, 1.3, 0.6, 1, 0.25, 0.2, 1.4], feutre: [6, 14, 0.7, 0.3, 1, 0.7, 0.12, 0.6], drap: [7, 18, 0.95, 0.36, 0.96, 0.7, 0.22, 1.2],
};
export const ETOFFES = Object.freeze(Object.fromEntries(Object.keys(TABLE).map((n, i) => [n, i + 1])));
const NOMS = Object.keys(TABLE), A = [new THREE.Vector4()], B = [new THREE.Vector4()];
for (const n of NOMS) { const l = TABLE[n]; A.push(new THREE.Vector4(l[0], l[1], l[2], l[3])); B.push(new THREE.Vector4(l[4], l[5], l[6], l[7])); }

const T = new THREE.DataArrayTexture(new Uint8Array(4 * NB_TISSAGES).fill(128), 1, 1, NB_TISSAGES);
T.format = THREE.RGBAFormat; T.type = THREE.UnsignedByteType; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 4; T.needsUpdate = true;
/** Tenue quand les tissages sont là ; avant, l'étoffe est lisse. */
export const etoffesPretes = (async () => {
  const seul = async () => (await import('./etoffes_fil.js')).tisserTout();
  const image = typeof Worker === 'undefined' ? await seul() : await new Promise((ok) => {
    const secours = async () => ok(await seul());
    try { const fil = new Worker(new URL('./etoffes_fil.js', import.meta.url), { type: 'module' }); fil.onmessage = ({ data }) => { ok(data); fil.terminate(); }; fil.onerror = secours; } catch { secours(); }
  });
  T.dispose(); T.image = { data: image, width: COTE, height: COTE, depth: NB_TISSAGES }; T.needsUpdate = true;
})();

export const uniformesEtoffes = { tissages: { value: T }, etA: { value: A }, etB: { value: B } };

/** Ce que porte chaque métier : [robe, gilet, ceinture, burnous, coiffe], plusieurs choix séparés par des barres. */
const GARDE_ROBE = {
  etudiant: ['laine', 'drap', 'laine', 'drap', 'coton'], gamin: ['lin', 'laine', 'laine', 'laine', 'coton'], savant: ['laine', 'drap', 'soie', 'drap', 'coton'],
  marchand: ['laine|lin|coton|laine|drap', 'drap|laine|soie|feutre', 'soie|laine|laine', 'drap', 'coton|lin|coton'], porteur: ['sac|bouillie|lin|sac', 'bouillie', 'sac|laine', 'bouillie', 'coton|lin'],
  femme: ['coton|laine|lin|laine', 'laine', 'laine|soie', 'drap', 'lin|coton|laine|lin|soie'], nomade: ['bouillie|laine', 'drap', 'laine', 'drap|bouillie', 'coton'],
  soldat: ['lin|bouillie', 'drap', 'laine', 'drap', 'coton'], garde: ['drap', 'drap', 'laine', 'drap', 'coton'], vieux_rachid: ['bouillie', 'drap', 'laine', 'drap', 'coton'],
  tamerlan: ['soie', 'drap', 'soie', 'drap', 'feutre'], vieil_ibn: ['laine', 'drap', 'laine', 'drap', 'coton'],
};
const RANG = { robe: 0, manche: 0, gilet: 1, ceinture: 2, burnous: 3, foulard: 2, coiffe: 4, voile: 4, jambes: 0 };

/** Numéro d'étoffe d'une pièce de la tenue t. */
export function etoffeDe(t, piece) {
  const source = { robe: t.robe, manche: t.manches?.etoffe ? t.manches : t.robe, gilet: t.gilet, ceinture: t.ceinture, burnous: t.burnous, coiffe: t.coiffe, voile: t.coiffe }[piece];
  if (source?.etoffe && ETOFFES[source.etoffe]) return ETOFFES[source.etoffe];
  if (piece === 'coiffe' && (t.coiffe?.type === 'chechia' || t.coiffe?.type === 'bonnet')) return ETOFFES.feutre;
  if (piece === 'jambes') return ETOFFES.coton;
  const l = (GARDE_ROBE[t.nom] || GARDE_ROBE.marchand)[RANG[piece]].split('|');
  return ETOFFES[l[(Math.floor(t.graine) * 7 + RANG[piece] * 3) % l.length]];
}

/** Couleurs des bords brodés d'une pièce : jamais la couleur de la pièce elle-même. */
export function galonsDe(t, piece) {
  const l = { robe: [t.robe.couleur, t.robe.parement, t.robe.col], manche: [t.manches.couleur, t.manches.parement], gilet: [t.gilet?.couleur, t.gilet?.bord], burnous: [t.burnous?.couleur, t.burnous?.bord], voile: [t.coiffe?.couleur, t.coiffe?.accent] }[piece];
  return l ? new Set(l.slice(1).filter((x) => x && x !== l[0])) : null;
}

export const ETOFFE_SOMMET_PARS = /* glsl */`
attribute vec4 aTissu; varying vec2 vTissu; flat varying vec2 vEtoffe; flat varying vec2 vMesure; uniform vec4 uVent;`;
/** Le vent pousse ce qui pend, dans le repère du personnage ; une laine lourde ondule lentement. */
export const ETOFFE_SOMMET = /* glsl */`
vEtoffe = vec2(aTissu.x, aTissu.w); vTissu = aTissu.yz; vMesure = mes_.yz;
if (mes_.x > 0.0) { transformed += aAssisP * mes_.x; vColor.rgb *= 1.0 + mes_.x * (aAssisN.w < 0.0 ? 0.42 : 0.12) * aAssisN.w; } // assis : l'étoffe posée sur les jambes et le sol (etoffes_assis.js)
float libre_ = abs(aTissu.y) * (1.0 - 0.85 * mes_.x) * (1.0 - 0.55 * mes_.y); // trempée, l'étoffe pèse et colle
vec3 dehors_ = aTissu.y < 0.0 ? -objectNormal : objectNormal; // souplesse négative : une doublure, elle suit l'étoffe qu'elle double
if (aTissu.x > 0.5) transformed -= dehors_ * 0.007 * mes_.y * min(1.0, abs(aTissu.y) * 3.0);
if (libre_ > 0.004) {
  #ifdef USE_INSTANCING
    mat3 m_ = mat3(modelMatrix) * mat3(instanceMatrix); vec3 o_ = instanceMatrix[3].xyz;
  #else
    mat3 m_ = mat3(modelMatrix); vec3 o_ = modelMatrix[3].xyz;
  #endif
  float t_ = uVent.z, raf_ = 0.35 + 0.35 * sin(t_ * 0.9 - dot(o_.xz, uVent.xy) * 0.3) + 0.3 * sin(t_ * 2.3 + o_.x * 1.7), k_ = libre_ * min(uVent.w, 1.6);
  vec3 v_ = (vec3(uVent.x, 0.0, uVent.y) * m_); v_ /= max(length(v_), 1e-4);
  float onde_ = sin(t_ * 3.4 - position.y * 9.0 + position.x * 7.0 + o_.z) * 0.5 + 0.5 * sin(t_ * 5.3 - position.y * 15.0 - position.z * 11.0);
  transformed += (v_ * raf_ + dehors_ * (0.35 + 0.65 * onde_) * (0.25 + 0.5 * raf_)) * 0.035 * k_; // l'étoffe se gonfle plus qu'elle ne rentre : la peau ne perce pas
  // Grand vent : comme les toiles du souk, l'étoffe part du côté où il va ; du côté d'où il vient, elle se plaque
  float fort_ = max(min(uVent.w, 3.2) - 0.8, 0.0), sous_ = smoothstep(-0.5, 0.6, dot(dehors_, v_));
  transformed += (v_ * (0.6 + 0.4 * raf_) + vec3(0.0, 0.28, 0.0) * raf_) * 0.13 * fort_ * libre_ * (0.12 + 0.88 * sous_);
}`;

export const ETOFFE_PARS = /* glsl */`
uniform highp sampler2DArray tissages; uniform vec4 etA[${NOMS.length + 1}]; uniform vec4 etB[${NOMS.length + 1}];
varying vec2 vTissu; flat varying vec2 vEtoffe; flat varying vec2 vMesure;
float etReflet = 1.0;
float bruitE(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hacher(i), hacher(i + vec3(1, 0, 0)), f.x), mix(hacher(i + vec3(0, 1, 0)), hacher(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hacher(i + vec3(0, 0, 1)), hacher(i + vec3(1, 0, 1)), f.x), mix(hacher(i + vec3(0, 1, 1)), hacher(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/** Rayure tissée : 1 dans la bande, avec un bord fait de fils. s : mètres en travers de l'étoffe. */
float bandeT(float s, float a, float b) { float e = max(fwidth(s), 0.0004); return smoothstep(a - e, a + e, s) * (1.0 - smoothstep(b - e, b + e, s)); }`;

/** vEtoffe.x : étoffe + 16 si galon ; vEtoffe.y : motif de rayures (1 fines, 2 larges, 3 groupées) x 32768 + couleur sur 15 bits. */
export const ETOFFE_FRAGMENT = /* glsl */`
int et_ = int(mod(vEtoffe.x, 16.0) + 0.5);
if (et_ > 0) {
  vec4 ea = etA[et_], eb = etB[et_]; vec3 pas_ = fwidth(vMatP) * ea.y; float grain_ = 1.0 - smoothstep(0.0025, 0.009, max(pas_.x, max(pas_.y, pas_.z)) / ea.y), pres_ = 1.0 - smoothstep(0.012, 0.042, max(pas_.x, max(pas_.y, pas_.z))); // plus fin que l'écran : le tissage s'efface au lieu de scintiller
  float n1 = bruitE(vMatP * 7.0 + vTissu.y * 0.01), n2 = bruitE(vMatP * 23.0), loin_ = vViewPosition.z, n3 = loin_ < 15.0 ? mix(bruitE(vMatP * vec3(61.0, 9.0, 61.0)), 0.5, smoothstep(9.0, 15.0, loin_)) : 0.5;
  float numero_ = floor(vEtoffe.x / 64.0), cousu_ = step(31.5, mod(vEtoffe.x, 64.0)); bool galon_ = mod(vEtoffe.x, 32.0) > 15.5;
  // Rayures : elles suivent le fil de l'étoffe, pas la lumière
  float motif_ = floor(vEtoffe.y / 32768.0);
  if (motif_ > 0.5 && !galon_) {
    float s = vTissu.y + 0.0012 * (n2 - 0.5), r = 0.0;
    if (motif_ < 1.5) { float q = mod(s, 0.062); r = max(bandeT(q, 0.008, 0.0125), 0.7 * bandeT(q, 0.017, 0.0185)); }
    else if (motif_ < 2.5) { float q = mod(s, 0.118); r = max(bandeT(q, 0.012, 0.05), bandeT(q, 0.057, 0.0595)); }
    else { float q = mod(s, 0.17); r = max(max(bandeT(q, 0.02, 0.026), bandeT(q, 0.031, 0.045)), bandeT(q, 0.05, 0.056)); }
    float c_ = mod(vEtoffe.y, 32768.0); vec3 k = vec3(floor(c_ / 1024.0), mod(floor(c_ / 32.0), 32.0), mod(c_, 32.0)) / 31.0; k *= k;
    diffuseColor.rgb = mix(diffuseColor.rgb, k * (0.8 + 0.4 * n2) * matOmbre, r * 0.88);
  }
  // Ourlet effiloché des laines pauvres : la trame a lâché par endroits, des fils pendent
  if (motif_ < 0.5 && vEtoffe.y > 0.5 && (et_ < 3 || et_ == 6 || et_ == 8)) {
    float h_ = vMatP.y - vEtoffe.y * 0.001 + 0.004, a_ = atan(vMatP.x, vMatP.z), use_ = smoothstep(0.42, 0.75, bruitE(vec3(a_ * 2.6, vEtoffe.y * 0.37, 3.0)));
    float fils_ = 0.62 * bruitE(vec3(a_ * 95.0, vMatP.y * 14.0, 7.0)) + 0.38 * bruitE(vec3(a_ * 260.0, vMatP.y * 40.0, 11.0)), haut_ = (0.003 + 0.026 * use_) * (0.35 + 0.65 * n2) * (1.0 - 0.75 * smoothstep(0.005, 0.016, min(fwidth(a_), 0.02)));
    if (h_ < haut_ * (0.3 + 0.9 * fils_) && fils_ > 0.36) discard;
    diffuseColor.rgb *= 1.0 + (0.16 * fils_ - 0.2 * step(0.55, n3)) * smoothstep(0.05, 0.0, h_) * (0.4 + 0.6 * use_);
  }
  // Teinture à la cuve : jamais égale ; le fil lui-même a des nuances
  diffuseColor.rgb *= 0.92 + 0.09 * n1 + 0.07 * n2 + 0.2 * (n3 - 0.5);
  // Fil inégal : la trame grossit et s'amincit, cela se voit encore à quelques mètres quand chaque fil ne se voit plus
  if (grain_ > 0.0) diffuseColor.rgb *= 1.0 + (0.55 * bruitE(vMatP * vec3(17.0, 210.0, 17.0)) + 0.45 * bruitE(vMatP * vec3(190.0, 12.0, 190.0)) - 0.5) * (0.12 + 0.55 * ea.w) * grain_;
  if (cousu_ > 0.5) {
    // Couture de côté : un sillon et ses points
    float l_ = max(fwidth(vMatP.z), 0.0006), sil_ = (1.0 - smoothstep(0.0011, 0.0011 + 1.6 * l_, abs(vMatP.z + 0.012))) * min(1.0, 0.0022 / l_);
    diffuseColor.rgb *= 1.0 - 0.42 * sil_ * (0.7 + 0.3 * step(0.4, fract(vMatP.y * 150.0)));
    if (numero_ > 0.5) {
      // Pièce rapportée : un carré d'une autre étoffe, cousu à gros points, jamais bien droit
      vec3 lieu_ = numero_ < 1.5 ? vec3(0.085, 0.47, 1.0) : numero_ < 2.5 ? vec3(-0.07, 1.2, -1.0) : vec3(-0.1, 0.62, 1.0);
      vec2 q_ = vMatP.xy - lieu_.xy; q_ = vec2(q_.x + 0.13 * q_.y, q_.y - 0.1 * q_.x) + 0.004 * (vec2(n2, n1) - 0.5);
      float b_ = length(max(abs(q_) - vec2(0.026, 0.036), 0.0)) - 0.011 + 0.0022 * (n3 - 0.5), f_ = max(fwidth(b_), 0.0005), dans_ = (1.0 - smoothstep(-f_, f_, b_)) * step(0.0, vMatP.z * lieu_.z);
      float long_ = abs(q_.x) - 0.036 > abs(q_.y) - 0.047 ? q_.y : q_.x, point_ = (1.0 - smoothstep(0.0012, 0.0012 + 2.0 * f_, abs(b_ + 0.004))) * smoothstep(0.3, 0.5, fract(long_ * 88.0 + 2.6 * n2)) * step(0.22, n3); // points irréguliers, quelques-uns ont lâché
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.66, 0.62) + vec3(0.02, 0.014, 0.008), dans_ * 0.85);
      diffuseColor.rgb *= 1.0 - point_ * dans_ * 0.4 * (1.0 - smoothstep(0.0012, 0.0032, f_)); diffuseColor.rgb *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.003 + f_, abs(b_))) * step(0.0, vMatP.z * lieu_.z);
    }
  }
  // Poussière du chemin qui remonte de l'ourlet, éclaboussures, sueur au col et sous les bras, crasse aux poignets
  diffuseColor.rgb *= mix(1.0, 1.0 / matOmbre, 0.65); // les grandes taches des murs n'ont rien à faire sur un habit
  float bas_ = smoothstep(0.34, 0.03, vMatP.y + 0.3 * (n1 - 0.5) + 0.2 * (n2 - 0.5) + 0.12 * (n3 - 0.5));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.235, 0.165, 0.098) * (0.25 + 0.75 * clamp(2.2 * dot(diffuseColor.rgb, vec3(0.34, 0.5, 0.16)) + 0.12, 0.0, 1.0)), 0.2 * bas_);
  diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.66, 0.8, n2) * smoothstep(0.34, 0.1, vMatP.y);
  float col_ = smoothstep(0.075, 0.0, abs(vMatP.y - 1.452)) * smoothstep(0.15, 0.09, length(vMatP.xz));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.6, 0.5), clamp(col_ * (0.6 + 0.6 * n1), 0.0, 1.0) * 0.8);
  // Taches et zones passées : rares, grandes, douces
  if (loin_ < 26.0) { float vus_ = 1.0 - smoothstep(18.0, 26.0, loin_), usure_ = bruitE(vMatP * 4.1 + 9.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.34, 0.5, 0.16))) * vec3(1.16, 1.08, 0.94), 0.2 * vus_ * smoothstep(0.55, 0.85, usure_));
  float tache_ = smoothstep(0.7, 0.76, bruitE(vMatP * 6.3 + 21.0) + 0.06 * n2); diffuseColor.rgb *= 1.0 - 0.13 * vus_ * tache_; }
  ${GLSL_TEMPS}
  if (pres_ > 0.0) {
    // Le tissage, lu sur les deux faces dominantes au repos : il ne glisse pas quand le corps bouge
    vec3 p_ = vMatP * ea.y, dx_ = dFdx(p_), dy_ = dFdy(p_), an_ = abs(vMatN); float c_ = ea.x;
    vec3 w_ = pow(an_, vec3(6.0)); w_ /= w_.x + w_.y + w_.z; vec4 t_ = vec4(0.0); vec3 d_ = vec3(0.0);
    if (w_.x > 0.06) { vec4 r_ = textureGrad(tissages, vec3(p_.zy, c_), dx_.zy, dy_.zy); t_ += r_ * w_.x; d_.zy += (r_.xy * 2.0 - 1.0) * w_.x; }
    if (w_.y > 0.06) { vec4 r_ = textureGrad(tissages, vec3(p_.xz, c_), dx_.xz, dy_.xz); t_ += r_ * w_.y; d_.xz += (r_.xy * 2.0 - 1.0) * w_.y; }
    if (w_.z > 0.06) { vec4 r_ = textureGrad(tissages, vec3(p_.xy, c_), dx_.xy, dy_.xy); t_ += r_ * w_.z; d_.xy += (r_.xy * 2.0 - 1.0) * w_.z; }
    normal = normalize(normal + vMatAxes * d_ * inversesqrt(max(dot(vMatAxes[0], vMatAxes[0]), 1e-8)) * ea.z * pres_);
    diffuseColor.rgb *= mix(1.0, (0.62 + 0.62 * t_.b) * (0.86 + 0.28 * t_.a), ea.w * 1.6 * pres_);
    // Galon : petite broderie de fil, usée par endroits
    if (galon_) {
      vec2 g_ = vec2(vTissu.y, vMatP.y) / 0.0092; vec2 f_ = abs(fract(g_) - 0.5); float l_ = f_.x + f_.y, e_ = max(fwidth(l_), 0.02) * 1.2;
      float fil_ = max(1.0 - smoothstep(0.06, 0.06 + e_, abs(l_ - 0.36)), 1.0 - smoothstep(0.1, 0.1 + e_, l_)) * smoothstep(0.2, 0.5, n2 + 0.18);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(0.1, 0.07, 0.03), fil_ * 0.38 * pres_ * pres_ * (0.75 + 0.5 * t_.b));
    }
  }
  float noir_ = smoothstep(0.075, 0.02, dot(diffuseColor.rgb, vec3(0.34, 0.5, 0.16)));
  if (noir_ > 0.0) { float biais_ = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.15 + vec3(0.012, 0.0105, 0.0095) * (0.35 + 0.75 * n1) + vec3(0.044, 0.04, 0.037) * biais_ * biais_, noir_ * (1.0 - 0.6 * eau_)); }
  matTeinte = diffuseColor.rgb; matLustre = eb.y * (1.0 - 0.85 * eau_); roughnessFactor = mix(clamp(eb.x + 0.12 * (n2 - 0.5), 0.25, 1.0), 0.46, 0.85 * eau_); etReflet = mix(eb.z, 1.15, eau_);
}`;
/** Après le calcul du matériau : la soie accroche la lumière, le feutre l'avale. */
export const ETOFFE_REFLET = /* glsl */`if (etReflet != 1.0) { material.specularF90 *= min(etReflet, 1.0); material.specularColor *= etReflet; material.specularColorBlended *= etReflet; }`;
