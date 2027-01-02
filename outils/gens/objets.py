"""Les objets tenus : ils suivent la main qui les porte, et restent posés quand elle les lâche."""
import math

import bpy
from mathutils import Matrix, Vector


def _maille(nom, p, f, mat, doux=True):
    m = bpy.data.meshes.new(nom)
    m.from_pydata(p, [], f)
    m.polygons.foreach_set("use_smooth", [doux] * len(m.polygons))
    m.materials.append(mat)
    o = bpy.data.objects.new(nom, m)
    bpy.context.scene.collection.objects.link(o)
    return o


def tourne(nom, profil, mat, n=40):
    """Pièce au tour : profil (rayon, hauteur), axe Z."""
    p = [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), z) for r, z in profil for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profil) - 1) for i in range(n)]
    return _maille(nom, p, f, mat)


def boite(nom, l, p, h, mat, centre=(0, 0, 0), arrondi=.006):
    x, y, z = centre
    s = [(x + a * l / 2, y + b * p / 2, z + c * h / 2) for c in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o = _maille(nom, s, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, False)
    m = o.modifiers.new("Arrondi", "BEVEL")
    m.width, m.segments = arrondi, 3
    return o


def rouleau(nom, rayon, longueur, mat):
    """Tapis roulé : une vraie spirale, axe X."""
    p, tours, n = [], 4, 120
    for i in range(n + 1):
        a = i / n * tours * math.tau
        r = .018 + (rayon - .018) * i / n
        p += [(-longueur / 2, r * math.cos(a), r * math.sin(a)), (longueur / 2, r * math.cos(a), r * math.sin(a))]
    o = _maille(nom, p, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], mat)
    m = o.modifiers.new("Epais", "SOLIDIFY")
    m.thickness = .009
    return o


def _creux(armature, c):
    """Creux de la main, entre la paume et les doigts, et sens de la paume."""
    b = armature.pose.bones
    m = armature.matrix_world
    doigt, petit, poignet = (m @ b[f"{n}.{c}"].head for n in ("finger2-1", "finger5-1", "wrist"))
    milieu = (doigt + petit) / 2
    long = (milieu - poignet).normalized()
    paume = long.cross(petit - doigt).normalized() * (1 if c == "L" else -1)
    bout = m @ b["finger3-3." + c].tail
    if paume.dot(bout - milieu) < 0:
        paume.negate()
    return milieu, paume, long, (doigt - petit).normalized()


def _suivre(objet, scene, debut, fin, place):
    """Écrire la place de l'objet image par image."""
    objet.rotation_mode = "QUATERNION"
    avant = None
    for i in [1, *range(debut, fin + 1)]:
        scene.frame_set(max(i, debut))
        m = place(max(i, debut))
        q = m.to_quaternion()
        if avant and avant.dot(q) < 0:
            q.negate()
        avant = q
        objet.location, objet.rotation_quaternion = m.translation, q
        objet.keyframe_insert("location", frame=i)
        objet.keyframe_insert("rotation_quaternion", frame=i)


def _repere(x, y, z, lieu):
    return Matrix.Translation(lieu) @ Matrix((x, y, z)).transposed().to_4x4()


def ajouter(nom, armature, debut, fin, matiere):
    """Créer l'objet de l'action. Rend les objets durs que le tissu doit sentir (sol compris)."""
    scene = bpy.context.scene
    sol = boite("Terre", 40, 40, .1, matiere("Sol", (.42, .39, .35), .95), (0, 0, -.05), 0)
    sol.modifiers.clear()
    durs = [sol]
    terre, cuivre = matiere("Terre cuite", (.42, .17, .08), .75), matiere("Cuivre", (.55, .25, .11), .35)
    bois, laine = matiere("Bois", (.20, .10, .045), .6), matiere("Laine rouge", (.30, .045, .035), .95)
    monde = armature.matrix_world

    def deux(i):
        a, b = (_creux(armature, c) for c in "LR")
        return a, b, (a[0] + b[0]) / 2

    if nom == "gobelet":
        o = tourne("Gobelet", [(0, 0), (.026, 0), (.030, .01), (.034, .05), (.037, .085), (.034, .085), (.030, .045), (.025, .008), (0, .008)], terre)

        def place(i):
            lieu, paume, long, pouce = _creux(armature, "R")
            return _repere((-paume).cross(pouce).normalized(), -paume, pouce, lieu + paume * .040 + long * .012 - pouce * .045)
        _suivre(o, scene, debut, fin, place)
    elif nom == "bol":
        o = tourne("Bol", [(0, 0), (.035, 0), (.055, .018), (.075, .055), (.071, .056), (.050, .022), (0, .012)], terre)

        def place(i):
            lieu, paume, long, _ = _creux(armature, "L")
            return Matrix.Translation(lieu + paume * .018 + long * .015)
        _suivre(o, scene, debut, fin, place)
        c = boite("Cuillere", .012, .17, .006, bois, (0, .03, 0), .002)
        t = tourne("Cuilleron", [(0, -.008), (.014, -.005), (.021, .003), (.019, .004), (.012, -.002), (0, -.004)], bois)
        t.parent, t.location = c, (0, .125, .002)

        def cuillere(i):
            lieu, paume, long, pouce = _creux(armature, "R")
            creux = lieu + paume * .025
            os = armature.pose.bones
            levres = [monde @ p.head for p in os if p.name.startswith("oris")]
            bouche = sum(levres, Vector()) / len(levres)
            g, pg, lg, _ = _creux(armature, "L")
            bol = g + pg * .05 + lg * .02
            # La cuillère vise la bouche quand la main monte, le bol quand elle redescend.
            t = min(1, max(0, ((creux - bol).length - (creux - bouche).length) / .16 + .5))
            y = (bol - creux).normalized().lerp((bouche - creux).normalized(), t * t * (3 - 2 * t)).normalized()
            z = (Vector((0, 0, 1)) - y * y.z).normalized()
            return _repere(y.cross(z), y, z, creux)
        _suivre(c, scene, debut, fin, cuillere)
    elif nom == "seau":
        o = tourne("Seau", [(0, -.40), (.095, -.40), (.10, -.39), (.135, -.16), (.140, -.155), (.131, -.155), (.095, -.385), (0, -.385)], bois)
        anse = bpy.data.curves.new("Anse", "CURVE")
        anse.dimensions, anse.bevel_depth = "3D", .006
        l = anse.splines.new("POLY")
        l.points.add(20)
        for k, q in enumerate(l.points):
            a = math.pi * k / 20
            q.co = (0, .136 * math.cos(a), -.165 + .165 * math.sin(a), 1)
        anse.materials.append(cuivre)
        h = bpy.data.objects.new("Anse", anse)
        scene.collection.objects.link(h)
        h.parent = o
        for z, r in ((-.33, .112), (-.20, .131)):
            cercle = tourne("Cercle", [(r, z), (r + .003, z), (r + .006, z + .02), (r + .003, z + .02)], cuivre)
            cercle.parent = o

        def place(i):
            lieu, paume, long, pouce = _creux(armature, "R")
            d = Vector((pouce.x, pouce.y, 0)).normalized()
            return _repere(d.cross(Vector((0, 0, 1))), d, Vector((0, 0, 1)), lieu + paume * .028 + long * .012)
        _suivre(o, scene, debut, fin, place)
    elif nom in ("tapis", "linge"):
        if nom == "tapis":
            o, bas = rouleau("Tapis", .085, .95, laine), .09
        else:
            o = tourne("Panier", [(0, -.13), (.15, -.13), (.16, -.12), (.205, .06), (.21, .07), (.198, .07), (.15, -.115), (0, -.115)], matiere("Osier", (.38, .25, .11), .85))
            bas = .13
            for k, (t, z, a) in enumerate((((.17, .12, .05), (.30, .22, .10), 8), ((.50, .44, .33), (.26, .24, .07), -12), ((.07, .12, .20), (.23, .18, .06), 20))):
                e = boite("Linge", *z, matiere("Etoffe" + str(k), t, .95), (0, 0, (-.05, .035, .095)[k]), .028)
                e.rotation_euler.z = math.radians(a)
                e.parent = o
        ecarts = {}
        for i in range(debut, fin + 1):
            scene.frame_set(i)
            ecarts[i] = deux(i)
        # Ramassé quand les mains sont au plus bas, reposé si elles redescendent plus tard.
        bassin = [e[2].z for e in ecarts.values()]
        n = len(bassin)
        pris = min(range(n * 6 // 10), key=lambda k: bassin[k])
        lache = min(range(n * 6 // 10, n), key=lambda k: bassin[k])
        lache = lache if bassin[lache] < .62 else n

        jambes = {}
        for i in range(debut, fin + 1):
            scene.frame_set(i)
            b = armature.pose.bones
            jambes[i] = [monde @ b[f"{n}.{c}"].head for n in ("lowerleg01", "foot", "toe1-2") for c in "LR"]

        def devant(k, x, m):
            """Recul nécessaire pour que l'objet passe devant les genoux et les pieds, pas à travers."""
            face, rayon = Vector((0, 0, 1)).cross(x) * -1, .10 if nom == "tapis" else .20
            total = 0
            for j in range(max(0, k - 4), min(n, k + 5)):
                p = [q for q in jambes[debut + j] if abs(q.z - m.z) < .30]
                total += max([0] + [(q - m).dot(face) + rayon + .065 for q in p])
            return total / (min(n, k + 5) - max(0, k - 4))

        def tenir(k):
            a, b, m = ecarts[debut + k]
            x = a[0] - b[0]
            x = Vector((x.x, x.y, 0)).normalized()
            paume = (a[1] + b[1]) * .5
            m = m + paume * .03 + (Vector((0, 0, .075)) if nom == "tapis" else Vector((0, 0, -.02)))
            m.z = max(m.z, bas)
            m = m + devant(k, x, m) * Vector((0, 0, 1)).cross(x) * -1
            return _repere(x, Vector((0, 0, 1)).cross(x), Vector((0, 0, 1)), m)

        if nom == "tapis":
            # Le rouleau attend sur une pile de tapis pliés, à la hauteur où les mains le prennent.
            m = tenir(pris)
            bas = m.translation.z
            etoffes = [(.09, .12, .22), (.42, .27, .10), (.24, .05, .04), (.12, .17, .10)]
            couches = max(1, round((bas - .095) / .055))
            e = (bas - .095) / couches
            pile = boite("Pile", .74, .34, e * .94, matiere("Pli0", etoffes[0], .95), (0, 0, 0), .022)
            pile.matrix_world = m @ Matrix.Translation((0, -.05, e / 2 - bas))
            for j in range(1, couches):
                t = boite("Pli", .74 - .03 * (j % 2), .34, e * .94, matiere("Pli" + str(j), etoffes[j % 4], .95), (.01 * (j % 3), 0, e * j), .022)
                t.parent = pile
            durs.append(pile)

        def place(i):
            k = min(max(i - debut, pris), lache, n - 1)
            m = tenir(k)
            if (i - debut <= pris) or i - debut >= lache:
                m.translation.z = bas
            return m
        print("PRIS", pris, "LACHE", lache, "sur", n, "hauteur", round(bassin[pris], 2))
        _suivre(o, scene, debut, fin, place)
    elif nom == "chaise":
        plus_bas = (9, 0)
        for i in range(debut, fin + 1):
            scene.frame_set(i)
            plus_bas = min(plus_bas, ((monde @ armature.pose.bones["upperleg01.L"].head).z, i))
        scene.frame_set(plus_bas[1])
        b = armature.pose.bones
        centre = (monde @ b["upperleg01.L"].head + monde @ b["upperleg01.R"].head) / 2
        x = (monde @ b["upperleg01.L"].head - monde @ b["upperleg01.R"].head)
        x = Vector((x.x, x.y, 0)).normalized()
        y = Vector((0, 0, 1)).cross(x)
        h = centre.z - .105
        siege = boite("Siege", .44, .42, .035, bois, (0, 0, -.0175))
        siege.matrix_world = _repere(x, y, Vector((0, 0, 1)), Vector((centre.x, centre.y, h)) + y * .01)
        durs.append(siege)
        for a in (-1, 1):
            for c in (-1, 1):
                long = h + (.42 if c > 0 else -.03)
                pied = boite("Pied", .035, .035, long, bois, (a * .195, c * .185, long / 2 - h))
                pied.parent = siege
        for z in (.18, .36):
            t = boite("Dossier", .37, .02, .07, bois, (0, .185, z))
            t.parent = siege
        print("CHAISE hauteur", round(h, 3))
    elif nom == "natte":
        # Le tapis couvre des talons jusqu'au front.
        y = []
        for i in range(debut, fin + 1, 3):
            scene.frame_set(i)
            p = armature.pose.bones
            y += [(monde @ p[n].head).y for n in ("foot.L", "foot.R", "head", "finger3-3.L")]
            x = (monde @ p["root"].head).x
        long = max(1.3, max(y) - min(y) + .34)
        o = boite("Natte", .80, long, .008, laine, (0, 0, .002), .002)
        bord = boite("Liseré", .68, long - .15, .002, matiere("Ocre", (.50, .30, .10), .95), (0, 0, .006), .0005)
        coeur = boite("Champ", .60, long - .27, .002, matiere("Bleu", (.05, .09, .17), .95), (0, 0, .0072), .0005)
        bord.parent = coeur.parent = o
        o.location = (x, (max(y) + min(y)) / 2 - .02, 0)
        print("NATTE", round(long, 2))
    return durs
