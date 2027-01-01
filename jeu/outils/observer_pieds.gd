extends "res://essais/pieds.gd"
## Même essai et même verdict que pieds.gd. Comparer sur les mêmes images
## la hauteur des os et le déplacement de la pince pendant le vrai contact.
var suivi := false
var etats := [[],[],[],[]]
var ancres := [Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO]
var glisse := 0.
var nombre := 0
func _mesurer_barq(h: Heros,s: Skeleton3D) -> void:
	suivi = true
	await super._mesurer_barq(h,s)

func _relever() -> void:
	super._relever()
	if not suivi: return
	var b := Monde.barq as Barq
	var a := b.corps.appuis
	if etats[0].is_empty(): print("Allure au départ de la mesure ",b.velocity.length())
	for i in 4:
		if a.poses[i]:
			if etats[i].is_empty() or not etats[i].back():
				ancres[i] = a.pinces[i]
				nombre += 1
			else:
				glisse = maxf(glisse,a_plat(ancres[i],a.pinces[i]))
		etats[i].append(a.poses[i])

func _finir_releve() -> Vector2:
	if suivi:
		var erreurs := 0
		var doubles := 0
		for i in 4:
			var r: Array = _releves[i]
			var haut := PackedFloat32Array()
			for p: Vector3 in r: haut.append(p.y)
			haut.sort()
			var y := haut[int(haut.size()*.1)]
			var a := (Monde.barq as Barq).corps.appuis
			var j := (a._os.find(_os[i])-3)>>2
			for k in range(1,r.size()):
				if r[k].y<y+POSE and r[k-1].y<y+POSE:
					doubles += 1
					if not etats[j][k] or not etats[j][k-1]: erreurs += 1
			# Les quatre relevés doivent rester complets jusqu'à la fin.
		print("Contacts réels ",nombre," glissement max ",glisse*100.," cm. Paires hors appui ",erreurs," / ",doubles)
		for a in etats: a.clear()
		glisse = 0.
		nombre = 0
	return super._finir_releve()
