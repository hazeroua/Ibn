/** Nuanceur du sol de la campagne (voir sol.js). */
import { GLSL_COUCHES } from './matieres.js';

export const SOL_PARS = /* glsl */`
uniform sampler2D uBruit; uniform sampler2D uRelief; uniform sampler2D uUsage; uniform sampler2D uTrace;
varying vec3 vSolCouleur; varying vec4 vMatiere; varying vec3 vMonde; varying vec3 vNMonde;
vec3 gNormale = vec3(0.0, 1.0, 0.0), gDetail = vec3(0.0);
${GLSL_COUCHES}`;

export const SOL_COULEUR = /* glsl */`
vec2 p = vMonde.xz, pdx = dFdx(p), pdy = dFdy(p);
float loin = length(vViewPosition);
vec4 b1 = texture2D(uBruit, p * 0.0061);
vec4 b2 = texture2D(uBruit, p.yx * 0.037 + 0.31 + (b1.rg - 0.5) * 0.9); // déformé : aucune répétition visible
vec4 b3 = texture2D(uBruit, p * 0.21 + (b2.rg - 0.5) * 0.7);
float dune = vMatiere.y, sel = vMatiere.z;
// Relief par pixel dans le monde jouable, par sommet au-delà, avec un fondu au raccord
float bordM = max(abs(p.x), abs(p.y)), dedans = 1.0 - smoothstep(1930.0, 1992.0, bordM);
vec2 uvM = (p + 2000.0) / 4000.0 * (1024.0 / 1025.0) + 0.5 / 1025.0; vec4 rel = texture2D(uRelief, uvM);
gNormale = normalize(mix(normalize(vNMonde), vec3(rel.x, sqrt(max(0.0, 1.0 - dot(rel.xy, rel.xy))), rel.y), dedans));
vec3 sol = vSolCouleur; float nu = 1.0 - max(dune, sel);

// Terre craquelée et cailloutis se partagent le sol ; les mêmes photos, bien plus grandes, tiennent le lointain
float proche = 1.0 - smoothstep(70.0, 220.0, loin);
Couche terre = Couche(vec3(1.0), 1.0, vec2(0.0), 0.8), gravier = terre;
if (proche > 0.0) { terre = lireCouche(p, 13.0, 2.7, pdx, pdy); gravier = lireCouche(p.yx + 5.1, 11.0, 2.1, pdx.yx, pdy.yx); }
Couche large = lireCouche(p + (b1.rg - 0.5) * 6.0, 11.0, 17.0, pdx, pdy);
float g = smoothstep(0.38, 0.62, b2.r * 0.55 + b1.g * 0.3 + (gravier.c.g - 0.8) * 0.12 + 0.03);
vec3 grain = mix(mix(vec3(1.0), terre.c, 1.3), mix(vec3(1.0), gravier.c, 1.2), g);
sol *= mix(vec3(1.0), grain, proche * nu) * mix(vec3(1.0), large.c, 0.42 * nu);
vec2 dn = mix(terre.n, gravier.n * 1.15, g) * proche * nu;
// Herbe sèche rase : elle se couche dans les creux et se mêle à la terre sans contour
float herbe = smoothstep(0.42, 0.72, b2.g * 0.6 + b3.r * 0.25 + b1.r * 0.25) * nu * (1.0 - smoothstep(0.25, 0.6, length(gNormale.xz)));
sol = mix(sol, sol * vec3(0.97, 1.0, 0.84) * (0.72 + 0.5 * b3.g), herbe * 0.75);
sol *= 0.86 + 0.28 * b1.r;

// ── Terroir : ce que les gens ont fait de la terre. Les limites sont mangées par un bruit fin.
vec2 flou = (b3.rg - 0.5) * 0.0011 + (b2.rg - 0.5) * 0.0009;
vec4 us = texture2D(uUsage, uvM + flou) * dedans, tr = texture2D(uTrace, uvM + flou * 0.35);
us = smoothstep(0.12, 0.62, us + (b3.g - 0.5) * 0.35) * step(0.02, us);
float mieux = 1.0 - smoothstep(28.0, 85.0, loin);
if (us.x + us.y + us.z > 0.01) {
  float an = texelFetch(uTrace, ivec2(uvM * 1025.0), 0).r * 3.14159265; vec2 sens = vec2(cos(an), sin(an)); // le long du sillon
  float u = dot(p, vec2(-sens.y, sens.x)) + (b2.r - 0.5) * 1.1 + (b1.r - 0.5) * 3.0, long_ = dot(p, sens);
  float w = fwidth(u);
  // Chaume : paille coupée en rangs, terre claire entre eux, bandes laissées par chaque moissonneur
  float rang = u / 0.62, bande = 0.5 + 0.5 * sin(u * 0.9 + b1.g * 4.0), r1 = 0.5 + 0.5 * cos(rang * 6.2832), net = 1.0 - smoothstep(0.12, 0.5, w / 0.62);
  float brin = texture2D(uBruit, vec2(u * 0.9, long_ * 0.13)).a;
  vec3 paille = mix(vec3(0.345, 0.255, 0.145), vec3(0.62, 0.475, 0.245), clamp(mix(0.55, r1, net * 0.75) * (0.55 + 0.7 * brin) + (bande - 0.5) * 0.35, 0.0, 1.0));
  sol = mix(sol, paille * mix(vec3(1.0), terre.c, 0.45 * proche), us.x * 0.92);
  // Labour à l'araire : sillons irréguliers, crête sèche et claire, fond humide, mottes
  float s = u / 0.78 + (b3.r - 0.5) * 0.35, cr = 0.5 + 0.5 * cos(s * 6.2832), net2 = 1.0 - smoothstep(0.12, 0.5, w / 0.78);
  vec3 lab = mix(vec3(0.165, 0.108, 0.070), vec3(0.355, 0.245, 0.160), mix(0.5, cr, net2) * 0.75 + 0.3 * b3.b) * mix(vec3(1.0), gravier.c, 0.7 * proche) * (0.85 + 0.3 * b2.g);
  sol = mix(sol, lab, us.y * 0.92);
  // Jardin : planches de terre noire bordées de rigoles où l'eau brille
  float pl = (dot(p, vec2(-sens.y, sens.x)) + (b3.r - 0.5) * 0.25) / 3.2, f = abs(fract(pl) - 0.5) * 3.2, rig = 1.0 - smoothstep(0.10, 0.26 + w, f), talus = smoothstep(0.14, 0.34, f) * (1.0 - smoothstep(0.42, 0.7, f)), pair = step(0.5, fract(pl * 0.5));
  vec3 jar = mix(vec3(0.135, 0.095, 0.062), vec3(0.20, 0.19, 0.085), smoothstep(0.35, 0.7, b2.g * 0.6 + b3.g * 0.4)) * mix(vec3(1.0), terre.c, 0.8 * proche) * (1.0 + 0.45 * talus);
  jar = mix(jar, mix(vec3(0.075, 0.062, 0.045), vec3(0.11, 0.135, 0.13), pair), rig * mix(0.4, 1.0, mieux));
  sol = mix(sol, jar, us.z * 0.94);
  vec2 nu_ = vec2(-sens.y, sens.x); float bosse = mieux * (us.y * net2 * sin(s * 6.2832) * 0.42 + us.x * net * sin(rang * 6.2832) * 0.10 + us.z * (talus * 0.35 - rig * 0.2) * sign(fract(pl) - 0.5));
  dn = mix(dn, gravier.n * 1.3, us.y * proche) + vec2(nu_.x, -nu_.y) * bosse * 0.55;
}
// Friche pâturée : plaques nues et croûtes claires
sol = mix(sol, vec3(0.50, 0.395, 0.27) * mix(vec3(1.0), terre.c, proche), us.w * smoothstep(0.5, 0.66, b2.r * 0.6 + b1.b * 0.4) * 0.7);
// Bancs de roche affleurante : dalles usées, lichen, terre dans les fentes
float dalle = smoothstep(0.40, 0.60, tr.a * dedans + (b3.r - 0.5) * 0.55 + (b2.g - 0.5) * 0.5) * step(0.03, tr.a) * dedans * nu;
if (dalle > 0.01) {
  Couche d1 = lireCouche(p + (b2.rg - 0.5) * 0.8, 2.0, 3.4, pdx, pdy); float fente = smoothstep(0.30, 0.52, d1.o * 0.5 + d1.c.g * 0.28);
  vec3 pc = mix(vec3(0.30, 0.25, 0.185), vec3(0.41, 0.35, 0.265), b2.r) * mix(vec3(1.0), clamp(d1.c, 0.45, 1.5), 0.3 + 0.55 * proche); pc = mix(pc, vec3(0.30, 0.285, 0.19), smoothstep(0.62, 0.8, b3.b) * 0.35);
  sol = mix(sol, pc, dalle * 0.92 * mix(0.35, 1.0, fente)); dn = mix(dn, d1.n * 1.2, dalle * proche);
}
// Lit d'oued : galets gris, sable, filet de vase craquelée au plus bas ; berges de terre à vif
float od = (tr.b * 255.0 - 128.0) / 10.0 + (b3.r - 0.5) * 1.6, lit = (1.0 - smoothstep(-1.0, 1.2, od)) * dedans * step(tr.b, 0.97);
if (tr.b < 0.97) {
  float berge = smoothstep(-0.5, 1.0, od) * (1.0 - smoothstep(3.0, 9.0, od)) * dedans; sol = mix(sol, vec3(0.40, 0.275, 0.175) * mix(vec3(1.0), gravier.c, proche), berge * 0.6);
  Couche ga = lireCouche(p * 1.0 + 3.7, 11.0, 1.25, pdx, pdy); vec3 galets = mix(vec3(0.44, 0.40, 0.345), vec3(0.56, 0.47, 0.34), smoothstep(0.4, 0.62, b2.r)) * mix(vec3(1.0), ga.c, 1.25 * proche);
  galets = mix(galets, vec3(0.27, 0.225, 0.17) * mix(vec3(1.0), terre.c, proche), smoothstep(-2.2, -3.6, od + (b2.g - 0.5) * 2.0) * 0.8);
  sol = mix(sol, galets, lit * 0.95); dn = mix(dn, ga.n * 1.5, lit * proche);
}
// Sentes de chèvres : un pied de large, plus pâles, poussière tassée
float st = abs((tr.g * 255.0 - 128.0) / 12.0 + (b3.g - 0.5) * 0.35), sente = (1.0 - smoothstep(0.16, 0.62, st)) * dedans * nu * (1.0 - smoothstep(90.0, 200.0, loin)) * (1.0 - 0.75 * max(us.y, us.z)) * smoothstep(0.25, 0.45, b1.b + b2.r * 0.35);
sol = mix(sol, vec3(0.56, 0.44, 0.305) * mix(vec3(1.0), terre.c, 0.5), sente * 0.72); dn *= 1.0 - 0.6 * sente;

// Roche là où la pente est forte : photo de falaise, projetée de côté
float pente = length(gNormale.xz) / max(gNormale.y, 0.05) * (1.0 + clamp((bordM - 2000.0) / 1500.0, 0.0, 0.6));
float lointain = smoothstep(260.0, 1100.0, loin); // de loin, l'œil ne sépare plus roche et terre : sans cela les montagnes se couvrent de taches de camouflage
float roche = smoothstep(0.40 - 0.22 * lointain, 0.92 + 0.40 * lointain, pente + (b2.r - 0.5) * 0.35 + (b1.g - 0.5) * 0.25) * vMatiere.w * (1.0 - sel);
if (roche > 0.01) {
  bool parX = abs(gNormale.x) > abs(gNormale.z); vec2 q = vec2(parX ? p.y : p.x, -vMonde.y);
  vec2 qx = vec2(parX ? pdx.y : pdx.x, -dFdx(vMonde.y)), qy = vec2(parX ? pdy.y : pdy.x, -dFdy(vMonde.y));
  Couche r1 = lireCouche(q, 10.0, 7.0, qx, qy), r2 = lireCouche(q + 11.0, 10.0, 43.0, qx, qy);
  vec3 pierre = mix(vec3(0.27, 0.215, 0.165), vec3(0.42, 0.355, 0.275), b1.r) * mix(r1.c, vec3(1.0), smoothstep(150.0, 600.0, loin)) * mix(vec3(1.0), r2.c, 0.7);
  float pres = 1.0 - smoothstep(14.0, 40.0, loin);
  if (pres > 0.0) { // de près : grain serré, lits de pierre ondulés que l'eau a creusés
    Couche r3 = lireCouche(q + (b2.rg - 0.5) * 0.7 + 3.0, 10.0, 1.7, qx, qy);
    float hb = q.y * 1.35 + (b2.g - 0.5) * 2.2 + (b3.r - 0.5) * 0.5, rb = floor(hb), fb = fract(hb) - 0.5;
    float joint = (1.0 - smoothstep(0.0, 0.16 + 0.16 * b3.b, 0.5 - abs(fb))) * smoothstep(0.42, 0.68, b2.b * 0.6 + b1.g * 0.4 + 0.1);
    pierre *= mix(vec3(1.0), r3.c, 0.6 * pres) * (1.0 - pres * 0.3 * joint) * (1.0 + pres * 0.12 * (fract(rb * 0.618) - 0.5));
    r1.n = r1.n * (1.0 + 0.4 * pres) + pres * (r3.n * 1.2 + vec2(0.0, sign(fb) * joint * 0.35));
  }
  pierre = mix(pierre, sol * vec3(0.74, 0.73, 0.75), lointain * 0.72);
  sol = mix(sol, pierre, roche * 0.92); dn *= 1.0 - roche;
  gDetail = (parX ? vec3(0.0, r1.n.y, r1.n.x) : vec3(r1.n.x, r1.n.y, 0.0)) * roche * (1.0 - smoothstep(150.0, 600.0, loin)) + vec3(b1.r - 0.5, 0.0, b1.g - 0.5) * roche * 0.5;
}
// Creux dans l'ombre, crêtes éclaircies
float creux = rel.w * dedans * (1.0 - 0.5 * dune);
sol *= 1.0 - 0.34 * clamp(creux, 0.0, 1.0) + 0.14 * clamp(-creux, 0.0, 1.0);
if (dune > 0.01) { Couche s1 = lireCouche(p, 12.0, 1.9, pdx, pdy); sol *= mix(vec3(1.0), s1.c, 0.6 * dune * proche); dn += s1.n * dune * 0.6 * proche; }

// Pistes : terre tassée, bord effrangé, deux ornières où l'herbe ne pousse plus, une échine entre les deux
float dp = mix(12.0, rel.z, dedans) + ((b2.r - 0.5) * 3.0 + (b3.r - 0.5) * 1.4) * mix(1.0, 0.4, vMatiere.x) - 1.1 * vMatiere.x;
float piste = (1.0 - smoothstep(-0.9, 1.3, dp)) * (1.0 - sel);
vec3 battue = mix(vec3(0.37, 0.285, 0.195), vec3(0.50, 0.37, 0.235), dune) * mix(vec3(1.0), mix(terre.c, gravier.c, 0.35), 0.9 * proche);
battue = mix(battue, vec3(0.48, 0.40, 0.30) * mix(vec3(1.0), gravier.c, proche), vMatiere.x);
float orniere = smoothstep(0.42, 0.0, abs(dp + 1.35 + (b3.g - 0.5) * 0.3)) * (1.0 - smoothstep(60.0, 160.0, loin));
battue *= 1.0 - 0.30 * orniere;
sol = mix(sol, battue * (0.86 + 0.28 * b2.g), piste * 0.9); dn *= 1.0 - 0.4 * piste;

// Pied des remparts de Tunis : terre éboulée du mur, gravats, ombre de contact ; devant les portes, tout est piétiné
vec2 ville = abs(p) - vec2(172.2, 152.2); float rempart = length(max(ville, 0.0)) + min(max(ville.x, ville.y), 0.0);
if (rempart < 14.0) {
  float pied = 1.0 - smoothstep(0.0, 5.0 + 5.0 * b2.r, rempart);
  vec3 gravats = vec3(0.30, 0.222, 0.148) * mix(vec3(1.0), gravier.c, 1.35);
  sol = mix(sol, gravats, pied * (0.55 + 0.45 * b3.r)); dn += gravier.n * pied * 0.5;
  sol *= 1.0 - 0.45 * exp(-max(rempart, 0.0) * 1.5);
}
if (sel > 0.01) { // sel craquelé
  float grand = texture2D(uBruit, p * 0.036 + (b2.rg - 0.5) * 0.02).b, petit = texture2D(uBruit, p * 0.137 + 0.2).b, fin = exp(-loin / 210.0);
  float fente = max(1.0 - smoothstep(0.03, 0.12, grand), (1.0 - smoothstep(0.02, 0.16, petit)) * 0.55 * exp(-loin / 38.0)) * sel * fin;
  sol *= 0.93 + 0.14 * b3.r; sol = mix(sol, vec3(0.80, 0.765, 0.73), smoothstep(0.12, 0.30, grand) * 0.35 * fin * sel); sol = mix(sol, vec3(0.46, 0.34, 0.28), fente * 0.62);
}
sol *= 1.0 - 0.42 * smoothstep(0.75, 0.1, vMonde.y + (b2.r - 0.5) * 0.5); // sable mouillé en lisière d'eau
gDetail += vec3(dn.x, 0.0, -dn.y) * 1.8;
diffuseColor.rgb = sol;`;

export const SOL_NORMALE = /* glsl */`
vec3 nRelief = normalize(gNormale + (matDetail > 0.5 ? gDetail : vec3(0.0)));
if (dune > 0.02 && loin < 90.0) { // rides du sable
  vec2 sens = vec2(0.86, 0.51); float ph = dot(p, sens) * 13.0 + (b2.r * 11.0 + b2.g * 7.0 + b3.r * 1.2);
  float ride = cos(ph) * 0.105 * dune * (0.35 + 1.1 * smoothstep(0.35, 0.65, b1.g)) * (1.0 - piste) * (1.0 - smoothstep(6.0, 55.0, loin)) * smoothstep(0.75, 0.95, gNormale.y + 0.2);
  nRelief = normalize(nRelief + vec3(sens.x * ride, 0.0, sens.y * ride));
}
vec3 normal = normalize((viewMatrix * vec4(nRelief, 0.0)).xyz);
vec3 nonPerturbedNormal = normal;`;
