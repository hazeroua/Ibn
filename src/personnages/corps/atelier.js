// Visionneuse (atelier.html). Paramètres d'URL : modele, vitesse, tourne, geste, graine, detail, etat, angle, nu, jour.
// De nuit par défaut : une seule flamme de côté, c'est ainsi que l'on juge un visage.
// window.atelier.planche(cellules) dessine une planche-contact, utile aux captures.
import * as THREE from 'three';
import { creerHumain, creerFoule, NOMS_TENUES, NOMS_GESTES } from '../humain.js';

const autres = {};
for (const f of ['cheval', 'dromadaire', 'animaux']) {
  try { Object.assign(autres, await import(`../${f}.js`)); } catch (e) { console.warn(f, e.message); }
}
const BETES = {
  cheval: autres.creerCheval, dromadaire: autres.creerDromadaire, ane: autres.creerAne, chevre: autres.creerChevre,
  mouton: autres.creerMouton, chat: autres.creerChat, flamant: autres.creerFlamant, poule: autres.creerPoule,
};
const GESTES_BETES = ['cabrer', 'hennir', 'brouter', 'coucher'];

const rendu = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
rendu.setPixelRatio(Math.min(devicePixelRatio, 1.5));
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFShadowMap;
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.toneMappingExposure = 1.05;
document.body.appendChild(rendu.domElement);

const scene = new THREE.Scene();
const ciel = new THREE.HemisphereLight('#7f8fb0', '#4a3a2a', 0.7), lune = new THREE.DirectionalLight('#7f9fd8', 0.5);
lune.position.set(2, 2, -3);
scene.add(ciel, lune);
const soleil = new THREE.DirectionalLight('#ffc890', 2.6);
soleil.position.set(4, 6, 5);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 22 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.02;
const flamme = new THREE.SpotLight('#ffa560', 60, 0, 0.75, 0.8, 2);
flamme.position.set(-2.2, 1.6, 2); flamme.target.position.set(0, 1.1, 0); flamme.castShadow = true;
flamme.shadow.mapSize.set(2048, 2048); flamme.shadow.bias = -0.0004; flamme.shadow.normalBias = 0.004; flamme.shadow.camera.near = 0.3; flamme.shadow.camera.far = 12;
scene.add(soleil, soleil.target, flamme, flamme.target);
/** Passe de la nuit (une flamme) à une fin de jour rasante. */
function eclairer(jour) {
  soleil.visible = jour; flamme.visible = !jour; ciel.intensity = jour ? 0.9 : 0.1; lune.intensity = jour ? 0 : 0.5;
  scene.background = new THREE.Color(jour ? '#3a352e' : '#020203');
}
const sol = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: '#3a3026', roughness: 1 }));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true;
scene.add(sol);
// Repères au sol qui défilent : le moindre glissement de pied saute aux yeux.
const reperes = new THREE.Group();
for (let i = -12; i <= 12; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.05), new THREE.MeshStandardMaterial({ color: '#57472f', roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.003, i); m.receiveShadow = true; reperes.add(m);
}
scene.add(reperes);
const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 80);

/** Crée un sujet : humain, bête, « cavalier », « meharee » ou « foule ». */
function creerSujet(modele, options = {}) {
  const groupe = new THREE.Group();
  if (modele === 'cavalier' || modele === 'meharee') {
    const bete = (modele === 'cavalier' ? BETES.cheval : BETES.dromadaire)({ selle: true, ...options }), h = creerHumain({ detail: options.detail, tenue: options.tenue || (modele === 'cavalier' ? 'etudiant' : 'nomade') });
    groupe.add(bete.groupe); bete.selle.add(h.groupe);
    return { groupe, bete, humain: h, haut: 1.5, loin: 9, maj(dt, e) { bete.maj(dt, e); h.maj(dt, { ...e, monte: bete.cavalier }); } };
  }
  if (modele === 'foule') {
    const l = [];
    for (let i = 0; i < 60; i++) l.push({ tenue: NOMS_TENUES[i % 9], x: ((i % 10) - 4.5) * 0.9, z: -Math.floor(i / 10) * 1.3, angle: i * 1.7, vitesse: i % 3 ? 1.3 : 0 });
    const f = creerFoule(l);
    groupe.add(f.groupe);
    return { groupe, haut: 1, loin: 16, maj: (dt) => f.maj(dt) };
  }
  if (BETES[modele]) {
    const b = BETES[modele](options);
    groupe.add(b.groupe);
    const h = b.hauteur || 1.6;
    return { groupe, bete: b, haut: h * 0.5, loin: h * 4.6 + 0.4, maj: (dt, e) => b.maj(dt, e) };
  }
  const h = creerHumain({ tenue: modele, ...options });
  groupe.add(h.groupe);
  return { groupe, humain: h, haut: 0.93, loin: 4.6, maj: (dt, e) => h.maj(dt, e) };
}

function agir(s, nom, o) {
  if (!nom) { if (s.humain) s.humain.geste(null); return; }
  if (GESTES_BETES.includes(nom)) { if (s.bete && s.bete[nom]) s.bete[nom](true); } else if (s.humain) s.humain.geste(nom, o);
}

// ——— Planche-contact ———
/**
 * cellules : [{ modele, options, etat, geste, boucle, regard, parler, humeur, avant, angle, haut, loin, plonge }]
 * `avant` : secondes simulées avant la photo ; `angle` : orbite de la caméra (0 = de face).
 */
function planche(cellules, colonnes, lc, hc) {
  arret = true;
  if (sujet) scene.remove(sujet.groupe);
  const lignes = Math.ceil(cellules.length / colonnes);
  rendu.setPixelRatio(1); rendu.setSize(colonnes * lc, lignes * hc);
  rendu.setScissorTest(true);
  const garde = new Map();
  let i = 0, tris = 0;
  for (const c of cellules) {
    const cle = c.suite || 'x' + i;
    let s = garde.get(cle);
    if (!s) {
      s = creerSujet(c.modele, c.options); garde.set(cle, s);
      s.d = 0;
      if (c.geste) agir(s, c.geste, c.boucle === undefined ? {} : { boucle: c.boucle });
      if (s.humain) { if (c.regard) s.humain.regarder(new THREE.Vector3(...c.regard)); s.humain.parler(!!c.parler); s.humain.humeur(c.humeur); }
    }
    scene.add(s.groupe);
    const n = Math.max(1, Math.round((c.avant ?? 1) * 60));
    for (let k = 0; k < n; k++) { scene.updateMatrixWorld(); const e = c.etat || {}; s.maj(1 / 60, typeof c.vy === 'object' ? { ...e, vy: c.vy[0] + ((c.vy[1] - c.vy[0]) * k) / n } : e); s.d += (e.vitesse || 0) / 60; }
    reperes.position.z = -(s.d % 1);
    s.groupe.position.y = c.leve || 0;
    const col = i % colonnes, lig = Math.floor(i / colonnes);
    rendu.setViewport(col * lc, (lignes - 1 - lig) * hc, lc, hc); rendu.setScissor(col * lc, (lignes - 1 - lig) * hc, lc, hc);
    cadrer(s, c.angle ?? 0, c.loin ?? s.loin, c.haut ?? s.haut, c.plonge ?? 0.16, lc / hc);
    rendu.render(scene, camera);
    tris = Math.max(tris, rendu.info.render.triangles);
    scene.remove(s.groupe);
    i++;
  }
  return tris;
}
function cadrer(s, a, loin, haut, plonge, aspect) {
  camera.aspect = aspect; camera.updateProjectionMatrix();
  camera.position.set(Math.sin(a) * Math.cos(plonge) * loin, haut + Math.sin(plonge) * loin, Math.cos(a) * Math.cos(plonge) * loin);
  camera.lookAt(0, haut, 0);
}

// ——— Visionneuse interactive ———
const q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
let sujet = null, arret = false, etatNom = q.get('etat') || 'libre', graine = +(q.get('graine') || 1), detail = +(q.get('detail') ?? 2), modele = q.get('modele') || 'etudiant';
let angle = +(q.get('angle') || 0.5), plonge = 0.16, zoom = 1, tempsSaut = 0;
const etat = { vitesse: +(q.get('vitesse') || 0), tourne: +(q.get('tourne') || 0), auSol: true, vy: 0, assis: false, grimpe: false };
$('vitesse').value = etat.vitesse; $('tourne').value = etat.tourne;
if (q.has('nu')) document.body.classList.add('nu');

function choisir(m) {
  if (sujet) { scene.remove(sujet.groupe); if (sujet.humain) sujet.humain.liberer(); }
  modele = m;
  sujet = creerSujet(m, { graine, detail });
  scene.add(sujet.groupe);
  document.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('actif', b.dataset.m === m));
}
const bouton = (parent, texte, fn, m) => { const b = document.createElement('button'); b.textContent = texte; if (m) b.dataset.m = m; b.onclick = () => fn(b); $(parent).append(b); };
for (const n of NOMS_TENUES) bouton('humains', n, () => choisir(n), n);
bouton('humains', 'foule', () => choisir('foule'), 'foule');
for (const n in BETES) if (BETES[n]) bouton('betes', n, () => choisir(n), n);
if (BETES.cheval) bouton('betes', 'cavalier', () => choisir('cavalier'), 'cavalier');
if (BETES.dromadaire) bouton('betes', 'méharée', () => choisir('meharee'), 'meharee');
for (const [n, f] of Object.entries({ libre: 'debout', assis: 'assis au sol', siege: 'sur un siège', grimpe: 'grimper' })) bouton('etats', f, () => { etatNom = n; });
bouton('etats', 'sauter', () => { tempsSaut = 0.001; });
bouton('etats', 'parler', (b) => sujet.humain && sujet.humain.parler(b.classList.toggle('actif')));
bouton('etats', 'me regarder', (b) => sujet.humain && sujet.humain.regarder(b.classList.toggle('actif') ? camera : null));
bouton('gestes', 'aucun', () => agir(sujet, null));
for (const n of [...NOMS_GESTES, ...GESTES_BETES]) bouton('gestes', n.replace('_', ' '), () => agir(sujet, n));
let jour = q.has('jour'); eclairer(jour);
bouton('etats', 'jour ou nuit', () => eclairer(jour = !jour));
$('graine').onclick = () => { graine++; choisir(modele); };
const NIVEAUX = ['Détail : foule', 'Détail : moyen', 'Détail : proche'];
$('detail').textContent = NIVEAUX[detail];
$('detail').onclick = () => {
  detail = (detail + 2) % 3; $('detail').textContent = NIVEAUX[detail];
  for (const s of [sujet.humain, sujet.bete]) if (s && s.reglerDetail) s.reglerDetail(detail);
};
$('vitesse').oninput = (e) => { etat.vitesse = +e.target.value; };
$('tourne').oninput = (e) => { etat.tourne = +e.target.value; };
rendu.domElement.onpointermove = (e) => { if (e.buttons) { angle -= e.movementX * 0.008; plonge = Math.min(1.3, Math.max(-0.05, plonge + e.movementY * 0.006)); } };
rendu.domElement.onwheel = (e) => { zoom = Math.min(3, Math.max(0.2, zoom * (1 + e.deltaY * 0.001))); };
const tailler = () => { if (!arret) { rendu.setSize(innerWidth, innerHeight); } };
addEventListener('resize', tailler); tailler();

choisir(modele);
if (q.get('geste')) agir(sujet, q.get('geste'));
let avant = performance.now(), chrono = 0;
rendu.setAnimationLoop((t) => {
  if (arret) return;
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
  if (tempsSaut) {
    tempsSaut += dt; etat.vy = 4.4 - 9.8 * tempsSaut;
    const y = 4.4 * tempsSaut - 4.9 * tempsSaut ** 2; etat.auSol = y <= 0;
    sujet.groupe.position.y = Math.max(0, y);
    if (y <= 0) { tempsSaut = 0; etat.vy = 0; }
  }
  etat.assis = etatNom === 'assis' ? true : etatNom === 'siege' ? 0.45 : false; etat.grimpe = etatNom === 'grimpe';
  sujet.maj(dt, etat);
  reperes.position.z = (reperes.position.z - etat.vitesse * dt) % 1;
  cadrer(sujet, angle, sujet.loin * zoom, sujet.haut, plonge, innerWidth / innerHeight);
  rendu.render(scene, camera);
  chrono += dt;
  if (chrono > 0.3) { chrono = 0; $('lv').textContent = etat.vitesse.toFixed(1); $('info').textContent = `${rendu.info.render.triangles} triangles, ${rendu.info.render.calls} appels (ombres comprises)`; }
});
window.atelier = { planche, creerSujet, scene, rendu, THREE, pret: true };
