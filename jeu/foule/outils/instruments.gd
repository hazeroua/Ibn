extends "res://foule/outils/etoffes.gd"
## Accessoires de métier. Même origine de prise que les gestes et le choc.
const BRONZE := Color("a07349")
const METAL := 17

func instrument(nom: String) -> void:
	var n := detail(22,11,6)
	match nom:
		"pincee":
			tour(Vector3.ZERO,[[.032,-.015],[.018,.012],[0,.014]],Color("ad672e"),13,n)
		"peser":
			fil([Vector3.ZERO,Vector3.DOWN*.09],.011,BRONZE,METAL)
			latte(Vector3(-.2,-.09,0),Vector3(.2,-.09,0),.017,NOIX,BOIS_SEC)
			for cote: float in [-.18,.18]:
				var ancre := Vector3(cote,-.09,0)
				for i in 3:
					fil([ancre,ancre+Vector3(.078,-.18,0).rotated(Vector3.UP,i*TAU/3)],.0024,FIL,LAINE,1.,4)
				tour(ancre,[[.004,-.218],[.042,-.216],[.075,-.193],[.082,-.18],[.079,-.18],[.04,-.209],[0,-.213]],BRONZE,METAL,n)
				tour(ancre,[[.054,-.193],[.034,-.163],[.008,-.15],[0,-.151]],GARANCE if cote<0 else BOIS,13,n)
		"tisser":
			var axe := Basis(Vector3.BACK,-PI*.5)
			tour(Vector3.ZERO,[[.002,-.17],[.019,-.133],[.02,.067],[.001,.11]],BOIS,BOIS_SEC,n,axe)
			tour(Vector3.ZERO,[[.024,-.105],[.032,-.088],[.031,.003],[.024,.012]],FIL,LAINE,n,axe)
			fil(tendre(Vector3(-.04,0,0),Vector3(-.12,-.067,-.03),Vector3(-.18,-.06,-.08),6),.002,FIL)
		"plier":
			var toile := func(u: float,t: float) -> Vector3:
				var pli := sin(PI*u)
				var y := -.071*pli+.014*pli*sin(5*PI*t+u*4)-.036*pow(absf(2*t-1),5)
				return Vector3(.38*(u-.5),y,.26*(t-.5))
			surface(detail(24,12,6),detail(18,9,5),Vector2(.38,.26),INDIGO,LAINE,toile,false)
			for t: float in [0,1]:
				var ourlet := PackedVector3Array()
				for j in n+1:
					ourlet.append(toile.call(j/float(n),t))
				fil(ourlet,.003,FIL)
		"balai":
			tour(Vector3.ZERO,[[.014,.15],[.016,.26],[.013,1.51],[0,1.52]],BOIS,BOIS_SEC,n)
			var brins := detail(31,13,7)
			for i in brins:
				var x := i/float(brins-1)-.5
				var p := Vector3(.26*x,.012+.008*sin(i*3),.028*sin(i*1.9))
				var r := .009+.07/brins
				fil([p,p.lerp(Vector3(0,.27,0),.7),Vector3(x*.036,.28,0)],r,FIL.darkened(.18+.14*sin(i*14)),JONC,1.,detail(5,4,3))
			for h: float in [.19,.22]:
				cercle(Vector3.UP*h,Vector3(.049,.002,.025),.006,NOIX)
		"gobelet":
			tour(Vector3.ZERO,[[.006,-.065],[.039,-.067],[.043,-.055],[.058,.041],[.061,.054],[.057,.059],[.052,.056],[.038,-.049],[0,-.049]],Color("a8653b"),13,n)
		"livre":
			boite(Vector3.UP*.065,Vector3(.046,.16,.145),ECRU,LAINE)
			for s: float in [-1,1]:
				boite(Vector3(s*.026,.066,0),Vector3(.007,.178,.158),NOIX,CUIR)
			boite(Vector3(0,.066,.076),Vector3(.05,.178,.008),CHEVRE,CUIR)
		"baton":
			tour(Vector3.ZERO,[[.009,-.881],[.012,-.85],[.015,-.09],[.019,.091],[.017,.166],[.023,.192],[.017,.211],[0,.216]],Color("885e3e"),BOIS_SEC,n)
			tour(Vector3.ZERO,[[.017,.133],[.019,.14],[.018,.165]],BRONZE,METAL,n)
		"chapelet":
			var chaine := PackedVector3Array()
			for i in 25:
				var a := TAU*i/24
				var p := Vector3(.051*sin(a),.099*(cos(a)-1),.012*sin(a*2))
				chaine.append(p)
				if i and niveau<2:
					tour(p,[[.002,-.008],[.008,-.004],[.009,.003],[.003,.008]],BRONZE if i%6==0 else NOIX,BOIS_SEC,detail(8,4,3))
			fil(chaine,.0025 if niveau<2 else .006,FIL,LAINE,1.,4)
			tour(Vector3.DOWN*.197,[[.009,-.05],[.004,-.029],[.005,0]],GARANCE,LAINE,n)
		"sacoche":
			tour(Vector3.ZERO,[[.006,-.175],[.062,-.164],[.091,-.083],[.08,-.053],[.023,0],[0,.004]],NOIX,CUIR,n)
			cercle(Vector3.DOWN*.021,Vector3(.052,.002,.052),.005,FIL)
		"enfant":
			var a := Vector3.UP*.065
			tour(a,[[.005,-.19],[.068,-.173],[.114,-.065],[.117,-.02],[.078,.06],[0,.061]],INDIGO,LAINE,n)
			tour(a,[[.073,-.147],[.094,-.126],[.102,-.087]],ECRU,LAINE,n)
			tour(a,[[.061,.042],[.075,.083],[.073,.131],[.052,.155]],Color("ae7954"),16,n)
			tour(a,[[.08,.12],[.081,.14],[.058,.171],[0,.18]],ECRU,LAINE,n)
