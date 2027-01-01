extends SceneTree
## Mesure sur les matrices des scènes, avant le rejet des pixels occultés.
## Distance au pied, hauteur verticale en 1080p. Le recul de la caméra s'ajoute.
var simples := {}
var familles := {}
var manques := {}
var proches := {}
var premier := {}
var angles := {}
var decalage := {}
var nombre := {}
var doublons := 0
var tailles := {}
var hors := {}
var pire := {}

func _pose(t: PackedFloat32Array, k: int) -> Transform3D:
	var b := Basis(Vector3(t[k],t[k+4],t[k+8]),Vector3(t[k+1],t[k+5],t[k+9]),Vector3(t[k+2],t[k+6],t[k+10]))
	return Transform3D(b, Vector3(t[k+3],t[k+7],t[k+11]))

func _initialize() -> void:
	_relever.call_deferred()

func _relever() -> void:
	var series := (load("res://ville/series_liees.scn") as PackedScene).instantiate()
	for n: MultiMeshInstance3D in series.get_children():
		if n.visibility_range_begin == 0: continue
		var m := n.multimesh
		var tab := m.buffer
		for i in m.instance_count:
			var t := n.transform*_pose(tab,20*i)
			if simples.has(t): doublons += 1
			simples[t] = (t*m.mesh.get_aabb()).size.y
	for n: MultiMeshInstance3D in series.get_children():
		if n.visibility_range_begin > 0: continue
		var m := n.multimesh
		var tab := m.buffer
		for i in m.instance_count:
			var t := n.transform*_pose(tab,20*i)
			var h := (t*m.mesh.get_aabb()).size.y
			if simples.has(t):
				_noter("série avec relais",maxf(h,simples[t]),44.)
			else:
				_noter("série sans relais",h,20.)
				var cle := "%.2f m, %d triangles"%[h,m.mesh.surface_get_array_index_len(0)/3]
				manques[cle] = int(manques.get(cle,0))+1
	print("Positions communes de plusieurs simples ",doublons,". Variantes sans relais ",manques.size())
	for cle in manques:
		if manques[cle]>=12: print(cle," x",manques[cle])
	series.free()
	for nom in ["ville/decors_lies","ville/marche","ville/etals","terre/donnees/lieux","fabrique/mosquees"]:
		var scene := (load("res://"+nom+".scn") as PackedScene).instantiate()
		for n: GeometryInstance3D in scene.find_children("*","GeometryInstance3D",true,false):
			if n.visibility_range_end<=0 and not n is MultiMeshInstance3D: continue
			var lot := n as MultiMeshInstance3D
			if not lot and not n is MeshInstance3D: continue
			var m: Mesh = lot.multimesh.mesh if lot else n.mesh
			var genre: String = m.surface_get_name(0)
			var b := n.custom_aabb
			if not b.has_surface(): b = n.get_aabb()
			var tab := lot.multimesh.buffer if lot else PackedFloat32Array()
			for i in (lot.multimesh.instance_count if lot else 1):
				var forme := _pose(tab,i*(tab.size()/lot.multimesh.instance_count))*m.get_aabb() if lot else m.get_aabb()
				if genre=="menu":
					var axes := _pose(tab,i*16).basis
					var hauteur := m.get_aabb().size.y*axes.y.length()
					var cle := str(m.get_aabb().size.snappedf(.001))
					var l: Array = tailles.get_or_add(cle,[0,INF,0.,0.,0])
					l[0]+=1
					l[1]=minf(l[1],hauteur)
					l[2]=maxf(l[2],hauteur)
					l[3]=maxf(l[3],forme.size.y)
					l[4]=m.surface_get_array_index_len(0)/3
					forme.size.y = hauteur
				var ecart := forme.get_center().distance_to(b.get_center()) if b.has_surface() else 0.
				if lot and n.custom_aabb.has_surface() and not n.custom_aabb.grow(.03).encloses(forme):
					hors[genre] = hors.get(genre,0)+1
					if not pire.has(genre) or pire[genre][0]<ecart: pire[genre]=[ecart,n.name,forme,b,n.position]
				if n.visibility_range_end<=0: continue
				var fin := 13. if genre=="menu" else n.visibility_range_end-ecart-n.visibility_range_end_margin
				var famille := "village/"+str(n.name) if nom.begins_with("terre") else genre
				_noter(famille,forme.size.y,fin)
				decalage[famille]=maxf(ecart,decalage.get(famille,0.))
		scene.free()
	print("Hors boîte ",hors,pire)
	for cle in tailles: print(cle," ",tailles[cle])
	for cle in nombre:
		print(cle," ",nombre[cle]," écart maxi ",decalage.get(cle,0.)," proche ",proches[cle]," max px ",premier[cle])
	quit()

func _noter(cle: String,h: float,d: float) -> void:
	nombre[cle] = nombre.get(cle,0)+1
	proches[cle] = minf(proches.get(cle,INF),d)
	premier[cle] = maxf(premier.get(cle,0.),h*540/tan(deg_to_rad(30))/maxf(.1,d))
