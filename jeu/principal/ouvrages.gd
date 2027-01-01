extends RefCounted
## Noms de la composition, dans l'ordre de l'import. Un étage de poteries
## peut avoir deux nœuds, mais il garde son numéro de lot.
const COMPOSITION := "res://ville/lieux/compositions_tunis.json"
const BATI := ["porte","arc","fenêtre","pénombre","montant","seuil","linteau",
	"marche","pilier","corniche","encadrement","jambage","colonne","escalier"]

static func familles(lots: Node) -> Dictionary:
	var resultat := {}
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(COMPOSITION))
	var k := 0
	for serie: Array in d.series:
		var famille: String = serie[0].get_slice(" ",0)
		for fiche: Array in serie[1]:
			k+=1
			var cle := "s%d"%k
			var n := lots.get_node_or_null(cle) as MultiMeshInstance3D
			if not n or absf(n.position.x-fiche[0])>.01 or absf(n.position.z-fiche[1])>.01:
				push_error("Composition décalée au lot "+cle)
				return {}
			var haut := lots.get_node_or_null(cle+"_haut") as MultiMeshInstance3D
			var total := n.multimesh.instance_count
			if haut:
				total+=haut.multimesh.instance_count
				resultat[haut.name]=famille
			if total!=int(fiche[2]):
				push_error("Effectif différent "+cle)
				return {}
			resultat[n.name]=famille
	if resultat.size()!=lots.get_child_count():
		push_error("Lots absents de la composition")
		return {}
	return resultat

## Le pied de l'ouvrage est le même pour la tête et les montants.
## Le bas peut être étiré, alors que le cintre suit la largeur.
static func attaches(lots: Node, noms: Dictionary, hauteurs: Dictionary) -> Dictionary:
	var pieds := {}
	var arcs := []
	var departs := {}
	for n: MultiMeshInstance3D in lots.get_children():
		var famille: String = noms.get(n.name,"")
		if famille not in BATI: continue
		var m := n.multimesh
		var t := m.buffer
		for j in range(0,t.size(),20):
			var p := n.position + Vector3(t[j+3],t[j+7],t[j+11])
			departs[p]=0.
			if n.visibility_range_begin>0.: continue
			if famille=="porte":
				var haut := p+Vector3.UP*m.mesh.get_aabb().end.y*t[j+5]
				pieds[haut.snappedf(.001)]=p
			elif famille=="arc":
				arcs.append(p)
	for p: Vector3 in arcs:
		var cle := p.snappedf(.001)
		if not pieds.has(cle): continue
		var pied: Vector3 = pieds[cle]
		var ecart := p.y-pied.y
		var h := maxf(hauteurs[pied],ecart+hauteurs[p])
		hauteurs[p]=h
		hauteurs[pied]=h
		departs[p]=ecart
	return departs

## Une boîte intacte ne garantit pas que les deux jambages subsistent.
## Garder l'index d'origine jusqu'au relais par la maçonnerie simple.
static func sans_perte(m: ArrayMesh) -> ArrayMesh:
	var surfaces: Array = m.get("_surfaces")
	var change := false
	for surface: Dictionary in surfaces:
		if surface.erase("lods"): change=true
	if not change: return m
	var copie := ArrayMesh.new()
	copie.set("_surfaces",surfaces)
	for j in m.get_surface_count():
		copie.surface_set_material(j,m.surface_get_material(j))
	return copie
