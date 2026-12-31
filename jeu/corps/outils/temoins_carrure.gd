extends SceneTree
## À lancer avant de remplacer les ressources. Aucun corps dévêtu dans les témoins.
const DOSSIER := "res://corps/outils/sortie/temoins/"
const VUES := ["heros","marchand_ceinte_0","porteur_ceinte_0","tisseuse_haik_0",
	"tisseuse_foulard_0","forgeron_tablier_0","ancien_burnous_0"]

func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(DOSSIER)
	var chiffres := {}
	var regards := {}
	var pivots := {}
	for nom in DirAccess.get_files_at("res://corps/donnees/fins"):
		if not nom.begins_with("three_") or not nom.ends_with(".res"):
			continue
		var taille := nom.trim_prefix("three_").trim_suffix(".res")
		for fin in [true,false]:
			var chemin := "res://corps/donnees/"+("fins/" if fin else "")+nom
			if fin and VUES.has(taille):
				var copie := DOSSIER + taille + ".res"
				if not FileAccess.file_exists(copie) and DirAccess.copy_absolute(chemin,copie) != OK:
					printerr("Copie impossible pour ",taille)
					quit(1)
					return
				chemin = copie
			var m := load(chemin) as ArrayMesh
			var cle := ("fin_" if fin else "three_")+taille
			var axes: PackedVector3Array = m.get_meta(&"pivots_yeux")
			pivots[cle] = axes.to_byte_array().hex_encode()
			var l := [m.surface_get_array_index_len(0)/3]
			if fin:
				for q in m.get_meta(&"distances",[]):
					l.append(q.surface_get_array_index_len(0)/3)
				var a := m.surface_get_arrays(0)
				var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
				var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
				var yeux := {}
				for i in a[Mesh.ARRAY_INDEX]:
					if uv[i].x == 19:
						yeux[i] = PackedVector3Array([p[i]]).to_byte_array().hex_encode()
				regards[cle] = yeux.values()
			elif taille != "heros":
				l.append_array([1450,750])
			chiffres[cle]=l
	for nom: String in ["budgets","regards","pivots"]:
		var chemin := DOSSIER+nom+".json"
		if not FileAccess.file_exists(chemin):
			var f := FileAccess.open(chemin,FileAccess.WRITE)
			f.store_string(JSON.stringify(chiffres if nom=="budgets" else regards if nom=="regards" else pivots))
	print(chiffres.size(), " budgets et ",regards.size()," portraits")
	quit()
