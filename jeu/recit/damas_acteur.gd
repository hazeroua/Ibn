extends Node3D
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
	corps = Corps.passant(int(f.graine),f) as CorpsAnime
	corps.echelle = f.taille
	add_child(corps)
	corps.sobre = false
	corps.poser(&"assis" if i!=2 else &"ecouter")
	corps.decaler()
	chair = corps.squelette.get_node(^"Chair")
	# Le matériau de la fabrique habille uniquement la première surface.
	# Étendu aux mèches, il interprète leur UV vertical comme le bas de la robe.
	etoffe = chair.material_override
	if i==0: chair.layers = 2
	geste.installer(corps,i,objet)
	point = global_position+Vector3.UP*(1.60 if i==2 else .855)*corps.echelle
	process_priority = 99
	_process(0.)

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
	costume = portrait.tailler(a,source)
	if costume==source: return
	if etoffe: costume.surface_set_material(0,etoffe)
	chair.set_base(costume.get_rid())
	chair.material_override = null
