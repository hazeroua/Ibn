"""Notre homme (Docs/METHODE-GENS.md) : un corps, une tenue, une action filmée.

blender -b --factory-startup -P outils/gens/homme.py -- corps.json mouvements action sortie [apercu]
L'aperçu remplace la robe par un habit ajusté, pour juger le geste sans calculer le tissu.
Le corps nu ne sert qu'aux contacts du tissu : il n'est jamais rendu.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import actions
import contacts
import mouvement
import objets

args = sys.argv[sys.argv.index("--") + 1:]
CORPS, PRISES, ACTION, SORTIE = args[:4]
TOILE = "apercu" not in args
action = actions.ACTIONS[ACTION]
ENCOLURE = Vector((0, -.25, 1)).normalized()
POSE, CLIP = 45, 85  # bras en biais -> pose, tissu qui se pose, mouvement

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
fiche = json.load(open(CORPS, encoding="utf8"))


def maille(nom, sommets, faces):
    m = bpy.data.meshes.new(nom)
    m.from_pydata(sommets, [], faces)
    m.validate()
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    o = bpy.data.objects.new(nom, m)
    scene.collection.objects.link(o)
    return o


def squelette():
    a = bpy.data.armatures.new("Os")
    o = bpy.data.objects.new("Os", a)
    scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    for nom, b in fiche["os"].items():
        e = a.edit_bones.new(nom)
        e.head, e.tail = b["tete"], b["bout"]
    for nom, b in fiche["os"].items():
        if b["parent"]:
            a.edit_bones[nom].parent = a.edit_bones[b["parent"]]
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


def lier(objet, garder, armature):
    """Attacher les sommets `garder` (indices d'origine) avec les poids d'origine."""
    rang = {v: i for i, v in enumerate(garder)}
    for nom, liste in fiche["poids"].items():
        g = objet.vertex_groups.new(name=nom)
        for i, w in liste:
            if i in rang:
                g.add([rang[i]], w, "REPLACE")
    m = objet.modifiers.new("Os", "ARMATURE")
    m.object = armature
    m.use_deform_preserve_volume = True


def piece(nom, faces, armature):
    garder = sorted({i for f in faces for i in f})
    rang = {v: i for i, v in enumerate(garder)}
    o = maille(nom, [fiche["sommets"][i] for i in garder], [[rang[i] for i in f] for f in faces])
    lier(o, garder, armature)
    return o


def matiere(nom, couleur, rugueux, peau=0.0):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*couleur, 1)
    b.inputs["Roughness"].default_value = rugueux
    b.inputs["Specular IOR Level"].default_value = .35
    b.inputs["Subsurface Weight"].default_value = peau
    b.inputs["Subsurface Radius"].default_value = (.012, .005, .003)
    return m


def laine():
    m = matiere("Laine", (.34, .235, .14), .93)
    n, l = m.node_tree.nodes, m.node_tree.links
    c, t, r, b = (n.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeTexNoise", "ShaderNodeMapRange", "ShaderNodeBump"))
    t.inputs["Scale"].default_value = 260
    b.inputs["Strength"].default_value = .18
    b.inputs["Distance"].default_value = .002
    l.new(c.outputs["Generated"], t.inputs["Vector"])
    l.new(t.outputs["Fac"], b.inputs["Height"])
    l.new(b.outputs["Normal"], n["Principled BSDF"].inputs["Normal"])
    n.remove(r)
    return m


def appliquer(o, type_, **options):
    m = o.modifiers.new(type_, type_)
    for k, v in options.items():
        setattr(m, k, v)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)


def anneaux(liste):
    """Tube fermé passant par des anneaux (centre, demi-axe u, demi-axe v)."""
    n, p, f = 32, [], []
    for c, u, v in liste:
        p += [c + u * math.cos(t * math.tau / n) + v * math.sin(t * math.tau / n) for t in range(n)]
    for i in range(len(liste) - 1):
        f += [[i * n + t, i * n + (t + 1) % n, (i + 1) * n + (t + 1) % n, (i + 1) * n + t] for t in range(n)]
    f += [list(range(n))[::-1], [(len(liste) - 1) * n + t for t in range(n)]]
    return p, f


def jebba(corps, armature):
    """Une robe droite et ample, coupée large : un tronc, deux manches, trois ouvertures."""
    o = {n: Vector(b["tete"]) for n, b in fiche["os"].items()}
    epaule, coude, poignet, cou = (o[n] for n in ("upperarm01.L", "lowerarm01.L", "wrist.L", "neck01"))
    tronc = [(.10, .315, .235, .01), (.45, .285, .215, .005), (.85, .250, .190, 0), (1.10, .235, .175, 0),
             (epaule.z - .09, .225, .160, .01), (epaule.z + .015, .195, .125, .015), (cou.z - .01, .115, .100, .01), (cou.z + .05, .085, .085, 0)]
    p, f = anneaux([(Vector((0, y + cou.y * .5, z)), Vector((a, 0, 0)), Vector((0, b, 0))) for z, a, b, y in tronc])
    for s in (1, -1):
        e, w = Vector((s * epaule.x, epaule.y, epaule.z)), Vector((s * poignet.x, poignet.y, poignet.z))
        c = Vector((s * coude.x, coude.y, coude.z))
        h, a = (c - e).normalized(), (w - c).normalized()  # la manche suit le bras, coude compris
        liste = []
        for lieu, d, ru, rv in ((e - h * .05, h, .075, .075), (e + h * .06, h, .095, .088), (c, (h + a).normalized(), .092, .088),
                                (w, a, .090, .084), (w + a * .09, a, .090, .084)):
            u = d.cross(Vector((0, 1, 0))).normalized()
            liste.append((lieu, u * ru, u.cross(d) * rv))
        q, g = anneaux(liste)
        f += [[i + len(p) for i in x] for x in (g if s > 0 else [h[::-1] for h in g])]
        p += q
    robe = maille("Jebba", p, f)
    appliquer(robe, "REMESH", mode="VOXEL", voxel_size=.0145)
    appliquer(robe, "SMOOTH", iterations=6, factor=.5)
    appliquer(robe, "SHRINKWRAP", target=corps, wrap_method="NEAREST_SURFACEPOINT", wrap_mode="OUTSIDE", offset=.009)
    b = bmesh.new()
    b.from_mesh(robe.data)
    # Coups de ciseaux nets, puis on retire ce qui dépasse.
    axe = (poignet - coude).normalized()
    bord = poignet + axe * .025
    for lieu, sens in ((Vector((0, 0, .125)), Vector((0, 0, 1))), (Vector((0, cou.y, cou.z + .006)), ENCOLURE),
                       (bord, axe), (Vector((-bord.x, bord.y, bord.z)), Vector((-axe.x, axe.y, axe.z)))):
        if sens.x:
            tout = [x for x in b.verts if x.co.x * sens.x > .3 * abs(sens.x) and x.co.z > .5]
            tout += list({e for v in tout for e in v.link_edges}) + list({f for v in tout for f in v.link_faces})
        else:
            tout = b.verts[:] + b.edges[:] + b.faces[:]
        bmesh.ops.bisect_plane(b, geom=tout, dist=.003, plane_co=lieu, plane_no=sens)
    ouvrir = []
    for x in b.faces:
        c = x.calc_center_median()
        manche = Vector((abs(c.x), c.y, c.z))
        if c.z < .125 or (c - Vector((0, cou.y, cou.z + .006))).dot(ENCOLURE) > 0 and c.z > 1.3 or c.z > .5 and abs(c.x) > .3 and (manche - bord).dot(axe) > 0:
            ouvrir.append(x)
    bmesh.ops.delete(b, geom=ouvrir, context="FACES")
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
    # Le fil de l'ourlet est régulier : pas de dents laissées par la coupe.
    for _ in range(25):
        lisse = {}
        for e in b.edges:
            if e.is_boundary:
                for u, v in ((e.verts[0], e.verts[1]), (e.verts[1], e.verts[0])):
                    lisse.setdefault(u, []).append(v.co.copy())
        for v, l in lisse.items():
            if len(l) == 2:
                v.co = v.co * .5 + (l[0] + l[1]) * .25
    b.to_mesh(robe.data)
    b.free()
    robe.data.polygons.foreach_set("use_smooth", [True] * len(robe.data.polygons))
    return robe


def coudre(robe, corps):
    """`corps` ici n'a pas de mains : elles passent devant la robe sans s'y accrocher, le poignet porte la manche."""
    corps.modifiers.new("Contact", "COLLISION")
    corps.collision.thickness_outer = .005
    corps.collision.cloth_friction = 12
    corps.collision.damping = .4
    m = robe.modifiers.new("Toile", "CLOTH")
    r = m.settings
    r.quality, r.mass, r.air_damping = 8, .42, 1.5
    r.tension_stiffness, r.compression_stiffness = 30, 12
    r.shear_stiffness, r.bending_stiffness = 8, 5
    r.tension_damping = r.compression_damping = 8
    r.bending_damping = .6
    m.collision_settings.distance_min = .005
    m.collision_settings.collision_quality = 4
    m.collision_settings.use_self_collision = True
    m.collision_settings.self_distance_min = .004
    m.point_cache.frame_start, m.point_cache.frame_end = 1, scene.frame_end
    d = robe.modifiers.new("Detente", "SMOOTH")
    d.iterations, d.factor = 8, .5
    s = robe.modifiers.new("Ourlet", "SOLIDIFY")
    s.thickness, s.offset = .004, 1
    robe.modifiers.new("Lisse", "SUBSURF").render_levels = 1


def echancrer(o):
    """Couper la babouche : bord bas au talon, puis le dessus des orteils ; le cou-de-pied reste nu."""
    pli, bas = cheville.y - .035, .046
    b = bmesh.new()
    b.from_mesh(o.data)
    for normale, devant in ((Vector((0, 0, 1)), False), (Vector((0, .62, 1)).normalized(), True)):
        v = [x for x in b.verts if (x.co.y < pli + .01) == devant]
        geo = v + list({e for x in v for e in x.link_edges}) + list({f for x in v for f in x.link_faces})
        bmesh.ops.bisect_plane(b, geom=geo, dist=.0008, plane_co=Vector((0, pli, bas)), plane_no=normale)
    trop = [f for f in b.faces if (c := f.calc_center_median()).z > bas + max(0, .62 * (pli - c.y))]
    bmesh.ops.delete(b, geom=trop, context="FACES")
    for _ in range(12):
        voisins = {}
        for e in b.edges:
            if e.is_boundary:
                for u, w in ((e.verts[0], e.verts[1]), (e.verts[1], e.verts[0])):
                    voisins.setdefault(u, []).append(w.co.copy())
        for u, l in voisins.items():
            if len(l) == 2:
                u.co = u.co * .5 + (l[0] + l[1]) * .25
    b.to_mesh(o.data)
    b.free()


def chausser(faces_pied, armature):
    """Babouches : le pied recouvert, sans orteils."""
    liste = []
    for c in "LR":
        signe = 1 if c == "L" else -1
        f = [x for x in faces_pied if all(signe * fiche["sommets"][i][0] > 0 for i in x)]
        garder = sorted({i for x in f for i in x})
        rang = {v: i for i, v in enumerate(garder)}
        o = maille("Babouche" + c, [fiche["sommets"][i] for i in garder], [[rang[i] for i in x] for x in f])
        echancrer(o)
        appliquer(o, "SOLIDIFY", thickness=.009, offset=1)
        appliquer(o, "REMESH", mode="VOXEL", voxel_size=.003)
        appliquer(o, "SMOOTH", iterations=22, factor=.5)
        appliquer(o, "DECIMATE", ratio=.2)
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        for v in o.data.vertices:
            v.co.z = max(v.co.z, .0)
        g = o.vertex_groups.new(name="foot." + c)
        g.add(range(len(o.data.vertices)), 1, "REPLACE")
        m = o.modifiers.new("Os", "ARMATURE")
        m.object = armature
        liste.append(o)
    return liste


armature = squelette()
corps = piece("Corps", fiche["faces"]["body"], armature)
corps.hide_render = True
P = fiche["sommets"]
cou, poignet, cheville = (Vector(fiche["os"][n]["tete"]) for n in ("neck01", "wrist.L", "foot.L"))
avant = {n: dict(l) for n, l in fiche["poids"].items()}
mains = {i for n, l in avant.items() if n.startswith(("wrist", "metacarpal", "finger")) for i, w in l.items() if w > .05}
doigts = {i for n, l in avant.items() if n.startswith(("metacarpal", "finger")) for i, w in l.items() if w > .3}
bras_bas = {i for n in ("lowerarm01.L", "lowerarm01.R", "lowerarm02.L", "lowerarm02.R") for i, w in avant[n].items() if w > .5}
visible, pieds = [], []
for f in fiche["faces"]["body"]:
    z = min(P[i][2] for i in f)
    if z > cou.z - .14 and max(abs(P[i][0]) for i in f) < .13 or any(i in mains or i in bras_bas for i in f):
        visible.append(f)
    elif max(P[i][2] for i in f) < .42:
        visible.append(f)  # jambes, chevilles et pieds : la robe ne descend pas jusqu'au sol
    if max(P[i][2] for i in f) < cheville.z + .03:
        pieds.append(f)
chair = piece("Chair", visible, armature)
chair.data.materials.append(matiere("Peau", (.39, .215, .135), .52, .12))
chair.modifiers.new("Lisse", "SUBSURF").render_levels = 1
for g in ("helper-l-eye", "helper-r-eye"):
    o = piece(g, fiche["faces"][g], armature)
    c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices)
    for k, (nom, couleur) in enumerate((("Blanc", (.62, .58, .53)), ("Iris", (.085, .038, .016)), ("Pupille", (.004, .003, .003)))):
        o.data.materials.append(matiere(nom, couleur, .15))
    bpy.context.view_layer.objects.active = o
    lisse = o.modifiers.new("Lisse", "SUBSURF")
    lisse.levels = 3
    o.modifiers.move(1, 0)
    bpy.ops.object.modifier_apply(modifier="Lisse")
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    bas = min(v.co.y for v in o.data.vertices)
    for x in o.data.polygons:
        x.material_index = 2 if x.center.y < bas + .00028 else int(x.center.y < bas + .0015)
haut = max(p[2] for p in P)
# Calotte de feutre, posée sur le crâne.
crane = [f for f in fiche["faces"]["body"] if max(P[i][2] + .30 * P[i][1] for i in f) > haut - .14]
calotte = piece("Calotte", crane, armature)
b = bmesh.new()
b.from_mesh(calotte.data)
lisiere = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], dist=.0005, plane_co=Vector((0, 0, haut - .112)), plane_no=Vector((0, .30, 1)), clear_inner=True)
b.to_mesh(calotte.data)
b.free()
m = calotte.modifiers.new("Feutre", "SOLIDIFY")
m.thickness, m.offset = .009, 1
calotte.modifiers.new("Lisse", "SUBSURF").render_levels = 2
calotte.data.materials.append(matiere("Feutre", (.25, .035, .03), .95))
cuir = matiere("Cuir", (.33, .17, .07), .6)
for o in [] if action.get("pieds_nus") else chausser(pieds, armature):
    o.data.materials.append(cuir)

if not TOILE:
    cache = [f for f in fiche["faces"]["body"] if f not in visible]
    habit = piece("Habit", cache, armature)
    m = habit.modifiers.new("Epais", "SOLIDIFY")
    m.thickness, m.offset = .014, 1
    habit.data.materials.append(matiere("Coton", (.20, .22, .24), .9))

scene.render.fps = 30
scene.frame_start = 1
robe = jebba(corps, armature) if TOILE else None
for b in armature.pose.bones:
    b.rotation_mode = "QUATERNION"
    b.keyframe_insert("rotation_quaternion", frame=1)
armature.pose.bones["root"].keyframe_insert("location", frame=1)
nombre, animes = mouvement.poser([(os.path.join(PRISES, f), d, a) for f, d, a in action["extraits"]], armature, CLIP,
                                contacts.TOUCHES.get(ACTION), ACTION == "sauter", action.get("ecart", 0), action.get("lisse", 3))
scene.frame_end = CLIP + nombre - 1
mouvement.poser_doigts(armature, POSE, action.get("mains", ("repos", "repos")))
# La première pose tient pendant que le tissu se pose.
scene.frame_set(CLIP)
for n in animes:
    armature.pose.bones[n].keyframe_insert("rotation_quaternion", frame=POSE)
armature.pose.bones["root"].keyframe_insert("location", frame=POSE)
print("IMAGES", nombre)
durs = objets.ajouter(action.get("objet"), armature, CLIP, scene.frame_end, matiere)
if robe:
    robe.data.materials.append(laine())
    appui = piece("Appui", [f for f in fiche["faces"]["body"] if not any(i in doigts for i in f)], armature)
    appui.hide_render = True
    coudre(robe, appui)
    for o in durs:
        o.modifiers.new("Contact", "COLLISION")
        o.collision.thickness_outer = .006
        o.collision.cloth_friction = 15
    with bpy.context.temp_override(scene=scene, active_object=robe, point_cache=robe.modifiers["Toile"].point_cache):
        bpy.ops.ptcache.bake(bake=True)
    print("TOILE", len(robe.data.vertices), "sommets")
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(SORTIE + ".blend"))
print("FINI", ACTION)
