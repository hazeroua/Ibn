/**
 * Un ctx minimal mais fidèle au contrat, pour jouer l'interface et le récit seuls.
 * Le terrain vient du vrai module s'il est là ; tout le reste est simulé.
 */
import * as THREE from 'three';

const LIEUX_SECOURS = Object.fromEntries([
  ['tunis', 'Tunis', 0, 0, 230], ['lac', 'Lac de Tunis', 620, 40, 190], ['carthage', 'Carthage', 1150, -750, 110], ['sebkha', 'Sebkha', -750, -520, 260],
  ['oliveraie', 'Oliveraies', -350, 330, 150], ['village', 'L’Ariana', -180, -640, 80], ['puits', 'Le Vieux Puits', -420, 640, 45], ['aqueduc', 'Aqueduc', -560, 950, 60],
  ['montagne', 'Djebel Zaghouan', -1000, 1550, 200], ['campement_armee', 'Bivouac', -980, 720, 90], ['marabout', 'Marabout', 360, 470, 30], ['nomades', 'Awlad Mhalhal', 640, 940, 80], ['oasis', 'Oasis', 1180, 1280, 110],
].map(([id, nom, x, z, rayon]) => [id, { id, nom, x, z, rayon }]));

function evenements() {
  const m = new Map();
  return {
    on(n, f) { if (!m.has(n)) m.set(n, new Set()); m.get(n).add(f); return () => m.get(n).delete(f); },
    emettre(n, d) { for (const f of [...(m.get(n) || [])]) f(d); },
  };
}

/** @param {{renderer?:THREE.WebGLRenderer}} o */
export async function creerCtxSimule({ canvas } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 6000);
  scene.background = new THREE.Color('#e9b87a'); scene.fog = new THREE.Fog('#e9b87a', 120, 1800);
  const soleil = new THREE.DirectionalLight('#ffd9a0', 3); soleil.position.set(-300, 200, 120);
  scene.add(soleil, new THREE.HemisphereLight('#9fb4e0', '#c98f52', 1.4));

  let relief = null;
  try { relief = await import('/src/coeur/relief.js'); } catch { /* le vrai relief n'est pas encore écrit */ }
  const haut = relief?.hauteurAnalytique || ((x, z) => (Math.hypot(x, z) < 230 ? 12 : 9 + 5 * Math.sin(x * 0.004) * Math.cos(z * 0.005) - Math.max(0, (x - 1500) * 0.05)));
  const terrain = { hauteur: haut, biome: relief?.biome || (() => 'steppe'), normale: (x, z, c) => c.set(0, 1, 0), LIEUX: relief?.LIEUX || LIEUX_SECOURS, PISTES: relief?.PISTES };

  const g = new THREE.PlaneGeometry(4000, 4000, 200, 200).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, haut(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#d9ad68' })));

  const ev = evenements(), position = new THREE.Vector3(60, haut(60, 0), 0), corps = new THREE.Group();
  const bloc = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1), new THREE.MeshLambertMaterial({ color: '#2f6f8f' })); bloc.position.y = 0.85; corps.add(bloc); scene.add(corps);
  const ctx = {
    scene, camera, renderer, terrain, evenements: ev, qualite: { niveau: 1, ombres: false },
    temps: { heure: 17, jour: 1, vitesse: 1, dt: 0, ecoule: 0, reglerHeure(h) { this.heure = h; } },
    entrees: { avant: 0, cote: 0, courir: false, saut: false, action: false, monter: false, siffler: false, observer: false, carnet: false, carte: false, pause: false, passer: false, valider: false, annuler: false, choix: 0, regardX: 0, regardY: 0, gele: false, geler(b) { this.gele = b; } },
    collisions: { sol: (x, y, z) => Math.max(haut(x, z), y - 0.6), ajouterBoite: () => 0, ajouterCylindre: () => 0, retirer() {}, rayon: (o, d, l) => l, deplacer: () => ({ auSol: true, mur: false }) },
    joueur: { groupe: corps, position, angle: 0, vitesse: 0, etat: 'libre', aCheval: false, fige: false,
      teleporter(x, z, angle = 0, y) { position.set(x, y ?? haut(x, z), z); this.angle = angle; }, figer(b) { this.fige = b; }, monter() { this.aCheval = true; ev.emettre('monter'); }, descendre() { this.aCheval = false; }, jouerGeste() {} },
    cheval: { groupe: new THREE.Group(), position: new THREE.Vector3(46, 12, -24), allure: 'arret', endurance: 1, venir() {}, teleporter(x, z) { this.position.set(x, haut(x, z), z); } },
    cameraJeu: { cible: null, prise: false, prendre() { this.prise = true; }, reprendre() { this.prise = false; } },
  };
  const pnj = new Map();
  ctx.pnj = {
    creer(o) { const groupe = new THREE.Group(); groupe.position.set(o.x, o.y ?? haut(o.x, o.z), o.z); const q = { ...o, groupe, position: groupe.position, humain: null }; pnj.set(o.id, q); return q; },
    obtenir: (id) => pnj.get(id), retirer: (id) => pnj.delete(id),
  };
  window.addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  /** Caméra de démonstration : derrière le joueur, à hauteur d'épaule. */
  ctx.placerCamera = () => { if (ctx.cameraJeu.prise) return; const a = ctx.joueur.angle; corps.position.copy(position); corps.rotation.y = a; camera.position.set(position.x - Math.sin(a) * 6, position.y + 2.6, position.z - Math.cos(a) * 6); camera.lookAt(position.x, position.y + 1.5, position.z); camera.updateMatrixWorld(); };
  return ctx;
}
