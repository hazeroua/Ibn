/**
 * Allège la police arabe Amiri pour le jeu : garde l'arabe et toutes ses ligatures, vide les dessins qui ne servent pas
 * (latin, signes coraniques isolés), puis écrit du WOFF2. Aucune dépendance.
 *   node outils/fabriquer_polices.mjs <dossier Amiri-1.003>   ->  ressources/polices/amiri-arabe-{400,700}.woff2
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '../ressources/polices'), source = process.argv[2];
if (!source) { console.log('Usage : node outils/fabriquer_polices.mjs <dossier Amiri-1.003>'); process.exit(1); }

/** Lettres gardées : arabe courant, ponctuation, chiffres. Le latin vient d'une autre police du jeu. */
const garde = (c) => (c >= 0x0600 && c <= 0x06ff) || (c >= 0x0750 && c <= 0x077f) || (c >= 0xfb50 && c <= 0xfdff) || (c >= 0xfe70 && c <= 0xfeff) || (c >= 0x200b && c <= 0x200f) || (c >= 0x20 && c <= 0x40) || c === 0xa0 || c === 0xab || c === 0xbb || c === 0x2026 || c === 0x25cc;
const TABLES = ['GDEF', 'GPOS', 'GSUB', 'OS/2', 'cmap', 'gasp', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post', 'prep'];

function lireTables(b) {
  const t = {}; for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const p = 12 + 16 * i; t[b.toString('latin1', p, p + 4)] = b.subarray(b.readUInt32BE(p + 8), b.readUInt32BE(p + 8) + b.readUInt32BE(p + 12)); }
  return t;
}
/** Code de caractère -> dessin. */
function lireCmap(b) {
  const m = new Map();
  for (let i = 0, n = b.readUInt16BE(2); i < n; i++) {
    const o = b.readUInt32BE(8 + 8 * i), f = b.readUInt16BE(o);
    if (f === 4) {
      const s = b.readUInt16BE(o + 6) / 2, fin = o + 14, deb = fin + 2 * s + 2, delta = deb + 2 * s, ro = delta + 2 * s;
      for (let k = 0; k < s; k++) for (let c = b.readUInt16BE(deb + 2 * k); c <= b.readUInt16BE(fin + 2 * k) && c < 0xffff; c++) {
        const r = b.readUInt16BE(ro + 2 * k), d = b.readUInt16BE(delta + 2 * k); let g;
        if (r) { g = b.readUInt16BE(ro + 2 * k + r + 2 * (c - b.readUInt16BE(deb + 2 * k))); if (g) g = (g + d) & 0xffff; } else g = (c + d) & 0xffff;
        if (g) m.set(c, g);
      }
    } else if (f === 12) for (let k = 0, q = b.readUInt32BE(o + 12); k < q; k++) { const p = o + 16 + 12 * k, a = b.readUInt32BE(p), z = b.readUInt32BE(p + 4), g = b.readUInt32BE(p + 8); for (let c = a; c <= z; c++) m.set(c, g + c - a); }
  }
  return m;
}
const u16 = (b, p) => b.readUInt16BE(p);
function couverture(b, o) {
  const l = [], n = u16(b, o + 2);
  if (u16(b, o) === 1) for (let i = 0; i < n; i++) l.push(u16(b, o + 4 + 2 * i));
  else for (let i = 0; i < n; i++) for (let g = u16(b, o + 4 + 6 * i), z = u16(b, o + 6 + 6 * i); g <= z; g++) l.push(g);
  return l;
}
/** Ajoute tout ce que les substitutions peuvent faire apparaître à partir des dessins gardés. */
function fermer(b, vus) {
  const LL = u16(b, 8), n = u16(b, LL); let avant;
  do {
    avant = vus.size;
    for (let i = 0; i < n; i++) {
      const L = LL + u16(b, LL + 2 + 2 * i);
      for (let k = 0, s = u16(b, L + 4); k < s; k++) {
        let type = u16(b, L), S = L + u16(b, L + 6 + 2 * k);
        if (type === 7) { type = u16(b, S + 2); S += b.readUInt32BE(S + 4); }
        if (type > 4 && type !== 8) continue;                        // les règles de contexte ne font qu'appeler les autres
        const f = u16(b, S), C = couverture(b, S + u16(b, S + 2));
        C.forEach((g, j) => {
          if (!vus.has(g)) return;
          if (type === 1) vus.add(f === 1 ? (g + b.readInt16BE(S + 4)) & 0xffff : u16(b, S + 6 + 2 * j));
          else if (type === 2 || type === 3) { const q = S + u16(b, S + 6 + 2 * j); for (let e = 0; e < u16(b, q); e++) vus.add(u16(b, q + 2 + 2 * e)); }
          else if (type === 4) {
            const q = S + u16(b, S + 6 + 2 * j);
            for (let e = 0; e < u16(b, q); e++) { const r = q + u16(b, q + 2 + 2 * e), c = u16(b, r + 2); let oui = true; for (let x = 0; x < c - 1; x++) if (!vus.has(u16(b, r + 4 + 2 * x))) oui = false; if (oui) vus.add(u16(b, r)); }
          }
        });
        if (type === 8) { const p = S + 4, r = u16(b, p), q = p + 2 + 2 * r, a = u16(b, q), z = q + 2 + 2 * a; C.forEach((g, j) => { if (vus.has(g) && j < u16(b, z)) vus.add(u16(b, z + 2 + 2 * j)); }); }
      }
    }
  } while (vus.size > avant);
}
/** Vide les dessins inutiles, sans changer leur numéro : les autres tables restent justes. */
function vider(t, vus) {
  const long = u16(t.head, 50) === 1, n = u16(t.maxp, 4), pos = (i) => (long ? t.loca.readUInt32BE(4 * i) : 2 * u16(t.loca, 2 * i));
  const composants = (g) => { const o = pos(g); if (pos(g + 1) === o || t.glyf.readInt16BE(o) >= 0) return []; const l = []; let p = o + 10, f; do { f = u16(t.glyf, p); l.push(u16(t.glyf, p + 2)); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 0x40 ? 4 : f & 0x80 ? 8 : 0); } while (f & 0x20); return l; };
  const pile = [...vus]; while (pile.length) for (const c of composants(pile.pop())) if (!vus.has(c)) { vus.add(c); pile.push(c); }
  const loca = Buffer.alloc(4 * (n + 1)), m = []; let o = 0;
  for (let g = 0; g < n; g++) { loca.writeUInt32BE(o, 4 * g); if (!vus.has(g)) continue; const d = t.glyf.subarray(pos(g), pos(g + 1)), q = (4 - (d.length % 4)) % 4; m.push(d, Buffer.alloc(q)); o += d.length + q; }
  loca.writeUInt32BE(o, 4 * n); t.loca = loca; t.glyf = Buffer.concat(m); t.head = Buffer.from(t.head); t.head.writeInt16BE(1, 50);
}
const somme = (b) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0)) >>> 0)) >>> 0; return s; };
const base128 = (n) => { const l = [n & 127]; while ((n = Math.floor(n / 128))) l.unshift((n & 127) | 128); return Buffer.from(l); };
const CONNUES = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB'];

function ecrireWoff2(t) {
  const noms = TABLES.filter((n) => t[n]); t.head.writeUInt32BE(0, 8);
  // Somme de contrôle du fichier déplié
  let o = 12 + 16 * noms.length; const tete = Buffer.alloc(o), p2 = 2 ** Math.floor(Math.log2(noms.length)); tete.writeUInt32BE(0x00010000, 0); tete.writeUInt16BE(noms.length, 4); tete.writeUInt16BE(p2 * 16, 6); tete.writeUInt16BE(Math.log2(p2), 8); tete.writeUInt16BE(noms.length * 16 - p2 * 16, 10);
  let total = 0; noms.forEach((n, i) => { const p = 12 + 16 * i, c = somme(t[n]); tete.write(n, p, 'latin1'); tete.writeUInt32BE(c, p + 4); tete.writeUInt32BE(o, p + 8); tete.writeUInt32BE(t[n].length, p + 12); o += (t[n].length + 3) & ~3; total = (total + c) >>> 0; });
  t.head.writeUInt32BE((0xb1b0afba - ((total + somme(tete)) >>> 0)) >>> 0, 8);
  // glyf et loca sans transformation : numéro de version 3, écrit dans les deux bits de poids fort
  const index = Buffer.concat(noms.map((n) => { const brut = n === 'glyf' || n === 'loca'; return Buffer.concat([Buffer.from([CONNUES.indexOf(n) | (brut ? 0xc0 : 0)]), base128(t[n].length)]); }));
  const corps = brotliCompressSync(Buffer.concat(noms.map((n) => t[n])), { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_LGWIN]: 22 } });
  const e = Buffer.alloc(48), fin = 48 + index.length + corps.length, bourre = (4 - (fin % 4)) % 4;
  e.write('wOF2', 0, 'latin1'); e.writeUInt32BE(0x00010000, 4); e.writeUInt32BE(fin + bourre, 8); e.writeUInt16BE(noms.length, 12); e.writeUInt32BE(o, 16); e.writeUInt32BE(corps.length, 20); e.writeUInt16BE(1, 24);
  return Buffer.concat([e, index, corps, Buffer.alloc(bourre)]);
}

mkdirSync(SORTIE, { recursive: true });
for (const [f, graisse] of [['Amiri-Regular.ttf', 400], ['Amiri-Bold.ttf', 700]]) {
  const t = lireTables(readFileSync(join(source, f))), vus = new Set([0, 1, 2, 3]);
  for (const [c, g] of lireCmap(t.cmap)) if (garde(c)) vus.add(g);
  fermer(t.GSUB, vus); vider(t, vus);
  const w = ecrireWoff2(t); writeFileSync(join(SORTIE, `amiri-arabe-${graisse}.woff2`), w);
  console.log(f, '->', `amiri-arabe-${graisse}.woff2`, Math.round(w.length / 1024), 'Ko,', vus.size, 'dessins gardés sur', u16(t.maxp, 4));
}
writeFileSync(join(SORTIE, 'OFL-Amiri.txt'), readFileSync(join(source, 'OFL.txt')));
