/** Nuit de janvier : ciel couvert percé par la lune, neige fine, flocons et poussière dans le rai de l'ouverture. */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { uBrume } from '../../coeur/brume.js';

const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Voûte ; relève au passage la position et le regard de la caméra qui rend la scène. */
export function creerCiel(oeil, devant = null) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 d; void main() { d = position; vec4 q = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = q.xyww; }',
    fragmentShader: `varying vec3 d;
      float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float f2(vec2 p) { return n2(p)*.5 + n2(p*2.1+3.)*.26 + n2(p*4.3+7.)*.14 + n2(p*8.9)*.1; }
      void main() { vec3 v = normalize(d); float y = max(v.y, 0.);
        vec2 p = v.xz / (y + .22); float n = f2(p*1.1 + .4*f2(p*2.)), lune = max(0., dot(v, normalize(vec3(.52,.42,.58)))), voile = smoothstep(.36, .66, n);
        vec3 c = mix(vec3(.010, .015, .027), vec3(.0032, .0052, .0115), smoothstep(0., .6, y));
        c += vec3(.030, .013, .006) * exp(-y * 8.) * smoothstep(-.5, .8, v.z);
        c = mix(c, vec3(.014, .019, .030) * (1. + 2.2*pow(lune, 6.)), voile * smoothstep(0., .25, y) * .85);
        c += vec3(.36, .46, .66) * (pow(lune, 90.) * .30 + pow(lune, 12.) * .035) * (1. - voile*.5) * (.6 + .8*n);
        c += vec3(6., 6.6, 7.6) * smoothstep(.99955, .99975, lune) * (1. - voile*.93);
        vec2 e = v.xz / (abs(v.y) + 1.) * 150.; float s = step(.990, h2(floor(e))) * smoothstep(.30, .02, length(fract(e) - .5)); c += s * vec3(.20, .23, .30) * (1. - voile) * smoothstep(.12, .45, y);
        gl_FragColor = vec4(c, 1.); ${FIN} }`,
  }));
  o.frustumCulled = false; o.renderOrder = -60; o.name = 'ciel'; // avant tout : il ignore la profondeur et recouvrirait les décors, peints dès -49 (decors/pose.js)
  // Le ciel de Tunis, qui tourne toujours derrière, rallume à chaque image sa brume dorée : ici elle tachait les montagnes de beige.
  o.onBeforeRender = (_, __, camera) => { uBrume.uBrReglage.value.x = 0; if (!camera.isPerspectiveCamera || camera.fov !== 90) { oeil.setFromMatrixPosition(camera.matrixWorld); if (devant) camera.getWorldDirection(devant); } }; // ni les ombres ni la sonde
  return o;
}

function points(n, graine, uniforms, sommet, fragment) {
  const a = new Float32Array(n * 3), r = creerHasard(graine); for (let i = 0; i < a.length; i++) a[i] = r();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, vertexShader: sommet, fragmentShader: fragment }));
  o.frustumCulled = false; o.renderOrder = 25; return o;
}

/** Neige fine : un volume de flocons qui suit la caméra ; rien ne tombe dans la tente. Tailles en mètres, vues en 1080 lignes. */
export function creerNeige(temps, centre, rayon) {
  const o = points(9000, 9, { temps }, `uniform float temps; varying float vA; varying float vF;
    void main() { vec3 b = vec3(40., 22., 40.), v = vec3(.7, -.85 - position.x*.6, .3) * temps;
      v.x += sin(temps*.7 + position.y*40.)*.45 + sin(temps*1.9 + position.z*60.)*.1; v.z += cos(temps*.6 + position.x*50.)*.45;
      vec3 w = mod(position*b + v - cameraPosition, b) - b*.5 + cameraPosition; vec4 mv = viewMatrix * vec4(w, 1.); float z = -mv.z;
      vA = smoothstep(20., 8., z) * smoothstep(.35, 1.2, z) * step(0., w.y) * smoothstep(${(rayon + 0.4).toFixed(1)}, ${(rayon + 1).toFixed(1)}, length(w.xz - vec2(${centre.x.toFixed(2)}, ${centre.z.toFixed(2)})));
      float t = (.006 + .008*position.z) * projectionMatrix[1][1] * 540. / max(.3, z); vF = min(1., t*t/2.6); gl_PointSize = clamp(t, 1.6, 16.); gl_Position = projectionMatrix * mv; }`,
  `varying float vA; varying float vF; void main() { float d = length(gl_PointCoord - .5) * 2., k = vA * vF * smoothstep(1., .1, d) * .75; if (k < .004) discard; gl_FragColor = vec4(vec3(.10, .125, .17), k); ${FIN} }`);
  o.name = 'neige'; return o;
}

/** Dans la tente : flocons qui tombent par l'ouverture et fondent avant le sol, poussière en suspension dans le rai. */
export function creerRai(temps, haut, bas, rayonHaut, rayonBas) {
  const V = (v) => `vec3(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`, o = points(620, 31, { temps }, `uniform float temps; varying float vA; varying float vF;
    void main() { bool flocon = position.x < .42; float g = position.z*31., vit = flocon ? .075 + .04*position.y : .006 + .006*position.y, u = fract(position.y*7.3 + temps*vit), a = g*6.283 + (flocon ? temps*.5 : temps*.05), r = sqrt(fract(position.x*91.7)) * mix(${rayonHaut.toFixed(2)}, ${rayonBas.toFixed(2)}, u);
      vec3 w = mix(${V(haut)}, ${V(bas)}, u) + vec3(cos(a)*r, 0., sin(a)*r); w.x += .10*sin(temps*.8 + g*3.); w.z += .10*cos(temps*.65 + g*5.); vec4 mv = viewMatrix * vec4(w, 1.); float z = -mv.z;
      vA = smoothstep(0., .05, u) * (flocon ? smoothstep(.95, .55, u) : smoothstep(1., .8, u)*.35*(.5 + .5*sin(temps*.7 + g*11.))) * smoothstep(.3, .9, z);
      float t = (flocon ? .010 + .007*position.z : .0035) * projectionMatrix[1][1] * 540. / max(.3, z); vF = min(1., t*t/2.2); gl_PointSize = clamp(t, 1.5, 14.); gl_Position = projectionMatrix * mv; }`,
  `varying float vA; varying float vF; void main() { float d = length(gl_PointCoord - .5) * 2., k = vA * vF * smoothstep(1., .15, d); if (k < .004) discard; gl_FragColor = vec4(vec3(.42, .54, .74), k); ${FIN} }`);
  o.name = 'flocons'; return o;
}
