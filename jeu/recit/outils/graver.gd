extends Node3D
## Atelier hors jeu. Huit phases de Barq et du cavalier du jeu. La tête
## conserve le relief, les files éloignées n'en gardent que la projection.
const N := 8
const COTE := 104
const ROBES := ["945335","dfc48f","55392d","ac8553"]
const HABITS := ["963b2b","3a5960","b18242","655038"]
var cheval: CorpsCheval
var homme: CorpsAnime
var atlas := Image.create_empty(COTE*N,COTE*8,false,Image.FORMAT_RGBA8)
var volumes: Array[ArrayMesh] = []
var robes: Array = [volumes,[],[]]
var tissus := PackedColorArray()
var profondeur := PackedFloat32Array()

func _ready() -> void:
	cheval = CorpsCheval.new()
	add_child(cheval)
	cheval.monte = true
	homme = Corps.passant(415,{"profil":"marchand","tenue":"ceinte","variante":2})
	add_child(homme)
	homme.poser(&"en_selle")
	profondeur.resize(COTE*COTE)
	for i in 45:
		cheval.avancer(1.95,1./60)
		homme.animer(Vector3.ZERO,true,1./60)
		await get_tree().process_frame
	var chair := homme.squelette.get_node("Chair") as MeshInstance3D
	var corps := cheval.os.get_node("Ombre") as MeshInstance3D
	var bas: ArrayMesh = chair.mesh.get_meta("distances")[-2]
	var dernier := -1
	for i in 125:
		cheval.avancer(1.95,1./60)
		homme.animer(Vector3.ZERO,true,1./60)
		await get_tree().process_frame
		var instant := int(cheval.phase_vue*N)
		if dernier==instant: continue
		dernier = instant
		var phase := volumes.size()
		var bete := _peau(corps.mesh,cheval.os,corps.skin)
		var cavalier := _peau(bas,homme.squelette,chair.skin)
		var assise := cheval.assise().origin
		for j in cavalier.size(): cavalier[j] += assise
		print("Phase ",phase," ",cheval.phase_vue," sabots et selle ",_borne(bete)," cavalier ",_borne(cavalier))
		var ib: PackedInt32Array = corps.mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX]
		var ic: PackedInt32Array = bas.surface_get_arrays(0)[Mesh.ARRAY_INDEX]
		for genre in 4:
			var sommets := bete.duplicate()
			var indices := ib.duplicate()
			tissus.clear()
			var chameau := genre==3
			for j in sommets.size():
				var p := sommets[j]
				var robe := Color(ROBES[genre])
				var museau := p.z<-.98 and p.y<1.6
				if chameau:
					var cou := smoothstep(.47,1.05,-p.z)*smoothstep(.97,1.49,p.y)
					p.y += .55*smoothstep(1.,1.54,p.y)*(1.-smoothstep(.04,.59,absf(p.z-.12)))
					p.y += .41*smoothstep(.03,1.,p.y)+cou*.68
					p.z -= cou*.49
					p.z *= 1.1
					sommets[j] = p
				if p.y<.34 or museau: robe = robe.darkened(.46)
				tissus.append(robe)
			if not chameau:
				for k in ic: indices.append(k+sommets.size())
				for p in cavalier:
					sommets.append(p)
					var couleur := Color(HABITS[genre])
					if p.y<1.19: couleur = Color("352822")
					if p.y>2.12: couleur = Color("a66b42")
					if p.y>2.30: couleur = Color("eedbb3")
					tissus.append(couleur)
				_piece(sommets,indices,Vector3(0,1.28,0),Vector3(.28,.11,.44),Color("713a22"))
				for cote in [-1,1]:
					_rouleau(sommets,indices,Vector3(.28*cote,1.23,.38),Vector3(.096,.18,.18),Color("804521"))
				if genre!=2:
					_piece(sommets,indices,Vector3(.27,2.29,-.28),Vector3(.019,1.58,.019),Color("634327"))
			else:
				for cote in [-1,1]:
					_rouleau(sommets,indices,Vector3(.38*cote,1.81,.12),Vector3(.25,.34,.81),Color("c39865"))
					_rouleau(sommets,indices,Vector3(.33*cote,2.1,.09),Vector3(.19,.16,.71),Color("97543b"))
				for k in 4:
					_piece(sommets,indices,Vector3(.25,2.17+.056*k,.15),Vector3(.033,.033,1.4),Color("473123"))
			var normales := PackedVector3Array()
			normales.resize(sommets.size())
			for j in range(0,indices.size(),3):
				var u := indices[j]
				var v := indices[j+1]
				var w := indices[j+2]
				var face := (sommets[w]-sommets[u]).cross(sommets[v]-sommets[u]).normalized()
				normales[u] += face
				normales[v] += face
				normales[w] += face
			for j in normales.size(): normales[j] = normales[j].normalized()
			var a := []
			a.resize(Mesh.ARRAY_MAX)
			a[Mesh.ARRAY_VERTEX] = sommets
			a[Mesh.ARRAY_INDEX] = indices
			a[Mesh.ARRAY_COLOR] = tissus
			a[Mesh.ARRAY_NORMAL] = normales
			var m := ArrayMesh.new()
			m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
			if chameau: montures.append(m)
			else: robes[genre].append(m)
			for vue in 2:
				_imprimer(sommets,indices,normales,phase,genre+4*vue,1.07 if vue else .23)
		if volumes.size()==N: break
	atlas.fix_alpha_edges()
	atlas.generate_mipmaps()
	var livre := Resource.new()
	livre.set_meta("barq",robes)
	livre.set_meta("chameaux",montures)
	livre.set_meta("atlas",atlas)
	var ok := volumes.size()==N and ResourceSaver.save(livre,"res://recit/donnees/cortege.res",ResourceSaver.FLAG_COMPRESS)==OK
	print("Gravure ",ok)
	get_tree().quit(0 if ok else 1)

var montures: Array[ArrayMesh] = []

func _borne(v: PackedVector3Array) -> AABB:
	var b := AABB(v[0],Vector3.ZERO)
	for p in v: b = b.expand(p)
	return b

func _peau(m: Mesh,s: Skeleton3D,peau: Skin) -> PackedVector3Array:
	var a := m.surface_get_arrays(0)
	var positions: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	var poses: Array[Transform3D] = []
	for i in peau.get_bind_count():
		var n := peau.get_bind_bone(i)
		if n<0: n = s.find_bone(peau.get_bind_name(i))
		poses.append(s.get_bone_global_pose(n)*peau.get_bind_pose(i))
	var nombre := os.size()/positions.size()
	for i in positions.size():
		var p := Vector3.ZERO
		for k in nombre:
			var j := i*nombre+k
			if poids[j]>.0001: p += poses[os[j]]*positions[i]*poids[j]
		positions[i] = p
	return positions

func _rouleau(v: PackedVector3Array,ix: PackedInt32Array,p: Vector3,taille: Vector3,c: Color) -> void:
	# La tente roulée, avec ses deux liens. Les bords de la toile restent
	# visibles au-delà du dernier tour de corde.
	for i in 9:
		var rayon := .85 if i in [0,8] else (.97 if i in [2,6] else 1.)
		var ton := Color("583d2b") if i in [2,6] else c
		for j in 9:
			var a := j*TAU/9
			var z: float = [-1.,-.93,-.7,-.63,0.,.61,.68,.94,1.][i]
			var k := v.size()
			v.append(p+taille*Vector3(cos(a)*rayon,sin(a)*rayon,z))
			tissus.append(ton.darkened(.05*(j%3)))
			if i:
				var l := k+1 if j<8 else k-8
				ix.append_array(PackedInt32Array([k-9,k,l,l,l-9,k-9]))
	for i: int in [0,8]:
		var o := v.size()-81+9*i
		for j in range(1,8):
			if i: ix.append_array(PackedInt32Array([o,o+j+1,o+j]))
			else: ix.append_array(PackedInt32Array([o,o+j,o+j+1]))

func _piece(v: PackedVector3Array,ix: PackedInt32Array,p: Vector3,taille: Vector3,c: Color) -> void:
	var o := v.size()
	for i in 8:
		v.append(p+taille*Vector3(1 if i&1 else -1,1 if i&2 else -1,1 if i&4 else -1))
		tissus.append(c)
	for i in [0,1,3,0,3,2,4,6,7,4,7,5,0,2,6,0,6,4,1,5,7,1,7,3,2,3,7,2,7,6,0,4,5,0,5,1]:
		ix.append(o+i)

func _imprimer(v: PackedVector3Array,ix: PackedInt32Array,n: PackedVector3Array,col: int,ligne: int,angle: float) -> void:
	profondeur.fill(-INF)
	var points := PackedVector2Array()
	var vers := Vector3(sin(angle),0,-cos(angle))
	var droite := Vector3.UP.cross(vers)
	for p in v:
		points.append(Vector2(.5+droite.dot(p)/4.,.975-p.y/4.)*COTE)
	for k in range(0,ix.size(),3):
		var i := ix[k]
		var j := ix[k+1]
		var l := ix[k+2]
		var a := points[i]
		var b := points[j]
		var c := points[l]
		var aire := (b-a).cross(c-a)
		if absf(aire)<.001: continue
		var couleur := tissus[i]*(.46+.47*maxf(0,n[i].dot(Vector3(.5,.8,.24))))
		couleur.a = 1
		var lo := Vector2i(a.min(b).min(c).max(Vector2.ZERO))
		var hi := Vector2i(a.max(b).max(c).min(Vector2.ONE*(COTE-1)))
		for y in range(lo.y,hi.y+1):
			for x in range(lo.x,hi.x+1):
				var d := Vector2(x+.5,y+.5)-a
				var u := d.cross(c-a)/aire
				var w := (b-a).cross(d)/aire
				if u<0 or w<0 or u+w>1: continue
				var z := vers.dot(v[i]*(1-u-w)+v[j]*u+v[l]*w)
				var place := x+COTE*y
				if z>profondeur[place]:
					profondeur[place] = z
					atlas.set_pixel(col*COTE+x,ligne*COTE+y,couleur)
