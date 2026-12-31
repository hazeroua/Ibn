extends "res://terre/outils/trousse.gd"
## Les mêmes pièces rurales, avec un chanfrein de chaux et une arase reprise
## à la main. Le pied et les dimensions de collision restent ceux de la pièce.
func boite(nom: StringName, t: Transform3D, taille: Vector3, teinte: Color, solide := false, fruit := 0.0, dessous := false) -> void:
	var x := taille.x*0.5
	var z := taille.z*0.5
	var h := taille.y
	var e := minf(0.078,minf(minf(x,z)-fruit,h)*0.32)
	if e < 0.012 or nom == &"bois":
		super.boite(nom,t,taille,teinte,solide,fruit,dessous)
		return
	var bas := PackedVector3Array()
	var haut := PackedVector3Array()
	var toit := PackedVector3Array()
	var phase := t.origin.x*3.1 + t.origin.z*0.89
	for i in 8:
		var a := 1.0 if i in [1,2,3,4] else -1.0
		var b := 1.0 if i in [3,4,5,6] else -1.0
		var l := e if i in [0,1,4,5] else 0.0
		var p := e-l
		var y := h+sin(phase+i*1.72)*e*0.52
		var r := fruit+e*0.18*sin(phase*0.9+i)
		bas.append(t*Vector3(a*(x-l),0,b*(z-p)))
		haut.append(t*Vector3(a*(x-l-r),y-e,b*(z-p-r)))
		toit.append(t*Vector3(a*(x-l-r-e*0.7),y,b*(z-p-r-e*0.7)))
	for i in 8:
		var j := (i+1)%8
		carre(nom,bas[i],bas[j],haut[j],haut[i],teinte.darkened(0.025*(i%3)))
		carre(nom,haut[i],haut[j],toit[j],toit[i],teinte.lightened(0.035))
		if i%2 == 0:
			carre(nom,t*Vector3(0,h,0),toit[i],toit[j],toit[(i+2)%8],teinte)
			if dessous:
				carre(nom,t.origin,bas[(i+2)%8],bas[j],bas[i],teinte.darkened(0.14))
	if solide:
		solides.append([t.translated_local(Vector3.UP*h*0.5),taille])
