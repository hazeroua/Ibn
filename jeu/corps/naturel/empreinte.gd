extends Node3D
const Personne := preload("res://corps/couture/personne.gd")
func _ready() -> void:
	examiner.call_deferred()

var erreurs := 0
var faits := {}
func examiner() -> void:
	for i in Foule.RESERVE:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(i,Personne.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		var cle := str(p.corps.get_meta(&"couture"))
		if not faits.has(cle):
			faits[cle]=true
			p.paraitre(Vector3.ZERO,0.)
			_controler(p,cle)
		p.free()
	print(faits.size()," patrons, défauts ",erreurs)
	get_tree().quit(int(erreurs>0))

func _controler(p: PassantFoule,cle: String) -> void:
	var s := p.corps.squelette
	var lecteur := p.corps.get_node(^"Gestes") as AnimationPlayer
	p.corps.arbre.active=false
	lecteur.play("corps/marche")
	var outil := p.geste._objet
	p.geste.equiper(&"",&"ballot")
	p.etat=PassantFoule.Etat.MARCHE
	var sac := TriangleMesh.new()
	sac.create_from_faces(outil.mesh.get_faces())
	var tissu := preload("res://foule/outils/mesure_tissu.gd").new()
	tissu.preparer(s)
	var petit := INF
	var grand := -INF
	for k in 60:
		p.corps._cycle=k/60.
		lecteur.seek(lecteur.current_animation_length*p.corps._cycle,true)
		preload("res://corps/naturel/actions.gd").jouer(p,true)
		var inverse := outil.transform.affine_inverse()
		for i in tissu.plis.size():
			var j := tissu.peau.get_bind_bone(i)
			if j<0: j=s.find_bone(tissu.peau.get_bind_name(i))
			if j>=0: tissu.plis[i]=s.get_bone_global_pose(j)*tissu.peau.get_bind_pose(i)
		for cote in 2:
			var ecarts := PackedFloat32Array([INF,INF,INF,INF,INF,INF])
			for i in tissu.paume[cote]:
				var os := tissu.os[i*4]-12-cote*24
				var n := (os+2)/3
				var pt := inverse*tissu._plier(i)
				var axe := pt.normalized()
				var contact := sac.intersect_ray(axe,-axe)
				if contact:
					var jeu := (pt.length()-Vector3(contact.position).length())*1000
					if jeu<ecarts[n]:
						ecarts[n]=jeu

			for d in ecarts:
				petit=minf(d,petit)
				grand=maxf(d,grand)
	print(cle," en mm ",petit," à ",grand)
	erreurs+=int(petit<0 or grand>8.)
