extends "res://ecrans/plume.gd"
const AXE := 1664.0
const rep := "res://ecrans/outils/photos/"
var feuille := Image.create_empty(1920,1080,false,Image.FORMAT_RGBA8)
var papier := _ouvrir("tunis")
var ornement := _ouvrir("ornements")
var atlas := _ouvrir("miniatures")
var meules := _ouvrir("meules")
var fond := _ouvrir("pays")
var ville := false
var surplus := Vector2.ZERO
var duree := ""
var pad := false

func _ouvrir(n: String) -> Image:
	var im := Image.new()
	im.load_png_from_buffer(FileAccess.get_file_as_bytes("res://ecrans/"+n+".png"))
	im.convert(Image.FORMAT_RGBA8)
	return im

func _poser(im: Image,r: Rect2,vers: Rect2) -> void:
	var a := im.get_region(Rect2i(r))
	a.resize(roundi(vers.size.x),roundi(vers.size.y),Image.INTERPOLATE_LANCZOS)
	feuille.blend_rect(a,Rect2i(Vector2i.ZERO,a.get_size()),Vector2i(vers.position.round()))

func _mot(m: String,x: float,y: float,taille: float,c: Color,f: FontFile,limite := 660.0,_ag := false,contour := 0,angle := 0.0) -> void:
	var t := int(taille)
	var l := f.get_string_size(m,HORIZONTAL_ALIGNMENT_LEFT,-1,t).x
	if l>limite:
		t = floori(t*limite/l)
		l = f.get_string_size(m,HORIZONTAL_ALIGNMENT_LEFT,-1,t).x
	var ligne := TextLine.new()
	ligne.add_string(m,f,t)
	var serveur := TextServerManager.get_primary_interface()
	var glyphes := serveur.shaped_text_get_glyphs(ligne.get_rid())
	for ep in [contour,0]:
		var stylo := Vector2(-roundf(l*0.5),base_encre(f,t))
		var teinte := (LAPIS if m.begins_with("Mer ") else Color("ffeac4")) if ep else c
		var taille_g := Vector2i(t,ep)
		var textures := {}
		for g in glyphes:
			var id := int(g.index)
			f.render_glyph(0,taille_g,id)
			var n := f.get_glyph_texture_idx(0,taille_g,id)
			var uv := Rect2i(f.get_glyph_uv_rect(0,taille_g,id))
			var offset: Vector2 = f.get_glyph_offset(0,taille_g,id)+g.offset
			if n>=0 and uv.has_area():
				if not textures.has(n):
					textures[n] = f.get_texture_image(0,taille_g,n)
				var src: Image = textures[n]
				for j in uv.size.y:
					for i in uv.size.x:
						var a := src.get_pixelv(uv.position+Vector2i(i,j)).a
						if a<0.01:
							continue
						var pos := Vector2i((Vector2(x,y)+(stylo+offset+Vector2(i,j)).rotated(angle)).round())
						feuille.set_pixelv(pos,feuille.get_pixelv(pos).lerp(teinte,a))
			stylo.x += g.advance
		if not ep:
			break

func _motif(r: Rect2,x: float,y: float,l: float,h: float) -> void:
	_poser(ornement,r,Rect2(x-l/2,y-h/2,l,h))

func _filet(x: float,y: float,l: float) -> void:
	feuille.fill_rect(Rect2i(x,y,l,3),OR)

func _cadre(r: Rect2,c: Color,_plein: bool,_largeur: int) -> void:
	for y in [r.position.y,r.end.y]:
		feuille.fill_rect(Rect2i(r.position.x,y-1,r.size.x,3),c)
	for x in [r.position.x,r.end.x]:
		feuille.fill_rect(Rect2i(x-1,r.position.y,3,r.size.y),c)

func _disque(p: Vector2,r: float,c: Color) -> void:
	for j in range(-r,r+1):
		for i in range(-r,r+1):
			if i*i+j*j<=r*r:
				feuille.set_pixelv(Vector2i(p)+Vector2i(i,j),c)

func _forme(points: PackedVector2Array,c: Color) -> void:
	var r := Rect2(points[0],Vector2.ZERO)
	for v in points:
		r = r.expand(v)
	for y in range(r.position.y,r.end.y+1):
		for x in range(r.position.x,r.end.x+1):
			if Geometry2D.is_point_in_polygon(Vector2(x,y),points):
				feuille.set_pixel(x,y,c)

func prendre(carte: Node2D,nom: String) -> void:
	ville = nom=="carte-ville"
	duree = carte._marge.duree
	carte.adapter(Vector2(1920,1080))
	var centre := Vector2(763,540)
	var dim: Vector2 = Vector2(600,480)*carte.VILLE if ville else Vector2(6656,4608)*carte.PAYS
	_poser(fond,Rect2(0,1552,2240,1792) if ville else Rect2(0,0,2240,1552),Rect2(centre-dim/2,dim))
	for v in carte._vues:
		if not v.visible:
			continue
		var spr: Sprite2D = v._image if v._image else v._crayon
		var d := spr.scale*spr.region_rect.size
		if not Rect2(Vector2.ZERO,Vector2(1920,1080)).grow(d.x/2).has_point(spr.global_position):
			continue
		_poser(meules if v.lieu == &"trois_meules" else atlas,spr.region_rect,Rect2(spr.global_position-d/2,d))
		if v._image and v.self_modulate.a>0:
			_mot(v._legende,v.global_position.x,v.global_position.y,v._taille,ROUGE if v.indice==0 else ENCRE,v._police,660,false,8)
	if not ville:
		_mot("Mer Méditerranée",carte._mer.global_position.x,carte._mer.global_position.y,44,CLAIR,italique,660,false,4)
		_mot("Aqueduc",carte._aqueduc.global_position.x,carte._aqueduc.global_position.y,30,ENCRE,italique,660,false,0,-1.064)
		var q: Vector2 = carte._fanion.global_position
		feuille.fill_rect(Rect2i(q.x-2,q.y-58,5,58),ENCRE)
		_forme(PackedVector2Array([q+Vector2(0,-53),q+Vector2(14,-56),q+Vector2(35,-50),q+Vector2(47,-52),q+Vector2(42,-40),q+Vector2(47,-27),q+Vector2(32,-25),q+Vector2(14,-31),q+Vector2(0,-28)]),ROUGE)
		_disque(q,6,ROUGE)
		_disque(q-Vector2(0,59),5,OR)
	for n in [carte._barq,carte._heros]:
		var a: Vector2 = n.global_position
		var hero: bool = n==carte._heros
		_disque(a,24 if hero else 18,ENCRE)
		_disque(a,21 if hero else 16,CREME)
		if hero:
			_forme(PackedVector2Array([a+Vector2(19,0),a+Vector2(-13,-14),a+Vector2(-7,0),a+Vector2(-13,14)]),LAPIS)
		else:
			for i in 50:
				_disque(a+Vector2.from_angle(-0.6+i*0.085)*9,2,ENCRE)
			_disque(a-Vector2(11,0),5,ROUGE)
	_marge()
	_mot("La médina" if ville else "et son pays",AXE,179,49,ROUGE,italique)
	_mot("100 m" if ville else "500 m",AXE,519,28,LAPIS,chiffres)
	var l := 127 if ville else 62
	feuille.fill_rect(Rect2i(AXE-l,553,l*2,6),ENCRE)
	feuille.fill_rect(Rect2i(AXE,554,l,4),CLAIR)
	for x in [AXE-l,AXE,AXE+l]:
		feuille.fill_rect(Rect2i(x,546,3,20),ENCRE)
	print("Épreuve ",nom," ",error_string(feuille.save_jpg(rep+"ecran-"+nom+".jpg",0.965)))

func _marge() -> void:
	var haut := -surplus.y*0.5
	var gauche := -surplus.x
	var hauteur := 1080+surplus.y
	_poser(papier,Rect2(1152,0,520,941),Rect2(1480,haut,440,hauteur))
	_poser(papier,Rect2(866,0,55,941),Rect2(gauche,haut,46,hauteur))
	for y in [haut,1038-haut]:
		_poser(papier,Rect2(960,0 if y==haut else 905,580,36),Rect2(46+gauche,y,1434-gauche,42))
	var cadre := Rect2(44+gauche,40+haut,1438-gauche,hauteur-80)
	for i in 3:
		_cadre(cadre.grow(i*4),[LAPIS,OR,ROUGE][i],false,3)
	for x in [44+gauche,1482]:
		for y in [40+haut,1040-haut]:
			_motif(SCEAU,x,y,64,64)
	_mot("Tunis",AXE,108,90,ENCRE,gras,315,false)
	_filet(AXE-116,237,232)
	_motif(FLEUR,AXE,236,48,48)
	_motif(SCEAU,AXE,382,204,204)
	_mot("N",AXE,308,26,CREME,chiffres,48,false)
	_mot("O",AXE-126,381,27,LAPIS,chiffres)
	_mot("E",AXE+126,381,27,LAPIS,chiffres)
	for i in 8:
		var v := Vector2.UP.rotated(i*PI/4)
		var pointe := Vector2(AXE,382)+v*(55 if i%2==0 else 33)
		var centre := Vector2(AXE,382)
		var c := ROUGE if i==0 else (CREME if i==4 else OR)
		for s in [-1,1]:
			_forme(PackedVector2Array([centre,centre+v.orthogonal()*s*10,pointe]),
				c if s==1 else c.lightened(0.35))
	_disque(Vector2(AXE,382),8,CLAIR)
	if duree.is_empty():
		_mot("Poser un repère",AXE,628,43,ROUGE,gras,324)
	else:
		_mot(duree,AXE,605,38,ROUGE,gras,314)
		_mot("au galop, en ligne droite",AXE,649,32,ENCRE,italique,326)
	_commande("A" if pad else "Clic", "Poser",696)
	_commande("X" if pad else "Clic droit", "Effacer",740)
	_filet(AXE-123,765,246)
	_commande("Stick G" if pad else "Glisser", "Déplacer",800)
	_commande("Stick D" if pad else "Molette", "Zoom",845)
	_commande("Y" if pad else "Tab", "Pays / ville",891)
	_mot("B    Retour" if pad else "Échap    Retour",AXE,974,34,ROUGE,chiffres,306)


func _commande(touche: String, geste: String, y: float) -> void:
	_mot(touche,AXE-86,y,26,LAPIS,chiffres,143)
	_mot(geste,AXE+77,y,27,ENCRE,kufi,157)
