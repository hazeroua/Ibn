extends RefCounted
## Plan de Tunis : positions et dimensions seulement, en mètres du monde (x, z).

const SOL := 12.0
## Limite des maisons : au-delà, le chemin de ronde puis le rempart.
const LIMITE := Vector2(163.4, 143.4)
const REMPART := Vector2(170.0, 150.0)
const EPAISSEUR := 4.4
const HAUTEUR := 8.0

## [largeur, pavée, points]. Une rue pavée est cavalière ou marchande ; les autres sont de terre battue.
const RUES: Array[Array] = [
	[5.4, true, [172, 0, 150, 0, 128, -5, 104, 2, 80, -2.5, 52, 0]],
	[5.2, true, [30, 86, 26, 101, 9, 116, 3, 131, 0, 152]],
	[5.2, true, [0, -152, 0, -130, 10, -113, 4, -92, 16, -70, 22, -50, 30, -26]],
	[5.0, true, [-49, -8, -64, -12, -80, -6, -97, -8]],
	[4.4, false, [165.6, 0, 165.6, -145.6, -165.6, -145.6, -165.6, -66]],
	[4.4, false, [165.6, 0, 165.6, 145.6, -165.6, 145.6, -165.6, 26, -94, 25]],
	[4.2, true, [16, 25.2, -20, 25, -49, 25]],
	[4.2, true, [16, -33.2, -20, -33, -49, -33]],
	[4.0, true, [-49, 26, -49, -34]],
	[4.0, true, [-49, 25, -70, 32, -93, 27, -94, 25]],
	[3.8, false, [-93, 27, -118, 34, -142, 30, -165, 40]],
	[3.8, true, [-49, -33, -60, -51, -84, -66, -112, -70, -140, -67, -165, -72]],
	[4.0, false, [-91, -62, -91, 26]],
	[3.6, true, [54, -26, 77, -31, 98, -25, 122, -36, 165, -31]],
	[3.4, false, [77, -31, 72, -53, 85, -77, 78, -103, 86, -145]],
	[3.2, false, [122, -36, 115, -64, 129, -91, 119, -117, 127, -145]],
	[3.2, false, [16, -70, 44, -62, 72, -53]],
	[3.0, false, [85, -77, 108, -84, 129, -91, 165, -86]],
	[3.2, false, [10, -113, 45, -107, 78, -103]],
	[3.0, false, [44, -62, 48, -84]],
	[3.6, true, [104, 2, 99, 26, 108, 50, 97, 77, 105, 104, 97, 145]],
	[4.0, true, [33, 46, 54, 46, 80, 46.4, 108, 50]],
	[3.4, false, [108, 50, 135, 43, 165, 50]],
	[3.2, false, [33, 82, 70, 83, 97, 77]],
	[3.2, false, [26, 101, 64, 110, 105, 104, 132, 97, 165, 103]],
	[3.0, false, [64, 110, 60, 130]],
	[3.4, true, [-60, -51, -51, -76, -63, -100, -54, -122, -59, -145]],
	[3.2, false, [-51, -76, -24, -85, 4, -92]],
	[3.2, false, [-63, -100, -92, -96, -118, -107, -165, -100]],
	[3.0, false, [-92, -96, -97, -119, -90, -145]],
	[3.2, false, [-54, -122, -27, -115, 10, -113]],
	[3.0, false, [-24, -85, -16, -58, -20, -33]],
	[3.2, true, [28, 38, 4, 40, -5.8, 38, -36, 34, -49, 26]],
	[2.8, false, [-5.8, 38, -5.8, 98]],
	[2.8, false, [-35.85, 34, -35.85, 99]],
	[3.0, false, [-65.9, 31, -65.9, 96]],
	[4.0, false, [-35.85, 56, -65.9, 56]],
	[3.4, false, [26, 101, -5.8, 98, -35.85, 99, -65.9, 96, -100, 99, -131, 90, -165, 97]],
	[3.2, false, [-35.85, 99, -41, 122, -38, 145]],
	[3.2, false, [-100, 99, -96, 121, -100, 145]],
	[3.2, false, [-118, 34, -111, 61, -100, 99]],
	[3.4, false, [28, 70, 13.6, 70]],
]

## Emprises : Rect2 en (x, z).
const ZITOUNA := Rect2(-46.5, -30.5, 60.5, 53.0)
const PLACE := Rect2(14.0, -28.0, 42.1, 52.2)
const KASBAH := Rect2(-168.0, -62.0, 74.5, 84.0)
const SOUK := Rect2(22.8, 24.0, 14.4, 64.0)

## Portes : centre et direction du dehors.
const PORTES: Dictionary[StringName, Array] = {
	&"bab_el_bhar": [Vector2(170, 0), Vector2(1, 0)],
	&"bab_jedid": [Vector2(0, 150), Vector2(0, 1)],
	&"bab_souika": [Vector2(0, -150), Vector2(0, -1)],
}

## Escaliers vers une terrasse : [pied, direction de montée, côté de la terrasse, rectangle de la terrasse].
## L'escalier occupe 2,2 m de large et 8,2 m de long, terrasse à 4,2 m.
const TERRASSE := 4.2
const ESCALIER := Vector2(8.2, 2.2)
const TERRASSES: Array[Array] = [
	[Vector2(56.1, 8.0), Vector2(0, 1), Vector2(1, 0), Rect2(58.3, 8.0, 10.0, 11.0)],
	[Vector2(40.0, -28.0), Vector2(1, 0), Vector2(0, -1), Rect2(39.0, -40.0, 11.0, 9.8)],
	[Vector2(36.0, 143.4), Vector2(1, 0), Vector2(0, -1), Rect2(35.0, 131.0, 11.0, 10.2)],
	[Vector2(38.0, -143.4), Vector2(1, 0), Vector2(0, 1), Rect2(37.0, -141.2, 11.0, 10.2)],
]

## Quartiers où une maison devient oratoire, funduq ou médersa : [genre, point sur la rue].
const REMARQUABLES: Array[Array] = [
	[&"oratoire", Vector2(100, 26)], [&"oratoire", Vector2(6, -100)], [&"oratoire", Vector2(-84, -66)],
	[&"oratoire", Vector2(-35, 90)], [&"funduq", Vector2(66, 3)], [&"medersa", Vector2(66, -5)],
	[&"funduq", Vector2(67, 48.4)], [&"hammam", Vector2(64, 111)],
]
const FONTAINES: Array[Vector2] = [Vector2(30, -14), Vector2(-112, -50), Vector2(-114, 13)]
const PUITS: Array[Vector2] = [Vector2(24, 15), Vector2(-104, -42), Vector2(-150, -15)]


static func points(rue: Array) -> PackedVector2Array:
	var p := PackedVector2Array()
	var t: Array = rue[2]
	for i in range(0, t.size(), 2):
		p.append(Vector2(t[i], t[i + 1]))
	return p


static func rectangle(r: Rect2) -> PackedVector2Array:
	return PackedVector2Array([r.position, Vector2(r.end.x, r.position.y), r.end, Vector2(r.position.x, r.end.y)])


## Emprise d'un escalier, avec 1,7 m de plain-pied devant la première marche pour y entrer depuis la rue.
static func emprise_escalier(t: Array) -> PackedVector2Array:
	var p: Vector2 = t[0]
	var u: Vector2 = t[1]
	var n: Vector2 = t[2]
	var a := p - u * 1.7
	return PackedVector2Array([a, p + u * ESCALIER.x, p + u * ESCALIER.x + n * ESCALIER.y, a + n * ESCALIER.y])
