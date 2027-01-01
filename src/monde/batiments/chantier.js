// Chantier : matières partagées, quartiers fusionnés à trois niveaux de détail, collisions, objets animés communs.
import * as THREE from 'three';
import { Maille, Repere, ton } from './outils.js';
import { creerMatiere, habiller, MATIERES } from '../../coeur/matieres.js';
import { uVent } from '../../coeur/brume.js';
import { creerFumees as creerFumeesDouces } from '../decors/vent.js';
import { Series } from './series.js';

const CLARTE = 3; // les couleurs des quartiers sont rangées sur 16 bits, divisées par ce facteur

let matieres = null;
/** Matières partagées par la ville et les lieux. `uniformes.temps` anime les tissus. */
export function lesMatieres() {
  if (matieres) return matieres;
  const uniformes = { temps: { value: 0 }, heure: { value: 17 } };
  // Quartiers : un seul matériau, la matière est portée par chaque sommet ; les murs (alpha = 1) vieillissent
  const mur = habiller(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, shadowSide: THREE.DoubleSide }), { bati: CLARTE }); // deux faces dans l'ombre : bien des murs n'en ont qu'une
  const detail = creerMatiere({ simple: true });
  const tissu = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  tissu.onBeforeCompile = s => {
    s.uniforms.temps = uniformes.temps; s.uniforms.uVent = uVent.uVent; // toiles, linge et auvents prennent le même vent que les palmes
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float vent; uniform float temps; uniform vec4 uVent;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 w = (modelMatrix * vec4(position, 1.)).xyz; float o = sin(temps*2.1 + w.x*.9 + w.z*1.3) + .5*sin(temps*4.7 + w.x*2.1 - w.y*1.7);
        float f = .35 + .65*min(uVent.w, 3.2), p = .22*clamp(uVent.w - .8, 0., 2.)*(.7 + .3*o); transformed += (vent < 0. ? -1. - vent : vent) * (f*vec3(.16*o, .07*sin(temps*3.1 + w.z*1.9 + w.x), .13*sin(temps*2.6 + w.x*1.1 + w.y)) + vec3(uVent.x*p, .25*p, uVent.y*p)); }`);
  };
  tissu.customProgramCacheKey = () => 'tissu-vent'; habiller(tissu, { matiere: MATIERES.toile, simple: true, relief: 0.7 });
  // Fenêtres : l'attribut `vent` porte ici l'heure du coucher (0 : veille toute la nuit) ; les lève-tôt rallument avant l'aube
  const lueur = new THREE.MeshBasicMaterial({ vertexColors: true });
  lueur.onBeforeCompile = s => {
    s.uniforms.heure = uniformes.heure;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float vent; uniform float heure;')
      .replace('#include <color_vertex>', `#include <color_vertex>
      if (vent > 0.) { float h = heure < 12. ? heure + 24. : heure; vColor.rgb *= max(.03, max(1. - smoothstep(0., .03, h - 19.5 - vent*6.), smoothstep(0., .03, h - 28. - vent*2.))); }
      else { vec2 c = floor((modelMatrix * vec4(position, 1.)).xz / 4. + .5); float q = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5); // les lanternes s'allument et s'éteignent une à une
        vColor.rgb *= heure > 12. ? smoothstep(0., .02, heure - 17.5 - q*1.3) : 1. - smoothstep(0., .02, heure - 4.8 - q*1.1); }`);
  };
  lueur.customProgramCacheKey = () => 'lueur-foyers';
  const eau = new THREE.MeshLambertMaterial({ color: 0x4a6e6a, emissive: 0x0c2224, transparent: true, opacity: 0.86 });
  // Profondeur seule : posée avant tout le reste, elle évite de peindre les murs que d'autres murs cachent
  const fond = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, side: mur.side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); fond.name = 'fond-bati';
  matieres = { mur, detail, tissu, lueur, eau, uniformes, fond };
  return matieres;
}

/** Intensité des lampes selon l'heure : 0 en plein jour, 1 la nuit. */
export function nuit(heure) {
  const h = ((heure % 24) + 24) % 24, l = (a, b) => Math.min(1, Math.max(0, (h - a) / (b - a)));
  return h > 12 ? l(16.3, 18.8) : 1 - l(5.2, 6.8);
}

/**
 * Fond des mailles en un seul maillage à trois niveaux, choisis par la plage de dessin. Un quartier est fait de K tranches, qui passent
 * de près par un bout ou par l'autre : [ près 0…K | objets 0…K | murs K…0 ]. Cet ordre garde les plages d'un seul tenant ; quand une
 * partie seulement est proche, un second maillage, sur les mêmes tampons, dessine le reste.
 * De loin seuls les murs restent ; ce sont eux aussi qui portent l'ombre.
 */
function fondre(tranches, matiere, ombre, tissu, base) {
  const K = tranches.length, parts = [], P = [], O = [], W = []; let n = 0;
  const ranger = l => { const debut = n; for (const m of l) { parts.push(m); n += m.n; } return debut; };
  for (const t of tranches) P.push(ranger(t.pres));
  for (const t of tranches) O.push(ranger(t.objets));
  const murs = n; for (let i = K - 1; i >= 0; i--) W[i] = ranger(tranches[i].murs);
  if (!n) return null;
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), brut = matiere.userData.brut, cou = brut ? new Float32Array(n * 3) : new Uint16Array(n * 4), mat = brut ? null : new Uint8Array(n), ven = tissu ? new Float32Array(n) : null, f = 65535 / CLARTE; let k = 0;
  const metier = new Map();
  for (const m of parts) {
    if (m.metier) for (const [i,t] of m.metier) metier.set(k+i,t);
    if (!m.n) continue;
    pos.set(m.pos.subarray(0, m.n * 3), k * 3); if (ven) ven.set(m.ven.subarray(0, m.n), k); if (brut) cou.set(m.cou.subarray(0, m.n * 3), k * 3);
    for (let i = k * 3 + 1, e = (k + m.n) * 3; i < e; i += 3) pos[i] -= base; // le pied des murs à y = 0 : la salissure sait où elle est
    if (mat) mat.set(m.mat.subarray(0, m.n), k);
    const P = m.nor, Q = m.cou, w = m.enduit ? 65535 : 0;
    for (let i = 0, j = k * 4, e = m.n * 3; i < e; i += 3, j += 4) { nor[j] = P[i]; nor[j + 1] = P[i + 1]; nor[j + 2] = P[i + 2]; if (brut) continue; cou[j] = Math.min(65535, Q[i] * f); cou[j + 1] = Math.min(65535, Q[i + 1] * f); cou[j + 2] = Math.min(65535, Q[i + 2] * f); cou[j + 3] = w; }
    k += m.n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('color', brut ? new THREE.BufferAttribute(cou, 3) : new THREE.BufferAttribute(cou, 4, true));
  if (mat) g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1));
  if (ven) g.setAttribute('vent', new THREE.BufferAttribute(ven, 1));
  g.userData.metier = metier;
  g.boundingSphere = sphere(pos);
  const creer = (geo, porte) => { const o = new THREE.Mesh(geo, matiere); o.castShadow = porte; o.receiveShadow = ombre; o.position.y = base; o.matrixAutoUpdate = false; o.updateMatrix();
    if (matiere === matieres.mur) { const f = new THREE.Mesh(geo, matieres.fond); f.renderOrder = -60; f.matrixAutoUpdate = false; f.name = 'fond-bati'; o.add(f); } // mêmes tampons, même plage de dessin, visible avec son mur
    return o;
  };
  const objets = O[0], M = { o: creer(g, ombre), g, o2: null, g2: null, K, P, O, W, n, objets, murs, boites: tranches.map(t => boite(t.pres, t.objets, t.murs)), pris: new Uint8Array(K), niveau: -1, portee: Infinity, debut: 0, nombre: 0 };
  if (K > 1) { M.g2 = new THREE.BufferGeometry(); for (const nom in g.attributes) M.g2.setAttribute(nom, g.attributes[nom]); M.g2.boundingSphere = g.boundingSphere; M.o2 = creer(M.g2, false); }
  M.o.onBeforeShadow = () => { const d = murs === n ? objets : murs; g.setDrawRange(d, n - d); }; // les murs, toujours les mêmes ; les toiles entières
  M.o.onAfterShadow = () => g.setDrawRange(M.debut, M.nombre);
  M.o.userData.poids = [objets / 3, (murs - objets) / 3, (n - murs) / 3]; regler(M, 0);
  return M;
}
/** Sphère englobante, sans un objet par sommet : la ville en compte des millions. */
function sphere(pos) {
  let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity, r = 0;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
  const cx = (a + d) / 2, cy = (b + e) / 2, cz = (c + f) / 2;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - cx, y = pos[i + 1] - cy, z = pos[i + 2] - cz, q = x * x + y * y + z * z; if (q > r) r = q; }
  return new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(r));
}
/** Boîte englobante de plusieurs listes de mailles. */
function boite(...listes) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const l of listes) for (const m of l) for (let q = 0, P = m.pos, e = m.n * 3; q < 3; q++) { let u = b[q], w = b[q + 3]; for (let i = q; i < e; i += 3) { const v = P[i]; if (v < u) u = v; if (v > w) w = v; } b[q] = u; b[q + 3] = w; }
  return b;
}
function ecart(b, p) {
  const dx = Math.max(b[0] - p.x, 0, p.x - b[3]), dy = Math.max(b[1] - p.y, 0, p.y - b[4]), dz = Math.max(b[2] - p.z, 0, p.z - b[5]);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
/** Niveaux : 0 près, 1 simple, 2 murs seuls, 3 caché ; 10 + k : les k premières tranches de près ; 20 + k : toutes de près à partir de k. */
function regler(M, niveau) {
  const { P, O, W, n } = M; let d = 0, f = M.objets, d2 = 0, f2 = 0;
  if (niveau === 1) { d = M.objets; f = n; } else if (niveau === 2) { d = M.murs; f = n; } else if (niveau === 3) f = 0;
  else if (niveau > 20) { const k = niveau - 20; d = P[k]; f = O[k]; d2 = W[k - 1]; f2 = n; } else if (niveau > 10) { const k = niveau - 10; f = P[k]; d2 = O[k]; f2 = W[k - 1]; }
  M.niveau = niveau; M.debut = d; M.nombre = f - d; M.g.setDrawRange(d, f - d); M.o.visible = f > d;
  if (M.o2) { M.g2.setDrawRange(d2, f2 - d2); M.o2.visible = f2 > d2; }
}

const RETOUR = 2, FOND = 45; // mètres : ce qui est entré à `pres` n'en sort que RETOUR plus loin ; au-delà de FOND, un mur ne cache presque plus rien
/** Choisit le niveau de chaque morceau selon la distance de la caméra à sa boîte : `pres`, `moyen`, puis `cache` où il disparaît (mètres). */
export function reglerDetail(morceaux, p, pres, moyen, cache = Infinity) {
  for (let i = 0; i < morceaux.length; i++) {
    const M = morceaux[i], K = M.K; let d = Infinity, a = K, z = -1;
    for (let k = 0; k < K; k++) { const e = ecart(M.boites[k], p); if (e < d) d = e; if (e < (M.pris[k] ? pres + RETOUR : pres)) { M.pris[k] = 1; if (a === K) a = k; z = k; } else M.pris[k] = 0; }
    if (M.o.children.length) { const f = d < FOND; M.o.children[0].visible = f; if (M.o2) M.o2.children[0].visible = f; }
    let n = d < (M.niveau === 1 ? moyen + RETOUR : moyen) ? 1 : d < cache && d < M.portee ? 2 : 3;
    if (z >= 0) { const debut = z + 1, fin = K - a; n = Math.min(debut, fin) === K ? 0 : debut <= fin ? 10 + debut : 20 + a; }
    if (n !== M.niveau) regler(M, n);
  }
}

/** Chantier : couches g (gros œuvre), d (objets, effacés au loin), f (finitions, de près seulement), t (tissus), l (lueurs), dans un même repère local. */
export class Chantier {
  constructor({ x0 = 0, z0 = 0, lx = 1, lz = 1, nx = 1, nz = 1, tranches = 1, base = 0, collisions = null, plantation = null, series = false }) {
    Object.assign(this, { x0, z0, lx, lz, nx: nx * tranches, nz, tranches, base, collisions, plantation });
    this.matieres = lesMatieres(); this.matieres.lueur.userData.brut = this.matieres.tissu.userData.brut = true;
    this.repere = new Repere(); this.cases = new Map(); this.solides = []; this.lampes = []; this.attente = []; this.perce = null; this.series = series ? new Series(base) : null;
    this.ici(x0 + lx / 2, z0 + lz / 2);
  }
  /** Choisit le quartier (coordonnées monde) qui reçoit la suite de la construction. */
  ici(x, z) {
    const borne = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
    const i = borne((x - this.x0) / this.lx, this.nx), j = borne((z - this.z0) / this.lz, this.nz), cle = i + j * this.nx;
    let q = this.cases.get(cle);
    if (!q) {
      q = { i, j, g: new Maille(this.repere, { double: true, couche: 'g' }), d: new Maille(this.repere, { double: true }), f: new Maille(this.repere, { couche: 'f' }), t: new Maille(this.repere, { double: true, vent: true, couche: 't' }), l: new Maille(this.repere, { double: true, vent: true, couche: 'l' }) };
      q.g.enduit = q.g.loin.enduit = true;
      this.cases.set(cle, q);
    }
    return this.entrer(q);
  }
  /** Matière des murs qui suivent, quand leur couleur n'en porte pas ('chaux' par défaut) : `B.enMatiere('pise')`. */
  enMatiere(nom) { this.repere.matieres.g = MATIERES[nom]; return this; }
  entrer(q) { this.q = q; this.g = q.g; this.d = q.d; this.f = q.f; this.t = q.t; this.l = q.l; return this; }
  /** Dessine `f` à la fin du chantier, dans le quartier et le repère d'ici : les murs attendent ainsi leurs portes et leurs fenêtres. */
  tard(f) { this.attente.push([f, this.q, this.repere.m, this.repere.matieres.g]); return this; }
  /** Range ce que dessine `f` dans le quartier du point local (x, z), puis revient : un long bâtiment ne pèse que là où l'on est. */
  chez(x, z, f) { const p = this.monde(x, 0, z), q = this.q; this.ici(p.x, p.z); f(); return this.entrer(q); }
  pose(...a) { this.repere.pose(...a); return this; }
  fin() { this.repere.fin(); return this; }
  /** Position monde d'un point local. */
  monde(x, y, z) {
    const e = this.repere.e;
    return {
      x: e[0] * x + e[4] * y + e[8] * z + e[12], y: e[1] * x + e[5] * y + e[9] * z + e[13], z: e[2] * x + e[6] * y + e[10] * z + e[14],
      angle: Math.atan2(e[8], e[0]),
    };
  }
  /** Boîte de collision exprimée dans le repère courant (rotation verticale seulement). */
  solide(x, y, z, lx, ly, lz, marchable = true) {
    const p = this.monde(x, y, z), b = { x: p.x, y: p.y, z: p.z, lx, ly, lz, rotY: p.angle, marchable };
    this.solides.push(b); this.collisions?.ajouterBoite(b);
    return this;
  }
  // Conserver l'enveloppe utilisée pour le placement des petites scènes.
  // Les contacts fins exportés ne doivent pas changer le tirage de toute la rue.
  contacts(reservation, boites) {
    if (!this.collisions?.contact) {
      for (const b of boites) this.solide(...b);
      return;
    }
    const monde = ([x,y,z,lx,ly,lz]) => {
      const p=this.monde(x,y,z);
      return {x:p.x,y:p.y,z:p.z,lx,ly,lz,rotY:p.angle,marchable:true};
    };
    if (reservation) {
      const b=monde(reservation);
      this.solides.push(b);
      this.collisions.reserver(b);
    }
    for (const b of boites) this.collisions.contact(monde(b));
  }
  /** Laisse passer une part de lumière à travers la dernière boîte posée (lattis, oculus, claustra). */
  ajoure(part) { this.solides[this.solides.length - 1].jour = part; return this; }
  /** Source de lumière fixe (point local, force en candelas) : prise en compte par la carte de lumière. */
  lampe(x, y, z, force) { const p = this.monde(x, y, z); this.lampes.push({ x: p.x, y: p.y, z: p.z, force }); return this; }
  rond(x, y, z, r, h) { const p = this.monde(x, y, z); this.collisions?.ajouterCylindre({ x: p.x, y: p.y, z: p.z, r, h }); return this; }
  /** Boîte de gros œuvre et sa collision d'un seul geste. */
  bloc(x, y, z, lx, ly, lz, coul, opt = {}) { this.g.boite(x, y, z, lx, ly, lz, coul, opt); return this.solide(x, y, z, lx, ly, lz); }
  /** Plante un arbre du socle : genre de `arbres.js`, échelle, orientation, teinte. */
  planter(genre, x, y, z, e, angle = 0, teinte, aplati) { this.plantation?.ajouter(genre, this.repere.m, x, y, z, e, angle, teinte, aplati); return this; }
  /** Volée de marches le long de z local, de (z0, y0) à (z1, y1), centrée en x. */
  marches(x, y0, z0, y1, z1, larg, coul, plein = true, pas = 0.3) {
    const n = Math.max(1, Math.round((y1 - y0) / pas)), dz = (z1 - z0) / n, dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const base = plein ? y0 : y0 + Math.max(0, i - 1) * dy, h = y0 + (i + 1) * dy - base, z = z0 + (i + 0.5) * dz;
      const loin=m=>m.boite(x,base,z,larg,h,Math.abs(dz),ton(coul,.86),{
        haut:coul,dessus:ton(coul,1.08),faces:plein?(dz>0?'NH':'SH'):'EONSHB',arr:.045
      });
      if(!plein || dy<.11 || Math.abs(dz)<.14) loin(this.g);
      else {
        this.g.lointain(loin);
        this.g.seul(m=>{
          // Le limon et les deux extrémités restent les repères de l'assemblage.
          const sens=Math.sign(dz),haut=base+h,avant=z-dz/2;
          const profil=s=>{
            const usure=Math.sin(i*2.61+s*4.2+x)*.005, X=x+s*larg/2;
            return [[X,haut-dy,avant],[X,haut-dy+.009,avant+.004*sens],
              [X,haut-dy+.016,avant],[X,haut-.045+usure,avant],
              [X,haut-.012+usure,avant+.008*sens],[X,haut,avant+(.045+usure)*sens],
              [X,haut,avant+dz]];
          };
          const a=profil(-1),b=profil(1),face=[0,0,-sens],dessus=[0,1,0];
          const normales=[face,face,face,face,[0,.72,-.7*sens],dessus,dessus];
          const tons=[.48,.57,.88,.96,1.12,1.08,.88].map(t=>ton(coul,t));
          for(let j=0;j<a.length-1;j++){
            const u=normales[j],v=normales[j+1];
            m.pan(a[j],b[j],b[j+1],a[j+1],u,u,v,v,tons[j],tons[j],tons[j+1],tons[j+1]);
          }
          for(const s of [-1,1]){
            const p=s===1?b:a,nor=[s,0,0],bas=[p[6][0],haut-.02,p[6][2]];
            for(let j=3;j<6;j++)m.facette(bas,p[j],p[j+1],nor,nor,nor,tons[2],tons[j],tons[j+1]);
          }
        });
      }
      if (plein) this.g.boite(x, base, z, larg, h - 0.02, Math.abs(dz), ton(coul, 0.84), { haut: coul, faces: 'EO', arr: 0 }); // le flanc : un mur droit, sans cannelures
      this.solide(x, base, z, larg, h, Math.abs(dz) + 0.02);
    }
    return this;
  }
  /** Fabrique les maillages. Renvoie { groupe, morceaux, triangles, appels }. Tissus et lueurs sont regroupés par blocs de quartiers ; les tissus s'effacent au-delà de `porteeTissus`. */
  finaliser(nom, regroupement = 2, porteeTissus = Infinity) {
    const groupe = new THREE.Group(), morceaux = [], T = this.matieres; let triangles = 0;
    groupe.name = nom;
    for (const [f, q, m, g] of this.attente) { this.entrer(q); this.repere.m = m; this.repere.e = m.elements; this.repere.matieres.g = g; f(); } this.attente.length = 0;
    const mettre = (M, portee = Infinity) => { if (!M) return; M.portee = portee; groupe.add(M.o); if (M.o2) groupe.add(M.o2); morceaux.push(M); triangles += M.n / 3; };
    /** Paquets de n × n quartiers, rangés d'ouest en est. */
    const grouper = n => { const G = new Map(); for (const q of this.cases.values()) { const c = Math.floor(q.i / this.tranches / n) + 100 * Math.floor(q.j / n); if (!G.has(c)) G.set(c, []); G.get(c).push(q); } for (const l of G.values()) l.sort((a, z) => a.i - z.i || a.j - z.j); return G.values(); };
    for (const l of grouper(1)) mettre(fondre(l.map(q => ({ pres: [q.g, q.d, q.f], objets: [q.d.loin], murs: [q.g.loin] })), T.mur, true, false, this.base));
    for (const l of grouper(regroupement)) mettre(fondre(l.map(q => ({ pres: [q.t], objets: [], murs: [q.t.loin] })), T.tissu, true, true, this.base), porteeTissus);
    for (const l of grouper(regroupement + 1)) mettre(fondre(l.map(q => ({ pres: [q.l], objets: [], murs: [q.l.loin] })), T.lueur, false, true, this.base));
    this.cases.clear(); if (this.series) { morceaux.series = this.series.finaliser(groupe); triangles += this.series.triangles; }
    return { groupe, morceaux, triangles, appels: morceaux.length };
  }
}

/** Bouffées par foyer : vivant/fumees.js règle la force d'un foyer en comptant dessus. */
export const BOUFFEES = 10;
/** Fumées des toits et des feux, un seul appel de dessin. `sources` : [{x, y, z, force}]. */
export function creerFumees(sources, { couleur = 0xcfc4bb, parSource = BOUFFEES, opacite = 0.34 } = {}) {
  return creerFumeesDouces(sources, { couleur, opacite, bouffees: parSource, monte: 8.5, file: 9, vitesse: 0.06, nom: 'fumées' });
}
