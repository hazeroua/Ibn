extends "res://ambiance/outils/reportage_ombre.gd"
## VUES reçoit les neuf JPEG du jeu. Sans écran, mêmes poses,
## mêmes cadrages, sondes de lumière. --lire relit aussi les JPEG existants.
const Appuis := preload("res://foule/appuis.gd")
const Photometre := preload("res://ambiance/outils/photometre.gd")
var photometre: Photometre
var dossier := OS.get_environment("VUES")
var lire := "--lire" in OS.get_cmdline_user_args()
var acteurs: Array[PassantFoule] = []
var appuis: Appuis
var prises := 0
var echecs := 0
var rue := Vector3.ZERO
var planches_ville: Array[PackedScene] = []
var matrices: Dictionary[MultiMesh, PackedFloat32Array] = {}
var attendues := 0

# Le montage du décor relit ses matrices pour borner les séries et répartir
# les débris. Regrouper ces transferts évite une attente GPU par petit lot.
func _preparer_lots() -> void:
	const Ville = preload("res://ville/ville.gd")
	for nom in ["series","decors"]:
		var chemin: String = Ambiance.FABRIQUE+nom+".scn"
		if Ville.LIES.has(nom) and ResourceLoader.exists("res://ville/assemblage.res"):
			chemin = "res://ville/"+str(Ville.LIES[nom])+".scn"
		var planche := load(chemin) as PackedScene
		planches_ville.append(planche)
		var racine := planche.instantiate()
		for objet: MultiMeshInstance3D in racine.find_children("*","MultiMeshInstance3D",true,false):
			var lot := objet.multimesh
			if not lot or not lot.instance_count or matrices.has(lot):
				continue
			if nom=="decors" and (not lot.mesh is ArrayMesh or (lot.mesh as ArrayMesh).surface_get_name(0)!="menu"):
				continue
			matrices[lot] = PackedFloat32Array()
		racine.free()
	attendues = matrices.size()
	print("Matrices à regrouper ",attendues)
	RenderingServer.call_on_render_thread(_lire_lots)
	while attendues:
		await get_tree().process_frame
	for lot: MultiMesh in matrices:
		if matrices[lot].is_empty():
			continue
		var nombre := lot.instance_count
		lot.instance_count = 0
		lot.instance_count = nombre
		lot.set_instance_transform(0,Transform3D.IDENTITY)
		lot.buffer = matrices[lot]
	matrices.clear()
	print("Matrices en mémoire")

func _lire_lots() -> void:
	var rd := RenderingServer.get_rendering_device()
	for lot: MultiMesh in matrices:
		var tampon := RenderingServer.multimesh_get_buffer_rd_rid(lot.get_rid())
		var taille := 4*lot.instance_count*(12+4*int(lot.use_colors)+4*int(lot.use_custom_data))
		if rd.buffer_get_data_async(tampon,_recevoir.bind(lot),0,taille)!=OK:
			_conserver.call_deferred(PackedFloat32Array(),lot)

func _recevoir(octets: PackedByteArray, lot: MultiMesh) -> void:
	_conserver.call_deferred(octets.to_float32_array(),lot)

func _conserver(donnees: PackedFloat32Array, lot: MultiMesh) -> void:
	matrices[lot] = donnees
	attendues -= 1

func _ready() -> void:
	limite = 170000
	if "--leger" in OS.get_cmdline_user_args():
		Reglages.qualite = 0
		Reglages.appliquer(false)
	# Les poses sont échantillonnées explicitement, même après un saut
	# de caméra. Éviter la relecture des lots statiques à chaque montage.
	get_tree().physics_interpolation = false
	if dossier.is_empty():
		dossier = "res://ambiance/outils/" + ("avant" if ancien else "vues")
	if not sans_ecran and not lire and DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Dossier de sortie impossible à créer")
		get_tree().quit(1)
		return
	_reportage.call_deferred()

func _reportage() -> void:
	if not sans_ecran and RenderingServer.get_rendering_device():
		await _preparer_lots()
	RenderingServer.render_loop_enabled = false
	await ouvrir(true)
	planches_ville.clear()
	photometre = Photometre.new(ciel)
	appuis = Appuis.new(foule)
	foule.set_physics_process(false)
	Monde.heros.hide()
	Monde.heros.set_physics_process(false)
	(Monde.heros as Heros).camera.set_process(false)
	Monde.barq.hide()
	Monde.barq.set_physics_process(false)
	ciel.set_process(false)
	ciel.set_physics_process(false)
	ciel._lampes.set_process(false)
	ciel._temps = 0.0
	ciel._process(0.0)
	rue = milieu("souk")
	if not sans_ecran and not lire:
		await _premier_pavage()
	await _forge()
	await _banc()
	await _passage()
	await _portrait()
	await _place()
	await _paille()
	await _soir()
	await _nuit()
	await _soir(9,18.25)
	print("VERDICT photos ",prises,"/9, ",echecs," défaut(s), ", "avant" if ancien else "après", " en %.2f s" % ((Time.get_ticks_msec()-debut)*0.001))
	get_tree().quit(int(echecs!=0 or prises!=9))

# Lire le premier dessin sans le remplacer par un dessin ultérieur.
func _premier_pavage() -> void:
	var p := Monde.DEPART
	regler(11,p+Vector3.UP*1.6+Vector3.BACK*0.2,p,36)
	await get_tree().process_frame
	RenderingServer.force_draw(false,1.0/30)
	var image := get_viewport().get_texture().get_image()
	print("Premier pavage à ",Time.get_ticks_msec()-debut," ms")
	if not image or image.is_empty() or sol_noir(image):
		_refuser("premier pavage absent ou noir")

func _personne(nom: StringName, tenue: StringName, numero: int, p: Vector3, cap: float, assise: PlaceFoule = null, marche := 0.0) -> PassantFoule:
	var a := PassantFoule.new()
	foule.add_child(a)
	a.preparer(120+prises*5+acteurs.size(),{"profil":nom,"tenue":tenue,"variante":numero})
	if assise:
		a.tenir(assise,p,cap,true)
	else:
		a.paraitre(p,cap)
		if nom==&"forgeron":
			a.poser(&"marteler")
	for i in 36:
		a.global_position = p+a.global_basis.z*(35-i)*marche/30.0
		a.corps.animer(Vector3.FORWARD*marche,true,1.0/30)
	a.reset_physics_interpolation()
	acteurs.append(a)
	return a

func _forge() -> void:
	var pl := boutique()
	if not pl:
		return _refuser("aucune échoppe de cuivre accessible")
	var p := pl.postes[0]
	var cap := pl.caps[0]
	var face := Vector3.FORWARD.rotated(Vector3.UP,cap)
	var cible := p+Vector3.UP*1.14
	_personne(&"forgeron",&"tablier",0,p,cap)
	await _tirer(1,11,cible+face*2.65+Vector3.UP*0.29,cible,38)

func _banc() -> void:
	for pl in foule.places + foule._quartiers.foyers:
		if pl.postes.is_empty() or not pl.assis[0] or pl.au_sol or pl.vendeur:
			continue
		var cap := pl.caps[0]
		var face := Vector3.FORWARD.rotated(Vector3.UP,cap)
		var axe := Vector3.RIGHT.rotated(Vector3.UP,cap)
		for decalage: float in [0.0,0.22,-0.22,0.42,-0.42]:
			var p := pl.postes[0]+axe*decalage
			if not appuis.siege(p-axe*0.43,cap):
				continue
			var a := appuis.niveau
			if not appuis.siege(p+axe*0.43,cap):
				continue
			var b := appuis.niveau
			var cible := a.lerp(b,0.5)+Vector3.UP*0.76
			for h: float in [11,9,14,16,8]:
				if not couvert(a+Vector3.UP*1.18,h) or not couvert(b+Vector3.UP*1.18,h):
					continue
				for angle: float in [0.26,-0.26,0.52,-0.52,0.79,-0.79]:
					var oeil := cible+face.rotated(Vector3.UP,angle)*2.8+Vector3.UP*0.49
					if not libre(cible,oeil) or not libre(a+Vector3.UP*1.18,oeil) or not libre(b+Vector3.UP*1.18,oeil):
						continue
					_personne(&"paysan",&"burnous",0,a,cap,pl)
					_personne(&"ancien",&"burnous",3,b,cap,pl)
					await _tirer(2,h,oeil,cible,35)
					return
	_refuser("aucun banc à deux places à l'ombre")

func _passage() -> void:
	var oeil := rue+Vector3.BACK*3.0+Vector3.UP*1.39
	for i in 3:
		var cote := (i-1)*0.85
		var p := rue+Vector3.RIGHT*cote+Vector3.BACK*(3.0-sqrt(9.0-cote*cote))
		if appuis.sonder(p)!=Appuis.Defaut.SAIN:
			return _refuser("appui occupé dans la travée")
		_personne([&"marchand",&"paysan",&"porteuse"][i],[&"ceinte",&"burnous",&"foulard"][i],i,appuis.niveau,PI,null,1.1+0.12*i)
	await _tirer(3,11,oeil,rue+Vector3.UP*1.04,43)

func _portrait() -> void:
	var h := 15.0
	var face := (-Jour.direction_astre(h)*Vector3(1,0,1)).normalized()
	var p := Monde.DEPART
	p.y = Monde.sol_sous(p)
	var a := _personne(&"lettre",&"burnous",3,p,atan2(-face.x,-face.z))
	var cible := a.tete()+Vector3.UP*0.025
	await _tirer(4,h,cible+face*1.38+Vector3.DOWN*0.05,cible,25)

func _place() -> void:
	print("Ciel du jour ",ciel._meteo._graine.seed)
	var p := Monde.DEPART
	var vers := (rue-p)*Vector3(1,0,1)
	var oeil := p+Vector3.UP*1.79
	await _tirer(5,11,oeil,oeil+vers.normalized()*12.0+Vector3.DOWN*0.79,57)

func _paille() -> void:
	var p := meule()
	var h := 16.4
	var face := (-Jour.direction_astre(h)*Vector3(1,0,1)).normalized()
	var cible := p+Vector3.UP*1.10
	await _tirer(6,h,cible+face*5.2+Vector3.UP*0.32,cible,40)

func _soir(numero := 7, heure := 17.8) -> void:
	var p := Monde.DEPART
	var avant := Jour.direction_astre(17.8)*Vector3(1,0,1)
	var oeil := p+Vector3.UP*1.57
	_personne(&"marchand",&"ceinte",1,p+avant*3.2,PI*0.5)
	await _tirer(numero,heure,oeil,oeil+avant*12.0,52)

func _nuit() -> void:
	var feu := lampe()
	if not feu.is_finite():
		return _refuser("aucune lampe dégagée")
	var p := sous_lampe(feu)
	_personne(&"forgeron",&"tablier",0,p+Vector3.BACK*0.60,PI+0.12)
	var cible := p.lerp(feu,0.52)
	await _tirer(8,22,p+Vector3.BACK*4.85+Vector3.UP*1.52,cible,51)

func _refuser(raison: String) -> void:
	echecs += 1
	printerr("Vue refusée — ",raison)

func _tirer(numero: int, h: float, oeil: Vector3, cible: Vector3, champ: float) -> void:
	Monde.heros.global_position = oeil
	regler(h,oeil,cible,champ)
	ciel._lampes._attente = 0
	ciel._lampes._temps = 0
	if h>20:
		ciel._lampes._process(0.01)
		ciel._lampes._process(1.0)
	# Laisser les accessoires rejoindre les os, puis examiner le tout
	# premier dessin du cadre, y compris au changement de lumière.
	for i in 5:
		await get_tree().process_frame
	if not sans_ecran and not lire:
		RenderingServer.force_draw(false,1.0/30)
	var nom := "omb-%d.jpg" % numero
	var chemin := dossier.path_join(nom)
	var point := cible
	var matiere := "sol"
	var normale := Vector3.UP
	var ton := Color(0.18,0.18,0.18)
	if numero==6:
		matiere = "meule"
		normale = (oeil-cible).normalized()
		point += normale*1.3
	elif not acteurs.is_empty():
		var a := acteurs[acteurs.size()>>1]
		matiere = "peau"
		point = a.tete()
		normale = -a.global_basis.z
		if sans_ecran:
			ton = photometre.echantillon(a.corps._source_proche,true,a.corps.phase)
	else:
		point.y = Monde.sol_sous(point)
		point.y += 0.04
	for a in acteurs:
		if not chambre.is_position_in_frustum(a.tete()) or not libre(oeil,a.tete()):
			_refuser(nom+" sujet masqué")
		if numero==3 and absf(((a.global_position-oeil)*Vector3(1,0,1)).length()-3.0)>0.05:
			_refuser(nom+" distance")
	var s := photometre.sources(point,normale,float(not couvert(point,h)))
	var e := photometre.ancien(s,matiere) if ancien else photometre.apres(s,matiere,ton.get_luminance())
	var y := photometre.developper(ton*e)
	if not is_finite(y) or y<=0:
		_refuser(nom+" sonde")
	print(nom," ",h," h, ",oeil," → ",cible," | ",matiere,(" sonde %.1f/255" % y if sans_ecran else "")," pose %.2f" % ciel.pose)
	if lire or not sans_ecran:
		var image: Image
		if lire:
			image = Image.load_from_file(chemin)
		else:
			image = get_viewport().get_texture().get_image()
		if not image or image.is_empty() or (not lire and image.save_jpg(chemin,0.97)!=OK):
			_refuser(nom+" tirage impossible")
		else:
			if numero in SOL_VISIBLE and sol_noir(image,numero):
				_refuser(nom+" sol noir ou indéfini")
			if numero in [7,9] and not ancien and not contraste(image,nom):
				_refuser(nom+" arcades trop plates")
			if acteurs.is_empty():
				_lire_pixels(image,point,nom)
			for j in acteurs.size():
				var a := acteurs[j]
				var os := a.corps.squelette
				var tete := os.find_bone("tete")
				var joue := a.tete()
				if tete>=0:
					var pose := os.get_bone_global_pose(tete)*os.get_bone_global_rest(tete).affine_inverse()
					joue = os.global_transform*pose*Vector3(0,1.615,-0.075)
				_lire_pixels(image,joue,nom+" visage "+str(j+1),true)
	prises += 1
	for a in acteurs:
		a.ranger()
	acteurs.clear()

func _lire_pixels(image: Image, point: Vector3, nom: String, visage := false) -> void:
	var taille := image.get_size()
	var local := chambre.to_local(point)
	var focale := taille.y*0.5/tan(deg_to_rad(chambre.fov)*0.5)
	var milieu_image := Vector2i(Vector2(taille)*0.5+Vector2(local.x,-local.y)*focale/maxf(-local.z,0.01))
	var rayon := maxi(4,roundi(taille.y*0.021))
	if visage:
		rayon = maxi(3,roundi(taille.y*0.035/(2.0*tan(deg_to_rad(chambre.fov)*0.5)*chambre.global_position.distance_to(point))))
	var y := PackedFloat32Array()
	for j in range(maxi(0,milieu_image.y-rayon),mini(taille.y,milieu_image.y+rayon)):
		for i in range(maxi(0,milieu_image.x-rayon),mini(taille.x,milieu_image.x+rayon)):
			y.append(255.0*image.get_pixel(i,j).get_luminance())
	if y.is_empty():
		return _refuser(nom+" mesure hors champ")
	y.sort()
	print(nom," ",milieu_image," pixels /255, déciles et médiane %.1f %.1f %.1f" % [y[int(y.size()*0.1)],y[y.size()>>1],y[int(y.size()*0.9)]])
	if not is_finite(y[0]) or not is_finite(y[-1]) or y[-1]<3:
		_refuser(nom+" image noire")
	if visage and not ancien and (y[y.size()>>1]<20 or y[int(y.size()*0.9)]-y[int(y.size()*0.1)]<3):
		_refuser(nom+" peau illisible")
