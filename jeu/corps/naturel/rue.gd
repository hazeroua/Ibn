extends "res://foule/outils/photos_rue.gd"
## Une petite troupe à l'échelle de la rue choisie dans vie.cfg.
const Lecture := preload("res://corps/naturel/lecteur.gd")
const Objets := preload("res://foule/gestes/objets.gd")
const IDENTITES := [25,32,27,31,30,28,29,14]
const ANCIENS := [&"attendre",&"parler",&"ecouter",&"debout",&"debout",&"attendre",&"assis_siege",&"attendre"]
const NOUVEAUX := [&"Idle_Loop",&"Idle_Talking_Loop",&"Idle_No_Loop",&"marche_25",&"Walk_Carry_Loop",&"Idle_Loop",&"Sitting_Idle_Loop",&"Idle_No_Loop"]
var gens: Array[PassantFoule]=[]
var joueurs: Array[Lecture]=[]
var lieux: Array[Vector3]=[]
var charge: MeshInstance3D
var args := OS.get_cmdline_user_args()
var apercu := false

func _ready() -> void:
	apercu=dossier.is_empty() or "--vivant" in args
	if dossier.is_empty(): dossier=ProjectSettings.globalize_path("res://../.moteur/revue/naturel")
	super._ready()

func _photos() -> void:
	if not sans_ecran:
		var fenetre := get_window()
		fenetre.mode=Window.MODE_WINDOWED
		fenetre.position=Vector2i(-4000,-4000)
		fenetre.size=Vector2i(1280,720) if "--film" in args else Vector2i(1920,1080)
	Reglages.qualite=2
	Reglages.appliquer(false)
	await ouvrir(2)
	Monde.camera=cadre
	soleil=jeu.get_node(^"Lumiere")
	await installer("ruelle",10.)
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false): n.hide()
	foule.process_mode=Node.PROCESS_MODE_DISABLED
	foule.hide()
	Monde.heros.hide()
	if Monde.barq: Monde.barq.hide()
	var vue: Array=plan.get_value("cadrages","ruelle")
	point=_point(vue[1],Vector2.ZERO)
	point.y=Monde.SOL_TUNIS
	var rue := foule.rues.ici(point)
	axe=rue.axe
	rive=rue.travers
	point+=rive*(-rue.ecart(point)-.2)+axe*5.2
	print("Rue ",point," axe ",axe," rive ",rive," largeur ",rue.largeur," à ",Time.get_ticks_msec()-debut)
	get_window().scaling_3d_scale=1.
	cadre.near=.035
	cadre.far=1200.
	soleil._tout_refaire(Heure.heure)
	_decor()
	_cadre()
	_creer()
	if not sans_ecran:
		if apercu:
			_neuf()
			await _vivre()
		elif "--couches" in args:
			_neuf()
			await _couches()
		elif "--film" in args:
			await _tourner()
		else:
			await _images()
	else:
		_neuf()
		_avancer_tous(.03)
	print("Fin ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit()

func _ici(x: float,z: float,h:=0.) -> Vector3:
	return point+rive*x+axe*z+Vector3.UP*h

func _decor() -> void:
	Objets.preparer()
	for x: float in [-.11,.11]:
		_bois(_ici(1.52+x,.89,.385),.21,1.5,.073)
	for z: float in [.32,1.46]:
		_bois(_ici(1.52,z,.19),.37,.083,.38)
	_bois(_ici(-1.42,-.97,.76),.6,1.18,.076)
	for x: float in [-1.63,-1.21]:
		for z: float in [-1.42,-.52]:
			_bois(_ici(x,z,.365),.081,.078,.73)
	for k in 3:
		var bol := MeshInstance3D.new()
		bol.mesh=Objets.formes[&"pain" if k==1 else &"plier"]
		bol.position=_ici(-1.42,-1.34+k*.38,.81 if k==1 else .92)
		bol.rotation.y=atan2(axe.x,axe.z)+k*.13
		add_child(bol)

func _bois(p: Vector3,x: float,z: float,h: float) -> void:
	var m := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size=Vector3(x,h,z)
	var bois := ShaderMaterial.new()
	bois.shader=preload("res://corps/couture/outils/bois.gdshader")
	b.material=bois
	m.mesh=b
	m.position=p
	m.rotation.y=atan2(axe.x,axe.z)
	add_child(m)

func _creer() -> void:
	seed(1347)
	var places := [Vector3(-1.48,1.93,.56),Vector3(-1.94,-.87,2.08),Vector3(-1.59,-2.17,-.29),
		Vector3(.52,1.36,-.01),Vector3(-.34,.97,.026),Vector3(1.01,-.39,.26),Vector3(1.52,.89,-1.91),Vector3(.22,-1.04,.47)]
	for i in 8:
		var v: Vector3=places[i]
		var depart := _ici(v.x,v.y)
		lieux.append(depart)
		var p := PassantFoule.new()
		add_child(p)
		var n: int=IDENTITES[i]
		var options := preload("res://corps/couture/personne.gd").tenue_de_rue(Foule.PROFILS,n,Foule.METIERS)
		if i==1: options.dessus=false
		if i==5: options.dessus=true
		p.preparer(n,options)
		p.paraitre(depart,0.)
		p.poser(&"debout")
		p.geste.equiper(&"",&"ballot" if i==4 else &"libre")
		p.geste.amorcer()
		p.rotation.y=PlaceFoule._vers(depart,depart+axe*cos(v.z)+rive*sin(v.z))
		p.etat=PassantFoule.Etat.MARCHE if i in [3,4] else PassantFoule.Etat.PAUSE
		p.attente=60.
		p.assis=i==6
		p.siege=p.assis
		p.corps.poser(ANCIENS[i])
		if i in [0,5,7]: p.geste.repos.changer(p,i,true)
		gens.append(p)
	for i in 8:
		var p := gens[i]
		p.corps.voisin=true
		if i in [1,2]: p.voir(gens[3-i].tete(),60.)
		if i==4: p.voir(p.position+axe*4.+Vector3.UP*1.22,60.)
		if i==7: p.voir(gens[1].tete(),60.)
		if i==5: p.voir(gens[6].tete(),60.)
		if i==6: p.voir(gens[5].tete(),60.)
		for j in 28:
			p.geste.avancer(.05)
			p.corps.animer(Vector3.FORWARD*(1.15 if i in [3,4] else 0.),true,.05)
		p.reset_physics_interpolation()

func _neuf() -> void:
	for i in 8:
		var p := gens[i]
		p.geste._objet.hide()
		p.corps.squelette.get_node("Pans").banc=0.
		p.corps.pose=&"assis_siege" if i==6 else &"debout"
		var l := Lecture.new()
		l.installer(p.corps)
		l.complet=true
		l.regard=not "--sans-regard" in args
		l.sol=not "--sans-sol" in args
		l.souffle=not "--sans-souffle" in args
		l.choc=not "--sans-choc" in args
		l.prise=not "--sans-prise" in args
		l.tissu.actif=not "--sans-tissu" in args
		if i==7: l.miroir=false
		l.jouer(NOUVEAUX[i])
		joueurs.append(l)
		if i==4:
			charge=MeshInstance3D.new()
			charge.mesh=Objets.formes[&"ballot"]
			l.os.add_child(charge)
		for j in 14: l.avancer(.025,1. if i in [3,4] else 0.)
	_avancer_tous(.001)

func _avancer_tous(dt: float) -> void:
	for i in 8:
		var l := joueurs[i]
		l.avancer(dt,1. if i in [3,4] else 0.)
	joueurs[4].porter(charge)

func _cadre() -> void:
	cadre.fov=36.
	cadre.look_at_from_position(_ici(.30,5.97,1.57),_ici(-.08,0,.9))
	cadre.reset_physics_interpolation()
	soleil._ouvrir_l_oeil()

func _photo(nom: String) -> void:
	cadre.reset_physics_interpolation()
	await get_tree().process_frame
	for i in (3 if premier else 2):
		RenderingServer.force_draw(false,1./60)
	premier=false
	var vue := get_viewport().get_texture().get_image()
	if vue.save_jpg(dossier.path_join(nom+".jpg"),.98)!=OK: push_error(nom)
	print(nom," ",vue.get_size()," ",Time.get_ticks_msec()-debut)

func _images() -> void:
	for a in args:
		if a.begins_with("--sans-") or a=="--avec-choc":
			_neuf()
			if a.ends_with("-choc"):
				joueurs[0].impact=.9
				_avancer_tous(.02)
			await _photo(a.substr(2))
			return
	await _photo("avant")
	var initial := gens[0]
	cadre.fov=28.
	cadre.look_at_from_position(initial.position+axe*.32+rive*.924+Vector3.UP*.195,initial.position+Vector3.UP*.112)
	await _photo("pied-avant")
	await _au_soleil("pied-soleil-avant")
	_cadre()
	_neuf()
	await _photo("apres")
	var p := gens[0]
	cadre.fov=28.
	cadre.look_at_from_position(p.position+axe*.32+rive*.924+Vector3.UP*.195,p.position+Vector3.UP*.112)
	await _photo("pied")
	await _au_soleil("pied-soleil")
	var s := joueurs[0].os
	print("Pied ",s.get_node("Pans").niveau," sol ",p.position.y," base ",s.global_position.y," talons ",s.to_global(s.get_bone_global_pose(30)*Vector3(0,-.085,.055)).y," ",s.to_global(s.get_bone_global_pose(54)*Vector3(0,-.085,.055)).y)
	await _mains()
	await _marche()
	await _contacts()

func _au_soleil(nom: String) -> void:
	var p := gens[6]
	var vers := p.position-p.global_basis.z*.46+Vector3.UP*.096
	cadre.fov=27.
	cadre.look_at_from_position(vers+axe*.96+rive*.21+Vector3.UP*.24,vers)
	soleil._ouvrir_l_oeil()
	await _photo(nom)

func _case(image: Image,taille: Vector2i,col: int,ligne: int) -> void:
	cadre.reset_physics_interpolation()
	soleil._ouvrir_l_oeil()
	await get_tree().process_frame
	RenderingServer.force_draw(false,1./60)
	var vue := get_viewport().get_texture().get_image()
	vue.convert(Image.FORMAT_RGB8)
	var large := mini(vue.get_width(),vue.get_height()*taille.x/taille.y)
	var bloc := Vector2i(large,large*taille.y/taille.x)
	var c := vue.get_region(Rect2i((vue.get_size()-bloc)/2,bloc))
	c.resize(taille.x,taille.y,Image.INTERPOLATE_LANCZOS)
	image.blit_rect(c,Rect2i(Vector2i.ZERO,taille),Vector2i(col,ligne)*taille)

func _mains() -> void:
	var taille := Vector2i(680,508)
	var image := Image.create_empty(taille.x*2,taille.y*2,false,Image.FORMAT_RGB8)
	var serie := [0,1,4,6,7,5,3,2]
	for k in 8:
		var i: int=serie[k]
		var s := joueurs[i].os
		var os := 12 if k in [0,2,4,6] else 36
		var main := s.get_bone_global_pose(os)
		var cible := s.to_global(main*Vector3(0,-.071,0))
		var cote := -1. if os==12 else 1.
		var dir := Vector3(cote*.71,.23,-.52)
		if i==6 or i==1: dir=Vector3(cote*.68,.55,-.58)
		if i==5: dir=Vector3(.45,.23,-.52)
		if i==3: dir=Vector3(-.26,.24,-.87)
		if i==4: dir=Vector3(-.70,.29,-.77)
		if i==6: dir=Vector3(.57,.646,-.255)
		cadre.fov=24.
		cadre.look_at_from_position(cible+gens[i].basis*dir*.94,cible)
		await _case(image,taille,k%2,(k%4)/2)
		if k==3 or k==7:
			image.save_jpg(dossier.path_join("mains.jpg" if k==3 else "controle.jpg"),.98)

func _marche() -> void:
	var taille := Vector2i(318,594)
	var image := Image.create_empty(6*taille.x,2*taille.y,false,Image.FORMAT_RGB8)
	var p := gens[3]
	var l := joueurs[3]
	p.position=_ici(0.,2.85)
	for j in [0,4]: gens[j].position=lieux[j]-axe*2.1
	l.sol=false
	l.regard=false
	cadre.fov=44.
	for i in 6:
		l.lecteur.seek(l.lecteur.current_animation_length*i/6.,true)
		l.avancer(.001)
		var centre := p.position+Vector3.UP*.86*p.corps.echelle
		for j in 2:
			var dir := p.global_basis.x if j==0 else -p.global_basis.z
			cadre.look_at_from_position(centre+dir*2.59*p.corps.echelle+Vector3.UP*.07,centre)
			await _case(image,taille,i,j)
	image.save_jpg(dossier.path_join("marche.jpg"),.98)

const IPS := 24
func _jouer_image(i: int,t: float) -> void:
	if i==0 or i==15*IPS:
		for j in [3,4]: gens[j].corps._pieds.oublier()
	if i==3*IPS: joueurs[7].jouer(&"Idle_Loop")
	if i==4*IPS:
		gens[7].voir(gens[1].tete(),5.)
	if i==6*IPS:
		joueurs[1].jouer(&"Idle_Loop")
		joueurs[2].jouer(&"Idle_Talking_Loop")
	if i==8*IPS:
		gens[0].voir(gens[7].tete(),2.5)
		gens[7].voir(gens[0].tete(),2.5)
	if i==9*IPS: joueurs[5].jouer(&"Idle_No_Loop")
	if i==10*IPS:
		joueurs[0].impact=.74
	if i==11*IPS:
		gens[6].voir(gens[5].tete(),5.)
		gens[5].voir(gens[6].tete(),5.)
		joueurs[6].jouer(&"Sitting_Talking_Loop")
	if i==14*IPS: joueurs[6].jouer(&"Sitting_Idle_Loop")
	var marche := fmod(t,15.)
	for j in [3,4]:
		var vitesse := (.912 if j==3 else .746)*gens[j].corps.echelle*joueurs[j].vitesse
		gens[j].position=lieux[j]+axe*(vitesse*minf(6.,marche)+((1.29 if j==3 else -.33) if t>=15. else -.78))
	_avancer_tous(1./IPS)


func _tourner() -> void:
	var debut_image := 0
	var fin_image := 20*IPS
	for a in args:
		if a.begins_with("--de="): debut_image=int(a.get_slice("=",1))
		if a.begins_with("--a="): fin_image=int(a.get_slice("=",1))
	_neuf()
	var repertoire := dossier.path_join("ruban")
	DirAccess.make_dir_recursive_absolute(repertoire)
	# Rejouer le même départ à chaque bobine, y compris les fondus
	# et l'inertie des regards. Aucun saut d'horloge entre les prises.
	for i in fin_image:
		var t := float(i)/IPS
		_jouer_image(i,t)
		if i<debut_image:
			_plan(t)
			await get_tree().process_frame
			continue
		if Time.get_ticks_msec()-debut>49200:
			print("Reprise à ",i)
			return
		_plan(t)
		cadre.reset_physics_interpolation()
		soleil._ouvrir_l_oeil()
		await get_tree().process_frame
		RenderingServer.force_draw(false,1./IPS)
		var vue := get_viewport().get_texture().get_image()
		if vue.save_jpg(repertoire.path_join("%04d.jpg"%i),.95)!=OK:
			push_error("Écriture interrompue")
			return
		if i%48==0: print("Image ",i," à ",Time.get_ticks_msec()-debut)

func _plan(t: float) -> void:
	var oeil: Vector3
	var vers: Vector3
	cadre.fov=36.
	if t<4.:
		oeil=_ici(.15-.09*t,5.3+.6*t,1.58)
		vers=_ici(.0,.73*t,.97)
	elif t<8.:
		oeil=_ici(.07,-.38-.12*(t-4.),1.56)
		vers=_ici(-1.61,-1.34,1.16)
		cadre.fov=51.
	elif t<11.:
		oeil=_ici(.26,2.65-.1*(t-8.),1.34)
		vers=_ici(-1.46,1.92,1.064+.052*(t-8.))
		cadre.fov=46.
	elif t<15.:
		oeil=_ici(-.44,1.74-.19*(t-11.),1.43)
		vers=_ici(1.24,.21,.97)
		cadre.fov=47.
	elif t<17.5:
		vers=gens[3].position+Vector3.UP*.85
		oeil=vers+rive*1.85+axe*1.56+Vector3.UP*.29
		cadre.fov=45.
	else:
		vers=gens[4].position+Vector3.UP*1.15
		oeil=vers+axe*2.35-rive*(.45+.32*(t-17.5))+Vector3.UP*.28
		cadre.fov=37.
	cadre.look_at_from_position(oeil,vers)

func _contacts() -> void:
	var p := gens[0]
	p.position=_ici(0.,2.8)
	p.rotation.y=PlaceFoule._vers(point,point+axe)
	gens[3].position=lieux[3]-axe*2.
	var l := joueurs[0]
	var taille := Vector2i(516,492)
	var image := Image.create_empty(taille.x*3,taille.y*2,false,Image.FORMAT_RGB8)
	l.sol=false
	l.regard=false
	for i in 6:
		var action: StringName=[&"Crouch_Idle_Loop",&"lieu/assis",&"lieu/priere",&"lieu/priere",&"lieu/priere",&"lieu/priere"][i]
		p.corps.pose=[&"debout",&"assis",&"priere",&"priere",&"priere",&"priere"][i]
		var t: float=[.26,.4,.18,.38,.55,.72][i]
		l.lecteur.stop()
		l.actuel=&""
		l.jouer(action,0.)
		for j in 8:
			l.lecteur.seek(l.lecteur.current_animation_length*t,true)
			l.avancer(.05)
			await get_tree().process_frame
		var cible := p.position+Vector3.UP*clampf(l.os.get_bone_global_pose(5).origin.y*.525,.4,.88)
		cadre.fov=51.
		cadre.look_at_from_position(cible+axe*1.78+rive*1.28+Vector3.UP*.59,cible)
		await _case(image,taille,i%3,i/3)
	image.save_jpg(dossier.path_join("contacts.jpg"),.98)

func _vivre() -> void:
	RenderingServer.render_loop_enabled=true
	var t := 0.
	var i := 0
	while t<20. and Time.get_ticks_msec()-debut<54000:
		await get_tree().process_frame
		t+=minf(.05,get_process_delta_time())
		while i<=floori(t*IPS):
			_jouer_image(i,i/float(IPS))
			i+=1
		_plan(t)

func _unhandled_key_input(e: InputEvent) -> void:
	if not e.is_pressed() or e.is_echo() or not e is InputEventKey: return
	for l in joueurs:
		match e.keycode:
			KEY_1: l.regard=not l.regard
			KEY_2: l.sol=not l.sol
			KEY_3: l.souffle=not l.souffle
			KEY_4: l.choc=not l.choc
			KEY_5: l.prise=not l.prise
			KEY_6: l.tissu.actif=not l.tissu.actif
			KEY_SPACE: l.impact=1.


## Chaque colonne garde le même instant et le même cadrage. Première
## ligne sans l'effet examiné, seconde ligne avec ce seul changement.
func _couches() -> void:
	var taille := Vector2i(394,432)
	var image := Image.create_empty(taille.x*6,taille.y*2,false,Image.FORMAT_RGB8)
	for k in 6:
		var i: int=[0,3,1,0,4,6][k]
		var p := gens[i]
		var l := joueurs[i]
		var s := l.os
		var os: int=[5,30,3,3,12,12][k]
		var centre := s.to_global(s.get_bone_global_pose(os).origin)
		var dir := Vector3(.35,.08,-.92)
		cadre.fov=27.
		match k:
			0:
				p.voir(gens[1].tete(),3.)
			1:
				# Observer le dégagement de la pointe au départ de l'appui.
				l.lecteur.seek(l.lecteur.current_animation_length*.19,true)
				centre=s.to_global(s.get_bone_global_pose(os).origin+Vector3(0,.01,-.065))
				dir=Vector3(-.69,.2,-.63)
			2,3:
				centre+=Vector3.UP*.135
				dir=Vector3(-1.,.04,-.41) if k==2 else Vector3(1.,.04,-.41)
				cadre.fov=37.
			4:
				centre=s.to_global(s.get_bone_global_pose(os)*Vector3(0,-.074,0))
				dir=Vector3(-.69,.24,-.78)
			5:
				centre=s.to_global(s.get_bone_global_pose(os)*Vector3(0,-.073,0))
				dir=Vector3(-.57,.64,-.28)
		cadre.look_at_from_position(centre+p.basis*dir,centre)
		var instant := l.lecteur.current_animation_position
		var temps := l.temps
		for ligne in 2:
			var oui := ligne==1
			match k:
				0: l.regard=oui
				1: l.sol=oui
				2: l.souffle=oui
				3: l.choc=oui
				4: l.prise=oui
				5: l.tissu.actif=oui
			for j in 12:
				l.temps=1. if k==2 else temps
				l.impact=.85 if k==3 else 0.
				l.lecteur.seek(instant,true)
				l.avancer(.025,1. if i in [3,4] else 0.)
				if i==4: l.porter(charge)
				await get_tree().process_frame
			await _case(image,taille,k,ligne)
	image.save_jpg(dossier.path_join("couches.jpg"),.98)
