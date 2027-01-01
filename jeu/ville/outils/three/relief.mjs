import { readFileSync } from 'node:fs';

// Même diagonale et même interpolation que DonneesRelief.hauteur.
export function terrain() {
  const b = readFileSync(new URL('../../.banc/relief.bin', import.meta.url));
  const n = b.readUInt32LE(0), pas = b.readFloatLE(4), demi = b.readFloatLE(8);
  if (b.length !== 12 + 4*n*n) throw Error('Relief incomplet');
  const h = new Float32Array(b.buffer, b.byteOffset + 12, n*n);
  const caseDe = x => Math.max(0, Math.min(n-1.0001, (x + demi)/pas));
  return (x,z) => {
    const i = caseDe(x), j = caseDe(z), u = i%1, v = j%1, k = Math.floor(i)+n*Math.floor(j);
    return u+v < 1 ? h[k]*(1-u-v)+h[k+1]*u+h[k+n]*v
                   : h[k+n+1]*(u+v-1)+h[k+n]*(1-u)+h[k+1]*(1-v);
  };
}
