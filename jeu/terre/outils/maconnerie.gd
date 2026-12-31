extends "res://terre/outils/chaux.gd"
## Une même peau de chaux du soubassement au revers du parapet.
## Les anneaux partagent les normales et le développé en mètres, y compris aux angles.


func maison(t: Transform3D, d: Vector3, ton: Color, tour := false) -> void:
	var h := d.y
	var e := 1.48 if tour else 1.0
	var rayon := 0.74 if tour else 0.51
	var phase := t.origin.x*1.65+t.origin.z
	var contour := PackedVector2Array()
	var axes := PackedVector2Array()
	for i in 4:
		var a := (i-1)*PI/2
		var b := i*PI/2
		var coin := Vector2.from_angle(a)+Vector2.from_angle(b)
		var centre := coin*(Vector2(d.x,d.z)*0.5-Vector2.ONE*rayon)
		for j in 5:
			var n := Vector2.from_angle(lerpf(a,b,j/4.0))
			contour.append(centre+rayon*n)
			axes.append(n)
		var v := Vector2.from_angle(b)
		var cote := -v.orthogonal()
		var portee := (d.z if i%2==0 else d.x)-2*rayon
		var depart := contour[-1]
		var pas := ceili(portee/0.85)
		for j in range(1,pas):
			contour.append(depart+cote*portee*j/pas)
			axes.append(v)
	var s := _surface(&"chaux")
	var k: int = s[0].size()
	# Altitude, surépaisseur, sens de la normale, patine de pied.
	var profil := [
		[-0.42,0.31,0.08,0.42],[0.22,0.22,0.22,0.21],[0.66,0.09,0.19,0.08],
		[h*0.52,-0.015,0.05,0.01],[h-0.18,-0.11,0.05,0.0],
		[h+0.29,-0.12,0.16,0.01],[h+0.37,-0.18,0.86,0.0],
		[h+0.39,-0.31,0.99,0.0],[h+0.33,-0.4,0.57,0.04],[h,-0.41,0.0,0.13]]
	var u := 0.0
	var nbre := contour.size()
	for i in nbre+1:
		var p := contour[i%nbre]
		var n := axes[i%nbre]
		if i:
			u += p.distance_to(contour[i-1])
		var f := phase+p.x*0.83+p.y*1.57
		var erosion := 0.09*sin(f)+0.048*cos(f*3.1)-0.115*pow(maxf(0,sin(f*1.6)),9)
		for j in profil.size():
			var a: Array = profil[j]
			var y: float = a[0]
			var r := y/h
			var q: Vector2 = p+n*(a[1]*e+0.042*sin(f+1.6*r)+0.026*sin(2.4*f-r))
			q += Vector2(sin(phase),cos(phase))*r*0.068
			if j>=4 and j<9:
				y += erosion
			var ny: float = a[2]
			var nx := n*sqrt(1.0-ny*ny)*(-1 if j>7 else 1)
			s[0].append(t*Vector3(q.x,y,q.y))
			s[1].append(t.basis*Vector3(nx.x,ny,nx.y))
			s[2].append(Vector2(u,-y-0.12*maxi(0,j-5)))
			s[3].append(ton.darkened(a[3]+0.024*(1+sin(f+r))))
			if i and j:
				var c := k+i*profil.size()+j
				var o := c-profil.size()
				s[4].append_array([o-1,c-1,c,o-1,c,o])
	# Fermer après le dernier anneau pour conserver les indices des colonnes.
	for i in range(1,nbre+1):
		var b := k+(i+1)*profil.size()-1
		var m := t*Vector3(0,h,0)
		carre(&"chaux",m,s[0][b-profil.size()],s[0][b],m,ton.darkened(0.13))
	solides.append([t.translated_local(Vector3.UP*h/2),d+Vector3(0.23,0,0.23)])


func perche(t: Transform3D, a: Vector3, b: Vector3, r: float, ton: Color, mat := &"bois", pans := 6) -> void:
	var v := b-a
	var axe := Basis(Quaternion(Vector3.UP,v.normalized()))
	tube(mat,t*Transform3D(axe,a),r,r*0.86,v.length(),pans,ton,false)


## Un massif en berceau, enduit sur l'extrados et les deux tympans.
func berceau(t: Transform3D, r: float, longueur: float, ton: Color) -> void:
	for i in 16:
		var a := PI*i/16
		var b := PI*(i+1)/16
		var p := Vector3(cos(a),0.73*sin(a),0)*r
		var q := Vector3(cos(b),0.73*sin(b),0)*r
		var z := Vector3.BACK*longueur/2
		carre(&"chaux",t*(p-z),t*(p+z),t*(q+z),t*(q-z),ton)
		for u: float in [-1,1]:
			_oriente(&"chaux",t*(z*u),t*(p+z*u),t*(q+z*u),t*(z*u),ton,t.basis.z*u)

