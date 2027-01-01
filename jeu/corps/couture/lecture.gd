extends RefCounted
## Dans la tente, deux acteurs restent assis et le troisième debout.
## Conserver en trois surfaces la robe, le portrait et les mèches.
## Le film et sa lecture sur processeur partagent le même maillage.
static func ensemble(portrait: ArrayMesh,instance: MeshInstance3D,fiche: Dictionary,role: int) -> ArrayMesh:
	var habit := instance.mesh as ArrayMesh
	var assis := role!=2
	if not portrait or portrait.get_surface_count()!=3:
		return portrait
	var a := portrait.surface_get_arrays(0)
	var piece := habit.surface_get_arrays(0)
	var n: int=a[Mesh.ARRAY_VERTEX].size()
	if assis:
		var forme := habit.surface_get_blend_shape_arrays(0)[1] as Array
		piece[Mesh.ARRAY_VERTEX]=forme[Mesh.ARRAY_VERTEX]
		piece[Mesh.ARRAY_NORMAL]=forme[Mesh.ARRAY_NORMAL]
	var points: PackedVector3Array=piece[Mesh.ARRAY_VERTEX]
	var carte: PackedVector2Array=piece[Mesh.ARRAY_TEX_UV]
	var teintes: PackedColorArray=piece[Mesh.ARRAY_COLOR]
	var bain: Vector4=instance.get_meta(&"bain_cousu")
	var cape: Vector4=instance.get_meta(&"bain_dessus")
	var fil := Color(fiche.bord).srgb_to_linear()
	var mat := habit.surface_get_material(0) as ShaderMaterial
	var im := (mat.get_shader_parameter(&"relief_cousu") as Texture2D).get_image()
	if im.is_compressed(): im.decompress()
	var zones := PackedVector2Array()
	var patron := PackedFloat32Array()
	var os: PackedInt32Array=piece[Mesh.ARRAY_BONES]
	var tissu := PackedVector2Array()
	for i in points.size():
		var p := points[i]
		var uv := carte[i]
		var zone := 1
		if uv.x==0:
			zone=0
		elif uv.x>.56 or (uv.y>.56 and uv.x>.388):
			zone=3
		elif uv.y>.56:
			zone=2
		zones.append(Vector2(5,zone))
		var ton := teintes[i]
		var ancre := p
		var groupe := roundi(ton.a*255.)/64
		if groupe in [1,2]:
			# Le dessous de manche comprend aussi la bande latérale de
			# l'emmanchure, entre le soufflet et le panneau de poitrine.
			var dessous := zone==1 and absf(p.x)>.113 and p.y>1.145
			var couleur := cape if groupe==2 or (role==0 and dessous) else bain
			var valeur := clampf(ton.get_luminance()*couleur.w,.4,1.33)
			var nuance := Color(couleur.x*valeur,couleur.y*valeur,couleur.z*valeur)
			ton=ton.lerp(nuance,.935)
		if zone>0:
			var relief := im.get_pixel(int(uv.x*im.get_width()),int(uv.y*im.get_height()))
			ton=ton.lerp(fil,relief.a)*(.35+.65*maxf(.56,relief.b))
			# Paramétrage en mètres du lé, depuis la couture de taille.
			# Les pans sont déjà plissés sur les genoux. Laisser au
			# matériau du portrait la trame du tissu et le vent du haut.
			ancre.y=1.04+1.93*(1.-uv.y)
		teintes[i]=Color(ton,1.)
		tissu.append(Vector2(uv.x*2.,1. if zone>0 else 0.))
		patron.append_array(PackedFloat32Array([ancre.x,ancre.y,ancre.z,0.]))
		# La manche du porteur du sabre recule pendant la prise.
		var bord := zone==0 and os[4*i] in [10,11,34,35]
		if role==0:
			# Les goussets sous l'aisselle et les deux lèvres du poignet
			# ne possèdent pas de carte, mais proviennent du même coupon.
			if zone==0 and absf(p.x)>.107 and p.y>1.17:
				teintes[i]=Color(cape.x*.72,cape.y*.72,cape.z*.72)
			if zone==3 and uv.x<.56 and p.z<-.016:
				var pli := smoothstep(.886,1.022,p.y)*smoothstep(1.34,1.12,p.y)
				p.z-=.043*pli*smoothstep(.04,.1,absf(p.x))
		if role==1 and zone==3 and uv.x<.56 and p.z<.04:
			# Trois plis obliques convergent vers la couture de poitrine.
			var u := clampf((uv.x*1024.-399.5)/170.,0.,1.)
			var onde := sin(17.*u+4.3*(p.y-1.3))
			var dose := smoothstep(1.055,1.35,p.y)*smoothstep(1.521,1.44,p.y)*sin(PI*u)
			p.z-=(.024+.021*onde)*dose
			teintes[i]*=Color.WHITE.lerp(Color(1.18,1.15,1.09),dose)
			teintes[i]*=Color.WHITE.lerp(Color(.57,.55,.49),dose*(.5-.5*onde))
		if zone==2 or bord:
			# Les lèvres sans UV sont cousues au même anneau que la manche.
			# Laisser l'ouverture autour du poignet pendant la prise.
			if role==2:
				p.y+=.028*(1.-smoothstep(.867,1.05,p.y))
			if role==0 and bord:
				teintes[i]=Color(cape.x*.79,cape.y*.79,cape.z*.79)
		if assis and zone==1:
			# Remonter le pli de la cuisse droite à hauteur de paume.
			var epaisseur := .014 if role==0 else .008
			var appui := smoothstep(.074,.21,p.x)*smoothstep(.125,.232,-p.z)
			p.y+=epaisseur*appui*(1.-smoothstep(1.09,1.23,p.y))
		points[i]=p
	piece[Mesh.ARRAY_COLOR]=teintes
	piece[Mesh.ARRAY_VERTEX]=points
	piece[Mesh.ARRAY_TEX_UV]=zones
	piece[Mesh.ARRAY_TEX_UV2]=tissu
	piece[Mesh.ARRAY_CUSTOM0]=patron
	for cle in Mesh.ARRAY_INDEX:
		if a[cle]==null:
			continue
		var donnees: Variant=a[cle]
		if piece[cle]==null:
			var taille: int=donnees.size()/n
			var supplement: Variant=donnees.slice(0,0)
			supplement.resize(points.size()*taille)
			if cle in [Mesh.ARRAY_CUSTOM1,Mesh.ARRAY_CUSTOM2,Mesh.ARRAY_CUSTOM3]:
				supplement.fill(128)
			piece[cle]=supplement
		donnees.append_array(piece[cle])
		a[cle]=donnees
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	for j: int in piece[Mesh.ARRAY_INDEX]:
		index.append(n+j)
	a[Mesh.ARRAY_INDEX]=index
	var resultat := ArrayMesh.new()
	resultat.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},portrait.surface_get_format(0))
	for i in [1,2]:
		resultat.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,portrait.surface_get_arrays(i),[],{},portrait.surface_get_format(i))
	for i in 3:
		resultat.surface_set_material(i,portrait.surface_get_material(i))
	return resultat
