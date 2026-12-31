// Traduit les matières de src/coeur pour Godot : node jeu/ville/outils/three/ecrire_matieres.mjs (depuis la racine)
import { readFileSync, writeFileSync } from 'node:fs';
const js = readFileSync('src/coeur/matieres.js', 'utf8'), bati = readFileSync('src/coeur/matieres_bati.js', 'utf8');
const NOMS = eval(js.match(/const NOMS = (\[[^\]]+\])/)[1]), REGLAGES = eval(js.match(/const REGLAGES = (\[[\s\S]*?\n\]);/)[1]);
const f = (v) => (Number.isInteger(v) ? v + '.0' : String(+v.toFixed(5))), v4 = (l) => `vec4(${l.map(f).join(', ')})`, tab = (n, l) => `const vec4 ${n}[${l.length}] = {\n\t${l.map(v4).join(',\n\t')}\n};`;
const A = [], B = [], C = []; for (const [n, taille, relief, contraste, rm, ra, metal, lustre, peau, reflet, usure, neige] of REGLAGES) { A.push([NOMS.indexOf(n), 1 / taille, relief, contraste]); B.push([rm, ra, metal, lustre]); C.push([peau, reflet, usure, neige]); }
let vieillir = bati.match(/float batiRug[\s\S]*?\n\}`;/)[0].slice(0, -2);
vieillir = vieillir.replace('float batiRug = 0.0, batiEau = 0.0;\n', '').replace('void vieillir(inout vec3 teinte) {', 'void vieillir(inout vec3 teinte, vec3 P, vec3 N, float mur, vec4 matA, vec4 matC, vec4 matC_, vec4 matR_, float profondeur, inout vec3 matDelta, inout float batiRug) {')
  .replace('vec3 P = vMatP, an = abs(vMatN);', 'vec3 an = abs(N);').replace(' float mur = step(0.5, vColor.a), couche = vMatA.x;', ' float couche = matA.x;')
  .replaceAll('matReliefs', 'mat_reliefs').replaceAll('matCouleurs', 'mat_couleurs').replaceAll('vViewPosition.z', 'profondeur').replaceAll('vMatC.y', 'matC.y').replaceAll('vMatN.y', 'N.y').replaceAll('vMatAxes * d', 'd');
if (/vMat|vColor|vView/.test(vieillir)) throw new Error('reste : ' + vieillir.match(/.*(vMat|vColor|vView).*/)[0]);
writeFileSync('jeu/ambiance/matieres.gdshaderinc', `// Les matières de la version Three.js : mêmes photos, mêmes réglages, même usure.
// Écrit par ville/outils/three/ecrire_matieres.mjs d'après src/coeur/matieres.js et matieres_bati.js : ne pas corriger ici.
uniform sampler2DArray mat_couleurs : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray mat_reliefs : filter_linear_mipmap_anisotropic, repeat_enable;

// couche, 1 / taille du motif, relief, contraste
${tab('MAT_A', A)}
// rugosité x, rugosité +, métal, lustre
${tab('MAT_B', B)}
// peau, reflet, usure, neige (2 : toile tendue)
${tab('MAT_C', C)}

/** Une couleur est rangée en racine, divisée par trois : fine dans les ombres. */
vec3 mat_deplier(vec3 c) { return c * c * 3.0; }

/** De loin, le grain fin se fond dans sa moyenne : on relit la même photo, plus grande. */
float mat_grain_moyen(vec2 u, vec2 gx, vec2 gy, vec4 matA, vec4 matC, float profondeur, inout vec4 c, inout vec4 r, out vec4 m) {
	m = vec4(0.5);
	if (matC.x > 0.3 || matA.x > 17.5) return 0.0;
	if (matC.w > 1.5) {
		m = textureLod(mat_reliefs, vec3(u * vec2(0.42, 0.06) / matA.y, 13.0), 4.6);
		m.xy = clamp((m.xy - 0.5) * 3.2 + 0.5, 0.0, 1.0);
		return 1.1;
	}
	float lod = 0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * 262144.0, 1e-9));
	float w = smoothstep(0.6, 3.0, lod) * (1.0 - smoothstep(24.0, 50.0, profondeur));
	if (w < 0.03) return 0.0;
	float s = clamp(0.7 / matA.y, 0.2, 0.55);
	m = textureLod(mat_reliefs, vec3(mat2(vec2(0.93, 0.36), vec2(-0.36, 0.93)) * s * u + 0.31, matA.x), max(0.0, lod + log2(s) - 0.7));
	c.rgb *= mix(1.0, clamp(m.a * 2.0, 0.6, 1.45), w * 0.75 * min(matA.w, 1.2));
	r.z = clamp(r.z - (m.a - 0.5) * 0.7 * w, 0.05, 1.0);
	return w;
}

/** Projection sur les deux axes dominants. P : mètres ; delta : écart de normale, même repère que P. */
void mat_lire(vec3 P, vec3 N, vec4 matA, vec4 matC, float profondeur, out vec4 c, out vec4 r, out vec3 delta, out float ombre) {
	vec3 p = P * matA.y, dx = dFdx(p), dy = dFdy(p), n = abs(N);
	ivec3 ma = n.x > n.y && n.x > n.z ? ivec3(0, 1, 2) : n.y > n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
	ivec3 mi = n.x < n.y && n.x < n.z ? ivec3(0, 1, 2) : n.y < n.z ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
	ivec3 me = ivec3(3) - mi - ma;
	ivec2 ua = ma.x == 0 ? ivec2(2, 1) : ma.x == 1 ? ivec2(0, 2) : ivec2(0, 1);
	ivec2 ue = me.x == 0 ? ivec2(2, 1) : me.x == 1 ? ivec2(0, 2) : ivec2(0, 1);
	vec3 qa = vec3(p[ua.x], p[ua.y], matA.x);
	vec2 w = clamp((vec2(n[ma.x], n[me.x]) - 0.5773) / 0.4227, 0.0, 1.0);
	w = pow(w, vec2(0.25)) + vec2(1e-3, 0.0);
	w /= w.x + w.y;
	vec2 xa = vec2(dx[ua.x], dx[ua.y]), ya = vec2(dy[ua.x], dy[ua.y]);
	c = textureGrad(mat_couleurs, qa, xa, ya);
	r = textureGrad(mat_reliefs, qa, xa, ya);
	delta = vec3(0.0);
	delta[ua.x] += (r.x * 2.0 - 1.0) * w.x;
	delta[ua.y] += (r.y * 2.0 - 1.0) * w.x;
	if (w.y > 0.04) {
		vec3 qe = vec3(p[ue.x] + 0.37, p[ue.y] + 0.61, matA.x);
		vec2 xe = vec2(dx[ue.x], dx[ue.y]), ye = vec2(dy[ue.x], dy[ue.y]);
		vec4 c2 = textureGrad(mat_couleurs, qe, xe, ye), r2 = textureGrad(mat_reliefs, qe, xe, ye);
		c = mix(c, c2, w.y);
		r = mix(r, r2, w.y);
		delta[ue.x] += (r2.x * 2.0 - 1.0) * w.y;
		delta[ue.y] += (r2.y * 2.0 - 1.0) * w.y;
	}
	vec4 m;
	float g = mat_grain_moyen(qa.xy, xa, ya, matA, matC, profondeur, c, r, m);
	delta[ua.x] += (m.x * 2.0 - 1.0) * g;
	delta[ua.y] += (m.y * 2.0 - 1.0) * g;
	ombre = textureLod(mat_reliefs, vec3(vec2(p[ua.x], p[ua.y]) * 0.137, 13.0), 2.0).a * 2.0;
	ombre = clamp(1.0 + (ombre * ombre - 1.0) * matC.z * 2.6, 0.45, 1.4);
}

/** Avec dépliage compté en mètres. V : position dans le repère de la caméra ; delta : même repère. */
void mat_lire_uv(vec2 uv, vec3 V, vec4 matA, vec4 matC, float profondeur, out vec4 c, out vec4 r, out vec3 delta, out float ombre) {
	vec3 q = vec3(uv, matA.x);
	c = texture(mat_couleurs, q);
	r = texture(mat_reliefs, q);
	vec3 dp1 = dFdx(V), dp2 = dFdy(V);
	vec2 d1 = dFdx(uv), d2 = dFdy(uv);
	vec3 n = normalize(cross(dp1, dp2)), a = cross(dp2, n), b = cross(n, dp1);
	vec3 T = a * d1.x + b * d2.x, H = a * d1.y + b * d2.y;
	float k = inversesqrt(max(max(dot(T, T), dot(H, H)), 1e-20));
	delta = (T * (r.x * 2.0 - 1.0) + H * (r.y * 2.0 - 1.0)) * k;
	vec4 m;
	float g = mat_grain_moyen(uv, d1, d2, matA, matC, profondeur, c, r, m);
	delta += (T * (m.x * 2.0 - 1.0) + H * (m.y * 2.0 - 1.0)) * (k * g);
	ombre = textureLod(mat_reliefs, vec3(uv * 0.137, 13.0), 2.0).a * 2.0;
	ombre = clamp(1.0 + (ombre * ombre - 1.0) * matC.z * 2.6, 0.45, 1.4);
}

/** La photo module la teinte autour d'elle-même. */
vec3 mat_teindre(vec3 teinte, vec4 c, vec4 matA, float ombre) {
	return teinte * max(vec3(0.0), 1.0 + (c.rgb * c.rgb * 4.0 - 1.0) * matA.w) * mix(1.0, c.a, 0.75) * ombre;
}
float mat_rugosite(vec4 r, vec4 matB, float ombre) { return clamp(r.z * matB.x + matB.y + (1.0 - ombre) * 0.1, 0.05, 1.0); }

// Le vieillissement des murs, mot pour mot
${vieillir}
`);
