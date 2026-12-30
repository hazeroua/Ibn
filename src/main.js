/**
 * Assemblage du jeu : crée le contexte partagé, charge les modules, puis lance la boucle.
 * Paramètres d'URL : ?test=1 (ni souris capturée ni prologue), &x= &z= &angle= &heure= &qualite=
 */
import * as THREE from 'three';
import './coeur/brume.js'; // greffe brume et lumière sur Three.js : avant tout matériau
import { creerRendu } from './coeur/rendu.js';
import { suivreEnvois, rendreFormes, surveillerCarte } from './coeur/optique/memoire.js';
import { souderMonde } from './coeur/optique/souder.js';
import { rendreImages } from './coeur/optique/images.js';
import { creerEvenements } from './coeur/evenements.js';
import { creerEntrees } from './coeur/entrees.js';
import { creerCollisions } from './coeur/collisions.js';
import { creerCamera } from './coeur/camera.js';
import { creerTemps, creerSauvegarde, creerQualite, creerBoucle } from './coeur/systeme.js';
import { creerParticules } from './coeur/particules.js';
import { creerFaune } from './faune/faune.js';
import { importer } from './coeur/remplacants.js';
import { creerTerrain, hauteur } from './monde/terrain.js';
import { creerCiel } from './monde/ciel.js';
import { creerAtmosphere } from './monde/atmosphere.js';
import { creerEau } from './monde/eau.js';
import { creerVegetation } from './monde/vegetation.js';
import { floreFormes, envoyerFlore } from './coeur/flore.js';
import { annoncerPhotos } from './coeur/flore_lots.js';
import { prechauffer, annoncerRaides } from './coeur/prechauffe.js';
import { attendre } from './coeur/programmes.js';
import { annoncerPierres } from './monde/sol_pierres.js';
import { reliefsPrets } from './personnages/corps/reliefs.js';
import { etoffesPretes } from './personnages/corps/etoffes.js';
import { uClarte } from './coeur/brume.js';
import { creerJoueur } from './personnages/joueur.js';
import { creerMonture } from './personnages/monture.js';
import { creerPnj } from './personnages/pnj.js';
import { preparerLampe } from './coeur/lanterne_lumiere.js';
import { trierOmbres } from './coeur/ombres.js';
import { MODULES, MOTS } from './regions/modules.js';
import { CLE_PARTIE, EN_IFRIQIYA, HISTOIRE } from './regions/region.js';
import { creerLangue, tr } from './langue/langue.js';

const params = new URLSearchParams(location.search);
const TEST = params.get('test') === '1';
const ecran = document.getElementById('chargement');
const barre = document.getElementById('avance');
const etape = document.getElementById('etape');

function avancement(part, texte) {
  if (barre) barre.style.transform = `scaleX(${Math.min(1, part)})`;
  if (texte && etape) etape.textContent = tr(texte);
  return new Promise((r) => setTimeout(r));
}

function creerEcran() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.id = 'jeu';
  renderer.domElement.tabIndex = 0;
  renderer.info.autoReset = false;
  renderer.debug.checkShaderErrors = TEST && !params.has('rapide'); // relire le journal de chaque programme coûte des secondes : réservé aux essais
  document.body.prepend(renderer.domElement);
  return renderer;
}

async function lancer() {
  suivreEnvois(); const renderer = creerEcran(), rendu = creerRendu(renderer).brancher(); // toute image passe par la chaîne : cinématiques et monde
  surveillerCarte(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 12000);
  scene.add(camera);
  const evenements = creerEvenements();
  const ctx = {
    THREE, scene, camera, renderer, evenements,
    test: TEST, enPause: false, sceneActive: null,
    qualite: creerQualite(renderer, evenements),
    temps: creerTemps(evenements, 16.4),
    sauvegarde: creerSauvegarde(CLE_PARTIE),
    entrees: creerEntrees(renderer.domElement, { test: TEST }),
  };
  ctx.rendu = rendu; rendu.regler(ctx.qualite.niveau);
  ctx.langue = await creerLangue(ctx); // avant le premier mot affiché
  evenements.on('qualite', (q) => rendu.regler(q.niveau));
  window.IBN = ctx;
  if (params.has('qualite')) ctx.qualite.regler(+params.get('qualite'));
  if (params.has('heure')) ctx.temps.reglerHeure(+params.get('heure'));

  ctx.lampe = preparerLampe(renderer, scene); scene.userData.lanterne = true; // la lumière de la lanterne, prête dès le début
  ctx.ombres = trierOmbres(renderer, scene, camera, ctx);
  annoncerPierres(renderer); annoncerPhotos(renderer); const annoncer = () => rendu.demander(scene, camera); // la carte graphique travaille pendant que le monde se construit

  await avancement(0.03, 'On dessine la côte et les montagnes…');
  ctx.collisions = creerCollisions(hauteur);
  if (MODULES.priere) Promise.all([importer('../personnages/priere/foule_priere.js'), importer('../personnages/priere/rangs.js')]).then(([f, r]) => f?.avancerModeles(r.HABITS_PRIERE)).catch((e) => console.error('Prière, en avance :', e));
  ctx.terrain = await creerTerrain(ctx, (t) => avancement(0.03 + t * 0.37));
  await avancement(0.42, 'On allume le ciel…');
  ctx.ciel = creerCiel(ctx);
  ctx.atmosphere = creerAtmosphere(ctx, rendu);
  ctx.eau = creerEau(ctx);
  await avancement(0.48, 'On plante les oliviers…');
  await floreFormes;
  ctx.vegetation = creerVegetation(ctx);
  ctx.particules = creerParticules(ctx);

  annoncer();
  await avancement(0.56, 'Abd al-Rahman enfile ses babouches…');
  ctx.cameraJeu = creerCamera(ctx);
  ctx.joueur = await creerJoueur(ctx);
  ctx.cheval = await creerMonture(ctx);
  ctx.pnj = await creerPnj(ctx);
  ctx.faune = creerFaune(ctx);

  /** Charge un module et appelle sa fabrique ; son absence ne casse rien. */
  async function module(chemin, fabrique) {
    const m = await importer(chemin);
    if (!m?.[fabrique]) return [null, m];
    try { return [await m[fabrique](ctx), m]; } catch (e) { console.error(`${fabrique} :`, e); return [null, m]; }
  }
  annoncer();
  await avancement(0.62, MOTS.ville);
  const [tunis, mTunis] = await module(...MODULES.ville);
  ctx.tunis = tunis;
  ctx.ANCRES = tunis?.ANCRES ?? mTunis?.ANCRES ?? null;
  annoncer();
  await avancement(0.76, MOTS.lieux);
  const [lieux, mLieux] = MODULES.lieux ? await module(...MODULES.lieux) : [null, null];
  ctx.lieux = lieux;
  try { ctx.traces = ctx.vegetation.semerTraces(); } catch (e) { console.error('Traces :', e); } // après les lieux : elles les évitent
  ctx.ANCRES_LIEUX = lieux?.ANCRES_LIEUX ?? mLieux?.ANCRES_LIEUX ?? null;
  annoncer();
  await avancement(0.86, 'On accorde l’oud…');
  [ctx.interface] = await module('../interface/interface.js', 'creerInterface');
  [ctx.son] = await module('../audio/son.js', 'creerSon');
  [ctx.recit] = await module(...MODULES.recit);
  [ctx.voyage] = await module('../voyage/voyage.js', 'creerVoyage');
  [ctx.sac] = await module('../coeur/sac.js', 'creerSac');
  [ctx.lanterne] = await module('../coeur/lanterne.js', 'creerLanterne');

  brancherReglages(ctx);
  placerDepart(ctx);
  if (ctx.ANCRES?.rues) ctx.pnj.creerFoule(ctx.ANCRES.rues);
  if (MODULES.priere) [ctx.priere] = await module(...MODULES.priere); // après la foule : elle suspend ses occupations à l'appel

  if (MODULES.priere && ctx.tunis?.maisons) [ctx.vivant] = await module('../vivant/vivant.js', 'creerVivant'); // le temps qu'il fait et les jours, après tous ceux qu'ils animent

  annoncer(); annoncerRaides(ctx);
  const batis = [ctx.tunis?.groupe, ctx.lieux?.groupe], soudure = souderMonde(batis).catch((e) => console.warn('Soudure :', e.message)); // trois fois moins de sommets, dans d'autres fils
  evenements.une('releves-finis', () => { for (const o of batis) if (o) rendreFormes(o); rendreImages(renderer).catch((e) => console.warn('Images :', e.message)); }); // la copie en mémoire vive s'en va quand plus personne ne la relit
  await avancement(0.92, 'On ouvre les portes de la ville…');
  await envoyerFlore(renderer, (t) => avancement(0.92 + t * 0.05));
  ctx.vegetation.photographier(renderer); ctx.tunis?.arbres?.photographier(renderer); ctx.lieux?.arbres?.photographier(renderer);
  const boucle = creerBoucle((dt, reel) => image(ctx, dt, reel));
  await Promise.all([reliefsPrets, etoffesPretes]); for (let i = 0; i < 200 && ctx.tunis && !uClarte.prete; i++) await new Promise((r) => setTimeout(r, 25)); // ce qui se calcule dans d'autres fils arrive avant la partie
  await attendre(renderer, (t) => avancement(0.96 + t * 0.01)); await soudure;
  image(ctx, 1 / 60, 1 / 60);
  await avancement(0.97, 'On répète une dernière fois…');
  await prechauffer(ctx, (t) => avancement(0.97 + t * 0.03));
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  boucle.demarrer();
  ctx.boucle = boucle;
  let neuve = false; try { neuve = sessionStorage.getItem('ibn.neuve') === '1'; sessionStorage.removeItem('ibn.neuve'); } catch { /* stockage indisponible */ }
  if (neuve && HISTOIRE) await ctx.recit?.moteur?.cinematiques?.preparer('prologue').catch(() => {}); // on vient de choisir « Nouvelle partie » : pas de second écran titre
  await avancement(1, '');
  setTimeout(() => { ecran?.classList.add('parti'); setTimeout(() => ecran?.remove(), 1300); }, TEST ? 0 : 250);
  ctx.pret = true;
  evenements.emettre('pret', ctx);
  if (ctx.recit && !(TEST && !params.has('recit'))) {
    const balade = !HISTOIRE && EN_IFRIQIYA, premiere = balade && !ctx.recit.aUneSauvegarde;
    if (premiere) ctx.sauvegarde.ecrire('recit', { etape: 'libre' }); // rien de vécu, rien de su : la place de la Zitouna, à neuf heures
    try {
      await ctx.recit.demarrer(balade || ctx.voyage?.retour ? { continuer: true } : neuve ? { nouvelle: true } : undefined);
      if (premiere) ctx.interface?.aide([['C', 'observer'], ['Tab', 'Carnet'], ['M', 'carte'], ['H', 'siffler Barq'], ['X', 's’asseoir']], 14);
    } catch (e) { console.error('Récit :', e); }
  }
}

function placerDepart(ctx) {
  const a = ctx.ANCRES?.bab_jedid;
  const x = params.has('x') ? +params.get('x') : 2, z = params.has('z') ? +params.get('z') : a ? a.z + 24 : 178;
  const angle = params.has('angle') ? +params.get('angle') : 0;
  if (ctx.voyage?.placer?.(params)) return; // hors d'Ifriqiya, c'est le voyage qui dit où l'on arrive
  ctx.joueur.teleporter(x, z, angle);
  const b = ctx.ANCRES?.barq_attache;
  if (b && !TEST) ctx.cheval.teleporter(b.x, b.z, b.angle, b.y);
  else ctx.cheval.teleporter(x + Math.cos(angle) * -3.4 + Math.sin(angle) * 2, z + Math.sin(angle) * 3.4 + Math.cos(angle) * 2, angle + 0.5);
}

/** Relie les réglages de l'interface au cœur. Sensibilité : 0 à 1, 0,5 = normale. */
function brancherReglages(ctx) {
  const appliquer = (r) => {
    if (typeof r.sensibilite === 'number') ctx.entrees.sensibilite = 0.3 + 1.4 * r.sensibilite;
    if (typeof r.inverserY === 'boolean') ctx.entrees.inverserY = r.inverserY;
  };
  try { appliquer(JSON.parse(localStorage.getItem('ibn.reglages')) ?? {}); } catch { /* réglages par défaut */ }
  ctx.evenements.on('reglages', (r) => {
    appliquer(r);
    if (r.change === 'qualite') ctx.qualite.regler(r.qualite >= 2 ? 'auto' : r.qualite);
  });
  ctx.evenements.on('pause', (v) => { ctx.enPause = !!v; });
}

let horlogeSon = 0, horlogeSauvegarde = 0;
const enErreur = new Set();
/** Une erreur dans un module n'arrête pas le jeu ; on la signale une seule fois. */
function vivre(nom, objet, dt) {
  if (!objet?.maj) return;
  try { objet.maj(dt); } catch (e) {
    if (!enErreur.has(nom + e.message)) { enErreur.add(nom + e.message); console.error(`maj de « ${nom} » :`, e); }
  }
}

function image(ctx, dt, reel) {
  dt *= ctx.ralenti ?? 1; // le sac ouvert ralentit le monde
  ctx.renderer.info.reset();
  ctx.entrees.maj(dt);
  if (!ctx.enPause) {
    ctx.temps.avancer(dt);
    vivre('récit', ctx.recit, dt);
    vivre('prière', ctx.priere, dt);
    vivre('vivant', ctx.vivant, dt);
    vivre('joueur', ctx.joueur, dt);
    vivre('cheval', ctx.cheval, dt);
    vivre('personnages', ctx.pnj, dt);
    vivre('tunis', ctx.tunis, dt);
    vivre('lieux', ctx.lieux, dt);
    vivre('caméra', ctx.cameraJeu, dt);
    vivre('ciel', ctx.ciel, dt);
    vivre('atmosphère', ctx.atmosphere, dt);
    vivre('eau', ctx.eau, dt);
    vivre('faune', ctx.faune, dt);
    vivre('particules', ctx.particules, dt);
    vivre('terrain', ctx.terrain, dt);
    vivre('végétation', ctx.vegetation, dt);
    vivre('traces', ctx.traces, dt);
    vivre('lanterne', ctx.lanterne, dt);
    vivre('voyage', ctx.voyage, dt);
    ctx.ciel.placerOmbres();
    if ((horlogeSon -= dt) < 0) {
      horlogeSon = 1.5;
      const p = ctx.joueur.position;
      ctx.son?.ambiance?.(ctx.terrain.biome(p.x, p.z), ctx.temps.heure);
    }
    if ((horlogeSauvegarde -= reel) < 0) { horlogeSauvegarde = 10; if (MODULES.sauvegarde && !TEST && ctx.temps.ecoule > 20) sauver(ctx); }
  }
  vivre('sac', ctx.sac, reel);
  vivre('interface', ctx.interface, dt);
  vivre('son', ctx.son, dt);
  if (ctx.recit?.demarre || !ctx.recit?.occupe) ctx.qualite.mesurer(reel); // pas sur le titre : on y prépare le film, et changer la netteté arrête l'image
  // Une cinématique peut afficher sa propre scène en posant ctx.sceneActive
  ctx.renderer.render(ctx.sceneActive ?? ctx.scene, ctx.cameraActive ?? ctx.camera);
  ctx.entrees.finImage();
}

/** Hors de Tunis, mémorise où l'on en est (relu par voyage.js) ; à Tunis, c'est le récit qui s'en charge. */
function sauver(ctx) {
  const p = ctx.joueur.position, c = ctx.cheval;
  ctx.sauvegarde.ecrire(MODULES.sauvegarde, {
    x: p.x, y: p.y, z: p.z, angle: ctx.joueur.angle, heure: ctx.temps.heure, jour: ctx.temps.jour,
    cheval: { x: c.position.x, z: c.position.z, angle: c.angle }, aCheval: ctx.joueur.aCheval,
  });
}

lancer().catch((e) => {
  console.error(e);
  if (etape) etape.textContent = /webgl/i.test(e.message)
    ? tr('Votre navigateur n’arrive pas à ouvrir l’affichage 3D (WebGL). Essayez Edge, Chrome ou Firefox à jour.')
    : tr(`Le jeu n’a pas pu démarrer : ${e.message}`);
});
