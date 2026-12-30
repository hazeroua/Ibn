/**
 * Vieillissement des murs et du mobilier de la ville : ce que le temps ajoute aux matières de matieres.js.
 * Actif avec l'option `bati` de habiller(). Repère de l'objet : y = 0 au pied des murs.
 *
 *   murs (couleur de sommet, alpha = 1) : grandes nuances, coulures sous la pluie, terre et humidité au pied, enduit de
 *   chaux écaillé qui laisse voir le moellon et la terre du mur ;
 *   bois peint : peinture passée qui montre le bois ;
 *   zellige : étoiles à huit branches et croix de 15 cm, émail irrégulier, carreaux tombés, joints salis.
 */
export const BATI_PARS = /* glsl */`
float batiRug = 0.0, batiEau = 0.0;
/** a : valeur lue autour de 0,5 ; k : contraste. */
float batiN(float a, float k) { return clamp((a - 0.5) * k + 0.5, 0.0, 1.0); }
void vieillir(inout vec3 teinte) {
  vec3 P = vMatP, an = abs(vMatN); bool surX = an.x > an.z; float mur = step(0.5, vColor.a), couche = vMatA.x;
  vec2 q = vec2(surX ? P.z : P.x, P.y), hq = an.y > 0.75 ? P.xz : q; float debout = 1.0 - smoothstep(0.45, 0.8, an.y);
  vec2 dx = dFdx(hq), dy = dFdy(hq);
  float grand = batiN(textureGrad(matReliefs, vec3(hq * 0.043, 13.0), dx * 0.043, dy * 0.043).a, 3.4);
  float moyen = batiN(textureGrad(matReliefs, vec3(hq * 0.23 + 0.37, 11.0), dx * 0.23, dy * 0.23).a, 2.6);
  float loin = smoothstep(26.0, 70.0, vViewPosition.z);
  if (mur > 0.5) {
    teinte *= mix(vec3(0.80, 0.78, 0.76), vec3(1.16, 1.15, 1.12), grand * 0.7 + moyen * 0.3);
    float h = P.y;
    // Enduit écaillé : par plaques, plus souvent au pied et aux angles usés
    if (couche < 1.5 && debout > 0.3) {
      float fin = textureGrad(matReliefs, vec3(q * 0.9 + 0.11, 11.0), dx * 0.9, dy * 0.9).a;
      float m = grand * 0.52 + moyen * 0.36 + (fin - 0.5) * 0.9 + 0.17 * exp(-h * 0.75) + 0.015, plaque = smoothstep(0.615, 0.640, m);
      float bord = smoothstep(0.575, 0.618, m) * (1.0 - plaque);
      teinte *= 1.0 + 0.10 * bord; // lèvre soulevée, plus claire
      if (plaque > 0.0) {
        vec2 u = q / 2.3 + 0.19; vec3 c = textureGrad(matCouleurs, vec3(u, 2.0), dx / 2.3, dy / 2.3).rgb; vec4 r = textureGrad(matReliefs, vec3(u, 2.0), dx / 2.3, dy / 2.3);
        c = c * c * 4.0; float profond = smoothstep(0.640, 0.70, m);
        vec3 dessous = vec3(0.36, 0.265, 0.185) * mix(vec3(1.0), c, 0.45 + 0.55 * profond) * mix(0.62, 1.0, smoothstep(0.0, 0.5, profond + 0.15));
        teinte = mix(teinte, dessous, plaque);
        vec3 d = vec3(0.0); d[surX ? 2 : 0] = r.x * 2.0 - 1.0; d.y = r.y * 2.0 - 1.0;
        matDelta = mix(matDelta, vMatAxes * d * 1.1, plaque); batiRug = plaque * 0.2;
      }
    }
    // Pisé : banchées d'une coudée et demie, lits de cailloux, érosion entre deux coffrages
    if (couche > 12.5 && couche < 13.5 && debout > 0.3) {
      float l = h / 0.86 + (moyen - 0.5) * 0.10 + (grand - 0.5) * 0.12, i = floor(l), f = l - i, tirage = fract(sin(i * 91.7) * 437.5);
      teinte *= 0.95 + 0.10 * tirage; teinte *= 1.0 - 0.30 * (1.0 - smoothstep(0.0, 0.05, min(f, 1.0 - f))) * smoothstep(0.42, 0.75, moyen * 0.6 + grand * 0.4);
      vec2 u = q / 1.9; vec3 c = textureGrad(matCouleurs, vec3(u, 2.0), dx / 1.9, dy / 1.9).rgb; float use = smoothstep(0.50, 0.66, grand * 0.6 + moyen * 0.4 + 0.16 * exp(-h * 0.5));
      teinte *= mix(vec3(1.0), clamp(c * c * 4.0, 0.35, 1.7), use * 0.7);
    }
    if (couche < 1.5) teinte *= mix(vec3(1.0), vec3(0.80, 0.735, 0.65), (1.0 - smoothstep(0.9, 1.9, h + moyen * 0.5)) * (0.35 + 0.5 * grand) * debout); // hauteur d'épaule : frottée, grasse
    // Coulures : la pluie entraîne la poussière des toits
    float filet = batiN(textureGrad(matReliefs, vec3(q.x * 0.47, q.y * 0.028 + 0.2, 11.0), vec2(dx.x * 0.47, dx.y * 0.028), vec2(dy.x * 0.47, dy.y * 0.028)).a, 3.0);
    teinte *= 1.0 - debout * 0.34 * smoothstep(0.56, 0.86, filet) * smoothstep(0.35, 0.75, grand + 0.2);
    // Pied du mur : éclaboussures de terre, puis une ligne d'humidité irrégulière
    float boue = exp(-h * 2.3) * (0.55 + 0.9 * moyen), humide = 1.0 - smoothstep(0.35 + grand * 0.9, 0.75 + grand * 1.1, h);
    teinte = mix(teinte, vec3(0.255, 0.185, 0.125) * (0.7 + 0.6 * moyen), clamp(boue, 0.0, 0.88) * debout);
    teinte *= 1.0 - 0.24 * humide * debout;
    if (an.y > 0.75) teinte = mix(teinte, vec3(0.30, 0.235, 0.17), 0.35 * moyen * step(0.0, vMatN.y)); // poussière posée sur les dessus
  } else {
    if (abs(vMatC.y - 0.95) < 0.02) {
      vec2 c = hq / 0.15, i = floor(c), f = c - i - 0.5; float w = max(length(dx), length(dy)) / 0.15, h = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5), h2 = fract(h * 91.7);
      float et = min(max(abs(f.x), abs(f.y)) - 0.325, (abs(f.x) + abs(f.y)) * 0.7071 - 0.325), a = max(w * 0.7, 0.008);
      vec3 creme = vec3(0.46, 0.395, 0.29), etoile = h < 0.6 ? teinte : h < 0.82 ? vec3(0.30, 0.165, 0.065) : vec3(0.045, 0.05, 0.055);
      vec3 carreau = mix(etoile * (0.7 + 0.6 * h2), creme * (0.80 + 0.3 * h2), smoothstep(-a, a, et));
      float joint = 1.0 - smoothstep(0.014, 0.014 + a * 2.0, abs(et)), manque = smoothstep(0.60, 0.64, moyen * 0.62 + (h2 - 0.5) * 0.42 + grand * 0.22);
      vec3 mortier = vec3(0.27, 0.215, 0.155) * (0.7 + 0.6 * moyen);
      carreau = mix(carreau, mortier, max(joint * 0.75, manque)); batiRug = max(joint, manque) * 0.5;
      vec3 flou = mix(teinte * 0.6 + vec3(0.03, 0.02, 0.01), creme, 0.45);
      teinte = mix(carreau, flou, smoothstep(0.25, 0.8, w));
      teinte *= 0.86 + 0.2 * grand;
    }
    if (couche > 7.5 && couche < 8.5) { // bois : la peinture passe et s'écaille
      float usure = smoothstep(0.50, 0.66, moyen * 0.6 + matR_.a * 0.4);
      teinte = mix(teinte, vec3(0.23, 0.17, 0.115) * (0.5 + matC_.g), usure * 0.7);
    }
    teinte *= mix(0.86, 1.08, moyen);
    teinte = mix(teinte, vec3(0.255, 0.185, 0.125), 0.42 * exp(-max(P.y, 0.0) * 6.0) * (0.4 + moyen) * debout);
  }
}`;
