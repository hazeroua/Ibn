// Page d'essai : montre la ville, les lieux ou Damas seuls, sur un terrain simplifié, sous une lumière dorée.
import * as THREE from 'three';
import { creerTunis } from '../tunis.js';
import { creerLieux } from '../lieux.js';
import { creerDamas } from '../damas.js';
import { LIEUX, PISTES, hauteurAnalytique, biome } from '../../coeur/relief.js';
import { installerBrume } from '../../coeur/brume.js';

installerBrume(); // avant toute compilation : les arbres en dépendent

const quoi = new URLSearchParams(location.search).get('scene') || 'monde';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
document.body.append(renderer.domElement);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 14000);
const temps = { heure: 16.8, jour: 1, vitesse: 1, dt: 0, ecoule: 0 };
let scene, maj = () => {}, tunis = null, lieux = null, damas = null, soleil = null;

if (quoi === 'damas') {
  damas = creerDamas(); scene = damas.scene; maj = dt => damas.maj(dt);
} else {
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe9c79a, 180, 2600);
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float h = max(0., normalize(d).y); vec3 c = mix(vec3(.94,.74,.52), vec3(.36,.56,.76), pow(h,.45)); c += vec3(.5,.28,.08)*pow(max(0., dot(normalize(d), normalize(vec3(-.75,.36,.5)))), 24.); gl_FragColor = vec4(c,1.); }',
  }));
  scene.add(ciel, new THREE.HemisphereLight(0xa9c1e6, 0xb98a5a, 1.5));
  soleil = new THREE.DirectionalLight(0xffd49a, 3.6); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048);
  const o = soleil.shadow.camera; o.left = o.bottom = -90; o.right = o.top = 90; o.near = 1; o.far = 500; soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.05;
  scene.add(soleil, soleil.target);
  const n = 400, g = new THREE.PlaneGeometry(4000, 4000, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  const teintes = { ville: 0xc79a63, olivier: 0x9d9a5c, steppe: 0xc4a566, cote: 0xdcc08c, sebkha: 0xeee6d8, montagne: 0xa98a68, dune: 0xe2b36c };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, hauteurAnalytique(x, z)); k.set(teintes[biome(x, z)]).multiplyScalar(0.92 + ((i * 7) % 5) * 0.03); k.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); sol.receiveShadow = true; scene.add(sol);
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2f8f9c })); scene.add(mer);
  const rien = () => 0, ctx = {
    scene, camera, renderer, temps, qualite: { niveau: 2, ombres: true },
    terrain: { hauteur: hauteurAnalytique, biome, LIEUX, PISTES, normale: (x, z, v) => v.set(0, 1, 0) },
    collisions: { ajouterBoite: rien, ajouterCylindre: rien, retirer: rien },
  };
  const t0 = performance.now();
  if (quoi !== 'lieux') tunis = creerTunis(ctx);
  const t1 = performance.now();
  if (quoi !== 'tunis') lieux = creerLieux(ctx);
  console.info(`Tunis ${Math.round(t1 - t0)} ms, lieux ${Math.round(performance.now() - t1)} ms`, JSON.stringify(tunis?.statistiques), JSON.stringify(lieux?.statistiques));
  maj = dt => { tunis?.maj(dt); lieux?.maj(dt); };
}

function rendre(dt) {
  temps.ecoule += dt; temps.dt = dt; maj(dt);
  if (soleil) { const a = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize().multiplyScalar(45).add(camera.position); a.y = Math.min(a.y, 40); soleil.target.position.copy(a); soleil.position.copy(a).add(new THREE.Vector3(-0.75, 0.52, 0.5).multiplyScalar(220)); }
  renderer.render(scene, camera);
}

/** Pilotage par les tests : place la caméra, rend quelques images, renvoie les compteurs. */
window.maquette = {
  pret: true, THREE, camera, scene, temps, tunis, lieux, damas, auto: true,
  vue(pos, cible, champ = 62, images = 3) {
    this.auto = false; camera.fov = champ; camera.updateProjectionMatrix(); camera.position.set(...pos); camera.lookAt(...cible);
    for (let i = 0; i < images; i++) rendre(0.3);
    const cone = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let appels = 0, triangles = 0;
    for (const g of [tunis?.groupe, lieux?.groupe, damas?.scene]) g?.traverseVisible(o => { if (o.isMesh && (!o.frustumCulled || cone.intersectsObject(o))) { appels++; triangles += Math.min(o.geometry.drawRange.count, (o.geometry.index ?? o.geometry.attributes.position).count) / 3 * (o.count ?? 1); } });
    const niveaux = {}; tunis?.morceaux.forEach(m => { if (m.o.visible && cone.intersectsObject(m.o)) niveaux[m.niveau] = (niveaux[m.niveau] ?? 0) + Math.round(m.g.drawRange.count / 3); });
    return { appels, niveaux, triangles: Math.round(triangles), total: renderer.info.render.calls };
  },
  chrono(n = 40) { const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { rendre(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; },
};

// Vol libre : glisser pour regarder, ZQSD ou WASD pour avancer, A et E pour descendre et monter, Maj pour accélérer.
const touches = new Set(); let lacet = -2.2, tangage = -0.2;
camera.position.set(60, 40, 90);
if (damas) { const v = damas.ancres.cameras.rempart; camera.position.copy(v.position); lacet = Math.atan2(v.position.x - v.cible.x, v.position.z - v.cible.z); tangage = 0; }
addEventListener('keydown', e => touches.add(e.code)); addEventListener('keyup', e => touches.delete(e.code));
addEventListener('pointermove', e => { if (e.buttons) { lacet -= e.movementX * 0.004; tangage = Math.max(-1.5, Math.min(1.5, tangage - e.movementY * 0.004)); } });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
let avant = performance.now(); const v = new THREE.Vector3();
renderer.setAnimationLoop(t => {
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
  if (!window.maquette.auto) return;
  const T = c => (touches.has(c) ? 1 : 0), vit = (T('ShiftLeft') ? 60 : 12) * dt;
  camera.rotation.set(tangage, lacet, 0, 'YXZ');
  v.set(T('KeyD') - T('KeyA'), T('KeyE') - T('KeyQ'), T('KeyS') - T('KeyW')).multiplyScalar(vit).applyEuler(camera.rotation); camera.position.add(v);
  rendre(Math.max(0, dt));
});
