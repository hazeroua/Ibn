extends Node3D
## Tout ce qui est hors les murs. Donne `Monde.hauteur_terrain` dès `_ready`, sur les triangles mêmes de la collision.

const DONNEES := "res://terre/donnees/"
const Nappes := preload("res://terre/nappes.gd")
const Estive := preload("res://terre/estive.gd")
const LIMITE := 1940.0
const RALENTIR := 1860.0

var relief: DonneesRelief
var _matieres: Array[ShaderMaterial] = []
var _objets: Array[GeometryInstance3D] = []
const Plan := preload("res://ville/outils/plan_tunis.gd")
var _tuiles: TuilesSol
var _proche: ReliefProche
var _semis: SemisTerre
var _pres: Array[Nappes] = []
var _tapis: Array[TapisTerre] = []
var _estive: Estive
const VieVillage := preload("res://terre/vie_village.gd")
var _village: VieVillage
var _tiges: Array[ShaderMaterial] = []


func _ready() -> void:
	# Après la caméra (100) : un demi-tour brusque ne doit pas laisser une image trouée.
	process_priority = 110
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	# Avant le héros et sa monture : le bord du monde les freine au lieu de les arrêter net.
	process_physics_priority = -20
	relief = load(DONNEES + "relief.res") as DonneesRelief
	Monde.hauteur_terrain = relief.hauteur
	_poser_collision()
	_poser_bords()
	var cartes := _cartes()
	var sol := _matiere("res://terre/sol.gdshader", cartes)
	sol.set_shader_parameter(&"enceinte_sol",Plan.REMPART)
	_photos(sol)
	sol.set_shader_parameter(&"souches", TapisTerre.souches())
	sol.set_shader_parameter(&"debris", TapisTerre.brindilles())
	sol.set_shader_parameter(&"carte_mottes", _texture(load(DONNEES + "mottes.res") as Image))
	_tuiles = TuilesSol.new()
	_tuiles.relief = relief
	_tuiles.matiere = sol
	add_child(_tuiles)
	var fin := sol.duplicate() as ShaderMaterial
	fin.set_shader_parameter(&"relief_fin", true)
	_matieres.append(fin)
	var regler_sol := func() -> void:
		sol.set_shader_parameter(&"qualite_sol", Reglages.profil)
		fin.set_shader_parameter(&"qualite_sol", Reglages.profil)
	regler_sol.call()
	Reglages.change.connect(regler_sol)
	_proche = ReliefProche.new()
	_proche.matiere = fin
	add_child(_proche)
	_poser_eau(cartes)
	_poser_horizon(cartes)
	_poser_flore(cartes)
	_poser_lieux(cartes)
	_regler_objets()
	Reglages.change.connect(_regler_objets)
	_estive = Estive.new()
	_estive.name = "Estive"
	_estive.bruit = cartes[&"carte_bruit"]
	add_child(_estive)
	_village = VieVillage.new()
	add_child(_village)
	_village.installer(_estive)
	add_child((load(DONNEES + "navigation.scn") as PackedScene).instantiate())
	_suivre(Monde.DEPART, Vector3.LEFT)


func _process(_delta: float) -> void:
	var c := get_viewport().get_camera_3d()
	if c:
		_suivre(c.global_position, -c.global_basis.z)


var suivi_us := 0
var sol_us := 0


func _suivre(p: Vector3, avant: Vector3) -> void:
	var debut := Time.get_ticks_usec()
	var h := Monde.heros
	for m in _matieres:
		m.set_shader_parameter(&"oeil", p)
	_tuiles.suivre(p, avant)
	_proche.suivre(p)
	var entree := Time.get_ticks_usec()
	_semis.suivre(p, avant)
	suivi_us = Time.get_ticks_usec()-entree
	var cible := Vector4(h.global_position.x, h.global_position.y + 1.0, h.global_position.z, 1.0) if h else Vector4.ZERO
	for m in _semis.feuillages_proches:
		m.set_shader_parameter(&"cible", cible)
	for t in _tapis:
		t.suivre(p)
	for pre in _pres:
		pre.suivre(p, avant)
	sol_us = Time.get_ticks_usec()-debut-suivi_us
	var pas := Vector4(0, -999, 0, 0.72)
	var sabots := Vector4(0, -999, 0, 1.38)
	if is_instance_valid(h) and not is_instance_valid(h.get(&"monture")):
		var pied := h.global_position
		pas = Vector4(pied.x, pied.y, pied.z, 0.78)
	var cheval := Monde.barq
	if is_instance_valid(h) and is_instance_valid(h.get(&"monture")):
		cheval = h.get(&"monture") as CharacterBody3D
	if is_instance_valid(cheval):
		var pied := cheval.global_position
		sabots = Vector4(pied.x, pied.y, pied.z, 1.42)
	var visiteur := h.global_position if is_instance_valid(h) else Vector3(0,-500,0)
	_estive.suivre(p,visiteur)
	var distance_hameau := p.distance_to(_village.position)
	if distance_hameau<140.*Reglages.vision.portee:
		_village.suivre(p,visiteur)
	else:
		# La silhouette des bêtes garde sa trame au-delà de la zone d'animation.
		_village.visible = distance_hameau<_estive.fin_troupeau
		if _village._niveau!=2:
			_village._niveau = 2
			_village.troupeau.multimesh.mesh = _estive._catalogue.betes[2]
			_village.troupeau.cast_shadow = Estive.SANS
	_village.fumee.transparency = smoothstep(_estive.fin_troupeau*.7,_estive.fin_troupeau,distance_hameau)
	for m in _tiges:
		m.set_shader_parameter(&"pas", pas)
		m.set_shader_parameter(&"sabots", sabots)


func _poser_flore(cartes: Dictionary) -> void:
	var flore := load(DONNEES + "flore.res") as DonneesFlore
	_semis = SemisTerre.new()
	_semis.name = "Semis"
	_semis.flore = flore
	_semis.semis = load(DONNEES + "semis.res") as DonneesSemis
	add_child(_semis)
	_matieres.append_array(_semis.matieres)
	# Une seule paire de planches pour toutes les variantes du même nuanceur.
	cartes = cartes.duplicate()
	cartes[&"pailles"] = TapisTerre.pailles()
	cartes[&"chaumes"] = TapisTerre.chaumes()
	# Environ 70 tiges en volume et 80 pailles sur éventails par m²
	# avant éclaircies. Seuls les éventails se prolongent au loin.
	var tiges := TapisTerre.touffe(7, 1, 0.0048, 0.105, 17, 0.23)
	_tiges.append(_etendre(cartes, tiges, 3, 4.0, 7.5, 10.5))
	var rangs := _etendre(cartes, TapisTerre.eventails(), 5, 9.0, 23.0, 2.7)
	rangs.set_shader_parameter(&"taille", 0.75)
	_tiges.append(rangs)
	# 4 pieds × 10 brins en relief et 4 pieds × 96 brins découpés.
	# La planche la plus lointaine se tourne vers l'œil, sans doubler le remplissage.
	_tiges.append(_etendre(cartes, TapisTerre.graminees(), 4, 2.0, 6.4, 4.0))
	_tiges.append(_etendre(cartes, TapisTerre.eventails(), 6, 5.0, 17.0, 4.0))
	_tiges.append(_etendre(cartes, TapisTerre.eventails(true), 0, 14.0, 58.0, 0.65))
	_etendre(cartes, flore.formes[&"caillou_a"][0], 1, 7.0, 12.0, 0.70)
	_etendre(cartes, flore.formes[&"fleur_b"][0], 2, 8.0, 8.0, 0.03)
	_etendre(cartes, flore.formes[&"rosette_a"][0], 2, 8.0, 8.0, 0.03)


## Aqueduc, village, marabout... Chaque surface porte le nom de sa matière commune.
func _poser_lieux(cartes: Dictionary) -> void:
	var pierres := {}
	var lieux := (load(DONNEES + "lieux.scn") as PackedScene).instantiate()
	var profils := {}
	const LOIN := "res://principal/lointains.res"
	if ResourceLoader.exists(LOIN):
		var reserve := load(LOIN)
		if reserve.get_meta(&"lieux","")==FileAccess.get_sha256(lieux.scene_file_path):
			profils = reserve.get_meta(&"pays")
	for n in lieux.find_children("*", "GeometryInstance3D", true, false):
		if n.visibility_range_end>0.: _objets.append(n)
		var lot := n as MultiMeshInstance3D
		var chemin := lieux.get_path_to(n)
		if profils.has(chemin):
			if lot: lot.multimesh.mesh=profils[chemin]
			else: n.mesh=profils[chemin]
		var m: Mesh = lot.multimesh.mesh if lot else (n as MeshInstance3D).mesh
		for k in m.get_surface_count():
			var nom := StringName((m as ArrayMesh).surface_get_name(k))
			if nom == &"calcaire":
				var roche := ShaderMaterial.new()
				roche.shader = load("res://terre/calcaire.gdshader")
				roche.set_shader_parameter(&"mat_couleurs",Ambiance.couches("matieres_couleurs"))
				roche.set_shader_parameter(&"mat_reliefs",Ambiance.couches("matieres_reliefs"))
				m.surface_set_material(k,roche)
			elif nom == &"eau_cuve":
				var nappe := ShaderMaterial.new()
				nappe.shader = load("res://terre/eau_cuve.gdshader")
				m.surface_set_material(k,nappe)
			elif nom == &"marche":
				m.surface_set_material(k, Ambiance.matiere(nom))
			elif lot and (String(n.name).begins_with("Aqueduc") or String(n.name).begins_with("ArcadesLac")):
				var arche := nom == &"pierre_taillee" and ("Tablier" in String(n.name) or "Arcade" in String(n.name).trim_prefix("ArcadesLac"))
				var cle := String(nom) + ("_arc" if arche else "")
				if not pierres.has(cle):
					var pierre := ShaderMaterial.new()
					pierre.shader = load("res://terre/aqueduc.gdshader")
					pierre.set_shader_parameter(&"carte_bruit", cartes[&"carte_bruit"])
					pierre.set_shader_parameter(&"couche", 2.0 if nom == &"pierre" else 3.0)
					pierre.set_shader_parameter(&"arcade", arche)
					_photos(pierre)
					pierres[cle] = pierre
				m.surface_set_material(k, pierres[cle])
			else:
				m.surface_set_material(k, Matieres.creer(&"chaux_lisse" if nom == &"tuile" else nom, Color.WHITE, 1.0, lot != null))
	add_child(lieux)


func _regler_objets() -> void:
	for i in _objets:
		var b := i.get_aabb()
		var plein := Reglages.vision.limite(b.size.y)+b.size.length()*.5
		i.visibility_range_end = plein*Reglages.vision.BORD
		i.visibility_range_end_margin = i.visibility_range_end-plein
		i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		i.lod_bias = Reglages.vision.detail


## Les touffes groupées ont un décalage par pied dans UV2. Pour les petits
## lots unitaires le pied est l’origine, avec la même déclaration de sommets.
func _pied_unique(source: Mesh) -> Mesh:
	var copie := ArrayMesh.new()
	for i in source.get_surface_count():
		var a := source.surface_get_arrays(i)
		var pieds := PackedVector2Array()
		pieds.resize((a[Mesh.ARRAY_VERTEX] as PackedVector3Array).size())
		pieds.fill(Vector2.ZERO)
		a[Mesh.ARRAY_TEX_UV2] = pieds
		var lod := {}
		if a[Mesh.ARRAY_INDEX]!=null:
			var modele := ImporterMesh.new()
			modele.add_surface(Mesh.PRIMITIVE_TRIANGLES,a)
			modele.generate_lods(65.,65.,[])
			var total := modele.get_surface_lod_count(0)
			if total>0: lod[.006] = modele.get_surface_lod_indices(0,total-1)
		copie.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],lod)
		copie.surface_set_material(i, source.surface_get_material(i))
	return copie


func _etendre(cartes: Dictionary, maille: Mesh, sorte: int, carreau: float, rayon: float, densite: float) -> ShaderMaterial:
	var m := _matiere("res://terre/tapis.gdshader", cartes)
	m.set_shader_parameter(&"sorte", sorte)
	m.set_shader_parameter(&"enceinte_tapis",Plan.REMPART)
	m.set_shader_parameter(&"hauteur_tapis",maille.get_aabb().size.y)
	if sorte == 1:
		m.set_shader_parameter(&"halte", Monde.IFRIQIYA.lieu())
	m.set_shader_parameter(&"couleurs", load("res://terre/flore/couleurs.webp"))
	if sorte == 0 or sorte == 4 or sorte == 6:
		var pre := Nappes.new()
		pre.matiere = m
		pre.carreau = carreau
		pre.rayon = rayon
		pre.sorte = sorte
		add_child(pre)
		pre.preparer(maille, densite)
		_pres.append(pre)
		return m
	var t := TapisTerre.new()
	t.relief = relief
	t.matiere = m
	t.maille = _pied_unique(maille)
	t.carreau = carreau
	t.rayon = rayon
	t.densite = densite
	t.chaume = sorte == 3 or sorte == 5
	add_child(t)
	_tapis.append(t)
	return m


## Ce que la caméra du moment demande au module, pour l'essai : triangles et objets, sans les ombres.
func compter(vue: Callable) -> Dictionary[String, Vector2i]:
	var r: Dictionary[String, Vector2i] = {"relief": _tuiles.compter(vue), "relief_fin": _proche.compter(vue), "semis": _semis.compter(vue), "ombres": _semis.compter(vue, true), "tapis": Vector2i.ZERO}
	for t in _tapis:
		r["tapis"] += t.compter(vue)
	for pre in _pres:
		r["tapis"] += pre.compter()
	r["estive"] = _estive.compter(vue) + _village.compter(vue)
	r["lieux"] = Vector2i.ZERO
	for n in get_node(^"Lieux").find_children("*", "GeometryInstance3D", true, false):
		var g := n as GeometryInstance3D
		var boite := g.get_aabb()
		if not vue.call(boite) or (g.visibility_range_end > 0.0 and boite.get_center().distance_to(get_viewport().get_camera_3d().global_position) > g.visibility_range_end):
			continue
		var lot := g as MultiMeshInstance3D
		var m: Mesh = lot.multimesh.mesh if lot else (g as MeshInstance3D).mesh
		for k in m.get_surface_count():
			r["lieux"] += Vector2i((m as ArrayMesh).surface_get_array_index_len(k) / 3 * (lot.multimesh.instance_count if lot else 1), 1)
	return r


## Au bord du monde, on avance de moins en moins, puis plus du tout.
func _physics_process(_delta: float) -> void:
	var h := Monde.heros
	if h == null:
		return
	var p := h.global_position
	if maxf(absf(p.x), absf(p.z)) < RALENTIR:
		return
	var monture := h.get(&"monture") as CharacterBody3D
	var corps := monture if is_instance_valid(monture) else h
	var v := corps.velocity
	for axe in range(0, 3, 2):
		if absf(p[axe]) > RALENTIR and v[axe] * p[axe] > 0.0:
			v[axe] *= 1.0 - 0.5 * smoothstep(RALENTIR, LIMITE, absf(p[axe]))
	corps.velocity = v


func _matiere(chemin: String, cartes: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load(chemin)
	for nom: StringName in cartes:
		m.set_shader_parameter(nom, cartes[nom])
	_matieres.append(m)
	return m


func _cartes() -> Dictionary:
	var h := Image.create_from_data(DonneesRelief.COTE, DonneesRelief.COTE, false, Image.FORMAT_RF, relief.hauteurs.to_byte_array())
	return {
		&"carte_hauteurs": ImageTexture.create_from_image(h),
		&"carte_normales": _texture(relief.normales),
		&"carte_sols": _texture(relief.sols),
		&"carte_milieux": _texture(relief.milieux),
		&"carte_bruit": _texture(Ambiance.planches("bruit").images[0].duplicate() as Image),
	}


func _texture(i: Image) -> ImageTexture:
	if not i.has_mipmaps():
		i.generate_mipmaps()
	return ImageTexture.create_from_image(i)


func _poser_collision() -> void:
	var pas := DonneesRelief.PAS
	var forme := HeightMapShape3D.new()
	forme.map_width = DonneesRelief.COTE
	forme.map_depth = DonneesRelief.COTE
	# La forme a un pas de 1 m : Jolt accepte de l'agrandir à plat seulement (Godot Physics, non).
	forme.map_data = relief.hauteurs
	var corps := StaticBody3D.new()
	corps.name = "Relief"
	corps.collision_layer = Monde.COUCHE_DECOR
	corps.collision_mask = 0
	var c := CollisionShape3D.new()
	c.shape = forme
	c.scale = Vector3(pas, 1.0, pas)
	corps.add_child(c)
	add_child(corps)


## L'eau de plus de 60 cm et les quatre bords arrêtent les corps, jamais la caméra : couche des petits objets.
func _poser_bords() -> void:
	var corps := StaticBody3D.new()
	corps.name = "Bords"
	corps.collision_layer = Monde.COUCHE_OBJETS
	corps.collision_mask = 0
	var rive := CollisionShape3D.new()
	rive.shape = load(DONNEES + "rives.res") as Shape3D
	corps.add_child(rive)
	for k in 4:
		var boite := BoxShape3D.new()
		boite.size = Vector3(4100.0, 900.0, 40.0)
		var c := CollisionShape3D.new()
		c.shape = boite
		var a := k * PI / 2.0
		c.transform = Transform3D(Basis(Vector3.UP, a), Vector3(sin(a), 0.0, cos(a)) * (LIMITE + 20.0) + Vector3.UP * 300.0)
		corps.add_child(c)
	add_child(corps)


func _poser_eau(cartes: Dictionary) -> void:
	var mer := _matiere("res://terre/eau.gdshader", cartes)
	_nappe("Mer", mer, Vector3(1500.0, 0.0, -1500.0), Vector2(13000.0, 13000.0))
	var source := _matiere("res://terre/eau.gdshader", cartes)
	source.set_shader_parameter(&"houle", 0.0)
	source.set_shader_parameter(&"niveau", 13.45)
	source.set_shader_parameter(&"profond", Color("1d7f86"))
	_nappe("Source", source, Vector3(1180.0, 13.45, 1280.0), Vector2(46.0, 46.0))


## Planches originales de Three.js, déjà en mémoire pour les rues et les murs.
func _photos(m: ShaderMaterial) -> void:
	m.set_shader_parameter(&"mat_couleurs", Ambiance.couches("matieres_couleurs"))
	m.set_shader_parameter(&"mat_reliefs", Ambiance.couches("matieres_reliefs"))


func _poser_horizon(cartes: Dictionary) -> void:
	var m := ShaderMaterial.new()
	m.shader = load("res://terre/horizon.gdshader")
	m.set_shader_parameter(&"carte_bruit", cartes[&"carte_bruit"])
	_photos(m)
	var i := MeshInstance3D.new()
	i.name = "Horizon"
	i.mesh = load(DONNEES + "horizon.res") as Mesh
	i.material_override = m
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(i)


func _nappe(nom: String, m: Material, ou: Vector3, taille: Vector2) -> void:
	var plan := PlaneMesh.new()
	plan.size = taille
	plan.material = m
	var i := MeshInstance3D.new()
	i.name = nom
	i.mesh = plan
	i.position = ou
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(i)


