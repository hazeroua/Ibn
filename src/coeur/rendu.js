/**
 * Chaîne d'image du jeu, en lumière réelle (HDR) : scène → air (occlusion, fumée, rais) → éclat → flou → étalonnage.
 *
 *   const rendu = creerRendu(renderer, { niveau: 2 });
 *   rendu.render(scene, camera)          même appel que renderer.render
 *   rendu.brancher()                     ou bien : tous les renderer.render(...) à l'écran passent par la chaîne
 *   rendu.ambiance('tente', 1.5)         'tente' | 'nuit' | 'dore' | 'jour' | 'souk' | 'nuit_monde', fondu en secondes
 *   rendu.adapter()                      l'œil s'habitue d'un coup à la prochaine image (après un saut dans l'espace ou le temps)
 *   rendu.regler(0 | 1 | 2)              bas (sans air ni flou), moyen, haut (anticrénelage matériel)
 *   rendu.profondeur({ foyer, ouverture })   cinématiques ; foyer en mètres (0 = tout seul, au centre), ouverture f/x ; null coupe
 *   rendu.preparer(scene, camera)        compile et fabrique les reflets avant de lever le rideau (promesse)
 *
 * Une scène peut porter ses propres réglages, lus à chaque image dans `scene.userData` :
 *   ambiance    nom, prioritaire sur rendu.ambiance · ambianceFondu : durée (0 = coupe franche)
 *   profondeur  { foyer, ouverture }, comme ci-dessus
 *   air         { densite, lampes: [{ position, couleur, force, portee }], rais: [{ haut, bas, rayonHaut, rayonBas, couleur }],
 *                 soleil: { lumiere: DirectionalLight à ombres, densite, sol: hauteur, amincir } }   poussière au soleil
 *   cadre       2.388 par exemple : proportions laissées visibles par des bandes noires ; ce qu'elles cachent n'est pas calculé
 *   sonde       { position, version, force, cacher: [Object3D] } : reflets et lumière de rebond, un jeu par `version`, gardé
 *   prevoir     (faire) => … : met la scène dans chacun de ses états et appelle `faire`, pour que leurs reflets soient prêts d'avance
 */
import * as THREE from 'three';
import { creerEtalonnage } from './rendu/ambiances.js';
import * as G from './rendu/nuanceurs.js';
import { reglerMatieres } from './matieres.js';
import { demander } from './programmes.js';

const NB_ECLAT = 5, CLAIR = 0.0006, DOREE = 0.0011; // poussière d'un plein jour (invisible, donc pas calculée) et d'un soir doré (monde/atmosphere.js)
/** Lumière réelle sur 32 bits par pixel au lieu de 64 : la mémoire est ce qui manque le plus à une puce intégrée. */
const COMPACT = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type };

export function creerRendu(renderer, { niveau = 2, ambiance = 'jour' } = {}) {
  const brut = renderer.render.bind(renderer), compilerBrut = renderer.compileAsync.bind(renderer);
  const etalon = creerEtalonnage(ambiance), taille = new THREE.Vector2(), v = new THREE.Vector3();
  const triangle = new THREE.BufferGeometry(); triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const ecran = new THREE.Mesh(triangle), plateau = new THREE.Scene(), oeil = new THREE.OrthographicCamera(); ecran.frustumCulled = false; plateau.add(ecran);
  const passe = (nuance, uniforms, sommet = G.SOMMET, plus = {}) => new THREE.ShaderMaterial({ vertexShader: sommet, fragmentShader: nuance, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...plus });
  const val = (x) => ({ value: x });

  // Uniformes partagés : une seule écriture par image
  const optique = val(new THREE.Vector4()), tProf = val(null), tImage = val(null), temps = val(0), foyer = val(0), ouverture = val(0), flouMax = val(16);
  const demi = val(new THREE.Vector2()), plein = val(new THREE.Vector2());
  const uAir = {
    optique, tProf, pixel: plein, temps, rayon: val(1.0), contact: val(new THREE.Vector4()), densite: val(0), avecOcclusion: val(1), versMonde: val(new THREE.Matrix4()),
    lampes: val(Array.from({ length: 4 }, () => new THREE.Vector4())), couleurs: val(Array.from({ length: 4 }, () => new THREE.Vector3())),
    raisHaut: val([new THREE.Vector4(), new THREE.Vector4()]), raisBas: val([new THREE.Vector4(), new THREE.Vector4()]), raisCouleur: val([new THREE.Vector3(), new THREE.Vector3()]),
    tOmbre: val(null), versOmbre: val(new THREE.Matrix4()), soleil: val(new THREE.Vector4()), soleilCouleur: val(new THREE.Vector3()), soleilPoussiere: val(new THREE.Vector2()),
  };
  const uMesure = { tImage, tAvant: val(null), duree: val(-1) }, yeux = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }));
  let oeilA = 0, neuf = true;
  const uReduire = { tImage: val(null), pixel: val(new THREE.Vector2()), premier: val(0), seuil: val(1) }, uAgrandir = { tImage: val(null), pixel: val(new THREE.Vector2()), force: val(1) };
  const uFinal = {
    tRegard: val(null), regard: val(new THREE.Vector4()), optique, tProf, tImage, tAir: val(null), tEclat: val(null), tFlou: val(null), pixel: plein, temps, avecAir: val(1), avecFlou: val(0),
    exposition: val(1), contraste: val(1), noir: val(0), saturation: val(1), eclat: val(0), occlusion: val(1), grain: val(0), vignette: val(0), ombres: val(new THREE.Vector3(1, 1, 1)), lumieres: val(new THREE.Vector3(1, 1, 1)),
  };
  const uFlou = { tFlou: val(null), pixel: demi, flouMax }, uPreparer = { optique, tProf, tImage, foyer, ouverture, flouMax, pixel: plein };
  const M = {
    air: passe(G.AIR, uAir), lisser: passe(G.LISSER, { optique, tProf, tAir: val(null), pixel: demi }),
    reduire: passe(G.REDUIRE, uReduire), agrandir: passe(G.AGRANDIR, uAgrandir, G.SOMMET, { blending: THREE.AdditiveBlending, transparent: true }),
    preparer: passe(G.FLOU_PREPARER, uPreparer, G.SOMMET_FLOU), flou: passe(G.FLOU, uFlou),
    mesurer: passe(G.MESURER, uMesure), final: passe(G.FINAL, uFinal), contours: passe(G.CONTOURS, { tImage: val(null), pixel: plein }),
  };

  let T = null, prof = null, horloge = performance.now(), dedans = false, sondes = new WeakMap(), pmrem = null;
  const cible = (l, h, o) => new THREE.WebGLRenderTarget(l, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });

  function liberer() { if (!T) return; T.scene.depthTexture.dispose(); for (const t of [T.scene, T.air, T.airLisse, T.flouA, T.flouB, T.sortie, ...T.eclat]) t.dispose(); T = null; }
  function dimensionner() {
    renderer.getDrawingBufferSize(taille); const l = Math.max(4, taille.x), h = Math.max(4, taille.y);
    if (T && T.l === l && T.h === h && T.niveau === niveau) return;
    liberer(); const dl = l >> 1, dh = h >> 1;
    const pt = new THREE.DepthTexture(l, h, THREE.UnsignedIntType);
    T = { l, h, niveau, scene: cible(l, h, { ...COMPACT, depthBuffer: true, depthTexture: pt, samples: niveau > 1 ? 4 : 0 }), air: cible(dl, dh), airLisse: cible(dl, dh), flouA: cible(dl, dh), flouB: cible(dl, dh), sortie: cible(l, h, { type: THREE.UnsignedByteType }), eclat: Array.from({ length: NB_ECLAT }, (_, i) => cible(Math.max(2, l >> (i + 1)), Math.max(2, h >> (i + 1)), COMPACT)) };
    demi.value.set(1 / dl, 1 / dh); plein.value.set(1 / l, 1 / h);
  }
  let bande = 0;
  /** Restreint le calcul à la partie visible entre les bandes, avec une marge pour les flous. */
  function cadrer(format) {
    const b = format ? Math.max(0, Math.floor((T.h - T.l / format) / 2) - 26) : 0; if (b === bande && T.cadre) return; bande = b; T.cadre = true;
    for (const t of [T.scene, T.air, T.airLisse, T.flouA, T.flouB, T.sortie]) { // d'abord tout noir, pour ne rien laisser traîner sous les bandes
      t.scissorTest = false; renderer.setRenderTarget(t); renderer.clear(); const y = Math.round((b * t.height) / T.h); t.scissor.set(0, y, t.width, t.height - 2 * y); t.scissorTest = b > 0;
    }
  }
  function tirer(materiau, vers) { ecran.material = materiau; renderer.setRenderTarget(vers); brut(plateau, oeil); }

  /** Reflets et lumière de rebond : la scène vue depuis un point, floutée. Deux passages, donc deux rebonds. */
  function sonder(scene) {
    const s = scene.userData.sonde; if (!s) return;
    let e = sondes.get(scene); if (e && e.version === s.version) return;
    if (!e) sondes.set(scene, (e = { version: null, faites: new Map() }));
    const deja = s.cuits?.[s.version] ?? e.faites.get(s.version); /* cuits : optique/reflets_cuits.js */ if (deja) { scene.environment = deja.texture; scene.environmentIntensity = s.force ?? 1; e.version = s.version; return; }
    let cible = null;
    pmrem ??= new THREE.PMREMGenerator(renderer);
    const caches = (s.cacher ?? []).filter((o) => o.visible); for (const o of caches) o.visible = false;
    const fond = scene.background, avant = scene.onBeforeRender; scene.onBeforeRender = () => {};
    for (let i = 0; i < 2; i++) { const n = pmrem.fromScene(scene, 0.02, 0.1, s.portee ?? 60, { position: s.position, size: 128 }); scene.environment = n.texture; cible?.dispose(); cible = n; }
    e.faites.set(s.version, cible);
    scene.background = fond; scene.onBeforeRender = avant; scene.environmentIntensity = s.force ?? 1; for (const o of caches) o.visible = true;
    e.version = s.version;
  }

  /** Sous la poussière d'un plein jour, rien : quatorze lectures de la carte d'ombre par point, que personne ne voyait. Le raccord est continu. */
  const poussiere = (d) => (d >= DOREE ? d : d < CLAIR * 1.02 ? 0 : ((d - CLAIR * 1.02) * DOREE) / (DOREE - CLAIR * 1.02));

  function lireAir(scene, camera) {
    const a = scene.userData.air, vue = camera.matrixWorldInverse; uAir.densite.value = a?.densite ?? 0; uAir.soleil.value.w = uAir.contact.value.w = 0; if (!a) return;
    uAir.versMonde.value.copy(camera.matrixWorld);
    const s = a.soleil, carte = s?.lumiere.shadow.map?.depthTexture;
    if (s && carte && s.lumiere.castShadow) {
      uAir.tOmbre.value = carte; uAir.versOmbre.value.multiplyMatrices(s.lumiere.shadow.matrix, camera.matrixWorld); uAir.soleilPoussiere.value.set(s.sol ?? 0, s.amincir ?? 0.1);
      v.subVectors(s.lumiere.position, s.lumiere.target.position).transformDirection(vue); uAir.soleil.value.set(v.x, v.y, v.z, poussiere(s.densite)); uAir.contact.value.set(v.x, v.y, v.z, s.contact ?? 0);
      uAir.soleilCouleur.value.set(s.lumiere.color.r, s.lumiere.color.g, s.lumiere.color.b).multiplyScalar(s.lumiere.intensity);
    }
    for (let i = 0; i < 4; i++) {
      const l = a.lampes?.[i], q = uAir.lampes.value[i], c = uAir.couleurs.value[i]; if (!l || !(l.force > 0)) { q.w = 0; continue; }
      v.copy(l.position).applyMatrix4(vue); q.set(v.x, v.y, v.z, l.portee ?? 14); c.set(l.couleur.r, l.couleur.g, l.couleur.b).multiplyScalar(l.force);
    }
    for (let i = 0; i < 2; i++) {
      const r = a.rais?.[i], H = uAir.raisHaut.value[i], B = uAir.raisBas.value[i]; if (!r || r.visible === false) { H.w = 0; continue; }
      v.copy(r.haut).applyMatrix4(vue); H.set(v.x, v.y, v.z, r.rayonHaut); v.copy(r.bas).applyMatrix4(vue); B.set(v.x, v.y, v.z, r.rayonBas); uAir.raisCouleur.value[i].set(r.couleur.r, r.couleur.g, r.couleur.b);
    }
  }

  function render(scene, camera) {
    if (dedans || renderer.getRenderTarget() || !camera.isPerspectiveCamera) return brut(scene, camera); // vignettes, sondes, passes
    dedans = true;
    try {
      const maintenant = performance.now(), dt = Math.min(0.1, (maintenant - horloge) / 1000); horloge = maintenant; temps.value = (temps.value + dt) % 600;
      dimensionner();
      const u = scene.userData; if (u.ambiance) etalon.aller(u.ambiance, u.ambianceFondu ?? 1.5); etalon.maj(dt);
      sonder(scene); cadrer(u.cadre);
      renderer.setRenderTarget(T.scene); brut(scene, camera);
      const E = etalon.etat, p = camera.projectionMatrixInverse.elements, info = renderer.info, garder = info.autoReset, haut = niveau > 0; info.autoReset = false;
      optique.value.set(p[0], p[5], camera.near, camera.far); tProf.value = T.scene.depthTexture; tImage.value = T.scene.texture;

      // Air : occlusion et lumière dans la fumée
      uFinal.avecAir.value = haut ? 1 : 0;
      if (haut) { lireAir(scene, camera); tirer(M.air, T.air); M.lisser.uniforms.tAir.value = T.air.texture; tirer(M.lisser, T.airLisse); uFinal.tAir.value = T.airLisse.texture; }

      // Éclat
      uReduire.seuil.value = E.seuil / Math.max(0.01, renderer.toneMappingExposure * E.exposition);
      for (let i = 0; i < NB_ECLAT; i++) { const s = i ? T.eclat[i - 1] : T.scene; uReduire.tImage.value = s.texture; uReduire.pixel.value.set(1 / s.width, 1 / s.height); uReduire.premier.value = i ? 0 : 1; tirer(M.reduire, T.eclat[i]); }
      const auto = renderer.autoClear; renderer.autoClear = false;
      for (let i = NB_ECLAT - 1; i > 0; i--) { const s = T.eclat[i]; uAgrandir.tImage.value = s.texture; uAgrandir.pixel.value.set(1 / s.width, 1 / s.height); uAgrandir.force.value = 0.85; tirer(M.agrandir, T.eclat[i - 1]); }
      renderer.autoClear = auto; uFinal.tEclat.value = T.eclat[0].texture;

      // Profondeur de champ
      const f = haut ? (u.profondeur !== undefined ? u.profondeur : prof) : null; uFinal.avecFlou.value = f ? 1 : 0;
      if (f) {
        const focale = 0.012 / p[5]; foyer.value = f.foyer ?? 0; ouverture.value = (focale * focale / (f.ouverture ?? 2.8) / 0.024) * T.h * 0.5; flouMax.value = T.h * 0.5 * (f.max ?? 0.022);
        tirer(M.preparer, T.flouA); uFlou.tFlou.value = T.flouA.texture; tirer(M.flou, T.flouB); uFinal.tFlou.value = T.flouB.texture;
      }

      // L'œil s'adapte
      uFinal.regard.value.set(E.regard, E.cible, E.regardMin, E.regardMax);
      if (E.regard > 0) { uMesure.duree.value = neuf ? -1 : dt; neuf = false; uMesure.tAvant.value = yeux[oeilA].texture; oeilA = 1 - oeilA; tirer(M.mesurer, yeux[oeilA]); uFinal.tRegard.value = yeux[oeilA].texture; } else neuf = true;

      // Image finale
      for (const k of ['contraste', 'noir', 'saturation', 'eclat', 'occlusion', 'grain', 'vignette']) uFinal[k].value = E[k];
      uFinal.exposition.value = E.exposition * renderer.toneMappingExposure; uFinal.ombres.value.fromArray(E.ombres); uFinal.lumieres.value.fromArray(E.lumieres);
      if (niveau > 1) tirer(M.final, null); else { tirer(M.final, T.sortie); M.contours.uniforms.tImage.value = T.sortie.texture; tirer(M.contours, null); }
      info.autoReset = garder;
    } finally { renderer.setRenderTarget(null); dedans = false; }
  }

  const rendu = {
    render, renderer, etalonnage: etalon.etat,
    get niveau() { return niveau; },
    ambiance(nom, secondes) { etalon.aller(nom, secondes); },
    regler(n) { niveau = Math.max(0, Math.min(2, n | 0)); reglerMatieres(niveau); },
    profondeur(p) { prof = p; },
    adapter() { neuf = true; },
    /** Les programmes diffèrent selon qu'on rend à l'écran ou en HDR : on compile pour la vraie cible. */
    compiler(scene, camera, but) { dimensionner(); renderer.setRenderTarget(T.scene); try { return compilerBrut(scene, camera, but); } finally { renderer.setRenderTarget(null); } },
    /** Demande les programmes de la scène, de ses ombres et des effets, sans attendre : à rappeler quand la scène s'enrichit. */
    demander(objet, camera, scene = objet) {
      dimensionner(); renderer.setRenderTarget(T.scene); demander(renderer, objet, camera, scene);
      if (!rendu.effets) { rendu.effets = true; const s = new THREE.Scene(), voir = (l, vers) => { s.children = l.map((m) => new THREE.Mesh(triangle, m)); renderer.setRenderTarget(vers); renderer.compile(s, oeil); }; voir(Object.values(M).filter((m) => m !== M.contours && m !== M.final), T.air); voir([M.final], T.sortie); voir([M.contours], null); voir([M.final], null); }
      renderer.setRenderTarget(null);
    },
    /** Luminance moyenne, avant étalonnage, d'un carré de l'image HDR (mise au point seulement : lent). x, y : 0 à 1 depuis le haut à gauche. */
    lire(x, y, demi = 6) { const n = demi, d = new Uint16Array(n * n * 4), t = T.flouA; demi /= 2; uReduire.tImage.value = T.scene.texture; uReduire.premier.value = 0; uReduire.pixel.value.set(0, 0); tirer(M.reduire, t); renderer.setRenderTarget(null); renderer.readRenderTargetPixels(t, Math.round(x * t.width - demi), Math.round((1 - y) * t.height - demi), n, n, d); let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * THREE.DataUtils.fromHalfFloat(d[i]) + 0.7152 * THREE.DataUtils.fromHalfFloat(d[i + 1]) + 0.0722 * THREE.DataUtils.fromHalfFloat(d[i + 2]); return s / (n * n); },
    async preparer(scene, camera) { await rendu.compiler(scene, camera); dedans = true; try { const p = scene.userData.prevoir; if (p) p(() => sonder(scene)); else sonder(scene); } finally { dedans = false; renderer.setRenderTarget(null); } },
    brancher() { renderer.render = render; renderer.compileAsync = rendu.compiler; return rendu; },
    liberer() { renderer.render = brut; renderer.compileAsync = compilerBrut; liberer(); for (const y of yeux) y.dispose(); pmrem?.dispose(); for (const m of Object.values(M)) m.dispose(); triangle.dispose(); },
  };
  rendu.regler(niveau);
  return rendu;
}
