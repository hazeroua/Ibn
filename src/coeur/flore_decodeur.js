/** Fil séparé : ouvre une planche webp (couleur, relief x, relief y, rugosité, transparence) et rend deux tableaux de points. */
const C = 1024;
onmessage = async ({ data: { url, k, cote } }) => {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url} : ${r.status}`);
    const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), t = new OffscreenCanvas(cote, cote * 5), g = t.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; for (let v = 0; v < 5; v++) g.drawImage(b, 0, v * C, C, C, 0, v * cote, cote, cote); b.close();
    const d = g.getImageData(0, 0, cote, cote * 5).data, n = cote * cote * 4, couleur = new Uint8Array(n), relief = new Uint8Array(n);
    for (let i = 0; i < n; i += 4) {
      couleur[i] = d[i]; couleur[i + 1] = d[i + 1]; couleur[i + 2] = d[i + 2]; couleur[i + 3] = d[4 * n + i];
      relief[i] = d[n + i]; relief[i + 1] = d[2 * n + i]; relief[i + 2] = d[3 * n + i]; relief[i + 3] = 255;
    }
    postMessage({ k, couleur, relief }, [couleur.buffer, relief.buffer]);
  } catch (e) { postMessage({ k, erreur: String(e.message ?? e) }); }
};
