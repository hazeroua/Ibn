extends RefCounted
## Tour de potier. Un seul lot de pierre, un seul pour les deux miroirs.
var _outil := SurfaceTool.new()
var _base := 0


func _ouvrir() -> void:
	_outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	_base = 0


func _profil(points: Array, n: int, zone: int, pans := 0, lobes := 0) -> void:
	for j in points.size():
		var p := Vector2(points[j][0], points[j][1])
		for i in n + 1:
			var a := TAU * i / n
			var rayon := p.x
			var y := p.y
			if pans:
				rayon /= cos(fposmod(a + PI / pans, TAU / pans) - PI / pans)
			if lobes:
				var pli := (1.0 - cos(a * lobes)) * 0.5
				rayon *= 1.0 - 0.085 * pli
				if zone == 2 and j >= 5:
					y -= 0.033 * pow(1.0 - pli, 3.0)
			if zone == 0 and j in [5,6,7,8]:
				y -= 0.009 * pow(absf(sin(a * 3.0 + 0.35)), 10) + 0.003 * sin(a * 11)
			_outil.set_uv(Vector2(float(i) / n, zone))
			_outil.add_vertex(Vector3(cos(a) * rayon, y, sin(a) * rayon))
			if i and j:
				var k := _base + j * (n + 1) + i
				for indice: int in [k-n-2,k-n-1,k-1,k-1,k-n-1,k]:
					_outil.add_index(indice)
	_base += points.size() * (n + 1)


func pierre(b: Array, pans: int, sol: float) -> ArrayMesh:
	_ouvrir()
	var r: float = b[3]
	var h: float = b[4]
	var e: float = b[5]
	var v: float = b[6]
	var y: float = b[7]
	var l: int = b[8]
	var dedans := r - minf(0.4, r * 0.21)
	var n := 8 if pans == 4 else 48
	_profil([[r+0.38,sol-0.017],[r-0.01,sol]],n,3,pans)
	_profil([[r,-0.05],[r,sol+0.045],[r-0.045,sol+0.075],[r-0.045,h-0.115],
		[r-0.004,h-0.078],[r,h-0.036],[r-0.038,h],[dedans+0.045,h-0.005],
		[dedans,h-0.046],[dedans,e-0.06]],n,0,pans)
	var t := y - e
	_profil([[v*0.43,e-0.04],[v*0.43,e+t*0.07],[v*0.32,e+t*0.12],
		[v*0.31,e+t*0.17],[v*0.23,e+t*0.21],[v*0.18,e+t*0.44],
		[v*0.24,e+t*0.51],[v*0.25,e+t*0.56],[v*0.20,e+t*0.60],
		[v*0.22,e+t*0.66],[v*0.35,e+t*0.72]],32,1)
	_profil([[v*0.16,e+t*0.69],[v*0.38,e+t*0.726],[v*0.61,e+t*0.77],[v*0.80,e+t*0.835],[v*0.91,e+t*0.89],
		[v*0.97,y-0.073],[v,y-0.025],[v*0.98,y],[v*0.90,y-0.009],
		[v*0.84,y-0.078]],l*8,2,0,l)
	_outil.generate_normals()
	return _outil.commit()


func eau(b: Array, pans: int) -> ArrayMesh:
	_ouvrir()
	var r: float = b[3]
	var v: float = b[6]
	var y: float = b[7]
	_profil([[r-minf(0.4,r*0.21)+0.002,b[5]],[0.001,b[5]]],8 if pans == 4 else 48,0,pans)
	_profil([[v*0.89,y-0.039],[0.001,y-0.039]],b[8]*8,1,0,b[8])
	_outil.generate_normals()
	return _outil.commit()


func ruban() -> ArrayMesh:
	_ouvrir()
	for i in 15:
		for cote: float in [-1.0,1.0]:
			_outil.set_uv(Vector2(cote,i/14.0))
			_outil.add_vertex(Vector3(cote,1.0-i/14.0,0))
		if i:
			var k := i*2
			for indice: int in [k-2,k-1,k,k,k-1,k+1]:
				_outil.add_index(indice)
	return _outil.commit()