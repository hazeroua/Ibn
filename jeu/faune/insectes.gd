extends MultiMeshInstance3D
## Le même papillon de src/faune/insectes.js. Une graine par carré de
## champ, retrouvée si l'on revient. Aucun lancer de rayon dans l'herbe.
const PAS := 7.
const DEMI := 2
var relief: DonneesRelief
var precedent := Vector2i.MAX
var delai := 0.


func _ready() -> void:
	var points := PackedVector3Array()
	var faces := PackedInt32Array()
	for s: float in [-1.,1.]:
		var j := points.size()
		points.append_array(PackedVector3Array([Vector3(s*.08,0,-.5),Vector3(s*1.25,0,-.95),
			Vector3(s*1.05,0,.1),Vector3(s*.75,0,.85),Vector3(s*.08,0,.45)]))
		faces.append_array(PackedInt32Array([j,j+1,j+2,j,j+2,j+4,j+2,j+3,j+4]))
	for coupe: Vector2 in [Vector2(-.75,.05),Vector2(-.4,.17),Vector2(.2,.15),Vector2(.95,.03)]:
		var j := points.size()
		for i in 4:
			points.append(Vector3(sin(PI*.5*i)*coupe.y,cos(PI*.5*i)*coupe.y,coupe.x))
			if j>10:
				var k := j+(i+1)%4
				faces.append_array(PackedInt32Array([j+i-4,j+i,k-4,j+i,k,k-4]))
	var tab := []
	tab.resize(Mesh.ARRAY_MAX)
	tab[Mesh.ARRAY_VERTEX] = points
	tab[Mesh.ARRAY_INDEX] = faces
	var corps := ArrayMesh.new()
	corps.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,tab)
	var tissu := ShaderMaterial.new()
	tissu.shader = preload("res://faune/insectes.gdshader")
	material_override = tissu
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.mesh = corps
	multimesh.instance_count = 25
	multimesh.visible_instance_count = 0
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 2.
	hide()


func suivre(oeil: Vector3, pluie: float, dt: float) -> void:
	delai -= dt
	if delai>0.:
		return
	delai = .18
	if Reglages.qualite==0 or Heure.heure<7. or Heure.heure>18. or pluie>.2:
		hide()
		return
	var case_vue := Vector2i(roundi(oeil.x/PAS),roundi(oeil.z/PAS))
	if case_vue!=precedent:
		precedent = case_vue
		_semer(case_vue)
	visible = multimesh.visible_instance_count>0


func _semer(cellule: Vector2i) -> void:
	var n := 0
	for z in range(cellule.y-DEMI,cellule.y+DEMI+1):
		for x in range(cellule.x-DEMI,cellule.x+DEMI+1):
			var germe := hash(Vector2i(x,z))
			var px := (x+float(germe&255)/255.-.5)*PAS
			var pz := (z+float((germe>>8)&255)/255.-.5)*PAS
			var u := roundi((px+DonneesRelief.DEMI)/DonneesRelief.PAS)
			var v := roundi((pz+DonneesRelief.DEMI)/DonneesRelief.PAS)
			if mini(u,v)<0 or maxi(u,v)>DonneesRelief.CASES:
				continue
			var code := relief.sols.get_pixel(u,v)
			var culture := code.b8>>5
			if culture==0 or culture==2 or code.g8<56 or code.r8<90:
				continue
			var blanc := ((germe>>16)&3)==0 or culture in [4,5,6] and ((germe>>17)&1)==1
			var phase := float((germe>>20)&255)/255.
			var p := Vector3(px,relief.hauteur(px,pz)+.61+.45*phase,pz)
			multimesh.set_instance_transform(n,Transform3D(Basis.IDENTITY,p))
			multimesh.set_instance_custom_data(n,Color(phase,float(blanc),float((germe>>19)&1)))
			n += 1
	multimesh.visible_instance_count = n
