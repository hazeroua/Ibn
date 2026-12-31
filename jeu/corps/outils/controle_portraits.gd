extends SceneTree
## Contrôle après compression et réimportation.
## node outils/godot.mjs script res://corps/outils/controle_portraits.gd
const DOSSIER := "res://corps/donnees/fins/"
const LIMITES := [12000,6000,3000,1300,700,600]
const TETES := [4200,1500,480,180,64,64]
var maximum := PackedInt32Array([0,0,0,0,0,0])
var tetes := PackedInt32Array([0,0,0,0,0,0])
var ecart := 0.0
var echecs := 0


func _initialize() -> void:
	var nombre := 0
	for fichier in ResourceLoader.list_directory(DOSSIER):
		if not fichier.begins_with("three_") or not fichier.ends_with(".res"):
			continue
		nombre += 1
		var m := load(DOSSIER + fichier) as ArrayMesh
		var niveaux: Array[ArrayMesh] = [m]
		niveaux.append_array(m.get_meta(&"distances"))
		var precedente := 1000000
		for i in niveaux.size():
			var forme := niveaux[i]
			var taille := forme.surface_get_array_len(0)
			var triangles := forme.surface_get_array_index_len(0)/3
			maximum[i] = maxi(maximum[i],triangles)
			if taille >= precedente or triangles > LIMITES[i] or forme.get_surface_count() != 1 or not _triangles(forme,i):
				printerr("Niveau invalide ",fichier," ",i)
				echecs += 1
			precedente = taille
		if niveaux.size() != LIMITES.size() or not _fermee(m):
			printerr("Joint ou niveaux manquants ",fichier)
			echecs += 1
	print(nombre," portraits, maxima ",maximum,", têtes ",tetes,", ouverture maximale %.2f mm, %d défaut(s)" % [ecart,echecs])
	quit(0 if echecs == 0 and nombre == 141 else 1)


## Vérifier aussi les triangles eux-mêmes après réimportation. Les pièces
## métalliques, les mains et les pieds ne font pas partie de la tête.
func _triangles(m: ArrayMesh, niveau: int) -> bool:
	var a := m.surface_get_arrays(0)
	var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var compte := 0
	if indices.size() % 3 != 0:
		return false
	for j in range(0,indices.size(),3):
		var i := indices[j]
		var genre := roundi(uv[i].x)
		if not (genre == 16 and uv[i].y > 0.05 and uv[i].y < 0.5 or genre in [18,19,20,21]):
			continue
		compte += 1
		if niveau >= 2 and genre >= 19:
			return false
		var u := p[indices[j+1]]-p[i]
		var v := p[indices[j+2]]-p[i]
		var normale := u.cross(v)
		if not normale.is_finite() or normale.length_squared() < 1e-22:
			return false
	tetes[niveau] = maxi(tetes[niveau],compte)
	return compte > 0 and compte <= TETES[niveau]


## Onze paires coïncidentes et deux commissures soudées. La position et tous
## les canaux sauf la mâchoire doivent être identiques sur les deux lèvres.
func _fermee(m: ArrayMesh) -> bool:
	var a := m.surface_get_arrays(0)
	var positions: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var pieces: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var premiere: PackedByteArray = a[Mesh.ARRAY_CUSTOM1]
	var seconde: PackedByteArray = a[Mesh.ARRAY_CUSTOM2]
	var derniere: PackedByteArray = a[Mesh.ARRAY_CUSTOM3]
	var sommets := {}
	var paires := 0
	for i in positions.size():
		var p := positions[i]
		if p.y < 1.53 or p.y > 1.61 or p.z > -0.065 or roundi(pieces[i].x) != 16:
			continue
		var k := 4*i
		if sommets.has(p):
			var j: int = sommets[p]
			var amplitude := absi(premiere[k+1]-premiere[j+1])
			if amplitude > 0:
				if premiere[k+3] != premiere[j+3]:
					return false
				for l in 4:
					if seconde[k+l] != seconde[j+l] or derniere[k+l] != derniere[j+l]:
						return false
				paires += 1
				ecart = maxf(ecart, amplitude*0.29)
		sommets[p] = k
	return paires == 11 and ecart <= 8.0
