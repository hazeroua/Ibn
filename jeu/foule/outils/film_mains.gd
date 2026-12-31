extends Node3D
## Ouvrir seule ou node outils/godot.mjs lancer res://foule/outils/film_mains.tscn 60
## Même ville, acteurs et squelettes animés dans les deux modes. Sur le
## serveur sans rendu, utiliser l'épreuve logicielle des portraits du jeu.
const SOUK := preload("res://foule/outils/essai_foule.gd").SOUK
const DT := .025
const PROFILS := [&"paysan",&"tisseuse",&"lettre",&"porteuse",&"marchand"]
var dossier := OS.get_environment("VUES")
var debut := Time.get_ticks_msec()
var logiciel := DisplayServer.get_name()=="headless" and RenderingServer.get_rendering_device()==null
var tirage := preload("res://corps/outils/tirage_ville.gd").new()
var ville: Node3D
@onready var camera := Camera3D.new()
var acteurs: Array[PassantFoule] = []
var poses: Array[Array] = [[],[],[],[],[]]
var sujets: Array[PassantFoule] = []
var centre: Vector3
var axe: Vector3
var numero := 0

func _ready() -> void:
	if dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Définir VUES avec le chemin du dossier des 48 images.")
		get_tree().quit(1)
		return
	seed(1347)
	Heure.regler(10.0)
	Heure.set_process(false)
	Reglages.qualite = 2
	get_tree().physics_interpolation = false
	Engine.physics_ticks_per_second = 30
	_preparer.call_deferred()

func _preparer() -> void:
	add_child((load("res://terre/terre.tscn") as PackedScene).instantiate())
	ville = (load("res://ville/ville.tscn") as PackedScene).instantiate()
	if logiciel:
		ville.set_script(preload("res://corps/outils/ville_sans_ecran.gd"))
	else:
		add_child((load("res://lumiere/lumiere.tscn") as PackedScene).instantiate())
	add_child(ville)
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.make_current()
	Monde.camera = camera
	for i in PROFILS.size():
		var p := PassantFoule.new()
		acteurs.append(p)
		add_child(p)
		p.preparer(i+90,{"profil":PROFILS[i],"variante":i%4})
		p.corps._tour = 0
		p.geste.style.objet = &"panier" if i==3 else &""
		p.geste.style.cote = -1 if i==1 else 1
		p.geste.equiper(&"epices" if i==4 else &"")
		if logiciel:
			p.corps.squelette.skeleton_updated.connect(_lire.bind(p))
	Monde.pret.emit()
	await get_tree().physics_frame
	for ligne in 4:
		_placer(ligne)
		for k in range(-23,67):
			await get_tree().physics_frame
			_jouer(ligne,k)
			if k>=0 and k%6==0:
				if not await _photo():
					get_tree().quit(1)
					return
		print("Plan ",ligne+1," à ",centre," · ",Time.get_ticks_msec()-debut," ms")
	print(numero," images")
	get_tree().quit()

func _placer(ligne: int) -> void:
	for p in sujets:
		p.ranger()
	sujets.clear()
	var sol := SOUK
	sol.y = Monde.sol_sous(sol)
	axe = Vector3(0,.145,1)
	var a := acteurs[ligne if ligne<2 else ligne+1]
	sujets.append(a)
	camera.keep_aspect = Camera3D.KEEP_HEIGHT
	var vue := get_viewport().get_visible_rect().size
	var aspect := 640.0/360 if logiciel else vue.x/maxf(1,vue.y)
	camera.size = maxf(float([1.39,2.1,1.22,1.28][ligne]),float([1.06,2.32,1.05,1.28][ligne])/aspect)
	var haut := 1.275 if ligne==0 else (.89 if ligne==1 else 1.12)
	match ligne:
		0:
			a.paraitre(sol-Vector3.RIGHT*(57*DT*1.38),-PI/2)
			a.poser(&"debout")
		1:
			var b := acteurs[2]
			sujets.append(b)
			a.paraitre(sol-Vector3.RIGHT*.64,-2.03)
			b.paraitre(sol+Vector3.RIGHT*.64,1.98)
			a.poser(&"parler")
			b.poser(&"ecouter")
			a.voir(b.tete(),3)
			b.voir(a.tete(),3)
		2:
			a.paraitre(sol,PI-.52)
			a.poser(&"debout")
		3:
			for n: Node3D in get_tree().get_nodes_in_group(&"etal"):
				if StringName(n.get_meta(&"metier",""))==&"epices":
					var place := PlaceFoule.etal(n)
					if not place.assis[0]:
						sol = place.postes[0]
						axe = -n.global_basis.z+n.global_basis.x*.44+Vector3.UP*.15
						a.tenir(place,sol,place.caps[0],false)
						break
			if not a.visible:
				a.paraitre(sol,PI+.44)
				a.poser(&"ecouter")
			haut = 1.23
	centre = sol+Vector3.UP*haut
	camera.global_position = centre+axe.normalized()*2.2
	camera.look_at(centre)
	if logiciel and ligne!=0:
		tirage.installer(ville,camera,centre)

func _jouer(ligne: int, k: int) -> void:
	var a := sujets[0]
	if k==(-13 if ligne==1 else -7):
		match ligne:
			1: a.geste.jouer(&"offre",1.26,4,sujets[1].tete())
			2: a.geste.jouer(&"charger",1.56,4,a.tete()-Vector3.UP*.45-a.global_basis.z*.38)
			3: a.geste.jouer(&"peser",1.62,4,a.tete()-Vector3.UP*.46-a.global_basis.z*.47)
	if ligne==1 and k==12:
		sujets[1].geste.jouer(&"oui",.71,4,a.tete())
	if ligne==1 and k==49:
		a.poser(&"ecouter")
		sujets[1].poser(&"parler")
		sujets[1].geste.jouer(&"compte",1.61,4,a.tete())
	for p in sujets:
		var v := Vector3.FORWARD*1.38 if ligne==0 else Vector3.ZERO
		p.position += p.global_basis*v*DT
		if ligne==0:
			centre.x = p.global_position.x
			camera.global_position.x = centre.x
			if logiciel and k>=0 and k%6==0:
				tirage.installer(ville,camera,centre)
		p.corps.voisin = true
		p.geste.avancer(DT)
		p.corps.animer(v,true,DT)

func _lire(p: PassantFoule) -> void:
	if p.visible:
		var pose := poses[p.numero-90]
		pose.clear()
		tirage._lier(p.corps.squelette,p.corps._drape.maille.skin,pose)

func _photo() -> bool:
	numero+=1
	var vue: Image
	if logiciel:
		await get_tree().process_frame
		tirage.commencer()
		for p in sujets:
			tirage.dessiner(p.corps,poses[p.numero-90])
			var objet := p.geste._objet
			if objet.visible:
				tirage.marteau = tirage.objectif*objet.global_transform
				tirage._preparer(objet.mesh,Vector4.ZERO,true)
				tirage._tracer(false)
				var grain := p.geste.pincee
				if grain and grain.visible:
					tirage.marteau = tirage.objectif*grain.global_transform
					tirage._preparer(grain.mesh,Vector4.ZERO,true)
					tirage._tracer(false)
		vue = tirage.image
	else:
		await RenderingServer.frame_post_draw
		vue = get_viewport().get_texture().get_image()
	var fichier := dossier.path_join("geste-%d.jpg"%numero)
	if vue.save_jpg(fichier,.96)!=OK:
		push_error("Échec du tirage "+fichier)
		return false
	return true

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>90000:
		push_error("Délai dépassé après %d tirages"%numero)
		get_tree().quit(1)
