extends Node3D
## Vérifier l'interface utilisée par la foule, la prière et la monture.
const Fabrique := preload("res://corps/couture/personne.gd")
const Plis := preload("res://corps/couture/pans.gd")
const PAS := 1.0/60
@onready var camera := Camera3D.new()
var erreurs := 0

func _ready() -> void:
	_controle.call_deferred()

func _exiger(ok: bool, texte: String) -> void:
	if not ok:
		push_error(texte)
		erreurs+=1

func _avancer(c: CorpsAnime,n: int,v: float=0.0) -> void:
	for i in n:
		c.position.z-=v*PAS
		c.animer(Vector3.FORWARD*v,true,PAS)
	await get_tree().process_frame
	await get_tree().process_frame

func _controle() -> void:
	add_child(camera)
	camera.position=Vector3(0,1.3,3)
	camera.make_current()
	var debut := Time.get_ticks_usec()
	Fabrique.precharger()
	print("TEST préchargement ",(Time.get_ticks_usec()-debut)*.001," ms")
	var octets := 0
	for carte: String in ["sillons","tissages"]:
		for im in (load(Corps.DOSSIER+carte+".res") as Planches).images:
			octets+=im.get_data_size()
	for peau in Fabrique._collection.values():
		var m := peau.get_meta(&"niveaux")[0] as ArrayMesh
		var fil := m.surface_get_material(0) as ShaderMaterial
		var relief := fil.get_shader_parameter(&"relief_cousu") as Texture2D
		octets+=relief.get_image().get_data_size()
	print("TEST ",Fabrique._collection.size()," tenues, textures ",octets," octets")
	_exiger(octets<25*1048576,"Budget des cartes")
	for profil: String in Fabrique.SECONDE:
		var coupes := {}
		for graine in 20:
			var essai := Fabrique.passant(graine,{"profil":profil})
			coupes[essai.get_meta(&"couture")]=true
			essai.free()
		_exiger(coupes.size()==2,"Variété "+profil)
	var berger := Fabrique.passant(674,{"metier":&"paysan","tenue":&"burnous","femme":false})
	_exiger(berger.get_meta(&"couture")=="paysan_berger","Burnous du berger")
	berger.free()
	for nom: String in ["marchand","porteuse","forgeron","porteur","apprenti","paysan","boulanger",
			"lettre","ancien","tisseuse","mere","fillette","garcon","heros"]:
		var c := Fabrique.heros() if nom=="heros" else Fabrique.passant(86,{"profil":nom})
		add_child(c)
		var s := c.squelette
		var p := s.get_node(^"Pans") as Plis
		_exiger(s.get_bone_count()==83 and s.find_bone(&"laine_0")==77 and s.find_bone(&"pan_0")==69,nom+" squelette")
		_exiger(c._distances==null and p.habit.visible,nom+" changement de maille")
		c.regarder(Vector3(.5,1.6,-1.7))
		await _avancer(c,30,1.15)
		c.rotation.y=PI
		await _avancer(c,20)
		for geste: StringName in CorpsAnime.ETATS:
			if geste==&"en_selle" and nom!="heros":
				continue
			c.poser(geste)
			await _avancer(c,42)
			_exiger(c.pose==geste,nom+" "+geste)
			if geste==&"assis" or geste==&"assis_siege" or geste==&"en_selle":
				var appui := p.selle if geste==&"en_selle" else (p.banc if geste==&"assis_siege" else p.tailleur)
				_exiger(appui>.96,nom+" mélange "+geste+" "+str(appui))
		c.poser(&"debout")
		c.set_meta(&"accroupi",true)
		await _avancer(c,36)
		_exiger(p.accroupi>.96,nom+" accroupi")
		c.set_meta(&"accroupi",false)
		for i in 4:
			camera.position.z=[3.0,7.8,15.0,35.0][i]
			await _avancer(c,32)
			_exiger(p.niveau==i,nom+" niveau "+str(i)+" reçu "+str(p.niveau))
			_exiger(c._drape.maille.visible!=p.habit.mesh.has_meta(&"fusion"),nom+" visage")
			for b in s.get_bone_count():
				_exiger(s.get_bone_global_pose(b).is_finite(),nom+" os "+str(b))
		camera.position.z=3
		c.queue_free()
		await get_tree().process_frame
		print("TEST gestes et distances ",nom)
	var orant := Node3D.new()
	orant.add_to_group(&"orant")
	add_child(orant)
	var meneur := Fabrique.passant(1,{"profil":"ancien"})
	orant.add_child(meneur)
	var autre := Node3D.new()
	add_child(autre)
	var invite := Fabrique.passant(2,{"profil":"ancien"})
	# Rejouer l'ordre du transfert de PriereFoule, sans intervention de
	# l'essai sur le choix de la tenue ni sur les liaisons de peau.
	for nom: NodePath in [^"Squelette/Chair",^"Squelette/Habit"]:
		var m := invite.get_node(nom) as MeshInstance3D
		m.owner=null
		m.get_parent().remove_child(m)
		m.scale=Vector3.ONE*invite.echelle
		autre.add_child(m)
		m.skeleton=m.get_path_to(meneur.squelette)
		if nom==^"Squelette/Chair" and not invite.get_node(^"Squelette/Habit").visible:
			meneur.partager_appuis(m)
	invite.free()
	var guide := meneur.squelette.get_node(^"Pans") as Plis
	for t: float in [0.0,7.0,14.0,22.0,34.0]:
		meneur.prier(t)
		autre.position.z=-t
		await _avancer(meneur,7)
		_exiger(meneur.rang and guide.rang.size()==2,"Rang incomplet")
		for surface in guide.rang:
			_exiger(surface.get_node(surface.skeleton)==meneur.squelette,"Perte du meneur")
		_exiger(guide.rang[1].visible and guide.rang[1].skin!=null,"Habit du rang absent")
	meneur.poser(&"assis")
	await _avancer(meneur,45)
	_exiger(guide.rang[1].get_blend_shape_value(1)>.96,"Tailleur du rang")
	orant.queue_free()
	autre.queue_free()
	await get_tree().process_frame
	await _reserve()
	print("TEST contrôle terminé, ",erreurs," écart(s)")
	get_tree().quit(int(erreurs>0))

func _reserve() -> void:
	var liste: Array[PassantFoule]=[]
	var delais := PackedInt32Array()
	for i in 48:
		var debut := Time.get_ticks_usec()
		var p := PassantFoule.new()
		p.corps=Fabrique.passant(i,Fabrique.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		Fabrique.Foulee.installer(p.corps)
		p.add_child(p.corps)
		p.numero=i
		p.profil=p.corps.get_meta(&"personne")
		p.position=Vector3((i%6-2.5)*.8,0,-.8-2.4*(i/6))
		add_child(p)
		# Comme dans PassantFoule.preparer, le nuancier des gestes et son
		# accessoire appartiennent tous deux au squelette.
		p.geste.installer(p)
		if p._obstacle and not p._obstacle.get_parent():
			p.add_child(p._obstacle)
		liste.append(p)
		delais.append(Time.get_ticks_usec()-debut)
	delais.sort()
	print("TEST entrée réserve médiane ",delais[24]," µs, p95 ",delais[45]," µs")
	for i in 12:
		for p in liste:
			p.corps.animer(Vector3.FORWARD,true,PAS)
		await get_tree().physics_frame
	var regie := get_viewport().get_meta(&"couture_foule") as Fabrique.Regie
	_exiger(regie.figures.size()==48,"Réserve incomplète")
	_compter(regie,"marche",regie.PLAFOND)
	liste[0].tramer(.625)
	await get_tree().process_frame
	await get_tree().process_frame
	_exiger(regie.panneaux[liste[0].corps].fondu.x==.625,"Fondu de l'habit")
	liste[0].tramer(.0)
	var qualite := Reglages.qualite
	for i in liste.size():
		var p := liste[i]
		p.position=Vector3((i%8-3.5)*.64,0,1.18-.96*(i/8))
		p.corps.rang=true
		p.corps.prier(12.)
	for basse in 2:
		Reglages.qualite=0 if basse else 2
		for j in 8:
			for p in liste:
				p.corps.animer(Vector3.ZERO,true,PAS)
			await get_tree().physics_frame
		_compter(regie,"rang serré basse" if basse else "rang serré haute",regie.PLAFOND if not basse else roundi(regie.PLAFOND*.64)+1)
	Reglages.qualite=qualite
	for p in liste:
		var s := p.corps.squelette
		_exiger((s.get_node(^"Chair") as MeshInstance3D).skeleton==(s.get_node(^"Habit") as MeshInstance3D).skeleton,"Deux meneurs")
		p.queue_free()
	await get_tree().process_frame
	_exiger(regie.figures.is_empty(),"Réserve encore inscrite")

func _compter(regie: Fabrique.Regie,situation: String,plafond: int) -> void:
	var total := 0
	var appels := 0
	var incompressible := 0
	for f in regie.figures:
		var plis := regie.panneaux[f.corps]
		var proche := camera.global_position.distance_to(plis.habit.global_position)<5.
		var minimum := 0 if proche else 3
		var tissu := plis.niveaux[2*minimum+1]
		incompressible+=tissu.get_faces().size()/3
		if not tissu.has_meta(&"fusion"):
			incompressible+=plis.niveaux[2*minimum].get_faces().size()/3
		if proche:
			_exiger(plis.niveau==0,"Voisin dégradé "+situation)
		for m: MeshInstance3D in [f.chair,regie.panneaux[f.corps].habit,f.accessoire]:
			if m and m.mesh and m.is_visible_in_tree():
				total+=m.mesh.get_faces().size()/3
				appels+=m.mesh.get_surface_count()
				if m==f.accessoire:
					incompressible+=m.mesh.get_faces().size()/3
		if f.corps._marteau and f.corps._marteau.is_visible_in_tree():
			total+=280
			incompressible+=280
			appels+=1
	_exiger(total>0 and total<=maxi(plafond-1,incompressible),"Budget de foule "+situation)
	_exiger(total<=regie.dernier_total and appels<=regie.appels,"Dépassement du comptage "+situation)
	print("TEST réserve 48 personnes, ",situation,", ",total," triangles, ",appels," surfaces")
