"""Blender en arrière-plan. Une cage de cuivre, son anneau et les six verrines.
Les coordonnées exportées sont celles du maillage triangulé, en dixièmes de mm.
"""
from pathlib import Path
from math import sin, cos, pi
import bpy
import bmesh
import json
from mathutils import Vector

racine = Path(__file__).resolve().parents[4]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene = bpy.context.scene
verts, faces, tons = [], [], []
def sommet(p):
    verts.append(p)
    return len(verts)-1

def face(ids, ton):
    faces.append(ids)
    tons.append(ton)

def pont(a,b,ton):
    for i in range(len(a)):
        face([a[i-1],a[i],b[i],b[i-1]],ton)

def cercle(r,z,n=6):
    return [sommet((r*cos(2*pi*i/n),r*sin(2*pi*i/n),z)) for i in range(n)]

def tour(profil,n=6):
    a = None
    for r,z,t in profil:
        b = cercle(r,z,n)
        if a:
            pont(a,b,t)
        a=b

def fil(a,b,r,t,n=4):
    a,b=Vector(a),Vector(b)
    v=(b-a).normalized()
    x=v.orthogonal().normalized()
    y=v.cross(x)
    rayon=[r*(cos(i*2*pi/n)*x+sin(i*2*pi/n)*y) for i in range(n)]
    pont([sommet(a+u) for u in rayon],[sommet(b+u) for u in rayon],t)

tour([(2,-55,0),(26,-48,1),(33,-36,2),(86,-12,0),(98,-8,2),
      (98,0,1),(88,3,2),(88,23,0),(91,26,2),(85,28,1)])
tour([(85,209,0),(92,212,2),(92,218,1),(88,221,2),(88,245,0),
      (107,248,1),(109,255,2),(85,264,1),(63,301,0),(43,310,1),
      (42,328,0),(51,331,2),(51,337,1),(21,359,0),(10,371,2),(2,372,0)])
tour([(80,0,3),(81,115,3),(80,249,3)])
for i in range(6):
    a=i*pi/3
    x,y=cos(a),sin(a)
    fil((86*x,86*y,16),(86*x,86*y,230),6,1)
    # Losange ouvert serti au milieu des deux filets horizontaux.
    u=Vector((cos(a+pi/6),sin(a+pi/6),0))
    def pt(d,z):
        return u*75+Vector((-u.y*d,u.x*d,z))
    for s in (-1,1):
        fil(pt(0,23),pt(s*40,116),3,2)
        fil(pt(s*40,116),pt(0,216),3,1)
fil((0,0,354),(0,0,384),10,1,6)
# Anneau vertical, fil de bronze passé dans le bouton du chapeau.
for i in range(15):
    a=i*pi/7
    p=Vector((sin(a)*48,0,426+cos(a)*48))
    b=[sommet(p+6*Vector((sin(a)*cos(j*pi/2),sin(j*pi/2),cos(a)*cos(j*pi/2)))) for j in range(4)]
    if i:
        pont(b,prev,2)
    prev=b

mesh=bpy.data.meshes.new("Lanterne")
mesh.from_pydata([Vector(p)*.001 for p in verts],[],faces)
obj=bpy.data.objects.new(mesh.name,mesh)
scene.collection.objects.link(obj)
for i,c in enumerate([(.135,.064,.03),(.32,.147,.05),(.58,.34,.134),(.49,.31,.156)]):
    mat=bpy.data.materials.new(str(i))
    mat.diffuse_color=(*c,1)
    mat.metallic=.6 if i<3 else .05
    mat.roughness=.37 if i<3 else .22
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*c,1)
    shader.inputs['Metallic'].default_value=mat.metallic
    shader.inputs['Roughness'].default_value=mat.roughness
    mesh.materials.append(mat)
for f,t in zip(mesh.polygons,tons):
    f.material_index=t
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00005)
bmesh.ops.triangulate(bm,faces=bm.faces[:])
bm.to_mesh(mesh)
bm.free()
data=[[round(v.co.x*10000),round(v.co.z*10000),round(-v.co.y*10000)] for v in mesh.vertices]
tris=[[p.material_index,*p.vertices] for p in mesh.polygons]
def tableau(n,a):
    return 'export const '+n+' = [\n'+',\n'.join(','.join(json.dumps(t,separators=(',',':')) for t in a[i:i+8]) for i in range(0,len(a),8))+'\n];\n'
(racine/'src/monde/batiments/cuivre.js').write_text('// Produit par lanterne.py dans Blender.\n'+tableau('points',data)+tableau('faces',tris),encoding='utf8')
print(len(data),len(tris))
bpy.ops.object.camera_add(location=(.58,-.93,.36))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,.207))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=.63
for p,force in [((.65,-.4,1),20),((-.5,.2,.6),14)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object
    l.data.energy=force
    l.data.size=.55
    l.rotation_euler=(Vector((0,0,.25))-l.location).to_track_quat('-Z','Y').to_euler()
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.5,.56,1)
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.render.resolution_x=456
scene.render.resolution_y=552
scene.render.resolution_percentage=100
scene.render.filepath=str(racine/'jeu/ville/.banc/lanterne.png')
scene.render.use_stamp=False
bpy.ops.render.render(write_still=True)
