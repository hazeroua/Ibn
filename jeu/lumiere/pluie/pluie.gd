extends Node3D
## Une pluie par front du ciel de lumiere/temps. Sans simulation CPU de gouttes.
const CHUTE := preload("res://lumiere/pluie/chute.gdshader")
const GOUTTE := preload("res://lumiere/pluie/goutte.gdshader")
const AVERSE := preload("res://lumiere/pluie/averse.gdshader")
const NOMBRE := [760,1800,3250,3250]
const PAYS := 1536
var intensite := 0.
var mouille := 0.
var flaques := 0.
var gouttes: GPUParticles3D
var air: MeshInstance3D
var courant := ShaderMaterial.new()
var rideau := ShaderMaterial.new()
var eau := ShaderMaterial.new()
var meteo: RefCounted
var carte: Image
var dehors: Image
var grille: Vector4
var echelle: Vector2
var _attente := 0.
var _lumiere: Lumiere
var _normal: Jour
var _couvert := preload("res://lumiere/pluie/couvert.gd").new()
var _reste := 0.
var _passe := false


func installer(ciel: Node, lieu: String) -> void:
	_lumiere = ciel as Lumiere
	meteo = ciel.get(&"_meteo")
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(lieu))
	var centre := Monde.LIEUX[StringName(d.cle)]
	var flux := Marshalls.base64_to_raw(d.carte)
	var valeurs := flux.decompress(int(d.large*d.haut),FileAccess.COMPRESSION_DEFLATE)
	carte = Image.create_from_data(d.large,d.haut,false,Image.FORMAT_R8,valeurs)
	grille = Vector4(centre.x,centre.y,1./(d.large*d.pas),1./(d.haut*d.pas))
	echelle = Vector2(d.sol,.5/Monde.DEMI_MONDE)
	dehors = Image.create(PAYS,PAYS,false,Image.FORMAT_R8)
	_exterieur(ciel.get_node_or_null(^"../Terre"),ciel.get_node_or_null(^"../Foule"))
	_marche(ciel.get_node_or_null(^"../Ville"),d.pas)
	var toits := ImageTexture.create_from_image(carte)
	var pays := ImageTexture.create_from_image(dehors)
	courant.shader = CHUTE
	rideau.shader = AVERSE
	eau.shader = GOUTTE
	for m: ShaderMaterial in [rideau,eau,courant]:
		m.set_shader_parameter(&"av_toits",toits)
		m.set_shader_parameter(&"av_pays",pays)
		m.set_shader_parameter(&"av_lieu",grille)
		m.set_shader_parameter(&"av_echelle",echelle)
	var nappe: Texture2D
	if ciel.has_node(^"../Ville") and Ambiance.prete():
		nappe = Ambiance.matiere(&"rue").get_shader_parameter(&"nappe")
	rideau.set_shader_parameter(&"flaques_av",nappe if nappe else toits)
	# Les deux niveaux d'eau de chaque bassin sont portés par le maillage de Ville.
	var eaux := PackedVector4Array()
	var ville := ciel.get_node_or_null(^"../Ville")
	if ville:
		for n in ville.find_children("Bassin*","Node3D",false,false):
			for forme: MeshInstance3D in n.find_children("*","MeshInstance3D",false,false):
				var materiau := forme.material_override as ShaderMaterial
				if not materiau or materiau.shader.resource_path!="res://ville/bassin.gdshader":
					continue
				var taille: Vector4 = materiau.get_shader_parameter(&"bassin")
				var carre: bool = materiau.get_shader_parameter(&"carre")
				var p := forme.global_position
				var boite := forme.get_aabb()
				eaux.append(Vector4(p.x,p.y+boite.position.y,p.z,-taille.x if carre else taille.x))
				eaux.append(Vector4(p.x,p.y+boite.end.y,p.z,taille.y*.89))
	rideau.set_shader_parameter(&"nb_bassins",mini(12,eaux.size()))
	eaux.resize(12)
	rideau.set_shader_parameter(&"eaux_av",eaux)
	rideau.render_priority = 6
	eau.render_priority = 7
	var ecran := QuadMesh.new()
	ecran.size = Vector2(2,2)
	ecran.material = rideau
	air = MeshInstance3D.new()
	air.mesh = ecran
	air.extra_cull_margin = 64.
	air.ignore_occlusion_culling = true
	air.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(air)
	var filet := QuadMesh.new()
	filet.material = eau
	gouttes = GPUParticles3D.new()
	gouttes.process_material = courant
	gouttes.draw_pass_1 = filet
	gouttes.explosiveness = 1.
	gouttes.lifetime = 45.
	gouttes.fixed_fps = 0
	gouttes.local_coords = false
	gouttes.emitting = false
	gouttes.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	gouttes.visibility_aabb = AABB(Vector3(-13,-6,-13),Vector3(26,18,26))
	add_child(gouttes)
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	process_priority = 120
	Reglages.change.connect(_regler)
	_regler()
	hide()


func _regler() -> void:
	gouttes.amount = NOMBRE[Reglages.qualite]
	_attente = 0.


func _couvrir(boite: AABB) -> void:
	var p := Vector2(boite.position.x,boite.position.z)
	var fin := Vector2(boite.end.x,boite.end.z)
	var a := (p*echelle.y+Vector2.ONE*.5)*PAYS
	var b := (fin*echelle.y+Vector2.ONE*.5)*PAYS
	dehors.fill_rect(Rect2i(Vector2i(a.floor()),Vector2i(b.ceil()-a.floor())),Color.WHITE)


# Les étals natifs ne sont pas dans l'export. Balayer les pans dans leur
# repère local, puis reporter chaque case sur la carte des toits à l'installation.
func _marche(ville: Node, pas: float) -> void:
	if not ville:
		return
	var taille := carte.get_size()
	for corps in get_tree().get_nodes_in_group(&"petit_etal"):
		if not ville.is_ancestor_of(corps):
			continue
		for enfant in corps.get_children():
			var tente := enfant as MeshInstance3D
			if not tente:
				continue
			var pan := tente.get_aabb()
			if pan.end.y<2.:
				continue
			var inverse := tente.global_transform.affine_inverse()
			var boite := tente.global_transform*pan
			var milieu := Vector2(grille.x,grille.y)
			var debut := Vector2(boite.position.x,boite.position.z)-milieu
			var fin := Vector2(boite.end.x,boite.end.z)-milieu
			var a := Vector2i((debut/pas).floor())+taille/2-Vector2i.ONE
			var b := Vector2i((fin/pas).ceil())+taille/2+Vector2i.ONE
			var niveau := clampf(ceilf((boite.end.y-echelle.x)*8.)/255.,0.,1.)
			var bord := pan.grow(pas*.75)
			for z in range(maxi(a.y,0),mini(b.y,taille.y)):
				for x in range(maxi(a.x,0),mini(b.x,taille.x)):
					var p := milieu+(Vector2(x,z)+Vector2(.5,.5)-Vector2(taille)*.5)*pas
					var q := inverse*Vector3(p.x,boite.get_center().y,p.y)
					if bord.has_point(q) and niveau>carte.get_pixel(x,z).r:
						carte.set_pixel(x,z,Color(niveau,0.,0.))


func _exterieur(terre: Node, foule: Node) -> void:
	# Masque plus grossier et conservateur des lieux hors les murs.
	if terre:
		for n in terre.find_children("*","CollisionShape3D",true,false):
			var c := n as CollisionShape3D
			if c.shape is BoxShape3D and c.get_parent().collision_layer==Monde.COUCHE_DECOR:
				var taille := (c.shape as BoxShape3D).size
				if taille.y>.7 or minf(taille.x,taille.z)>1.:
					_couvrir(c.global_transform*AABB(-taille*.5,taille))
		var tentes := terre.get_node_or_null(^"Estive/Nomades/Toiles") as MeshInstance3D
		if tentes:
			_couvrir(tentes.global_transform*tentes.get_aabb())
	if foule:
		for n in foule.find_children("*","StaticBody3D",true,false):
			if n.has_method(&"_toile"):
				for enfant in n.get_children():
					if enfant is MeshInstance3D:
						_couvrir(enfant.global_transform*enfant.get_aabb())


func _process(dt: float) -> void:
	if not meteo:
		return
	_attente -= dt
	if _attente<=0.:
		_avancer(.1-_attente)
		_attente = .1
	if _normal:
		# Après la mesure de l'œil, sans cumul entre les images.
		_lumiere._air.tonemap_exposure = _lumiere.pose*(1.-.08*_couvert.voile)
		var front: Vector4 = meteo.get(&"air")
		var couche := lerpf(front.x,.78,_couvert.voile)
		RenderingServer.global_shader_parameter_set(&"ciel_voile",couche)
		RenderingServer.global_shader_parameter_set(&"ciel_reglage",
				Vector4(front.y,_couvert.etoiles,couche,_couvert.force))
	if visible:
		var cam := get_viewport().get_camera_3d()
		if cam:
			global_position = cam.global_position
			courant.set_shader_parameter(&"oeil_pluie",global_position)


func _avancer(dt: float) -> void:
	# Les durées de vivant/meteo.js sont en secondes de jeu réel.
	var front: Vector4 = meteo.get(&"air")
	# Une seule averse par front, même si deux tranches se suivent.
	if front.w<.35:
		_passe = false
		_reste = 0.
	if front.w>=.8 and not _passe:
		_reste = 62.
		_passe = true
	var cible := smoothstep(.45,.84,front.w)*smoothstep(0.,9.,_reste)
	_reste = maxf(0.,_reste-dt)
	if cible==0. and intensite==0. and mouille==0. and flaques==0.:
		return
	intensite = lerpf(intensite,cible,1.-exp(-dt/(4. if cible>intensite else 5.)))
	if cible==0. and intensite<.004:
		intensite = 0.
	_eclairer(smoothstep(.002,.38,intensite))
	var tombe := intensite>.38
	if tombe:
		mouille = lerpf(mouille,minf(1.,.55+intensite),1.-exp(-dt*(.02+.16*intensite)))
		var taux := intensite/16.*(1. if intensite*1.1>flaques else .1)
		flaques = lerpf(flaques,minf(1.,intensite*1.1),1.-exp(-dt*taux))
	else:
		var sec := .55+.45*maxf(0.,Heure.direction_soleil().y)
		mouille *= exp(-dt*sec/64.)
		flaques *= exp(-dt*sec/76.)
		if mouille<.004: mouille = 0.
		if flaques<.004: flaques = 0.
	visible = tombe or mouille>0. or flaques>0.
	gouttes.visible = tombe
	if gouttes.emitting!=tombe:
		gouttes.emitting = tombe
		if tombe:
			gouttes.restart()
	courant.set_shader_parameter(&"debit",smoothstep(.38,.96,intensite))
	rideau.set_shader_parameter(&"etat_av",Vector4(intensite,mouille,flaques,Reglages.qualite))


func _eclairer(voile: float) -> void:
	if not _lumiere or _couvert.voile==voile:
		return
	_couvert.voile = voile
	if voile>0.:
		if not _normal:
			_normal = _lumiere.jour
			_lumiere.jour = _couvert
	elif _normal:
		_lumiere.jour = _normal
		_normal = null
		_lumiere._air.tonemap_exposure = _lumiere.pose
	_lumiere.jour.calculer(Heure.heure)
	_lumiere._poser_couleurs(Heure.heure)


func _exit_tree() -> void:
	if _normal and is_instance_valid(_lumiere) and _lumiere.is_inside_tree():
		_eclairer(0.)
