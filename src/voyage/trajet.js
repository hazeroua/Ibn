/**
 * Laisser passer la route : la carte se rapproche, un trait d'encre avance, le soleil fait son tour, une phrase raconte.
 * Environ sept secondes ; E, Espace ou un clic abrègent dès que la phrase a eu le temps d'être lue.
 */
import { creer, toile } from '../interface/ornements.js';
import { planchePays, projeter } from '../interface/carte_pays.js';
import { plancheMonde, projeterMonde } from '../interface/carte_monde.js';
import { ROUTES } from '../interface/carte_monde_donnees.js';
import { tr } from '../langue/langue.js';

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const HEURES = [[4.6, 'La nuit'], [6.6, 'L’aube'], [11, 'Le matin'], [13.4, 'Midi'], [16.8, 'L’après-midi'], [19.4, 'Le soir'], [24, 'La nuit']];
const nomHeure = (h) => HEURES.find(([f]) => h < f)[1];

const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const longueur = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += ecart(p[i - 1], p[i]); return s; };
/** Le chemin le plus court par une piste, ou par deux pistes qui se touchent ; null si aucune ne sert ou si le détour est trop grand. */
function parLesPistes(pistes, a, b) {
  const l = pistes.map((k) => k.points.map((q) => [q.x ?? q[0], q.z ?? q[1]])).filter((q) => Math.abs(q[0][0]) < 5000);
  const pres = (q, c) => { let m = 0; for (let i = 1; i < q.length; i++) if (ecart(q[i], c) < ecart(q[m], c)) m = i; return m; };
  const troncon = (q, i, j) => (i <= j ? q.slice(i, j + 1) : q.slice(j, i + 1).reverse());
  let mieux = null, note = Math.max(500, ecart(a, b) * 1.7);
  const essayer = (milieu) => { const c = [a, ...milieu, b], n = longueur(c); if (milieu.length > 1 && n < note && ecart(a, milieu[0]) < 380 && ecart(b, milieu[milieu.length - 1]) < 380) { note = n; mieux = c; } };
  for (const q of l) {
    const i = pres(q, a); essayer(troncon(q, i, pres(q, b)));
    for (const r of l) if (r !== q) for (const bout of [0, r.length - 1]) { const j = pres(q, r[bout]); if (ecart(q[j], r[bout]) < 260) essayer([...troncon(q, i, j), ...troncon(r, bout, pres(r, b))]); }
  }
  return mieux;
}

/** Points de la route à l'écran, en coordonnées de la planche. */
function chemin(ctx, o, sud) {
  if (o.echelle === 'monde') {
    const r = ROUTES.find((k) => k.id === 'tunis_fes'), p = r.points.map(([a, b]) => projeterMonde(a, b, sud));
    const milieu = Math.round(p.length * 0.55);
    if (o.vers === 'ifriqiya') p.reverse();
    if (o.de === 'route') return p.slice(o.vers === 'ifriqiya' ? p.length - milieu : milieu);
    return o.etape ? p.slice(0, milieu + 1) : p;
  }
  const [ax, az] = o.de, [bx, bz] = o.vers, d = Math.hypot(bx - ax, bz - az) || 1, p = [];
  // La piste réelle si elle y mène, sinon un trait qui hésite un peu
  const suivie = parLesPistes(ctx.terrain.PISTES ?? [], o.de, o.vers); if (suivie) return suivie.map(([x, z]) => projeter(x, z, sud));
  for (let i = 0; i <= 24; i++) { const t = i / 24, e = Math.sin(t * Math.PI) * Math.sin(t * 7 + ax * 0.01) * Math.min(90, d * 0.09); p.push(projeter(ax + (bx - ax) * t - ((bz - az) / d) * e, az + (bz - az) * t + ((bx - ax) / d) * e, sud)); }
  return p;
}

function longueurs(p) { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return l; }

/** Trait de calame : son épaisseur tremble, l'encre bave un peu où il s'arrête. */
function tracer(g, p, l, part, k) {
  const fin = l[l.length - 1] * part; let x = p[0][0], y = p[0][1]; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, c] of [[7 * k, 'rgba(60,26,12,.16)'], [3.4 * k, '#5a1f16']]) {
    g.strokeStyle = c;
    for (let i = 1; i < p.length && l[i - 1] < fin; i++) {
      const t = Math.min(1, (fin - l[i - 1]) / (l[i] - l[i - 1] || 1)); x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t; y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
      g.lineWidth = w * (0.82 + 0.3 * Math.sin(i * 2.3)); g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(x, y); g.stroke();
    }
  }
  g.fillStyle = '#5a1f16'; g.beginPath(); g.arc(x, y, 5.4 * k, 0, 7); g.fill();
  return [x, y];
}

/** Le soleil et la lune se suivent sur un arc, au-dessus de la carte. */
function ciel(g, L, H, h) {
  const nuit = h < 5.6 || h > 19.2, t = nuit ? ((h + 24 - 19.2) % 24) / 10.4 : (h - 5.6) / 13.6, a = Math.PI * (1 - t), x = L / 2 + Math.cos(a) * L * 0.4, y = H * 0.43 - Math.sin(a) * H * 0.27;
  const voile = nuit ? 0.62 : Math.max(0, 0.5 - Math.min(t, 1 - t) * 4) * 0.8;
  g.fillStyle = nuit ? `rgba(16,18,44,${voile})` : `rgba(120,54,28,${voile * 0.6})`; g.fillRect(0, 0, L, H);
  const r = g.createRadialGradient(x, y, 0, x, y, H * 0.42); r.addColorStop(0, nuit ? 'rgba(214,222,240,.30)' : 'rgba(255,222,150,.5)'); r.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = r; g.fillRect(0, 0, L, H);
  g.strokeStyle = nuit ? 'rgba(230,226,206,.24)' : 'rgba(90,50,24,.26)'; g.lineWidth = 1.6; g.setLineDash([2, 9]); g.beginPath(); g.ellipse(L / 2, H * 0.43, L * 0.4, H * 0.27, 0, Math.PI, 0); g.stroke(); g.setLineDash([]);
  if (nuit) { g.fillStyle = '#efe6cd'; g.beginPath(); g.arc(x, y, 17, 0.9, 5.2); g.arc(x + 8, y, 14, 4.9, 1.25, true); g.fill(); } else {
    g.fillStyle = '#d98f2b'; g.strokeStyle = '#5a2a14'; g.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const b = (i * Math.PI) / 8 + h * 0.2; g.beginPath(); g.moveTo(x + Math.cos(b - 0.1) * 21, y + Math.sin(b - 0.1) * 21); g.lineTo(x + Math.cos(b) * (i % 2 ? 30 : 36), y + Math.sin(b) * (i % 2 ? 30 : 36)); g.lineTo(x + Math.cos(b + 0.1) * 21, y + Math.sin(b + 0.1) * 21); g.fill(); }
    g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.stroke();
  }
}

/**
 * @param {object} o { echelle: 'pays' | 'monde', de, vers, heure, heures, texte, titre, etape, noir(), rester }
 *   noir : appelé quand plus rien du monde n'est visible · rester : l'écran reste, la page va être remplacée
 */
export async function jouerTrajet(ctx, o) {
  const sud = !!ctx.interface.reglages.sudEnHaut, fond = o.echelle === 'monde' ? plancheMonde(sud) : planchePays(ctx, sud), p = chemin(ctx, o, sud), l = longueurs(p);
  const racine = ctx.interface.racine, el = creer('div', 'trajet'), L = 1600, H = 900, c = toile(L, H), g = c.getContext('2d'), mot = creer('p'), heure = creer('div', 'heure'), nom = creer('div', 'nom');
  mot.textContent = tr(o.texte); nom.textContent = tr(o.titre ?? ''); el.append(c, creer('div', 'bord'), nom, heure, mot); racine.append(el); el.getBoundingClientRect(); el.classList.add('visible');
  ctx.son?.jouer('page'); ctx.interface.nav?.rendreSouris?.();

  let presse = false, fini = false; const t0 = performance.now(), lire = 1500 + o.texte.length * 42, duree = Math.max(5600, lire + 900);
  const touche = (e) => { if (e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || !['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) return; } if (performance.now() - t0 > 1400) presse = true; };
  addEventListener('keydown', touche, true); el.addEventListener('pointerdown', touche);
  // Cadre serré sur le trajet, qui respire en s'ouvrant un peu
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const large = Math.min(fond.width * 0.96, Math.max(1080, (x1 - x0) * 1.8, (y1 - y0) * 2 * (L / H))), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + large * 0.05;
  let avance = 0, avant = t0;
  const peindre = (maintenant) => {
    const dt = maintenant - avant; avant = maintenant; avance = Math.min(1, avance + (dt / duree) * (presse ? 5 : 1.12));
    const t = avance * avance * (3 - 2 * avance), w = large * (1.06 - 0.06 * t), h = (w * H) / L, X = Math.max(0, Math.min(fond.width - w, cx - w / 2)), Y = Math.max(0, Math.min(fond.height - h, cy - h / 2)), k = L / w;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(fond, X, Y, w, h, 0, 0, L, H);
    g.setTransform(k, 0, 0, k, -X * k, -Y * k); tracer(g, p, l, t, 1.5 / Math.sqrt(k)); g.setTransform(1, 0, 0, 1, 0, 0);
    const hh = (o.heure + o.heures * t) % 24; ciel(g, L, H, hh); const n = tr(nomHeure(hh)); if (heure.textContent !== n) heure.textContent = n;
  };
  await new Promise((fin) => {
    const pas = () => { peindre(performance.now()); if (avance >= 1 || fini) fin(); else setTimeout(pas, 16); };
    pas(); setTimeout(() => { if (o.noir) try { o.noir(); } catch (e) { console.error('Voyage :', e); } }, 700);
  });
  await attendre(presse ? 120 : 500);
  removeEventListener('keydown', touche, true);
  if (o.rester) { el.classList.add('noir'); await attendre(700); return; }
  el.classList.remove('visible'); fini = true; await attendre(900); el.remove();
}
