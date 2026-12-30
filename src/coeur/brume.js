/**
 * Brume, lumière ambiante de la ville et vent, communs à tous les matériaux.
 *
 * Le brouillard de Three.js est remplacé, avant toute compilation, par une perspective
 * atmosphérique : plus chaude vers le soleil, plus légère en altitude, avec une nappe basse
 * à l'aube. Tous les matériaux ayant `fog: true` en profitent, y compris ceux des autres
 * modules. Hors de la scène principale (cinématiques), le brouillard classique s'applique.
 *
 * Tout est en lumière linéaire : la chaîne d'image (rendu.js) applique ensuite la courbe et l'encodage.
 * La greffe a lieu dès l'import : ce module doit être chargé avant tout matériau.
 *
 * `uClarte` : carte en volume de la ville (monde/clarte.js). Elle dit, en chaque point, quelle part du ciel on
 * voit, combien de soleil rebondit alentour et ce que donnent les lanternes proches. Le ciel n'éclaire donc plus
 * l'intérieur d'un souk, et chaque lanterne n'éclaire que son coin, sans une seule lumière de plus.
 */
import * as THREE from 'three';

/** Vecteurs que Three.js ne clone pas : une seule valeur partagée par tous les matériaux. */
class V3Partage extends THREE.Vector3 { clone() { return this; } }
class V4Partage extends THREE.Vector4 { clone() { return this; } }

export const uBrume = {
  uBrSoleil: { value: new V3Partage(1, 0.8, 0.55) },   // couleur vers le soleil (linéaire)
  uBrDir: { value: new V3Partage(0, 0, 1) },            // direction du soleil, repère caméra
  uBrHaut: { value: new V4Partage(0, 1, 0, 0) },        // haut du monde (repère caméra) + altitude caméra
  uBrReglage: { value: new V4Partage(0, 0, 0, 0) },     // actif, nappe basse, force du halo, exposant
};

class VolumePartage extends THREE.Data3DTexture { clone() { return this; } }
/** Volume d'un seul point, en attendant le calcul : ciel ouvert, ni rebond ni lanterne. */
function volume(r, v, b, a) {
  const t = new VolumePartage(new Uint8Array([r, v, b, a]), 1, 1, 1);
  t.format = THREE.RGBAFormat; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}
export const uClarte = {
  uClCiel: { value: volume(255, 0, 0, 255) },           // r : part de ciel visible, g : soleil rebondi
  uClFeux: { value: volume(128, 128, 128, 0) },         // rgb : direction des lanternes, a : racine de leur force
  uClOrigine: { value: new V4Partage(0, 0, 0, 0) },     // coin du volume ; w : 1 si actif
  uClEchelle: { value: new V4Partage(1, 1, 1, 0) },     // 1 / taille du volume ; w : force des lanternes
  uClRebond: { value: new V3Partage(0, 0, 0) },         // lumière du soleil rebondie sur les murs et le sol
  uClSol: { value: new V3Partage(0, 0, 0) },            // hors de la ville : ce que le sol ensoleillé renvoie vers le haut
  uClNuit: { value: new V3Partage(0, 0, 0) },           // lumière qui a fait le tour des murs : passages et ruelles restent sombres, jamais bouchés
  uClHeros: { value: new V4Partage(0, -99, 0, 0) },     // pieds du héros ; w : 1 s'il est suivi
  uClLieu: { value: new V3Partage(0.02, 0, 1) },        // fondu du bord ; 1 hors de la ville ; montée de la lumière
  uClPlein: { value: new V3Partage(0, 0, 0) },          // ce que l'air et le sol proches lui renvoient : son manteau bleu reste bleu à contre-jour
  uClBord: { value: new V3Partage(0, 0, 0) },           // duvet de sa laine, éclairé par le ciel ou la lune
  uClTeinte: { value: new V3Partage(1, 0.62, 0.3) },    // couleur des lanternes
  uClCle: { value: new V4Partage(0, 1, 0, 0) },         // côté le plus clair du ciel (vers le soleil, en haut) ; w : combien il compte
  uClToile: { value: new V4Partage(0, 0, 0, 0) },       // rgb : soleil tamisé par les toiles tendues ; w : sa hauteur
  uClNuages: { value: new V4Partage(0, 0, 0.047, 0) },  // ombres des nuages : décalage x, z, échelle, force (vivant/meteo.js)
};
export const CLARTE_MAX = 14; // éclairement le plus fort que range uClFeux

export const uVent = {
  uVent: { value: new V4Partage(0.8, 0.6, 0, 1) },      // direction x, z, temps, force
};

/** Mélange commun au ciel et à la brume, pour que l'horizon se fonde exactement. */
export const GLSL_HALO = /* glsl */`
vec3 teinteHalo(vec3 base, vec3 soleil, float cosA, vec4 reglage) {
  float a = clamp(cosA * 0.5 + 0.5, 0.0, 1.0);
  return mix(base, soleil, reglage.z * pow(a, reglage.w));
}`;

export const GLSL_BRUME_PARS = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vBrume;
  uniform vec3 uBrSoleil;
  uniform vec3 uBrDir;
  uniform vec4 uBrHaut;
  uniform vec4 uBrReglage;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
  ${GLSL_HALO}
  float facteurBrume(out vec3 teinte) {
    teinte = fogColor;
    #ifdef FOG_EXP2
      if (uBrReglage.x < 0.5) return 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      float d = length(vBrume);
      vec3 dir = vBrume / max(d, 0.001);
      float alt = max(uBrHaut.w + dot(vBrume, uBrHaut.xyz), 0.0);
      float od = pow(d * fogDensity, 1.35) * mix(0.5, 1.0, exp(-alt / 260.0));
      od += uBrReglage.y * (1.0 - exp(-d / 420.0)) * exp(-alt / 17.0);
      teinte = teinteHalo(fogColor, uBrSoleil, dot(dir, uBrDir), uBrReglage);
      teinte *= 1.0 - 0.42 * (uBrReglage.x - 1.0) * smoothstep(0.015, 0.13, dot(dir, uBrHaut.xyz)); // sous l’orage, une montagne n’est jamais plus claire que les nuages derrière elle
      return 1.0 - exp(-od);
    #else
      return smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  }
#endif`;

const GLSL_CLARTE = /* glsl */`
uniform lowp sampler3D uClCiel; uniform lowp sampler3D uClFeux;
uniform vec4 uClOrigine; uniform vec4 uClEchelle; uniform vec3 uClRebond; uniform vec3 uClTeinte;
uniform vec4 uClNuages; uniform vec3 uClSol; uniform vec3 uClNuit; uniform vec4 uClHeros; uniform vec3 uClBord; uniform vec3 uClPlein; uniform vec3 uClLieu; uniform vec4 uClCle; uniform vec4 uClToile;
float clCiel = 1.0, clSens = 1.0; vec3 clRemplir = vec3(0.0);
/** Ajuste la lumière du ciel (clCiel) et renvoie ce que donnent rebonds et lanternes. Position et normale : repère vue. */
vec3 lireClarte(const in vec3 posVue, const in vec3 nVue) {
  clCiel = 1.0; clSens = 1.0; clRemplir = uClPlein;
  if (uClOrigine.w < 0.5) return vec3(0.0);
  vec3 p = ((vec4(posVue, 1.0) - viewMatrix[3]) * viewMatrix).xyz, n = nVue * mat3(viewMatrix);
  // À l'ombre, le jour ne vient pas de partout : du ciel, et surtout de son côté clair. Une joue s'éclaire, l'autre se perd.
  float cle = dot(n, uClCle.xyz), demi = 0.5 + 0.5 * cle, sens = 1.0 + uClCle.w * (0.52 * cle - 0.20); clSens = sens + max(0.0, 2.0 * uClCle.w - 1.0) * (0.10 - 0.12 * cle); clRemplir = uClPlein * mix(1.0, 0.42 + 1.0 * demi * sqrt(demi), uClCle.w);
  vec3 u = (p + n * 1.0 - uClOrigine.xyz) * uClEchelle.xyz, b = min(u, 1.0 - u);
  float bord = min(b.x, b.z);
  vec3 dehors = uClSol * (0.5 - 0.5 * n.y);
  if (bord <= 0.0 || u.y > 1.0) return dehors;
  bord = smoothstep(0.0, uClLieu.x, bord) * uClLieu.z;
  vec4 c = texture(uClCiel, u);
  float vaste = c.r * c.r; vaste *= 1.0 - 0.42 * vaste * max(0.0, 2.0 * uClCle.w - 1.0); // à ciel ouvert, le jour remplissait les ombres jusqu’à les effacer ; les ruelles, qui en voient peu, ne changent pas
  clCiel = mix(1.0, vaste, bord);
  vec3 plus = mix(dehors, dehors * (uClLieu.y * c.r * c.r) + uClRebond * (c.g * c.g * (1.0 - 0.46 * n.y)) + uClToile.rgb * (c.b * c.b * (0.35 + 0.65 * max(cle, 0.0))), bord) + uClNuit * ((0.35 + 0.65 * c.r) * sens);
  if (uClEchelle.w > 0.0) {
    vec4 f = texture(uClFeux, u); f.a *= uClLieu.z; vec3 d = f.rgb * 2.0 - 1.0; float l = min(length(d), 1.0);
    plus += uClTeinte * (f.a * f.a * ${CLARTE_MAX.toFixed(1)} * uClEchelle.w * ((1.0 - l) * 0.4 + max(dot(n, d) + 0.12, 0.0)));
  }
  return plus;
}
// Les corps ajoutent uClPlein de tous côtés (corps/matiere.js) : ils reçoivent à la place sa version dirigée
#define uClPlein clRemplir
`;

/** Part de soleil qui passe entre les nuages au-dessus d'un point : de grandes ombres qui traversent la ville avec le vent. */
const GLSL_NUAGES = /* glsl */`
float clTache(vec2 q, float a, float b) { q += 0.7 * sin(q.yx * 0.83 + 1.3) + 0.16 * sin(q.yx * 4.1); return smoothstep(a, b, sin(q.x) * sin(q.y * 1.13 + 0.7) + 0.45 * sin(q.x * 1.63 + 1.0) * sin(q.y * 0.71)); }
float clNuage(const in vec3 posVue) {
  if (uClNuages.w < 0.01 || uClOrigine.w < 0.5) return 1.0;
  vec3 p = ((vec4(posVue, 1.0) - viewMatrix[3]) * viewMatrix).xyz; vec2 q = (p.xz - uClNuages.xy) * uClNuages.z;
  // Taillées pour la ville, ces ombres couvriraient les montagnes de taches de camouflage : hors de Tunis, elles sont six fois plus larges et sans bord
  float k = smoothstep(240.0, 800.0, length(p.xz)), o = 0.0; if (k < 1.0) o = (1.0 - k) * clTache(q, -0.12, 0.38); if (k > 0.0) o += k * 0.8 * clTache(q * 0.16, -0.5, 0.75);
  return 1.0 - 0.42 * uClNuages.w * o; // un nuage de beau temps voile le soleil sans l’éteindre : les ombres au sol restent lisibles
}`;

/** Le ciel se reflète aussi à l'ombre : cuir, bois ciré, terre vernie et pierre polie s'y distinguent de la laine. */
const REFLET_CIEL = /* glsl */`
	#if NUM_HEMI_LIGHTS > 0
	if (uClOrigine.w > 0.5) {
		float clH = dot(reflect(-geometryViewDir, geometryNormal), viewMatrix[1].xyz), clF = 0.12 + 0.6 * material.roughness;
		radiance += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor * 1.3, smoothstep(-clF, clF, clH)) * (RECIPROCAL_PI * clCiel);
	}
	#endif`;

let fait = false;
export function installerBrume() {
  if (fait) return;
  fait = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vBrume;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z;\n vBrume = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = GLSL_BRUME_PARS;
  C.fog_fragment = `#ifdef USE_FOG
    vec3 brTeinte; float brF = facteurBrume(brTeinte);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, brTeinte, brF);
  #endif`;
  C.lights_pars_begin += GLSL_CLARTE + GLSL_NUAGES;
  const hemi = 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );';
  if (C.lights_fragment_begin.includes(hemi)) {
    C.lights_fragment_begin = C.lights_fragment_begin
      .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 clPlus = lireClarte( geometryPosition, geometryNormal );\n\tvec3 irradiance = getAmbientLightIrradiance( ambientLightColor ) + clPlus;')
      .replace(hemi, hemi.replace(' );', ' ) * ( clCiel * clSens );'))
      .replace('vec3 clearcoatRadiance = vec3( 0.0 );', 'radiance = radiance * clCiel + clPlus * RECIPROCAL_PI;' + REFLET_CIEL + '\n\tvec3 clearcoatRadiance = vec3( 0.0 );');
    // Sans ombres portées (qualité basse) ou au bout de la carte, ce que l'on voit du ciel dit si le soleil peut entrer
    C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			if ( max( abs( vDirectionalShadowCoord[ 0 ].x - 0.5 ), abs( vDirectionalShadowCoord[ 0 ].y - 0.5 ) ) > 0.32 ) lireClarte( geometryPosition, geometryNormal );
		#else
			lireClarte( geometryPosition, geometryNormal ); directLight.color *= smoothstep( 0.22, 0.6, clCiel );
		#endif`);
    C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n\t\tdirectLight.color *= clNuage( geometryPosition );');
  } else console.warn('Brume : éclairage de Three.js modifié, carte de lumière inactive.');
  // Vers le bord de la carte, l’ombre se fond sur quinze mètres dans ce que l’on voit du ciel : rien ne surgit, une ruelle lointaine reste sombre
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );', 'vec2 brB = abs( shadowCoord.xy - 0.5 ); return uClOrigine.w < 0.5 ? mix( 1.0, shadow, shadowIntensity ) : mix( shadow, smoothstep( 0.22, 0.6, clCiel ), max( 1.0 - shadowIntensity, smoothstep( 0.32, 0.5, max( brB.x, brB.y ) ) ) );');
  // Un corps donne son ombre au sol, pas à lui-même : il la lit un mètre plus près du soleil. Habits et robes ne se rayent plus
  C.shadowmap_vertex = C.shadowmap_vertex.replace('vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;', '$&\n#ifdef USE_SKINNING\n\t\t\tvDirectionalShadowCoord[ i ].z -= 0.0023;\n#endif');
  for (const nom of Object.keys(THREE.ShaderLib)) {
    const u = THREE.ShaderLib[nom].uniforms;
    if (u && u.fogColor) Object.assign(u, uBrume, uClarte);
  }
}
installerBrume();

const soleilMonde = new THREE.Vector3(0, 1, 0); let gris_ = 0; // ciel d’orage, 0 à 1
export const cielGris = () => gris_;
/** À appeler juste avant le rendu de la scène principale. */
export function majBrume(camera) {
  const e = camera.matrixWorldInverse;
  uBrume.uBrDir.value.copy(soleilMonde).transformDirection(e);
  const h = uBrume.uBrHaut.value;
  h.set(e.elements[4], e.elements[5], e.elements[6], camera.matrixWorld.elements[13]);
}
export function reglerBrume({ soleil, direction, nappe, halo, exposant, gris = 0 }) {
  gris_ = gris;
  uBrume.uBrSoleil.value.copy(soleil);
  soleilMonde.copy(direction);
  uBrume.uBrReglage.value.set(1, nappe, halo, exposant);
}
/** Fonctions (camera) appelées avant chaque image du monde, une fois la caméra en place : tri de ce qui est dans le champ. */
export const avantImage = [];
/** Active la brume et la carte de lumière pour une scène, et elle seule. */
export function lierScene(scene) {
  scene.onBeforeRender = (r, s, camera) => { uBrume.uBrReglage.value.x = 1 + gris_; uClarte.uClOrigine.value.w = uClarte.prete ? 1 : 0; majBrume(camera); for (const f of avantImage) f(camera); };
  scene.onAfterRender = () => { uBrume.uBrReglage.value.x = 0; uClarte.uClOrigine.value.w = 0; };
}

/** GLSL : balancement d'un objet instancié selon l'attribut `souplesse`. */
export const GLSL_VENT = /* glsl */`
uniform vec4 uVent;
attribute float souplesse;
vec3 ventDecalage(vec3 base, float hauteur) {
  float t = uVent.z;
  float onde = dot(base.xz, uVent.xy) * 0.055 - t * 1.15;
  float rafale = 0.55 + 0.45 * sin(onde) + 0.25 * sin(onde * 2.7 + base.x * 0.1);
  float fremir = sin(t * 5.2 + base.x * 1.7 + base.z * 2.3 + hauteur * 2.0) * 0.22;
  float a = (rafale + fremir) * uVent.w * souplesse;
  return vec3(uVent.x * a, -0.18 * a * a, uVent.y * a);
}`;
