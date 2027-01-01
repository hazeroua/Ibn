/**
 * Récipients et rouleaux de la ville : jarres, sacs, paniers, tapis roulés, piles de bols.
 * De près, ils sont tournés à la main (jamais tout à fait ronds) ; de loin, peu de côtés. Aucun tirage du hasard commun.
 */
import { C, de, melange, rvb, ton } from './outils.js';
import { anse } from '../anse.js';
import { grain } from './toiles.js';

const PI2 = Math.PI * 2;
/** Solide presque de révolution : profil [[rayon, y, couleur], …] arrondi entre ses points, relief(a, t) multiplie le rayon. */
export function tourne(m, x, y, z, profil, n, coul, relief, sub = 2, tissage = null) {
  const p = profil.map(([r, h, k = coul]) => [r, h, rvb(k)]), S = [], f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < sub; k++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], t = k / sub, q = melange(b[2], c[2], t); q.m = b[2].m; S.push([Math.max(0, f(a[0], b[0], c[0], d[0], t)), f(a[1], b[1], c[1], d[1], t), q]); } S.push(p[p.length - 1]);
  const J = S.length, P = S.map(([r, h], j) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI2, k = r * relief(a, j / (J - 1)); return [x + Math.cos(a) * k, y + h, z + Math.sin(a) * k]; }));
  if(tissage)for(let j=0;j<J;j++)for(let i=0;i<=n;i++){
    P[j][i].tissage=[i/n,S[j][1]/tissage.l,tissage.code,32+Math.round(10*tissage.l)];
  }
  const N = (j, i) => { const a = P[j][(i + n - 1) % n], b = P[j][(i + 1) % n], c = P[Math.max(0, j - 1)][i], d = P[Math.min(J - 1, j + 1)][i], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; return Math.abs(w[0]) + Math.abs(w[1]) + Math.abs(w[2]) < 1e-9 ? [0, j ? 1 : -1, 0] : w; };
  const G = P.map((L, j) => L.map((_, i) => N(j, i % n))); for (let j = 0; j < J - 1; j++) for (let i = 0; i < n; i++) m.pan(P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i], G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i], S[j][2], S[j][2], S[j + 1][2], S[j + 1][2]);
}

/** Terre cuite : la palette la croit enduite ; ici elle a son grain. Les teintes vertes et bleues sont un émail qui n'atteint pas le pied. */
const cuite = (c) => { const v = ton(c, 0.92); v.m = de(0, 'chaux_lisse').m; return v; }, email = (c) => { const v = rvb(c); return v[2] > v[0] * 0.95; };
/** Grande jarre de terre, tournée, à deux anses. (x, y, z) : pied ; e : échelle (0,88 m de haut pour 1). */
export function jarre(B, x, y, z, e = 1, coul = C.terre) {
  const verni = email(coul); if (!B.series) return faconner(B, x, y, z, e, coul, verni);
  const petite = e < 0.45, k = petite ? 0.36 : 0.85, g = grain(B, x, y, z), h = grain(B, x, y, z, 1), s = e / k, l = s * (0.97 + 0.06 * g);
  B.series.poser(B, `jarre ${petite ? 'petite' : 'grande'}${verni ? ' vernie' : ''}`, { x, y, z, ry: g * 6.28, ech: [l, s * (0.96 + 0.08 * h), l], variantes: petite ? 1 : 3, hasard: h }, ton(coul, 0.95 + 0.1 * g), null, (b, c) => faconner(b, 0, 0, 0, k, c, verni));
}
function faconner(B, x, y, z, e, coul, verni) {
  const g = grain(B, x, y, z), h = grain(B, x, y, z, 1), c = cuite(coul), cru = verni ? cuite(0xb58a66) : c, v = 0.92 + 0.16 * h, k = 0.94 + 0.12 * g;
  B.d.lointain((m) => m.tour(x, y, z, [[0.13 * e, 0, ton(c, 0.55)], [0.29 * e * k, 0.4 * e, c], [0.12 * e, 0.74 * e, ton(c, 1.05)], [0.17 * e, 0.88 * e, ton(c, 1.2)], [0, 0.82 * e, C.ombre]], e > 0.55 ? 7 : 5, c));
  const petit = e < 0.45, n = petit ? 28 : 48;
  B.d.seul((m) => {
    const P = [[0.125, 0, 0.5, 0], [0.136, 0.012, 0.6, 0], [0.14, 0.03, 0.72, 0], [0.219, 0.17, 0.86, 0], [0.259*k, 0.253, 0.93, 1], [0.285 * k, 0.34, 0.98, 1], [0.298 * k, 0.45, 1, 1], [0.285*k, 0.527, 1.04, 1], [0.247 * k, 0.611, 1.06, 1], [0.16, 0.7, 1.02, 1], [0.112, 0.755, 0.9, 1], [0.12, 0.8, 0.98, 1], [0.166, 0.846, 1.04, 1], [0.172, 0.871, 1.16, 1], [0.147, 0.885, 1.1, 1], [0.125, 0.865, 0.6, 1], [0.108, 0.819, 0.31, 1], [.088,.77,.17,1], [0.105, 0.718, 0.09, 1], [0, 0.68, 0.055, 1]];
    // Demi-rangs de Catmull-Rom sur le ventre. Garder la cassure du pied
    // et la lèvre roulée sans arrondir le fond au-dessous de son appui.
    const courbe=[];
    for (let i=0;i<P.length;i++){
      courbe.push(P[i]);
      if(i<2 || i>10 || petit && i%2)continue;
      courbe.push([0,1,2].map(j=>(9*(P[i][j]+P[i+1][j])-P[i-1][j]-P[i+2][j])/16).concat(P[i][3]));
    }
    const profil=courbe.map(([r,Y,t,haut])=>[r*e,Y*e,ton(haut?c:cru,t*v)]);
    tourne(m,x,y,z,profil,n,c,(a,t)=>1+.009*Math.sin(a*2+g*9)+.005*t*Math.sin(a+h*6),1);
    if (!petit) for (const sens of [-1,1]) {
      const angle=g*6, cx=Math.cos(angle)*sens, cz=Math.sin(angle)*sens;
      const boucle=anse(.115,.23*k,.78,.62,.307,.827);
      const points=boucle.map(rang=>rang.map(([R,Y,Z,A,H,D])=>({
        p:[x+e*(cx*R-cz*Z),y+e*Y,z+e*(cz*R+cx*Z)],
        n:[cx*A-cz*D,H,cz*A+cx*D]
      })));
      for(let i=1;i<points.length;i++) for(let j=0;j<8;j++){
        const a=points[i-1], b=points[i], l=(j+1)%8;
        const q=[a[j],a[l],b[l],b[j]];
        m.pan(...q.map(o=>o.p),...q.map(o=>o.n),ton(c,v*.95));
      }
    }
  });
}
/** Sac de grosse toile, ventru, au bord roulé, avec son tas de poudre ou de grain. */
export function sac(B, x, y, z, e, contenu, toile = C.sable) {
  if (!B.series) return emplir(B, x, y, z, e, contenu, toile);
  const g = grain(B, x, y, z), h = grain(B, x, y, z, 1); B.series.poser(B, 'sac', { x, y, z, ry: h * 6.28, ech: [e * (0.95 + 0.1 * g), e * (0.93 + 0.14 * h), e], variantes: 3, hasard: g }, toile, contenu, (b, t, c) => emplir(b, 0, 0, 0, 1, c, t));
}
function emplir(B, x, y, z, e, contenu, toile) {
  const g = grain(B, x, y, z), h = grain(B, x, y, z, 1), t = de(0, 'tapis').m, c = melange(toile, [0xa98f63, 0xb7a27a, 0x9a8462][Math.floor(g * 2.99)], 0.65), k = ton(contenu, 1), S = (f) => { const v = ton(c, f); v.m = t; return v; }, K = (f) => { const v = ton(k, f); v.m = de(0, 'sable').m; return v; };
  B.d.lointain((m) => { m.tour(x, y, z, [[0.24 * e, 0, S(0.55)], [0.32 * e, 0.2 * e, S(0.9)], [0.29 * e, 0.49 * e, S(1.1)]], 7, c); m.tour(x, y, z, [[0.29 * e, 0.48 * e, K(0.8)], [0, 0.63 * e, K(1.15)]], 7, k); });
  B.d.seul((m) => {
    const pli = (a, u) => 1 + 0.035 * Math.sin(a * 3 + g * 9) + (u > 0.35 ? 0.045 * (u - 0.35) * Math.sin(a * 9 + h * 7) * 1.6 : 0) + 0.02 * Math.sin(a * 7 + u * 5);
    tourne(m, x, y, z, [[0.19, 0, 0.45], [0.29, 0.025, 0.62], [0.335, 0.13, 0.85], [0.325, 0.27, 0.95], [0.278, 0.39, 0.98], [0.268, 0.44, 0.9], [0.305, 0.475, 1.14], [0.302, 0.505, 1.2], [0.268, 0.5, 0.95], [0.25, 0.44, 0.5]].map(([r, Y, f]) => [r * e, Y * e, S(f)]), 18, c, pli, 1);
    const px = 0.05 * (g - 0.5), pz = 0.05 * (h - 0.5); tourne(m, x + px * e, y, z + pz * e, [[0.262, 0.455, 0.7], [0.225, 0.5, 0.88], [0.15, 0.56, 1], [0.07, 0.605, 1.1], [0, 0.615, 1.16]].map(([r, Y, f]) => [r * e, Y * e, K(f)]), 14, k, (a, u) => 1 + 0.05 * Math.sin(a * 3 + h * 9) * (1 - u) + 0.03 * Math.sin(a * 5 + g * 5), 1);
    if (h > 0.6) { m.poutre([x + 0.05 * e, y + 0.58 * e, z], [x + 0.2 * e, y + 0.72 * e, z + 0.1 * e], 0.026, C.boisClair); m.tour(x + 0.04 * e, y + 0.55 * e, z, [[0.03, 0, C.bois], [0.05, 0.02, C.boisClair], [0.045, 0.045, C.bois]], 7, C.bois); } // la mesure de bois plantée dans le tas
  });
}
/** Panier tressé : cerces en creux et en relief, bourrelet, une anse, contenu en tas. rr : rayon ; h : hauteur. */
export function panier(B, x, y, z, rr, h, coul, contenu) {
  if (!B.series) return B.chez(x, z, () => tresser(B, x, y, z, rr, h, coul, contenu));
  const g = grain(B, x, y, z), q = grain(B, x, y, z, 1), bas = h / rr < 0.95, H = bas ? 0.24 : 0.36; B.series.poser(B, `panier${bas ? ' bas' : ''}`, { x, y, z, ry: g * 6.28, ech: [rr / 0.3, h / H, (rr / 0.3) * (0.95 + 0.1 * q)], variantes: 2, hasard: q }, ton(coul, 0.93 + 0.14 * g), contenu, (b, c, d) => tresser(b, 0, 0, 0, 0.3, H, c, d));
}
function tresser(B, x, y, z, rr, h, coul, contenu) {
  coul=de(coul,'tapis');
  const g = grain(B, x, y, z), q = grain(B, x, y, z, 1), s = ton(coul, 0.78), k = rvb(contenu);
  B.d.lointain((d) => d.tour(x, y, z, [[rr * 0.74, 0, ton(coul, 0.7)], [rr, h, coul], [0, h * 1.14, contenu]], 6, coul));
  B.d.seul((d) => {
    const p = [[rr * 0.7, 0, ton(s, 0.8)]], n = Math.max(4, Math.min(7, Math.round(h / 0.045))); for (let i = 1; i <= n; i++) { const t = i / (n + 1); p.push([rr * (0.72 + 0.3 * Math.sin(t * 1.5)) * (i % 2 ? 1.012 : 0.985), h * t, i % 2 ? ton(coul, 1.05) : s]); }
    p.push([rr * 1.01, h * 0.93, s], [rr * 1.05, h * 0.965, ton(coul, 1.1)], [rr * 1.04, h * 1.02, ton(coul, 1.2)], [rr * 0.97, h * 1.02, coul], [rr * 0.93, h * 0.9, ton(coul, 0.4)]);
    const lache = (a) => 1 + 0.03 * Math.sin(a * 2 + g * 9) + 0.015 * Math.sin(a * 5 + q * 9); tourne(d, x, y, z, p, 16, coul, lache, 1);
    tourne(d, x, y, z, [[rr * 0.94, h * 0.92, ton(k, 0.55)], [rr * 0.7, h * 1.02, ton(k, 0.9)], [rr * 0.34, h * 1.12, k], [0, h * 1.15, ton(k, 1.15)]], 12, k, (a, t) => lache(a) * (1 + 0.09 * Math.sin(a * 5 + q * 5) * t), 1);
    for (let i = 0; i < 5; i++) { const a = i * 2.4 + g * 6, u = rr * (0.2 + 0.13 * i), e = rr * (0.11 + 0.03 * Math.sin(i * 3)); tourne(d, x + Math.cos(a) * u, y + h * (1.1 - 0.13 * (u / rr) ** 2) - e * 0.4, z + Math.sin(a) * u, [[0, 0, ton(k, 0.6)], [e, e * 0.6, ton(k, 0.85 + 0.35 * Math.abs(Math.sin(i * 5)))], [e * 0.7, e * 1.25, ton(k, 1.15)], [0, e * 1.45, ton(k, 1.2)]], 6, k, () => 1, 1); }
    if (rr > 0.2 && q > 0.3) for (const t of [0, 1]) { const A = g * 3 + t * Math.PI, X = (o, r) => [x + Math.cos(A + o) * r, z + Math.sin(A + o) * r], pt = (i) => { const w = (i / 6) * Math.PI, [a, b] = X((i / 6 - 0.5) * 0.75, rr * (1.02 + 0.08 * Math.sin(w))); return [a, y + h * 0.97 + Math.sin(w) * rr * 0.34, b]; }; for (let i = 0; i < 6; i++) d.poutre(pt(i), pt(i + 1), 0.022, ton(coul, 1.1), ton(coul, 0.95)); }
  });
}
/** Tapis roulé, couché le long de z local : la spirale se voit aux deux bouts, une corde le tient. */
export function rouleauTapis(B, l, k, coul, bord = 0xb8a47c) {
  const c = ton(coul, 1), b = ton(bord, 0.9); c.m = b.m = de(0, 'tapis').m;
  B.d.lointain((m) => m.poutre([0, 0, -l / 2], [0, 0, l / 2], k * 1.9, c, ton(c, 1.1)));
  B.d.seul((m) => {
    m.pose(0, 0, 0, 0, Math.PI / 2); tourne(m, 0, -l / 2, 0, [[k * 0.96, 0, b], [k * 1.02, 0.05, b], [k, 0.07, ton(c, 0.8)], [k * 0.97, l * 0.2, c], [k * 0.88, l * 0.27, ton(c, 0.7)], [k * 1.01, l * 0.34, c], [k * 1.0, l * 0.66, c], [k * 0.88, l * 0.73, ton(c, 0.7)], [k, l * 0.8, c], [k, l - 0.07, ton(c, 0.8)], [k * 1.02, l - 0.05, b], [k * 0.96, l, b]], 18, c, (a, t) => 1 + 0.035 * Math.sin(a * 2 + l * 9) + 0.02 * Math.sin(a * 5 + t * 6), 1,
      {l,code:Math.round(PI2*k*10)+64*(c[2]>c[0]?1:c[1]>.45*c[0]?2:0)}); m.fin();
    for (const s of [-1, 1]) { const n = 34, P = (i, w) => { const u = i / n, a = u * PI2 * 3.3, r = k * (0.1 + 0.86 * u) - w; return [Math.cos(a) * r, Math.sin(a) * r, s * (l / 2 - (w ? 0.02 : 0))]; }, N = [0, 0, s]; for (let i = 0; i < n; i++) m.pan(P(i, 0), P(i + 1, 0), P(i + 1, k * 0.15), P(i, k * 0.15), N, N, N, N, i % 2 ? b : c); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI2, d = ((i + 1) / 12) * PI2, z = s * (l / 2 - 0.022); m.facette([0, 0, z], [Math.cos(a) * k * 0.96, Math.sin(a) * k * 0.96, z], [Math.cos(d) * k * 0.96, Math.sin(d) * k * 0.96, z], N, N, N, rvb(C.ombre), rvb(C.ombre), rvb(C.ombre)); } }
  });
}
/** Bols emboîtés, `n` par pile : bords épais, jamais bien centrés. */
export function corbeilleBols(B, x, y, z, k, n, teintes) {
  const g = grain(B, x, y, z); for (let j = 0; j < n; j++) {
    const c = rvb(teintes[j % teintes.length]), X = x + 0.02 * Math.sin(j * 3 + g * 9), Zz = z + 0.02 * Math.cos(j * 5 + g * 7), Y = y + j * k * 0.62;
    B.d.lointain((m) => m.tour(X, Y, Zz, [[k * 0.62, 0, ton(c, 0.6)], [k, k * 0.72, c], [0, k * 0.4, C.ombre]], 7, c));
    B.d.seul((m) => tourne(m, X, Y, Zz, [[k * 0.55, 0, ton(c, 0.55)], [k * 0.66, k * 0.1, ton(c, 0.75)], [k * 0.9, k * 0.42, ton(c, 0.95)], [k * 1.0, k * 0.68, c], [k * 1.03, k * 0.74, ton(c, 1.2)], [k * 0.94, k * 0.74, ton(c, 1.05)], [k * 0.8, k * 0.45, ton(c, 0.5)], [0, k * 0.2, ton(c, 0.35)]], 16, c, (a) => 1 + 0.015 * Math.sin(a * 3 + j + g * 6), 1));
  }
}
