extends SceneTree
## node outils/godot.mjs script res://terre/outils/palmier_epreuve.gd
const Rendu := preload("res://terre/outils/palmier_rendu.gd")
const DOSSIER := "res://terre/outils/palmier_"


func _image(nom: String) -> Image:
	var texture: Texture2D = load("res://terre/palme_"+nom+".res")
	var image := texture.get_image()
	print(nom," ",image.get_size()," ",image.get_data_size())
	image.decompress()
	return image


func _initialize() -> void:
	var r := Rendu.new()
	r.dattes = _image("dattes")
	r.feuille = _image("feuille")
	r.bois = _image("bois")
	r.vues = _image("vues")
	var valide := _continuite(r.vues)
	var f: DonneesFlore = load("res://terre/donnees/flore.res")
	var a: Array = f.formes[&"palmier_a"]
	var b: Array = f.formes[&"palmier_b"]
	_vue(r,a[0],"pied",Vector3(0,6.3,0),Vector3(0.35,0,1),480,800,13.7)
	_vue(r,a[0],"couronne",Vector3(0.29,9.3,-0.1),Vector3(0.17,-0.73,1),900,740,6.35)
	_vue(r,a[0],"tronc",Vector3(0.1,2.4,0.12),Vector3(0.6,0,1),540,610,0.77)
	var suite := Image.create_empty(1200,680,false,Image.FORMAT_RGBA8)
	for rang in 2:
		for k in 3:
			var m: ArrayMesh = [a,b][rang][k]
			var image := r.tirer(m,Vector3.UP*6.6,Vector3.BACK,Vector2i(800,680),Vector2(16.94,14.4))
			image.resize(400,340,Image.INTERPOLATE_LANCZOS)
			suite.blit_rect(image,Rect2i(0,0,400,340),Vector2i(k*400,rang*340))
	suite.save_png(DOSSIER+"niveaux.png")
	quit(0 if valide else 1)


## Vérifier chaque rangée du pied au cœur, après compression et réduction.
func _continuite(atlas: Image) -> bool:
	var temoin := Image.create_empty(640,1024,false,Image.FORMAT_RGBA8)
	temoin.fill(Color("a9c5d3"))
	var trous := 0
	for niveau in 4:
		var cote := 128 >> niveau
		var donnees := atlas.get_data().slice(atlas.get_mipmap_offset(niveau),atlas.get_mipmap_offset(niveau+1))
		var image := Image.create_from_data(cote*4,cote*4,false,atlas.get_format(),donnees)
		var seuil := 0.32-0.043*niveau
		for i in 16:
			var coin := Vector2i(i%4,i/4)
			var arbre := image.get_region(Rect2i(coin*cote,Vector2i.ONE*cote))
			for y in range(ceili(cote*0.36),floori(cote*0.95)):
				var plein := false
				for x in range(cote/4,3*cote/4):
					if arbre.get_pixel(x,y).a>=seuil:
						plein = true
						break
				if not plein:
					trous += 1
			if niveau==0:
				arbre.resize(160,256,Image.INTERPOLATE_BILINEAR)
				for y in 256:
					for x in 160:
						var c := arbre.get_pixel(x,y)
						if c.a>=seuil:
							c.a = 1
							temoin.set_pixel(coin.x*160+x,coin.y*256+y,c)
	temoin.save_png(DOSSIER+"angles.png")
	print("16 silhouettes, 4 niveaux de texture, rangées vides ",trous)
	return trous==0


func _vue(r: Rendu,m: ArrayMesh,nom: String,c: Vector3,d: Vector3,l: int,h: int,champ: float) -> void:
	var image := r.tirer(m,c,d,Vector2i(l,h)*2,Vector2(champ*l/h,champ))
	image.resize(l,h,Image.INTERPOLATE_LANCZOS)
	print(nom," ",error_string(image.save_png(DOSSIER+nom+".png")))
