extends Node3D
## Vérifier l'arbre de jeu et les chemins exclus, y compris au retour de prière.
const Personne := preload("res://corps/couture/personne.gd")
func _ready() -> void:
	_exercer.call_deferred()

func _exercer() -> void:
	var cam := Camera3D.new()
	add_child(cam)
	cam.look_at_from_position(Vector3(.5,1.3,-2.),Vector3.UP)
	var p := PassantFoule.new()
	add_child(p)
	p.preparer(30,Personne.tenue_de_rue(Foule.PROFILS,30,Foule.METIERS))
	p.paraitre(Vector3.ZERO,0.)
	var c := p.corps
	c.voisin=true
	c._mesurer()
	p.geste.equiper(&"",&"libre")
	var r := p.geste.relais
	var erreurs := _souliers(r.pans.niveaux[1])
	for etat: StringName in [&"debout",&"attendre",&"parler",&"vendre",&"assis_siege",&"priere",&"assis",&"bas",&"debout"]:
		c.set_meta(&"accroupi",etat==&"bas")
		p.poser(etat if etat!=&"bas" else &"attendre")
		p.etat=PassantFoule.Etat.MARCHE if etat==&"debout" else PassantFoule.Etat.PAUSE
		if etat==&"assis_siege": p.geste.jouer(&"bonjour",2.,4)
		for k in 38:
			p.geste.avancer(1./60.)
			c.animer(Vector3.FORWARD if etat==&"debout" else Vector3.ZERO,true,1./60.)
			await get_tree().process_frame
		var lu: StringName=c.arbre.get("parameters/etat/current_state")
		print(etat," ",lu," ",c.squelette.get_bone_global_pose(12).origin)
		if c._paumes.active or c._souplesse.bras or c._drape.bras: erreurs+=1
		if not r.active or r.pans.relais!=r: erreurs+=1
		if etat in [&"priere",&"assis",&"bas"] and lu!=etat: erreurs+=1
		if etat==&"assis_siege" and lu!=&"assis_siege": erreurs+=1
		if etat in [&"parler",&"vendre"] and (lu in [&"parler",&"vendre"] or c.pose!=&"attendre"): erreurs+=1
	p.etat=PassantFoule.Etat.PAUSE
	p.poser(&"attendre")
	var lieu:=PlaceFoule.new()
	lieu.reserver_objet(self,&"porteur")
	p.place=lieu
	var sol:=StaticBody3D.new()
	var forme:=CollisionShape3D.new()
	forme.shape=WorldBoundaryShape3D.new()
	sol.add_child(forme)
	add_child(sol)
	await get_tree().physics_frame
	var solo:=p.lien.solo
	solo.depot=lieu.depot
	solo.objet=&"seau"
	solo.phase=solo.BOUCLE
	p.geste.equiper(&"",&"seau")
	var depot := Vector3.ZERO
	for k in 162:
		solo.temps=k/30.
		solo.monter_film(p)
		p.geste.avancer(1./30.)
		p._immobile(1./30.)
		await get_tree().process_frame
		if k==123: depot=p.geste._objet.global_position
		if k>123 and not p.geste._objet.global_position.is_equal_approx(depot): erreurs+=1
	var fond := p.geste._objet.mesh.get_aabb().position.y*p.geste._objet.global_basis.y.length()
	print("Seau au seuil, hauteur du fond ",depot.y+fond)
	if not solo.au_sol or absf(depot.y+fond)>.01: erreurs+=1
	print("Erreurs ",erreurs)
	get_tree().quit(int(erreurs>0))

# Les deux tours de cuir ont la même orientation, même si les pieds
# sont symétriques. Leur éclairage ne doit pas s'inverser au changement de côté.
func _souliers(maille: ArrayMesh) -> int:
	var a := maille.surface_get_arrays(0)
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var p: PackedVector3Array=a[0]
	var faces: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var bilan := Vector2.ZERO
	for i in range(0,faces.size(),3):
		var j := faces[i]
		var k := faces[i+1]
		var m := faces[i+2]
		if uv[j].x>-.99 or uv[k].x>-.99 or uv[m].x>-.99: continue
		if maxf(uv[j].y,maxf(uv[k].y,uv[m].y))>3.01: continue
		var sens := (p[k]-p[j]).cross(p[m]-p[j])
		bilan[int(p[j].x>0.)]+=sens.y
	print("Orientation du cuir ",bilan)
	return int(bilan.x<=0. or bilan.y<=0.)
