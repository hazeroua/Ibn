/** Écrit un PNG RVB (8 bits), sans dépendance. */
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const o of b) c = TABLE[(c ^ o) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const bloc = (nom, d) => { const t = Buffer.concat([Buffer.from(nom), d]), b = Buffer.alloc(t.length + 8); b.writeUInt32BE(d.length, 0); t.copy(b, 4); b.writeUInt32BE(crc(t), t.length + 4); return b; };

export function ecrirePng(fichier, l, h, rvb) {
  const e = Buffer.alloc(13); e.writeUInt32BE(l, 0); e.writeUInt32BE(h, 4); e[8] = 8; e[9] = 2;
  const lignes = Buffer.alloc((l * 3 + 1) * h);
  for (let y = 0; y < h; y++) { // filtre « sub » : les dégradés se tassent mieux
    const o = y * (l * 3 + 1); lignes[o] = 1;
    for (let x = 0; x < l * 3; x++) lignes[o + 1 + x] = (rvb[y * l * 3 + x] - (x > 2 ? rvb[y * l * 3 + x - 3] : 0)) & 255;
  }
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', e), bloc('IDAT', zlib.deflateSync(lignes, { level: 9 })), bloc('IEND', Buffer.alloc(0))]));
}
