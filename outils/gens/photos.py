"""Photographier un homme d'atelier : blender -b fichier.blend -P photos.py -- sortie.jpg image azimut[:hauteur:distance] ..."""
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
sortie, image, vues = args[0], int(args[1]), args[2:]
if os.environ.get("DE"):
    vues_film, vues = vues[0], []
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 16
scene.render.resolution_x, scene.render.resolution_y = 480, 860
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
monde = bpy.data.worlds.new("Studio")
scene.world = monde
monde.use_nodes = True
monde.node_tree.nodes["Background"].inputs[0].default_value = (.62, .60, .57, 1)
monde.node_tree.nodes["Background"].inputs[1].default_value = .38
for nom, force, taille, lieu in (("Soleil", 120, 1.4, (-2.2, -3, 3.4)), ("Contre", 60, 2, (2.6, 2.2, 2.6))):
    l = bpy.data.lights.new(nom, "AREA")
    l.energy, l.size = force, taille
    o = bpy.data.objects.new(nom, l)
    o.location = lieu
    o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=30)
sol = bpy.data.materials.new("Sol")
sol.use_nodes = True
sol.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.42, .39, .35, 1)
bpy.context.object.data.materials.append(sol)
appareil = bpy.data.objects.new("Appareil", bpy.data.cameras.new("Appareil"))
appareil.data.lens = 70
scene.collection.objects.link(appareil)
scene.camera = appareil
scene.frame_set(image)
bassin = bpy.data.objects["Os"].pose.bones["root"].head.copy()
for k, v in enumerate(vues):
    az, h, d = ([float(x) for x in v.split(":")] + [.9, 4.6])[:3] if ":" in v else (float(v), .9, 4.6)
    a = math.radians(az)
    but = Vector((bassin.x, bassin.y, h))
    appareil.location = but + Vector((math.sin(a) * d, -math.cos(a) * d, .18 * d / 4.6))
    appareil.rotation_euler = (but - appareil.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.abspath(f"{sortie}-{k}.png")
    bpy.ops.render.render(write_still=True)
# Film : DE et A donnent les images à rendre, TOUR l'angle balayé. La caméra suit l'homme en douceur.
if os.environ.get("DE"):
    scene.render.resolution_x, scene.render.resolution_y = 540, 720
    scene.eevee.taa_render_samples = 8
    debut, fin = image, scene.frame_end
    nombre = fin - debut + 1
    az, h, d = ([float(x) for x in vues_film.split(":")])
    lieux = []
    for n in range(nombre):
        scene.frame_set(debut + n)
        lieux.append(bpy.data.objects["Os"].pose.bones["root"].head.copy())
    for n in range(int(os.environ["DE"]), min(int(os.environ["A"]), nombre)):
        scene.frame_set(debut + n)
        proches = lieux[max(0, n - 12):n + 13]
        c = sum(proches, Vector()) / len(proches)
        a = math.radians(az + float(os.environ.get("TOUR", 0)) * n / nombre)
        but = Vector((c.x, c.y, h))
        appareil.location = but + Vector((math.sin(a) * d, -math.cos(a) * d, .12 * d))
        appareil.rotation_euler = (but - appareil.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.abspath(f"{sortie}-{n:04d}.png")
        bpy.ops.render.render(write_still=True)
