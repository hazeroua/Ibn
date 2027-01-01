extends "res://corps/couture/outils/appuis.gd"
## Rejouer côté processeur le cas particulier du banc. Le maillage pris en
## compte est celui du costume du jeu, y compris les plis et le pantalon.
const Lecture := preload("res://corps/naturel/lecteur.gd")
var bras: Array[Vector3]=[]
var rayons := PackedFloat32Array()

func _jouer() -> void:
	add_child(camera)
	camera.look_at_from_position(Vector3(.58,1.11,-1.27),Vector3(0,.72,-.22))
	for numero: int in [29]:
		var p := PassantFoule.new()
		add_child(p)
		var options := Couture.tenue_de_rue(Foule.PROFILS,numero,Foule.METIERS)
		p.preparer(numero,options)
		p.paraitre(Vector3.ZERO,0.)
		var l := Lecture.new()
		l.installer(p.corps)
		l.complet=true
		l.sol=false
		l.regard=false
		p.corps.pose=&"assis_siege"
		var s := l.os
		var os: Array[Transform3D]=[]
		s.skeleton_updated.connect(func(): os.clear(); _lire(s,os))
		await get_tree().process_frame
		for parler in [false,true]:
			l.lecteur.stop()
			l.actuel=&""
			l.jouer(&"Sitting_Talking_Loop" if parler else &"Sitting_Idle_Loop",0.)
			# Pendant la parole, la main peut quitter la cuisse.
			transition=parler
			plus_bas=INF
			plus_haut=-INF
			for i in 24:
				l.lecteur.seek(l.lecteur.current_animation_length*i/24.,true)
				l.avancer(.001)
				await get_tree().process_frame
				if os.is_empty():
					erreurs+=1
					continue
				bras.clear()
				rayons.clear()
				for cote in 2:
					for noms in [l.tissu.COUDES,l.tissu.POIGNETS,l.tissu.BOUTS]:
						var valeur: Vector4=l.tissu.habit.get_instance_shader_parameter(noms[cote])
						bras.append(Vector3(valeur.x,valeur.y,valeur.z))
						rayons.append(valeur.w)
				_verifier("%d %d"%[numero,i],p.corps.pose,l.tissu.pans,os,0,false)
			print("Parole " if parler else "Banc au repos ",plus_bas*1000.," à ",plus_haut*1000.," mm")
		p.free()
	print(total," contrôles de main, erreurs ",erreurs)
	get_tree().quit(int(erreurs>0))

func _etoffe(maille: ArrayMesh,a: Array,plis: Plis,liens: Array[Transform3D]) -> PackedVector3Array:
	var v := super._etoffe(maille,a,plis,liens)
	if "--brut" in OS.get_cmdline_user_args(): return v
	for i in v.size():
		var carte: Vector2=a[Mesh.ARRAY_TEX_UV][i]
		var bain: float=a[Mesh.ARRAY_COLOR][i].a
		if bain<.25 or (bain<.75 and carte.x<.382 and carte.y>.556) or v[i].y>1.53: continue
		var contact := 0.
		for j in [0,3]:
			contact=maxf(contact,_recul(v[i],bras[j],bras[j+1],rayons[j]))
			contact=maxf(contact,_recul(v[i],bras[j+1],bras[j+2],rayons[j+2]))
		v[i].y-=contact
	return v

func _recul(v: Vector3,a: Vector3,b: Vector3,r: float) -> float:
	var ecart := v-Geometry3D.get_closest_point_to_segment(v,a,b)
	var carre := ecart.x*ecart.x+ecart.z*ecart.z
	var bord := 1.-smoothstep(r*r*.68,r*r*1.65,carre)
	var contact := sqrt(maxf(0.,r*r-carre*.64))+ecart.y
	return bord*clampf(contact,0.,.086)*smoothstep(-.115,-.045,-ecart.y)
