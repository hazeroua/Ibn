extends "res://ambiance/outils/reportage_ombre.gd"

class Compteur extends "res://essais/poids.gd":
	func _ready() -> void:
		pass

const Photometre := preload("res://ambiance/outils/photometre.gd")
var photometre: Photometre
var defauts := 0
var ecart := 0.0
var soleil := 0.0
var minimum := INF
var modele := INF

func _ready() -> void:
	if not sans_ecran:
		limite = 170000
		_pavage.call_deferred()
		return
	_mesurer.call_deferred()

func _pavage() -> void:
	seed(1347)
	# Épreuve du vrai fragment de rue sans la foule ni aucun obstacle.
	# Laisser toutes les couches du pavage en place, joints et relief compris.
	variante = load("res://ambiance/ambiance.gdshaderinc")
	var actuel := variante.code
	RenderingServer.render_loop_enabled = false
	Heure.set_process(false)
	Heure.regler(11)
	var source := preload("res://lumiere/lumiere.tscn").instantiate() as Lumiere
	source.set_script(Ciel)
	add_child(source)
	source.set_process(false)
	source.set_physics_process(false)
	var ville := preload("res://ville/ville.tscn").instantiate()
	ville._poser_rues(load("res://ville/reliefs.res").images[0])
	for n in ville.get_children():
		if n is MeshInstance3D:
			ville.remove_child(n)
			add_child(n)
	ville.free()
	chambre = Camera3D.new()
	chambre.fov = 36.0
	add_child(chambre)
	chambre.look_at_from_position(Monde.DEPART+Vector3.UP*3.0+Vector3.BACK,Monde.DEPART)
	chambre.make_current()
	# Tester le code livré en premier. Les images du démarrage comptent
	# autant que celles produites après la spécialisation.
	const HEURES_CLES := [11.0,17.8,22.0,18.25]
	var heures := HEURES_CLES.duplicate()
	for h in 24:
		if float(h) not in HEURES_CLES:
			heures.append(float(h))
	var valeur := 0.0
	for h: float in heures:
		Heure.regler(h)
		source._tout_refaire(h)
		for i in (3 if h in HEURES_CLES else 1):
			var mesure := await _lire_pavage(h,i)
			if h==11.0:
				valeur = mesure
	Heure.regler(11)
	source._tout_refaire(11)
	variante.code = "#define AM_ANCIEN\n"+actuel
	var reference := 0.0
	for i in 3:
		reference = await _lire_pavage(11,i,true)
	soleil = absf(valeur/maxf(reference,0.0001)-1.0)
	_verifier(soleil<0.02,"écart au soleil sur le pavage")
	print("VERDICT pavage ", "OK" if not defauts else "ÉCHEC"," %.3f %%" % (100*soleil))
	get_tree().quit(int(defauts>0))

func _lire_pavage(h: float, indice: int, avant := false) -> float:
	await get_tree().process_frame
	RenderingServer.force_draw(false,1.0/30)
	var image := get_viewport().get_texture().get_image()
	if not image or image.is_empty():
		_verifier(false,"lecture du pavage impossible")
		return 0.0
	if h==18.25 and indice==1 and "--saboter" in OS.get_cmdline_user_args():
		image.fill(Color.BLACK)
	var y := 0.0
	var noirs := 0
	for j in 100:
		for i in 100:
			var pixel := image.get_pixel(int((i+0.5)*image.get_width()/100),int((j+0.5)*image.get_height()/100))
			var l := pixel.srgb_to_linear().get_luminance()
			if not is_finite(l) or l<0.0001:
				noirs += 1
			y += l
	var nom := "pavage %s à %.2f h, dessin %d" % ["ancien" if avant else "actuel",h,indice+1]
	print(nom," Y %.6f, noirs %d" % [y/10000.0,noirs])
	_verifier(noirs==0 and is_finite(y) and y>1,nom+" noir ou indéfini")
	return y/10000.0

func _verifier(bon: bool, raison: String) -> void:
	if not bon:
		defauts += 1
		printerr("ÉCHEC ",raison)

func _cout() -> void:
	var c := Compteur.new()
	add_child(c)
	regler(11, Monde.DEPART+Vector3.UP*1.5, milieu("souk")+Vector3.UP*1.5)
	for i in 45:
		await get_tree().process_frame
	var t := Time.get_ticks_usec()
	for i in 60:
		await get_tree().process_frame
	var ms := (Time.get_ticks_usec()-t)/60000.0
	var poids := c._compter(chambre)
	var octets := 0
	for nom: String in ["clarte","feux","tables"]:
		for image in Ambiance.planches(nom).images:
			octets += image.get_data_size()
	print("Départ ", "avant" if ancien else "après", " : %d triangles, %d appels estimés, volumes et tables %.2f Mio, scripts et physique %.2f ms/image" % [
		poids.total[0],poids.total[1],octets/1048576.0,ms])

func _programme(chemin: String, vus: Dictionary) -> String:
	if vus.has(chemin):
		return ""
	vus[chemin] = true
	var texte := FileAccess.get_file_as_string(chemin)
	var suite := ""
	for ligne in texte.split("\n"):
		if ligne.begins_with("#include"):
			suite += _programme(ligne.get_slice('"',1),vus)
	return texte+"\n"+suite

func _liaisons() -> void:
	# Faire analyser par Godot chaque programme complet avec ses inclusions.
	# Le témoin doit être retrouvé après compilation, y compris sans écran.
	var total := 0
	for famille in ["ambiance","corps","cheval","terre","lumiere"]:
		var chemin := "res://"+str(famille)+"/"
		for fichier in DirAccess.get_files_at(chemin):
			if not fichier.ends_with(".gdshader"):
				continue
			var original := load(chemin+fichier) as Shader
			if not original:
				_verifier(false,fichier)
				continue
			var essai := Shader.new()
			essai.code = original.code+"\nuniform float rb_sonde_compilation;\n"
			_verifier(essai.get_shader_uniform_list().any(func(u: Dictionary) -> bool: return u.name=="rb_sonde_compilation"),fichier+" non compilé")
			total += 1
	print(total," programmes vérifiés")
	for nom: String in ["ambiance/bati","ambiance/rue","ambiance/decor","ambiance/serie","ambiance/marche",
			"ambiance/toile","ambiance/grimpantes","ambiance/fibres","ambiance/pays","corps/three_corps",
			"corps/silhouettes","corps/peau","corps/etoffe","cheval/cheval","cheval/crins",
			"terre/sol","terre/flore","terre/palme","terre/estive","terre/tapis","terre/aqueduc","terre/camp"]:
		var chemin := "res://"+nom+".gdshader"
		var code := _programme(chemin,{})
		_verifier((code.count("AM_REBOND")>=2 or code.contains("#define AM_NATIF")) and code.count("am_eclairer(")>=2 and
			(code.count("AM_LUMIERE(")>=2 or code.count("am_eclairer(")>=3),nom+" sans liaison")
		if nom in ["corps/three_corps","corps/etoffe","corps/silhouettes"]:
			_verifier(code.count("am_tissu(")>1,nom+" sans contrôle de teinte")
	var balles := jeu.find_children("Paille*","MeshInstance3D",true,false)
	var nombre := 0
	for lot: MeshInstance3D in balles:
		if lot.has_meta(&"centres"):
			nombre += 1
			var mat := lot.material_override as ShaderMaterial
			_verifier(lot.material_override is StandardMaterial3D if ancien else mat!=null and
				mat.shader.resource_path=="res://ambiance/fibres.gdshader", "matière "+String(lot.name))
	_verifier(nombre>0,"aucune meule")
	print("Liaisons des nuanceurs, ",nombre," lots de paille. Éclairage indirect des matières standard vérifié au chargement.")

func _mesurer() -> void:
	await ouvrir()
	photometre = Photometre.new(ciel)
	await _cout()
	_liaisons()
	var vues := OS.get_environment("VUES")
	if vues or DirAccess.dir_exists_absolute("res://ambiance/outils/vues"):
		_controle_place(vues if vues else "res://ambiance/outils/vues")
	var place := Monde.DEPART+Vector3.UP*1.55
	var echoppe := boutique()
	var feu := lampe()
	if not echoppe or not feu.is_finite():
		_verifier(false,"étal ou lampe introuvable")
		_fin()
		return
	var devant := Vector3.FORWARD.rotated(Vector3.UP,echoppe.caps[0])
	var visage := photometre.echantillon(load(Corps.DOSSIER+"fins/three_forgeron_tablier_0.res"),true)
	var noir := photometre.echantillon(load(Corps.DOSSIER+"fins/three_paysan_burnous_0.res"),false,0,true)
	print("Gris diffus 18 %, luminance linéaire avant exposition, sans spéculaire ni effets d'écran")
	print("Familles ",photometre.NOMS)
	print("Carte, ciel, sol et feux pour tous sauf la meule avant. Air avant ",photometre.CORPS,". Retour avant ",photometre.RETOUR)
	print("Les creux cuits colorent l'habit et la peau avant le contact SSAO. Cheval et palmes modulent aussi AO. L'ombre propre masque le direct.")
	print("Pigments médians, visage %.4f, burnous %.4f → %.4f" % [visage.get_luminance(),noir.get_luminance(),photometre.tissu(noir).get_luminance()])
	for cas: Array in [["soleil",meule()+Vector3.UP*2.7,11,Vector3.UP],
			["ombre ouverte",place,11,Vector3.FORWARD],["souk",milieu("souk")+Vector3.UP*1.55,11,Vector3.FORWARD],
			["boutique",echoppe.postes[0]+Vector3.UP*1.55,11,devant],
			["intérieur",milieu("mosquee")+Vector3.UP*1.55,11,Vector3.RIGHT],
			["couchant",place,17.8,Vector3.RIGHT],["crépuscule",place,18.25,Vector3.RIGHT],["nuit",sous_lampe(feu)+Vector3.UP*1.55,22,Vector3.UP]]:
		var p: Vector3 = cas[1]
		var n: Vector3 = cas[3]
		regler(cas[2],p+Vector3.BACK*2,p)
		var direct := float(not couvert(p,cas[2]))
		var s := photometre.sources(p,n,direct)
		print(cas[0]," — part de ciel %.3f, exposition %.3f" % [s.part,ciel.pose])
		var panne := "--saboter" in OS.get_cmdline_user_args()
		var mesures := photometre.ligne(s,panne)
		for famille: String in photometre.NOMS:
			var couleur := photometre.apres(s,famille)
			if panne and famille=="sol" and cas[0]=="crépuscule":
				couleur = Color.BLACK
			if panne and famille=="mur" and cas[0]=="boutique":
				couleur.r = NAN
			_verifier(Vector3(couleur.r,couleur.g,couleur.b).is_finite() and couleur.get_luminance()>0.001,cas[0]+" surface noire ou indéfinie "+famille)
		if cas[0]=="soleil":
			_verifier(direct>0 and s.soleil.get_luminance()>1,"soleil occulté")
			soleil = mesures.y
			print("Dispersion des gris au soleil %.3f %%" % (mesures.x*100))
			_verifier(mesures.x<0.10,"écart entre matières au soleil")
		else:
			ecart = maxf(ecart,mesures.x)
			_relief(p,visage,noir)
		if cas[0]=="nuit":
			_verifier(s.lampe.get_luminance()>0.01,"lampe éteinte")
		if cas[0] in ["boutique","souk","intérieur"]:
			_verifier(direct==0,"toit absent")
	_verifier(soleil<0.02,"écart au soleil")
	_verifier(ecart<0.10,"écart entre matières à l'ombre")
	_verifier(minimum>10 and modele>2,"visage ou pli sans relief")
	_verifier(photometre.tissu(Color.BLACK).get_luminance()>=0.02999,"noir trop profond")
	_fin()

func _controle_place(dossier: String) -> void:
	for numero in SOL_VISIBLE:
		if numero==5:
			continue
		var nom := "omb-%d.jpg" % numero
		var image := Image.load_from_file(dossier.path_join(nom))
		if not image or image.is_empty():
			_verifier(false,nom+" manquante")
			continue
		_verifier(not sol_noir(image,numero),nom+" pavage noir")
		if numero in [7,9]:
			_verifier(contraste(image,nom),nom+" arcades trop plates")
	var place := Image.load_from_file(dossier.path_join("omb-5.jpg"))
	if not place or place.is_empty():
		_verifier(false,"vue de la place manquante")
		return
	var avant := OS.get_environment("VUES_AVANT")
	if not avant:
		avant = "res://ambiance/outils/avant"
	var chemin := avant.path_join("omb-5.jpg")
	var ref := Image.load_from_file(chemin) if FileAccess.file_exists(chemin) else null
	if ref and ref.get_size()!=place.get_size():
		_verifier(false,"dimensions différentes")
		return
	var avant_y := 0.0
	var apres_y := 0.0
	var clairs := 0
	var noirs := 0
	var n := 0
	for y in range(int(place.get_height()*0.8),int(place.get_height()*0.95),2):
		for x in range(_abscisse(place,0.30),_abscisse(place,0.80),2):
			var l := place.get_pixel(x,y).srgb_to_linear().get_luminance()
			noirs += int(not is_finite(l) or l<0.001)
			n += 1
			if ref:
				var initial := ref.get_pixel(x,y).srgb_to_linear().get_luminance()
				if initial>0.35:
					avant_y += initial
					apres_y += l
					clairs += 1
	print("Place, échantillons noirs ",noirs," / ",n)
	_verifier(n>0 and noirs==0 and is_finite(apres_y),"pavage noir ou indéfini sur la place")
	if ref:
		var delta := absf(apres_y/maxf(0.001,avant_y)-1)
		print("Pavage au soleil, %d pixels, %.6f → %.6f, variation %.5f %%" % [
			clairs,avant_y/maxi(1,clairs),apres_y/maxi(1,clairs),delta*100])
		_verifier(avant_y>n*0.01 and delta<0.02,"soleil sur la place")

func _relief(p: Vector3, visage: Color, noir: Color) -> void:
	var vues := PackedFloat32Array()
	var plis := PackedFloat32Array()
	for i in 7:
		var n := Vector3.FORWARD.rotated(Vector3.UP,(i-3)*0.20)
		var s := photometre.sources(p,n,0)
		var fil := photometre.tissu(noir)
		vues.append(photometre.developper(visage*photometre.apres(s,"peau",visage.get_luminance())))
		plis.append(photometre.developper(fil*photometre.apres(s,"habit",fil.get_luminance())))
	vues.sort()
	plis.sort()
	print("Sonde après table /255, joue %.1f–%.1f, pli %.1f–%.1f" % [vues[0],vues[-1],plis[0],plis[-1]])
	minimum = minf(minimum,vues[3])
	modele = minf(modele,minf(vues[-1]-vues[0],plis[-1]-plis[0]))

func _fin() -> void:
	print("VERDICT %s | gris à l'ombre %.3f %%, soleil %.3f %%, %d défaut(s), %.2f s" % [
		"OK" if defauts==0 else "ÉCHEC",100*ecart,100*soleil,defauts,(Time.get_ticks_msec()-debut)*0.001])
	get_tree().quit(int(defauts>0))
