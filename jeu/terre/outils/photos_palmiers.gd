extends Node3D
## Ouvrir cette scène seule avec VUES dans l'environnement : huit photos des dattiers et de leurs niveaux.
## Sans fenêtre, la même suite de cadres tourne sans lire de pixels.
const Principal := preload("res://principal/principal.tscn")

var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name() == "headless"
var depart := Time.get_ticks_msec()
var echec := false
var chambre: Camera3D
var jeu: Node
var flore: Resource
var matiere: ShaderMaterial
var dattier: ShaderMaterial


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier) != OK):
		push_error("Dossier VUES absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - depart > 95000:
		push_error("Délai de prise de vues dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	jeu = Principal.instantiate()
	jeu.set(&"reportage", true)
	Heure.set_process(false)
	Heure.regler(10.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	flore = load("res://terre/donnees/flore.res")
	matiere = _matiere()
	dattier = SemisTerre.matiere_dattier()
	chambre = Camera3D.new()
	chambre.far = 4500.0
	chambre.near = 0.045
	chambre.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(chambre)
	chambre.make_current()
	Monde.camera = chambre
	# Partir du lieu de référence et installer la mire au-delà de son rayon.
	var lieu := Monde.LIEUX[&"tunis"]
	var pied := Vector2(lieu.x,lieu.y)+Vector2(0.29,0.96)*(lieu.z+84.0)
	var arbre := _poser(&"palmier_a",0,Transform3D(Basis.IDENTITY,_sol(pied)))
	var centre := arbre.global_position+Vector3(0.15,6.35,0)
	await _vue(1,centre,Vector3(0.48,-0.17,1),14.0,53)
	await _vue(2,arbre.global_position+Vector3(0.29,9.3,-0.11),Vector3(0.2,-1.06,1),5.0,72)
	await _vue(3,arbre.global_position+Vector3(0.1,2.4,0.12),Vector3(0.6,-0.08,1),1.0,34)
	arbre.hide()
	var temoins: Array[MeshInstance3D] = []
	for i in 4:
		var b := Basis(Vector3.UP,i*1.17)*Basis(Vector3.BACK,0.053*sin(i*4.52))
		b = b*Basis.from_scale(Vector3(1,[1.0,1.15,0.78,0.95][i],1))
		var sol := _sol(pied+Vector2((i-1.5)*7.2,0))
		temoins.append(_poser(&"palmier_a" if i%2==0 else &"palmier_b",0,Transform3D(b,sol)))
	await _vue(4,centre,Vector3(0,-0.07,1),22.0,49)
	for i in temoins:
		i.hide()
	lieu = Monde.LIEUX[&"oasis"]
	var oasis := _sol(Vector2(lieu.x,lieu.y))
	await _vue(5,oasis+Vector3.UP*5,Vector3(0,0.04,1),40,32)
	await _rangee(6,pied,[&"palmier_a",&"palmier_a",&"palmier_a"],[60,120,250],15)
	arbre.show()
	Heure.regler(17.5)
	var contre := -Heure.direction_soleil().rotated(Vector3.UP,0.12)
	await _vue(7,centre,contre,15,50)
	Heure.regler(10.0)
	arbre.hide()
	await _rangee(8,pied,[&"olivier_a",&"pistachier",&"pin",&"olivier_a",&"pistachier",&"pin"],[80,80,80,200,200,200],17)
	print("Photos palmiers en ", Time.get_ticks_msec() - depart, " ms, ", "sans pixels" if sans_image else dossier)
	get_tree().quit(int(echec))


## Décaler les sujets en angle pour qu'aucun ne cache son voisin.
func _rangee(numero: int,origine: Vector2,noms: Array,distances: Array,angle: float) -> void:
	var oeil := _sol(origine)+Vector3.UP*4
	var temoins: Array[MeshInstance3D] = []
	var bas := INF
	var haut := -INF
	for i in noms.size():
		var a := deg_to_rad(angle*1.5*((i+0.5)/noms.size()-0.5))
		var d := float(distances[i])
		var sol := _sol(origine+Vector2(cos(a),sin(a))*d)
		var niveau := (1 if d<70 else 2) if numero==6 else 4
		var sujet := _poser(noms[i],niveau,Transform3D(Basis.IDENTITY,sol))
		temoins.append(sujet)
		var h := sol.y-oeil.y
		bas = minf(bas,atan2(h,d))
		haut = maxf(haut,atan2(h+sujet.mesh.get_aabb().end.y,d))
	var axe := Vector3.RIGHT.rotated(Vector3.BACK,(haut+bas)*0.5)
	var premiere := float(distances[0])
	await _vue(numero,oeil+axe*premiere,-axe,premiere,maxf(angle,rad_to_deg(haut-bas)*1.13))
	for sujet in temoins:
		sujet.hide()


func _sol(p: Vector2) -> Vector3:
	return Vector3(p.x, Monde.hauteur(p.x, p.y), p.y)


func _matiere() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://terre/flore.gdshader")
	m.set_shader_parameter(&"couleurs", load("res://terre/flore/couleurs.webp"))
	m.set_shader_parameter(&"reliefs", load("res://terre/flore/reliefs.webp"))
	m.set_shader_parameter(&"portee", Vector4(-2.0, -1.0, 4000.0, 4010.0))
	return m


func _poser(nom: StringName, niveau: int, t: Transform3D) -> MeshInstance3D:
	var i := MeshInstance3D.new()
	i.mesh = (flore as DonneesFlore).formes[nom][niveau]
	i.material_override = dattier if nom.begins_with("palmier") else matiere
	i.transform = t
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(i)
	return i


func _vue(numero: int, cible: Vector3, direction: Vector3, distance: float, angle: float) -> void:
	await get_tree().physics_frame
	var oeil := cible + distance * direction.normalized()
	chambre.fov = angle
	chambre.look_at_from_position(oeil, cible)
	chambre.make_current()
	matiere.set_shader_parameter(&"oeil", oeil)
	dattier.set_shader_parameter(&"oeil", oeil)
	await get_tree().create_timer(0.35, true, false, true).timeout
	await get_tree().process_frame
	var valide := chambre.is_current() and oeil.y > Monde.hauteur(oeil.x, oeil.z) + 0.05
	print("Photo ", numero, " à ", Heure.heure, " h, ", distance, " m, cadre ", valide)
	echec = echec or not valide
	if not sans_image:
		await RenderingServer.frame_post_draw
		var chemin := dossier.path_join("pal-%d.jpg" % numero)
		var image := get_viewport().get_texture().get_image()
		if image == null or image.is_empty() or image.save_jpg(chemin, 0.96) != OK:
			push_error("Prise impossible " + chemin)
			echec = true
