extends "res://foule/outils/photos_postures.gd"
## VUES, Forward+, --fixed-fps 30. 1 homme et femme, 2 ancien et enfant,
## 3 repos, 4 rue sur 30 s, 5 de face. Même ambiance et même œil que la balade.
const NOMS := ["homme","femme","ancien","enfant"]
const SUJETS := [16,31,28,14]
const FORMAT := Vector2i(424,720)
var axe: Vector3
var rive: Vector3
var point: Vector3
var soleil: Lumiere

func _photos() -> void:
	Reglages.qualite = 2
	Reglages.appliquer(false)
	if partie==4:
		await _ruelle()
	else:
		await ouvrir(2)
		print("Ville prête à ",Time.get_ticks_msec()-debut)
		Monde.camera = cadre
		soleil = jeu.get_node(^"Lumiere")
		await installer("ruelle",10)
		var vue: Array = plan.get_value("cadrages","ruelle")
		point = _point(vue[1],Vector2.ZERO)
		point.y = Monde.SOL_TUNIS
		var rue := foule.rues.ici(point)
		axe = rue.axe
		rive = rue.travers
		point += rive*(-rue.ecart(point)-.64) + axe*5.2
		cadre.fov = 43
		cadre.near = .06
		# Sur le mètre de la prise, le figurant marche à vitesse imposée.
		# La ville, le sol, les habitants alentour et les habits restent en jeu.
		soleil._tout_refaire(Heure.heure)
		print("Repère ",point," ",axe," ",rive," Belle ",Reglages.qualite," heure ",Heure.heure)
		if partie==3:
			await _poses()
		elif partie==5:
			await _face()
		else:
			for i in range((partie-1)*2,partie*2):
				await _cycle(i)
	print("VERDICT rue ",partie," ","OK" if not echecs and prises>0 else "ÉCHEC"," ",prises," images en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(echecs>0 or not prises))

func _placer(p: PassantFoule, direction: Vector3, recul: float) -> void:
	var centre := p.position+Vector3.UP*(.88*p.corps.echelle)
	var oeil := p.position+direction*recul+Vector3.UP*1.58
	cadre.look_at_from_position(oeil,centre)
	cadre.reset_physics_interpolation()
	soleil._ouvrir_l_oeil()

func _avancer(p: PassantFoule, dt: float, v: float) -> void:
	p.corps.voisin = true
	p.position += axe*(dt*v)
	p.geste.avancer(dt)
	p.corps.animer(Vector3.FORWARD*v,true,dt)

func _sujet(i: int) -> PassantFoule:
	var p := _passant(SUJETS[i],point-axe*2.35,&"baton" if i==2 else &"libre")
	p.rotation.y = PlaceFoule._vers(p.position,p.position+axe)
	return p

# Ne pas masquer les passants. Comme pour une prise en rue, choisir
# un moment où la ligne de vue n'est pas coupée pendant le pas suivant.
func _attendre(vers: Vector3) -> void:
	for tour in 60:
		var libre := true
		for passant in foule.gens:
			if not passant.visible:
				continue
			var segment := Geometry3D.get_closest_point_to_segment(passant.position,point-axe*1.1,point+axe*1.2)
			var ecart := passant.position-segment
			if ecart.dot(vers)<-.9:
				continue
			var la := Geometry3D.get_closest_point_to_segment(ecart,Vector3.ZERO,vers*3.)
			if la.distance_squared_to(ecart)<1.9:
				libre = false
				break
		if libre:
			break
		await pas(4)

func _cycle(i: int) -> void:
	await _attendre(rive)
	var p := _sujet(i)
	var c := p.corps
	var v := (1.07 if i==2 else 1.34)*c.echelle
	var allure := minf(v*c.longueur/c.echelle,1.12 if c.pas_robe else 2.)
	var periode := CorpsAnime.foulee(maxf(.8,allure))*c.echelle/v
	var distance := 2.91*c.echelle
	feuille = Image.create_empty(FORMAT.x*4,FORMAT.y*2,false,Image.FORMAT_RGB8)
	var dt := periode/48
	_placer(p,rive,distance)
	for j in 55:
		_avancer(p,dt,v)
		await get_tree().process_frame
	# Rejoindre le talon gauche, puis avancer d'un huitième de cycle.
	while c._attente>.000001:
		_avancer(p,dt,v)
		await get_tree().process_frame
	var reste := (1.-c._cycle)*periode
	var n := maxi(6,ceili(reste/(6*dt))*6)
	for j in n:
		_avancer(p,reste/n,v)
		await get_tree().process_frame
	for k in 8:
		if k>0:
			for j in 6:
				_avancer(p,dt,v)
				await get_tree().process_frame
		_placer(p,rive,distance)
		if absf(wrapf(c._cycle-k*.125,-.5,.5))>.002:
			echecs += 1
		print(NOMS[i]," ",k," cycle ",snappedf(c._cycle,.001)," ",p.position," exposition ",soleil.pose)
		await _prendre(FORMAT,Vector2i(k%4,k>>2))
	_fin("cycle-"+NOMS[i])
	p.ranger()
	p.queue_free()

func _face() -> void:
	feuille = Image.create_empty(FORMAT.x*4,FORMAT.y,false,Image.FORMAT_RGB8)
	for i in 4:
		await _attendre(axe)
		var p := _sujet(i)
		_placer(p,axe,2.85)
		for j in 45+i*3:
			_avancer(p,1./30.,1.26*p.corps.echelle)
			await get_tree().process_frame
		_placer(p,axe,2.85*p.corps.echelle)
		await _prendre(FORMAT,Vector2i(i,0))
		p.ranger()
		p.queue_free()
	_fin("face")

func _poses() -> void:
	feuille = Image.create_empty(FORMAT.x*4,FORMAT.y*2,false,Image.FORMAT_RGB8)
	var profils := [25,31,16,34,32,28,30,29]
	for i in 8:
		var p := _passant(profils[i],point,&"libre")
		p.corps.voisin = true
		p.rotation.y = PlaceFoule._vers(point,point+axe)
		p.etat = PassantFoule.Etat.PAUSE
		p.attente = 60
		p.poser(&"attendre")
		p.geste.repos.changer(p,i,true)
		_placer(p,(axe+rive*.26*p.geste.repos._cote).normalized(),2.85*p.corps.echelle)
		for j in 24:
			await get_tree().physics_frame
			p.geste.avancer(.05)
			p._immobile(.05)
		await _prendre(FORMAT,Vector2i(i%4,i>>2))
		p.ranger()
		p.queue_free()
	_fin("attitudes")
