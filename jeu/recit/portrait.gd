extends RefCounted
## Uniquement les trois modèles de la tente. Les surfaces conservent les
## poids du corps commun et les mêmes paramètres d'expression par instance.
const PORTRAITS := "res://recit/donnees/portraits.res"
var livre: Resource
var peau := ShaderMaterial.new()
var barbe := ShaderMaterial.new()
var traits: Dictionary
var role: int

func installer(source: Resource,nom: String,indice: int) -> void:
	role = indice
	livre = source
	traits = source.get_meta(nom)
	peau.shader = preload("res://recit/peau.gdshader")
	peau.set_shader_parameter(&"patine",livre.get_meta("relief"))
	barbe.shader = preload("res://recit/poils.gdshader")
	barbe.set_shader_parameter(&"fibres",livre.get_meta("meches"))

func tailler(a: Array,source: ArrayMesh) -> ArrayMesh:
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var patron: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var rangs: PackedInt32Array = traits.rangs
	var forme: PackedVector3Array = traits.points
	var pente: PackedVector3Array = traits.normales
	for k in rangs.size():
		var i := rangs[k]
		if i>=points.size() or roundi(uv[i].x)!=16 or forme[k].distance_squared_to(points[i])>.0003:
			push_error("Patron de visage périmé, refaire les portraits de Damas")
			return source
		points[i] = forme[k]
		normales[i] = pente[k]
	ajuster_col(points,uv,a[Mesh.ARRAY_BONES],a[Mesh.ARRAY_WEIGHTS])
	if role!=2: _poignets(points,uv,normales,patron)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var tissu := PackedInt32Array()
	var visage := PackedInt32Array()
	for k in range(0,indices.size(),3):
		var j := indices[k]
		var mat := roundi(uv[j].x)
		if mat==18: continue
		# La main du lettré tient ici le fourreau, sans chapelet.
		if role==2 and (mat==6 or mat==17) and patron[j*4]<-.116 and patron[j*4+1]>.5 and patron[j*4+1]<.84: continue
		var face := mat==16 and uv[j].y>.05 and points[j].y>1.3
		var lot := visage if face else tissu
		lot.append(j)
		lot.append(indices[k+1])
		lot.append(indices[k+2])
	var costume := ArrayMesh.new()
	for lot: PackedInt32Array in [tissu,visage]:
		a[Mesh.ARRAY_INDEX] = lot
		costume.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},source.surface_get_format(0))
	var poils: ArrayMesh = traits.poils
	var meches := poils.surface_get_arrays(0)
	# Cinq paires de sommets par mèche. Le canal libre de la couleur
	# distingue les sourcils sans surface ni texture de plus.
	var teintes: PackedColorArray = meches[Mesh.ARRAY_COLOR]
	var types: PackedByteArray = traits.types
	for i in types.size():
		if types[i]!=2: continue
		for j in range(10*i,10*i+10): teintes[j].a = 0.
	meches[Mesh.ARRAY_COLOR] = teintes
	costume.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,meches)
	costume.custom_aabb = source.custom_aabb
	costume.surface_set_material(0,source.surface_get_material(0))
	costume.surface_set_material(1,peau)
	costume.surface_set_material(2,barbe)
	return costume

# Les plis assis de la manche se rabattent vers l'avant-bras. Donner
# de l'aisance au revers sans déplacer les mains ni leurs appuis.
func _poignets(points: PackedVector3Array,uv: PackedVector2Array,normales: PackedVector3Array,patron: PackedFloat32Array) -> void:
	for i in points.size():
		if roundi(uv[i].x)!=5 or roundi(uv[i].y)!=2: continue
		var y := patron[i*4+1]
		if y>.99: continue
		var z := patron[i*4+2]
		var dedans := smoothstep(.915,.918,y-.045*z)*(1.-smoothstep(.925,.935,y))
		var jeu := .020 if role==0 else .009
		points[i] += normales[i]*jeu*(1.-2.*dedans)*(1.-smoothstep(.928,.99,y))

func ajuster_col(points: PackedVector3Array,uv: PackedVector2Array,os: PackedInt32Array,poids: PackedFloat32Array) -> void:
	# La tête et le raccord du torse passent tous deux sous la tunique.
	# La réduction s'annule à la naissance de la mâchoire.
	for i in points.size():
		var p := points[i]
		if p.y<1.38 or p.y>1.552: continue
		var r := Vector2(p.x,p.z).length()
		var peau_du_cou := roundi(uv[i].x)==16
		var col := roundi(uv[i].x)==5 and roundi(uv[i].y)==1
		if (col or peau_du_cou) and r<.083 and p.y>1.433 and p.y<1.53:
			# Même pondération torse, cou, tête des deux côtés du col.
			var haut := smoothstep(1.46,1.535,p.y)
			os[i*4] = 3
			os[i*4+1] = 4
			os[i*4+2] = 5
			poids[i*4] = .7-.58*haut
			poids[i*4+1] = .28+.1*haut
			poids[i*4+2] = .02+.48*haut
			poids[i*4+3] = 0.
		if col and r<.062:
			# Rabattre la parementure vers le bas, sans étrangler le cou.
			var rabat := .062-r
			points[i] = p+Vector3(p.x/r*.84,-.61,p.z/r*.84)*rabat
			continue
		if not peau_du_cou: continue
		var f := 1.-smoothstep(1.492,1.55,p.y)
		if p.z<-.06 and p.y>1.51: f *= 1.-smoothstep(.06,.085,-p.z)
		var k := 1.-(.31 if role==0 else .29)*f
		points[i] = Vector3(p.x*k,p.y,p.z*k)
