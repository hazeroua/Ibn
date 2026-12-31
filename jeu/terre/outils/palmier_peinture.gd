extends RefCounted
## Peinture hors jeu. Sur le rachis, les folioles se chevauchent à la base,
## puis s'écartent et s'effilent. Deux tons sur chacune figurent le pli.
var hasard := RandomNumberGenerator.new()
var feuille := Image.create_empty(384,1024,false,Image.FORMAT_RGBA8)
var dattes := Image.create_empty(128,256,false,Image.FORMAT_RGBA8)
var bois := Image.create_empty(256,256,false,Image.FORMAT_RGBA8)


func peindre() -> void:
	hasard.seed = 713585
	feuille.fill(Color(0.39,0.50,0.42,0))
	for cote: int in [-1,1]:
		for i in 87:
			if i in [13,42,69] or hasard.randf()<0.035:
				continue
			var t := (i+hasard.randf_range(-0.3,0.3))/87.0
			var pied := 56+901*t+5*cote
			var profil := pow(sin(PI*(0.01+0.98*t)),0.46)
			var long := (36+153*profil)*hasard.randf_range(0.83,1.0)
			var monte := minf(1019-pied,(34+58*profil)*hasard.randf_range(0.69,1.37))
			var pli := hasard.randf_range(-10,14)
			var large := hasard.randf_range(3.2,5.4)
			var ton := Color("628371").lerp(Color("acb57c"),hasard.randf_range(0,0.54))
			ton *= hasard.randf_range(0.78,1.14)
			for j in ceili(long):
				var u := j/long
				var y := pied+monte*u+4*pli*u*(1-u)
				var l := large*(1.0-0.31*u)*(1.0-smoothstep(0.71,1,u)*0.95)
				for k in range(floori(y-l),ceili(y+l)+1):
					var q := (k-y)/l
					var alpha := clampf(l+0.55-absf(k-y),0,1)
					if alpha <= 0 or k >= 1024:
						continue
					var gain := (0.73 if q<0 else 1.03)+0.23*exp(-absf(q)*6)
					var c := ton*gain*(0.81+0.28*u)*hasard.randf_range(0.94,1.06)
					c.a = alpha
					feuille.set_pixel(192+cote*j,k,c)
	for y in 1024:
		var t := y/1024.0
		var r := 1.1+9.4*pow(1.0-t,1.35)
		for j in range(-int(r),int(r)+1):
			var c := Color("bca069").lerp(Color("c3cc87"),smoothstep(0,0.24,t))
			c *= 0.63+0.45*cos(2.1*(j/r+0.21))
			c.a = 1
			feuille.set_pixel(192+j,y,c)
	feuille.fix_alpha_edges()
	_ecorce()
	_regime()


func _regime() -> void:
	dattes.fill(Color(0.65,0.34,0.09,0))
	for i in 23:
		var pente := hasard.randf_range(-53,53)
		var fin := hasard.randi_range(193,245)-int(absf(pente)*0.63)
		for y in fin:
			var u := clampf((y-28.0)/115,0,1)
			var x := 64+pente*sin(1.84*u)+3*sin(y*0.047+i)*u
			dattes.set_pixel(int(x),y,Color("946021"))
			if y<75 or (y+i)%14!=0:
				continue
			var fruit := Color("a44719").lerp(Color("f3ab33"),hasard.randf())
			for b in range(-8,9):
				for a in range(-5,6):
					var d := a*a/25.0+b*b/64.0
					if d>=1:
						continue
					var e := 0.45+0.56*sqrt(1-d)-0.043*a-0.017*b
					var c := fruit*e
					c.a = 1
					dattes.set_pixel(int(x)+a,y+b,c)
	dattes.fix_alpha_edges()


## Cicatrices des pétioles. Un champ de hauteur périodique donne les deux
## pentes en rouge et vert. La lumière diffuse occupe le canal alpha de BC3.
func _ecorce() -> void:
	var h := PackedFloat32Array()
	h.resize(65536)
	for y in 256:
		for x in 256:
			var a := TAU*x/256
			var b := TAU*y/256
			var u := x/32.0+0.116*sin(3*b+sin(a*8))+0.031*sin(11*b+4*a)
			var v := y/32.0+0.143*sin(5*a+2*b)+0.061*cos(13*a-b)+0.021*sin(41*a+5*b)
			var l := u+v
			var r := u-v
			var f := l-floorf(l)-0.5
			var g := r-floorf(r)-0.5
			var graine := sin(23*posmod(floori(l),8)+57*posmod(floori(r),8))
			var fil := sin(113*a+3*sin(b*6+a*11)+3*(f-g))
			var bruit := hasard.randf_range(-1,1)
			var d := 2*maxf(absf(f),absf(g))+0.088*fil+0.062*bruit
			var bosse := 1.0-smoothstep(0.54,1.04,d)
			var coupe := smoothstep(-0.09,0.07,f-g+0.12+0.14*fil+0.27*graine)
			var fente := smoothstep(0.67,1,cos(61*a+2*graine+sin(b*5)+0.16*bruit))
			var relief := bosse*(0.49+0.14*(f-g)+0.2*graine+0.42*coupe-0.18*fente)
			h[y*256+x] = relief+0.047*fil+0.064*bruit
			var ton := 0.30+0.35*relief+0.11*coupe*bosse+0.089*fil+0.102*bruit-0.093*fente
			bois.set_pixel(x,y,Color(0,0,0.5+0.31*graine,ton))
	for y in 256:
		for x in 256:
			var dx := h[y*256+(x+1)%256]-h[y*256+(x+255)%256]
			var dy := h[((y+1)%256)*256+x]-h[((y+255)%256)*256+x]
			var n := Vector3(-dx,-dy,0.48).normalized()
			var c := bois.get_pixel(x,y)
			bois.set_pixel(x,y,Color(0.5+0.5*n.x,0.5+0.5*n.y,c.b,c.a))


static func comprimer(image: Image,nom: String) -> int:
	image.generate_mipmaps()
	var err := image.compress(Image.COMPRESS_S3TC)
	if err == OK:
		err = ResourceSaver.save(ImageTexture.create_from_image(image),"res://terre/palme_"+nom+".res",ResourceSaver.FLAG_COMPRESS)
	if err != OK:
		push_error(error_string(err))
		return -1
	var taille := image.get_data_size()
	image.decompress()
	return taille
