extends RefCounted
## Remplier le bord de la manche de proximité. Les trois fils du retour
## restent dans le domaine UV des manches, même sans carte de relief.
## Le premier est cousu bord à bord, les deux autres forment le revers.
const Tombe:=preload("res://corps/couture/outils/tombe.gd")
const REVERS:=.8125

static func coudre(a: Array,formes: Array) -> int:
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var tons: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var pieces: Array=[a]+formes
	var zones:=PackedInt32Array()
	zones.resize(uv.size())
	var ids:=PackedInt32Array()
	var nombre:=0
	var i:=0
	while i<uv.size():
		if not _bord(uv[i]):
			i+=1
			continue
		var debut:=i
		while i<uv.size() and _bord(uv[i]): i+=1
		var n:=i-debut
		if n<8 or i+3*n>uv.size(): return -1
		for j in 3*n:
			if uv[i+j]!=Vector2.ZERO: return -1
		for s: Array in pieces:
			var p: PackedVector3Array=s[0]
			var centre:=Vector3.ZERO
			for j in n-1: centre+=p[debut+j]
			centre/=float(n-1)
			for j in n:
				var k:=i+3*j
				var q:=p[debut+j]
				p[k]=q
				p[k+1]=q.lerp(centre,.14)
				p[k+1].y=q.y+.001
				p[k+2]=q.lerp(centre,.81)+Vector3.UP*.012
			s[0]=p
		for j in n:
			var source:=debut+j
			var k:=i+3*j
			# U nul conserve le bain du galon. V commun au patron
			# et au fil extérieur garantit la même réponse aux capsules.
			uv[k]=Vector2(0.,uv[source].y)
			uv[k+1]=Vector2(0.,REVERS)
			uv[k+2]=uv[k+1]
			var t:=tons[k+2]
			# Garder les deux bits de bain sur toutes les faces.
			var bain:=roundi(t.a*255.) & 192
			tons[k+2]=Color(t.r*.45,t.g*.45,t.b*.45,(bain+14.)/255.)
			for r in range(k,k+3):
				zones[r]=1
				ids.append(r)
				for b in 4:
					os[4*r+b]=os[4*source+b]
					poids[4*r+b]=poids[4*source+b]
		i+=3*n
		nombre+=1
	a[4]=uv
	a[10]=os
	a[11]=poids
	a[3]=tons
	for s: Array in pieces: Tombe._normales(s,a[12],zones,ids)
	return nombre

static func _bord(v: Vector2) -> bool:
	return v.x>0. and v.x<.383 and v.y>.818 and v.y<.821
