/**
 * Oiseaux (et chauves-souris) en vol : une vraie silhouette par espèce, dessinée une fois et répétée.
 * L'aile a une épaule et un poignet : elle se plie en remontant, le bout suit avec retard. Tout se passe sur la carte graphique.
 *
 *   debut() · poser(nom, x, y, z, cap, roulis, tangage, phase, amplitude, taille) · fin()   à chaque image
 */
import * as THREE from 'three';

/**
 * e : envergure (m) · corps [longueur, demi-épaisseur] · corde : largeur de l'aile à l'épaule · bout : à la pointe · fleche : recul de la pointe
 * doigts : rémiges écartées · queue [longueur, largeur, fourche] · cou : longueur tendue (0 : rentré) · pattes : ce qui dépasse derrière
 * couleurs : dessus, bout d'aile, dessous, tête, bec, queue
 */
const FORMES = {
  hirondelle: { e: 0.33, max: 120, corps: [0.13, 0.014], corde: 0.052, bout: 0.008, fleche: 0.075, queue: [0.075, 0.022, 0.06], c: ['#1d2436', '#17191f', '#cdbfa8', '#3a2430', '#141414', '#1a1e2a'] },
  martinet: { e: 0.42, max: 60, corps: [0.16, 0.017], corde: 0.045, bout: 0.007, fleche: 0.12, queue: [0.05, 0.016, 0.02], c: ['#3b332c', '#2a241f', '#453b32', '#57493c', '#1a1512', '#2f2822'] },
  pipistrelle: { e: 0.22, max: 60, corps: [0.05, 0.012], corde: 0.06, bout: 0.014, fleche: 0.02, feston: 0.35, queue: [0.024, 0.016, -0.01], c: ['#2b211c', '#1d1613', '#3a2c24', '#2b211c', '#1a1411', '#1d1613'] },
  passereau: { e: 0.3, max: 40, corps: [0.15, 0.021], corde: 0.075, bout: 0.03, fleche: 0.015, queue: [0.05, 0.018, 0], c: ['#8d7454', '#5a4632', '#c9b797', '#94795a', '#6b5a40', '#4e3c2c'] },
  huppe: { e: 0.46, max: 6, corps: [0.2, 0.024], corde: 0.12, bout: 0.075, fleche: 0.01, queue: [0.09, 0.026, 0], barre: '#ddd2ba', c: ['#a9764f', '#1c1816', '#c89a72', '#b57e55', '#2a2220', '#1c1816'] },
  pigeon: { e: 0.66, max: 90, corps: [0.27, 0.04], corde: 0.13, bout: 0.03, fleche: 0.06, queue: [0.1, 0.035, 0], c: ['#8f959d', '#4a4e57', '#a4a8ac', '#5d6670', '#3a3432', '#6a7078'] },
  perdrix: { e: 0.5, max: 24, corps: [0.27, 0.052], corde: 0.12, bout: 0.05, fleche: 0.01, queue: [0.06, 0.035, 0], c: ['#8d7058', '#5a4738', '#b08a62', '#8f9aa0', '#9a3c2c', '#8a4e30'] },
  outarde: { e: 1.5, max: 6, corps: [0.52, 0.085], corde: 0.27, bout: 0.09, fleche: 0.06, doigts: 5, queue: [0.17, 0.07, 0], cou: 0.2, c: ['#b39468', '#2a211b', '#dcd2bc', '#b8ab92', '#6b6355', '#a5835a'] },
  heron: { e: 1.85, max: 6, corps: [0.5, 0.065], corde: 0.32, bout: 0.12, fleche: 0.04, doigts: 5, queue: [0.1, 0.05, 0], pattes: 0.36, c: ['#8f9398', '#2a2c32', '#a4a6a8', '#d6d3ca', '#a8893e', '#70757b'] },
  aigrette: { e: 0.95, max: 24, corps: [0.33, 0.042], corde: 0.19, bout: 0.06, fleche: 0.02, queue: [0.06, 0.03, 0], pattes: 0.2, c: ['#dcd9cf', '#d2cfc4', '#c9c6bb', '#dedbd1', '#1c1a1c', '#d6d3c8'] },
  echasse: { e: 0.72, max: 30, corps: [0.24, 0.03], corde: 0.1, bout: 0.02, fleche: 0.07, queue: [0.05, 0.02, 0], cou: 0.04, pattes: 0.2, rouges: '#b0554c', c: ['#17191d', '#101114', '#2a2a2c', '#d9d6cd', '#1a1819', '#b8b6b0'], corpsClair: '#d9d6cd' },
  flamant: { e: 1.6, max: 40, corps: [0.42, 0.075], corde: 0.21, bout: 0.05, fleche: 0.08, queue: [0.06, 0.03, 0], cou: 0.6, pattes: 0.62, rouges: '#a8626a', c: ['#c4655c', '#211a1c', '#b8504a', '#d2aa9e', '#2a1c1c', '#d2aa9e'], corpsClair: '#d2aa9e', noir: 0.6 },
  goeland: { e: 1.35, max: 60, corps: [0.44, 0.06], corde: 0.17, bout: 0.03, fleche: 0.12, queue: [0.12, 0.05, 0], c: ['#8e959d', '#1c1d20', '#d8d6cf', '#dedcd5', '#b08c34', '#dedcd5'], corpsClair: '#dad8d0', noir: 0.82 },
  vautour: { e: 2.6, max: 24, corps: [0.8, 0.13], corde: 0.62, bout: 0.42, fleche: -0.02, doigts: 7, queue: [0.2, 0.13, 0], c: ['#8a6c4a', '#241c18', '#6b5138', '#cfc7b8', '#5e5a52', '#241c18'], noir: 0.45 },
  aigle: { e: 2.1, max: 10, corps: [0.72, 0.09], corde: 0.46, bout: 0.28, fleche: 0.02, doigts: 6, queue: [0.28, 0.12, 0], c: ['#4e3826', '#2a1f18', '#4a3626', '#8a6a42', '#3a3632', '#3a2a1e'] },
  crecerelle: { e: 0.74, max: 8, corps: [0.3, 0.032], corde: 0.12, bout: 0.03, fleche: 0.05, queue: [0.17, 0.03, 0], c: ['#94603c', '#2e2420', '#cdb48e', '#8a8478', '#4a4a4e', '#8a7a64'] },
};

function dessiner(F) {
  const p = [], c = [], w = [], idx = [], k = new THREE.Color(), kk = new THREE.Color(), H = F.e / 2, [L, R] = F.corps, [dessus, bout, dessous, tete, bec, cq] = F.c, corps = F.corpsClair ?? dessus;
  const sommet = (x, y, z, coul, aile = 0) => { p.push(x, y, z); c.push(coul.r, coul.g, coul.b); w.push(aile); return p.length / 3 - 1; };
  const quad = (a, b, d, e) => idx.push(a, b, d, b, e, d);
  // Corps, cou et tête d'une seule coulée : [z, y, rayon, couleur]
  const cou = F.cou ?? 0, av = L * 0.42, S = [[-L * 0.5, 0.004, R * 0.12, corps], [-L * 0.36, 0, R * 0.5, corps], [-L * 0.12, 0, R * 0.95, corps], [L * 0.12, 0, R, corps], [L * 0.28, 0, R * 0.8, corps]];
  if (cou) S.push([L * 0.38, 0, R * 0.42, corps], [av + cou * 0.4, -0.01 * cou, Math.max(0.011, R * 0.24), tete], [av + cou * 0.9, -0.03 * cou, Math.max(0.011, R * 0.22), tete]);
  const zt = av + cou, rt = cou ? Math.max(0.016, R * 0.4) : R * 0.66; S.push([zt, -0.02 * cou, rt, tete], [zt + rt * 1.3, -0.02 * cou, rt * 0.7, tete], [zt + rt * 1.75, -0.03 * cou, rt * 0.34, bec], [zt + rt * (F.pattes ? 4.6 : 2.9), -0.05 * cou - rt * 0.3, rt * 0.04, bec]);
  const n = 7; let avant = -1;
  for (const [z, y, r, coul] of S) { const d = p.length / 3; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; k.set(coul); if (Math.cos(a) < -0.2 && coul === corps && !F.corpsClair) k.lerp(kk.set(dessous), 0.7); sommet(Math.sin(a) * r, y + Math.cos(a) * r * 0.9, z, k); } if (avant >= 0) for (let i = 0; i < n; i++) quad(avant + i, d + i, avant + ((i + 1) % n), d + ((i + 1) % n)); avant = d; }
  // Queue
  const [ql, qw, fourche] = F.queue, q0 = -L * 0.4; k.set(cq); kk.set(cq).multiplyScalar(0.75);
  for (const s of [1, -1]) { const a = sommet(0, 0.003, q0, k), b = sommet(s * R * 0.5, 0.003, q0, k), d = sommet(0, 0, q0 - ql + Math.max(0, fourche) * 0.4, kk), e = sommet(s * qw, 0, q0 - ql - fourche, kk); s > 0 ? quad(a, b, d, e) : quad(b, a, e, d); }
  if (F.pattes) { k.set(F.rouges ?? '#2a2624'); for (const s of [1, -1]) { const e = Math.max(0.004, R * 0.09), a = sommet(s * e, -R * 0.3, -L * 0.3, k), b = sommet(s * e * 3, -R * 0.3, -L * 0.3, k), d = sommet(s * e, -R * 0.3, -L * 0.45 - F.pattes, k), f = sommet(s * e * 2.6, -R * 0.3, -L * 0.45 - F.pattes, k); quad(a, b, d, f); } }
  // Ailes : douze profils le long de l'envergure, bord d'attaque avancé au poignet
  const M = 12, noir = F.noir ?? 0.72, W = 4;
  for (const s of [1, -1]) {
    let prec = -1; const debutX = R * 0.55;
    for (let i = 0; i <= M; i++) {
      const t = i / M, x = debutX + (H * (F.doigts ? 0.8 : 1) - debutX) * t, poignet = Math.exp(-(((t - 0.42) / 0.2) ** 2)), za = L * 0.2 + F.corde * 0.22 * poignet - F.fleche * t * t * 1.3, larg = (F.corde + (F.bout - F.corde) * t ** 1.5) * (1 - (F.doigts ? 0 : 0.75) * Math.max(0, t - 0.85) / 0.15) * (F.feston ? 1 - F.feston * Math.abs(Math.sin(t * Math.PI * 3)) * t : 1);
      const d = p.length / 3;
      for (let j = 0; j <= W; j++) { const u = j / W; k.set(dessus); kk.set(bout); k.lerp(kk, Math.max(THREE.MathUtils.smoothstep(t, noir - 0.12, noir + 0.08), 0.75 * THREE.MathUtils.smoothstep(u, 0.5, 0.85))); if (F.barre && Math.sin(t * 17 + u * 6) > 0.35 && t > 0.15) k.set(F.barre); k.multiplyScalar(0.94 + 0.12 * ((i * 7 + j * 3) % 5) / 5); sommet(s * x, R * 0.35 + 0.05 * larg * Math.sin(u * 3), za - larg * u, k, (x - debutX) / (H - debutX)); }
      if (prec >= 0) for (let j = 0; j < W; j++) s > 0 ? quad(prec + j, d + j, prec + j + 1, d + j + 1) : quad(d + j, prec + j, d + j + 1, prec + j + 1); prec = d;
    }
    // Rémiges en doigts, écartées
    if (F.doigts) for (let i = 0; i < F.doigts; i++) {
      const u = i / (F.doigts - 1), x0 = H * 0.78, z0 = L * 0.2 - F.fleche - F.bout * (0.04 + 0.8 * u), a = -0.32 + 1.05 * u, l = H * (0.26 - 0.1 * Math.abs(u - 0.3)), e = F.bout * 0.075, dx = Math.cos(a), dz = -Math.sin(a) * 0.8; k.set(bout);
      const A = sommet(s * x0, R * 0.35, z0 + e, k, 0.8), B = sommet(s * x0, R * 0.35, z0 - e, k, 0.8), D = sommet(s * (x0 + dx * l), R * 0.35 + H * 0.02, z0 + dz * l + e * 0.35, k, 1), E = sommet(s * (x0 + dx * l), R * 0.35 + H * 0.02, z0 + dz * l - e * 0.35, k, 1); s > 0 ? quad(A, D, B, E) : quad(D, A, E, B);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aAile', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const SOMMET = /* glsl */`#include <begin_vertex>
if (aAile > 0.0) {
  float cote_ = sign(position.x), l_ = aAile * uDemi, m_ = min(l_, uDemi * 0.42), b_ = l_ - m_, bat_ = sin(aVol.x), monte_ = max(0.0, cos(aVol.x)) * aVol.y;
  float a1 = aVol.z + aVol.y * bat_, a2 = a1 * 0.45 + aVol.y * 0.95 * sin(aVol.x - 1.05) - monte_ * 0.35;
  float base_ = abs(position.x) - l_; b_ *= 1.0 - 0.28 * monte_;
  transformed.x = cote_ * (base_ + m_ * cos(a1) + b_ * cos(a2)); transformed.y += m_ * sin(a1) + b_ * sin(a2); transformed.z -= b_ * 0.45 * monte_;
}`;

export function creerSilhouettes(scene) {
  const lots = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const [nom, F] of Object.entries(FORMES)) {
    const g = dessiner(F), vol = new THREE.InstancedBufferAttribute(new Float32Array(F.max * 3), 3).setUsage(THREE.DynamicDrawUsage), demi = { value: F.e / 2 }; g.setAttribute('aVol', vol);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.name = 'vol';
    mat.onBeforeCompile = (s) => { s.uniforms.uDemi = demi; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aVol; attribute float aAile; uniform float uDemi; varying float vAile;').replace('#include <begin_vertex>', SOMMET + '\nvAile = aAile;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAile;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vAile > 0.0 && !gl_FrontFacing) diffuseColor.rgb *= 1.12;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.05 * step(0.001, vAile);\n#include <opaque_fragment>'); };
    mat.customProgramCacheKey = () => 'faune-vol';
    const im = new THREE.InstancedMesh(g, mat, F.max); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.visible = false; im.name = 'vol:' + nom; im.castShadow = F.e > 1; scene.add(im);
    lots[nom] = { im, vol, n: 0, max: F.max, e: F.e, diedre: F.doigts ? 0.12 : nom === 'goeland' ? 0.1 : 0.04 };
  }
  return {
    lots,
    debut() { for (const k in lots) lots[k].n = 0; },
    /** @returns {boolean} faux si trop loin pour être vu ou s'il n'y a plus de place */
    poser(nom, x, y, z, cap, roulis, tangage, phase, ampli, taille = 1) {
      const l = lots[nom]; if (!l || l.n >= l.max) return false; const i = l.n++;
      l.im.setMatrixAt(i, m.compose(P.set(x, y, z), q.setFromEuler(eul.set(-tangage, cap, roulis)), E.set(taille, taille, taille)));
      const v = l.vol.array; v[i * 3] = phase; v[i * 3 + 1] = ampli; v[i * 3 + 2] = l.diedre; return true;
    },
    fin() { for (const k in lots) { const l = lots[k]; l.im.count = l.n; l.im.visible = l.n > 0; if (l.n) { l.im.instanceMatrix.needsUpdate = true; l.vol.needsUpdate = true; } } },
  };
}
