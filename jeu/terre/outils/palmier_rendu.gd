extends RefCounted
## Projection orthographique et tampon de profondeur, comme dans epreuve.gd.
## Les vues destinées au jeu conservent une lumière diffuse, sans ombre solaire fixe.
var bois: Image
var dattes: Image
var feuille: Image
var vues: Image
var photo: Image
var profondeur := PackedFloat32Array()
var direction: Vector3
var soleil := Vector3(-0.74,0.65,0.39).normalized()
var cuisson := false


func tirer(m: ArrayMesh,centre: Vector3,vers: Vector3,taille: Vector2i,champ: Vector2) -> Image:
	direction = vers.normalized()
	var droite := Vector3.UP.cross(direction).normalized()
	var haut := direction.cross(droite)
	var a := m.surface_get_arrays(0)
	var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var n: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var tons: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var ids: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	photo = Image.create_empty(taille.x,taille.y,false,Image.FORMAT_RGBA8)
	if not cuisson:
		for y in taille.y:
			var fond := Color("78a5c6").lerp(Color("f0dec6"),float(y)/taille.y)
			photo.fill_rect(Rect2i(0,y,taille.x,1),fond)
	profondeur.resize(taille.x*taille.y)
	profondeur.fill(-INF)
	for i in p.size():
		var v := p[i]-centre
		p[i] = Vector3(taille.x*(0.5+droite.dot(v)/champ.x)-0.5,taille.y*(0.5-haut.dot(v)/champ.y)-0.5,direction.dot(v))
	for j in range(0,ids.size(),3):
		var ia := ids[j]
		var ib := ids[j+1]
		var ic := ids[j+2]
		var o := p[ia]
		var u := p[ib]-o
		var v := p[ic]-o
		var det := u.x*v.y-v.x*u.y
		if absf(det)<0.00001:
			continue
		var x0 := maxi(0,ceili(minf(o.x,minf(p[ib].x,p[ic].x))))
		var x1 := mini(taille.x-1,floori(maxf(o.x,maxf(p[ib].x,p[ic].x))))
		var y0 := maxi(0,ceili(minf(o.y,minf(p[ib].y,p[ic].y))))
		var y1 := mini(taille.y-1,floori(maxf(o.y,maxf(p[ib].y,p[ic].y))))
		var type := tons[ia].r8
		for y in range(y0,y1+1):
			for x in range(x0,x1+1):
				var s := ((x-o.x)*v.y-(y-o.y)*v.x)/det
				var t := ((y-o.y)*u.x-(x-o.x)*u.y)/det
				if s< -0.00001 or t< -0.00001 or s+t>1.00001:
					continue
				var z := o.z+s*u.z+t*v.z
				var k := y*taille.x+x
				if z<=profondeur[k]:
					continue
				var w := 1-s-t
				var coord := uv[ia]*w+uv[ib]*s+uv[ic]*t
				var normale := (n[ia]*w+n[ib]*s+n[ic]*t).normalized()
				var jour := tons[ia].b*w+tons[ib].b*s+tons[ic].b*t
				var couleur := _lire(type,coord,normale,jour,tons[ia].a)
				if couleur.a<0.42:
					continue
				profondeur[k] = z
				couleur.a = 1
				photo.set_pixel(x,y,couleur)
	return photo


func _lineaire(image: Image,p: Vector2) -> Color:
	var debut := (p-Vector2.ONE*0.5).floor()
	var f := p-Vector2.ONE*0.5-debut
	var taille := image.get_size()
	var a := Vector2i(posmod(int(debut.x),taille.x),posmod(int(debut.y),taille.y))
	var b := (a+Vector2i.ONE)%taille
	var haut := image.get_pixel(a.x,a.y).lerp(image.get_pixel(b.x,a.y),f.x)
	var bas := image.get_pixel(a.x,b.y).lerp(image.get_pixel(b.x,b.y),f.x)
	return haut.lerp(bas,f.y)


func _lire(type: int,st: Vector2,n: Vector3,jour: float,ton: float) -> Color:
	var c: Color
	if type==0:
		var b := _lineaire(bois,st*256)
		c = Color(0.99,0.79,0.59)*b.a
		c.a = 1
		n = (n+n.cross(Vector3.UP)*(b.r-0.5)*1.6+Vector3.UP*(b.g-0.5)*1.6).normalized()
	elif type==4:
		c = dattes.get_pixel(clampi(int(st.x*128),0,127),clampi(int(st.y*256),0,255))
	elif type==3:
		var vue := _lineaire(vues,st*128+Vector2(0,ton*256))
		vue.a = float(vue.a>=0.32)
		return vue
	else:
		c = feuille.get_pixel(clampi(int(st.x*384),0,383),clampi(int(st.y*1024),0,1023))
		if type==2:
			c = Color(c.g*1.14,c.g*0.81,c.g*0.48,c.a)
		else:
			c *= Color(0.8+0.24*ton,0.95+0.12*ton,1.14-0.16*ton)
	var gain := 0.61+0.58*maxf(0,n.dot(soleil))+0.12*n.y
	if cuisson:
		gain = 0.93+0.13*n.y
	var e := gain*(0.61+0.39*jour)
	return Color(c.r*e,c.g*e,c.b*e,c.a)


func planche(arbres: Array) -> Image:
	cuisson = true
	var atlas := Image.create_empty(512,512,false,Image.FORMAT_RGBA8)
	for type in 2:
		for i in 8:
			var a := TAU*i/8
			var image := tirer(arbres[type][0],Vector3.UP*6.6,Vector3(sin(a),0,cos(a)),Vector2i(384,384),Vector2(9,14.4))
			image.fix_alpha_edges()
			image.resize(128,128,Image.INTERPOLATE_LANCZOS)
			image.fix_alpha_edges()
			atlas.blit_rect(image,Rect2i(0,0,128,128),Vector2i(i%4,i/4+type*2)*128)
	cuisson = false
	return atlas
