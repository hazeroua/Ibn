extends MultiMeshInstance3D
## Côtes, bec, teintes et hauts-fonds de personnages/corps/oiseaux.js et ville/betes.js.
const ROSE := "dfa094"
const CLAIR := "f7d9ca"
const VIF := "c95451"
const PEAU := "ac5662"
var points := PackedVector3Array()
var normales := PackedVector3Array()
var couleurs := PackedColorArray()
var courbe := PackedVector2Array()
var centres := PackedVector2Array()
var faces := PackedInt32Array()
var sujets: Array[Vector3] = []


func installer(lac: Vector3, axe: Vector2, eau: float) -> void:
	var rive := Vector2(lac.x,lac.y)
	# De l'eau profonde vers la plage, cinq transects voisins.
	var cote := axe.orthogonal()
	for dec: float in [0.,2.8,-2.1,5.1,-5.7]:
		var depart := rive+cote*dec
		var fin := depart+axe*lac.z*1.65
		if Monde.hauteur(fin.x,fin.y)<eau:
			continue
		for i in 12:
			var p := (depart+fin)*.5
			if Monde.hauteur(p.x,p.y)<eau-.28-.09*sin(dec):
				depart = p
			else:
				fin = p
		var y := Monde.hauteur(fin.x,fin.y)
		if eau-y>=.16 and eau-y<=.42:
			sujets.append(Vector3(fin.x,y,fin.y))
	if sujets.is_empty():
		hide()
		return
	position = sujets[0]
	var lot := MultiMesh.new()
	lot.transform_format = MultiMesh.TRANSFORM_3D
	lot.use_custom_data = true
	lot.mesh = _forme()
	lot.instance_count = sujets.size()
	for i in sujets.size():
		var a: float = [.2,1.3,-.55,-1.7,.75][i]
		lot.set_instance_transform(i,Transform3D(Basis(Vector3.UP,a),sujets[i]-position))
		lot.set_instance_custom_data(i,Color(i*.19,eau-sujets[i].y,.88+.04*i))
	multimesh = lot
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://faune/flamants.gdshader")
	material_override = mat
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin = 1.
	visibility_range_end = 200.
	visibility_range_end_margin = 36.
	visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF


func regler() -> void:
	if multimesh:
		multimesh.visible_instance_count = mini(sujets.size(),[2,3,5,5][Reglages.qualite])


# Ordre des champs : y, avant, largeur, épaisseur, teinte, abscisse sur le cou.
func _fuseau(profil: Array, n: int, x := 0.) -> void:
	for i in profil.size():
		var a: Array = profil[i]
		var b: Array = profil[maxi(0,i-1)]
		var c: Array = profil[mini(profil.size()-1,i+1)]
		var axe := Vector3(0,c[0]-b[0],b[1]-c[1])
		var pente: float = (c[2]-b[2])/maxf(.001,axe.length())
		axe = axe.normalized()
		var cote := axe.cross(Vector3.RIGHT)
		var j := points.size()
		for k in n:
			var u := TAU*k/n
			var rayon := Vector3.RIGHT*cos(u)+cote*sin(u)
			var p := Vector3(x,a[0],-a[1])+Vector3.RIGHT*cos(u)*float(a[2])+cote*sin(u)*float(a[3])
			points.append(p)
			normales.append((rayon-axe*pente).normalized())
			var teinte := Color(a[4]).srgb_to_linear()
			if a.size()==5 and rayon.y<0. and p.y>.78:
				teinte = teinte.lerp(Color(CLAIR).srgb_to_linear(),-.48*rayon.y)
			couleurs.append(teinte)
			var s: float = a[5] if a.size()>5 else -1.
			courbe.append(Vector2(s,float(p.y>.76)))
			centres.append(Vector2(a[0],-a[1]) if s<1. else Vector2(1.51,-.235))
			if i:
				var h := j+(k+1)%n
				faces.append_array(PackedInt32Array([j+k-n,j+k,h-n,h-n,j+k,h]))


func _forme() -> ArrayMesh:
	_fuseau([[.85,-.246,.004,.006,"422f32"],[.858,-.19,.042,.034,ROSE],
		[.87,-.105,.079,.084,ROSE],[.869,-.036,.1,.101,ROSE],
		[.88,.06,.098,.1,ROSE],[.9,.14,.07,.075,CLAIR],[.92,.201,.026,.031,ROSE]],12)
	_fuseau([[.905,.13,.052,.052,ROSE,0.],[.927,.198,.039,.037,ROSE,.1],
		[.95,.24,.029,.03,ROSE,.17],[.984,.276,.025,.025,ROSE,.25],
		[1.03,.295,.023,.023,ROSE,.32],[1.08,.301,.022,.022,ROSE,.4],
		[1.13,.295,.021,.021,ROSE,.47],[1.25,.255,.02,.02,CLAIR,.64],
		[1.36,.215,.019,.019,CLAIR,.80],[1.414,.204,.019,.019,CLAIR,.88],
		[1.45,.205,.019,.019,CLAIR,.92],[1.49,.216,.021,.021,CLAIR,.97],
		[1.51,.235,.021,.021,CLAIR,1.]],8)
	_fuseau([[1.51,.215,.012,.014,CLAIR,1.],[1.512,.23,.024,.027,CLAIR,1.],
		[1.513,.251,.03,.032,CLAIR,1.],[1.51,.269,.029,.029,CLAIR,1.],
		[1.506,.285,.022,.024,CLAIR,1.],[1.506,.298,.012,.012,CLAIR,1.]],10)
	_fuseau([[1.512,.28,.02,.021,"f0c8b0",1.],[1.505,.31,.0185,.02,"f3bda9",1.],
		[1.49,.336,.017,.019,"dc9684",1.],[1.484,.342,.017,.019,"2a1e21",1.],
		[1.462,.358,.0145,.016,"241a1c",1.],[1.425,.366,.002,.003,"241a1c",1.]],8)
	for s: float in [-1.,1.]:
		_fuseau([[.84,-.015,.034,.045,ROSE],[.76,-.021,.017,.021,ROSE],
			[.7,-.025,.0095,.0105,PEAU],[.47,-.044+.025*s,.0078,.0078,PEAU],
			[.42,-.05+.03*s,.0125,.0125,VIF],[.37,-.044+.035*s,.0075,.0075,PEAU],
			[.005,.061*s,.0075,.0075,PEAU]],6,s*.045)
		_fuseau([[.911,.089,.003,.01,CLAIR],[.922,.054,.024,.055,ROSE],
			[.90,-.027,.036,.076,ROSE],[.886,-.082,.031,.067,"e78676"],
			[.872,-.164,.022,.041,VIF],[.857,-.208,.013,.024,"973943"],
			[.845,-.264,.001,.003,"34252b"]],8,.077*s)
		_fuseau([[1.52,.262,.001,.001,"be962f",1.],[1.52,.266,.003,.006,"be962f",1.],
			[1.52,.269,.004,.004,"130c0c",1.],[1.52,.273,.001,.002,"be962f",1.]],5,s*.028)
	var tab := []
	tab.resize(Mesh.ARRAY_MAX)
	tab[Mesh.ARRAY_VERTEX] = points
	tab[Mesh.ARRAY_NORMAL] = normales
	tab[Mesh.ARRAY_COLOR] = couleurs
	tab[Mesh.ARRAY_TEX_UV] = courbe
	tab[Mesh.ARRAY_TEX_UV2] = centres
	tab[Mesh.ARRAY_INDEX] = faces
	var corps := ArrayMesh.new()
	corps.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,tab)
	return corps
