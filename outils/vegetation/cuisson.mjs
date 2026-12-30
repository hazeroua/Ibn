// Cuisson des images : Edge, sans fenêtre, photographie les bouquets et range les textures. Aucune dépendance.
//
// Une couche = une image webp de 1024 x 5120 : couleur, relief x, relief y, rugosité (feuilles : épaisseur), transparence (bois, pierre : creux).
// couche : { nom, images: [{ couleur, relief, arm, x, y, t, ajoure, regle }], cellules: [{ x, y, l, h, lots: [{ image, relief, de, n }] }], sommets, regle }
//   sommets : 11 flottants (position dans la cellule de -1 à 1, normale, image, teinte), trois par triangle
//   regle : { neutre, mult, sat, revers } ; revers : couleur du dessous des feuilles
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';

const PAGE = `<script type="module">
const C = 1024, S = 4, enErreur = (e) => fetch('/erreur', { method: 'POST', body: String(e.stack ?? e) });
const lire = async (k, t, options = {}) => { const b = await createImageBitmap(await (await fetch('/image/' + k)).blob(), { resizeWidth: t, resizeHeight: t, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(t, t), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, t, t); };
/** Le noir du fond redevient transparence, et la couleur des feuilles déborde dessous : aucun liseré sombre. */
function detourer(im) {
  const { data: d, width: t } = im, n = t * t, a = new Uint8Array(n); let file = [];
  for (let i = 0; i < n; i++) { const m = Math.max(d[4 * i], d[4 * i + 1], d[4 * i + 2]); a[i] = m < 16 ? 0 : m > 44 ? 255 : (m - 16) * 9; }
  const sur = new Uint8Array(n); for (let i = 0; i < n; i++) if (a[i] === 255) sur[i] = 1;
  for (let i = 0; i < n; i++) if (!sur[i]) { const x = i % t; for (const j of [i - 1, i + 1, i - t, i + t]) if (j >= 0 && j < n && Math.abs((j % t) - x) < 2 && sur[j]) { file.push(i); break; } }
  while (file.length) { const suite = []; for (const i of file) { if (sur[i]) continue; let r = 0, v = 0, b = 0, q = 0; const x = i % t; for (const j of [i - 1, i + 1, i - t, i + t]) if (j >= 0 && j < n && Math.abs((j % t) - x) < 2 && sur[j] === 1) { r += d[4 * j]; v += d[4 * j + 1]; b += d[4 * j + 2]; q++; } if (!q) continue; d[4 * i] = r / q; d[4 * i + 1] = v / q; d[4 * i + 2] = b / q; sur[i] = 2; }
    for (const i of file) { sur[i] = 1; const x = i % t; for (const j of [i - 1, i + 1, i - t, i + t]) if (j >= 0 && j < n && Math.abs((j % t) - x) < 2 && !sur[j]) suite.push(j); } file = [...new Set(suite)]; }
  for (let i = 0; i < n; i++) d[4 * i + 3] = a[i]; return im;
}
function regler(d, r, masque) {
  if (!r) return; let m = 0, q = 0; if (r.neutre) { for (let i = 0; i < d.length; i += 4) if (!masque || masque[i >> 2] > 128) { m += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; q++; } m /= Math.max(1, q); }
  const [mr, mv, mb] = r.mult ?? [1, 1, 1], s = r.sat ?? 1;
  for (let i = 0; i < d.length; i += 4) { let l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], k = 1; if (r.neutre) { k = 150 / m; }
    d[i] = (l + (d[i] - l) * s) * mr * k; d[i + 1] = (l + (d[i + 1] - l) * s) * mv * k; d[i + 2] = (l + (d[i + 2] - l) * s) * mb * k; }
}
const V = \`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u; layout(location=3) in vec3 c; out vec3 vN, vC, vP; out vec2 vU;
void main() { vN = n; vC = c; vU = u; vP = p; gl_Position = vec4(p.xy, -p.z * 0.45, 1.0); }\`;
const F = \`#version 300 es
precision highp float; in vec3 vN, vC, vP; in vec2 vU; uniform sampler2D tC, tR; uniform int mode; uniform vec4 revers; uniform float avecRelief; out vec4 o;
void main() {
  vec4 c = texture(tC, vU); if (c.a < 0.5) discard; float face = gl_FrontFacing ? 1.0 : -1.0;
  if (mode == 2) { o = vec4(1.0 / 32.0); return; }
  if (mode == 0) { vec3 k = c.rgb * vC; if (face < 0.0) k = mix(k, revers.rgb * (0.55 + dot(k, vec3(0.6))), revers.a); k *= mix(0.62, 1.0, smoothstep(-0.9, 0.5, vP.z)); o = vec4(k, 1.0); return; }
  vec3 n = normalize(vN) ; vec3 a = dFdx(vP), b = dFdy(vP); vec2 d1 = dFdx(vU), d2 = dFdy(vU); vec3 g = cross(a, b); if (dot(g, g) > 0.0) { g = normalize(g); if (dot(n, n) < 0.1) n = g; }
  if (n.z < 0.0) n = -n;
  if (avecRelief > 0.5) { vec3 r = texture(tR, vU).xyz * 2.0 - 1.0, x = cross(b, n), y = cross(n, a), T = x * d1.x + y * d2.x, H = x * d1.y + y * d2.y; float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20)); n = normalize(n + (T * r.x - H * r.y) * k * 0.8 * face); if (n.z < 0.0) n.z = -n.z; }
  o = vec4(n * 0.5 + 0.5, 1.0);
}\`;
try {
  const toile = new OffscreenCanvas(4, 4), gl = toile.getContext('webgl2', { antialias: false, premultipliedAlpha: false }); if (!gl) throw new Error('pas de WebGL');
  const nuance = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, nuance(gl.VERTEX_SHADER, V)); gl.attachShader(pr, nuance(gl.FRAGMENT_SHADER, F)); gl.linkProgram(pr); gl.useProgram(pr); const U = (n) => gl.getUniformLocation(pr, n); gl.uniform1i(U('tC'), 0); gl.uniform1i(U('tR'), 1);
  const texture = (im) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, im.width, im.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, im.data); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_ANISOTROPY_EXT ?? 34046, 1); return t; };
  gl.getExtension('EXT_texture_filter_anisotropic'); const blanc = texture(new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1)), cache = new Map();
  const tex = async (k, ajoure) => { if (k === null || k === undefined) return blanc; const cle = k + '|' + ajoure; if (!cache.has(cle)) { const im = await lire(k, 1024); cache.set(cle, texture(ajoure ? detourer(im) : im)); } return cache.get(cle); };
  for (const f of await (await fetch('/travail')).json()) {
    const n = C * C * 4, im = new ImageData(C, C * 5), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = i < n ? 90 : i < 3 * n ? 128 : i < 4 * n ? 200 : 0; d[i + 3] = 255; }
    const met = (o, b, v) => { d[o + n * b] = d[o + n * b + 1] = d[o + n * b + 2] = v; };
    for (const c of f.images ?? []) {
      let a = await lire(c.couleur, c.t); if (c.ajoure) a = detourer(await lire(c.couleur, c.t)); const [r, m] = await Promise.all([lire(c.relief, c.t), lire(c.arm, c.t)]); let mask = null; if (c.ajoure) { mask = new Uint8Array(c.t * c.t); for (let i = 0; i < mask.length; i++) mask[i] = a.data[4 * i + 3]; } regler(a.data, c.regle, mask);
      for (let y = 0; y < c.t; y++) for (let x = 0; x < c.t; x++) { const i = (y * c.t + x) * 4, o = ((c.y + y) * C + c.x + x) * 4; for (let k = 0; k < 3; k++) d[o + k] = a.data[i + k]; met(o, 1, r.data[i]); met(o, 2, r.data[i + 1]); met(o, 3, c.ajoure ? 90 : m.data[i + 1]); met(o, 4, c.ajoure ? a.data[i + 3] : m.data[i]); }
    }
    if (f.cellules?.length) {
      const tampon = new Float32Array(await (await fetch('/sommets/' + f.nom)).arrayBuffer()), vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, tampon, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 3, 32]].forEach(([l, k, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 44, o); });
      const rv = f.regle?.revers ?? [0, 0, 0, 0]; gl.uniform4f(U('revers'), ...rv);
      for (const c of f.cellules) {
        const L = c.l * S, H = c.h * S; toile.width = L; toile.height = H; gl.viewport(0, 0, L, H); const vues = [];
        for (let mode = 0; mode < 3; mode++) {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1i(U('mode'), mode); if (mode === 2) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else { gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
          for (const l of c.lots) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, await tex(l.image, l.ajoure)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, await tex(l.relief, false)); gl.uniform1f(U('avecRelief'), l.relief != null ? 1 : 0); gl.drawArrays(gl.TRIANGLES, l.de, l.n); }
          const px = new Uint8Array(L * H * 4); gl.readPixels(0, 0, L, H, gl.RGBA, gl.UNSIGNED_BYTE, px); vues.push(px);
        }
        const err = gl.getError(); if (err) throw new Error('WebGL ' + err + ' ' + f.nom);
        const co = new Uint8ClampedArray(c.l * c.h * 4), al = new Uint8Array(c.l * c.h), re = new Uint8Array(c.l * c.h * 3);
        for (let y = 0; y < c.h; y++) for (let x = 0; x < c.l; x++) {
          let s = 0; const a = [0, 0, 0, 0, 0, 0, 0]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = (((c.h - 1 - y) * S + j) * L + x * S + i) * 4; if (!vues[0][q + 3]) continue; s++; for (let k = 0; k < 3; k++) { a[k] += vues[0][q + k]; a[3 + k] += vues[1][q + k]; } a[6] += vues[2][q]; }
          const o = y * c.l + x; al[o] = (s / (S * S)) * 255; if (!s) continue; for (let k = 0; k < 3; k++) co[4 * o + k] = a[k] / s; co[4 * o + 3] = 255; re[3 * o] = a[3] / s; re[3 * o + 1] = a[4] / s; re[3 * o + 2] = 255 / (0.55 + (a[6] / s / 255) * 32 * 0.45);
        }
        regler(co, f.regle, al);
        // La couleur déborde sous la transparence
        let vif = Uint8Array.from(al, (v) => (v > 0 ? 1 : 0)); const W = c.l, HH = c.h;
        for (let t = 0; t < 14; t++) { const v2 = vif.slice(); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (vif[o]) continue; let q = 0; const s = [0, 0, 0, 0, 0, 0]; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= HH) continue; const p = Y * W + X; if (!vif[p]) continue; q++; for (let k = 0; k < 3; k++) { s[k] += co[4 * p + k]; s[3 + k] += re[3 * p + k]; } } if (q) { for (let k = 0; k < 3; k++) { co[4 * o + k] = s[k] / q; re[3 * o + k] = s[3 + k] / q; } v2[o] = 1; } } vif = v2; }
        let m = [0, 0, 0], q = 0; for (let o = 0; o < al.length; o++) if (al[o] > 128) { q++; for (let k = 0; k < 3; k++) m[k] += co[4 * o + k]; }
        for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = ((c.y + y) * C + c.x + x) * 4; for (let k = 0; k < 3; k++) d[o + k] = vif[i] ? co[4 * i + k] : m[k] / Math.max(1, q); met(o, 1, vif[i] ? re[3 * i] : 128); met(o, 2, vif[i] ? re[3 * i + 1] : 128); met(o, 3, vif[i] ? re[3 * i + 2] : 200); met(o, 4, al[i]); }
      }
      gl.deleteBuffer(vb);
    }
    const c = new OffscreenCanvas(C, C * 5); c.getContext('2d').putImageData(im, 0, 0); await fetch('/fini/' + f.nom, { method: 'POST', body: await c.convertToBlob({ type: 'image/webp', quality: f.qualite ?? 0.82 }) });
  }
  await fetch('/adieu', { method: 'POST' });
} catch (e) { await enErreur(e); }
</script>`;

/** Cuit les couches et rend { nom: Buffer webp }. */
export async function cuire(couches, delai = 100000) {
  const images = {}, chemins = []; const id = (c) => { if (!c) return null; let k = chemins.indexOf(c); if (k < 0) k = chemins.push(c) - 1; return k; };
  const travail = couches.map((c) => ({ nom: c.nom, regle: c.regle, qualite: c.qualite, images: c.images?.map((i) => ({ ...i, couleur: id(i.couleur), relief: id(i.relief), arm: id(i.arm) })), cellules: c.cellules?.map((k) => ({ ...k, lots: k.lots.map((l) => ({ ...l, image: id(l.image), relief: id(l.relief) })) })) }));
  let fini, rate; const attente = new Promise((o, n) => { fini = o; rate = n; });
  const srv = http.createServer((q, r) => {
    const t = decodeURIComponent(q.url).split('/');
    if (q.method === 'POST') { const l = []; q.on('data', (d) => l.push(d)); q.on('end', () => { const b = Buffer.concat(l); if (t[1] === 'fini') images[t[2]] = b; else if (t[1] === 'erreur') rate(new Error(b.toString())); r.end(); if (t[1] === 'adieu') fini(); }); return; }
    if (t[1] === 'travail') return r.end(JSON.stringify(travail));
    if (t[1] === 'image') return fs.createReadStream(chemins[+t[2]]).pipe(r);
    if (t[1] === 'sommets') { const s = couches.find((c) => c.nom === t[2]).sommets; return r.end(Buffer.from(s.buffer, s.byteOffset, s.byteLength)); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(PAGE);
  }).listen(0, '127.0.0.1'); await new Promise((o) => srv.on('listening', o));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'vegetation-')), edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f));
  const p = spawn(edge, ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', `--user-data-dir=${profil}`, `http://127.0.0.1:${srv.address().port}/`], { stdio: 'ignore' }), garde = setTimeout(() => rate(new Error('Edge ne répond pas')), delai);
  try { await attente; } finally { clearTimeout(garde); p.kill(); srv.close(); srv.closeAllConnections?.(); setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* Edge finit de se fermer */ } }, 900); }
  return images;
}
