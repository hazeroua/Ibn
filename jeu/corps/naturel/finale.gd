extends "res://corps/naturel/reportage.gd"
func _priere() -> void:
	var salle := foule.priere
	var base := salle.places[0]
	Heure.regler(14.9)
	(Monde.heros as Heros).placer(salle.salle+base.basis.z*9.,0.)
	cadre.make_current()
	cadre.look_at_from_position(salle.salle+Vector3.UP*2.,salle.salle+Vector3.UP*4.+Vector3.BACK*.1)
	soleil._tout_refaire(Heure.heure)
	await pas(48)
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
	rang=rang.filter(func(a):return (base.affine_inverse()*(a.origin)).z-(base.affine_inverse()*premier.origin).z<.48)
	rang.sort_custom(func(a,b):return (base.affine_inverse()*a.origin).x<(base.affine_inverse()*b.origin).x)
	for t in rang: print("Place ",base.affine_inverse()*t.origin)
	var milieu := rang[0]
	milieu.origin=rang[0].origin.lerp(rang[-1].origin,.5)
	var bord := rang[0]
	Engine.time_scale=1.65
	for m in salle.meneurs: m.squelette.skeleton_updated.connect(_mesurer.bind(m))
	for p in salle.gens:
		if p.etat==PassantFoule.Etat.RANG:
			p.corps.squelette.skeleton_updated.connect(_mesurer.bind(p.corps))
	var index := 0
	for instant: float in [2.2,8.,15.,19.,25.,29.,33.,38.]:
		index+=1
		while salle._depuis<instant-.34: await get_tree().physics_frame
		lecture=0
		var bas := instant>21. and instant<36.
		var haut := .37 if bas else (.69 if index==3 else 1.03)
		var avant := -.33 if index==3 or bas else 0.
		var point := Vector3(0,haut,avant)
		cadre.set_orthogonal((rang[0].origin.distance_to(rang[-1].origin)+1.)*9./16.,.05,500.)
		cadre.look_at_from_position(milieu*(point+Vector3(0,.12,-1.69)),milieu*point)
		await pas(4)
		lecture=index
		await pas(2)
		_prendre("rang-%02d"%index)
		cadre.set_perspective(47. if bas or index==3 else 57.,.034,1500.)
		cadre.look_at_from_position(bord*(point+Vector3(-.12,.33,-1.53)),bord*point)
		await pas(2)
		_prendre("face-%02d"%index)
		cadre.look_at_from_position(bord*(point+Vector3(-1.42,.09,-.21)),bord*point)
		await pas(2)
		_prendre("profil-%02d"%index)
		if index in [3,6]:
			var but := Vector3(0,.39 if bas else .48,-.41 if bas else -.185)
			cadre.fov=31.
			cadre.look_at_from_position(bord*(but+Vector3(-.14,.28,-.85)),bord*but)
			await pas(2)
			_prendre("appui-face-%02d"%index)
			cadre.look_at_from_position(bord*(but+Vector3(-.74,.06,-.22)),bord*but)
			await pas(2)
			_prendre("appui-profil-%02d"%index)
		lecture=0
		print("Temps ",index," ",salle._depuis," ",Time.get_ticks_msec()-debut)
	Engine.time_scale=1.
	print("BILAN rang ",fautes," défauts, max mm ",pic," doigt min ",doigt)

func _prendre(nom: String) -> void:
	cadre.reset_physics_interpolation()
	cadre.force_update_transform()
	RenderingServer.force_draw(false,1./24)
	var im := _voir()
	if nom.begins_with("rang-"):
		im=im.get_region(Rect2i(0,im.get_height()/5,im.get_width(),im.get_height()*3/5))
	im.adjust_bcs(1.19,.97,1.03)
	im.save_jpg(dossier.path_join(nom+".jpg"),.97)

var lecture := 0
var verifies := {}
var fautes := 0
var pic := 0.
var doigt := INF
func _mesurer(c: CorpsAnime) -> void:
	if lecture not in [3,6]: return
	var s := c.squelette
	if not s.get_node("Habit").visible: return
	if verifies.get(c)==Vector2i(lecture,c._niveau): return
	verifies[c]=Vector2i(lecture,c._niveau)
	var surface := preload("res://corps/naturel/surface_appui.gd").new()
	surface.charger(s)
	var habit:=s.get_node("Habit") as MeshInstance3D
	var pans:=s.get_node("Pans")
	print("Situation ",c.get_meta(&"couture")," ",pans.relais.salut.poids," ",c.rang," ",pans.relais.salut.cle," ",habit.mesh.surface_get_array_len(0)," ",habit.get_blend_shape_value(0)," ",s.get_bone_global_pose(1).origin," ",s.get_bone_global_pose(12).origin," ",s.get_bone_global_pose(29).origin)
	for i in 2:
		var d := surface.distance(s,i,lecture==6)*(s.global_basis.y.length()*1000.)
		pic=maxf(pic,d.x)
		doigt=minf(doigt,d.y)
		if not d.is_finite() or d.x<0 or d.y<0 or d.x>15: fautes+=1
		print("Paume ",lecture," ",c.get_meta(&"couture")," ",i," ",d," ",c._niveau)