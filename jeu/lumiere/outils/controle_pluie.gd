extends Node3D
## Sans fenêtre par défaut. Avec rendu, VUES reçoit les clichés du même banc.
const Temps := preload("res://lumiere/temps.gd")
const Piste := preload("res://terre/outils/piste.gd")
const REGION := Monde.IFRIQIYA
@onready var pluie := preload("res://lumiere/pluie/pluie.gd").new()
@onready var ciel := preload("res://lumiere/lumiere.tscn").instantiate() as Lumiere
@onready var camera := Camera3D.new()
var dossier := OS.get_environment("VUES")
var defauts := 0
var lieu := REGION.priere()


# Pour le regard, remplacer uniquement les os par un relevé de leur cible.
class Temoin extends PassantFoule:
	var hauteur_vue := 0.
	var delai_vue := 0.
	var occupe := false

	func _ready() -> void:
		add_child(_obstacle)

	func protege() -> bool:
		return occupe

	func tete() -> Vector3:
		return global_position+Vector3.UP*1.6

	func voir(point: Vector3, duree: float) -> void:
		hauteur_vue = point.y-tete().y
		delai_vue = duree


# Conserver les matériaux et les maillages du cadre, sans charger les acteurs.
class Cadre extends "res://terre/terre.gd":
	func _ready() -> void:
		name = "Terre"
		relief = load(DONNEES+"relief.res") as DonneesRelief
		Monde.hauteur_terrain = relief.hauteur
		var cartes := _cartes()
		_poser_lieux(cartes)
		var estive := Node3D.new()
		estive.name = "Estive"
		add_child(estive)
		estive.add_child((load(DONNEES+"camp.scn") as PackedScene).instantiate())
		if DisplayServer.get_name()=="headless":
			return
		var sol := _matiere("res://terre/sol.gdshader", cartes)
		_photos(sol)
		sol.set_shader_parameter(&"souches", TapisTerre.souches())
		sol.set_shader_parameter(&"debris", TapisTerre.brindilles())
		sol.set_shader_parameter(&"carte_mottes", _texture(load(DONNEES+"mottes.res") as Image))
		sol.set_shader_parameter(&"qualite_sol", Reglages.qualite)
		_tuiles = TuilesSol.new()
		_tuiles.relief = relief
		_tuiles.matiere = sol
		add_child(_tuiles)
		var fin := sol.duplicate() as ShaderMaterial
		fin.set_shader_parameter(&"relief_fin", true)
		_matieres.append(fin)
		_proche = ReliefProche.new()
		_proche.matiere = fin
		add_child(_proche)
		cartes[&"pailles"] = TapisTerre.pailles()
		cartes[&"chaumes"] = TapisTerre.chaumes()
		_etendre(cartes,TapisTerre.graminees(),4,2.,6.4,4.)
		_etendre(cartes,TapisTerre.eventails(),6,5.,17.,4.)
		_etendre(cartes,TapisTerre.eventails(true),0,14.,58.,.65)

	func _process(_delta: float) -> void:
		if not _tuiles: return
		var c := get_viewport().get_camera_3d()
		var p := c.global_position
		var avant := -c.global_basis.z
		for m in _matieres:
			m.set_shader_parameter(&"oeil", p)
		_tuiles.suivre(p,avant)
		_proche.suivre(p)
		for pre in _pres:
			pre.suivre(p,avant)

	func _physics_process(_dt: float) -> void:
		pass


func _ready() -> void:
	seed(27)
	get_window().position = Vector2i(-8000,-8000)
	get_window().size = Vector2i(960,600)
	Reglages.qualite = 1
	Reglages.appliquer(false)
	get_window().scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	get_window().scaling_3d_scale = 1.
	print("Début ",Time.get_ticks_msec())
	camera.far = 150.
	Heure.set_process(false)
	Heure.regler(13.)
	ciel._meteo._graine.seed = 123
	add_child(camera)
	camera.current = true
	camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(ciel)
	print("Ciel ",Time.get_ticks_msec())
	add_child(Cadre.new())
	print("Sol ",Time.get_ticks_msec())
	var centre := REGION.lieu()
	lieu.origin.y = Monde.hauteur(centre.x,centre.y)+REGION.butte.z
	_cadrer(lieu*Vector3(4.35,2.48,7.85),lieu*Vector3(2.16,.65,5.08),45.)
	Monde.pret.emit()
	add_child(pluie)
	var source := preload("res://faune/faune.tscn").instantiate()
	var donnees: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(source.get_meta(&"lieu")))
	source.free()
	var debut := Time.get_ticks_usec()
	if "--cuire" in OS.get_cmdline_user_args() and DisplayServer.get_name()=="headless":
		var erreur := pluie.toits.cuire($Terre,donnees.pluie)
		print("Projection ",pluie.toits.pages.size()," dalles ",error_string(erreur))
		get_tree().quit(int(erreur!=OK))
		return
	pluie.installer(ciel,donnees.pluie)
	print("Installation pluie ",Time.get_ticks_usec()-debut," µs")
	pluie.set_process(false)
	ciel.set_process(false)
	ciel.set_physics_process(false)
	await get_tree().physics_frame
	await get_tree().physics_frame
	ciel._ouvrir_l_oeil()
	if DisplayServer.get_name()!="headless": ciel.pose *= 1.4
	await _essai()
	print("VERDICT pluie ",defauts," défaut(s)")
	get_tree().quit(int(defauts>0))


func _cadrer(ici: Vector3, cible: Vector3, angle: float) -> void:
	camera.look_at_from_position(ici,cible)
	camera.fov = angle
	camera.reset_physics_interpolation()


func _photo(nom: String) -> void:
	if DisplayServer.get_name()=="headless":
		return
	for i in 16:
		await RenderingServer.frame_post_draw
		if i==0: print("Vue ",Time.get_ticks_msec())
	var image := get_viewport().get_texture().get_image()
	if image.save_jpg(dossier.path_join(nom+".jpg"),.97)!=OK:
		defauts += 1
	print(nom," ",image.get_size()," ",Time.get_ticks_msec()," ms")


func _essai() -> void:
	var eau := lieu*Vector3(2.7,.56,5.25)
	var t := pluie.toits
	print("Carte ",t.fixe.pages.size()," dalles, ",t.carte.get_data_size()," octets, eaux ",t.eaux)
	print("Données fixes ",t.fixe.octets()," octets, ajouts ",t.pages.size())
	_verifier(t.fixe.octets()+t.carte.get_data_size()<4116480,"mémoire du relevé")
	if DisplayServer.get_name()!="headless":
		await _images(eau)
		return
	for mat: ShaderMaterial in [pluie.rideau,pluie.eau,pluie.courant]:
		_verifier(mat.get_shader_parameter(&"av_toits")==t.texture,"carte commune")
	var route := Piste.new()
	var chemin := route.point(route.longueur*.5)
	var milieu := Vector3(chemin.x,Monde.hauteur(chemin.x,chemin.y),chemin.y)
	var depart := Monde.DEPART
	_profiler("Tunis",depart,18.)
	_profiler("Trois Meules",lieu.origin,10.)
	_profiler("route",milieu,8.)
	_longer(route)
	_profiler("bassin",eau,.8)
	_verifier(t.exposition(eau)>.99 and t.eaux.size()>0,"bassin en plein air")
	_verifier(t.exposition(lieu.origin)<.01,"sous la coupole")
	_verifier(t.exposition(lieu*Vector3(0,6.,0))>.99,"sur la coupole")
	_verifier(t.exposition(lieu*Vector3(4.,1.,4.6))>.98,"coin extérieur du toit tourné")
	var temoin := lieu*Vector3(0,1.,3.55)
	var avant := t.exposition(temoin)
	var cout := Time.get_ticks_usec()
	for i in 20:
		t.suivre(temoin+Vector3.RIGHT*(16. if i%2 else -16.))
		_verifier(absf(t.exposition(temoin)-avant)<.0001,"recentrage")
	print("Déplacement de carte ",(Time.get_ticks_usec()-cout)/20.," µs")
	_verifier(t.exposition(temoin+Vector3.UP*2.)<.85,"rebord à sa hauteur")
	_cycle()
	_arrivees(depart,milieu)
	_passants()
	_verifier(Time.get_ticks_msec()<60000,"durée du contrôle")


# Traverser chaque déplacement de la fenêtre avec les trois traces de la
# route. Les deux points de chaque comparaison gardent la même altitude.
func _longer(route: Piste) -> void:
	var pire := 0.
	var ou := Vector3.ZERO
	var t := pluie.toits
	var n := ceili(route.longueur/.2)
	for i in n:
		var s := i*.2
		for bande in range(-1,2):
			var q := route.point(s,bande*route.largeur(s)*.8)
			var p := Vector3(q.x,Monde.hauteur(q.x,q.y),q.y)
			t.suivre(p)
			var ici := t.exposition(p)
			var dx := absf(t.exposition(p+Vector3.RIGHT*.2)-ici)
			var dz := absf(t.exposition(p+Vector3.BACK*.2)-ici)
			if maxf(dx,dz)>pire:
				pire = maxf(dx,dz)
				ou = p
	print("Route entière ",n*6," couples, écart ",pire," en ",ou)
	_verifier(pire<=.401,"traversée de la route")


func _profiler(nom: String, p: Vector3, rayon: float) -> void:
	var t := pluie.toits
	t.suivre(p)
	var pire := 0.
	var ou := Vector3.ZERO
	var minimum := 1.
	var maximum := 0.
	var n := roundi(rayon/.2)
	for z in range(-n,n+1):
		for x in range(-n,n+1):
			var ici := p+Vector3(x*.2,0,z*.2)
			if nom=="bassin" and ici.distance_to(p)>.77: continue
			var m := t.exposition(ici)
			minimum = minf(minimum,m)
			maximum = maxf(maximum,m)
			for pas in [Vector3.RIGHT,Vector3.BACK]:
				var saut := absf(t.exposition(ici+pas*.2)-m)
				if saut>pire:
					pire = saut
					ou = ici
	print(nom," exposition ",minimum," à ",maximum," écart maximal à 20 cm ",pire," en ",ou)
	# Interpolation sur 50 cm : au plus 20/50 par axe, arrondi du monde compris.
	_verifier(pire<=.401,nom+" rupture à 20 cm")
	if nom=="Tunis" or nom=="Trois Meules":
		_verifier(minimum<.1 and maximum>.9,nom+" contrôle traversant un vrai toit")
	else:
		_verifier(minimum>.99,nom+" à découvert")


func _front() -> void:
	# Deux tranches contiguës du même front, y compris à l'heure des clichés.
	for i in 20000:
		ciel._meteo._graine.seed = i
		if ciel._meteo._tirage(3)==Temps.ORAGE and ciel._meteo._tirage(4)==Temps.ORAGE:
			ciel._tout_refaire(Heure.heure)
			return
	_verifier(false,"front introuvable")


const GRANDEURS := ["intensité","film","flaques","gouttes","voile","nuages","vent","soleil",
	"lumière diffuse","halo","étoiles","brume","zénith","horizon","astre","lumière directe",
	"ambiance","œil","exposition","couverture","cirrus","sable","prévision","nuit",
	"lampes","eau","lumière du sol","milieu","ciel","nuage","ombre","nappe"]

func _mesures() -> PackedFloat64Array:
	var j := ciel.jour
	var m := ciel._meteo
	var eau: Vector4 = pluie.rideau.get_shader_parameter(&"etat_av")
	return PackedFloat64Array([pluie.intensite,pluie.mouille,pluie.flaques,pluie.gouttes.amount_ratio,
		m.voile,m.couche,m.vent,j.force/7.4,j.hemi/1.5,j.halo,j.etoiles,j.brume/2.,
		j.zenith.get_luminance(),j.horizon.get_luminance(),j.astre.get_luminance(),
		ciel._astre.light_energy*PI/7.4,ciel._air.ambient_light_energy,
		ciel.pose,ciel._air.tonemap_exposure,m.air.x,m.air.y,m.air.z,m.air.w,j.nuit,
		ciel._lampes.allumage,eau.x,j.sol.get_luminance(),j.milieu.get_luminance(),
		j.ciel.get_luminance(),j.nuage.get_luminance(),j.dessous.get_luminance(),j.nappe])


func _cycle() -> void:
	_front()
	ciel._ouvrir_l_oeil()
	var avant := _mesures()
	var maxima := PackedFloat64Array()
	maxima.resize(avant.size())
	_verifier(avant.size()==GRANDEURS.size(),"métriques")
	var pire := 0.
	var ou := ""
	var debut := Time.get_ticks_usec()
	var calcul := 0
	for i in 5000:
		if i==3500: Heure.regler(0.)
		if i==3800: Heure.regler(13.)
		ciel._physics_process(.1)
		ciel._process(.1)
		var t := Time.get_ticks_usec()
		pluie._process(.1)
		calcul += Time.get_ticks_usec()-t
		if pluie.visible:
			var etat: Vector4 = pluie.rideau.get_shader_parameter(&"etat_av")
			_verifier(is_equal_approx(etat.x,pluie.intensite) and is_equal_approx(etat.y,pluie.mouille) and is_equal_approx(etat.z,pluie.flaques),"état des surfaces")
		var suite := _mesures()
		for j in suite.size():
			var saut := absf(suite[j]-avant[j])
			maxima[j] = maxf(saut,maxima[j])
			if saut>pire:
				pire = saut
				ou = "t=%.1f s, %s" % [i*.1,GRANDEURS[j]]
		avant = suite
		if i<599: _verifier(ciel._meteo.voile==0.,"chargement")
		if i==890: _verifier(ciel._meteo.voile>.4 and pluie.intensite==0.,"annonce")
		if i==1399: _verifier(absf(pluie.intensite-.5)<.02,"crescendo")
		if i==1649: _verifier(pluie.intensite>.99 and pluie.flaques>.5,"averse")
		if i==2450: _verifier(pluie.intensite>0. and pluie.intensite<1.,"décrue")
		if i==3300: _verifier(pluie.intensite==0. and pluie.mouille>.15 and ciel._meteo.voile==0.,"éclaircie")
	for i in maxima.size():
		if maxima[i]>.02 or i<7: print(GRANDEURS[i]," ",maxima[i])
	print("Variation sur 0,1 s ",pire," ",ou," CPU pluie ",calcul/5000.," µs par dixième, cycle ",Time.get_ticks_usec()-debut," µs")
	_verifier(pire<=.02,"variation temporelle "+ou)
	_verifier(pluie._repos>3000.,"deux averses dans l'heure")
	pluie._avancer(3000.)
	_verifier(not pluie.visible,"séchage")


func _arrivees(depart: Vector3, route: Vector3) -> void:
	pluie._arrivee(depart)
	pluie._repos = 0.
	pluie._passe = false
	pluie._sursis = 0.
	ciel._meteo.air = Temps.ORAGE
	pluie._avancer(58.)
	pluie._arrivee(route)
	for i in 590: pluie._avancer(.1)
	_verifier(pluie.intensite==0.,"voyage en pleine annonce")
	var limite := REGION.lieu()
	var bord := Vector3(limite.x+limite.z,0,limite.y)
	pluie._arrivee(bord+Vector3.RIGHT)
	for i in 590: pluie._avancer(.1)
	pluie._arrivee(bord-Vector3.RIGHT)
	for i in 590: pluie._avancer(.1)
	_verifier(pluie.intensite==0.,"entrée à pied")
	for i in 50: pluie._avancer(.1)
	_verifier(pluie.intensite>0.,"reprise de l'annonce")
	Heure.regler(9.)
	var avant := pluie.intensite
	pluie._avancer(.1)
	_verifier(absf(pluie.intensite-avant)<.02,"saut d'heure en pleine pluie")


func _passants() -> void:
	var public := Foule.new()
	var passant := Temoin.new()
	add_child(passant)
	public.gens.append(passant)
	pluie._foule = public
	passant.global_position = lieu.origin
	pluie._regards()
	_verifier(passant.delai_vue==0.,"passant à couvert")
	passant.global_position = lieu*Vector3(4.,0.,4.6)
	passant.occupe = true
	pluie._regards()
	_verifier(passant.delai_vue==0.,"passant occupé")
	passant.occupe = false
	pluie._regards()
	_verifier(passant.hauteur_vue>0.,"premières gouttes")
	var premier := passant.delai_vue
	for i in 420: pluie._avancer(.1)
	_verifier(passant.hauteur_vue<0. and passant.delai_vue>premier,"regard en pleine pluie")
	pluie._foule = null
	public.free()
	# Ce témoin n'a pas de squelette pour recevoir le geste et son accessoire.
	var objet := passant.geste.get(&"_objet") as Node
	if objet and not objet.get_parent(): objet.free()
	var relais := passant.geste.get(&"relais") as Node
	if relais and not relais.get_parent(): relais.free()
	passant.geste.free()
	passant.free()


func _verifier(ok: bool, nom: String) -> void:
	if not ok:
		if defauts<10: printerr("ÉCHEC pluie ",nom)
		defauts += 1


func _images(eau: Vector3) -> void:
	_front()
	var serie := OS.get_cmdline_user_args().has("--serie")
	if serie:
		var centre := REGION.lieu()
		var pied := Vector3(centre.x,Monde.hauteur(centre.x,centre.y),centre.y)
		_cadrer(pied+Vector3(7,1.8,3),pied+Vector3(-10,2.7,-8),61.)
		ciel._ouvrir_l_oeil()
	pluie._sursis = 0.
	var pose := ciel.pose
	for i in 1001:
		if i>0:
			pluie._avancer(.1)
			if serie: ciel._physics_process(.1)
			ciel._process(.1)
		if serie and i%200==0:
			pluie._process(0.)
			print("Averse ",i/10," s ",ciel._meteo.voile," ",pluie.intensite," ",pluie.mouille," ",pluie.flaques," ",ciel._air.tonemap_exposure)
			await _photo("averse-%03d"%(i/10))
	if serie: return
	pluie.mouille = 1.
	pluie.flaques = 1.
	pluie._avancer(.01)
	ciel.pose = pose
	ciel._ouvrir()
	pluie._process(0.)
	await _photo("bassin-apres")
	var centre := REGION.lieu()
	var m: Array = REGION.maisons[0]
	var maison := Vector3(centre.x+m[0],Monde.hauteur(centre.x,centre.y),centre.y+m[1])
	_cadrer(maison+Vector3(2.,16.,3.),maison+Vector3.UP*2.,56.)
	ciel._ouvrir_l_oeil()
	pluie._process(0.)
	await _photo("maison")
	print("Bassin ",eau)
