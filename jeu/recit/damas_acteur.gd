extends Node3D
const Couture := preload("res://corps/couture/personne.gd")
## Même patron, mêmes paupières et mêmes appuis que dans la ville.
const Mains := preload("res://recit/damas_mains.gd")
var corps: CorpsAnime
var portrait := preload("res://recit/portrait.gd").new()
var geste := Mains.new()
var chair: MeshInstance3D
var role: int
var fiche: Dictionary
var source: ArrayMesh
var costume: ArrayMesh
var etoffe: Material
var point: Vector3
var humeur: StringName
var dit := false
var vise := Vector3.ZERO

func installer(i: int,f: Dictionary,objet: Node3D,modele: Resource) -> void:
	role = i
	fiche = f
	name = f.id
	portrait.installer(modele,f.id,i)
	position = Vector3(f.place[0],f.place[1],f.place[2])
	rotation.y = f.angle
	corps = Couture.passant(int(f.graine),f)
	corps.echelle = f.taille
	add_child(corps)
	corps.sobre = false
	# Épaisseur du retour de robe contre les coussins.
	if i!=2:
		corps.position.y=.018*corps.echelle
	corps.set_meta(&"plan_rapproche",true)
	corps.poser(&"assis" if i!=2 else &"ecouter")
	corps.decaler()
	chair = corps.squelette.get_node(^"Chair")
	# Le matériau de la fabrique habille uniquement la première surface.
	# Étendu aux mèches, il interprète leur UV vertical comme le bas de la robe.
	etoffe = chair.material_override
	var habit := corps.squelette.get_node(^"Habit") as MeshInstance3D
	Couture.teindre(habit,Color(f.robe).srgb_to_linear())
	Couture.teindre_dessus(habit,Color(f.manteau).srgb_to_linear())
	if i==0:
		chair.layers = 2
		habit.layers = 2
	_retrouver_visage()
	geste.installer(corps,i,objet)
	point = global_position+Vector3.UP*(1.60 if i==2 else .855)*corps.echelle
	process_priority = 99
	_process(0.)

## La suppression du tissu d'origine a compacté les indices. Retrouver
## chaque point d'expression à ses coordonnées exactes, même aux coutures.
## Ne jamais modifier les rangs du livre partagé avec les autres plans.
func _retrouver_visage() -> void:
	var chemin := "res://corps/donnees/fins/three_%s_%s_%d.res"%[fiche.profil,fiche.tenue,fiche.variante]
	var origine := (load(chemin) as ArrayMesh).surface_get_arrays(0)
	var points: PackedVector3Array = origine[Mesh.ARRAY_VERTEX]
	var traits: Dictionary = portrait.traits
	var index: Dictionary[Vector3,int] = {}
	for i in traits.rangs.size():
		index[points[traits.rangs[i]]]=i
	var a := chair.mesh.surface_get_arrays(0)
	var p: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var racines := PackedInt32Array(traits.sommets)
	var vers: Dictionary[Vector3,int]={}
	var rangs := PackedInt32Array()
	var position_visage := PackedVector3Array()
	var normales := PackedVector3Array()
	for i in p.size():
		if roundi(uv[i].x)!=16 or uv[i].y<.05 or not index.has(p[i]):
			continue
		vers[p[i]]=i
		var j := index[p[i]]
		rangs.append(i)
		position_visage.append(traits.points[j])
		normales.append(traits.normales[j])
	if rangs.is_empty():
		push_error("Portrait sans correspondance pour "+str(fiche.id))
	# Les racines de la barbe sont attachées aux mêmes triangles.
	for i in racines.size():
		var point := points[racines[i]]
		if not vers.has(point):
			push_error("Ancrage de mèche absent sur "+str(fiche.id))
			return
		racines[i]=vers[point]
	portrait.traits=traits.merged({"sommets":racines,"rangs":rangs,"points":position_visage,"normales":normales},true)

func vivre(t: float,dt: float,cible: Vector3,parle: bool,emotion: StringName) -> void:
	geste.temps = t
	if vise==Vector3.ZERO: vise = cible
	vise = vise.lerp(cible,1.-exp(-dt*12.))
	corps.regarder(vise)
	if dit!=parle or humeur!=emotion:
		dit = parle
		humeur = emotion
		corps.exprimer(&"parole" if parle else humeur,.84 if parle else .51)
	corps.animer(Vector3.ZERO,true,dt)
	corps.squelette.advance(dt)

func _process(_dt: float) -> void:
	# La fabrique sélectionne les plis assis au premier pas. Conserver
	# les indices et la peau de cette maille, y compris les mains détaillées.
	if not chair or source==chair.mesh: return
	source = chair.mesh
	var a := source.surface_get_arrays(0)
	var teintes: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var pieces: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var patron: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var robe := Color(fiche.robe).srgb_to_linear()
	var manteau := Color(fiche.manteau).srgb_to_linear()
	var galon := Color(fiche.bord).srgb_to_linear()
	var bonnet := Color(fiche.coiffe).srgb_to_linear()
	for i in teintes.size():
		var mat := roundi(pieces[i].x)
		var habit := roundi(pieces[i].y)
		var c := teintes[i]
		var y := patron[i*4+1]
		var ton := c
		if mat==16:
			if role==2: ton = c*Color(.31,.21,.18)
			if role==0: ton = c*Color(.80,.89,.98)
		elif mat==5 or mat==7:
			var fil := clampf(.57+1.63*c.get_luminance(),.62,1.12)
			match habit:
				1,2: ton = robe*fil
				3,5,8: ton = manteau*fil
				4: ton = galon*.56
				6,7: ton = bonnet*fil
			if role==0:
				if habit==7 and y<1.726: ton = Color("39261e").srgb_to_linear()*fil
				if habit==4:
					ton = galon*fil
		teintes[i] = Color(ton,c.a)
	a[Mesh.ARRAY_COLOR] = teintes
	var apparence := portrait.tailler(a,source)
	if apparence==source: return
	if etoffe: apparence.surface_set_material(0,etoffe)
	var vetement := corps.squelette.get_node(^"Habit") as MeshInstance3D
	costume=preload("res://corps/couture/lecture.gd").ensemble(apparence,vetement,fiche,role)
	chair.set_base(costume.get_rid())
	chair.material_override = null
	vetement.visible=false
