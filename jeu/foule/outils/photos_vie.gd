extends "res://foule/outils/visite.gd"
## VUES, --fixed-fps 5 --windowed --resolution 1280x720 -- --partie=1 (à 5).
## Pour la place et les pigeons, --rendering-method gl_compatibility avant -- --partie=5.
## Le temps de jeu avance entre les prises, sans dessiner les images jetées.
const SITES := ["place", "souk", "ruelle", "porte", "village", "soir"]
const TAILLE := Vector2i(1280,720)
const Boucles := preload("res://foule/donnees/boucles.gd")
var partie := 0
var prises := 0
var seconde_main := Vector3.INF
var _provisoire: Texture2DArray
var dossier := OS.get_environment("VUES")
var sans_ecran := DisplayServer.get_name()=="headless"
var debut := Time.get_ticks_msec()
var echecs := 0
var secondes := 0.0

func _physics_process(dt: float) -> void:
	secondes += dt

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--partie="):
			partie = arg.get_slice("=",1).to_int()
	if partie<0 or partie>5:
		push_error("Partie inconnue")
		get_tree().quit(1)
		return
	if not sans_ecran:
		if dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK:
			push_error("VUES inaccessible")
			get_tree().quit(1)
			return
		RenderingServer.render_loop_enabled = false
	get_tree().physics_interpolation = false
	get_window().scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	get_window().scaling_3d_scale = 1.0
	Engine.physics_ticks_per_second = 20
	Engine.max_physics_steps_per_frame = 9
	_photos.call_deferred()

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>(107000 if partie else 162000):
		print("VERDICT photos_vie ÉCHEC délai, ",prises," bandes")
		push_error("Délai du reportage dépassé")
		get_tree().quit(1)

func _photos() -> void:
	if not sans_ecran:
		_texture_en_attente()
	if partie==4:
		await _planches()
		_verdict()
		return
	var simple := not sans_ecran and RenderingServer.get_current_rendering_method()=="gl_compatibility"
	await ouvrir(0 if simple or partie==5 else 2)
	Monde.camera = cadre
	print("Jeu ouvert en ",Time.get_ticks_msec()-debut," ms")
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false):
		n.hide()
	cadre.near = 0.05
	cadre.far = 160.0 if simple else 4500.0
	if partie==5:
		await _pigeons()
		_verdict()
		return
	for i in SITES.size():
		if partie and partie!=1+floori(i/2.0):
			continue
		var site: String = SITES[i]
		await installer(site, -1.0)
		var visee: Array = plan.get_value("cadrages",site)
		var origine := Vector2.ZERO if site!="village" else Monde.IFRIQIYA.centre
		var oeil := _point(visee[0],origine)
		var cible := _point(visee[1],origine)
		cadre.fov = visee[2]
		cadre.look_at_from_position(oeil,cible)
		cadre.reset_physics_interpolation()
		(jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
		await pas(12)
		await _bande(i+1)
	_verdict()

func _verdict() -> void:
	echecs += int(prises!=(1 if partie==5 else (2 if partie else 6)))
	print("VERDICT photos_vie ",partie," ", "OK" if not echecs else "ÉCHEC"," ",prises," bandes en ",(Time.get_ticks_msec()-debut)/1000.0," s", " (sans pixels)" if sans_ecran else "")
	get_tree().quit(int(echecs>0))

func _point(p: Vector3, origine: Vector2) -> Vector3:
	p.x += origine.x
	p.z += origine.y
	p.y += Monde.hauteur(p.x,p.z) if origine!=Vector2.ZERO else Monde.SOL_TUNIS
	return p

func _bande(numero: int) -> void:
	var bande := Image.create_empty(TAILLE.x*3,TAILLE.y*2,false,Image.FORMAT_RGB8)
	var presences: Array[int] = []
	var premiere := secondes
	print("Début de bande ",numero," à ",Time.get_ticks_msec()-debut," ms")
	for k in 6:
		while secondes-premiere < k*6.0-.005:
			await get_tree().physics_frame
		await get_tree().process_frame
		var n := 0
		for p in foule.gens:
			if p.visible and cadre.is_position_in_frustum(p.tete()) and foule.attention.libre(cadre.position,p.tete()):
				n += 1
		presences.append(n)
		if sans_ecran:
			continue
		# Laisser l'interpolation, les ombres et l'exposition se stabiliser.
		for j in (2 if k==0 else 1):
			RenderingServer.force_draw(false,1.0/60)
		var vue := get_viewport().get_texture().get_image()
		if not vue or vue.is_empty():
			push_error("Capture vide")
			echecs += 1
			return
		if k==0:
			print("Première vue en ",Time.get_ticks_msec()-debut," ms")
		vue.convert(Image.FORMAT_RGB8)
		vue.resize(TAILLE.x,TAILLE.y,Image.INTERPOLATE_LANCZOS)
		bande.blit_rect(vue,Rect2i(Vector2i.ZERO,TAILLE),Vector2i((k%3)*TAILLE.x,floori(k/3.0)*TAILLE.y))
	prises += 1
	var nom := "vie-%d.jpg"%numero
	print(nom," à ",Time.get_ticks_msec()-debut," ms, ",Heure.heure," h, durée ",snappedf(secondes-premiere,.1)," s, têtes en vue ",presences)
	if (not sans_ecran and bande.save_jpg(dossier.path_join(nom),0.96)!=OK) or presences.max()==0:
		push_error("Bande vide ou impossible à enregistrer "+nom)
		echecs += 1

# Même vol figé sur le parvis. En haut le champ ordinaire, en bas
# le même point de vue au téléobjectif, sans agrandir le maillage.
func _pigeons() -> void:
	await installer("place",9)
	const Faune := preload("res://faune/faune.gd")
	var faune := jeu.get_node("Faune") as Faune
	var vol := faune.vols[3]
	var cible := vol.global_position+Vector3.UP*.1
	if faune.depart>=0:
		await pas(ceilf((faune.retour-faune.temps+1)*Engine.physics_ticks_per_second))
	if faune.depart>=0 or not vol.visible:
		push_error("Pigeons hors du parvis")
		return
	faune.set_process(false)
	cadre.make_current()
	var axe := Vector3.ZERO
	var record := -1
	var mm := vol.multimesh
	for pente: float in [1.07,1.34,1.66]:
		for i in 16:
			var dir := Vector3(-.69,pente,.69).normalized().rotated(Vector3.UP,i*TAU/16)
			var score := 0
			for j in mm.visible_instance_count:
				var p := cible+mm.get_instance_transform(j).origin
				if foule.attention.libre(cible+dir*40,p):
					score += 1
			if score>record:
				record = score
				axe = dir
		if record==mm.visible_instance_count:
			break
	if record<=0:
		push_error("Aucune vue dégagée du parvis")
		return
	var planche := Image.create_empty(TAILLE.x*3,TAILLE.y*2,false,Image.FORMAT_RGB8)
	var reculs := [6.,15.,40.]
	var temoin := PackedColorArray()
	for i in 3:
		var recul: float = reculs[i]
		cadre.look_at_from_position(cible+axe*recul,cible)
		cadre.reset_physics_interpolation()
		faune._actualiser(cadre.global_position)
		(jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
		print("Pigeons à %.1f m, %d dans le lot, visibilité %.2f" % [cadre.position.distance_to(cible),mm.visible_instance_count,faune.tissus[3].get_shader_parameter(&"presence_vol")])
		if not vol.is_visible_in_tree() or not cadre.is_position_in_frustum(cible):
			echecs += 1
		for j in 2:
			cadre.fov = 49. if j==0 else rad_to_deg(2*atan(1.17/recul))
			await get_tree().process_frame
			if get_viewport().get_camera_3d()!=cadre or cadre.get_camera_transform().origin.distance_to(cadre.global_position)>.05:
				push_error("Le cadre du parvis n’est pas actif")
				echecs += 1
			if sans_ecran:
				continue
			RenderingServer.force_draw(false,1./60)
			RenderingServer.force_draw(false,1./60)
			var vue := get_viewport().get_texture().get_image()
			if not vue or vue.is_empty():
				echecs += 1
				return
			vue.convert(Image.FORMAT_RGB8)
			if vue.get_size()!=TAILLE:
				vue.resize(TAILLE.x,TAILLE.y,Image.INTERPOLATE_LANCZOS)
			if j==1:
				_plumages(vue,vol,temoin,recul)
			planche.blit_rect(vue,Rect2i(Vector2i.ZERO,TAILLE),Vector2i(i,j)*TAILLE)
	if not sans_ecran and planche.save_jpg(dossier.path_join("vie-9.jpg"),.98)!=OK:
		echecs += 1
	else:
		print("vie-9.jpg")
		prises += 1

# Dans la vue au téléobjectif, le dos couvre une vingtaine de pixels.
# Les instances sont immobiles entre les prises. Comparer les couleurs
# au même endroit du dos, à l'ombre comme en pleine lumière.
func _plumages(vue: Image,vol: MultiMeshInstance3D,temoin: PackedColorArray,recul: float) -> void:
	var mm := vol.multimesh
	var echelle := Vector2(vue.get_size())/get_viewport().get_visible_rect().size
	var tons := PackedStringArray()
	for i in mm.visible_instance_count:
		var p := mm.get_instance_transform(i).origin+Vector3.UP*.1
		var pixel := Vector2i(cadre.unproject_position(vol.to_global(p))*echelle)
		var carre := Rect2i(pixel-Vector2i(2,2),Vector2i(5,5))
		if not Rect2i(Vector2i.ZERO,vue.get_size()).encloses(carre):
			continue
		var centre := vue.get_region(carre)
		centre.resize(1,1,Image.INTERPOLATE_LANCZOS)
		var couleur := centre.get_pixel(0,0)
		tons.append(couleur.to_html(false))
		if couleur.get_luminance()<.06:
			push_error("Pigeon %d noir à %.0f m" % [i,recul])
			echecs += 1
		if i>=temoin.size():
			temoin.append(couleur)
		elif absf(temoin[i].get_luminance()-couleur.get_luminance())>.18:
			push_error("Écart de lumière sur le pigeon %d à %.0f m" % [i,recul])
			echecs += 1
	print("Plumages à %.0f m " % recul,", ".join(tons))
	if tons.size()!=mm.visible_instance_count:
		push_error("Pigeon hors champ")
		echecs += 1

# Le repère de prise est à l’intérieur de l’anse, du col ou du manche.
# Mesurer jusqu’à la peau du maillage réellement chargé, pas au pivot de
# l’objet. Une prise manquée de plus d’une demi-paume invalide la planche.
func _verifier_prise(objet: MeshInstance3D,main: Vector3,charge: StringName) -> void:
	var forme := objet.mesh
	if not main.is_finite() or not forme or forme.get_surface_count()!=1 or objet.get_active_material(0)!=Ambiance.matiere(&"decor"):
		push_error("Objet ou matière du décor absent pour "+str(charge))
		echecs += 1
		return
	# Relire les indices conservés par Godot, y compris après sérialisation.
	if sans_ecran:
		var surface := RenderingServer.mesh_get_surface(forme.get_rid(),0)
		var lots: Array = surface.get("lods",[])
		var triangles := PackedInt32Array([floori(surface.index_count/3.)])
		for niveau: Dictionary in lots:
			triangles.append(floori(niveau.index_data.size()/(6. if surface.vertex_count<65536 else 12.)))
		print("Détail ",charge," en triangles ",triangles)
		if triangles.size()!=3 or triangles[2]>=triangles[1] or triangles[1]>=triangles[0]:
			push_error("Niveau de détail manquant pour "+str(charge))
			echecs += 1
	var faces := forme.get_faces()
	var p := objet.to_local(main)
	var d2 := INF
	for k in range(0,faces.size(),3):
		var a := faces[k]
		var b := faces[k+1]
		var c := faces[k+2]
		var n := (b-a).cross(c-a)
		if n.length_squared()<1.0e-16:
			continue
		var point := Plane(n.normalized(),a).project(p)
		if n.dot((b-a).cross(point-a))>=0 and n.dot((c-b).cross(point-b))>=0 and n.dot((a-c).cross(point-c))>=0:
			d2 = minf(d2,p.distance_squared_to(point))
		else:
			d2 = minf(d2,p.distance_squared_to(Geometry3D.get_closest_point_to_segment(p,a,b)))
			d2 = minf(d2,p.distance_squared_to(Geometry3D.get_closest_point_to_segment(p,b,c)))
			d2 = minf(d2,p.distance_squared_to(Geometry3D.get_closest_point_to_segment(p,c,a)))
	var ecart := sqrt(d2)
	print("Prise %s à %.1f mm de la surface" % [charge,ecart*1000])
	if ecart>.032:
		push_error("Prise hors de portée pour "+str(charge))
		echecs += 1

## Même lumière et mêmes passants sur un fond de terre cuite neutre.
## Les façades hors cadre n'ont pas à être chargées pour ces gros plans.
func _studio() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(9.5)
	Reglages.qualite = 2
	var soleil := (load("res://lumiere/lumiere.tscn") as PackedScene).instantiate() as Lumiere
	add_child(soleil)
	cadre = Camera3D.new()
	add_child(cadre)
	cadre.make_current()
	Monde.camera = cadre
	var fond := MeshInstance3D.new()
	var rouleau := CylinderMesh.new()
	rouleau.height = 12
	rouleau.top_radius = 5
	rouleau.bottom_radius = 5
	var ton := StandardMaterial3D.new()
	ton.albedo_color = Color("c2ad92")
	ton.cull_mode = BaseMaterial3D.CULL_FRONT
	rouleau.material = ton
	fond.mesh = rouleau
	fond.position.y = 5.995
	fond.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(fond)
	Monde.pret.emit()
	await pas(2)
	soleil._tout_refaire(Heure.heure)
	# À deux mètres du sujet sur fond plein, seul l’éclairage direct
	# et diffus du jeu est utile. Éviter ciel, brume et effets d’écran.
	soleil.set_process(false)
	var air := soleil._air.duplicate() as Environment
	air.background_mode = Environment.BG_COLOR
	air.ambient_light_color = Color("fff3e2")
	air.ambient_light_energy = .58
	var reflet := DirectionalLight3D.new()
	reflet.light_energy = 1.65
	reflet.light_color = Color("fff1df")
	cadre.add_child(reflet)
	reflet.rotation_degrees = Vector3(-20,25,0)
	air.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	air.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	air.volumetric_fog_enabled = false
	air.ssao_enabled = false
	air.ssil_enabled = false
	air.glow_enabled = false
	cadre.environment = air
	soleil._astre.directional_shadow_max_distance = 6.0
	for couche in soleil.find_children("*","CanvasLayer",true,false):
		couche.hide()

func _planches() -> void:
	await _studio()
	var base := Vector3.ZERO
	var taille := Vector2i(512,720)
	var planches: Array[Image] = []
	for i in 2:
		planches.append(Image.create_empty(taille.x*5,taille.y*2,false,Image.FORMAT_RGB8))
	var profils := [25,17,30,21,29,27,34,32,29,26]
	for i in Boucles.MARCHANDISES.size():
		var charge: StringName = Boucles.MARCHANDISES[i]
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(profils[i],{"profil":Foule.PROFILS[profils[i]],"variante":i%4})
		p.paraitre(base,0)
		p.etat = PassantFoule.Etat.PAUSE
		p.attente = 60
		p.poser(&"attendre")
		p.geste.equiper(&"",charge)
		p.geste.suivre_prise = true
		if charge==&"pain":
			# Godot restaure la pose du clip une fois les modificateurs
			# terminés. Lire la seconde main pendant la pose, comme la première.
			p.geste.modification_processed.connect(func() -> void:
				var bras := p.geste.libre
				seconde_main = bras.os.to_global(bras.attache().origin))
		var cote := p.geste.fixe.cote
		var arriere := charge==&"fagot" or charge==&"sac"
		var centre := base+Vector3.UP*(1.09 if charge==&"ballot" else .93)
		var axe := Vector3(cote*.68,.03,.77 if arriere else -.77).normalized()
		if charge==&"ballot":
			axe = Vector3(cote*.68,.29,-.77).normalized()
		cadre.fov = 49
		cadre.look_at_from_position(centre+axe*2.68,centre)
		cadre.reset_physics_interpolation()
		p.geste.amorcer()
		for j in 17:
			await get_tree().physics_frame
			p._immobile(.05)
		await get_tree().process_frame
		var main := p.geste.prise_vue
		if not main.is_finite():
			print("Pas de prise ",charge)
			echecs += 1
			p.ranger()
			continue
		var objet := p.geste._objet
		_verifier_prise(objet,main,charge)
		if charge==&"pain":
			_verifier_prise(objet,seconde_main,charge)
		if not objet.is_visible_in_tree() or not objet.mesh or not cadre.is_position_in_frustum(main):
			echecs += 1
		for j in 2:
			if j:
				var vue := Vector3(cote*.85,.17,-.53)
				if charge==&"tapis":
					vue = Vector3(cote*.61,-.77,-.31)
				cadre.fov = 34
				cadre.look_at_from_position(main+vue*.59,main)
				cadre.reset_physics_interpolation()
				await get_tree().process_frame
			if sans_ecran:
				continue
			for r in (2 if not j and not i else 1):
				RenderingServer.force_draw(false,1.0/60)
			var image := get_viewport().get_texture().get_image()
			if image==null or image.is_empty():
				echecs += 1
				continue
			image.convert(Image.FORMAT_RGB8)
			if image.get_size()!=TAILLE:
				image.resize(TAILLE.x,TAILLE.y,Image.INTERPOLATE_LANCZOS)
			planches[j].blit_rect(image,Rect2i(Vector2i(384,0),taille),Vector2i(i%5,floori(i/5.0))*taille)
		p.ranger()
	for j in 2:
		var nom := "vie-%d.jpg"%(7+j)
		if not sans_ecran and planches[j].save_jpg(dossier.path_join(nom),.97)!=OK:
			echecs += 1
		else:
			print(nom)
			prises += 1

# Pendant l'import d'un décor, il arrive que le PNG soit déjà présent
# et le tableau compressé encore absent. Même découpe en mémoire dans
# cette seule scène, sans modifier la source ni les paramètres du jeu.
func _texture_en_attente() -> void:
	var source := "res://ambiance/kilim.png"
	var cfg := ConfigFile.new()
	if not FileAccess.file_exists(source) or cfg.load(source+".import")!=OK:
		return
	if cfg.get_value("remap","importer","")!="2d_array_texture":
		return
	for cle in cfg.get_section_keys("remap"):
		if cle.begins_with("path") and FileAccess.file_exists(cfg.get_value("remap",cle)):
			return
	var feuille := Image.load_from_file(source)
	if not feuille or feuille.is_empty():
		return
	var n := int(cfg.get_value("params","slices/horizontal",1))
	var taille := Vector2i(floori(feuille.get_width()/float(n)),feuille.get_height())
	var couches: Array[Image] = []
	for i in n:
		var couche := feuille.get_region(Rect2i(Vector2i(i*taille.x,0),taille))
		couche.generate_mipmaps()
		couches.append(couche)
	_provisoire = Texture2DArray.new()
	if _provisoire.create_from_images(couches)==OK:
		_provisoire.take_over_path(source)
		print("Tapis chargé depuis la planche d'origine en attente d'import.")
