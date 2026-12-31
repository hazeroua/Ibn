extends MultiMeshInstance3D
## Un lot fixe pour les voiles, les mottes, les brins et l'eau. Le nuanceur les anime.

const CAPACITE := 48
const CAPACITE_BASSE := 24
const VOILE := 0
const MOTTE := 1
const BRIN := 2
const GOUTTE := 3
# Codes de la carte des cultures, partagés avec le sol.
const BLE := 1
const LABOUR := 2
const OLIVIERS := 5
const BORDS := Vector3(15.0, 8.0, 15.0)
const CLARTE_VOILE := 1.48
const CLARTE_OMBRE := 1.28

## Le pilote sans rendu ne conserve pas les données des MultiMesh.
var observer := Callable()
var _temps := 0.0
var _fin := 0.0
var _suivant := 0
var _portee := 28.0
var _detail := true
var _matiere := ShaderMaterial.new()
var _hasard := RandomNumberGenerator.new()
var _mesures: Array[Array] = []


func _ready() -> void:
	top_level = true
	global_transform = Transform3D.IDENTITY
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_matiere.shader = preload("res://cheval/projections.gdshader")
	var plan := QuadMesh.new()
	plan.material = _matiere
	var lot := MultiMesh.new()
	lot.transform_format = MultiMesh.TRANSFORM_3D
	lot.use_colors = true
	lot.use_custom_data = true
	lot.mesh = plan
	lot.instance_count = CAPACITE
	lot.custom_aabb = AABB(-BORDS, BORDS * 2.0)
	multimesh = lot
	_matiere.set_shader_parameter(&"clarte_voile_projection", CLARTE_VOILE)
	_matiere.set_shader_parameter(&"clarte_ombre_projection", CLARTE_OMBRE)
	_regler()
	Reglages.change.connect(_regler)
	visible = false
	set_process(false)
	if DisplayServer.get_name() == "headless" and OS.get_cmdline_user_args().has("--essai-projections"):
		_essai_projections.call_deferred()


func _regler() -> void:
	_detail = Reglages.qualite >= 2
	_portee = 28.0 if _detail else 18.0
	multimesh.visible_instance_count = CAPACITE if _detail else CAPACITE_BASSE
	_suivant %= multimesh.visible_instance_count
	_matiere.set_shader_parameter(&"portee_projection", _portee)
	_matiere.set_shader_parameter(&"detail_projection", _detail)


func _process(delta: float) -> void:
	_temps += delta
	_matiere.set_shader_parameter(&"temps_projection", _temps)
	if _temps >= _fin:
		visible = false
		set_process(false)


func jeter(p: Vector3, dos: Basis, vitesse: float, gauche: bool, sol: StringName) -> void:
	if (vitesse <= 1.35 and sol != &"eau") or not _a_portee(p):
		return
	var force := smoothstep(2.6, 11.0, vitesse)
	var galop := smoothstep(4.8, 6.8, vitesse)
	if sol == &"eau":
		for i in (5 if _detail else 3):
			var axe := dos * Vector3(_hasard.randf_range(-1.0, 1.0), 0.0, _hasard.randf_range(0.55, 2.1))
			_deposer(p, Vector3.UP, axe * lerpf(0.5, 1.1, force), _hasard.randf_range(0.9, 3.2) * lerpf(0.55, 1.0, force),
					Color(0.39, 0.51, 0.58, 0.72), _hasard.randf_range(0.021, 0.048), GOUTTE)
	else:
		var poussiere := 0.32 * smoothstep(1.35, 4.0, vitesse) + 0.68 * galop
		_sol_leve(p, dos, sol, poussiere, galop, -1.0 if gauche else 1.0, vitesse)
	_activer(p)


## Un sabot gratte le sol à l'arrêt.
func souffler(p: Vector3, dos: Basis, sol: StringName, force := 0.46) -> void:
	if sol == &"eau" or not _a_portee(p):
		return
	_sol_leve(p, dos, sol, force * 0.58, 0.0, 0.0)
	_activer(p)


func _sol_leve(p: Vector3, dos: Basis, sol: StringName, force: float, galop: float, cote: float, vitesse := 0.0) -> void:
	var terrain := _relief(p) if sol != &"pierre" else null
	if terrain:
		var niveau := terrain.hauteur(p.x, p.z)
		if absf(p.y - niveau) < 0.45:
			p.y = niveau
		else:
			terrain = null
	var milieu := Color(0.0, 0.0, 0.0, 0.0)
	var sol_carte := Color(1.0, 0.0, 0.0, 0.0)
	var normale := Vector3.UP
	if terrain:
		if terrain.milieux:
			milieu = _lire_carte(terrain.milieux, p, DonneesRelief.PAS * 2.0)
		if terrain.sols:
			sol_carte = _lire_carte(terrain.sols, p, DonneesRelief.PAS)
		const ECART := 0.65
		var dx := terrain.hauteur(p.x + ECART, p.z) - terrain.hauteur(p.x - ECART, p.z)
		var dz := terrain.hauteur(p.x, p.z + ECART) - terrain.hauteur(p.x, p.z - ECART)
		normale = Vector3(-dx, ECART * 2.0, -dz).normalized()
	var piste := 1.0 - smoothstep(-0.9, 1.3, sol_carte.r * 17.0 - 4.0)
	var culture := int(roundf(sol_carte.b * 255.0)) >> 5
	var champ := smoothstep(1.15, 2.55, sol_carte.g * 17.0 - 4.0)
	var herbe := smoothstep(0.52, 0.84, milieu.b) * (1.0 - piste) * (1.0 - 0.85 * milieu.r)
	if sol == &"herbe":
		herbe = 1.0
	var chaume := culture == BLE and champ > 0.5
	var sable := smoothstep(0.35, 0.65, milieu.r)
	var ton := Color(0.30, 0.222, 0.145).lerp(Color(0.45, 0.34, 0.22), sable)
	ton = ton.lerp(Color(0.262, 0.228, 0.178), milieu.g * 0.7)
	if culture == LABOUR or culture == OLIVIERS:
		ton = ton.lerp(Color(0.19, 0.124, 0.081), champ * 0.75)
	ton = ton.lerp(Color(0.33, 0.247, 0.16).lerp(Color(0.45, 0.34, 0.22), sable), piste)
	ton = ton.lerp(Color(0.61, 0.57, 0.50), sol_carte.a) * (1.0 - 0.34 * milieu.a)
	# La carte d'herbe couvre aussi les chaumes et l'herbe sèche : l'eau seule lie la poussière.
	var pouss := force * (1.0 - herbe * lerpf(0.31, 0.75, milieu.a)) * (1.0 - 0.85 * milieu.a)
	if sol == &"pierre":
		pouss *= 0.34
		ton = Color(0.32, 0.27, 0.21)
	if pouss > 0.003:
		var voiles := 1 + int(_detail and galop > 0.6)
		var gris := _clarte(ton)
		var ton_voile := ton.lerp(Color(gris, gris, gris), 0.38)
		for i in voiles:
			var axe := dos * Vector3(cote * 0.30 + _hasard.randf_range(-0.45, 0.45), 0.0, _hasard.randf_range(0.65, 1.35))
			var taille := lerpf(0.85, 1.68, galop) * _hasard.randf_range(0.91, 1.10)
			var vie := clampf(5.70 / (vitesse + 1.0), 0.36, 0.88) * _hasard.randf_range(0.92, 1.08)
			var opacite := pouss * ((0.29 if voiles == 2 else 0.45) if galop > 0.6 else 0.43)
			_deposer(p, normale, axe, 0.0, Color(ton_voile, opacite), taille, VOILE, i * 0.022, vie)
	if sol == &"pierre" or force < 0.20:
		return
	var brins := chaume or herbe > 0.65
	var total := 1 + int(_detail and galop > 0.6)
	var paille := Color(0.39, 0.29, 0.128).lerp(Color(0.19, 0.24, 0.082), milieu.b * 0.73)
	for i in total:
		var axe := dos * Vector3(cote * 0.23 + _hasard.randf_range(-0.85, 0.85), 0.0, _hasard.randf_range(0.5, 2.7))
		var motte := not brins or (galop > 0.6 and (i == 1 or cote < 0.0))
		var haut := _hasard.randf_range(1.9, 3.35) * lerpf(0.75, 1.0, force)
		var taille := _hasard.randf_range(0.039, 0.068) if motte else _hasard.randf_range(0.044, 0.081)
		var eclat := Color(ton * _hasard.randf_range(0.50, 0.69), 0.96) if motte else Color(paille, 0.86)
		_deposer(p, normale, axe, haut, eclat, taille, MOTTE if motte else BRIN, i * 0.021)


func _deposer(p: Vector3, normale: Vector3, axe: Vector3, levee: float, ton: Color, taille: float, genre: int, retard := 0.0, vie_voile := 1.0) -> void:
	var course := axe.slide(normale)
	var direction := course.normalized()
	var graine := _hasard.randf()
	var depart := _temps + retard
	var vie := vie_voile if genre == VOILE else _duree_eclat(genre, levee)
	# Les longueurs des axes portent la levée et la durée, sans attribut supplémentaire.
	var repere := Transform3D(Basis(normale.cross(direction) * (1.0 + levee), normale, direction * vie), p)
	var donnees := Color(depart, taille, float(genre) + graine * 0.99, course.length())
	if observer.is_valid():
		var envol := 0.32 if genre == VOILE else levee
		observer.call(p, course + normale * envol, ton, depart, taille if genre != MOTTE else -taille, genre == VOILE)
	if not _mesures.is_empty():
		_mesures[_suivant] = [repere, donnees, ton]
	multimesh.set_instance_transform(_suivant, repere)
	multimesh.set_instance_color(_suivant, ton)
	multimesh.set_instance_custom_data(_suivant, donnees)
	_suivant = (_suivant + 1) % multimesh.visible_instance_count
	_fin = maxf(_fin, depart + vie)


static func _duree_eclat(genre: int, levee: float) -> float:
	if genre == BRIN:
		return 0.96
	return levee / (7.4 if genre == GOUTTE else 5.2) + 0.12


func _activer(p: Vector3) -> void:
	if _fin <= _temps:
		return
	# Englobe une course complète des projections et le déplacement du cheval entre les appuis.
	multimesh.custom_aabb = AABB(p - BORDS, BORDS * 2.0)
	visible = true
	set_process(true)


func _a_portee(p: Vector3) -> bool:
	return not is_instance_valid(Monde.camera) or p.distance_squared_to(Monde.camera.global_position) < _portee * _portee


static func _relief(p: Vector3) -> DonneesRelief:
	var relief := Monde.hauteur_terrain.get_object() as DonneesRelief if Monde.hauteur_terrain.is_valid() else null
	if relief and maxf(absf(p.x), absf(p.z)) <= DonneesRelief.DEMI:
		return relief
	return null


static func _lire_carte(carte: Image, p: Vector3, pas: float) -> Color:
	var x := clampi(roundi((p.x + DonneesRelief.DEMI) / pas), 0, carte.get_width() - 1)
	var z := clampi(roundi((p.z + DonneesRelief.DEMI) / pas), 0, carte.get_height() - 1)
	return carte.get_pixel(x, z)


static func _clarte(ton: Color) -> float:
	return ton.r * 0.2126 + ton.g * 0.7152 + ton.b * 0.0722


# Essai CPU : vue à 6 m, 1080p, angle vertical de 60°, terre sèche plane et air calme.
# Un rayon par bloc de 8 × 8 pixels. Il intersecte les cartes et le sol, puis compose leurs alphas.
# Le cheval et l'herbe en premier plan ne sont pas inclus dans cette mesure de l'effet seul.
const GRILLE := Vector2i(240, 135)
const FOCALE := 116.91343


func _essai_projections() -> void:
	set_process(false)
	_mesures.resize(CAPACITE)
	var camera_jeu := Monde.camera
	Monde.camera = null
	var terrain_jeu := Monde.hauteur_terrain
	Monde.hauteur_terrain = Callable()
	var verdict := true
	for detail: bool in [true, false]:
		_detail = detail
		_portee = 28.0 if detail else 18.0
		multimesh.visible_instance_count = CAPACITE if detail else CAPACITE_BASSE
		for vitesse: float in [1.7, 4.0, 9.0, 12.0]:
			_hasard.seed = 1347
			_mesures.fill([])
			_temps = 0.0
			_fin = 0.0
			_suivant = 0
			var battues := PackedFloat32Array()
			for membre in 4:
				battues.append(AlluresCheval.instant(vitesse, membre))
			var periode := 1.0 / AlluresCheval.cadence(vitesse)
			var dos := Vector4.ZERO
			var profil := Vector4.ZERO
			var nombre_mottes := 0
			var duree_cpu := 0
			for cycle in 5:
				for phase in 24:
					_temps = periode * (cycle + phase / 24.0)
					for membre in 4:
						if phase != floori(fposmod(battues[membre], 1.0) * 24.0):
							continue
						var appui := Vector3(-0.19 if membre % 2 == 0 else 0.19, 0.0, -vitesse * _temps + (-0.68 if membre < 2 else 0.73))
						var debut := Time.get_ticks_usec()
						jeter(appui, Basis.IDENTITY, vitesse, membre % 2 == 0, &"terre")
						duree_cpu += Time.get_ticks_usec() - debut
					if cycle == 4 and phase % 4 == 2:
						var origine := Vector3.BACK * (-vitesse * _temps)
						dos += _essai_vue(origine, Vector3.BACK)
						profil += _essai_vue(origine, Vector3.RIGHT)
			for echantillon in _mesures:
				if not echantillon.is_empty():
					var donnees: Color = echantillon[1]
					if int(donnees.b) == MOTTE and donnees.r >= 4.0 * periode:
						nombre_mottes += 1
			dos /= 6.0
			profil /= 6.0
			# Pondération diffuse de référence : 80 % soleil, 20 % ciel en terrain ouvert.
			var ecart_soleil := 100.0 * (lerpf(CLARTE_OMBRE, CLARTE_VOILE, 0.8) - 1.0)
			var ecart_ombre := 100.0 * (CLARTE_OMBRE - 1.0)
			print("%s %.1f m/s, dos/profil : alpha %.3f/%.3f, surface %.0f/%.0f px², longueur %.2f/%.2f m, hauteur %.2f/%.2f m, contraste soleil +%.1f/+%.1f %%, ombre +%.1f/+%.1f %%, %d mottes/foulée" % [
				"Haute" if detail else "Basse", vitesse, dos.x, profil.x, dos.y, profil.y, dos.z, profil.z, dos.w, profil.w,
				dos.x * ecart_soleil, profil.x * ecart_soleil, dos.x * ecart_ombre, profil.x * ecart_ombre, nombre_mottes])
			print("  Émission CPU sans rendu : %.1f µs/appui (20 appuis)." % (duree_cpu / 20.0))
			if vitesse >= 9.0:
				verdict = verdict and dos.x >= 0.35 and dos.x <= 0.55 and profil.x >= 0.35 and profil.x <= 0.55
				verdict = verdict and profil.z >= 4.0 and profil.z <= 6.0 and profil.w >= 0.43 and profil.w <= 0.68
				verdict = verdict and profil.x * ecart_soleil >= 15.0 and dos.x * ecart_soleil <= 25.0 and nombre_mottes >= 4
			elif vitesse == 4.0:
				verdict = verdict and profil.x >= 0.10 and profil.x <= 0.19
			else:
				verdict = verdict and profil.x <= 0.03
	Monde.camera = camera_jeu
	Monde.hauteur_terrain = terrain_jeu
	print("VERDICT projections : ", "OK" if verdict else "hors cible")
	get_tree().quit(0 if verdict else 1)


func _essai_vue(origine: Vector3, direction_vue: Vector3) -> Vector4:
	var oeil := origine + direction_vue * 6.0 + Vector3.UP * 1.65
	var regard := (origine + Vector3.UP * 0.86 - oeil).normalized()
	var droite := regard.cross(Vector3.UP).normalized()
	var haut := droite.cross(regard)
	var transparence := PackedFloat32Array()
	var proche := PackedByteArray()
	transparence.resize(GRILLE.x * GRILLE.y)
	transparence.fill(1.0)
	proche.resize(transparence.size())
	var longueur := 0.0
	var sommet := 0.0
	for echantillon in _mesures:
		if echantillon.is_empty():
			continue
		var donnees: Color = echantillon[1]
		if int(donnees.b) != VOILE:
			continue
		var repere: Transform3D = echantillon[0]
		var ton: Color = echantillon[2]
		var age := _temps - donnees.r
		var vie := repere.basis.z.length()
		if age <= 0.0 or age >= vie:
			continue
		var u := age / vie
		var ouverture := sqrt(u)
		var hauteur := donnees.g * (0.24 + 0.23 * ouverture) * (1.0 - 0.25 * u)
		var axe := repere.basis.z / vie
		var centre := repere.origin + axe * (donnees.a * age / (1.0 + 1.5 * age))
		centre.y += 0.066 + 0.40 * hauteur + 0.10 * sin(PI * u)
		var cote := Vector3.UP.cross(oeil - centre).normalized()
		var large := donnees.g * (0.65 + 0.78 * ouverture) * (0.76 + 0.36 * absf(axe.dot(cote)))
		var depart := oeil.distance_to(repere.origin)
		var alpha := ton.a * smoothstep(0.0, 0.065, u) * (1.0 - smoothstep(0.24, 1.0, u))
		alpha *= smoothstep(0.55, 1.07, oeil.distance_to(centre)) * (1.0 - smoothstep(_portee * 0.66, _portee, depart))
		var normale := cote.cross(Vector3.UP)
		var plan := normale.dot(centre - oeil)
		var graine := fposmod(donnees.b, 1.0) / 0.99
		var coin_min := Vector2(GRILLE)
		var coin_max := Vector2.ZERO
		for coin in 4:
			var v := centre - oeil + cote * large * (0.5 if coin & 1 else -0.5)
			v.y += hauteur * (0.5 if coin & 2 else -0.5)
			var xy := Vector2(GRILLE) * 0.5 + Vector2(v.dot(droite), -v.dot(haut)) * (FOCALE / maxf(0.05, v.dot(regard)))
			coin_min = coin_min.min(xy)
			coin_max = coin_max.max(xy)
		for y in range(maxi(0, floori(coin_min.y)), mini(GRILLE.y, ceili(coin_max.y))):
			for x in range(maxi(0, floori(coin_min.x)), mini(GRILLE.x, ceili(coin_max.x))):
				var rayon := regard + (droite * (x + 0.5 - GRILLE.x * 0.5) + haut * (GRILLE.y * 0.5 - y - 0.5)) / FOCALE
				var profondeur := plan / normale.dot(rayon)
				if profondeur <= 0.05:
					continue
				var p := oeil + rayon * profondeur
				if p.y <= 0.018:
					continue
				var uv := Vector2((p - centre).dot(cote) / large, -(p.y - centre.y) / hauteur) * 2.0
				if absf(uv.x) >= 1.0 or absf(uv.y) >= 1.0:
					continue
				var a := alpha * _essai_masque(uv, u, graine, p.y)
				if a < 0.003:
					continue
				var index := y * GRILLE.x + x
				transparence[index] *= 1.0 - a
				var sillon := p.z - origine.z
				if a >= 0.045:
					longueur = maxf(longueur, sillon)
					sommet = maxf(sommet, p.y)
					if sillon >= 0.0 and sillon < 2.4:
						proche[index] = 1
	var surface := 0
	var alphas := PackedFloat32Array()
	for i in transparence.size():
		if transparence[i] <= 0.95:
			surface += 64
		if proche[i]:
			alphas.append(1.0 - transparence[i])
	alphas.sort()
	return Vector4(0.0 if alphas.is_empty() else alphas[floori(0.93 * (alphas.size() - 1))], surface, longueur, sommet)


func _essai_masque(p: Vector2, u: float, graine: float, garde: float) -> float:
	var q := Vector2(p.x * 2.3 - p.y * 0.48 + graine * 31.7, p.y * 1.52 + u * 0.95 - graine * 57.4)
	var grain := _essai_grain(q)
	var trame := lerpf(grain, _essai_grain(q * Vector2(2.07, 2.95) + Vector2(4.6, -u * 1.8)), 0.33) if _detail else grain
	var hauteur := p.y + 0.13 - 0.28 * p.x + 0.31 * (grain - 0.5)
	var enveloppe := 1.0 - 0.82 * p.x * p.x - hauteur * hauteur
	var chair := enveloppe * 1.02 + (trame - 0.50) * 1.33 - 0.12 - 0.31 * u
	return (1.0 - exp(-2.8 * maxf(0.0, chair))) * (1.0 - smoothstep(0.57, 1.0, absf(p.x))) \
			* (1.0 - smoothstep(0.56, 1.0, absf(p.y))) * smoothstep(0.016, 0.072, garde)


static func _essai_grain(p: Vector2) -> float:
	var cellule := p.floor()
	var f := p - cellule
	f = f * f * (Vector2.ONE * 3.0 - 2.0 * f)
	return lerpf(lerpf(_essai_hache(cellule), _essai_hache(cellule + Vector2.RIGHT), f.x),
			lerpf(_essai_hache(cellule + Vector2.DOWN), _essai_hache(cellule + Vector2.ONE), f.x), f.y)


static func _essai_hache(p: Vector2) -> float:
	var q := Vector3(p.x, p.y, p.x) * 0.1031
	q -= q.floor()
	q += Vector3.ONE * q.dot(Vector3(q.y, q.z, q.x) + Vector3.ONE * 33.33)
	return fposmod((q.x + q.y) * q.z, 1.0)
