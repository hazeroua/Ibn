extends Node3D
## -- --partie=1 (toits, lac) ou -- --partie=2 (place, ruelle).
## Même scène principale, mêmes modules. On ne charge que le champ filmé.
const Principal := preload("res://principal/principal.tscn")
const Pluie := preload("res://lumiere/pluie/pluie.gd")
const Faune := preload("res://faune/faune.gd")
const Temps := preload("res://lumiere/temps.gd")
const TAILLE := Vector2i(1600,900)
const RECUL_TOITS := Vector3(5.65,-.95,6.45)

# Depuis le ciel, conserver les maillages et matériaux des toits, minarets
# et murs. Les milliers de lots du marché ne sont utiles qu'en partie 2.
class CadreVille extends "res://ville/ville.gd":
	var vues: Array[Vector3] = []

	func _ready() -> void:
		var silhouettes: Dictionary[MeshInstance3D,NodePath] = {}
		var lots := ["quartiers","mosquees","solides"] if vues.is_empty() else ["quartiers","solides","series","decors"]
		for nom: String in lots:
			var chemin := Ambiance.FABRIQUE+nom+".scn"
			if LIES.has(nom) and ResourceLoader.exists("res://ville/"+str(LIES[nom])+".scn"):
				chemin = "res://ville/"+str(LIES[nom])+".scn"
			if nom=="series" and ResourceLoader.exists("res://ville/series_liees.scn"):
				chemin = "res://ville/series_liees.scn"
			var morceau := (load(chemin) as PackedScene).instantiate()
			if nom=="series" or nom=="decors":
				_trier(morceau,nom=="series")
			add_child(morceau)
			if nom=="quartiers":
				_lier_silhouettes(morceau,silhouettes)
		if not vues.is_empty():
			add_child((load("res://ville/marche.scn") as PackedScene).instantiate())
			var etals := preload("res://ville/etals.scn").instantiate()
			add_child(etals)
			for table in etals.get_children():
				if table is StaticBody3D:
					table.add_to_group(&"petit_etal")
		Ambiance.habiller(self)
		if not vues.is_empty():
			var ressources := load("res://ville/reliefs.res") as Planches
			_poser_rues(ressources.images[0])
			for genre in [&"menu", &"rue"]:
				Ambiance.matiere(genre).set_shader_parameter(&"finesse",Reglages.qualite)
			preload("res://ville/fontaines.gd").new().poser(self)
		for niveau: MeshInstance3D in silhouettes:
			niveau.visibility_parent = silhouettes[niveau]

	# Laisser le nuanceur de la ville trier les instances. Les prises sont
	# fixes, on peut écarter les cases hors champ sans rapatrier les matrices.
	func _trier(racine: Node, serie: bool) -> void:
		for n: GeometryInstance3D in racine.get_children():
			var d := INF
			for cible in vues:
				d = minf(d,n.position.distance_squared_to(cible))
			if d>64.*64.:
				n.free()
			elif serie:
				if n.visibility_range_begin>0.:
					n.material_override = Ambiance.matiere(&"serie_loin")
				n.visibility_range_begin = 0.
				n.visibility_range_end = 0.


class Partie extends "res://principal/principal.gd":
	var lac := false
	func _ready() -> void:
		_menu.hide()
		_menu.process_mode = Node.PROCESS_MODE_DISABLED
		for nom in MODULES:
			if nom in [&"lumiere",&"ville",&"faune"] or nom==(&"terre" if lac else &"cheval"):
				await _installer(nom)
		await get_tree().physics_frame
		await get_tree().physics_frame
		Monde.pret.emit()

	func _ajouter(n: Node) -> void:
		if n.name==&"Ville":
			var nappe: Vector2 = n.nappe_rues
			var emprise: Vector2 = n.demi_emprise
			n.set_script(CadreVille)
			n.nappe_rues = nappe
			n.demi_emprise = emprise
			if not lac:
				var source := preload("res://faune/faune.tscn").instantiate()
				var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(source.get_meta(&"lieu")))
				source.free()
				var centre := Monde.LIEUX[StringName(lieu.centre)]
				for cle in ["place","ruelle"]:
					var p: Array = lieu[cle][0]
					n.vues.append(Vector3(centre.x+p[0],Monde.SOL_TUNIS+p[1],centre.y+p[2]))
		super._ajouter(n)

	func _charger(chemin: String) -> PackedScene:
		return load(chemin) as PackedScene


var debut := Time.get_ticks_msec()
var dossier := OS.get_environment("VUES")
var muet := DisplayServer.get_name()=="headless"
var faune: Faune
var echec := false
var numero := 1
var prises := 0
var ecart := ""
@onready var cam: Camera3D = $Camera


func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--partie="):
			numero = int(arg.trim_prefix("--partie="))
	if not numero in [1,2] or (not muet and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK)):
		_fin("Options ou VUES invalides")
		return
	if not muet:
		get_window().mode = Window.MODE_WINDOWED
		get_window().size = TAILLE
		# Chaque image est un arrêt net, sans historique de la caméra précédente.
		get_window().scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
		get_window().scaling_3d_scale = 1.
	process_mode = Node.PROCESS_MODE_ALWAYS
	_reportage.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>96000:
		_fin("Délai dépassé")


func _fin(motif := "") -> void:
	echec = echec or not motif.is_empty() or prises!=4
	var bilan := "ÉCHEC" if echec else ("SANS RENDU" if muet else "OK")
	print("VERDICT faune ",numero," ",bilan," ",prises,"/4 ",motif,ecart," en %.2f s" % ((Time.get_ticks_msec()-debut)*.001))
	set_process(false)
	get_tree().quit(int(echec))


func _reportage() -> void:
	get_tree().physics_interpolation = false
	Heure.set_process(false)
	Heure.regler(8. if numero==1 else 13.)
	seed(1347)
	RenderingServer.render_loop_enabled = false
	var jeu := Principal.instantiate()
	jeu.set_script(Partie)
	jeu.set(&"lac",numero==1)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	faune = jeu.get_node(^"Faune")
	faune.set_process(false)
	cam.make_current()
	var triangles := 0
	for v in faune.vols:
		triangles += (v.multimesh.mesh as ArrayMesh).surface_get_array_index_len(0)/3*v.multimesh.instance_count
	if faune.flamants and faune.flamants.multimesh:
		var mm := faune.flamants.multimesh
		triangles += (mm.mesh as ArrayMesh).surface_get_array_index_len(0)/3*mm.instance_count
	print("Plafond oiseaux ",triangles)
	if numero==1:
		await _lac()
	else:
		await _envol()
		await _pluie()
	_fin()


func _meteo(cible: Vector4, h: float) -> void:
	Heure.regler(h)
	var m: RefCounted = faune.ciel.get(&"_meteo")
	var tranche := (Heure.jour-1)*6+floori(h/4.)
	for i in 20000:
		m._graine.seed = i
		if m._tirage(tranche)==cible and m._tirage(tranche+1)==cible:
			faune.ciel.call(&"_tout_refaire",h)
			return
	echec = true


static func passage(ville: Vector3) -> Vector3:
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	return ville+Vector3(0,26,(23.+37.*rng.randf())*.8+4.)


func _lac() -> void:
	_meteo(Temps.PUR,8.)
	var ville := faune.vols[0].position
	faune.temps = 0.
	# Focale longue, à plus de quatre mètres du passage réel du premier martinet.
	var vif := passage(ville)
	await _cadrer(vif+RECUL_TOITS,vif-Vector3.UP*.94,29.)
	_sauver(1,_image())
	await _cadrer(vif+Vector3(-3.15,-2.7,-2.12),vif,6.6)
	_sauver(2,_image())
	var rng := RandomNumberGenerator.new()
	rng.seed = 79
	var k := rng.randf()
	var rayon := 19.+23.*k
	faune.temps = PI*rayon/8.
	var aile := faune.vols[2].position+Vector3(0,6.+9.*k+3.*sin(faune.temps*.34),-rayon*.85)
	_meteo(Temps.PUR,15.9)
	await _cadrer(aile+Vector3(-3.15,3.3,-5.2),aile,10.4)
	_sauver(3,_image())
	if not faune.flamants or faune.flamants.sujets.is_empty():
		push_error("Aucun haut-fond")
		echec = true
		return
	print("Flamants ",faune.flamants.sujets)
	var p := faune.flamants.sujets[0]+Vector3.UP*.86
	faune.temps = 2.1
	await _cadrer(p+Vector3(-4.4,.48,-2.8),p+Vector3(0,-.08,.68),24.)
	_sauver(4,_image())


func _envol() -> void:
	_meteo(Temps.PUR,14.4)
	var barq := Monde.barq
	barq.set_physics_process(false)
	var p := faune.vols[3].position
	barq.position = p-Vector3.RIGHT*8.
	barq.rotation.y = -PI*.5
	faune.temps = 4.
	faune._process(0.)
	if faune.depart>=0.:
		echec = true
	await _cadrer(p+Vector3(-.6,.68,3.6),p+Vector3.UP*.23,29.)
	_sauver(5,_image())
	var planche: Image
	barq.position = p-Vector3.RIGHT*6.6
	barq.reset_physics_interpolation()
	faune._process(0.)
	if faune.depart<0.:
		push_error("Le groupe ne réagit pas à Barq")
		echec = true
	var i := 0
	for dt: float in [0.,.14,.28,.46,.67,.91]:
		faune.temps = faune.depart+dt
		await _cadrer(p+Vector3(-1.78,1.63,3.8),p+Vector3(1.34,1.85,0),65.,1)
		if not muet:
			var vue := _image()
			if not planche:
				planche = Image.create(1600,900,false,vue.get_format())
			var x := i%3*1600/3
			var w := (i%3+1)*1600/3-x
			vue.resize(800,450,Image.INTERPOLATE_LANCZOS)
			planche.blit_rect(vue,Rect2i((800-w)/2,0,w,450),Vector2i(x,i/3*450))
		i += 1
	_sauver(6,planche)
	barq.position = p-Vector3.RIGHT*16.
	faune.temps = faune.retour+1.
	faune._process(0.)
	if faune.depart>=0.:
		echec = true


func _pluie() -> void:
	var pluie := faune.pluie as Pluie
	_meteo(Temps.PUR,13.)
	var astre := faune.ciel.get_node(^"Astre") as DirectionalLight3D
	var jour_sec: Jour = faune.ciel.jour
	var force_seche := astre.light_energy
	_verifier_abris(pluie)
	if not astre.visible or force_seche<=0. or pluie.visible:
		push_error("Témoin de beau temps invalide")
		echec = true
	await _lieu("place")
	print("Luminance témoin à %.2f s" % ((Time.get_ticks_msec()-debut)*.001))
	var beau := _luminance(_image())
	_meteo(Temps.ORAGE,13.)
	pluie._avancer(45.)
	if pluie.intensite<.9 or pluie.flaques<.6 or astre.visible or astre.light_energy>0.:
		push_error("Averse incomplète")
		echec = true
	await _lieu("place")
	var averse := _image()
	_sauver(8,averse)
	if not muet:
		var gris := _luminance(averse)
		ecart = "Luminance moyenne place %.4f → %.4f, écart %.4f" % [beau,gris,beau-gris]
		if beau-gris<.05:
			echec = true
	await _lieu("ruelle")
	_sauver(7,_image())
	# L'averse doit finir même sous un front persistant.
	for i in 140:
		pluie._avancer(.5)
	if pluie.gouttes.visible or pluie._normal or pluie.intensite>0.:
		push_error("Le front provoque une pluie continue")
		echec = true
	_meteo(Temps.PUR,13.)
	pluie._avancer(95.)
	if pluie.mouille>=.9 or pluie.mouille<.01 or pluie.gouttes.visible:
		echec = true
	pluie._avancer(3000.)
	if pluie.visible or faune.ciel.jour!=jour_sec or astre.light_energy!=force_seche:
		push_error("Le jour initial n'est pas rétabli")
		echec = true


func _verifier_abris(pluie: Pluie) -> void:
	var comptes := 0
	var g := pluie.grille
	for corps: Node3D in get_tree().get_nodes_in_group(&"petit_etal"):
		if not corps.has_node(^"Marchand"):
			continue
		var point := corps.global_position
		var uv := Vector2((point.x-g.x)*g.z+.5,(point.z-g.y)*g.w+.5)
		var pixel := Vector2i(uv*Vector2(pluie.carte.get_size()))
		if pluie.carte.get_pixelv(pixel).r*31.875>2.:
			comptes += 1
		else:
			push_error("Étal sans protection")
			echec = true
	var plans: int = pluie.rideau.get_shader_parameter(&"nb_bassins")
	print("Abris du marché ",comptes,", plans d'eau ",plans)
	if comptes==0 or plans==0:
		echec = true


func _lieu(nom: String) -> void:
	var prise: Array = faune.lieu[nom]
	var oeil := faune.centre+Vector3(prise[0][0],prise[0][1],prise[0][2])
	var but := faune.centre+Vector3(prise[1][0],prise[1][1],prise[1][2])
	await _cadrer(oeil,but,54.,2 if faune.pluie.visible else 1)


func _luminance(vue: Image) -> float:
	if muet:
		return 0.
	# Moyenne en lumière linéaire. Même objectif et même lieu dans les deux cas.
	var y := 0.
	for j in range(0,vue.get_height(),1):
		for i in range(0,vue.get_width(),1):
			y += vue.get_pixel(i,j).srgb_to_linear().get_luminance()
	return y/(vue.get_width()*vue.get_height())


func _cadrer(oeil: Vector3, cible: Vector3, angle: float, images := 1) -> void:
	cam.fov = angle
	cam.look_at_from_position(oeil,cible)
	cam.reset_physics_interpolation()
	faune._actualiser(oeil)
	await get_tree().physics_frame
	faune.ciel.call(&"_ouvrir_l_oeil")
	for i in images:
		await get_tree().process_frame
		if not muet:
			RenderingServer.force_draw(false,1./30.)


func _image() -> Image:
	return null if muet else get_viewport().get_texture().get_image()


func _sauver(n: int, vue: Image) -> void:
	var nom := "fau-%d.jpg"%n
	if not muet and (not vue or vue.get_size()!=TAILLE or vue.save_jpg(dossier.path_join(nom),.97)!=OK):
		echec = true
		push_error("Tirage impossible "+nom)
		return
	prises += 1
	print(nom," sans rendu" if muet else " enregistré", " %.2f s" % ((Time.get_ticks_msec()-debut)*.001))
