/**
 * L'étoffe du sac : une petite scène à part, posée devant le monde ralenti, avec sa lumière à l'heure qu'il est.
 *
 *   const E = creerEtoffe(ctx);
 *   E.etaler([{ id, n }], { nuit, allumee })     dispose les objets · E.maj(dt) · E.scene, E.camera
 *   E.pointer(x, y) → id ou null (x, y de -1 à 1) · E.voisin(id, dx, dy) → id · E.viser(id) · E.prendre(id | null) · E.tourner(a, b)
 * Les lumières ne changent jamais de nombre : rien n'est recompilé d'une ouverture à l'autre.
 */
import * as THREE from 'three';
import { creerFeux } from '../coeur/rendu/flammes.js';
import { habiller, MATIERES as m } from '../coeur/matieres.js';
import { amortir, creerHasard, fbm, lisse } from '../coeur/hasard.js';
import { Etabli } from '../monde/decors/etabli.js';
import { meler, ton } from '../monde/damas/mailleur.js';
import { OBJETS } from './definitions.js';
import { modele } from './modeles.js';
import { LANTERNE } from './formes_gens.js';

/** Ceux qu'on regarde debout ; les autres se présentent à plat dans la main. */
const DEBOUT = new Set(['lanterne', 'huile', 'echec', 'de', 'gourde', 'figue']);
const L = 1.16, P = 0.8, NU = 132, NV = 92, OEIL = new THREE.Vector3(0, 1.0, 0.76), VERS = new THREE.Vector3(0, 0, -0.012);
/** Un objet repose sur les plus hauts plis qu'il couvre. */
const assise = (x, z, r) => { let h = plis(x, z); for (let i = 0; i < 12; i++) h = Math.max(h, plis(x + Math.cos(i * 0.5236) * r * 0.7, z + Math.sin(i * 0.5236) * r * 0.7) * 0.94); return h; };
/** Hauteur de l'étoffe : grands plis de portage, puis froissé. */
const plis = (x, z) => 0.005 + 0.017 * Math.max(0, 1 - Math.abs(fbm(x * 2.1 + 3, z * 1.6, 2)) * 5) + 0.011 * Math.exp(-((x + 0.21 + 0.03 * z) ** 2) / 0.00036) + 0.01 * Math.exp(-((x - 0.2) ** 2) / 0.0004) + 0.009 * Math.exp(-((z - 0.09 - 0.05 * x) ** 2) / 0.0004) + 0.009 * fbm(x * 7, z * 7 + 4, 3);

function tisser() {
  const A = new Etabli({ finesse: 0, graine: 12 }); A.matiere(m.laine);
  A.nappe(NU, NV, (u, v) => { const x0 = (u - 0.5) * L, z0 = (v - 0.5) * P, x = x0 + 0.02 * fbm(z0 * 4 + 7, u > 0.5 ? 1 : 5, 2) * Math.abs(u - 0.5) * 2, z = z0 + 0.03 * fbm(x0 * 3 + 2, v > 0.5 ? 3 : 8, 2) * Math.abs(v - 0.5) * 2; const bord = Math.min(u, 1 - u, v, 1 - v); return [x, plis(x, z) * (0.35 + 0.65 * Math.min(1, bord * 14)) + 0.004 * Math.max(0, fbm(x * 5 + 9, z * 5, 2)) * (bord < 0.05 ? 3 : 0), z]; }, (x, y, z, u, v) => {
    // Indigo passé, deux bandes écrues tissées à chaque bout, une réparation, l'usure au milieu
    const b = Math.min(u, 1 - u), bande = (b > 0.055 && b < 0.066) || (b > 0.075 && b < 0.098 && Math.sin(v * 210) > -0.2) || (b > 0.107 && b < 0.112), use = 0.5 + 0.9 * fbm(x * 4 + 1, z * 4, 3); let c = meler(0x26303f, 0x4a5461, Math.min(1, Math.max(0, use))); if (bande) c = meler(0x8a7c62, 0x5c5444, 0.4 * use); if (Math.abs(x - 0.36) < 0.05 && Math.abs(z + 0.29) < 0.034) c = ton(0x6a4a34, 0.9);
    return ton(c, 0.82 + 0.2 * fbm(x * 90, z * 25, 2));
  }, { envers: true, uv: [L * 1.6, P * 1.6] });
  const o = new THREE.Mesh(A.geometrie(), habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { uv: true, relief: 1.25 })); o.receiveShadow = o.castShadow = true; o.name = 'étoffe'; o.frustumCulled = false;
  // Les fils des petits côtés, effilochés
  const F = new Etabli({ finesse: 0, graine: 4 }); F.matiere(m.laine); for (const s of [-1, 1]) for (let k = 0; k < 74; k++) { const z = (k / 73 - 0.5) * P * 0.985, l = F.r(0.012, 0.04), d = F.r(-0.012, 0.012); F.tube([[s * L * 0.497, 0.004, z, 0.0011], [s * (L * 0.5 + l * 0.5), 0.0025, z + d * 0.4, 0.001], [s * (L * 0.5 + l), 0.001, z + d, 0.0005]], 4, ton(k % 5 ? 0x8a7c62 : 0x39465a, F.r(0.6, 1)), { sub: 2 }); }
  const fr = F.maille({ ombre: true, nom: 'franges' }); fr.frustumCulled = false; return { o, fr, repos: o.geometry.attributes.position.array.slice() };
}

/** La besace vide, affaissée au bord de l'étoffe, sangle jetée derrière. */
function besace() {
  const A = new Etabli({ finesse: 0, graine: 6 }), cuir = (k) => (x, y, z) => ton(meler(0x4e321f, 0x2a1a10, 0.5 * Math.max(0, fbm(x * 13, z * 13 + y * 9, 3)) + 0.12), k * (0.85 + 0.35 * Math.max(0, fbm(x * 30, z * 30, 2)))); A.matiere(m.cuir);
  A.nappe(48, 22, (u, v) => { const a = -u * 6.2832, e = v * Math.PI, q = Math.sin(e) ** 0.55, X = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 0.165 * q, Z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * 0.1 * q, n = fbm(X * 9 + 3, Z * 9, 3); return [X, Math.max(0.001, 0.031 - Math.cos(e) * 0.034 * (1 + 0.7 * n) + 0.014 * n), Z]; }, cuir(1), { fermeU: true });
  A.nappe(26, 14, (u, v) => { const x = (u - 0.5) * 0.3 * (1 - 0.18 * v * v), k = v * 1.5; return [x + 0.006 * Math.sin(v * 5), 0.058 + 0.009 * Math.sin(u * 7 + v * 2) + 0.03 * Math.sin(Math.min(1, v * 1.15) * Math.PI) + 0.03 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.2) * Math.PI) - 0.05 * lisse(0.9, 1.5, k) + 0.005 * fbm(u * 5, v * 5, 2), -0.085 + 0.185 * v + 0.012 * Math.sin(u * 9) * v]; }, cuir(1.25), { envers: true });
  A.tube([[0.15, 0.045, 0.0, 0.0075], [0.21, 0.02, 0.03, 0.0075], [0.27, 0.008, -0.03, 0.0075], [0.33, 0.007, -0.12, 0.0075], [0.2, 0.007, -0.21, 0.0075], [0, 0.007, -0.19, 0.0075], [-0.16, 0.008, -0.2, 0.0075], [-0.25, 0.01, -0.1, 0.0075], [-0.2, 0.03, 0.0, 0.0075], [-0.14, 0.045, 0.0, 0.0075]], 9, ton(0x3e2717, 1), { sub: 6 });
  const o = A.maille({ ombre: true, nom: 'besace' }); o.position.set(-0.03, 0, -0.45); o.rotation.y = 0.14; return o;
}

/** Le sol sur lequel il s'est accroupi : pavé, chaux des toits ou terre battue ; il se perd dans l'ombre. */
function sol(matiere, couleur) {
  const g = new THREE.RingGeometry(0.02, 1.5, 48, 14).rotateX(-Math.PI / 2), p = g.attributes.position, n = p.count, c = new Float32Array(n * 4), u = new Float32Array(n * 2), k = new THREE.Color(couleur);
  for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x * 0.82, z); c.set([k.r, k.g, k.b, lisse(1.12, 0.5, r)], i * 4); u.set([x + 3.3, z + 1.7], i * 2); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  const o = new THREE.Mesh(g, habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false }), { uv: true, matiere, echelle: 0.8 })); o.receiveShadow = true; o.position.y = -0.002; o.renderOrder = -5; return o;
}

export function creerEtoffe(ctx) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.03, 20), temps = { value: 0 }, r = creerHasard(5); scene.name = 'sac'; scene.background = new THREE.Color(0x020202);
  const { o: tissu, fr, repos } = tisser(), sac = besace(), sols = { ville: sol(m.pave, '#8d8272'), toit: sol(m.chaux, '#a89a80'), dehors: sol(m.terre, '#7d6446') }; scene.add(tissu, fr, sac, ...Object.values(sols));
  // Le monde derrière, au ralenti : une image réduite et floue
  const monde = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: monde.texture }, k: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main() { vec3 c = textureLod(t, v, 3.4 * k).rgb * 0.6 + textureLod(t, v, 4.6 * k).rgb * 0.4; float b = length((v - 0.5) * vec2(1.15, 1.0)); gl_FragColor = vec4(min(c, vec3(6.0)) * mix(1.0, 0.13 * smoothstep(1.0, 0.25, b), k), 1.0); }' })); fond.frustumCulled = false; fond.renderOrder = -50; scene.add(fond);

  const astre = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.5), feu = new THREE.PointLight(0xffa860, 0, 4, 2); scene.add(astre, astre.target, hemi, feu);
  astre.castShadow = feu.castShadow = true; Object.assign(astre.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 0.1, far: 5 }); astre.shadow.mapSize.set(2048, 2048); astre.shadow.bias = -0.0002; astre.shadow.normalBias = 0.0016; astre.shadow.radius = 3; feu.shadow.mapSize.set(1024, 1024); feu.shadow.camera.near = 0.02; feu.shadow.bias = -0.002; feu.shadow.normalBias = 0.002; feu.shadow.radius = 2.5;
  // Reflets pour le laiton, l'argent et l'ivoire : un ciel d'un côté, de l'ombre partout ailleurs
  { const c = new THREE.Scene(), pm = new THREE.PMREMGenerator(ctx.renderer), boule = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d; void main() { vec3 n = normalize(d); float f = smoothstep(0.55, 0.95, dot(n, normalize(vec3(-0.6, 0.7, -0.4)))); gl_FragColor = vec4(mix(vec3(0.05, 0.04, 0.03), vec3(0.34, 0.36, 0.4), smoothstep(-0.1, 0.9, n.y)) + vec3(2.6, 2.3, 1.9) * f, 1.0); }' })); c.add(boule); scene.environment = pm.fromScene(c, 0.03).texture; pm.dispose(); boule.geometry.dispose(); boule.material.dispose(); }

  const places = new Map(), lot = new THREE.Group(); scene.add(lot); let vise = null, pris = null, ouvert = 0, cap = 0, incline = 0, capV = 0, inclineV = 0, nuit = false, foyer = 1.26, net = false;
  const flamme = creerFeux([{ x: 0, y: LANTERNE.meche - 0.008, z: 0, type: 'huile', taille: 0.62 }], temps, { particules: false }), rayon = new THREE.Raycaster(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), souris = new THREE.Vector2(), tenu = new THREE.Vector3();

  /** Une place par sorte d'objet ; plusieurs exemplaires font un petit tas. */
  function placer(id, n) {
    let p = places.get(id); const d = OBJETS[id]; if (p && p.n === n) { p.groupe.visible = p.tas.visible = true; return p; } if (p) lot.remove(p.groupe, p.tas);
    const g = new THREE.Group(), tas = new THREE.Group(), k = Math.min(n, d.max ?? 1), [x, z, a] = d.place; for (let i = 0; i < k; i++) { const o = modele(id, { finesse: 0, graine: i + 1 }); if (i) { const t = i * 2.4 + 0.6, b = o.geometry.boundingBox, l = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5 * 1.25, s = l * (id === 'dirham' ? 1.75 + 0.3 * Math.sin(i * 5) : 1.05 + 0.62 * Math.floor((i - 1) / 3)); o.position.set(Math.cos(t) * s, id === 'dirham' ? 0.0013 * (i % 3) : 0, Math.sin(t) * s); o.rotation.y = r() * 6.28; } (i ? tas : g).add(o); }
    const boite = new THREE.Box3().setFromObject(g), centre = boite.getCenter(new THREE.Vector3()), taille = boite.getBoundingSphere(new THREE.Sphere()).radius; if (id === 'lanterne') g.add(flamme); for (const o of g.children) o.position.sub(centre); tas.position.set(x, plis(x, z) - 0.0015, z); tas.rotation.y = a;
    p = { id, n, groupe: new THREE.Group(), corps: g, tas, centre, taille, x, y: assise(x, z, taille) + centre.y - 0.0015, z, a, leve: 0, main: 0, touche: null }; p.groupe.add(g); lot.add(tas);
    // Une zone un peu plus large que l'objet : un dé se vise sans loupe
    p.touche = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.03, taille * 0.86), 10, 8)); p.touche.visible = false; p.touche.userData.id = id; p.groupe.add(p.touche); places.set(id, p); lot.add(p.groupe); return p;
  }

  /** Froisse l'étoffe en baluchon (k = 0) ou l'étale (k = 1). */
  function deplier(k) {
    const g = tissu.geometry, a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = repos[i], z = repos[i + 2], d = Math.min(1, Math.hypot(x / 0.58, z / 0.4) / 1.2), t = lisse(0, 1, Math.min(1, Math.max(0, k * 1.7 - d * 0.7))), an = 1.3 * (1 - t) * d, c = Math.cos(an), s = Math.sin(an), f = 0.16 + 0.84 * t, h = (1 - t) * (0.03 + 0.15 * d) + 0.09 * Math.sin(t * Math.PI) * d; a[i] = (x * c - z * s) * f; a[i + 1] = repos[i + 1] + h; a[i + 2] = (x * s + z * c) * f; }
    g.attributes.position.needsUpdate = true; if (k < 1 || !net) g.computeVertexNormals(); net = k >= 1; fr.visible = k > 0.9;
  }

  function eclairer() {
    const p = ctx.ciel?.palette, h = ctx.temps.heure; nuit = (ctx.ciel?.nuit ?? 0) > 0.55; const lampe = nuit && places.get('lanterne')?.groupe.visible;
    if (p) { astre.color.setRGB(p.lumiere.x, p.lumiere.y, p.lumiere.z); hemi.color.setRGB(p.cielH.x, p.cielH.y, p.cielH.z); hemi.groundColor.setRGB(p.solH.x, p.solH.y, p.solH.z); }
    // Le soleil vient d'où il est, vu d'Abd al-Rahman, mais jamais de face ni à plat : les objets doivent se lire
    const s = ctx.ciel?.directionLumiere ?? v.set(-0.5, 0.8, -0.4), a = Math.atan2(s.x, s.z) - (ctx.joueur?.angle ?? 0), cote = Math.sin(a) >= 0 ? 1 : -1, haut = Math.max(0.55, Math.min(1.05, Math.asin(Math.min(1, s.y))));
    astre.position.set(cote * Math.cos(haut), Math.sin(haut), -0.5 * Math.cos(haut)).normalize().multiplyScalar(2.4);
    astre.intensity = nuit ? 0.55 : Math.max(1.6, p?.force ?? 5) * 0.95; hemi.intensity = nuit ? 0.16 : 0.19 * Math.max(0.5, p?.hemi ?? 1); scene.environmentIntensity = nuit ? 0.05 : 0.38; flamme.visible = !!lampe; feu.userData.force = lampe ? 0.5 : 0;
    scene.userData.ambiance = nuit ? 'nuit_monde' : 'souk'; scene.userData.ambianceFondu = 0.5; const j = ctx.joueur?.position, biome = j ? ctx.terrain?.biome(j.x, j.z) : 'ville', ville = j && Math.abs(j.x) < 172 && Math.abs(j.z) < 152;
    sols.ville.visible = !!ville && j.y < 14.5 || biome === 'ville' && !ville; sols.toit.visible = !!ville && j.y >= 14.5; sols.dehors.visible = !sols.ville.visible && !sols.toit.visible; void h;
  }

  const api = {
    scene, camera, places,
    get pris() { return pris; }, get vise() { return vise; }, get ouvert() { return ouvert; },
    etaler(liste) { for (const p of places.values()) p.groupe.visible = p.tas.visible = false; for (const { id, n } of liste) { const p = placer(id, n); p.main = p.leve = 0; } vise = pris = null; ouvert = 0; foyer = 1.26; eclairer(); deplier(0); api.maj(0); },
    /** Photographie le monde pour le fond ; à appeler avant le rendu de l'étoffe. */
    photographier() { const R = ctx.renderer; R.setRenderTarget(monde); R.render(ctx.scene, ctx.camera); R.setRenderTarget(null); },
    viser(id) { vise = id && places.get(id)?.groupe.visible ? id : null; },
    prendre(id) { pris = id; cap = capV = -0.35; incline = inclineV = DEBOUT.has(id) ? 0.4 : 1.02; },
    tourner(a, b) { capV += a; inclineV = Math.max(-1.8, Math.min(2.7, inclineV + b)); },
    /** Vrai quand on regarde l'objet par derrière, ou par dessous. */
    get dos() { return pris && (Math.cos(cap) < -0.25 || incline < -0.75 || incline > 2.1); },
    pointer(x, y) {
      camera.updateMatrixWorld(); rayon.setFromCamera(souris.set(x, y), camera); let m0 = null, d = 9; for (const p of places.values()) { if (!p.groupe.visible) continue; p.touche.visible = true; const t = rayon.intersectObject(p.touche, false)[0]; p.touche.visible = false; if (t) { p.touche.getWorldPosition(v2); const e2 = rayon.ray.distanceToPoint(v2) / Math.max(0.03, p.taille); if (e2 < d) { d = e2; m0 = p.id; } } } return m0;
    },
    voisin(id, dx, dy) { const a = places.get(id); if (!a) { let m0 = null, d = 9; for (const p of places.values()) if (p.groupe.visible && Math.hypot(p.x, p.z) < d) { d = Math.hypot(p.x, p.z); m0 = p.id; } return m0; } let m0 = null, note = 9; for (const p of places.values()) { if (p === a || !p.groupe.visible) continue; const x = p.x - a.x, z = p.z - a.z, av = x * dx + z * dy, c = Math.abs(x * dy) + Math.abs(z * dx); if (av > 0.015 && av + c * 1.7 < note) { note = av + c * 1.7; m0 = p.id; } } return m0 ?? id; },
    maj(dt) {
      temps.value += dt; if (camera.aspect !== innerWidth / innerHeight) { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1.6 ? 36 * (1.6 / camera.aspect) ** 0.8 : 36; camera.updateProjectionMatrix(); }
      if (ouvert < 1) { ouvert = Math.min(1, ouvert + dt / 0.85); deplier(ouvert); }
      const k = lisse(0, 1, ouvert), souffle = 0.004 * Math.sin(temps.value * 0.7); fond.material.uniforms.k.value = lisse(0, 0.7, ouvert);
      camera.position.copy(OEIL).multiplyScalar(1.12 - 0.12 * k); camera.position.x += souffle; camera.lookAt(VERS); camera.updateMatrixWorld();
      cap = amortir(cap, capV, 9, dt); incline = amortir(incline, inclineV, 9, dt);
      const vac = 1 + 0.09 * Math.sin(temps.value * 7.1) * Math.sin(temps.value * 2.3) + 0.05 * Math.sin(temps.value * 17); feu.intensity = feu.userData.force * vac * k;
      const la = places.get('lanterne'); let but = 1.26;
      for (const p of places.values()) {
        if (!p.groupe.visible) continue; const moi = p.id === pris, t0 = lisse(0.15, 1, ouvert); if (t0 < 1 || p.tas.scale.x < 1) { p.tas.scale.setScalar(Math.max(0.001, t0)); p.tas.position.set(p.x * t0, p.y - p.centre.y, p.z * t0); } p.main = amortir(p.main, moi ? 1 : 0, moi ? 8 : 10, dt); p.leve = amortir(p.leve, !pris && p.id === vise ? 1 : 0, 12, dt); const t = lisse(0, 1, p.main);
        v.set(p.x * t0, p.y + 0.016 * p.leve + 0.12 * (1 - t0) * Math.abs(Math.sin(p.x * 9)) + 0.05 * Math.sin(t0 * Math.PI), p.z * t0); q.setFromEuler(e.set(-0.1 * p.leve, p.a + 0.16 * p.leve + (1 - t0) * 2, 0));
        if (t > 0.001) { const D = Math.max(0.125, p.taille * 4.1); tenu.set(-0.11 * D, 0.045 * D, -D).applyMatrix4(camera.matrixWorld); q2.setFromEuler(e.set(incline, cap, 0.05 * Math.sin(temps.value * 0.9), 'XYZ')).premultiply(camera.quaternion); v.lerp(tenu, t); q.slerp(q2, t); if (moi) but = 1.26 + (D - 1.26) * t; }
        p.groupe.position.copy(v); p.groupe.quaternion.copy(q);
      }
      if (la?.groupe.visible) { la.groupe.updateMatrixWorld(); feu.position.set(0, LANTERNE.meche + 0.012 - la.centre.y, 0).applyMatrix4(la.groupe.matrixWorld); if (pris === 'lanterne') feu.position.z -= 0.004; }
      foyer = amortir(foyer, but, 9, dt); const u = (scene.userData.profondeur ??= { foyer: 1.26, ouverture: 5 }); u.foyer = foyer; u.ouverture = pris ? 5 * Math.max(1, 0.45 / Math.max(0.12, foyer)) : 9;
    },
    liberer() { monde.dispose(); tissu.geometry.dispose(); },
  };
  return api;
}
