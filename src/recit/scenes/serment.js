/**
 * Mission 1, fin : le toit, les figues, le serment. La nuit tombe pendant qu'ils parlent, et la ville s'allume.
 * Rachid veut une promesse, il cache qu'il a peur d'être laissé ; ce qui le trahit : après le fou rire, il s'essuie la main et ne sourit plus.
 * Ibn veut que ce soir dure, il cache qu'il a peur de demain ; ce qui le trahit : il regarde Rachid quand Rachid regarde la ville.
 */
import * as THREE from 'three';
import { creerHasard } from '../../coeur/hasard.js';
import { maquiller } from './decor.js';
import { diriger } from './jeu.js';
import { comedien, doubler, poussiere, repere } from './outils.js';

/** Profil d'une figue, du nombril à la queue : [rayon, hauteur], pour un rayon de 1. */
const PROFIL = [[0.0, -0.94], [0.3, -0.95], [0.66, -0.78], [0.92, -0.42], [1, 0], [0.92, 0.33], [0.7, 0.64], [0.43, 0.86], [0.22, 1.0], [0.15, 1.12], [0.12, 1.22], [0.0, 1.24]].map(([x, y]) => new THREE.Vector2(x, y));

/** Les matières et les formes des figues, partagées. */
function verger() {
  const forme = new THREE.LatheGeometry(new THREE.SplineCurve(PROFIL).getPoints(22), 26), p = forme.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color(), nuit = new THREE.Color('#2c1428'), vert = new THREE.Color('#6d6a34'), clair = new THREE.Color('#6b3550');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), cote = 1 + 0.022 * Math.sin(a * 9) * Math.max(0, 1 - y * y * 0.6); p.setXYZ(i, x * cote, y, z * cote);
    t.copy(nuit).lerp(clair, 0.35 + 0.35 * Math.sin(a * 9 + 1.2) * Math.sin(a * 2)).lerp(vert, THREE.MathUtils.smoothstep(y, 0.6, 1.15)); c.set([t.r, t.g, t.b], i * 3);
  }
  forme.setAttribute('color', new THREE.BufferAttribute(c, 3)); forme.computeVertexNormals();
  const peau = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: '#1c0f16' });
  return { forme, peau, liberer() { forme.dispose(); peau.dispose(); }, figue(parent, x, y, z, penche = 0.4, r = 0.026) { const f = new THREE.Mesh(forme, peau); f.scale.setScalar(r); f.position.set(x, y, z); f.rotation.set(penche * Math.cos(x * 90), z * 40, penche * Math.sin(z * 90)); f.castShadow = f.receiveShadow = true; parent.add(f); return f; } };
}

/** Les lampes qu'on monte sur les toits à la tombée du jour : elles s'allument une à une. */
function lampesDesToits(ctx, r, n = 46) {
  const g = new THREE.InstancedBufferGeometry(), c = new Float32Array(n * 4); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) { const x = -101 - r() * 58, z = 30 + r() * 100; c.set([x, ctx.collisions.sol(x, 40, z) + 0.55, z, r()], i * 4); }
  g.setAttribute('lampe', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
  const u = { t: { value: 0 }, soir: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 lampe; uniform float t, soir; varying vec2 vUv; varying float vA;
      void main() { vUv = position.xy; vA = smoothstep(lampe.w, lampe.w + 0.06, soir) * (0.9 + 0.1 * sin(t * (5.0 + lampe.w * 6.0) + lampe.w * 40.0)); vec4 mv = modelViewMatrix * vec4(lampe.xyz, 1.0); mv.xy += position.xy * 0.95; mv.z += 0.8; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vA; void main() { float d = length(vUv); if (d > 1.0 || vA < 0.01) discard; float h = pow(1.0 - d, 3.0) * 0.55 + smoothstep(0.11, 0.05, d) * 5.0; gl_FragColor = vec4(vec3(1.0, 0.52, 0.18) * h * vA, 1.0); }` });
  const maille = new THREE.Mesh(g, m); maille.frustumCulled = false; maille.renderOrder = 61;
  return { maille, maj(dt, soir) { u.t.value += dt; u.soir.value = soir; }, liberer() { maille.removeFromParent(); g.dispose(); m.dispose(); } };
}

export function serment(ctx, m, k) {
  const a = m.ancres.ancre('toit_serment'), L = repere(a), monde = (...p) => new THREE.Vector3(...L(...p));
  ctx.temps.reglerHeure(17.5); ctx.temps.vitesse = 0;
  const rendre = doubler(ctx, ['ibn', 'rachid'], k), scene = ctx.scene, r = creerHasard(5), V = verger();
  // Épaule contre épaule, un peu tournés l'un vers l'autre
  const place = (d, av, angle) => { const [x, y, z] = L(d, 0, av); return { x, y, z, angle: a.angle + angle }; };
  const ibn = diriger(comedien(scene, { tenue: 'etudiant', graine: 1332 }, place(-0.59, 0, 0.09))), rachid = diriger(comedien(scene, { tenue: 'gamin', graine: 7 }, place(-1.09, 0.04, -0.1)));
  ibn.affaisse = 0.8; rachid.affaisse = 1.1;
  ibn.etat.assis = rachid.etat.assis = true; ibn.corps({ cote: -0.03 }); rachid.corps({ cote: 0.05 }); for (let i = 0; i < 60; i++) { ibn.maj(1 / 30); rachid.maj(1 / 30); }
  const tI = ibn.h.ancre('tete'), tR = rachid.h.ancre('tete'), YI = new THREE.Vector3(), YR = new THREE.Vector3();
  const mesurer = () => { ibn.h.groupe.updateWorldMatrix(true, true); rachid.h.groupe.updateWorldMatrix(true, true); tI.getWorldPosition(YI); tR.getWorldPosition(YR); }; mesurer();
  const couchant = new THREE.Vector3(a.x - 300, a.y + 30, a.z + 20), poussiereLoin = new THREE.Vector3(-1150, 40, 40);

  // Le butin, dans un vieux linge, sur les jambes de Rachid : c'est lui qui distribue
  const butin = new THREE.Group(); { const [x, y, z] = L(-1.02, 0.2, 0.3); butin.position.set(x, y, z); }
  const linge = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.36, 26, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 0.95, emissive: '#2a2015', side: THREE.DoubleSide }));
  { const p = linge.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setXYZ(i, x + 0.018 * Math.sin(z * 21), 0.004 - Math.max(0, d - 0.1) * (0.28 + 0.1 * Math.sin(Math.atan2(z, x) * 5 + d * 14)), z + 0.014 * Math.sin(x * 25)); } linge.geometry.computeVertexNormals(); }
  linge.castShadow = linge.receiveShadow = true; linge.rotation.y = 0.4; butin.add(linge);
  const figues = []; for (let i = 0; i < 9; i++) { const t = i * 2.4, d = 0.02 + 0.034 * Math.sqrt(i); figues.push(V.figue(butin, Math.cos(t) * d, i > 6 ? 0.068 : 0.028, Math.sin(t) * d, i > 6 ? 0.55 : 0.35 + (i % 3) * 0.3)); }
  scene.add(butin);
  /** Une figue change de main. */
  const passer = (f, h, main) => { h.ancre(main).add(f); f.position.set(0, -0.015, 0.03); }, cadeau = figues[8], sienne = figues[7];

  // Au loin, à l'ouest, une colonne de poussière
  const col = poussiere({ n: 150, couleur: '#a8644c', ombre: '#63382f', opacite: 0.34, montee: 120, vent: [-20, 60], placer(i, o) { const e = (r() + r() + r()) / 1.5 - 1; o.x = -1120 + (r() - 0.5) * 260; o.z = 60 + e * 190; o.y = 30; o.taille = 34 + r() * 34; o.vie = 20 + r() * 16; } });
  for (let i = 0; i < 40; i++) col.maj(1); const lampes = lampesDesToits(ctx, r); scene.add(col.maille, lampes.maille);

  const deux = monde(-0.84, 0.63, 0.05), echange = monde(-0.79, 0.5, 0.36), poignee = monde(-0.82, 0.46, 0.4), dessus = (y) => (c) => c.copy(poignee).setY(poignee.y + y);
  const entre = (x, y, q) => (cible) => cible.copy(x).lerp(y, q);
  /** Le point sur les yeux : le repère de la tête est au milieu du crâne, onze centimètres derrière. */
  const oeilA = new THREE.Vector3(), yeux = (v, d, av) => { const [x, y, z] = L(d, 0.76, av); return (cible) => cible.copy(v).addScaledVector(oeilA.set(x - v.x, 0, z - v.z).normalize(), 0.11); };
  
  const plans = [
    // 1. Deux dos qui se touchent, et l'un qui embête l'autre
    { d: 5, courbe: 'lin', de: L(-0.84, 0.86, -2.3), a: L(-0.84, 0.82, -2.12), vise: L(-0.84, 0.72, 4), fov: 34 },
    // 2. De face, tous les deux : la figue passe d'une main à l'autre
    { d: 6.6, courbe: 'lin', de: L(-0.84, 0.72, 2.15), a: L(-0.84, 0.7, 2.02), vise: deux, fov: 21, flou: { sur: entre(YI, YR, 0.5), ouverture: 1.3 } },
    // 3. Rachid montre la ville ; Ibn ne regarde que lui
    { d: 7.6, courbe: 'lin', de: L(-0.05, 0.74, 1.72), a: L(-0.12, 0.73, 1.62), vise: entre(YR, YI, 0.36), fov: 23, flou: { sur: entre(YR, YI, 0.3), ouverture: 1.4 } },
    // 4. Ibn et sa figue, qu'on lui vole
    { d: 7.6, courbe: 'lin', de: L(-1.34, 0.74, 1.72), a: L(-1.28, 0.73, 1.66), vise: entre(YI, YR, 0.36), fov: 23, flou: { sur: entre(YI, YR, 0.3), ouverture: 1.4 } },
    // 5. Le fou rire, puis plus rien
    { d: 10, courbe: 'lin', de: L(-0.84, 0.7, 2.0), a: L(-0.84, 0.69, 1.82), vise: deux, fov: 21, flou: { sur: entre(YI, YR, 0.5), ouverture: 1.3 } },
    // 6. « Jure. »
    { d: 9.2, courbe: 'lin', de: L(-0.2, 0.7, 1.5), a: L(-0.28, 0.7, 1.36), vise: entre(YR, YI, 0.3), fov: 22, flou: { sur: yeux(YR, -0.24, 1.43), ouverture: 1.5 } },
    // 7. Ibn comprend que ce n'est pas un jeu
    { d: 4.6, courbe: 'lin', de: L(-1.12, 0.72, 1.6), a: L(-1.08, 0.72, 1.54), vise: entre(YI, YR, 0.3), fov: 22, flou: { sur: yeux(YI, -1.1, 1.57), ouverture: 1.5 } },
    // 8. Leurs mains se prennent sous le cadre : on le lit sur le visage de Rachid
    { d: 2.8, courbe: 'lin', de: L(-0.3, 0.76, 1.42), a: L(-0.34, 0.75, 1.36), vise: entre(YR, YI, 0.12), fov: 18, flou: { sur: yeux(YR, -0.32, 1.39), ouverture: 1.5 } },
    // 9. Ils ne se lâchent pas ; puis la poussière
    { d: 8.6, courbe: 'lin', de: L(0.2, 0.8, 1.78), a: L(0.1, 0.79, 1.68), vise: (v) => v.copy(YI).lerp(YR, 0.45).setY(a.y + 0.7), fov: 19, flou: { sur: entre(YI, YR, 0.4), ouverture: 1.3 } },
    // 10. La ville s'allume, et la poussière monte
    { d: 9.4, de: L(-0.84, 1.25, -1.2), a: L(-0.84, 1.9, 0.6), vise: L(-0.84, 0.6, 20), vers: [poussiereLoin.x, 46, poussiereLoin.z], fov: 42, fovA: 17 },
  ];
  k.musique(0, 'emotion', 3);
  ibn.vit('calme', 1, couchant); rachid.vit('amusement', 0.7, couchant);
  // 1. Un coup d'épaule, rendu plus fort
  k.a(1.1, () => { rachid.corps({ cote: 0.3, glisse: 0.05 }, 70); }); k.a(1.28, () => { ibn.choc({ cote: 1.7, incline: -1 }); rachid.corps({ cote: 0.05, glisse: 0 }, 25); });
  k.a(1.9, () => ibn.vit('amusement', 1, tR)); k.a(2.7, () => ibn.corps({ cote: -0.34, glisse: -0.05 }, 80)); k.a(2.86, () => { rachid.choc({ cote: -2.4, incline: 1.4 }); rachid.corps({ cote: -0.08 }, 25); ibn.corps({ cote: 0.06, glisse: 0 }, 25); rachid.vit('jubile', 1, tI); }); k.a(4.2, () => rachid.h.regarder('mains'));
  // 2. Il lui met une figue sous le nez sans même le regarder
  k.a(4.5, () => { ibn.corps({ cote: -0.02 }, 12); rachid.corps({ avant: 0.12, baisse: 0.18, cote: 0.04 }, 20); rachid.main('D', cadeau, { coude: [0.7, -0.5, -0.4], tourne: [0, 0.1, 0], doigts: 0.25 }); ibn.vit('ecoute', 1, couchant); });
  k.son(5.5, 'prendre', { volume: 0.4 }); k.a(5.55, () => { passer(cadeau, rachid.h, 'mainD'); rachid.main('D', echange, { tourne: [0, 0.9, 0], doigts: 0.45, vif: 60 }); rachid.corps({ avant: 0, baisse: -0.05, tourne: -0.08 }, 25); rachid.vit('jubile', 0.7, couchant); });
  k.a(6.4, () => ibn.vit('curiosite', 1, cadeau)); k.a(6.8, () => { ibn.main('D', echange, { coude: [0.7, -0.8, -0.2], tourne: [0, 1.1, 0], doigts: 0.15, vif: 40 }); ibn.corps({ tourne: 0.24, avant: 0.04 }, 20); }); k.a(7.6, () => { passer(cadeau, ibn.h, 'mainD'); ibn.corps({ tourne: 0.12, avant: 0 }, 15); ibn.main('D', [0.02, 1.33, 0.27], { tourne: [0, 0.8, 0], doigts: 0.5 }); ibn.vit('tendresse', 1, tR); });
  k.a(7.9, () => { rachid.main('D', sienne, { tourne: [0, 0.1, 0], doigts: 0.25 }); rachid.h.regarder('mains'); }); k.a(8.6, () => { passer(sienne, rachid.h, 'mainD'); rachid.main('D', [0.03, 1.55, 0.2], { coude: [0.8, -0.8, 0], tourne: [0, 0.6, 0], doigts: 0.5, vif: 60 }); rachid.vit('jubile', 0.9, couchant); });
  k.a(9.4, () => { rachid.corps({ baisse: -0.12 }, 40); sienne.scale.y *= 0.7; rachid.main('D', [0.1, 1.24, 0.3], { doigts: 0.5 }); });
  k.dire(9.8, 'rachid', 'Elles sont meilleures quand on court.', 3.2, rachid.h); k.a(10.6, () => { rachid.corps({ baisse: 0, cote: -0.07 }, 30); ibn.corps({ cote: 0.06 }, 14); rachid.h.regarder(tI); }); k.a(11, () => ibn.vit('rire', 0.55, tR));
  // 3. « Tout nous appartient » : le bras balaie la ville ; Ibn, lui, regarde son ami
  k.a(12.4, () => { rachid.vit('ecoute', 1, couchant); ibn.vit('calme', 1, couchant); ibn.corps({ incline: -0.06, cote: -0.02 }, 10); rachid.corps({ cote: 0.04 }, 10); });
  k.dire(13.6, 'rachid', 'D’ici, on dirait que tout nous appartient.', 4.2, rachid.h);
  k.a(13.5, () => { rachid.main('G', [0.16, 1.44, 0.46], { coude: [0.6, -0.9, 0], tourne: [0, -0.2, 0], doigts: 0.08, vif: 30 }); rachid.corps({ tourne: -0.1, avant: -0.06 }, 20); }); k.a(14.7, () => { rachid.main('G', [0.5, 1.42, 0.3], { doigts: 0.05, vif: 9 }); rachid.corps({ tourne: 0.22 }, 8); });
  k.a(15.2, () => ibn.vit('tendresse', 1.2, tR)); k.a(17, () => { rachid.main('G', null); rachid.corps({ tourne: -0.05, avant: 0.06 }, 10); rachid.vit('amusement', 0.5, tI); ibn.h.hocher(); }); k.a(18.3, () => rachid.vit('calme', 1.4, couchant)); k.a(18, () => { ibn.h.regarder(cadeau); ibn.corps({ avant: 0.05, baisse: 0.1 }, 12); });
  // 4. Il répond à sa figue. Rachid entend « mon maître », et la lui reprend
  k.a(19, () => ibn.main('D', [0.02, 1.36, 0.28], { tourne: [0, 1.2, 0], doigts: 0.35, vif: 12 })); k.dire(19.8, 'ibn', 'Rien n’appartient à personne très longtemps.', 3.4, ibn.h); k.a(20.9, () => ibn.vit('inquietude', 0.45, couchant));
  k.a(21.8, () => { rachid.vit('mefiance', 0.9, tI); rachid.corps({ tourne: -0.12, incline: 0.12, cote: -0.1 }, 16); }); k.dire(23.4, 'ibn', 'C’est mon maître qui le dit.', 2.4, ibn.h); k.a(23.4, () => ibn.vit('amusement', 0.7, tR)); k.a(24.3, () => { rachid.vit('agacement', 0.8, cadeau); rachid.corps({ baisse: -0.1 }, 40); });
  k.a(24.7, () => { rachid.main('D', cadeau, { tourne: [0, 0.2, 0], doigts: 0.2, vif: 90 }); rachid.corps({ avant: 0.02, tourne: -0.24, baisse: 0, cote: -0.03 }, 50); ibn.corps({ cote: 0.06 }, 30); }); k.son(25.2, 'prendre', { volume: 0.5 }); k.a(25.25, () => { sienne.visible = false; passer(cadeau, rachid.h, 'mainD'); rachid.main('D', [0.03, 1.55, 0.2], { coude: [0.8, -0.8, 0], tourne: [0, 0.6, 0], doigts: 0.5, vif: 60 }); rachid.corps({ avant: 0, tourne: -0.06, cote: -0.08 }, 30); });
  k.a(25.5, () => { ibn.vit('surprise', 1, ibn.h.ancre('mainD')); ibn.main('D', [0.04, 1.33, 0.3], { tourne: [0, 1.4, 0], doigts: 0.05 }); }); k.a(26.1, () => { cadeau.scale.y *= 0.65; rachid.vit('amusement', 1, tI); }); k.a(26.3, () => ibn.vit('surprise', 0.8, tR));
  // 5. Le fou rire
  k.a(26.8, () => rachid.main('D', [0.12, 1.2, 0.3], { doigts: 0.5 })); k.a(26.9, () => rachid.h.regarder(couchant)); k.a(27.8, () => rachid.h.regarder(tI)); k.dire(27.1, 'rachid', 'Ton maître n’a jamais volé de figues.', 3, rachid.h); k.a(28.9, () => { ibn.vit('retenu', 1.1, couchant); ibn.corps({ baisse: 0.1 }, 40); }); k.a(29.5, () => { rachid.vit('retenu', 1, tI); });
  k.a(30, () => { ibn.vit('rire', 1, tR); ibn.rire(1.2); ibn.corps({ avant: 0.5, baisse: 0.2, cote: -0.14 }, 45); ibn.main('D', [0.03, 1.47, 0.16], { coude: [0.8, -0.8, 0], tourne: [0, 0, 0.2], doigts: 0.3 }); }); k.a(30.25, () => { rachid.vit('rire', 1.1, null); rachid.rire(1.3); rachid.corps({ avant: -0.3, baisse: -0.3, cote: 0.02 }, 40); rachid.main('D', [0.02, 1.14, 0.2], { coude: [0.9, -0.4, -0.1], tourne: [0, 0, -0.1], doigts: 0.15 }); cadeau.visible = false; });
  k.a(31.4, () => { rachid.affaisse = 1.7; rachid.corps({ avant: 0.2, cote: 0.52, baisse: 0.05, incline: 0.44 }, 32); }); k.a(31.75, () => ibn.choc({ cote: 0.9 })); k.a(32.1, () => { ibn.corps({ avant: -0.05, cote: 0.02, incline: -0.1, baisse: -0.14 }, 25); ibn.main('D', [0.05, 1.15, 0.2], { doigts: 0.2 }); ibn.h.regarder(null); });
  k.a(32.7, () => ibn.choc({ avant: 0.7, baisse: 0.8 })); k.a(32.9, () => { rachid.rire(0.4); ibn.rire(0.9); }); k.a(33.3, () => { ibn.choc({ avant: 0.6, baisse: 0.7 }); rachid.choc({ cote: -0.3 }); }); k.a(33.8, () => { rachid.rire(0); rachid.affaisse = 1.1; rachid.corps({ avant: 0.04, cote: 0.06, incline: 0.03, baisse: 0, epaules: 0.03 }, 14); ibn.rire(0.4); }); k.a(34.2, () => { ibn.rire(0); rachid.corps({ epaules: -0.01 }, 8); ibn.corps({ incline: -0.05, baisse: 0, cote: -0.03 }, 10); ibn.main('D', null); ibn.vit('amusement', 0.9, couchant); rachid.vit('amusement', 0.5, couchant); });
  // Le silence : il s'essuie la main sur le genou, et ne sourit plus
  k.a(35.2, () => { rachid.main('D', [0.17, 1.08, 0.33], { coude: [0.6, -0.5, -0.4], tourne: [0, 0, 0], doigts: 0.15, vif: 25 }); rachid.vit('lassitude', 1, 'mains'); rachid.corps({ avant: 0.08, baisse: 0.1 }, 10); }); k.a(36, () => { rachid.main('D', [0.17, 1.02, 0.44], { vif: 20 }); ibn.h.regarder('mains'); }); k.a(37.4, () => ibn.h.regarder(couchant)); k.a(36.82, () => { const [x, y, z] = L(-1.05, 0.02, 0.72); butin.position.set(x, y, z); linge.scale.y = 0.15; }); k.a(36.7, () => rachid.main('D', [0.17, 1.08, 0.34], { vif: 20 }));
  // 6. « Jure. »
  k.a(37.6, () => { rachid.vit('inquietude', 0.8, tI); rachid.corps({ tourne: -0.16, avant: 0, baisse: 0, cote: -0.1 }, 14); }); k.dire(38.5, 'rachid', 'Jure.', 1.3, rachid.h); k.a(38.3, () => rachid.main('D', poignee, { coude: [0.6, -0.9, -0.2], tourne: [0, 0.1, 0], doigts: 0.1, vif: 18 }));
  k.a(39.4, () => { ibn.vit('amusement', 1, tR); ibn.corps({ tourne: 0.12, cote: 0.09 }, 18); }); k.dire(40.2, 'ibn', 'Quoi ?', 1.2, ibn.h); k.a(41.1, () => ibn.h.regarder(rachid.h.ancre('mainD')));
  k.a(41.7, () => rachid.h.regarder('mains')); k.a(42.7, () => rachid.h.regarder(tI)); k.dire(42, 'rachid', 'Si l’un tombe, l’autre descend le chercher.', 3.6, rachid.h); k.a(42.6, () => ibn.vit('ecoute', 0.8, tR)); k.a(43.8, () => { ibn.vit('inquietude', 0.7, tR); ibn.corps({ incline: -0.08 }, 12); }); k.a(44.8, () => rachid.h.regarder('mains')); k.a(45.7, () => rachid.h.regarder(tI));
  // 7. Il essaie d'en rire ; l'autre ne rit pas
  k.dire(46.6, 'ibn', 'Même chez Hamdan ?', 1.8, ibn.h); k.a(46.4, () => ibn.h.regarder(rachid.h.ancre('mainD'))); k.a(47.3, () => ibn.vit('amusement', 0.9, tR)); k.dire(48.7, 'rachid', 'Surtout chez Hamdan.', 1.8, rachid.h); k.a(48.6, () => rachid.vit('tendresse', 0.5, tI)); k.a(49.6, () => ibn.vit('tendresse', 0.6, tR));
  // 8. La main qu'on serre
  k.a(50.9, () => rachid.h.regarder('mains'));
  k.a(50.4, () => { ibn.corps({ tourne: 0.24, avant: 0.05, cote: 0.05 }, 22); ibn.main('D', dessus(0.14), { coude: [0.9, -0.3, 0], tourne: [0, -1.25, 0], doigts: 0.06, vif: 30 }); ibn.h.regarder(rachid.h.ancre('mainD')); }); k.a(51.25, () => { ibn.main('D', dessus(0.02), { doigts: 0.35, vif: 160 }); rachid.main('D', dessus(-0.02), { doigts: 0.35, vif: 160 }); rachid.choc({ avant: 0.5 }); }); k.a(52, () => rachid.main('G', dessus(0.055), { coude: [0.8, -0.6, 0], tourne: [0, -1.2, 0], doigts: 0.3, vif: 30 })); k.son(51.25, 'prendre', { volume: 0.25 });
  k.dire(52.1, 'ibn', 'Juré.', 1.8, ibn.h); k.a(51.9, () => { ibn.vit('tendresse', 1, tR); rachid.h.regarder(tI); }); k.a(52.6, () => { poignee.y -= 0.045; }); k.a(52.85, () => { poignee.y += 0.045; });
  // 9. Personne ne lâche. Puis Ibn voit la poussière
  k.a(53.5, () => { rachid.vit('tendresse', 0.9, tI); rachid.corps({ epaules: 0.035, avant: -0.04 }, 10); }); k.a(54.1, () => ibn.main('D', dessus(0.02), { doigts: 0.7, vif: 120 })); k.a(54.1, () => { rachid.corps({ epaules: -0.015, avant: 0.07, cote: 0, incline: 0.08 }, 9); rachid.h.regarder('mains'); }); k.a(54.7, () => { ibn.vit('tendresse', 0.4, rachid.h.ancre('mainG')); ibn.corps({ incline: -0.1, baisse: 0.06 }, 9); }); k.a(55.2, () => { rachid.vit('lassitude', 0.9, tI); }); k.a(55.3, () => ibn.vit('tendresse', 0.8, tR)); k.a(56.3, () => { ibn.vit('curiosite', 1, poussiereLoin); }); k.a(56.8, () => { ibn.vit('inquietude', 1, poussiereLoin); ibn.corps({ tourne: 0.05, avant: 0.1, baisse: -0.04, incline: 0 }, 16); });
  k.dire(57, 'ibn', 'Rachid. La poussière, là-bas.', 2.3, ibn.h); k.a(58, () => { rachid.vit('inquietude', 0.6, poussiereLoin); rachid.corps({ tourne: -0.05 }, 14); }); k.a(58.9, () => { rachid.main('G', null); rachid.main('D', [0.17, 1.08, 0.33], { tourne: [0, 0, 0], doigts: 0.35, vif: 18 }); rachid.h.regarder('mains'); }); k.a(59.4, () => ibn.main('D', null));
  k.dire(59.6, 'rachid', 'C’est le vent.', 1.8, rachid.h); k.a(60.5, () => ibn.vit('mefiance', 0.8, tR)); k.dire(62.2, 'ibn', 'Il n’y a pas de vent.', 2.8, ibn.h); k.a(62.1, () => { ibn.h.regarder(poussiereLoin); rachid.h.regarder(poussiereLoin); });
  for (const [t, qui] of [[13, rachid], [19.1, ibn], [26.4, rachid], [41.3, rachid], [56.4, ibn]]) { k.a(t, () => qui.corps({ epaules: 0.03 }, 18)); k.a(t + 0.7, () => qui.corps({ epaules: 0 }, 12)); }
  k.son(57.4, 'dum', { volume: 0.7 }); k.son(60, 'dum', { volume: 0.8 }); k.son(62.4, 'tambours', { volume: 0.3 });

  return {
    preparer: () => maquiller(ibn, rachid),
    plans,
    /** Le jour s'éteint au rythme de la scène ; la nuit gagne d'un coup au dernier plan, à la faveur de la coupe. */
    maj(dt, t) { ctx.temps.heure = t < 36.8 ? 17.5 + t * 0.0098 : t < 62 ? 17.86 + (t - 36.8) * 0.006 : 18.7 + (t - 62) * 0.031; lampes.maj(dt, Math.min(1, (t - 5) / 52)); ibn.maj(dt); rachid.maj(dt); mesurer(); col.maj(dt); },
    sortir() { ibn.retirer(); rachid.retirer(); butin.removeFromParent(); linge.geometry.dispose(); linge.material.dispose(); V.liberer(); col.liberer(); lampes.liberer(); rendre(); },
  };
}
