// node jeu/lumiere/outils/cumulus.mjs puis node outils/godot.mjs script res://lumiere/outils/fabriquer_ciel.gd
// Coupe orthographique d'un chapelet de cumulus. On intègre une fois le
// volume et trois directions d'éclairage. Le jeu ne lit qu'un texel par banc.
import { writeFileSync } from 'node:fs';

const L = 4096, H = 288, P = 128, image = Buffer.alloc(L * H * 4);
let graine = 1347;
function hasard() {
  graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
  return graine / 4294967296;
}

const champ = Float32Array.from({ length: 128 ** 3 }, () => hasard() - 0.5);
const doux = t => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + t * (b - a);
const borne = x => Math.min(1, Math.max(0, x));

function bruit(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const a = i & 127, b = (i + 1) & 127, c = (j & 127) * 128, d = ((j + 1) & 127) * 128;
  const e = (k & 127) * 16384, f = ((k + 1) & 127) * 16384;
  const u = doux(x - i), v = doux(y - j);
  return entre(
    entre(entre(champ[e+c+a], champ[e+c+b], u), entre(champ[e+d+a], champ[e+d+b], u), v),
    entre(entre(champ[f+c+a], champ[f+c+b], u), entre(champ[f+d+a], champ[f+d+b], u), v),
    doux(z - k));
}

// Les bases s'étalent à l'altitude de condensation. Le vent cisaille les têtes.
const boules = [];
function lobe(x, y, z, r, etage) {
  boules.push({ x, y, z, rx: r * (0.9 + hasard() * 0.4), ry: r, rz: r * 0.77 });
  if (!etage) return;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + hasard(), h = hasard() * 1.7 - 0.72;
    const s = r * 0.88 * Math.sqrt(1 - h*h);
    lobe(x + s * Math.cos(a), y + h*r, z + s * Math.sin(a) * 0.75,
      r * (0.18 + hasard() * 0.31), etage - 1);
  }
}
// Profils indépendants de convection. Les têtes montent en éventail
// au-dessus d'un socle bas, avec des satellites détachés sous le vent.
const plancher = new Float32Array(L);
function banc(x, largeur, base, rayons, vent) {
  const pas = largeur / rayons.length;
  plancher.fill(base, x - largeur/2 - 60, x + largeur/2 + 60);
  for (const [i, r] of rayons.entries()) {
    const px = x + (i + 0.32 + hasard()*0.36)*pas - largeur/2;
    const z = 51 + 26*hasard();
    const pied = Math.min(37, r*0.68 + 7);
    lobe(px, base + 0.19*pied, z, pied, 1);
    if (r < 12) continue;
    const haut = r * (0.63 + 1.15 * hasard());
    const biais = vent + 0.46 * (hasard()-0.5);
    for (let j = 1; j <= 3; j++) {
      const t = j/3, y = t*haut;
      const rayon = r * (0.83 + 0.15*hasard() - 0.22*t*t);
      lobe(px + biais*y, base + y, z, rayon, j === 1 ? 1 : 2);
    }
    if (r > 36) {
      // Bourgeons de hauteurs différentes jusque sur la face visible.
      for (let j = 0; j < 5; j++) {
        const a = (j + hasard()) * Math.PI / 5;
        lobe(px + biais*haut + 0.63*r*Math.cos(a), base + haut + r*0.59*Math.sin(a),
          z - r*0.34, r*(0.2 + 0.23*hasard()), 1);
      }
    }
  }
  for (let i = 0; i < largeur/14; i++)
    lobe(x + (hasard()-0.5)*(largeur+86), base + hasard()*8, 64, 2 + hasard()*8, 0);
}
banc(235, 306, 28, [9,20,37,29,14,19,8], 0.34);
banc(712, 470, 32, [8,20,32,28,52,76,45,19,27,6], -0.23);
banc(1110, 144, 22, [6,17,25,9], 0.19);
banc(1510, 396, 40, [9,38,53,21,24,16,6], 0.46);
banc(1930, 228, 25, [7,15,12,31,9], -0.26);
banc(2435, 550, 31, [7,20,43,78,59,26,34,41,20,15,8], 0.17);
banc(2920, 178, 39, [7,25,13,6], 0.12);
banc(3345, 416, 27, [7,22,17,39,29,61,24,6], -0.33);
banc(3810, 258, 35, [6,16,32,30,17,8], 0.21);

const pas = L * P;
const colonne = new Float32Array(pas), gauche = new Float32Array(pas), droite = new Float32Array(pas);
const densite = new Float32Array(pas);
for (let y = H - 1; y >= 0; y--) {
  densite.fill(-14);
  for (const {x, y:cy, z, rx, ry, rz} of boules) {
    const dy = (y - cy) / ry;
    if (Math.abs(dy) > 1.0 + Math.min(0.55, 12 / ry)) continue;
    const marge = Math.min(0.55, 12 / ry) + 1;
    const debut = Math.max(0, Math.floor(z - rz*marge)), fin = Math.min(P, z + rz*marge);
    for (let i = Math.max(0, Math.floor(x - rx*marge)); i < Math.min(L, x + rx*marge); i++) {
      const d = dy*dy + ((i - x) / rx) ** 2;
      if (d >= marge*marge) continue;
      for (let j = debut; j < fin; j++) {
        const a = (1 - d - ((j - z) / rz) ** 2) * ry * 0.5;
        if (a > densite[i*P+j]) densite[i*P+j] = a;
      }
    }
  }
  // Propagation du dessus et des deux flancs, à 45 degrés. Lecture avant écriture.
  gauche.copyWithin(P, 0, pas - P);
  droite.copyWithin(0, P);
  gauche.fill(0, 0, P);
  droite.fill(0, pas - P);
  for (let x = 0; x < L; x++) {
    let a = 0, r = 0, v = 0, b = 0;
    for (let z = 0; z < P; z++) {
      const k = x*P + z, corps = densite[k];
      if (corps <= -14) continue;
      const n = 15*bruit(x/26,y/21,z/21) + 8*bruit(x/11,y/10,z/10)
        + 4*bruit(x/5,y/4,z/4) + 2.2*bruit(x/2,y/2,z/2) + hasard() - 0.5;
      const base = y - plancher[x] + 1.2*Math.sin(x*0.071) + n*0.27;
      const ep = borne((Math.min(corps+n, base) + 2.5) * 0.15);
      if (ep <= 0) continue;
      const poids = (1 - a) * ep * 0.16;
      r += poids * Math.exp(-gauche[k]*0.053);
      v += poids * Math.exp(-colonne[k]*0.042);
      b += poids * Math.exp(-droite[k]*0.053);
      a += poids;
      colonne[k] += ep;
      gauche[k] += ep;
      droite[k] += ep;
    }
    const p = (y*L + x)*4;
    if (a > 0) {
      image[p] = Math.round(r/a*255);
      image[p+1] = Math.round(v/a*255);
      image[p+2] = Math.round(b/a*255);
      image[p+3] = Math.round(a*255);
    }
  }
}
// Le dernier rang doit rester transparent même après filtrage.
if (image.subarray((H-5)*L*4).some(v => v)) throw Error('Sommet tronqué');
writeFileSync(new URL('./cumulus.bin', import.meta.url), image);
