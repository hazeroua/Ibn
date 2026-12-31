shader_type spatial;
render_mode cull_disabled, diffuse_burley;
#include "res://ambiance/ambiance.gdshaderinc"
#include "res://terre/poussiere.gdshaderinc"

uniform sampler2D carte_bruit : filter_linear_mipmap, repeat_enable;
uniform int espece;
uniform vec3 visiteur = vec3(0.0, -500.0, 0.0);
varying vec3 pelage;
varying vec3 teinte;
varying float laine;

vec3 decoder(vec2 uv) {
	vec2 f = uv * 2.0 - 1.0;
	vec3 n = vec3(f, 1.0 - abs(f.x) - abs(f.y));
	n.xy -= sign(n.xy) * max(0.0, -n.z);
	return normalize(n);
}

void vertex() {
	float graine = INSTANCE_CUSTOM.x;
	float t = am_vent.z * (0.78 + 0.38 * graine) + graine * 53.0;
	float alerte = smoothstep(2.4, 6.2, distance(MODEL_MATRIX[3].xyz, visiteur));
	float repas = sin(t * 0.55) + 0.34 * sin(t * 0.91);
	float b = smoothstep(-0.74, 0.18, repas) * alerte;
	if (espece == 2) b *= 0.32;
	// La pose intermédiaire évite au cou de raccourcir quand la tête descend.
	pelage = VERTEX;
	VERTEX = mix(VERTEX, CUSTOM1.xyz, b) + 4.0 * b * (1.0 - b) * (CUSTOM0.xyz - (VERTEX + CUSTOM1.xyz) * 0.5);
	NORMAL = normalize(mix(NORMAL, decoder(vec2(CUSTOM0.w, CUSTOM1.w)), b));

	float cou = smoothstep(0.20, 0.48, pelage.z) * smoothstep(0.52, 0.68, pelage.y);
	float regard = cou * sin(t * 1.27) * (0.25 - 0.18 * b);
	mat2 tour = mat2(vec2(cos(regard), -sin(regard)), vec2(sin(regard), cos(regard)));
	VERTEX.xz = tour * (VERTEX.xz - vec2(0.0, 0.22)) + vec2(0.0, 0.22);
	NORMAL.xz = tour * NORMAL.xz;
	VERTEX.y += cou * (0.013 * sin(1.63 * t) + 0.009 * b * sin(6.0 * t));
	VERTEX.x *= 1.0 + 0.021 * sin(2.2 * t) * smoothstep(0.3, 0.55, pelage.y);
	float queue = smoothstep(0.33, 0.59, -pelage.z) * smoothstep(0.31, 0.47, pelage.y);
	VERTEX.x += queue * sin(t * (espece == 2 ? 11.0 : 4.7)) * (espece == 2 ? 0.17 : 0.042);
	laine = espece == 0 ? smoothstep(0.16, 0.36, COLOR.r) : 0.0;
	teinte = COLOR.rgb * INSTANCE_CUSTOM.yzw;
}

void fragment() {
	vec3 n = NORMAL;
	vec3 ton = teinte;
	if (-VERTEX.z < 24.0) {
		// Fibres solidaires du corps, même sur la nuque pendant le mouvement.
		vec2 uv = vec2(pelage.z + 0.48 * pelage.x, pelage.y - 0.61 * pelage.x);
		vec3 meche = texture(carte_bruit, uv * vec2(0.48, 0.74)).rgb - 0.5;
		vec3 boucle = texture(carte_bruit, uv * 2.3 + meche.rg * 0.13).rgb - 0.5;
		float detail = 1.0 - smoothstep(9.0, 24.0, -VERTEX.z);
		ton *= 1.0 + (meche.r * 0.62 + boucle.b * 0.50) * detail * (0.24 + 0.76 * laine);
		n = normalize(n + mat3(VIEW_MATRIX) * (meche.gbr + boucle) * detail * (0.10 + 0.70 * laine));
	}
	NORMAL = n;
	float duvet = pow(1.0 - max(0.0, dot(n, VIEW)), 3.0) * laine;
	ALBEDO = ton * (1.0 + 0.23 * duvet);
	ROUGHNESS = 0.88;
	SPECULAR = 0.17;
	BACKLIGHT = ton * vec3(0.57, 0.44, 0.29) * duvet;
	AO = mix(0.37, 1.0, smoothstep(0.01, 0.37, pelage.y));
	AM_LUMIERE_CORPS(NORMAL, ROUGHNESS)
	vec3 dir = mat3(INV_VIEW_MATRIX) * (-VIEW);
	FOG = poussiere_doree(FOG, dir, length(VERTEX), CAMERA_POSITION_WORLD.xz + dir.xz * length(VERTEX));
}
