extends RefCounted
## Mesures et regroupement hors ligne. Même calcul au montage si la source
## a changé. Les matrices restent locales au premier lot de chaque tuile.
const FICHIER := "res://principal/series.res"
const VERSION := 5
const Ouvrages := preload("res://principal/ouvrages.gd")

static func appliquer(lots: Node, decors: Node, loin: ShaderMaterial, series: Array[MultiMeshInstance3D], rayons: PackedFloat32Array) -> bool:
	if lots.scene_file_path.is_empty() or not ResourceLoader.exists(FICHIER):
		return false
	var limites := load(FICHIER)
	if not limites or limites.get_meta(&"version",0)!=VERSION:
		return false
	if not decors.scene_file_path.is_empty() and limites.get_meta(&"decors") == signature(decors):
		var menus: Dictionary = limites.get_meta(&"menus")
		for objet in decors.get_children():
			if menus.has(objet.name):
				objet.set_meta(&"bornes_sol", menus[objet.name])
	if limites.get_meta(&"source") != signature(lots):
		return false
	return monter(lots,loin,series,rayons,limites.get_meta(&"groupes"))

## Un seul calcul par scène montée, partagé avec les îlots.
static func signature(scene: Node) -> String:
	if not scene.has_meta(&"empreinte_affichage"):
		scene.set_meta(&"empreinte_affichage",FileAccess.get_sha256(scene.scene_file_path))
	return scene.get_meta(&"empreinte_affichage")


## Le pavage redresse les débris. La hauteur du sol vient du lieu au montage.
static func sol(m: MultiMesh) -> Array:
	var t := m.buffer
	var taille := m.mesh.get_aabb().size
	var boite := AABB()
	var hauteur := 0.
	for k in range(0,t.size(),16):
		var centre := Vector3(t[k+3],0.,t[k+11])
		boite = AABB(centre,Vector3.ZERO) if k==0 else boite.expand(centre)
		var h := taille.y*Vector3(t[k+1],t[k+5],t[k+9]).length()
		hauteur = maxf(hauteur,maxf(h,maxf(taille.x,taille.z)*.085))
	return [boite.grow(1.),hauteur]


static func calculer(lots: Node) -> Array:
	var familles := Ouvrages.familles(lots)
	var hauteurs := {}
	var tampons := []
	var groupes := []
	var tuiles := {}
	for n: MultiMeshInstance3D in lots.get_children():
		var m := n.multimesh
		var t := m.buffer
		var forme := m.mesh.get_aabb()
		tampons.append(t)
		for j in range(0,t.size(),20):
			var b := Basis(Vector3(t[j],t[j+4],t[j+8]),Vector3(t[j+1],t[j+5],t[j+9]),Vector3(t[j+2],t[j+6],t[j+10]))
			var p := n.position + Vector3(t[j+3],t[j+7],t[j+11])
			var h := (Transform3D(b,Vector3.ZERO)*forme).size.y
			hauteurs[p] = maxf(h,hauteurs.get(p,0.))
	var attaches := Ouvrages.attaches(lots,familles,hauteurs)
	for k in lots.get_child_count():
		var n := lots.get_child(k) as MultiMeshInstance3D
		var m := n.multimesh
		var t: PackedFloat32Array = tampons[k]
		var cible := k
		var loin := n.visibility_range_begin>0.
		if loin:
			var tuile := Vector2i((Vector2(n.position.x,n.position.z)/128.).floor())
			var ici: Dictionary = tuiles.get_or_add(tuile,{})
			cible = ici.get_or_add(m.mesh,k)
		groupes.append([AABB(),AABB(),0.,PackedFloat32Array()] if cible==k else [])
		var ligne: Array = groupes[cible]
		var famille: String = familles.get(n.name,"")
		if ligne.size()==4: ligne.append(famille)
		var decalage := n.position-(lots.get_child(cible) as Node3D).position
		var forme := m.mesh.get_aabb()
		for j in range(0,t.size(),20):
			var p := Vector3(t[j+3],t[j+7],t[j+11])
			var h: float = hauteurs[n.position+p]
			# La matière est un entier. La fraction inutilisée conserve la même
			# hauteur sur toutes les variantes superposées (32 bits Forward+).
			t[j+19] = roundf(t[j+19]) + minf(.49,h/16.)
			if famille in Ouvrages.BATI:
				# Les matières utilisent 0 à 25. Le bit 6 marque le bâti,
				# la fraction de la première teinte donne la hauteur du pied.
				t[j+19]+=64.
				t[j+15]=roundf(t[j+15])+float(attaches[n.position+p])/16.
			p += decalage
			t[j+3]=p.x
			t[j+7]=p.y
			t[j+11]=p.z
			var b := Basis(Vector3(t[j],t[j+4],t[j+8]),Vector3(t[j+1],t[j+5],t[j+9]),Vector3(t[j+2],t[j+6],t[j+10]))
			var boite := Transform3D(b,p)*forme
			var debut: bool = j==0 and ligne[3].is_empty()
			ligne[0] = boite if debut else ligne[0].merge(boite)
			ligne[1] = AABB(p,Vector3.ZERO) if debut else ligne[1].expand(p)
			ligne[2] = maxf(ligne[2],h)
		ligne[3].append_array(t)
	for ligne: Array in groupes:
		if ligne.is_empty(): continue
		var centres: AABB = ligne[1]
		var c: Vector3 = ligne[0].get_center()
		ligne[1] = (c-centres.position).abs().max((centres.end-c).abs()).length()
		if ligne[4]=="arc": ligne[1]+=ligne[2]
	return groupes

static func monter(lots: Node,loin: ShaderMaterial,series: Array[MultiMeshInstance3D],rayons: PackedFloat32Array,groupes: Array) -> bool:
	if groupes.size()!=lots.get_child_count(): return false
	var enfants := lots.get_children()
	var formes := {}
	var fusion: Dictionary = lots.get_meta(&"fusion",{})
	for k in groupes.size():
		var i := enfants[k] as MultiMeshInstance3D
		var ligne: Array = groupes[k]
		if ligne.is_empty() or fusion.has(i.name):
			i.free()
			continue
		if i.visibility_range_begin>0.:
			i.material_override = loin
		var t: PackedFloat32Array = ligne[3]
		# Ne pas altérer les ressources partagées du PackedScene.
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.use_custom_data = true
		var source := i.multimesh.mesh as ArrayMesh
		m.mesh = source
		if ligne[4] in Ouvrages.BATI:
			i.set_meta(&"ouvrage",ligne[4])
			if not formes.has(source): formes[source]=Ouvrages.sans_perte(source)
			m.mesh=formes[source]
		m.instance_count = t.size()/20
		m.custom_aabb = ligne[0]
		m.buffer = t
		i.multimesh = m
		i.set_meta(&"hauteur",ligne[2])
		series.append(i)
		rayons.append(ligne[1])
	return true
