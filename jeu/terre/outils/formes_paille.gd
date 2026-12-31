extends RefCounted
## Un seul lot par groupe visible. Le cœur reste dans les trois listes
## d'indices. Le niveau moyen garde une touffe sur deux, sans les déplacer.
const Trousse := preload("res://terre/outils/trousse.gd")
const MAT := "res://terre/paille.res"
const COTES := 24
const PROFILS := [
	[0.94, 1.01, 0.96, 0.82, 0.56, 0.0],
	[0.98, 1.02, 0.98, 0.87, 0.65, 0.0],
	[0.94, 0.99, 0.91, 0.74, 0.51, 0.0],
]
var points := PackedVector3Array()
var normales := PackedVector3Array()
var uv := PackedVector2Array()
var tons := PackedColorArray()
var pres := PackedInt32Array()
var moyen := PackedInt32Array()
var loin := PackedInt32Array()
var centres := PackedVector3Array()
var hasard := RandomNumberGenerator.new()
var centre: Transform3D
var rayon: float
var hauteur: float
var v: int
var sol: Callable


## Atlas de tiges. La première partie, opaque et jointive, habille le cœur.
## Chaque tige est peinte de l'ombre au reflet, avec nœud et pointe effilée.
static func fabriquer_matiere() -> Error:
	var r := RandomNumberGenerator.new()
	r.seed = 781
	var image := Image.create_empty(512,512,false,Image.FORMAT_RGBA8)
	for y in 512:
		for x in 512:
			var fond := 0.49 + 0.08*sin(x*1.7 + y*0.04)
			image.set_pixel(x,y,Color(fond,fond*0.89,fond*0.74,float(y < 242)))
	for i in 350:
		var depart := r.randf_range(0,512)
		var pente := r.randf_range(-45,45)
		var courbe := r.randf_range(-18,18)
		var fin := r.randi_range(277,507) - int(62*absf(depart/256-1))
		var eclat := r.randf_range(0.69,1.08)
		var largeur := r.randf_range(1.0,3.2)
		var noeud := r.randi_range(0,450)
		for y in fin:
			var q := y/512.0
			var x := depart + pente*q + courbe*sin(q*PI) + (depart-256)*q*q*0.19
			var l := largeur*minf(1.0,(fin-y)/52.0)
			var ton := eclat*(0.68 if absi(y-noeud)<3 else 1.0)*r.randf_range(0.94,1.04)
			for j in range(ceili(x-l-1),ceili(x+l)):
				var u := (j-x)/l
				if u < -1 and y > 235:
					continue
				var b := ton*(0.43 if u < -1 else 0.66+0.35*cos(2.4*(u+0.25)))
				image.set_pixel(posmod(j,512),y,Color(b,b,b*0.94,1))
	image.fix_alpha_edges()
	image.generate_mipmaps()
	var err := image.compress(Image.COMPRESS_S3TC)
	if err != OK:
		return err
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = ImageTexture.create_from_image(image)
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mat.alpha_scissor_threshold = 0.49
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.roughness = 0.97
	print("Paille ", image.get_data_size(), " octets")
	return ResourceSaver.save(mat,MAT,ResourceSaver.FLAG_COMPRESS)


func finir(nom: String, portee: float) -> MeshInstance3D:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_COLOR] = tons
	a[Mesh.ARRAY_INDEX] = pres
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{0.036:moyen,0.095:loin})
	# La table commune de terre.gd attend un nom existant. La surcharge
	# du nœud garde la matière de paille quand cette table est appliquée.
	m.surface_set_name(0,"laine")
	var lot := MeshInstance3D.new()
	lot.mesh = m
	lot.name = nom
	lot.material_override = load(MAT)
	lot.visibility_range_end = portee
	lot.visibility_range_end_margin = 12
	lot.set_meta(&"centres",centres)
	print(nom," triangles ",pres.size()/3," / ",moyen.size()/3," / ",loin.size()/3)
	return lot


func _sommet(p: Vector3,n: Vector3,coord: Vector2,c: Color) -> void:
	points.append(p)
	normales.append(n)
	uv.append(coord)
	tons.append(Color(c.r,c.g,c.b,1.0))


func _face(i: int,j: int,k: int,niveau: int) -> void:
	var ids := PackedInt32Array([i,j,k])
	pres.append_array(ids)
	if niveau >= 1:
		moyen.append_array(ids)
	if niveau >= 2:
		loin.append_array(ids)


func _point(a: float,u: float,sortie := 0.0) -> Vector3:
	var z := clampf(u*5,0,4.99999)
	var i := int(z)
	var r := lerpf(PROFILS[v][i],PROFILS[v][i+1],z-i)
	r *= 1 + 0.041*sin(3*a+v+u) + 0.026*sin(7*a-3*u+v)
	var p := centre * (Vector3(cos(a),0,sin(a))*(rayon*r+sortie) + Vector3(0.1*v,0,-0.09)*u*u)
	var pied: float = sol.call(p.x,p.z) if u < 0.3 else centre.origin.y
	p.y = lerpf(pied,centre.origin.y,smoothstep(0,0.3,u)) + hauteur*u + sin(PI*u)*0.051*sin(4*a+v)
	return p


func _normale(a: float,u: float) -> Vector3:
	var x := _point(a+0.03,u)-_point(a-0.03,u)
	var y := _point(a,u+0.015)-_point(a,u-0.015)
	return y.cross(x).normalized() if u < 0.999 else Vector3.UP


func _couleur(a: float,u: float) -> Color:
	var blond := Color("f6c477").lerp(Color("ffe7a7"),0.5+0.44*sin(5*a+2*v+u*6))
	var sec := blond.lerp(Color("d4c7ae"),smoothstep(0.63,1,u)*0.86)
	return Color("82603e").lerp(sec,smoothstep(-0.02,0.29,u))


func poser(t: Trousse,o: Transform3D,r: float,variante: int,terrain: Callable,camp := false,bois: Trousse = null) -> void:
	centre = o
	centre.origin.y = terrain.call(o.origin.x,o.origin.z)
	centres.append(centre.origin)
	rayon = r
	v = posmod(variante,3)
	hauteur = clampf(r*[1.42,1.29,1.51][v],1.6,2.44)
	sol = terrain
	hasard.seed = 741 + variante*73 + int(100*r)
	_coeur()
	_chaume()
	_litiere()
	_effilochage()
	var support := bois if bois else t
	var mat := &"camp" if camp else &"bois"
	support.tube(mat,Transform3D(o.basis,_point(0,1)-Vector3.UP*0.24),0.041,0.032,0.39,6,Color("715038"))
	if v == 1:
		_lest(support,mat,camp)
	var forme: Variant = Vector3(r*1.72,hauteur,r*1.72) if camp else Vector2(r*0.94,hauteur)
	t.solides.append([centre.translated_local(Vector3.UP*hauteur*0.5),forme])


func _coeur() -> void:
	for j in 5:
		var base := points.size()
		for i in COTES+1:
			var a := TAU*i/COTES
			for b in 2:
				var u := (j+b)*0.2
				_sommet(_point(a,u),_normale(a,u),Vector2(i*0.61,0.425-b*0.397),_couleur(a,u))
			if i:
				var k := base+2*i
				_face(k-2,k,k-1,2)
				if j < 4:
					_face(k-1,k,k+1,2)


func _chaume() -> void:
	for j in 6:
		var nombre: int = [23,23,21,19,15,10][j]
		var pas := TAU/nombre
		for i in nombre:
			var a := (i+0.48*j+hasard.randf_range(-0.15,0.15))*pas
			var haut := minf(1,0.235+j*0.153+hasard.randf_range(-0.022,0.022))
			var bas := haut-hasard.randf_range(0.23,0.285)
			var largeur := pas*hasard.randf_range(0.59,0.81)
			var biais := hasard.randf_range(-0.105,0.105)
			var sortie := hasard.randf_range(0.095,0.187)
			var ton := hasard.randf_range(0.89,1.12)
			var debut := hasard.randf()
			var k := points.size()
			for cote in [-1.0,1.0]:
				var ah: float = a+cote*largeur*0.81
				var ab: float = a+cote*largeur+biais
				var u: float = debut+cote*0.32
				var bout := bas+hasard.randf_range(-0.026,0.026)
				var racine := _point(ah,haut,0.023 if j < 5 else 0.037)
				var pointe := _point(ab,bout,sortie)
				var n := _normale(a,(haut+bas)*0.5)
				_sommet(racine,n,Vector2(u,0.035),_couleur(a,haut)*ton*0.91)
				_sommet(pointe,n,Vector2(u,0.994),_couleur(a,bout)*ton*1.08)
			_carte(k,i%2)


func _carte(k: int,niveau: int) -> void:
	_face(k,k+1,k+2,niveau)
	_face(k+1,k+3,k+2,niveau)


func _litiere() -> void:
	for i in 16:
		var a := TAU*i/16 + hasard.randf_range(-0.11,0.11)
		var d := Vector3(cos(a),0,sin(a))
		var sens := d.rotated(Vector3.UP,hasard.randf_range(-1.3,1.3))
		var depart := centre.origin + d*rayon*hasard.randf_range(0.96,1.24)
		var k := points.size()
		for cote: int in [-1,1]:
			for b in 2:
				var p: Vector3 = depart + sens*0.49*b + sens.cross(Vector3.UP)*0.14*cote
				p.y = sol.call(p.x,p.z)+0.018+0.006*sin(i)
				_sommet(p,Vector3.UP,Vector2(cote*0.23,0.68+b*0.31),Color("d9b670"))
		_carte(k,0)


func _lest(t: Trousse,mat: StringName,camp: bool) -> void:
	for a: float in [0.26,PI+0.26]:
		var depart := _point(a,1,0.0)+Vector3.UP*0.032
		for j in range(1,6):
			var fin := _point(a,1-j*0.19,0.092)
			var delta := fin-depart
			var tr := Transform3D(Basis(Quaternion(Vector3.UP,delta.normalized())),depart)
			t.tube(mat,tr,0.018,0.018,delta.length()+0.014,4,Color("94713f"),false)
			depart = fin
		depart.y = sol.call(depart.x,depart.z)-0.02
		var pierre := Transform3D(Basis(Vector3.UP,a),depart)
		t.tube(mat if camp else &"pierre",pierre,0.139,0.088,0.17,6,Color("918374"))


## De profil, les cartes tangentes deviennent presque invisibles. Des mèches
## obliques et plus fines détachent des pointes sur le ciel entre les rangs.
func _effilochage() -> void:
	for i in 22:
		var a := i*2.39996
		var haut := hasard.randf_range(0.23,0.995)
		var bas := haut-hasard.randf_range(0.11,0.22)
		var k := points.size()
		var n := _normale(a,haut)
		var x := hasard.randf()
		for j in 2:
			var b := a+0.086*j
			var racine := _point(b,haut,0.008+j*0.034)
			var pointe := _point(b+0.069,bas,0.085+j*0.143)
			_sommet(racine,n,Vector2(x+0.19*j,0.44),_couleur(a,haut))
			_sommet(pointe,n,Vector2(x+0.19*j,0.996),_couleur(a,bas).lightened(0.08))
		_carte(k,0)
