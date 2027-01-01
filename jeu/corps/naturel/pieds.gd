extends "res://corps/naturel/finale.gd"
## node outils/gestes/general.mjs pieds --mosquee --final
## Ajouter --sans pour le contrôle seul, ou --sans --temoin pour
## vérifier son refus des mailles chaussées d'origine (sortie 1).
const RegiePieds:=preload("res://corps/couture/foule.gd")
var erreurs:=0
var lectures:=0
var controlees: Dictionary={}

func _photos() -> void:
	await super._photos()
	if not lectures or erreurs>0: get_tree().quit(1)

func _priere() -> void:
	dossier=dossier.get_base_dir().path_join("pieds")
	DirAccess.make_dir_recursive_absolute(dossier)
	var salle := foule.priere
	var base := salle.places[0]
	Heure.regler(14.9)
	(Monde.heros as Heros).placer(salle.salle+base.basis.z*9.,0.)
	cadre.make_current()
	cadre.look_at_from_position(salle.salle+Vector3.UP*2.,salle.salle+Vector3.UP*4.+Vector3.BACK*.1)
	soleil._tout_refaire(Heure.heure)
	await pas(48)
	var seuil:=foule.get_node("Dechaussement")
	var porte: Transform3D=seuil.entree
	print("Salles ",seuil.nefs.size()," tenues ",seuil.regie.tenues.size())
	for n in seuil.chaussures:
		if n.multimesh.instance_count!=30: erreurs+=1
		print("Entrée ",n.multimesh.instance_count/2," paires, triangles ",n.multimesh.mesh.surface_get_array_index_len(0)*n.multimesh.instance_count/3)
	cadre.fov=52.
	cadre.look_at_from_position(porte*Vector3(1.12,.51,-2.16),porte*Vector3(1.89,.2,-.81))
	await pas(6)
	_prendre("entree")
	
	Heure.priere.emit(&"asr")
	Engine.physics_ticks_per_second=18
	Engine.time_scale=6.
	for k in 1620:
		if salle.temps==PriereFoule.Temps.PRIE: break
		await get_tree().physics_frame
	Engine.time_scale=1.
	print("Rangs ",salle.temps," ",salle.presents()," ",salle.places.size()," ",base)
	if salle.temps!=PriereFoule.Temps.PRIE:
		push_error("La prière n'a pas débuté")
		return
	var rang: Array[Transform3D]=[]
	for p in salle.gens:
		if p.etat==PassantFoule.Etat.RANG:
			rang.append(p.global_transform)
	for o in salle.orants:
		if o.visible: rang.append(o.global_transform)
	rang.sort_custom(func(a,b):return (base.affine_inverse()*a.origin).z<(base.affine_inverse()*b.origin).z)
	var premier := rang[0]
	if rang.size()>1 and (base.basis.inverse()*(rang[1].origin-premier.origin)).z>.48:
		premier=rang[1]
	rang=rang.filter(func(a):return absf((base.basis.inverse()*(a.origin-premier.origin)).z)<.48)
	rang.sort_custom(func(a,b):return (base.affine_inverse()*a.origin).x<(base.affine_inverse()*b.origin).x)
	var bord:=rang[0]
	print("Rang ",rang.size())
	Engine.time_scale=2.
	for moment in [8.,25.,29.]:
		while salle._depuis<moment: await get_tree().physics_frame
		var point:=Vector3(.72,.43,0.)
		var oeil:=Vector3(-.64,.58,-1.81)
		var nom:="debout"
		if moment==25.:
			nom="prosterne"
			oeil=Vector3(-.66,.47,1.47)
		elif moment==29.:
			nom="assis"
			oeil=Vector3(-1.05,.59,.98)
		cadre.fov=41.
		cadre.look_at_from_position(bord*oeil,bord*point)
		await pas(5)
		_prendre(nom)
		_verifier(salle)
		if moment==8.:
			cadre.look_at_from_position(bord*Vector3(-.28,.19,-.54),bord*Vector3(0,.067,-.084))
			await pas(2)
			_prendre("orteils")
	Engine.time_scale=1.
	await _horaires(salle)
	await _passage(porte)
	for l in foule.hameaux.lieux:
		if not l.priere: continue
		var espace: Transform3D=l.donnee.geographie.priere()
		espace.origin.y=l.priere.salle.y
		var issue:=espace.translated_local(Vector3.BACK*3.14).rotated_local(Vector3.UP,PI)
		Heure.regler(14.9)
		await _passage(issue)
		# Laisser l'accès libre et le temps au village d'installer les postes du jour.
		var centre:=Vector3(l.centre.x,espace.origin.y,l.centre.y)
		(Monde.heros as Heros).placer(centre,0.)
		var recul:=centre.direction_to(espace.origin)
		cadre.look_at_from_position(centre+Vector3.UP*2.,centre+Vector3.UP*2.-recul)
		await pas(175)
		Heure.priere.emit(&"asr")
		Engine.time_scale=5.
		for i in 800:
			if l.priere.temps==PriereFoule.Temps.PRIE: break
			await get_tree().physics_frame
		Engine.time_scale=1.
		print("Village ",l.priere.temps," arrivés ",l.priere.arrives)
		if l.priere.temps!=PriereFoule.Temps.PRIE or l.priere.arrives<1: erreurs+=1
		cadre.look_at_from_position(espace*Vector3(0,1.12,2.43),espace.origin+Vector3.UP*.56)
		await pas(5)
		await _horaires(l.priere)
		if "--temoin" not in args: _prendre("village")
	var nb:=0
	var cout:=0
	var gain:=0
	for m: ArrayMesh in controlees:
		if not m.has_meta(&"pieds_nus"): continue
		var ancien:=m.get_meta(&"pieds_nus") as ArrayMesh
		nb+=1
		cout+=m.surface_get_array_index_len(0)/3
		gain+=(ancien.surface_get_array_index_len(0)-m.surface_get_array_index_len(0))/3
	print("Mailles ",nb," triangles ",cout," économie ",gain)
	print("BILAN pieds ",lectures," contrôles ",erreurs," erreurs")
	if erreurs or not lectures: push_error("Contrôle des salles de prière en échec")

func _prendre(nom: String) -> void:
	if "--temoin" in args or "--sans" in args:
		RenderingServer.force_draw(false,1./30.)
	else: super._prendre(nom)

func _passage(porte: Transform3D) -> void:
	var h:=Monde.heros as Heros
	var habit:=h.corps.get_node("Squelette/Habit") as MeshInstance3D
	for z in [-1.4,1.1,-1.4]:
		h.placer(porte*Vector3(0,0,z),0.)
		cadre.look_at_from_position(porte*Vector3(.5,1.2,-2.5),porte.origin+Vector3.UP)
		await pas(12)
		RenderingServer.force_draw(false,1./30.)
		var nu:=habit.mesh.has_meta(&"pieds_nus")
		print("Au seuil ",z," m, héros pieds nus ",nu)
		if nu!=(z>0.): erreurs+=1

func _horaires(salle: PriereFoule) -> void:
	for nom in Heure.PRIERES:
		Heure.regler(Heure.PRIERES[nom])
		await pas(3)
		RenderingServer.force_draw(false,1./30.)
		var avant:=lectures
		_verifier(salle)
		if lectures==avant: erreurs+=1
		print("Heure ",nom," personnes ",lectures-avant," erreurs ",erreurs)

func _verifier(salle: PriereFoule) -> void:
	var regie:=get_viewport().get_meta(&"couture_foule") as RegiePieds
	var plan: Dictionary=preload("res://recit/lieux.gd").lire("ecole").salle
	var fideles:=0
	for t in regie.tenues:
		if not t.habit.is_visible_in_tree(): continue
		var p:=t.habit.global_position
		var dedans: bool=p.x>=plan.x0 and p.x<=plan.x1 and p.z>=plan.z0 and p.z<=plan.z1 and absf(p.y-plan.sol)<1.9
		for l in foule.hameaux.lieux:
			if not l.priere: continue
			var geo: Resource=l.donnee.geographie
			var local: Vector3=geo.priere().affine_inverse()*p
			if absf(p.y-l.priere.salle.y)>1.9: continue
			for r: Vector2 in geo.rangs:
				if absf(local.x-r.x)<.54 and absf(local.z-r.y)<.72: dedans=true
		if not dedans: continue
		if p.distance_to(salle.salle)<22.: fideles+=1
		lectures+=1
		var m:=t.habit.mesh as ArrayMesh
		if "--temoin" in args and m.has_meta(&"pieds_nus"): m=m.get_meta(&"pieds_nus")
		if not controlees.has(m): controlees[m]=_peau(m)
		if not controlees[m]:
			if erreurs<3: print("Chaussé ",t.habit.get_path())
			erreurs+=1
	if fideles<maxi(1,salle.arrives):
		print("Rang incomplet ",fideles," sur ",salle.arrives)
		erreurs+=1

func _peau(m: ArrayMesh) -> bool:
	# Lire les sommets effectivement indexés, sans se fier au nom du modèle.
	var a:=m.surface_get_arrays(0)
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var pieds:=0
	for i: int in a[Mesh.ARRAY_INDEX]:
		var b:=os[i*4]
		if b!=30 and b!=54: continue
		if absf(uv[i].x+.5)>.001: return false
		pieds|=1 if b==30 else 2
	return pieds==3
