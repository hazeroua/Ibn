extends Node3D
## Huit plans continus à 60 Hz. VUES désigne le répertoire des JPEG.
const MARCHE := Vector3(30,12,72)
const ESCALIER := Vector3(20.6,12,70.95)
const INSTANTS := [[0,6,12,20],[24,32,40,52],[24,34,42,52],[22,36,49,62],[12,20,28,40],[12,41,62,86],
	[16,24,32,49], # Choc en courant.
	[8,24,37,55]] # Passage à 60 cm, personne ne bouge.
var dossier := OS.get_environment("VUES")
var debut := Time.get_ticks_msec()
var logiciel := DisplayServer.get_name()=="headless" and RenderingServer.get_rendering_device()==null
var ville: Node3D
var h: Heros
@onready var camera := Camera3D.new()
@onready var a := PassantFoule.new()
@onready var b := PassantFoule.new()
@onready var paire := Foule.new()
var tirage := preload("res://corps/outils/tirage_ville.gd").new()
var poses: Array[Array] = [[],[],[]]
var sujets: Array[CorpsAnime] = []
var planche: Image
var appuis := "vue,temps_ms,personne,pied_gauche_pose,pied_droit_pose,transfert_lateral_mm\n"
var numero := 0
var ligne := 0
var contact := false
var course := false
var immobile := true
var poste := Vector3.ZERO
var ecart := INF
var cadre := -1

func _ready() -> void:
	if dossier.is_empty():
		dossier = ProjectSettings.globalize_path("res://corps/outils/sortie/physique")
	if DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Dossier VUES inaccessible")
		get_tree().quit(1)
		return
	seed(1347)
	Heure.regler(10.0)
	Heure.set_process(false)
	Reglages.qualite = 0 if "--basse" in OS.get_cmdline_user_args() else 2
	get_tree().physics_interpolation = false
	_preparer.call_deferred()

func _preparer() -> void:
	# La ville, le sol et le soleil du jeu. Les trajectoires sont imposées
	# pour retrouver les mêmes contacts même sur une machine plus lente.
	add_child((load("res://terre/terre.tscn") as PackedScene).instantiate())
	ville = (load("res://ville/ville.tscn") as PackedScene).instantiate()
	if logiciel:
		ville.set_script(preload("res://corps/outils/ville_sans_ecran.gd"))
	else:
		add_child((load("res://lumiere/lumiere.tscn") as PackedScene).instantiate())
	add_child(ville)
	h = (load("res://heros/heros.tscn") as PackedScene).instantiate()
	add_child(h)
	h.camera.set_process(false)
	h.camera.set_process_unhandled_input(false)
	h.set_physics_process(false)
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.make_current()
	add_child(a)
	add_child(b)
	a.preparer(94,{"profil":&"marchand","variante":1})
	b.preparer(95,{"profil":&"paysan","variante":2})
	paire.gens.assign([a,b])
	sujets.assign([h.corps,a.corps,b.corps])
	for i in 3:
		sujets[i].squelette.skeleton_updated.connect(_lire.bind(i))
	Monde.pret.emit()
	await get_tree().physics_frame
	await get_tree().physics_frame
	for i in INSTANTS.size():
		ligne = i
		_placer()
		var colonne := 0
		for k in range(-38,int(INSTANTS[i][3])+1):
			await get_tree().physics_frame
			_jouer(k)
			if k == INSTANTS[i][colonne]:
				await _photo(k)
				colonne += 1
		print("Plan ",i+1," à ",h.position," · ",Time.get_ticks_msec()-debut," ms")
	print(numero," vues, contact ",contact," course ",course," 60 cm ",immobile,", distance entre passants ",ecart)
	var releve := FileAccess.open(dossier.path_join("appuis.csv"),FileAccess.WRITE)
	if releve:
		releve.store_string(appuis)
		releve.close()
	if planche.save_jpg(dossier.path_join("planche.jpg"),0.96)!=OK:
		push_error("Échec de la planche")
		get_tree().quit(1)
		return
	paire.free()
	Input.action_release(&"avancer")
	get_tree().quit(0 if contact and course and immobile and ecart>0.57 else 1)

func _lire(i: int) -> void:
	if not logiciel or not sujets[i].is_visible_in_tree():
		return
	poses[i].clear()
	tirage._lier(sujets[i].squelette,sujets[i]._drape.maille.skin,poses[i])

func _placer() -> void:
	var p := ESCALIER if ligne==3 else MARCHE
	var angle := PI/2 if ligne==3 else 0.0
	var cour := 1 if ligne==3 else (2 if ligne==7 else 0)
	var centre := p+Vector3(0,0.87,-0.65)
	var axe := Vector3(-3.0,0.79,1.15)
	if ligne==3:
		centre = p+Vector3(-1.3,1.35,0)
		axe = Vector3(3.2,1.15,-1.62)
	if ligne==7:
		axe = Vector3(-2.2,2.1,-2.4)
	if cadre!=cour:
		camera.size = 3.1 if ligne==3 else (2.99 if ligne==7 else 2.45)
		camera.global_position = centre+axe.normalized()*3.5
		camera.look_at(centre)
		if logiciel:
			tirage.installer(ville,camera,centre)
		cadre = cour
	h.visible = ligne!=5
	h.placer(p if h.visible else p+Vector3.RIGHT*7,angle)
	h.camera.lacet = angle
	a.ranger()
	b.ranger()
	if ligne==4 or ligne>=6:
		poste = p+Vector3(-0.355,0,-0.88)
		if ligne==6:
			poste = p+Vector3(-0.19,0,-1.48)
		elif ligne==7:
			poste = p+Vector3(-0.60,0,-0.88)
		a.paraitre(poste,PI)
		a.etat = PassantFoule.Etat.PAUSE
		a.attente = 5
	if ligne==5:
		a.paraitre(p+Vector3(-0.13,0,0.64),0)
		b.paraitre(p+Vector3(0.13,0,-1.94),PI)
		a.etat = PassantFoule.Etat.MARCHE
		b.etat = PassantFoule.Etat.MARCHE
	for c in sujets:
		c.reinitialiser()
		c.voisin = true
		c.partage = false
		c._hors_champ = false
		c._abrite = false
		c._marche = 0
		c._vitesse = 0
		c.poser(&"debout")

func _jouer(k: int) -> void:
	var dt := 1.0/60
	if ligne==5:
		if k<0:
			a._bouger(Vector3.ZERO,dt,false)
			b._bouger(Vector3.ZERO,dt,false)
			return
		a.allure = 1.55
		b.allure = 1.55
		a._proche = true
		b._proche = true
		paire._passages.prevoir(paire,k)
		for p in paire.gens:
			p._dernier_ecart -= dt
			p._frein -= dt
			if not p._s_ecarter(dt):
				p._bouger(Vector3.FORWARD*(1.55 if p==a else -1.55),dt,true)
		if k%20==0:
			print("Croisement ",k," ",a.position," ",b.position)
		ecart = minf(ecart,a.position.distance_to(b.position))
		return
	if ligne==6 and k>=0 and not course:
		Input.action_press(&"courir")
	else:
		Input.action_release(&"courir")
	if k<0 or (ligne==6 and course) or (ligne==1 and k>=28) or (ligne==4 and contact):
		Input.action_release(&"avancer")
	else:
		Input.action_press(&"avancer")
	if ligne==2 and k>=26:
		h.camera.lacet = PI
	if ligne==4 or ligne>=6:
		a.vivre(dt)
	h._physics_process(dt)
	if ligne==4 or ligne>=6:
		for j in h.get_slide_collision_count():
			var heurt := h.get_slide_collision(j)
			for i in heurt.get_collision_count():
				if heurt.get_collider(i)==a:
					if ligne==4:
						contact = true
					elif ligne==6:
						course = true
					else:
						immobile = false
		if ligne==7 and a.position!=poste:
			immobile = false

func _photo(k: int) -> void:
	numero+=1
	var vue: Image
	if logiciel:
		await get_tree().process_frame
		tirage.commencer()
		for i in 3:
			if sujets[i].is_visible_in_tree():
				tirage.dessiner(sujets[i],poses[i])
		if tirage.grille:
			tirage.horodater(k)
		vue = tirage.image
	else:
		await RenderingServer.frame_post_draw
		vue = get_viewport().get_texture().get_image()
	for c in sujets:
		if c.is_visible_in_tree() and c._pieds.active:
			var pieds := c._pieds
			if not pieds._pose[0] and not pieds._pose[1]:
				print("Suspension vue ",numero," vitesse ",pieds.vitesse," pas ",pieds._pas," phase ",pieds._progression," vol ",pieds._vol," écarts ",pieds._ecart)
			appuis += "%d,%d,%s,%d,%d,%.1f\n"%[numero,roundi(k*1000.0/60),c.name,int(pieds._pose[0]),int(pieds._pose[1]),pieds.poids.x*1000*c.echelle]
	if not planche:
		planche = Image.create_empty(1920,270*INSTANTS.size(),false,Image.FORMAT_RGB8)
	var case_vue := vue.duplicate() as Image
	case_vue.convert(Image.FORMAT_RGB8)
	case_vue.resize(480,270,Image.INTERPOLATE_LANCZOS)
	planche.blit_rect(case_vue,Rect2i(0,0,480,270),Vector2i(((numero-1)%4)*480,ligne*270))
	if vue.save_jpg(dossier.path_join("physique-%d.jpg"%numero),0.96)!=OK:
		push_error("Échec du tirage %d"%numero)
		get_tree().quit(1)

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>57000:
		push_error("Délai dépassé après %d tirages"%numero)
		get_tree().quit(1)
