/** Outils communs aux scènes : comédiens, repères locaux, poussière. */
import * as THREE from 'three';
import { creerHumain } from '../../personnages/humain.js';
import { suivreDetail } from '../../coeur/detail.js';

let camera = null;
/** La caméra qui filme : au loin, un comédien n'a pas besoin de tous ses cheveux. */
export function filmer(c) { camera = c; }

/**
 * Un comédien : personnage piloté par la scène, indépendant du jeu.
 * @param {THREE.Object3D} parent @param {object} options pour creerHumain
 * @param {{x:number,y:number,z:number,angle?:number}} place
 */
export function comedien(parent, options, place) {
  const h = creerHumain(options), detail = suivreDetail(h), etat = { vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 };
  h.groupe.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  parent.add(h.groupe);
  const position = new THREE.Vector3(place.x, place.y, place.z), yeux = new THREE.Vector3(), haut = (options.taille ?? h.taille ?? 1.7) * 0.92;
  const a = {
    h, etat, position, angle: place.angle || 0, sol: null,
    /** Mètres ajoutés à la distance pour choisir le détail : de dos, un visage fin ne sert à rien. */
    recul: 0,
    /** Hauteur des yeux, assis ou debout. */
    yeux() { return yeux.set(position.x, position.y + (etat.assis ? haut - 0.78 : haut), position.z); },
    geste: (n, o) => h.geste(n, o), parler: (b, duree) => h.parler(b, duree),
    /** Fait vivre le comédien ; il avance droit devant lui à `etat.vitesse`. */
    maj(dt) {
      if (etat.vitesse > 0) { position.x += Math.sin(a.angle) * etat.vitesse * dt; position.z += Math.cos(a.angle) * etat.vitesse * dt; if (a.sol) position.y = a.sol(position.x, position.z); }
      h.groupe.position.copy(position); h.groupe.rotation.y = a.angle; if (!h.groupe.visible) return; if (camera) detail(camera.position.distanceTo(position) + a.recul); h.maj(dt, etat);
    },
    retirer() { h.liberer(); },
  };
  for (let i = 0; i < 40; i++) a.maj(1 / 30);          // la pose est installée avant la première image
  return a;
}

/** Repère local d'une ancre : (droite, hauteur, devant) vers un point du monde. */
export function repere(a) {
  const s = Math.sin(a.angle), c = Math.cos(a.angle);
  return (d, h, av) => [a.x - c * d + s * av, a.y + h, a.z + s * d + c * av];
}

/** Cache les vrais personnages pendant qu'un comédien les double ; renvoie de quoi les rendre. */
export function doubler(ctx, ids, k = null) {
  const caches = [];
  const cacher = (o) => { if (o) { caches.push([o, o.visible]); o.visible = false; } };
  if (ids.includes('ibn')) { cacher(ctx.joueur.groupe); k?.a(0, () => { ctx.joueur.groupe.visible = false; }); } // la caméra le rallume quand la scène la prend
  for (const id of ids) { const p = ctx.pnj?.obtenir(id); if (p) { if ('visible' in p) cacher(p); else cacher(p.groupe); } }
  return () => { for (const [o, v] of caches) o.visible = v; };
}

let grain = null;
function textureVolute() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 5 + i * 1.7, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = 32 - i * 0.7, d = g.createRadialGradient(x, y, 0, x, y, q);
    d.addColorStop(0, 'rgba(255,255,255,.2)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  }
  grain = new THREE.CanvasTexture(c); return grain;
}

/**
 * Poussière en volutes : panneaux face caméra, animés sur la carte graphique.
 * @param {{n:number, placer:(i:number, o:{x:number,y:number,z:number,taille:number,vie:number})=>void, couleur:string, ombre?:string, opacite?:number, montee?:number, vent?:[number,number]}} o
 */
export function poussiere({ n, placer, couleur, ombre = couleur, opacite = 0.35, montee = 9, vent = [2, 0] }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const c = new Float32Array(n * 3), p = new Float32Array(n * 3), o = {};
  for (let i = 0; i < n; i++) { o.x = o.y = o.z = 0; o.taille = 20; o.vie = 9; placer(i, o); c.set([o.x, o.y, o.z], i * 3); p.set([o.taille, o.vie, (i * 0.618) % 1], i * 3); }
  g.setAttribute('centre', new THREE.InstancedBufferAttribute(c, 3)); g.setAttribute('param', new THREE.InstancedBufferAttribute(p, 3)); g.instanceCount = n;
  const u = { t: { value: 0 }, carte: { value: textureVolute() }, clair: { value: new THREE.Color(couleur) }, sombre: { value: new THREE.Color(ombre) }, opacite: { value: opacite }, vent: { value: new THREE.Vector3(vent[0], montee, vent[1]) }, avance: { value: new THREE.Vector2() } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 centre; attribute vec3 param; uniform float t; uniform vec3 vent; uniform vec2 avance; varying vec2 vUv; varying float vA, vG;
      void main() { vG = param.z * 61.0 + fract(t / param.y + param.z) * 1.3;
        float v = fract(t / param.y + param.z), a = sin(param.z * 40.0 + v) * 0.16, k = param.x * (0.45 + 0.75 * v);
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (position.xy * vec2(1.6 + 0.5 * v, 0.72)); // couchée et traînante, jamais une boule
        vec4 mv = modelViewMatrix * vec4(centre + vec3(avance.x, 0.0, avance.y) + vent * vec3(v, v * (0.6 + 0.4 * param.z), v), 1.0);
        mv.xy += q * k; vUv = position.xy * 0.5 + 0.5; vA = smoothstep(0.0, 0.18, v) * (1.0 - smoothstep(0.45, 1.0, v)) * smoothstep(2.0, 14.0, -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D carte; uniform vec3 clair, sombre; uniform float opacite; varying vec2 vUv; varying float vA, vG;
      float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vUv * vec2(3.4, 1.9) + vG; float n = n2(p) * 0.55 + n2(p * 2.3 + 4.0) * 0.3 + n2(p * 5.0) * 0.15, d = texture2D(carte, vUv).a * smoothstep(0.22, 0.68, n), a = d * vA * opacite * 1.45; if (a < 0.004) discard;
      gl_FragColor = vec4(mix(sombre, clair, clamp(smoothstep(0.1, 0.9, vUv.y) + 0.35 * (1.0 - smoothstep(0.05, 0.5, d)), 0.0, 1.2)), a);
      #include <colorspace_fragment>
      }`,
  });
  const maille = new THREE.Mesh(g, m); maille.frustumCulled = false; maille.renderOrder = 60;
  return { maille, avance: u.avance.value, opacite: u.opacite, maj(dt) { u.t.value += dt; }, liberer() { maille.removeFromParent(); g.dispose(); m.dispose(); } };
}
