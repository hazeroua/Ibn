/**
 * Poussière, sable, embruns, mottes et pollen : un seul lot de petites nappes animées sur la carte graphique.
 * `emettre(genre, x, y, z, nombre, force, vx, vz)` ; genres : poussiere, sable, eau, pollen, motte.
 * Une bouffée naît basse et courte, s'étire le long de sa course, se troue puis se pose ; à contre-jour ses bords s'allument.
 */
import * as THREE from 'three';
import { uVent } from './brume.js';
import { poidsDunes, distanceSebkha } from './relief.js';

const MAX = 900, SUITE = 0.18; // part de la vitesse du cheval que donne personnages/monture.js
/** c : couleur (linéaire) ; sorte 0 bouffée, 1 grain ou goutte, 2 motte qui retombe */
const GENRES = {
  poussiere: { c: [0.45, 0.375, 0.27], vie: 2.1, taille: 0.42, a: 0.54, haut: 0.5, vent: 0.3, sorte: 0 },
  sable: { c: [0.62, 0.45, 0.265], vie: 1.9, taille: 0.6, a: 0.24, haut: 0.25, vent: 3.4, sorte: 0 },
  eau: { c: [0.83, 0.93, 1.0], vie: 0.7, taille: 0.10, a: 0.6, haut: 2.6, vent: 0.1, sorte: 1 },
  pollen: { c: [1.0, 0.83, 0.4], vie: 6, taille: 0.035, a: 0.75, haut: 0.12, vent: 0.45, sorte: 1 },
  motte: { c: [0.15, 0.10, 0.062], vie: 0.8, taille: 0.021, a: 1, haut: 2.6, vent: 0, sorte: 2 },
};

export function creerParticules(ctx) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = MAX;
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 4), don = new Float32Array(MAX * 4), col = new Float32Array(MAX * 4);
  don.fill(-100);
  const attributs = { lieu: [pos, 3], vel: [vel, 4], don: [don, 4], teinte: [col, 4] }, noms = Object.keys(attributs);
  for (const n of noms) g.setAttribute(n, new THREE.InstancedBufferAttribute(...attributs[n]).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
    uniforms: { ...uVent, temps: { value: 0 }, ciel: { value: new THREE.Vector3(1, 1, 1) }, soleil: { value: new THREE.Vector3(1, 1, 1) }, astre: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: /* glsl */`
      attribute vec3 lieu; attribute vec4 vel, don, teinte;
      uniform float temps; uniform vec4 uVent; uniform vec3 astre;
      varying vec4 vC; varying vec2 vP; varying vec4 vS;
      void main() {
        float t = temps - don.x, u = t / don.y;
        if (u < 0.0 || u > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec4(0.0); vP = vec2(0.0); vS = vec4(0.0); return; }
        float sorte = teinte.w, f = (1.0 - exp(-t * 2.2)) / 2.2, graine = fract(don.x * 7.13 + lieu.x * 3.7 + lieu.z * 5.3);
        vec3 p = lieu + vec3(vel.x, vel.y, vel.z) * f, v = cameraPosition - p; float loin = length(v); v /= loin;
        p.xz += uVent.xy * uVent.w * vel.w * t;
        vec3 cote = normalize(cross(vec3(0.0, 1.0, 0.0), v)), haut = cross(v, cote); vec2 e;
        if (sorte < 0.5) { // bouffée : elle s'allonge dans le sens de la course, monte un peu, puis retombe
          vec3 c = vec3(vel.x + uVent.x * 0.4, 0.0, vel.z + uVent.y * 0.4); c -= v * dot(c, v); if (dot(c, cote) < 0.0) c = -c; cote = normalize(cote * 0.9 + c * 0.9); haut = normalize(cross(v, cote));
          float large = don.z * (0.55 + 2.3 * sqrt(u) + 0.5 * graine); e = vec2(large * (1.15 + 0.5 * u), large * (0.62 - 0.18 * u)); p.y += e.y * 0.55 - 0.22 * u * u * don.z;
        } else if (sorte < 1.5) { p.y += sin(t * 1.7 + lieu.x * 9.0) * 0.05 * step(don.z, 0.06) - (don.z > 0.06 ? 3.2 * t * t : 0.0); e = vec2(don.z * (0.7 + 0.6 * u)); }
        else { p.y = max(lieu.y, lieu.y + vel.y * t - 4.9 * t * t); p.xz = lieu.xz + vel.xz * min(t, vel.y / 4.9 + 0.02); e = vec2(don.z); float a = graine * 6.28 + t * 9.0 * step(lieu.y + 0.001, p.y); vec3 k = cote * cos(a) + haut * sin(a); haut = haut * cos(a) - cote * sin(a); cote = k; }
        vP = position.xy; vS = vec4(sorte, u, graine * 57.0, pow(max(0.0, dot(-v, astre)), 5.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(p + cote * position.x * e.x + haut * position.y * e.y, 1.0);
        float fin = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.30, 1.0, u)), grain = 1.0 - smoothstep(0.05, 0.12, don.z); // un grain de pollen contre l'œil ne devient pas une boule de lumière
        if (sorte > 1.5) { fin = 1.0 - smoothstep(0.9, 1.0, u); grain = 0.0; }
        vC = vec4(teinte.rgb, don.w * fin * smoothstep(mix(0.4, 1.5, grain), mix(1.8, 8.0, grain), loin));
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 ciel, soleil; varying vec4 vC; varying vec2 vP; varying vec4 vS;
      float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float r = length(vP); if (vC.a < 0.002) discard;
        if (vS.x > 1.5) { if (length(vP * vec2(1.0, 1.35 + 0.5 * fract(vS.z))) > 0.35 + 0.75 * n2(vP * 1.7 + vS.z)) discard; /* éclat de terre, jamais une bille */ gl_FragColor = vec4(vC.rgb * (ciel * 1.1 + soleil * (0.25 + 0.35 * vP.y)), 1.0); return; }
        if (vS.x > 0.5) { gl_FragColor = vec4(vC.rgb * (ciel + soleil), vC.a * smoothstep(1.0, 0.15, r)); return; }
        vec2 q = vP * vec2(2.1, 1.35) + vS.z; float n = n2(q + vec2(0.0, -vS.y * 0.7)) * 0.5 + n2(q * 2.3 + 7.0) * 0.3 + n2(q * 5.1 - vS.y) * 0.2;
        float corps = 1.0 - r * r, d = clamp(corps * 1.25 + (n - 0.5) * 2.1 - 0.30 - 0.45 * vS.y, 0.0, 1.0) * smoothstep(1.0, 0.72, r); if (d < 0.004) discard; // elle se troue en vieillissant
        float a = vC.a * (1.0 - exp(-2.2 * d)), mince = 1.0 - smoothstep(0.05, 0.75, d), relief = 0.72 + 0.34 * vP.y + 0.35 * (n - 0.5);
        gl_FragColor = vec4(vC.rgb * (ciel * (0.8 + 0.25 * vP.y) + soleil * (0.42 * relief + vS.w * (0.55 + 1.5 * mince))), a);
      }`,
  });
  const lot = new THREE.Mesh(g, m); lot.frustumCulled = false; lot.renderOrder = 5; lot.name = 'poussière'; ctx.scene.add(lot);
  let suivant = 0, modifie = false, sable = 0, pollen = 0;

  /** Une particule. `retard` : elle naîtra un peu plus tard. */
  function un(genre, x, y, z, force, vx, vz, retard, eclat) {
    const G = GENRES[genre] ?? GENRES.poussiere, i = suivant; suivant = (suivant + 1) % MAX;
    const a = Math.random() * 6.283, r = Math.random() * (G.sorte === 2 ? 1.1 : 0.55) * force, v = (0.86 + Math.random() * 0.28) * eclat;
    pos[i * 3] = x + Math.cos(a) * 0.1; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z + Math.sin(a) * 0.1;
    vel[i * 4] = Math.cos(a) * r + vx; vel[i * 4 + 1] = G.haut * (0.4 + Math.random()) * force; vel[i * 4 + 2] = Math.sin(a) * r + vz; vel[i * 4 + 3] = G.vent;
    don[i * 4] = m.uniforms.temps.value + retard; don[i * 4 + 1] = G.vie * (0.7 + Math.random() * 0.6); don[i * 4 + 2] = G.taille * (0.6 + Math.random() * 0.8) * (genre === 'pollen' ? 1 : 0.6 + 0.4 * force); don[i * 4 + 3] = G.a * (0.6 + Math.random() * 0.5);
    let R = G.c[0], V = G.c[1], B = G.c[2];
    if (genre === 'poussiere' && poidsDunes(x, z) > 0.4) { R = 0.62; V = 0.45; B = 0.265; } else if (genre === 'poussiere' && distanceSebkha(x, z) < 1) { R = 0.66; V = 0.6; B = 0.53; }
    col[i * 4] = R * v; col[i * 4 + 1] = V * v; col[i * 4 + 2] = B * v; col[i * 4 + 3] = G.sorte; modifie = true;
  }

  const api = {
    emettre(genre, x, y, z, nombre = 1, force = 1, vx = 0, vz = 0) {
      const V = Math.hypot(vx, vz) / SUITE;
      if (genre === 'poussiere' && nombre >= 8 && V > 6) { // galop : chaque sabot, à son tour et à sa place, lève sa bouffée et arrache un peu de terre
        const ux = vx / (V * SUITE), uz = vz / (V * SUITE);
        for (let k = 0; k < 4; k++) {
          const t = [0, 0.06, 0.13, 0.19][k], c = k & 1 ? 0.17 : -0.17, l = k < 2 ? -0.75 : 0.55, px = x + ux * (V * t + l) - uz * c, pz = z + uz * (V * t + l) + ux * c, py = ctx.terrain.hauteur(px, pz) + 0.02;
          for (let j = 0; j < 3; j++) un('poussiere', px, py, pz, force * (0.75 + 0.3 * j), vx * (0.9 - 0.55 * j), vz * (0.9 - 0.55 * j), t + j * 0.03, 1);
          for (let j = 0; j < 2; j++) un('motte', px, py + 0.02, pz, 0.7 + 0.4 * Math.random(), -vx * (0.2 + 0.7 * Math.random()), -vz * (0.2 + 0.7 * Math.random()), t, 1);
        }
        return;
      }
      for (let k = 0; k < nombre; k++) un(genre, x, y, z, force, vx, vz, genre === 'poussiere' ? Math.random() * 0.12 : 0, 1);
    },
    maj(dt) {
      m.uniforms.temps.value += dt;
      const { camera, ciel } = ctx, p = camera.position, q = ciel.palette, h = q.cielH, l = q.lumiere, i = q.hemi * 0.3, j = q.force * 0.13;
      m.uniforms.ciel.value.set(h.x * i, h.y * i, h.z * i); m.uniforms.soleil.value.set(l.x * j, l.y * j, l.z * j).multiplyScalar(1.5); { const w = m.uniforms.soleil.value, gris = w.x * 0.3 + w.y * 0.59 + w.z * 0.11; w.set(w.x + (gris - w.x) * 0.35, w.y + (gris - w.y) * 0.35, w.z + (gris - w.z) * 0.35); } if (ciel.directionLumiere) m.uniforms.astre.value.copy(ciel.directionLumiere);
      // Le vent soulève le sable au ras des dunes et de la sebkha
      sable -= dt;
      if (sable < 0) {
        sable = 0.07;
        const a = Math.random() * 6.283, r = 6 + Math.random() * 38, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (poidsDunes(x, z) > 0.5 || distanceSebkha(x, z) < 1) api.emettre('sable', x, ctx.terrain.hauteur(x, z) + 0.05, z, 1, 1.5, 1.5, 1);
      }
      // Pollen doré dans la lumière
      pollen -= dt;
      if (pollen < 0) {
        pollen = 0.11;
        const a = Math.random() * 6.283, r = 2 + Math.random() * 11, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (ciel.nuit < 0.5) api.emettre('pollen', x, ctx.terrain.hauteur(x, z) + 0.4 + Math.random() * 2.4, z, 1, 0.4);
      }
      if (modifie) { for (let n = 0; n < noms.length; n++) g.attributes[noms[n]].needsUpdate = true; modifie = false; }
    },
  };
  return api;
}
