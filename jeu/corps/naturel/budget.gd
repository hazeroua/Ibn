extends Node3D
## Sans pilote graphique. Même graine, 48 tenues, mêmes distances,
## 60 pas de chauffe, 600 pas à 60 Hz. Hors chargement et navigation.
const Personne := preload("res://corps/couture/personne.gd")
var gens: Array[PassantFoule]=[]
var vitesses := PackedFloat32Array()

func _ready() -> void:
	mesurer.call_deferred()

func mesurer() -> void:
	seed(1347)
	var cam := Camera3D.new()
	add_child(cam)
	for i in 48:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(i,Personne.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		var d := 2.5+.72*i
		p.paraitre(Vector3(0,0,-d),0.)
		p.geste.equiper(&"",&"libre")
		p.geste.amorcer()
		var v := 1.18 if i%2 else 0.
		vitesses.append(v)
		p.etat=PassantFoule.Etat.MARCHE if v>0 else PassantFoule.Etat.PAUSE
		p.poser(&"debout" if v>0 else &"attendre")
		p.corps.voisin=d<8.
		p.corps._tour=i
		p.corps._mesurer()
		gens.append(p)
	var regie: Node=get_viewport().get_meta(&"couture_foule")
	regie._classer(cam)
	var mesures := PackedFloat64Array()
	var images := PackedFloat64Array()
	for k in 660:
		var debut := Time.get_ticks_usec()
		for i in 48:
			var p := gens[i]
			p.geste.avancer(1./60.)
			p.corps.animer(Vector3.FORWARD*vitesses[i],true,1./60.)
		var cout := Time.get_ticks_usec()-debut
		await get_tree().process_frame
		if k>=60:
			mesures.append(cout*.001)
			images.append((Time.get_ticks_usec()-debut)*.001)
	regie._classer(cam)
	_compter()
	images.sort()
	print("Pas complet sans rendu, médiane ",images[300]," p95 ",images[569])
	mesures.sort()
	print("Foule"," CPU ms médiane ",mesures[300]," p95 ",mesures[569])
	get_tree().quit()

func _compter() -> void:
	var textiles := {}
	var niveaux := [0,0,0,0]
	var triangles := 0
	var appels := 0
	var octets := 0
	for p in gens:
		var s := p.corps.squelette
		niveaux[s.get_node("Pans").niveau]+=1
		for m: MeshInstance3D in [s.get_node("Chair"),s.get_node("Habit")]:
			if not m.visible: continue
			for i in m.mesh.get_surface_count():
				triangles+=m.mesh.surface_get_array_index_len(i)/3
				appels+=1
		var mat := s.get_node("Habit").get_active_material(0) as ShaderMaterial
		var carte := mat.get_shader_parameter(&"relief_cousu") as Texture2D
		if carte and not textiles.has(carte):
			textiles[carte]=true
			var im := carte.get_image()
			if im: octets+=im.get_data_size()
	for nom in ["sillons","tissages"]:
		for im in (load("res://corps/donnees/"+nom+".res") as Planches).images:
			octets+=im.get_data_size()
	print("48 passants, niveaux ",niveaux,", triangles ",triangles,", appels couleur ",appels,", cartes ",textiles.size(),", octets ",octets)
