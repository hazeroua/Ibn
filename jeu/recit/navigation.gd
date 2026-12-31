extends Node3D
## La carte publique reste intacte. Une petite couche privée relie les îlots
## absents de la navigation de rue. Les extrémités des liens sont les élans réels.
const Lieux := preload("res://recit/lieux.gd")
var carte: RID
var liens: Dictionary[String,NavigationLink3D] = {}
var lieux: Lieux

func installer(l: Lieux) -> void:
	lieux = l
	carte = NavigationServer3D.map_create()
	NavigationServer3D.map_set_use_async_iterations(carte,false)
	NavigationServer3D.map_set_link_connection_radius(carte,.55)
	NavigationServer3D.map_set_active(carte,true)
	var descente: Array[String] = ["terrasse_rachid"]
	descente.append_array(l.chemins.maison_descente)
	_ruban(descente)
	_ruban(l.course)

func _ruban(route: Array[String]) -> void:
	var maille := NavigationMesh.new()
	var sommets := PackedVector3Array()
	for i in route.size():
		var p := lieux.points[route[i]]
		var avant := lieux.points[route[maxi(i-1,0)]]
		var apres := lieux.points[route[mini(i+1,route.size()-1)]]
		var travers := (apres-avant).cross(Vector3.UP).normalized()*.27
		sommets.append(p-travers)
		sommets.append(p+travers)
	maille.vertices = sommets
	for i in route.size()-1:
		var nom := route[i]
		if lieux.sauts.has(nom) or nom in lieux.ville.planches:
			var lien := NavigationLink3D.new()
			lien.start_position = lieux.points[nom]
			lien.end_position = lieux.points[route[i+1]]
			lien.bidirectional = false
			lien.set_navigation_map(carte)
			add_child(lien)
			liens[nom] = lien
		else:
			var j := i*2
			maille.add_polygon(PackedInt32Array([j,j+1,j+3,j+2]))
	var region := NavigationRegion3D.new()
	region.navigation_mesh = maille
	region.set_navigation_map(carte)
	NavigationServer3D.region_set_use_async_iterations(region.get_rid(),false)
	add_child(region)

func _exit_tree() -> void:
	if carte.is_valid():
		NavigationServer3D.free_rid(carte)
		carte = RID()
