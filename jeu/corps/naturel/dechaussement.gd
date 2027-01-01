extends Node
## Seule la maille change, sur la dernière décision de détail du couturier.
## Une entrée de régie par habit, y compris les invités d'un squelette partagé.
const Regie:=preload("res://corps/couture/foule.gd")
const Pied:=preload("res://corps/naturel/pied_nu.gd")
const Paires:=preload("res://corps/naturel/paires.gd")
var regie: Regie
var nefs: Array[Transform3D]=[]
var limites: Array[Vector2]=[]
var chaussures: Array[MultiMeshInstance3D]=[]
# Une variante par maille et teint. Ni reconstruction par image ni
# application du niveau proche aux silhouettes éloignées.
var cache: Dictionary={}
var entree: Transform3D

func _ready() -> void:
	name="Dechaussement"
	_installer.call_deferred()

func _installer() -> void:
	regie=get_viewport().get_meta(&"couture_foule",null)
	if not regie: return
	var f:=get_parent() as Foule
	var plan: Dictionary=preload("res://recit/lieux.gd").lire("ecole").salle
	var milieu:=Vector3((plan.x0+plan.x1)*.5,plan.sol,(plan.z0+plan.z1)*.5)
	var demi:=Vector2((plan.x1-plan.x0)*.5,(plan.z1-plan.z0)*.5)
	nefs.append(Transform3D(Basis.IDENTITY,-milieu))
	limites.append(demi)
	entree=Transform3D(Basis.IDENTITY,Vector3(plan.axe,plan.sol,plan.z0))
	f.priere.nattes=plan.sol-.005
	var paire:=Paires.new()
	chaussures.append(paire.poser(self,entree,false))
	for l in f.hameaux.lieux:
		if not l.priere: continue
		var cadre: Transform3D=l.donnee.geographie.priere()
		cadre.origin.y=l.priere.salle.y
		nefs.append(cadre.affine_inverse())
		limites.append(Vector2(3.9,3.14))
		chaussures.append(paire.poser(self,cadre.translated_local(Vector3.BACK*3.14).rotated_local(Vector3.UP,PI),true))
	RenderingServer.frame_pre_draw.connect(actualiser)

func dedans(p: Vector3) -> bool:
	for i in nefs.size():
		var v:=nefs[i]*p
		if absf(v.y)<1.9 and absf(v.x)<=limites[i].x and absf(v.z)<=limites[i].y:
			return true
	return false

func actualiser() -> void:
	for t in regie._visibles:
		var habit:=t.habit
		var source:=habit.mesh as ArrayMesh
		var nu:=source.has_meta(&"pieds_nus")
		if nu==dedans(habit.global_position): continue
		var cible: ArrayMesh
		if nu:
			cible=source.get_meta(&"pieds_nus")
		else:
			var valeur: Variant=t.portrait.get_instance_shader_parameter(&"teint")
			var ton:=Vector3.ZERO
			if valeur is Vector3: ton=valeur
			if valeur is Color: ton=Vector3(valeur.r,valeur.g,valeur.b)
			# Les mailles soudées ont déjà leur teinte de peau sur le tibia.
			if source.has_meta(&"fusion"): ton=Vector3.ZERO
			if not cache.has(source): cache[source]={}
			var nuances: Dictionary=cache[source]
			if not nuances.has(ton):
				nuances[ton]=Pied.new().fabriquer(source,ton)
			cible=nuances[ton]
		var formes:=PackedFloat32Array()
		for j in habit.get_blend_shape_count(): formes.append(habit.get_blend_shape_value(j))
		habit.mesh=cible
		for j in formes.size():
			if formes[j]!=0.: habit.set_blend_shape_value(j,formes[j])
