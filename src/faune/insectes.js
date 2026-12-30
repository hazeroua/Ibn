/**
 * Les tout petits : mouches autour des bêtes et des étals, papillons des jardins, abeilles des ruches, scarabées du sable.
 * Ils grandissent de rien à leur taille entre douze et huit mètres : à cette distance, l'œil ne les distingue pas encore.
 * Pas de lucioles : les vers luisants d'Ifriqiya s'éteignent en juillet, l'aventure commence en septembre. [P]
 */
import * as THREE from 'three';
import { creerHasard } from '../coeur/hasard.js';

const N = 46, GENRES = {
  mouche: { taille: 0.007, couleur: '#14120f', aile: '#6a6a66', vitesse: 1.6, bat: 0 },
  papillon: { taille: 0.024, couleur: '#c9b67c', aile: '#d8c98e', vitesse: 0.9, bat: 13 },
  abeille: { taille: 0.011, couleur: '#6a4a1c', aile: '#8a8478', vitesse: 2.2, bat: 0 },
};
/** Deux ailes et un corps ; aAile dit au nuanceur ce qui bat. */
function forme() {
  const p = [], w = [], idx = [], v = (x, y, z, a) => { p.push(x, y, z); w.push(a); };
  for (const s of [1, -1]) { const b = p.length / 3; v(s * 0.08, 0, 0.5, 0); v(s * 1.25, 0, 0.95, 1); v(s * 1.05, 0, -0.1, 1); v(s * 0.75, 0, -0.85, 1); v(s * 0.08, 0, -0.45, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 4, b + 2, b + 3, b + 4); }
  const b = p.length / 3; for (const [z, r] of [[0.75, 0.05], [0.4, 0.17], [-0.2, 0.15], [-0.95, 0.03]]) for (let i = 0; i < 4; i++) { const a = i * 1.5708; v(Math.sin(a) * r, Math.cos(a) * r, z, -1); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const a = b + i * 4 + j, c = b + i * 4 + ((j + 1) % 4); idx.push(a, a + 4, c, c, a + 4, c + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aAile', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Ruche couchée, d'écorce et de vannerie enduite d'argile : un long cylindre bouché, un trou d'envol. [H] */
function ruche() {
  const p = [], c = [], n = [], k = new THREE.Color(), ajouter = (g, coul) => { const q = g.toNonIndexed(); q.computeVertexNormals(); for (let i = 0; i < q.attributes.position.count; i++) { const x = q.attributes.position.getX(i), y = q.attributes.position.getY(i), z = q.attributes.position.getZ(i), b = 0.86 + 0.14 * Math.sin(z * 90 + Math.sin(x * 40) * 2) * Math.sin(y * 55 + z * 11); k.set(coul).multiplyScalar(b); p.push(x, y, z); c.push(k.r, k.g, k.b); n.push(q.attributes.normal.getX(i), q.attributes.normal.getY(i), q.attributes.normal.getZ(i)); } };
  const f = new THREE.CylinderGeometry(0.17, 0.18, 0.95, 18, 14, true).rotateX(Math.PI / 2), P = f.attributes.position; for (let i = 0; i < P.count; i++) { const e = 1 + 0.025 * Math.sin(P.getZ(i) * 60) + 0.02 * Math.sin(i * 7.3); P.setX(i, P.getX(i) * e); P.setY(i, P.getY(i) * e + 0.19); } ajouter(f, '#a08058');
  for (const s of [1, -1]) { const d = new THREE.CircleGeometry(0.17, 18); if (s < 0) d.rotateY(Math.PI); d.translate(0, 0.19, s * 0.455); ajouter(d, '#8d6e4a'); } const t = new THREE.CircleGeometry(0.018, 8); t.translate(0, 0.11, 0.46); ajouter(t, '#120d09');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function scarabee() {
  const g = new THREE.SphereGeometry(0.013, 10, 7), b = new THREE.SphereGeometry(0.02, 10, 8), p = [], c = [], n = []; g.scale(0.85, 0.6, 1.2); g.translate(0, 0.009, 0); b.translate(0, 0.02, 0.032);
  for (const [q0, k] of [[g, 0.012], [b, 0.09]]) { const q = q0.toNonIndexed(); for (let i = 0; i < q.attributes.position.count; i++) { p.push(q.attributes.position.getX(i), q.attributes.position.getY(i), q.attributes.position.getZ(i)); n.push(q.attributes.normal.getX(i), q.attributes.normal.getY(i), q.attributes.normal.getZ(i)); c.push(k, k * 0.75, k * 0.5); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return G;
}

/** @param peuplement pour trouver les bêtes que les mouches suivent */
export function creerInsectes(ctx, peuplement) {
  const { scene, terrain, collisions } = ctx, h = creerHasard(4242), g = forme(), bat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aBat', bat);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.name = 'insectes'; mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAile; attribute float aBat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aAile > 0.5) { float a_ = aBat; transformed.y = abs(position.x) * sin(a_); transformed.x = position.x * cos(a_); }').replace('#include <color_vertex>', '#include <color_vertex>\nif (aAile < -0.5) vColor.rgb *= 0.4;'); }; mat.customProgramCacheKey = () => 'faune-insectes';
  const im = new THREE.InstancedMesh(g, mat, N), C = new THREE.Color(); for (let i = 0; i < N; i++) im.setColorAt(i, C.set('#ffffff')); im.count = 0; im.frustumCulled = false; im.name = 'insectes'; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im);
  const L = Array.from({ length: N }, () => ({ genre: null, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, a: h() * 6, t: 0, vit: 1, suit: null }));
  // Ruches : quelques-unes à l'oliveraie et sur le chemin du Zaghouan
  const RUCHES = [], A = terrain.LIEUX; for (const [l, dx, dz] of [[A?.oliveraie, 31, -22], [A?.montagne, 48, -178]]) if (l) for (let i = 0; i < 5; i++) { const x = l.x + dx + i * 0.62, z = l.z + dz + 0.12 * Math.sin(i * 4); RUCHES.push({ x, z, y: terrain.hauteur(x, z) }); }
  const mr = new THREE.MeshLambertMaterial({ vertexColors: true }); mr.name = 'restes'; const ir = new THREE.InstancedMesh(ruche(), mr, Math.max(1, RUCHES.length)); ir.count = RUCHES.length; ir.castShadow = ir.receiveShadow = true; ir.name = 'ruches'; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  RUCHES.forEach((r, i) => { ir.setMatrixAt(i, m.compose(P.set(r.x, r.y - 0.02, r.z), q.setFromAxisAngle(Y, 0.06 * Math.sin(i * 5)), S.set(1, 1, 1))); collisions.ajouterCylindre?.({ x: r.x, y: r.y, z: r.z, r: 0.3, h: 0.4, marchable: false }); }); ir.computeBoundingSphere(); scene.add(ir);
  const sc = new THREE.InstancedMesh(scarabee(), mr, 5), SC = Array.from({ length: 5 }, () => ({ x: 1e6, z: 0, a: h() * 6 })); sc.count = 0; sc.frustumCulled = false; sc.name = 'scarabees'; scene.add(sc);
  let tick = 0, bzz = 0;

  /** Où naît le prochain insecte : une ruche proche, une bête, ou l'herbe. */
  function naitre(o, c, heure) {
    o.genre = null; o.suit = null; o.t = 4 + h() * 9; if (heure < 6.5 || heure > 18.8) return;
    for (let i = 0; i < 2; i++) { const r = RUCHES[Math.floor(h() * RUCHES.length)]; if (r && Math.hypot(r.x - c.x, r.z - c.z) < 14 && h() < 0.8) { o.genre = GENRES.abeille; o.ox = r.x + (h() - 0.5) * 2.4; o.oy = r.y + 0.25 + h() * 0.9; o.oz = r.z + 0.5 + h() * 2.5; return; } }
    const gr = peuplement.groupes; for (let i = 0; i < 3; i++) { const e = gr[Math.floor(h() * gr.length)]; if (e?.actif && e.d < 16 && e.E.h > 0.5 && !e.E.vol) { const b = e.membres[Math.floor(h() * e.n)]; o.genre = GENRES.mouche; o.suit = b; o.ox = (h() - 0.5) * e.E.h * 0.7; o.oy = e.E.h * (0.7 + h() * 0.5); o.oz = (h() - 0.5) * e.E.h; return; } }
    const ch = ctx.cheval; if (ch?.groupe?.visible && h() < 0.2 && Math.hypot(ch.position.x - c.x, ch.position.z - c.z) < 12) { o.genre = GENRES.mouche; o.suit = ch.position; o.ox = (h() - 0.5) * 0.9; o.oy = 1.2 + h() * 0.7; o.oz = (h() - 0.5) * 1.8; return; }
    const a = h() * 6.283, r = 3 + h() * 8, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, b = terrain.biome(x, z), y = terrain.hauteur(x, z); if ((terrain.niveauEau(x, z) ?? -1) > y) return;
    if ((b === 'olivier' || b === 'steppe' || b === 'montagne') && h() < (b === 'olivier' ? 0.22 : 0.08) && !(ctx.vivant?.pluie > 0.2)) { o.genre = GENRES.papillon; o.ox = x; o.oy = y + 0.35 + h() * 0.7; o.oz = z; } else if (b === 'ville' && h() < 0.16) { o.genre = GENRES.mouche; o.ox = x; o.oy = collisions.sol(x, c.y, z) + 0.5 + h(); o.oz = z; }
  }
  return {
    ruches: RUCHES,
    maj(dt) {
      tick++; const c = ctx.camera.position, t = ctx.temps.ecoule, heure = ctx.temps.heure; let n = 0;
      for (let i = 0; i < N; i++) {
        const o = L[i], G = o.genre; o.t -= dt; if (!G) { if (o.t < 0) naitre(o, c, heure); continue; }
        const bx = o.suit ? o.suit.x : 0, by = o.suit ? o.suit.y : 0, bz = o.suit ? o.suit.z : 0, k = G.vitesse, p = i * 1.7, am = G === GENRES.papillon ? 0.9 : G === GENRES.abeille ? 0.55 : 0.28;
        const x = bx + o.ox + am * (Math.sin(t * k * 1.1 + p) + 0.6 * Math.sin(t * k * 2.7 + p * 2)), y = by + o.oy + am * 0.45 * (Math.sin(t * k * 1.9 + p * 3) + 0.4 * Math.sin(t * k * 5 + p)), z = bz + o.oz + am * (Math.cos(t * k * 1.3 + p) + 0.6 * Math.cos(t * k * 3.1 + p * 1.4));
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(x - c.x, y - c.y, z - c.z); o.x = x; o.y = y; o.z = z; if (dx * dx + dz * dz > 1e-7) o.a = Math.atan2(dx, dz);
        if (d > 13 || (o.t < 0 && d > 9)) { o.genre = null; o.t = h() * 2; continue; }
        const s = G.taille * Math.max(0, Math.min(1, (12 - d) / 4)); if (s < 1e-4) continue;
        im.setMatrixAt(n, m.compose(P.set(x, y, z), q.setFromAxisAngle(Y, o.a), S.set(s, s, s))); im.setColorAt(n, C.set(i % 3 || G !== GENRES.papillon ? G.aile : '#a8623a')); bat.array[n] = G.bat ? 0.35 + 1.0 * Math.sin(t * G.bat + p) : 0.5 * Math.sin(tick * 2.1 + p); n++;
        if (G !== GENRES.papillon && d < 2.2 && (bzz -= dt) < 0) { bzz = 5 + h() * 8; ctx.son?.jouer('mouche', { distance: d, volume: 0.5, pan: peuplement.cote(x, z, d) }); }
      }
      im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = bat.needsUpdate = im.instanceColor.needsUpdate = true; }
      // Scarabées : ils poussent leur boule à reculons, au soleil bas
      let s = 0; const dune = heure > 6 && heure < 19; for (const o of SC) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d > 9) { if (tick % 20) continue; const a = h() * 6.283, x = c.x + Math.sin(a) * 7.5, z = c.z + Math.cos(a) * 7.5; if (!dune || terrain.biome(x, z) !== 'dune') continue; o.x = x; o.z = z; continue; } o.a += dt * 0.4 * Math.sin(t * 0.7 + o.a); o.x += Math.sin(o.a) * 0.05 * dt; o.z += Math.cos(o.a) * 0.05 * dt; const e = Math.max(0.01, Math.min(1, (7.4 - d) / 2)); sc.setMatrixAt(s++, m.compose(P.set(o.x, terrain.hauteur(o.x, o.z), o.z), q.setFromAxisAngle(Y, o.a), S.set(e, e, e))); }
      sc.count = s; sc.visible = s > 0; if (s) sc.instanceMatrix.needsUpdate = true;
    },
  };
}
