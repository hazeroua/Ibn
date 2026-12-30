/**
 * Ciel, soleil, lune, étoiles, nuages, lumière et ombres.
 * Le dôme et la brume partagent les mêmes couleurs : l'horizon se fond dans le ciel.
 */
import * as THREE from 'three';
import { palette, paletteVide } from '../coeur/palettes.js';
import { GLSL_HALO, reglerBrume, lierScene, uVent } from '../coeur/brume.js';
import { textureBruit } from '../coeur/textures.js';
import { creerHasard, lisse } from '../coeur/hasard.js';

const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
  gl_Position.z = p.w * 0.999999;
}`;

const FRAG = /* glsl */`
uniform vec3 zenith, milieu, horizon, soleil, lumiere, nuage, ombre;
uniform vec3 dirSoleil, dirLune;
uniform vec4 reglage;
uniform vec2 derive;
uniform float nuit, couverture, force;
uniform vec4 uOrage; uniform vec2 uEclair; // direction de l’orage, présence, éclair ; côté et graine de l’éclair
uniform sampler2D uBruit;
varying vec3 vDir;
${GLSL_HALO}
/** Épaisseur du nuage : grandes masses, puis des volutes de plus en plus fines qui en rongent le bord. */
float epaisseur(vec2 uv, float finesse) {
  vec4 a = texture2D(uBruit, uv); vec2 t = (a.rg - 0.5) * 0.09;
  float n = a.r * 0.55 + texture2D(uBruit, uv * 2.3 + t + 0.4).g * 0.27;
  n += (texture2D(uBruit, uv * 5.1 + t * 2.0).r * 0.12 + texture2D(uBruit, uv * 11.7 - t * 3.0).g * 0.06) * finesse + 0.09 * (1.0 - finesse);
  return n;
}
void main() {
  vec3 d = normalize(vDir);
  float y = max(d.y, 0.0);
  vec3 col = mix(horizon, milieu, smoothstep(0.0, 0.26, pow(y, 0.8)));
  col = mix(col, zenith, smoothstep(0.10, 0.85, y));
  float cs = dot(d, dirSoleil), c = max(cs, 0.0);
  vec4 r = reglage; r.z = min(1.0, r.z) * (1.0 - 0.6 * smoothstep(0.0, 0.5, y));
  col = teinteHalo(col, soleil, cs, r);
  // Voile de poussière au ras de l'horizon : jamais de trait entre terre et ciel
  float tache = texture2D(uBruit, vec2(atan(d.x, d.z) * 0.35, y * 1.6)).r;
  col = mix(col, mix(horizon, soleil * 0.8, r.z * 0.5 * c * c), (0.55 + 0.35 * tache) * exp(-y * 16.0));

  // Soleil : le disque a sa vraie force ; c'est l'éclat de l'image qui fait sa couronne
  float jour = smoothstep(-0.06, 0.03, dirSoleil.y);
  col += lumiere * jour * min(force, 5.0) * (0.035 * pow(c, 18.0) + 0.10 * pow(c, 220.0) + 0.5 * pow(c, 2200.0));
  float disqueS = jour * smoothstep(0.99990, 0.99994, cs) * smoothstep(-0.012, 0.006, d.y);

  // Lune : petite, pâle, tachée ; un croissant aux deux tiers
  float cl = dot(d, dirLune), visL = nuit * smoothstep(-0.02, 0.06, dirLune.y);
  col += vec3(0.30, 0.38, 0.52) * visL * (0.012 * pow(max(cl, 0.0), 14.0) + 0.05 * pow(max(cl, 0.0), 400.0));
  vec3 cote = normalize(cross(dirLune, vec3(0.0, 1.0, 0.0))), dessus = cross(cote, dirLune);
  vec2 pl = vec2(dot(d, cote), dot(d, dessus)) / 0.0105;
  float disque = smoothstep(1.0, 0.93, length(pl)) * step(0.0, cl), relief = sqrt(max(0.0, 1.0 - dot(pl, pl)));
  float eclairee = smoothstep(-0.05, 0.35, dot(vec3(pl, relief), normalize(vec3(-0.75, 0.35, 0.32))));
  vec3 lune = vec3(1.0, 0.94, 0.82) * (0.015 + 0.85 * eclairee * (0.7 + 0.45 * texture2D(uBruit, pl * 0.11 + 0.3).r));

  float voileT = 0.0;
  if (d.y > 0.01) {
    vec3 dl = mix(dirSoleil, dirLune, step(0.5, nuit));
    vec2 uv = d.xz / (d.y + 0.19) * 0.12 + derive;
    float seuil = 1.0 - couverture - uOrage.z * 0.38 * smoothstep(-0.1, 0.85, dot(normalize(d.xz + 1e-5), uOrage.xy)) * smoothstep(0.95, 0.3, d.y), n = epaisseur(uv, 1.0);
    float dens = max(0.0, n - seuil) * 5.5, a = 1.0 - exp(-dens * dens * 5.0 - dens * 1.2);
    a *= smoothstep(0.02, 0.16, d.y);
    if (a > 0.004) {
      // Deux pas vers le soleil : la lumière qui a traversé le nuage avant d'arriver ici
      vec2 v = normalize(dl.xz + 1e-4) * 0.016 / (0.35 + dl.y);
      float ep = max(0.0, epaisseur(uv + v, 1.0) - seuil) * 3.4 + max(0.0, epaisseur(uv + v * 2.6, 0.0) - seuil) * 4.0;
      float passe = exp(-ep * 1.7), fin = exp(-dens * 1.6);
      vec3 cn = mix(ombre, nuage, clamp(passe * 0.95 + 0.05 * fin, 0.0, 1.0));
      cn *= 1.0 - 0.25 * smoothstep(0.4, 1.6, dens) * (1.0 - passe);
      cn += lumiere * jour * min(force, 4.0) * 0.30 * pow(c, 9.0) * fin; // liseré à contre-jour
      cn = mix(horizon, cn, smoothstep(0.02, 0.34, d.y) * 0.75 + 0.25);
      cn *= 1.0 + uOrage.z * (texture2D(uBruit, uv * 2.1 + 0.2).r * 1.5 + texture2D(uBruit, uv * 6.3).g * 0.7 - 1.05); // ventre déchiré des nuages d’orage
      col = mix(col, cn, a * 0.93);
    }
    // Cirrus, très hauts, étirés par le vent
    vec2 uf = d.xz / (d.y + 0.35); uf = vec2(uf.x * 0.8 + uf.y * 0.6, uf.y * 0.8 - uf.x * 0.6) * vec2(0.06, 0.38) + derive * 0.6;
    float voile = smoothstep(0.45, 1.0, texture2D(uBruit, uf + (texture2D(uBruit, uf * 3.1).rg - 0.5) * 0.06).r) * 0.35 * smoothstep(0.05, 0.4, d.y) * (1.0 - a);
    col = mix(col, nuage, voile); voileT = max(a, voile);
  }
  col = mix(col, teinteHalo(horizon, soleil, cs, vec4(1.0, 0.0, min(1.0, reglage.z), reglage.w)), reglage.x * smoothstep(0.52, 0.24, d.y)); // air chargé : le bas du ciel prend la teinte de la brume, les montagnes s’y noient
  if (uOrage.z > 0.01) { // l'orage au loin : un mur sombre, ses rideaux de pluie, l'éclair dedans
    vec2 az = normalize(d.xz + 1e-5); float face = dot(az, uOrage.xy), cote = dot(az, vec2(-uOrage.y, uOrage.x)), la = smoothstep(0.25, 0.8, face) * uOrage.z;
    float bas = texture2D(uBruit, vec2(cote * 0.9 + derive.x * 2.0, 0.3)).r, mur = la * (1.0 - smoothstep(0.82, 0.97, couverture)) * smoothstep(0.42 + 0.22 * bas, 0.12, d.y) * smoothstep(0.05, 0.20, d.y);
    float rideau = texture2D(uBruit, vec2(cote * 2.6 + d.y * 0.5, d.y * 0.16 + 0.1)).g; vec3 sombre = mix(horizon, ombre, 0.72) * (0.42 + 0.5 * rideau);
    col = mix(col, sombre, mur * (0.72 + 0.2 * rideau)); voileT = max(voileT, mur);
    if (uOrage.w > 0.01) {
      float ec = cote - uEclair.x, y = max(d.y, 0.0); col += vec3(0.55, 0.62, 0.85) * uOrage.w * la * (0.35 * exp(-ec * ec * 9.0) * smoothstep(0.75, 0.1, y) + 0.05);
      float zig = (texture2D(uBruit, vec2(y * 1.9 + uEclair.y, uEclair.y * 0.37)).r - 0.5) * 0.22 + (texture2D(uBruit, vec2(y * 9.0 + uEclair.y, 0.7)).g - 0.5) * 0.05, l = abs(ec - zig * smoothstep(0.0, 0.2, 0.42 - y));
      col += vec3(0.8, 0.86, 1.0) * uOrage.w * la * smoothstep(0.44, 0.36, y) * (9.0 * exp(-l * 900.0) + 0.35 * exp(-l * 70.0));
    }
  }
  col += lumiere * disqueS * 42.0 * (1.0 - voileT);
  col = mix(col, col * 0.2 + lune, visL * disque * (1.0 - voileT * 0.9));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(col * (1.0 + (grain - 0.5) * 0.02), 1.0);
}`;

function creerEtoiles() {
  const h = creerHasard(1377), n = 2600, pos = new Float32Array(n * 3), info = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Une partie des étoiles dessine une Voie lactée inclinée
    let x, y, z;
    if (i % 5 < 2) {
      const a = h() * Math.PI * 2, e = (h() + h() + h() - 1.5) * 0.22;
      x = Math.cos(a); y = Math.sin(a) * 0.8 + e; z = Math.sin(a) * 0.6 - e * 0.8;
    } else { x = h() * 2 - 1; y = h() * 2 - 1; z = h() * 2 - 1; }
    const l = Math.hypot(x, y, z) || 1;
    pos[i * 3] = x / l; pos[i * 3 + 1] = y / l; pos[i * 3 + 2] = z / l;
    info[i * 3] = Math.pow(h(), 7) * 2.2 + 0.85; info[i * 3 + 1] = h() * 6.28; info[i * 3 + 2] = h();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('info', new THREE.BufferAttribute(info, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { force: { value: 0 }, temps: { value: 0 }, echelle: { value: 1 } },
    vertexShader: `attribute vec3 info; uniform float force, temps, echelle; varying float vA; varying float vT;
      void main() {
        vec3 d = mat3(modelMatrix) * position;
        vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d, 1.0);
        gl_Position = p.xyww; gl_Position.z = p.w * 0.999998;
        gl_PointSize = info.x * echelle * 1.5;
        vA = 0.42 * force * info.x * smoothstep(0.02, 0.4, d.y) * (0.75 + 0.25 * sin(temps * 2.1 + info.y)); vT = info.z;
      }`,
    fragmentShader: `varying float vA; varying float vT;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.88, 0.70), vT), vA * smoothstep(1.0, 0.25, r));
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = -5;
  return p;
}

/** Position du soleil : est à 6 h, plein sud à midi, ouest à 18 h. */
export function directionSoleil(heure, cible) {
  const a = ((heure - 6) / 12) * Math.PI, s = Math.sin(a);
  return cible.set(Math.cos(a), s * 0.84, s * 0.54).normalize();
}

export function creerCiel(ctx) {
  const { scene } = ctx;
  scene.fog = new THREE.FogExp2(0xffffff, 0.0003);
  lierScene(scene);

  const pal = paletteVide(() => new THREE.Vector3());
  const u = {
    zenith: { value: pal.zenith }, milieu: { value: pal.milieu }, horizon: { value: pal.horizon },
    soleil: { value: pal.soleil }, lumiere: { value: pal.lumiere }, nuage: { value: pal.nuage }, ombre: { value: pal.ombre },
    dirSoleil: { value: new THREE.Vector3() }, dirLune: { value: new THREE.Vector3() },
    reglage: { value: new THREE.Vector4(1, 0, 1, 4) }, derive: { value: new THREE.Vector2(0.13, 0.41) },
    nuit: { value: 0 }, force: { value: 1 }, couverture: { value: 0.53 }, uOrage: { value: new THREE.Vector4(1, 0, 0, 0) }, uEclair: { value: new THREE.Vector2() }, uBruit: { value: textureBruit() },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 50; // après les opaques : le relief masque déjà la moitié du ciel
  dome.matrixAutoUpdate = false;
  dome.name = 'ciel';
  const etoiles = creerEtoiles();
  etoiles.rotation.x = 0.55;
  scene.add(dome, etoiles);

  // Lumière unique à ombres : soleil le jour, lune la nuit
  const lumiere = new THREE.DirectionalLight(0xffffff, 3);
  const DEMI_OMBRE = 52, MAILLES = 2560; // mailles de 4 cm : au-dessus, l’ombre se décolle des pieds et tout le monde flotte
  const sc = lumiere.shadow.camera;
  sc.left = sc.bottom = -DEMI_OMBRE; sc.right = sc.top = DEMI_OMBRE; sc.near = 1; sc.far = 520;
  lumiere.shadow.mapSize.set(MAILLES, MAILLES);
  lumiere.shadow.bias = -0.00012; // 6 cm sur 519 m : moins, les habits et les piles de l'aqueduc se rayent
  lumiere.shadow.normalBias = 0.075; // près de deux mailles : le flou lit aussi les mailles voisines
  lumiere.shadow.radius = 0.6; // plus large, le flou mange l’ombre d’un passant : son cœur pâlit et il flotte
  lumiere.shadow.autoUpdate = false;
  lumiere.castShadow = true;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  scene.add(lumiere, lumiere.target, hemi);

  const dirS = u.dirSoleil.value, dirL = u.dirLune.value;
  const dirLumiere = new THREE.Vector3(0, 1, 0);
  const axeX = new THREE.Vector3(), axeY = new THREE.Vector3(), centre = new THREE.Vector3(), avant = new THREE.Vector3(), ancre = new THREE.Vector3();
  const HAUT = new THREE.Vector3(0, 1, 0);

  let attenteOmbre = 0; const vuJ = new THREE.Vector3();
  /**
   * Cale le centre des ombres sur la grille de texels : aucun scintillement en marchant. La carte n'est redessinée
   * qu'une image sur deux (une sur quatre sous la lune) : c'est la moitié du dessin de la ville en moins. Dès que l'on court ou
   * galope, elle l'est à chaque image : sinon l'ombre de Barq sautait de 30 cm derrière lui, une image sur deux.
   */
  function placerOmbres() {
    const j = ctx.joueur?.position ?? ctx.camera.position, vite = j.distanceToSquared(vuJ) > 0.0036; vuJ.copy(j); // plus de 6 cm par image
    if (--attenteOmbre > 0 && !vite) return;
    attenteOmbre = ciel.nuit > 0.9 ? 4 : 2; lumiere.shadow.needsUpdate = ctx.qualite.ombres || !lumiere.shadow.map;
    ctx.camera.getWorldDirection(avant);
    avant.y = 0;
    centre.copy(ctx.camera.position).distanceToSquared(j) > 3600 ? centre.copy(ctx.camera.position) : centre.copy(j);
    centre.addScaledVector(avant, 26);
    axeX.crossVectors(HAUT, dirLumiere).normalize();
    axeY.crossVectors(dirLumiere, axeX);
    const texel = (2 * DEMI_OMBRE) / MAILLES;
    ancre.copy(j).divideScalar(32).round().multiplyScalar(32); // la grille tourne avec le soleil autour d’un point proche : ici, elle ne bouge presque pas
    const a = centre.dot(axeX) - ancre.dot(axeX), b = centre.dot(axeY) - ancre.dot(axeY);
    centre.addScaledVector(axeX, Math.round(a / texel) * texel - a).addScaledVector(axeY, Math.round(b / texel) * texel - b);
    lumiere.target.position.copy(centre);
    lumiere.position.copy(centre).addScaledVector(dirLumiere, 260);
  }

  const ciel = {
    palette: pal, lumiere, hemi, dome,
    directionSoleil: dirS, directionLune: dirL, directionLumiere: dirLumiere,
    /** 0 en plein jour, 1 en pleine nuit : pour allumer lampes et feux. */
    nuit: 0,
    /** Couverture nuageuse, de 0 à 1. */
    get couverture() { return u.couverture.value; },
    set couverture(v) { u.couverture.value = v; },
    maj(dt) {
      const h = ctx.temps.heure;
      palette(h, pal); const temps_ = ctx.meteo; temps_?.teinter(pal);
      if (temps_) { const o = temps_.orage; u.couverture.value = temps_.valeurs.couverture; u.uOrage.value.set(o.x, o.z, temps_.front, o.eclat); u.uEclair.value.set(o.cote, o.graine); }
      directionSoleil(h, dirS);
      directionSoleil((h + 12) % 24, dirL);
      dirL.x += 0.18; dirL.z += 0.12; dirL.normalize();
      ciel.nuit = ctx.temps.nuit = Math.max(lisse(17.9, 19.4, h), 1 - lisse(4.9, 6.2, h));
      u.nuit.value = ciel.nuit;
      const souffle = temps_?.vent ?? 1; u.derive.value.x += dt * 0.00055 * souffle;
      u.derive.value.y += dt * 0.0002 * souffle;

      // Les ombres suivent le soleil sans à-coups : par crans, celle d’un mur sautait de 20 cm chaque seconde. Près du couchant, elles ne s’allongent plus
      dirLumiere.copy(h > 5.3 && h < 18.95 ? dirS : dirL);
      dirLumiere.y = Math.max(dirLumiere.y, 0.3); dirLumiere.normalize();

      lumiere.color.setRGB(pal.lumiere.x, pal.lumiere.y, pal.lumiere.z);
      lumiere.intensity = pal.force * (1 + 0.8 * ciel.nuit);
      hemi.color.setRGB(pal.cielH.x, pal.cielH.y, pal.cielH.z);
      hemi.groundColor.setRGB(pal.solH.x, pal.solH.y, pal.solH.z);
      hemi.intensity = pal.hemi;
      ctx.renderer.toneMappingExposure = 1; u.force.value = pal.force;
      scene.fog.color.setRGB(pal.horizon.x, pal.horizon.y, pal.horizon.z);
      scene.fog.density = pal.densite / 1000;

      const dirHalo = ciel.nuit > 0.98 ? dirL : dirS;
      u.reglage.value.set(temps_?.voile ?? 0, pal.nappe, pal.halo, pal.exposant);
      reglerBrume({ soleil: pal.soleil, direction: dirHalo, nappe: pal.nappe, halo: Math.min(1, pal.halo), exposant: pal.exposant, gris: Math.min(1, temps_?.valeurs?.gris ?? 0) });

      etoiles.visible = pal.etoiles > 0.01;
      etoiles.material.uniforms.force.value = pal.etoiles;
      etoiles.material.uniforms.temps.value = ctx.temps.ecoule;
      etoiles.material.uniforms.echelle.value = ctx.renderer.getPixelRatio();
      etoiles.rotation.y = ctx.temps.heure * 0.26;
      lumiere.shadow.intensity = ctx.qualite.ombres ? 1 : 0; // jamais castShadow = false : tous les programmes seraient refaits en pleine partie

      const v = uVent.uVent.value;
      v.z += dt;
      v.w = (0.85 + 0.35 * Math.sin(v.z * 0.071) + 0.2 * Math.sin(v.z * 0.19 + 1)) * souffle;
    },
    /** À appeler après le placement de la caméra. */
    placerOmbres,
  };
  ciel.maj(0);
  return ciel;
}
