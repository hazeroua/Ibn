extends RefCounted
## Répartir les faces existantes de la jupe entre la taille, les deux
## genoux et l'ourlet. Aucune nouvelle surface. Préparation au premier
## passage en tailleur, puis partage entre les porteurs de la même tenue.
var _uv: PackedVector2Array
var _repos: PackedFloat32Array
var _taille := 0
var _sources := PackedInt32Array()
var _patron := PackedFloat32Array()
var _revers := 0
var _bas := 1.0
var _robe := PackedInt32Array()

static func preparer(m: ArrayMesh, secours := false) -> ArrayMesh:
	if m.has_meta(&"tailleur"):
		return m.get_meta(&"tailleur")
	var coupe := new()
	var a := m.surface_get_arrays(0)
	coupe._lire(a)
	var autres := {}
	a[Mesh.ARRAY_INDEX] = coupe._distribuer(a[Mesh.ARRAY_INDEX])
	if secours:
		var niveaux := preload("res://corps/indices_plis.gd").niveaux_legers(m)
		for i in niveaux.size():
			autres[[.018,.042][i]] = coupe._distribuer(niveaux[i])
	coupe._copier(a)
	var pan := ArrayMesh.new()
	pan.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],autres,Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	pan.custom_aabb = m.custom_aabb
	pan.surface_set_material(0,m.surface_get_material(0))
	m.set_meta(&"tailleur",pan)
	return pan

func _lire(a: Array) -> void:
	_uv = a[Mesh.ARRAY_TEX_UV]
	_repos = a[Mesh.ARRAY_CUSTOM0]
	_taille = _uv.size()
	for i in _taille:
		if roundi(_uv[i].y)==1 and _repos[i*4+1]<.97:
			if _repos[i*4+1]<_bas:
				_bas = _repos[i*4+1]
				_revers = i
			_robe.append(i)

func _copier(a: Array) -> void:
	for k in Mesh.ARRAY_INDEX:
		if a[k]==null:
			continue
		var v: Variant = a[k]
		if k==Mesh.ARRAY_CUSTOM0:
			v.append_array(_patron)
		else:
			var pas: int = v.size()/_taille
			for i in _sources:
				for j in pas:
					v.append(v[i*pas+j])
		a[k] = v

func _tour(i: int) -> float:
	return fposmod(atan2(_repos[i*4],-_repos[i*4+2]),TAU)

# La moitié de la circonférence est réservée à l'avant. Les quatre
# directions de part et d'autre des rotules restent même au dernier niveau.
func _rangee(n: int, t: float) -> PackedInt32Array:
	var ligne := PackedInt32Array()
	var y := minf(.96,lerpf(.99,_bas,t))
	var cible := _taille+_sources.size()
	var poids := PackedFloat32Array()
	poids.resize(n)
	poids.fill(INF)
	for j in n:
		ligne.append(cible+j)
		_sources.append(_robe[0])
		var angle := TAU*j/n
		angle -= .35*sin(angle)
		_patron.append(.18*sin(angle))
		_patron.append(y)
		_patron.append(-.18*cos(angle))
		_patron.append(-1.0-t)
	# Préserver les teintes et le tissage au voisinage de chaque coupe.
	for i in _robe:
		var a := _tour(i)
		var u := a+.35*sin(a)
		var j := roundi((a+.35*sin(u))*n/TAU)%n
		var ecart := absf(_repos[4*i+1]-y)+.14*absf(angle_difference(a,_tour_neuf(ligne[j])))
		if ecart<poids[j]:
			poids[j] = ecart
			_sources[cible+j-_taille] = i
	for j in n:
		if poids[j]<INF:
			continue
		var a := _tour_neuf(ligne[j])
		for i in _robe:
			var ecart := absf(_repos[4*i+1]-y)+.14*absf(angle_difference(a,_tour(i)))
			if ecart<poids[j]:
				poids[j] = ecart
				_sources[cible+j-_taille] = i
	return ligne

func _tour_neuf(i: int) -> float:
	if i<_taille:
		return _tour(i)
	var j := (i-_taille)*4
	return fposmod(atan2(_patron[j],-_patron[j+2]),TAU)

func _avant(i: int, j: int) -> bool:
	return _tour(i)<_tour(j)

func _coudre(f: PackedInt32Array, haut: PackedInt32Array, bas: PackedInt32Array) -> void:
	var a := 0
	var b := 0
	while a<haut.size() or b<bas.size():
		var u := haut[a%haut.size()]
		var v := bas[b%bas.size()]
		var x := _tour_neuf(haut[(a+1)%haut.size()]) if a+1<haut.size() else TAU+_tour_neuf(haut[0])
		var y := _tour_neuf(bas[(b+1)%bas.size()]) if b+1<bas.size() else TAU
		f.append(u)
		f.append(v)
		if a<haut.size() and (b==bas.size() or x+_tour_neuf(u)<y+_tour_neuf(v)):
			a+=1
			f.append(haut[a%haut.size()])
		else:
			b+=1
			f.append(bas[b%bas.size()])

func _distribuer(f: PackedInt32Array) -> PackedInt32Array:
	var limite := {}
	var reste := PackedInt32Array()
	for j in range(0,f.size(),3):
		var a := f[j]
		var b := f[j+1]
		var c := f[j+2]
		if roundi(_uv[a].y)==1 and minf(_repos[4*a+1],minf(_repos[4*b+1],_repos[4*c+1]))<.965:
			for i in [a,b,c]:
				if _repos[4*i+1]>=.965:
					limite[i] = true
		else:
			reste.append(a)
			reste.append(b)
			reste.append(c)
	var bord := limite.keys()
	bord.sort_custom(_avant)
	var haut := PackedInt32Array(bord)
	var budget := (f.size()-reste.size())/3-haut.size()
	if budget<18 or haut.size()<3:
		return f
	var etages := clampi(roundi(sqrt(budget/5.5)),3,10)
	var colonnes := budget/(2*etages-1)
	while colonnes<15 and etages>3:
		etages-=1
		colonnes = budget/(2*etages-1)
	var supplement := budget-colonnes*(2*etages-1)
	for i in range(1,etages+1):
		var t := float(i)/etages
		if etages==3:
			t = [.09,.49,1.0][i-1]
		if etages==4:
			t = [.125,.443,.665,1.0][i-1]
		var n := colonnes
		if i<etages and supplement>=2:
			n+=1
			supplement-=2
		if i==etages:
			n+=supplement
		if etages==3:
			var coins := mini(4,maxi(0,colonnes-6))
			if i==1:
				n-=coins
			if i==2:
				n+=coins
		if etages==5:
			t = [.115,.27,.46,.70,1.0][i-1]
		if etages>=6 and i==etages-1:
			t = .917
		if etages>=6 and i==etages:
			var doubler := PackedInt32Array()
			for v in haut:
				doubler.append(_taille+_sources.size())
				_sources.append(_revers)
				for k in 4:
					_patron.append(_patron[4*(v-_taille)+k])
			haut = doubler
		var bas := _rangee(n,t)
		if etages>=6 and i==etages:
			for v in bas:
				_sources[v-_taille] = _revers
		_coudre(reste,haut,bas)
		haut = bas
	return reste
