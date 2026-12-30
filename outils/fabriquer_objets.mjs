// Range les objets scannés (Poly Haven, CC0) en fichiers compacts : node outils/fabriquer_objets.mjs <dossier des glTF> [famille…]
//
// Une famille = ressources/objets/<famille>.bin :
//   u32 longueur de l'en-tête, en-tête JSON { image: octets, objets: { nom: { min, max, sommets, niveaux: [indices ×3], couleur } } },
//   puis l'image webp (1024 x 5120 : couleur, relief x, relief y, rugosité, métal ou transparence), puis les maillages :
//   par objet, positions i16 ×3 (dans la boîte min..max), normales i8 ×4 (la 4e : 0), uv u16 ×2, couleur moyenne u8 ×4, indices u16.
// Edge, sans fenêtre, ne sert qu'à lire les jpg et à écrire les webp : aucune dépendance.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const [, , SRC, ...choix] = process.argv, SORTIE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ressources/objets'), CARTE = 1024;
const PETIT = [600, 150, 28], MOYEN = [1500, 380, 60], GRAND = [2600, 560, 96];
/** cellules : [modèle, x, y, côté] dans l'image ; objets : nom → [modèle, nœuds, triangles par niveau, matériau du nœud] */
const FAMILLES = {
  poterie: {
    cellules: [['planter_pot_clay', 0, 0, 512], ['ceramic_pot', 512, 0, 512], ['ceramic_vase_02', 0, 512, 512], ['ceramic_vase_04', 512, 512, 256], ['antique_ceramic_vase_01', 768, 512, 256]],
    objets: { pot_evase: ['planter_pot_clay', /./, MOYEN], marmite_gres: ['ceramic_pot', /./, GRAND], jarre: ['ceramic_vase_02', /./, MOYEN], bouteille: ['ceramic_vase_04', /./, MOYEN], vase_bleu: ['antique_ceramic_vase_01', /./, MOYEN] },
  },
  cuivre: {
    cellules: [['brass_pot_01', 0, 0, 512], ['brass_pot_02', 512, 0, 512], ['brass_goblets#0', 0, 512, 256], ['brass_goblets#1', 256, 512, 256], ['brass_goblets#2', 512, 512, 256], ['brass_pan_01', 768, 512, 256], ['brass_vase_01', 0, 768, 256], ['brass_vase_02', 256, 768, 256], ['brass_vase_03', 512, 768, 256], ['brass_vase_04', 768, 768, 256]],
    objets: { marmite: ['brass_pot_01', /./, MOYEN], bassine: ['brass_pot_02', /./, MOYEN], coupe_a: ['brass_goblets', /01/, MOYEN], coupe_b: ['brass_goblets', /02/, MOYEN], coupe_c: ['brass_goblets', /03/, MOYEN], poele: ['brass_pan_01', /./, MOYEN], vase_haut: ['brass_vase_01', /./, GRAND], aiguiere: ['brass_vase_02', /./, GRAND], vase_grave: ['brass_vase_03', /./, MOYEN], cruche_haute: ['brass_vase_04', /./, MOYEN] },
  },
  bois: {
    cellules: [['wooden_crate_01', 0, 0, 512], ['wooden_bucket_01', 512, 0, 512], ['wooden_stool_02', 0, 512, 512], ['wooden_axe_02', 512, 512, 256], ['wooden_axe_03', 768, 512, 256], ['cross_pein_hammer', 512, 768, 256], ['wooden_bucket_02', 768, 768, 256]],
    objets: { caisse: ['wooden_crate_01', /^wooden_crate_01$/, GRAND], caisse_couvercle: ['wooden_crate_01', /lid/, PETIT], seau: ['wooden_bucket_01', /./, GRAND], banc: ['wooden_stool_02', /./, MOYEN], hache_a: ['wooden_axe_02', /./, MOYEN], hache_b: ['wooden_axe_03', /./, MOYEN], marteau: ['cross_pein_hammer', /./, PETIT], baquet: ['wooden_bucket_02', /^wooden_bucket_02$/, GRAND] },
  },
  table: {
    cellules: [['wicker_basket_01', 0, 0, 512], ['wicker_basket_02', 512, 0, 512], ['carved_wooden_plate', 0, 512, 256], ['wooden_bowl_01', 256, 512, 256], ['wooden_bowl_02', 512, 512, 256], ['wooden_spoon', 768, 512, 256], ['food_pomegranate_01', 0, 768, 256], ['lemon', 256, 768, 256], ['yellow_onion', 512, 768, 256]],
    objets: { corbeille: ['wicker_basket_01', /./, GRAND], panier: ['wicker_basket_02', /base/, GRAND], panier_couvercle: ['wicker_basket_02', /lid/, MOYEN], plat: ['carved_wooden_plate', /./, MOYEN], ecuelle_a: ['wooden_bowl_01', /./, MOYEN], ecuelle_b: ['wooden_bowl_02', /./, MOYEN], cuillere: ['wooden_spoon', /./, PETIT], grenade: ['food_pomegranate_01', /./, PETIT], citron: ['lemon', /./, PETIT], oignon: ['yellow_onion', /./, PETIT] },
  },
  nature: {
    cellules: [['rock_07', 0, 0, 512], ['stone_fire_pit', 512, 0, 512], ['tree_stump_01', 0, 512, 512], ['namaqualand_stones_01', 512, 512, 256], ['dry_branches_medium_01', 768, 512, 256], ['rock_09', 512, 768, 256], ['stone_01', 768, 768, 256]],
    objets: { roche: ['rock_07', /./, MOYEN], foyer: ['stone_fire_pit', /./, GRAND], souche: ['tree_stump_01', /./, GRAND], caillou_a: ['namaqualand_stones_01', /_a$/, PETIT], caillou_b: ['namaqualand_stones_01', /_b$/, PETIT], caillou_c: ['namaqualand_stones_01', /_c$/, PETIT], caillou_d: ['namaqualand_stones_01', /_d$/, PETIT], caillou_e: ['namaqualand_stones_01', /_e$/, PETIT], branche_a: ['dry_branches_medium_01', /_a$/, MOYEN], branche_b: ['dry_branches_medium_01', /_b$/, MOYEN], branche_c: ['dry_branches_medium_01', /_c$/, MOYEN], eclat_roche: ['rock_09', /./, PETIT], pierre_rouge: ['stone_01', /./, PETIT] },
  },
  plantes: {
    transparence: true, cellules: [['nettle_plant', 0, 0, 512], ['shrub_03', 512, 0, 512]],
    objets: Object.fromEntries([...['tall_a', 'tall_b', 'medium_a', 'medium_b'].map((n, i) => ['ortie_' + 'abcd'[i], ['nettle_plant', new RegExp(n), [1400, 420, 60]]]), ...['a', 'b', 'c', 'd'].map((n) => ['tige_' + n, ['shrub_03', new RegExp('_' + n + '$'), [1200, 380, 60]]])]),
  },
  etoffe: { cellules: [], objets: { coussin_a: ['throw_pillows_01', /pillow01/, MOYEN], coussin_b: ['throw_pillows_01', /pillow02/, MOYEN] } }, // la forme seule : le motif d'origine est moderne
};

const modeles = new Map();
function lire(nom) {
  if (modeles.has(nom)) return modeles.get(nom);
  const d = path.join(SRC, nom), g = JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d).find((f) => f.endsWith('.gltf'))), 'utf8')), B = g.buffers.map((b) => fs.readFileSync(path.join(d, path.basename(b.uri))));
  const acces = (k) => { const a = g.accessors[k], v = g.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], b = B[v.buffer], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  const image = (t) => t && path.join(d, 'textures', path.basename(g.images[g.textures[t.index].source].uri));
  const m = { acces, g, materiaux: (g.materials ?? []).map((m) => ({ couleur: image(m.pbrMetallicRoughness?.baseColorTexture), relief: image(m.normalTexture), arm: image(m.pbrMetallicRoughness?.metallicRoughnessTexture), metal: m.pbrMetallicRoughness?.metallicFactor ?? 1 })) };
  modeles.set(nom, m); return m;
}

/** Rassemble les nœuds voulus, dans le repère de l'objet : base au sol, centré. */
function rassembler(nom, filtre) {
  const { g, acces } = lire(nom), P = [], N = [], U = [], T = []; let materiau = 0;
  for (const o of g.nodes) {
    if (o.mesh === undefined || !filtre.test(o.name)) continue;
    const [x, y, z, w] = o.rotation ?? [0, 0, 0, 1], s = o.scale ?? [1, 1, 1], t = o.translation ?? [0, 0, 0], tourner = (v) => { const a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
    for (const p of g.meshes[o.mesh].primitives) {
      const base = P.length / 3, p0 = acces(p.attributes.POSITION), n0 = acces(p.attributes.NORMAL), u0 = acces(p.attributes.TEXCOORD_0), i0 = acces(p.indices); materiau = p.material;
      for (let i = 0; i < p0.length; i += 3) { const q = tourner([p0[i] * s[0], p0[i + 1] * s[1], p0[i + 2] * s[2]]); P.push(q[0] + t[0], q[1] + t[1], q[2] + t[2]); N.push(...tourner([n0[i], n0[i + 1], n0[i + 2]])); }
      for (const u of u0) U.push(u); for (let i = 0; i < i0.length; i += 3) T.push([base + i0[i], base + i0[i + 1], base + i0[i + 2]]);
    }
  }
  if (!T.length) throw new Error('rien pour ' + nom + ' ' + filtre);
  const a = [9, 9, 9], b = [-9, -9, -9]; P.forEach((v, i) => { a[i % 3] = Math.min(a[i % 3], v); b[i % 3] = Math.max(b[i % 3], v); }); const c = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
  for (let i = 0; i < P.length; i++) P[i] -= c[i % 3]; return { P, N, U, T, materiau };
}

/** Quadriques par demi-arêtes, sommets soudés par position ; un coin garde toujours un point d'image de sa propre couture. */
function simplifier({ P, U, T }, seuils) {
  const cles = new Map(), S = new Int32Array(P.length / 3), pos = []; for (let i = 0; i < S.length; i++) { const k = `${Math.round(P[3 * i] * 2e4)},${Math.round(P[3 * i + 1] * 2e4)},${Math.round(P[3 * i + 2] * 2e4)}`; if (!cles.has(k)) { cles.set(k, pos.length); pos.push([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); } S[i] = cles.get(k); }
  const F = T.filter((t) => S[t[0]] !== S[t[1]] && S[t[1]] !== S[t[2]] && S[t[2]] !== S[t[0]]).map((t) => [...t]), vf = pos.map(() => new Set()), coins = pos.map(() => []), Q = pos.map(() => new Float64Array(10)), ver = new Int32Array(pos.length), mort = new Uint8Array(pos.length);
  for (let i = 0; i < S.length; i++) coins[S[i]].push(i); F.forEach((t, f) => t.forEach((c) => vf[S[c]].add(f)));
  const plan = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n) || 1e-20; return [n[0] / l, n[1] / l, n[2] / l, l / 2]; };
  const verser = (q, x, y, z, d, w) => { [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d].forEach((v, i) => { q[i] += v * w; }); };
  const aretes = new Map();
  for (const t of F) { const s = t.map((c) => S[c]), n = plan(pos[s[0]], pos[s[1]], pos[s[2]]), d = -(n[0] * pos[s[0]][0] + n[1] * pos[s[0]][1] + n[2] * pos[s[0]][2]); for (let i = 0; i < 3; i++) { verser(Q[s[i]], n[0], n[1], n[2], d, n[3]); const a = s[i], b = s[(i + 1) % 3], k = Math.min(a, b) * 1e6 + Math.max(a, b); aretes.set(k, aretes.has(k) ? null : [a, b, n]); } }
  const bord = new Uint8Array(pos.length);
  for (const e of aretes.values()) if (e) { const [a, b, n] = e, A = pos[a], B = pos[b], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], m = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], l = Math.hypot(...m) || 1e-20; m.forEach((_, i) => { m[i] /= l; }); const d = -(m[0] * A[0] + m[1] * A[1] + m[2] * A[2]); bord[a] = bord[b] = 1; for (const v of [a, b]) verser(Q[v], m[0], m[1], m[2], d, l * l * 3); }
  const tas = []; const mettre = (e) => { let i = tas.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const oter = () => { const r = tas[0], f = tas.pop(); if (tas.length) { tas[0] = f; for (let i = 0; ;) { let m = i; const a = 2 * i + 1; if (a < tas.length && tas[a][0] < tas[m][0]) m = a; if (a + 1 < tas.length && tas[a + 1][0] < tas[m][0]) m = a + 1; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return r; };
  let souple = false;
  const proposer = (de, vers) => { if (bord[de] && !bord[vers]) return; const [x, y, z] = pos[vers], a = Q[de], b = Q[vers], c = (i) => a[i] + b[i], l = (pos[de][0] - x) ** 2 + (pos[de][1] - y) ** 2 + (pos[de][2] - z) ** 2, e = c(0) * x * x + 2 * c(1) * x * y + 2 * c(2) * x * z + 2 * c(3) * x + c(4) * y * y + 2 * c(5) * y * z + 2 * c(6) * y + c(7) * z * z + 2 * c(8) * z + c(9); mettre([Math.max(0, e) + l * 1e-7, de, vers, ver[de], ver[vers]]); };
  const voisins = (v) => { const s = new Set(); for (const f of vf[v]) for (const c of F[f]) if (S[c] !== v) s.add(S[c]); return s; };
  const semer = () => { tas.length = 0; for (let v = 0; v < pos.length; v++) if (!mort[v] && vf[v].size) for (const u of voisins(v)) proposer(v, u); };
  semer(); let reste = F.length; const sorties = [];
  for (const seuil of seuils) {
    souple = false;
    while (reste > seuil) {
      if (!tas.length) { if (souple) break; souple = true; semer(); if (!tas.length) break; }
      const [, de, vers, a, b] = oter(); if (mort[de] || mort[vers] || ver[de] !== a || ver[vers] !== b) continue;
      const A = voisins(de); if (!A.has(vers)) continue; const B = voisins(vers); let communs = 0; for (const u of A) if (B.has(u)) communs++;
      const partages = [...vf[de]].filter((f) => F[f].some((c) => S[c] === vers)); if (communs > partages.length && !souple) continue;
      const carte = new Map(); for (const f of partages) carte.set(F[f].find((c) => S[c] === de), F[f].find((c) => S[c] === vers));
      let bon = true;
      for (const f of vf[de]) {
        if (partages.includes(f)) continue; const t = F[f], i = t.findIndex((c) => S[c] === de), c = t[i];
        if (!carte.has(c)) { if (!souple) { bon = false; break; } let m = 1e9, r = 0; for (const k of coins[vers]) { const d = (U[2 * k] - U[2 * c]) ** 2 + (U[2 * k + 1] - U[2 * c + 1]) ** 2; if (d < m) { m = d; r = k; } } carte.set(c, r); }
        const p = t.map((k) => pos[S[k]]), n = plan(...p); p[i] = pos[vers]; const q = plan(...p); if (n[0] * q[0] + n[1] * q[1] + n[2] * q[2] < 0.2 || q[3] < 1e-10) { bon = false; break; }
      }
      if (!bon) continue;
      for (const f of partages) { for (const c of F[f]) vf[S[c]].delete(f); F[f] = null; reste--; }
      for (const f of vf[de]) { const t = F[f], i = t.findIndex((c) => S[c] === de); t[i] = carte.get(t[i]); vf[vers].add(f); }
      mort[de] = 1; for (let i = 0; i < 10; i++) Q[vers][i] += Q[de][i]; ver[vers]++; for (const u of voisins(vers)) { proposer(u, vers); proposer(vers, u); }
    }
    sorties.push(F.filter(Boolean).map((t) => [...t]));
  }
  return sorties;
}

const PAGE = `<script type="module">
const C = ${CARTE}, lire = async (u, t) => { const b = await createImageBitmap(await (await fetch(u)).blob(), { resizeWidth: t, resizeHeight: t, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(t, t), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, t, t).data; };
try {
  for (const f of await (await fetch('/travail')).json()) {
    const im = new ImageData(C, C * 5), d = im.data, petites = {}; d.fill(128); for (let i = 3; i < d.length; i += 4) d[i] = 255;
    for (const c of f.cellules) {
      const [a, n, r] = await Promise.all(['couleur', 'relief', 'arm'].map((k) => lire('/image/' + c.nom + '/' + k, c.t))), seul = c.rugositeSeule, moyenne = new Uint8Array(32 * 32 * 3), somme = new Float32Array(32 * 32 * 4);
      for (let y = 0; y < c.t; y++) for (let x = 0; x < c.t; x++) {
        const i = (y * c.t + x) * 4, o = ((c.y + y) * C + c.x + x) * 4, bande = C * C * 4, ao = seul ? 1 : 0.35 + 0.65 * r[i] / 255, met = (y2) => { d[o + bande * y2[0]] = d[o + bande * y2[0] + 1] = d[o + bande * y2[0] + 2] = y2[1]; }, m = ((y * 32 / c.t) | 0) * 32 + ((x * 32 / c.t) | 0);
        for (let k = 0; k < 3; k++) { d[o + k] = a[i + k] * ao ** 0.45; somme[m * 4 + k] += d[o + k]; } somme[m * 4 + 3]++;
        met([1, n[i]]); met([2, n[i + 1]]); met([3, seul ? r[i] : r[i + 1]]); met([4, f.transparence ? a[i + 3] : seul || !c.metal ? 0 : r[i + 2]]);
      }
      for (let m = 0; m < 1024; m++) for (let k = 0; k < 3; k++) moyenne[m * 3 + k] = somme[m * 4 + k] / somme[m * 4 + 3]; await fetch('/moyenne/' + f.nom + '/' + c.nom, { method: 'POST', body: moyenne });
    }
    const c = new OffscreenCanvas(C, C * 5); c.getContext('2d').putImageData(im, 0, 0); await fetch('/fini/' + f.nom, { method: 'POST', body: await c.convertToBlob({ type: 'image/webp', quality: 0.84 }) });
  }
  await fetch('/adieu', { method: 'POST' });
} catch (e) { await fetch('/erreur', { method: 'POST', body: e.stack }); }
</script>`;

/** Edge compose les images de toutes les familles. */
async function composer(noms) {
  const images = {}, moyennes = {}, travail = noms.filter((n) => FAMILLES[n].cellules.length).map((n) => ({ nom: n, transparence: !!FAMILLES[n].transparence, cellules: FAMILLES[n].cellules.map(([m, x, y, t]) => { const [a, k = 0] = m.split('#'), M = lire(a).materiaux[k]; return { nom: `${a}@${k}`, x, y, t, metal: M.metal, rugositeSeule: /rough/.test(M.arm) }; }) }));
  if (!travail.length) return { images, moyennes };
  let fini, rate; const attente = new Promise((o, n) => { fini = o; rate = n; });
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url), t = u.split('/');
    if (q.method === 'POST') { const l = []; q.on('data', (d) => l.push(d)); q.on('end', () => { const b = Buffer.concat(l); if (t[1] === 'fini') images[t[2]] = b; else if (t[1] === 'moyenne') moyennes[t[3]] = b; else if (t[1] === 'erreur') rate(new Error(b.toString())); r.end(); if (t[1] === 'adieu') fini(); }); return; }
    if (u === '/travail') return r.end(JSON.stringify(travail)); if (t[1] === 'image') { const [a, k] = t[2].split('@'), M = lire(a).materiaux[k]; return fs.createReadStream(M[t[3]] ?? M.couleur).pipe(r); }
    r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGE);
  }).listen(0, '127.0.0.1'); await new Promise((o) => srv.on('listening', o));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'objets-')), edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f));
  const p = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, `http://127.0.0.1:${srv.address().port}/`], { stdio: 'ignore' }), garde = setTimeout(() => rate(new Error('Edge ne répond pas')), 55000);
  try { await attente; } finally { clearTimeout(garde); p.kill(); srv.close(); srv.closeAllConnections?.(); setTimeout(() => { try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* Edge finit de se fermer */ } }, 900); }
  return { images, moyennes };
}

const noms = choix.length ? choix : Object.keys(FAMILLES), { images, moyennes } = await composer(noms); fs.mkdirSync(SORTIE, { recursive: true }); let total = 0;
for (const nom of noms) {
  const f = FAMILLES[nom], objets = {}, blocs = [], image = images[nom] ?? Buffer.alloc(0);
  for (const [o, [modele, filtre, seuils]] of Object.entries(f.objets)) {
    const M = rassembler(modele, filtre), cle = f.cellules.find((c) => c[0] === modele || c[0] === `${modele}#${M.materiau}`), niveaux = simplifier(M, seuils), gardes = new Map(); let hors = 0;
    for (const l of [...niveaux].reverse()) for (const t of l) for (const c of t) if (!gardes.has(c)) gardes.set(c, gardes.size); // les niveaux grossiers d'abord
    const n = gardes.size, min = [9, 9, 9], max = [-9, -9, -9]; for (const c of gardes.keys()) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], M.P[3 * c + k]); max[k] = Math.max(max[k], M.P[3 * c + k]); }
    const pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), cou = new Uint8Array(n * 4).fill(255), moy = cle && moyennes[`${modele}@${cle[0].split('#')[1] ?? 0}`];
    for (const [c, i] of gardes) {
      for (let k = 0; k < 3; k++) { pos[3 * i + k] = Math.round(((M.P[3 * c + k] - min[k]) / Math.max(1e-9, max[k] - min[k])) * 65535 - 32768); nor[4 * i + k] = Math.round(127 * Math.max(-1, Math.min(1, M.N[3 * c + k]))); }
      let [u, v] = [M.U[2 * c], M.U[2 * c + 1]]; if (u < -0.01 || u > 1.01 || v < -0.01 || v > 1.01) hors++; if (hors) { u -= Math.floor(u); v -= Math.floor(v); } u = Math.max(0, Math.min(1, u)); v = Math.max(0, Math.min(1, v));
      if (cle) { const b = 1.5 / cle[3]; uv[2 * i] = ((cle[1] + (b + u * (1 - 2 * b)) * cle[3]) / CARTE) * 65535; uv[2 * i + 1] = ((cle[2] + (b + v * (1 - 2 * b)) * cle[3]) / CARTE) * 65535; const m = (Math.min(31, (v * 32) | 0) * 32 + Math.min(31, (u * 32) | 0)) * 3; for (let k = 0; k < 3; k++) cou[4 * i + k] = moy[m + k]; }
    }
    objets[o] = { min: min.map((v) => +v.toFixed(5)), max: max.map((v) => +v.toFixed(5)), sommets: n, niveaux: niveaux.map((l) => l.length * 3) };
    const idx = new Uint16Array(niveaux.flatMap((l) => l.flatMap((t) => t.map((c) => gardes.get(c))))); for (const t of [pos, nor, uv, cou, idx]) { const b = Buffer.from(t.buffer); blocs.push(b, Buffer.alloc((4 - (b.length % 4)) % 4)); }
    console.log(nom.padEnd(9), o.padEnd(17), M.T.length, '→', niveaux.map((l) => l.length).join(' / '), n, 'sommets', max.map((v, k) => (v - min[k]).toFixed(2)).join(' x '), hors ? `(${hors} points hors image)` : '');
  }
  let tete = Buffer.from(JSON.stringify({ image: image.length, transparence: !!f.transparence, objets })); tete = Buffer.concat([tete, Buffer.alloc((4 - (tete.length % 4)) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(tete.length);
  const tout = Buffer.concat([l, tete, image, Buffer.alloc((4 - (image.length % 4)) % 4), ...blocs]); fs.writeFileSync(path.join(SORTIE, nom + '.bin'), tout); total += tout.length; console.log('   ', nom + '.bin', (tout.length / 1048576).toFixed(2), 'Mo, dont image', (image.length / 1048576).toFixed(2));
}
console.log('total', (total / 1048576).toFixed(2), 'Mo');
