/**
 * La nappe : un maillage fin qui suit la caméra (mailles de 12,5 cm, puis 25, 50 cm et 1 m), posé sur le vrai petit relief.
 *
 * Quatre niveaux emboîtés, chacun rangé dans une couche de deux textures toriques : en avançant, on ne calcule que les
 * rangées qui entrent. Au bord d'un niveau, le relief rejoint exactement celui du niveau suivant ; au bord du dernier, celui
 * du grand terrain, qui s'enfonce sous la nappe. Le nuanceur relit le même relief par pixel pour la lumière.
 *
 *   const nappe = creerNappe({ base, pente, teinter })
 *   nappe.habiller(materiau, 'ville' | 'dehors')   crée l'objet affiché avec ce matériau, déjà préparé par `greffer`
 *   nappe.maj(camera) · nappe.preparer(x, z)
 */
import * as THREE from 'three';
import { avantImage } from '../coeur/brume.js';
import { micro, horsVille } from './sol_micro.js';

const M = 192, T = 200, NIVEAUX = 4, BLOC = 32, DEMI = M / 2;
const PAS = [0.125, 0.25, 0.5, 1];
const TC = 64, PC = 4000 / 1024; // couleurs du grand terrain : un point par sommet

/** Centre de la nappe (monde) et demi-côté sous lequel le grand sol s'efface. Partagé par tous les sols. */
export const uTrou = { value: new THREE.Vector3(0, 0, -1) };
const uCentres = { value: Array.from({ length: NIVEAUX }, () => new THREE.Vector2()) };

export const NAPPE_SOMMET_PARS = /* glsl */`
attribute vec3 bloc;
uniform highp sampler2DArray uSolH; uniform vec2 uSolC[${NIVEAUX}];
varying vec3 vSolP; varying vec2 vSolN; // position, puis (niveau, part du niveau suivant)
vec2 solLire(ivec2 c, int n) { return texelFetch(uSolH, ivec3(((c % ${T}) + ${T}) % ${T}, n), 0).rg; }
float solPas(int n) { return n == 0 ? ${PAS[0].toFixed(3)} : n == 1 ? ${PAS[1].toFixed(3)} : n == 2 ? ${PAS[2].toFixed(3)} : ${PAS[3].toFixed(3)}; }
vec3 solSommet() {
  ivec2 c = ivec2(bloc.xy) + ivec2(position.xz + 0.5); int n = int(bloc.z + 0.5); float pas = solPas(n); vec2 w = vec2(c) * pas;
  vec2 h = solLire(c, n), e = abs(w - uSolC[n]) / (${DEMI.toFixed(1)} * pas); float m = smoothstep(0.76, 0.94, max(e.x, e.y));
  if (m > 0.0) {
    if (n == ${NIVEAUX - 1}) h.g = mix(h.g, h.r, m);
    else {
      ivec2 b = ivec2(floor(vec2(c) * 0.5)), f = c - b * 2; float a0 = solLire(b, n + 1).g;
      if (f.x + f.y > 0) { float a3 = solLire(b + f, n + 1).g; a0 = 0.5 * (a0 + a3); }
      h.g = mix(h.g, a0, m);
    }
  }
  if (n > 0) { vec2 d = abs(w - uSolC[n - 1]); if (max(d.x, d.y) < ${DEMI.toFixed(1)} * solPas(n - 1) - 2.1 * pas) h.g -= 1.2; } // le niveau plus fin prend la place
  vSolN = vec2(float(n), m);
  return vec3(w.x, h.g - 0.0025 * float(n), w.y);
}`;
export const NAPPE_FRAGMENT_PARS = /* glsl */`
varying vec3 vSolP; varying vec2 vSolN;
uniform mediump sampler2DArray uSolF; // relief (m), terre à vif, eau (m), pierre taillée
float solPas(float n) { return exp2(n) * ${PAS[0].toFixed(3)}; }
vec4 solFin(vec2 p, float n) { return texture(uSolF, vec3((p / solPas(n) + 0.5) / ${T.toFixed(1)}, n)); }
/** Lecture arrondie (quatre prises) : une rive en biais ne montre pas les mailles. */
vec4 solDoux(vec2 p, float n) {
  vec2 q = p / solPas(n) + 0.5, c = floor(q - 0.5) + 0.5, f = q - c, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, u = (c - 1.0 + w1 / a) / ${T.toFixed(1)}, v = (c + 1.0 + w3 / b) / ${T.toFixed(1)};
  return (texture(uSolF, vec3(u, n)) * a.x + texture(uSolF, vec3(v.x, u.y, n)) * b.x) * a.y + (texture(uSolF, vec3(u.x, v.y, n)) * a.x + texture(uSolF, vec3(v, n)) * b.x) * b.y;
}
vec4 solLireFin(vec2 p) { float n = floor(vSolN.x + 0.5); vec4 a = solFin(p, n); if (a.b > -0.045 && n < 1.5) a = solDoux(p, n); /* arrondi près des rives seulement */ if (vSolN.y > 0.01) a = mix(a, n > ${NIVEAUX - 1.5} ? vec4(0.0, a.g, a.b, a.a) : solFin(p, n + 1.0), vSolN.y); return a; }
/** Pente du petit relief (dx, dz), adoucie sur une maille. */
vec2 solPente(vec2 p) {
  float n = floor(vSolN.x + 0.5), e = solPas(n) * 0.75; vec2 g = vec2(solFin(p + vec2(e, 0.0), n).r - solFin(p - vec2(e, 0.0), n).r, solFin(p + vec2(0.0, e), n).r - solFin(p - vec2(0.0, e), n).r) / (2.0 * e);
  return n > ${NIVEAUX - 1.5} ? g * (1.0 - vSolN.y) : g;
}`;
/** À mettre dans le sommet d'un grand sol qui doit céder la place à la nappe. */
export const TROU_PARS = 'uniform vec3 uSolTrou;';
export const TROU = 'if (max(abs(transformed.x - uSolTrou.x), abs(transformed.z - uSolTrou.y)) < uSolTrou.z) transformed.y -= 3.0;';

export function creerNappe({ base, pente, teinter }) {
  const donneesH = new Float32Array(T * T * 2 * NIVEAUX), donneesF = new Uint16Array(T * T * 4 * NIVEAUX), demi = THREE.DataUtils.toHalfFloat;
  const texture = (d, format, type, filtre, repete) => { const t = new THREE.DataArrayTexture(d, T, T, NIVEAUX); t.format = format; t.type = type; t.magFilter = t.minFilter = filtre; t.wrapS = t.wrapT = repete; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const tH = texture(donneesH, THREE.RGFormat, THREE.FloatType, THREE.NearestFilter, THREE.ClampToEdgeWrapping), tF = texture(donneesF, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter, THREE.RepeatWrapping);
  const couleurs = new Uint8Array(TC * TC * 4), poids = new Uint8Array(TC * TC * 4), plan = (d) => { const t = new THREE.DataTexture(d, TC, TC, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
  const tC = plan(couleurs), tM = plan(poids);
  const uniformes = { uSolCalme: { value: 1 }, uSolH: { value: tH }, uSolF: { value: tF }, uSolC: uCentres, uSolCouleur: { value: tC }, uSolPoids: { value: tM } };
  const D = { h: 0, nu: 0, eau: 0, aux: 0 }, mod = (a, n) => ((a % n) + n) % n;

  function point(n, i, j) {
    const x = i * PAS[n], z = j * PAS[n], b = base(x, z), o = n * T * T + mod(j, T) * T + mod(i, T); micro(x, z, b, pente(x, z), D);
    const plat = horsVille(x, z) < -2.5 ? 0.03 : 0;
    donneesH[o * 2] = b + plat; donneesH[o * 2 + 1] = b + D.h + (D.eau > 0 ? D.eau : 0);
    donneesF[o * 4] = demi(D.h - plat); donneesF[o * 4 + 1] = demi(D.nu); donneesF[o * 4 + 2] = demi(D.eau); donneesF[o * 4 + 3] = demi(D.aux);
  }
  // Fenêtre déjà calculée de chaque niveau, en numéros de maille : [x, x + T[ × [z, z + T[
  const etat = PAS.map(() => ({ x: 1e9, z: 1e9, cx: 0, cz: 0 }));
  /** Amène la fenêtre d'un niveau vers (x, z) sans dépasser `reste` points calculés ; renvoie ce qu'il en reste. */
  function suivre(n, x, z, reste) {
    const e = etat[n], vx = x - T / 2, vz = z - T / 2; if (e.x === vx && e.z === vz) return reste;
    if (Math.abs(vx - e.x) >= T || Math.abs(vz - e.z) >= T) { e.x = vx; e.z = vz; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) point(n, vx + i, vz + j); reste -= T * T; } else {
      while (e.x !== vx && reste > 0) { const s = Math.sign(vx - e.x), i = s > 0 ? e.x + T : e.x - 1; for (let j = 0; j < T; j++) point(n, i, e.z + j); e.x += s; reste -= T; }
      while (e.z !== vz && reste > 0) { const s = Math.sign(vz - e.z), j = s > 0 ? e.z + T : e.z - 1; for (let i = 0; i < T; i++) point(n, e.x + i, j); e.z += s; reste -= T; }
    }
    tH.addLayerUpdate(n); tF.addLayerUpdate(n); tH.needsUpdate = tF.needsUpdate = true;
    // Le centre affiché reste pair : le bord tombe sur une maille du niveau suivant
    e.cx = (e.x + T / 2) & ~1; e.cz = (e.z + T / 2) & ~1; uCentres.value[n].set(e.cx * PAS[n], e.cz * PAS[n]);
    return reste;
  }
  const teint = { x: 1e9, z: 1e9 };
  function suivreCouleurs(x, z) {
    const vx = Math.round((x + 2000) / PC) - TC / 2, vz = Math.round((z + 2000) / PC) - TC / 2; if (vx === teint.x && vz === teint.z) return;
    const neuf = Math.abs(vx - teint.x) >= TC || Math.abs(vz - teint.z) >= TC;
    for (let j = vz; j < vz + TC; j++) for (let i = vx; i < vx + TC; i++) if (neuf || i < teint.x || i >= teint.x + TC || j < teint.z || j >= teint.z + TC) teinter(i, j, couleurs, poids, (mod(j, TC) * TC + mod(i, TC)) * 4);
    teint.x = vx; teint.z = vz; tC.needsUpdate = tM.needsUpdate = true;
  }

  // ─────────────────────────────── Blocs affichés ───────────────────────────────
  const plaque = (() => {
    const p = new Float32Array((BLOC + 1) ** 2 * 3), idx = []; for (let j = 0, k = 0; j <= BLOC; j++) for (let i = 0; i <= BLOC; i++, k++) { p[k * 3] = i; p[k * 3 + 2] = j; }
    for (let j = 0; j < BLOC; j++) for (let i = 0; i < BLOC; i++) { const a = j * (BLOC + 1) + i, b = a + 1, c = a + BLOC + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    return { p: new THREE.BufferAttribute(p, 3), i: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
  })();
  const objets = {}, cone = new THREE.Frustum(), mat = new THREE.Matrix4(), boite = new THREE.Box3(), groupe = new THREE.Group(); groupe.name = 'nappe'; groupe.matrixAutoUpdate = false;
  function habiller(materiau, domaine) {
    const g = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(new Float32Array(160 * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', plaque.p); g.setIndex(plaque.i); g.setAttribute('bloc', a); g.instanceCount = 0;
    const o = new THREE.Mesh(g, materiau); o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = 'nappe-' + domaine; o.renderOrder = domaine === 'ville' ? 3 : 2; groupe.add(o);
    objets[domaine] = { o, g, a, n: 0 }; return o;
  }
  function ranger(camera) {
    for (const d in objets) objets[d].n = 0;
    rangee = camera; cone.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (let n = 0; n < NIVEAUX; n++) {
      const e = etat[n], p = PAS[n], t = BLOC * p, x0 = e.cx - DEMI, z0 = e.cz - DEMI, f = n ? etat[n - 1] : null, fx = f ? f.cx * PAS[n - 1] : 0, fz = f ? f.cz * PAS[n - 1] : 0, fr = n ? DEMI * PAS[n - 1] - 2.1 * p : 0;
      for (let j = 0; j < M / BLOC; j++) for (let i = 0; i < M / BLOC; i++) {
        const cx = x0 + i * BLOC, cz = z0 + j * BLOC, x = cx * p, z = cz * p;
        if (n && x > fx - fr && x + t < fx + fr && z > fz - fr && z + t < fz + fr) continue; // entièrement sous le niveau plus fin
        const y = base(x + t / 2, z + t / 2), r = n > 1 ? t * 0.9 : 2; boite.min.set(x, y - r, z); boite.max.set(x + t, y + r, z + t); if (!cone.intersectsBox(boite)) continue;
        const h0 = horsVille(x, z), h1 = horsVille(x + t, z), h2 = horsVille(x, z + t), h3 = horsVille(x + t, z + t), hm = horsVille(x + t / 2, z + t / 2);
        if (Math.min(h0, h1, h2, h3, hm) < 1) poser(objets.ville, cx, cz, n);
        if (Math.max(h0, h1, h2, h3) > -5) poser(objets.dehors, cx, cz, n);
      }
    }
    for (const d in objets) { const q = objets[d]; q.g.instanceCount = q.n; q.o.visible = q.n > 0; if (q.n) { q.a.clearUpdateRanges(); q.a.addUpdateRange(0, q.n * 3); q.a.needsUpdate = true; } }
  }
  function poser(q, x, z, n) { if (!q || q.n >= 160) return; const k = q.n++ * 3, a = q.a.array; a[k] = x; a[k + 1] = z; a[k + 2] = n; }

  // La caméra a bougé depuis le tri (dialogue, cinématique, jeu en pause) : on trie de nouveau, sinon des carreaux manquent et le sol est noir
  let rangee = null; const mat2 = new THREE.Matrix4();
  avantImage.push((camera) => { if (rangee && camera.isPerspectiveCamera && camera.fov !== 90 && !mat2.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).equals(mat)) ranger(camera); });

  let tour = 0; const avant = new THREE.Vector3();
  /** 1 à pied, 0 au grand galop : le sol file alors trop vite pour qu'on voie l'épaisseur des cailloux. Un saut (téléportation) ne compte pas. */
  let ax = 0, az = 0, at = 0;
  function allure(c) {
    const t = performance.now(), dt = Math.min(0.1, (t - at) / 1000); if (dt < 0.002) return; const d = Math.hypot(c.x - ax, c.z - az); ax = c.x; az = c.z; at = t;
    const v = d > 4 ? 0 : d / dt, but = Math.min(1, Math.max(0, (9 - v) / 3.5)), u = uniformes.uSolCalme; u.value += (but - u.value) * (1 - Math.exp(-3 * dt)); if (Math.abs(but - u.value) < 0.01) u.value = but;
  }
  const viser = (x, z, budget) => {
    let reste = budget; const q = uniformes.uSolCalme.value < 0.3 ? 8 : 4; // le plus fin d'abord ; les autres se partagent les images
    reste = suivre(0, Math.round(x / PAS[0] / q) * q, Math.round(z / PAS[0] / q) * q, reste); // par pas de 50 cm, d'un mètre au galop : moins d'envois à la carte graphique
    const n = 1 + (tour = (tour + 1) % 3); if (budget === Infinity) for (let k = 1; k < NIVEAUX; k++) suivre(k, Math.round(x / PAS[k]), Math.round(z / PAS[k]), Infinity); else suivre(n, Math.round(x / PAS[n] / 2) * 2, Math.round(z / PAS[n] / 2) * 2, Math.max(reste, T * 2));
    suivreCouleurs(x, z);
    const e = etat[NIVEAUX - 1]; uTrou.value.set(e.cx * PAS[3], e.cz * PAS[3], DEMI * PAS[3] - 13);
  };
  return {
    groupe, uniformes, habiller, objets,
    /** Appelé avant chaque mise à jour (reflets de l'eau). */
    avant: null,
    maj(camera) {
      this.avant?.(); allure(camera.position);
      camera.getWorldDirection(avant); const l = Math.hypot(avant.x, avant.z) || 1, a = 6 * Math.min(1, l * 1.4); viser(camera.position.x + (avant.x / l) * a, camera.position.z + (avant.z / l) * a, T * 12);
      camera.updateMatrixWorld(); ranger(camera);
    },
    preparer(x, z) { viser(x, z, Infinity); },
    /** Refait tout : le relief a changé (la ville vient d'être bâtie, les racines viennent de pousser). */
    oublier() { for (const e of etat) e.x = 1e9; teint.x = 1e9; },
  };
}
