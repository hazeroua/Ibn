// node jeu/lumiere/outils/galaxie.mjs puis
// node outils/godot.mjs script res://lumiere/outils/fabriquer_etoiles.gd
// Longitude galactique et sinus de latitude. Le premier et le dernier
// méridien se rejoignent dans l'anticentre, loin du bulbe du Sagittaire.
import { writeFileSync } from 'node:fs';

const L = 2048, H = 224, image = Buffer.alloc(L*H);
let graine = 24137;
function hasard() {
  graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
  return graine / 4294967296;
}

const champ = Float32Array.from({ length: 256*256 }, () => hasard()*2-1);
const doux = t => t*t*(3-2*t);
const entre = (a,b,t) => a + t*(b-a);
const borne = t => Math.max(0, Math.min(1,t));
const cloche = t => Math.exp(-t*t);

function bruit(x, y, periode) {
  const u = x*periode/L, v = y*periode/L;
  const i = Math.floor(u), j = Math.floor(v);
  const a = i & (periode-1), b = (i+1) & (periode-1);
  const c = (j & 255)*256, d = ((j+1) & 255)*256;
  const t = doux(u-i);
  return entre(entre(champ[c+(a&255)], champ[c+(b&255)], t),
    entre(champ[d+(a&255)], champ[d+(b&255)], t), doux(v-j));
}

function vapeur(x, y, periode) {
  let n = 0, poids = 0.62;
  for (; periode <= L; periode *= 2) {
    n += poids*bruit(x,y,periode);
    x += 73;
    y += 137;
    poids *= 0.68;
  }
  return n;
}

for (let j = 0; j < H; j++) {
  for (let i = 0; i < L; i++) {
    const x = i+0.5, y = j+0.5-H/2;
    const bulbe = cloche((x-L/2)/198);
    const u = x + 36*vapeur(x,y+1870,32);
    const v = y + 23*vapeur(x+427,y,32);
    const bras = vapeur(u,v,16), flocons = vapeur(u+351,v+682,64);
    const voile = cloche(y/(57+14*bulbe));
    const disque = cloche(v/(23+17*bulbe+9*bras));
    const densite = (0.25*voile + 0.66*disque) * (0.51+0.49*bulbe)
      * Math.exp(0.79*bras+0.52*flocons);
    // Filaments absorbants discontinus et bifurcations à plusieurs échelles.
    const gaz = vapeur(u+957, v*1.6+125,32) + 0.39*vapeur(u,v+117,128);
    const obscur = doux(borne(0.42+gaz)) * cloche((v+6-18*bras)/30);
    const fond = densite * (1-0.89*obscur);
    const poudre = 0.91 + 0.22*hasard() + 1.65*Math.pow(hasard(),14);
    const bord = doux(borne((H/2-Math.abs(y))/33));
    image[j*L+i] = Math.round(255*borne(bord * (1-Math.exp(-fond*poudre))));
  }
}
writeFileSync(new URL('./galaxie.bin', import.meta.url), image);
