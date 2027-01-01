extends EssaiBase
## node outils/godot.mjs lancer res://foule/outils/essai_contacts.tscn 360
## Même physique et mêmes corps que dans Tunis, sans peuplement, sur dalle plane.
const N := 40
const DT := 1.0/60
const ICI := Vector3(0,250,0)
const Etat := PassantFoule.Etat
var f: Foule
var h: Heros
var p: PassantFoule
var pieds := Vector2i()
var appui := Vector2i(-1,-1)
var debut := PackedVector3Array([Vector3.ZERO,Vector3.ZERO])
var mesure := false
var glisse := 0.0
var derapes := 0
var compte := Vector2i.ZERO
var poses := 0
var ecarts := 0
var traversees := 0
var reprises := 0
var chocs := Vector3i.ZERO
var trace := "--trace" in OS.get_cmdline_user_args()
var pas_libres := 0
var immobiles := 0
var deviations := 0
var perte := 0.0
var scene := 0
var jeu_panier := 0.0
var prises := 0
var pertes := 0

func _derouler() -> void:
	Reglages.qualite = 0 if "--basse" in OS.get_cmdline_user_args() else 2
	bloc(ICI+Vector3(0,-0.5,-21),Vector3(25,1,62))
	var region := NavigationRegion3D.new()
	var nav := NavigationMesh.new()
	nav.vertices = PackedVector3Array([Vector3(-8,0,-8),Vector3(8,0,-8),Vector3(8,0,8),Vector3(-8,0,8)])
	nav.add_polygon(PackedInt32Array([0,1,2,3]))
	region.navigation_mesh = nav
	region.position = ICI
	add_child(region)
	h = load("res://heros/heros.tscn").instantiate()
	add_child(h)
	f = Foule.new()
	add_child(f)
	h.camera.set_process(false)
	h.camera.make_current()
	for i in N:
		var s := f.gens[i].corps.squelette
		s.skeleton_updated.connect(_lire.bind(s))
		pieds = Vector2i(s.find_bone("piedG"),s.find_bone("piedD"))
	await _longer(1.0)
	await _longer(0.6)
	var serie := range(N)
	if "--bref" in OS.get_cmdline_user_args():
		# Conserver les deux distances et les trois modes, un quart des silhouettes.
		serie = [0,1,3,5,8,14,18,23,26,31]
	var n := serie.size()
	for essai in 3:
		scene = essai
		for i in serie:
			p = f.gens[i]
			await _percuter(i,essai)
		print("Série ",essai," contacts ",chocs[essai]," dérive cumulée max mm ",glisse*1000)
	voir("déplacements sans contact",ecarts==0,ecarts)
	voir("route coupée, marche, course",chocs==Vector3i(n,n,n),chocs)
	voir("traversées",traversees==0,traversees)
	voir("retours à l'activité",reprises==n*3,reprises)
	voir("appuis, dérives ≥ 2 cm, maximum mm",poses>n*3 and derapes==0,[poses,derapes,glisse*1000])
	voir("panier, prises au choc, pertes et jeu maximal en mm",prises>0 and pertes==0 and jeu_panier<0.02,[prises,pertes,jeu_panier*1000])
	voir("vendeurs et assis restés à leur poste",immobiles*N==16*n,immobiles)
	voir("pas de rattrapage",pas_libres*N>=60*n,pas_libres)
	voir("déviations du héros, perte maximale m/s",deviations*N>=70*n and perte>2,[deviations,perte])
	bloc(ICI+Vector3(0,1,-0.42),Vector3(4,2,0.2))
	await _mur()
	finir()

func _installer(de: Vector3) -> void:
	lacher()
	h.global_transform = Transform3D(Basis.IDENTITY,de)
	h.velocity = Vector3.ZERO
	h.camera.lacet = 0
	h.camera.global_position = ICI+Vector3(2.4,1.3,1.6)
	h.camera.look_at(ICI+Vector3.UP)
	(h.corps as CorpsAnime).reinitialiser()
	h.reset_physics_interpolation()

func _longer(x: float) -> void:
	_installer(ICI+Vector3.BACK*2)
	for i in N:
		var g := f.gens[i]
		g.poste = ICI+Vector3(x,0,-i)
		g.paraitre(g.poste,PI/2)
		g.etat = Etat.PAUSE
		g.attente = 90
		g.poser(&"attendre")
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for k in 510:
		await get_tree().physics_frame
		f._tour += 1
		f._suivre_barq(DT)
		for i in N:
			var g := f.gens[i]
			if absf(g.position.z-h.position.z)<4:
				g.vivre(DT)
			if g.position!=g.poste or g.s_ecarte():
				ecarts+=1
			if a_plat(g.position,h.position)<0.585:
				traversees+=1
	lacher()
	voir("40 passants longés à %.2f m"%x,h.position.z < -40 and ecarts==0,h.position.z)
	for i in N:
		f.gens[i].ranger()

func _percuter(i: int, mode: int) -> void:
	_installer(ICI+Vector3(0,0,1.65))
	var coupe := mode==0
	var fixe := not coupe and i%5==0
	var de := ICI+Vector3(-0.88 if coupe else 0.11,0,0)
	if i==31:
		p.geste.style.objet = &"panier"
		p.geste.equiper()
	p.paraitre(de,-PI/2 if coupe else PI)
	p.etat = Etat.MARCHE if coupe else (Etat.VENDEUR if fixe else Etat.PAUSE)
	p.assis = fixe and i%10==0
	p.attente = 20
	p.poser(&"debout" if coupe else (&"assis" if p.assis else &"ecouter"))
	var avant := p.etat
	var pose := p.corps.pose
	var charge := p.geste._charge
	var touche := false
	var revenu := false
	var perdu := false
	var premier := -1
	var vitesse := 0.0
	var depart := ICI
	var pousse := false
	var derive := 0.0
	var trajectoire := true
	appui = Vector2i(-1,-1)
	for k in range(-24,100):
		await get_tree().physics_frame
		f._tour+=1
		f._suivre_barq(DT)
		if k==0:
			mesure = not p.assis
			Input.action_press(&"avancer")
			if mode==2:
				Input.action_press(&"courir")
		if coupe and k==0:
			p.marcher_vers(ICI+Vector3.RIGHT*5)
			p.allure = 1.25
			p.lien.allure = 1.0
		if coupe and k<0:
			p._immobile(DT)
		else:
			p.vivre(DT)
		if k<0:
			continue
		if sabote and k==1:
			p.position.x+=0.12
		var contact := _contact(h,p) or (coupe and _contact(p,h))
		if not touche and not contact and coupe and (absf(p.position.z)>0.001 or p.s_ecarte()):
			trajectoire = false
		if not touche and contact and p.corps.equilibre._impact>0:
			touche = true
			chocs[mode]+=1
			premier = k
			perte = maxf(perte,vitesse-h.get_real_velocity().length())
			depart = p.position
			lacher()
		if not touche and not coupe and a_plat(p.position,de)>0.001:
			ecarts+=1
		if a_plat(p.position,h.position)<0.585:
			traversees+=1
		if touche:
			derive = maxf(derive,absf(h.position.x))
			if p.corps.equilibre._impact<=0 and k>premier+3:
				revenu = p.etat==avant and p.corps.pose==pose and p.geste._charge==charge and (p.velocity.x>0.3 and p.agent.target_position==ICI+Vector3.RIGHT*5 if coupe else p.attente<20 or fixe)
			if a_plat(p.position,depart)>0.045:
				pousse = true
		vitesse = h.get_real_velocity().length()
		if p.geste._charge!=charge:
			perdu = true
	mesure = false
	ecarts += int(not trajectoire)
	reprises += int(revenu and not perdu)
	if not coupe:
		deviations += int(derive>0.01)
		immobiles += int(fixe and p.position==de)
		pas_libres += int(not fixe and pousse)
	p.ranger()
	lacher()

func _contact(c: CharacterBody3D, autre: CharacterBody3D) -> bool:
	for i in c.get_slide_collision_count():
		var heurt := c.get_slide_collision(i)
		for j in heurt.get_collision_count():
			if heurt.get_collider(j)==autre:
				return true
	return false

func _lire(s: Skeleton3D) -> void:
	if not mesure or p.corps.squelette!=s:
		return
	if p.geste._charge==&"panier" and p.corps.equilibre._impact>0:
		if not p.geste._objet.is_visible_in_tree():
			pertes+=1
		for j in 2:
			var bras := p.geste.fixe if j==0 else p.geste.libre
			var paume := s.get_bone_global_pose(bras.main)*Vector3(0,-0.076,0)
			var anse := p.geste._objet.transform*Vector3(0.17*bras.cote,0,0)
			jeu_panier = maxf(jeu_panier,paume.distance_to(anse)*p.corps.echelle)
			prises+=1
	for i in 2:
		var t := s.global_transform*s.get_bone_global_pose(pieds[i])
		var a := t*PiedsAuSol.TALON
		var b := t*PiedsAuSol.PLANTE
		var q := a if a.y<b.y else b
		var point := int(a.y>=b.y)
		if q.y>ICI.y+0.012:
			appui[i] = -1
		elif appui[i]!=point:
			appui[i] = point
			debut[i] = q
			compte[i] = 0
			poses+=1
		else:
			var d := a_plat(q,debut[i])
			if trace and d>maxf(0.012,glisse):
				print("glisse ",scene," ",p.numero," ",i," ",d," ",q," depuis ",debut[i]," ancre ",p.corps._pieds._pose[i]," ",p.corps._pieds.recuperation," ",p.corps._pied)
			if d>=0.02 and not compte[i]:
				compte[i] = 1
				derapes+=1
			glisse = maxf(glisse,d)

func _mur() -> void:
	_installer(ICI+Vector3.BACK*2)
	p.paraitre(ICI,PI)
	p.etat=Etat.PAUSE
	p.attente=10
	p.poser(&"attendre")
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	var ecart := 0.0
	var impacts := 0
	for k in 180:
		await get_tree().physics_frame
		p.vivre(DT)
		ecart = maxf(ecart,p.position.distance_to(ICI))
		impacts+=int(p.corps.equilibre._impact>0.46)
	lacher()
	voir("dos au mur, déplacement maximal et impulsions",ecart<0.001 and impacts==1,[ecart,impacts])
