extends "res://corps/outils/tirage_ville.gd"
## Repli sans carte graphique. Le décor, la peau, l'ombre et le témoin
## gardent le tirage du jeu. Seul l'échantillonnage de la nouvelle étoffe change.
var cartes := {}
var teinte_fil: Vector3
var texture: Image
var tangentes := PackedVector3Array()

func cadrer(ville: Node,camera: Camera3D,cible: Vector3) -> void:
	installer(ville,camera,cible)
	var demi := fond.get_region(Rect2i(240,0,480,540))
	demi.resize(800,900,Image.INTERPOLATE_CUBIC)
	var carte := PackedFloat32Array()
	carte.resize(800*900)
	for y in 900:
		var j := int(y*.6)*largeur+240
		for x in 800:
			carte[y*800+x]=relief[j+int(x*.6)]
	largeur=800
	hauteur=900
	pas_pixel=hauteur/taille
	fond=demi
	relief=carte
	ombre=true
	palette.hemi*=1.68

func cadrer_large(ville: Node,camera: Camera3D,cible: Vector3) -> void:
	installer(ville,camera,cible)
	fond.resize(1600,900,Image.INTERPOLATE_CUBIC)
	var carte := PackedFloat32Array()
	carte.resize(1600*900)
	for y in 900:
		var j := int(y*.6)*largeur
		for x in 1600:
			carte[y*1600+x]=relief[j+int(x*.6)]
	largeur=1600
	hauteur=900
	pas_pixel=hauteur/taille
	relief=carte
	ombre=true
	palette.hemi*=1.68

func preparer_atelier(cam: Camera3D,cible: Vector3) -> void:
	largeur=560
	hauteur=720
	angle=cam.global_basis
	centre=cible
	taille=cam.size
	objectif=Transform3D(angle,cible).affine_inverse()
	pas_pixel=hauteur/taille
	palette=Jour.new()
	palette.astre=Color(1.0,.96,.89)
	palette.force=4.4
	palette.sol=Color(.47,.43,.4)
	palette.ciel=Color(.62,.68,.78)
	palette.hemi=.86
	jour=Vector3(-.72,.87,1.0).normalized()
	lampe=Basis.looking_at(-jour).transposed()
	fond=Image.create_empty(largeur,hauteur,false,Image.FORMAT_RGB8)
	fond.fill(Color("47454a"))
	relief.resize(largeur*hauteur)
	relief.fill(-10)
	occultation.resize(COTE*COTE)
	_cartes()
	commencer()

func cousu(c: CorpsAnime,pose: Array) -> void:
	var m := c.get_node(^"Squelette/Habit") as MeshInstance3D
	if pose.is_empty():
		_lier(c.squelette,m.skin,pose)
	liens=pose[0]
	tete=pose[1]
	phase=c.phase
	clin=c._drape.clignement
	for id in [30,54]:
		var pied: Vector3 = liens[id]*c.squelette.get_bone_global_rest(id).origin
		_contact(Vector2(pied.x,-pied.y+.084*c.echelle))
	var peau := c._drape.maille.mesh as ArrayMesh
	if not m.mesh.has_meta(&"fusion"):
		_preparer(peau,c._drape.mimique)
		_tracer(true)
	_habit(m)
	_tracer(true)
	_ombre_sol(c)
	_colorier()
	if not m.mesh.has_meta(&"fusion"):
		_preparer(peau,c._drape.mimique)
		_tracer(false)

func _habit(m: MeshInstance3D) -> void:
	var modele := m.mesh as ArrayMesh
	var mat := modele.surface_get_material(0) as ShaderMaterial
	if not cartes.has(mat):
		var relief_tissu := mat.get_shader_parameter(&"relief_cousu") as Texture2D
		var im := relief_tissu.get_image()
		if im.is_compressed():
			im.decompress()
		im.clear_mipmaps()
		cartes[mat]=im
	texture=cartes[mat]
	var fil: Color = mat.get_shader_parameter(&"soie")
	fil=fil.srgb_to_linear()
	teinte_fil=Vector3(fil.r,fil.g,fil.b)
	var a := modele.surface_get_arrays(0)
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var no: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var tan: PackedFloat32Array = a[Mesh.ARRAY_TANGENT]
	var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
	var w: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	var tons: PackedColorArray = a[Mesh.ARRAY_COLOR]
	indices=a[Mesh.ARRAY_INDEX]
	patron=a[Mesh.ARRAY_TEX_UV]
	var second: Vector4=m.get_meta(&"bain_dessus",Vector4.ZERO)
	var chaine: float=mat.get_shader_parameter(&"chaine")
	var bain: Vector4=m.get_meta(&"bain_cousu",Vector4.ZERO)
	var formes := modele.surface_get_blend_shape_arrays(0)
	for j in formes.size():
		var dose := m.get_blend_shape_value(j)
		if dose<.001:
			continue
		var cible: PackedVector3Array = formes[j][Mesh.ARRAY_VERTEX]
		var direction: PackedVector3Array = formes[j][Mesh.ARRAY_NORMAL]
		for i in pos.size():
			pos[i]=pos[i].lerp(cible[i],dose)
			no[i]=no[i].lerp(direction[i],dose)
	points.resize(pos.size())
	normales.resize(pos.size())
	tangentes.resize(pos.size())
	teintes.resize(pos.size())
	matieres.resize(pos.size())
	matieres.fill(Vector2.ZERO)
	couches.resize(pos.size())
	couches.fill(-1)
	for i in pos.size():
		var p := Vector3.ZERO
		var n := Vector3.ZERO
		var t := Vector3.ZERO
		var axe := Vector3(tan[4*i],tan[4*i+1],tan[4*i+2])
		for j in range(4*i,4*i+4):
			if w[j]<.0001:
				continue
			var lien := liens[os[j]]
			p+=(lien*pos[i])*w[j]
			n+=(lien.basis*no[i])*w[j]
			t+=(lien.basis*axe)*w[j]
		points[i]=p
		normales[i]=n.normalized()
		tangentes[i]=t.normalized()
		var col := tons[i]
		var uv := patron[i]
		if bain.w>0 and uv.x>.001 and uv.x<.56 and (uv.y<.556 or (uv.x<.383 and uv.y<.824)):
			var valeur := clampf(col.get_luminance()*bain.w,.42,1.42)
			col=col.lerp(Color(bain.x*valeur,bain.y*valeur,bain.z*valeur,col.a),.91)
		if second.w>0 and uv.y<.888 and ((uv.x>.561 and (uv.y<.778 or chaine!=1.0)) or (uv.x>.387 and uv.y>.56 and uv.x<.56)):
			var eclat := clampf(col.get_luminance()*second.w,.4,1.46)
			col=col.lerp(Color(second.x*eclat,second.y*eclat,second.z*eclat,col.a),.9)
		teintes[i]=Vector3(col.r,col.g,col.b)*(1.0 if patron[i].x>0 else .35+.65*col.a)

func _colorier() -> void:
	var milieu := Vector3(largeur,hauteur,0)*.5
	var echelle := Vector3(pas_pixel,-pas_pixel,1)
	var cle := palette.ciel*(palette.hemi*.82) if ombre else palette.astre*(palette.force*.201)
	var lumiere := Vector3(cle.r,cle.g,cle.b)
	var ciel := palette.ciel.lerp(palette.sol,.41)*palette.hemi
	var ambiant := Vector3(ciel.r,ciel.g,ciel.b)*(.95 if ombre else 1.08)
	var pas := COTE/(taille*1.6)
	var seuil := maxf(.002,2.4/pas)
	for f in range(0,indices.size(),3):
		var i := indices[f]
		var j := indices[f+1]
		var k := indices[f+2]
		var a := milieu+points[i]*echelle
		var b := milieu+points[j]*echelle
		var c := milieu+points[k]*echelle
		var u := b-a
		var v := c-a
		var det := u.x*v.y-u.y*v.x
		if absf(det)<.00001:
			continue
		var x0 := maxi(0,ceili(minf(a.x,minf(b.x,c.x))))
		var x1 := mini(largeur-1,floori(maxf(a.x,maxf(b.x,c.x))))
		var y0 := maxi(0,ceili(minf(a.y,minf(b.y,c.y))))
		var y1 := mini(hauteur-1,floori(maxf(a.y,maxf(b.y,c.y))))
		for y in range(y0,y1+1):
			for x in range(x0,x1+1):
				var s := ((x-a.x)*v.y-(y-a.y)*v.x)/det
				var t := ((y-a.y)*u.x-(x-a.x)*u.y)/det
				var r := 1.0-s-t
				if s<-.00001 or t<-.00001 or r<-.00001:
					continue
				var z := a.z+s*u.z+t*v.z
				var id := y*largeur+x
				if z<=profondeur[id]:
					continue
				profondeur[id]=z
				var n := (r*normales[i]+s*normales[j]+t*normales[k]).normalized()
				var col := r*teintes[i]+s*teintes[j]+t*teintes[k]
				if patron[i].x>.001:
					var uv := r*patron[i]+s*patron[j]+t*patron[k]
					var pixel := texture.get_pixel(clampi(int(uv.x*texture.get_width()),0,texture.get_width()-1),clampi(int(uv.y*texture.get_height()),0,texture.get_height()-1))
					var tx := (r*tangentes[i]+s*tangentes[j]+t*tangentes[k]).normalized()
					n=(n+tx*(pixel.r*2-1)-n.cross(tx)*(pixel.g*2-1)).normalized()
					col=col.lerp(teinte_fil,pixel.a)*(.35+.65*pixel.b)
					if taille<1.0:
						var grain := float(hash(Vector2i(uv*8192.0))&255)/255.0
						col*=.952+.096*grain
				if n.z<0:
					n=-n
				var q := lampe*(points[i]*r+points[j]*s+points[k]*t)
				var xp := roundi(COTE*.5+q.x*pas)
				var yp := roundi(COTE*.5-q.y*pas)
				var jour_local := 1.0
				if xp>0 and xp<COTE-1 and yp>0 and yp<COTE-1:
					var o := xp+yp*COTE
					var niv := q.z+seuil
					var masque := int(occultation[o]>niv)+int(occultation[o+1]>niv)+int(occultation[o-1]>niv)
					masque+=int(occultation[o+COTE]>niv)+int(occultation[o-COTE]>niv)
					jour_local-=masque*.166
				var bord := maxf(0,.73*n.x+.59*n.y-.44*n.z)
				col*=ambiant*(.98+.18*n.y)+lumiere*maxf(0,n.dot(jour))*jour_local+Vector3(.29,.19,.11)*bord
				image.set_pixel(x,y,Color(col.x,col.y,col.z).linear_to_srgb())
