"""Gros plans des vrais triangles exportés. Les couleurs de sommet sont
linéaires. Ombres Cycles, sans les textures ou le vent du jeu.
"""
from pathlib import Path
from math import radians
import json
import bpy
import numpy as np
from mathutils import Vector

dossier=Path(__file__).resolve().parents[2]/'.banc'
ville=json.loads((dossier/'tunis.json').read_text(encoding="utf-8"))
flux=(dossier/'tunis.bin').read_bytes()

def lire(f,n,dtype=np.float32):
    offset,taille=f
    return np.frombuffer(flux,dtype,taille//4,offset).reshape((-1,n))

def ajouter(p,t,c):
    mesh=bpy.data.meshes.new("Forme")
    mesh.from_pydata(p.tolist(),[],t.tolist())
    ob=bpy.data.objects.new(mesh.name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    a=mesh.color_attributes.new(name="teinte",type='FLOAT_COLOR',domain='POINT')
    a.data.foreach_set("color",np.column_stack((c,np.ones(len(p)))).astype(np.float32).ravel())
    mesh.materials.append(mat)
    return mesh

def piece(f,centre,instance=None):
    p=lire(f["pos"],3)
    if instance is not None:
        m=instance[:12].reshape((3,4))
        p=p@m[:,:3].T+m[:,3]
        uv=lire(f['uv'],2)
        c=lire(f['propre'],4)[:,:3]+uv[:,:1]*instance[12:15]+uv[:,1:]*instance[16:19]
    else:
        c=lire(f["cou"],4)[:,:3]**2*3
    mesh=ajouter(p+centre,lire(f["ind"],3,np.int32)[:,::-1],c)
    normales=lire(f["nor"],3)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
    mesh.normals_split_custom_set_from_vertices(normales.tolist())

def sol(x,z):
    carte=(dossier/'relief.bin').read_bytes()
    n=np.frombuffer(carte,np.int32,1)[0]
    pas,demi=np.frombuffer(carte,np.float32,2,4)
    h=np.frombuffer(carte,np.float32,n*n,12).reshape((n,n))
    cx,cz=int((x+demi)/pas),int((z+demi)/pas)
    p,t=[],[]
    for j in range(cz-5,cz+6):
        for i in range(cx-5,cx+6):
            k=len(p)
            p.append([i*pas-demi,h[j,i],j*pas-demi])
            if i<cx+5 and j<cz+5:
                t.extend([[k,k+11,k+1],[k+1,k+11,k+12]])
    ajouter(np.array(p),np.array(t),np.full((len(p),3),[.28,.19,.09]))

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.render.resolution_x=704
scene.render.resolution_y=440
scene.render.resolution_percentage=100
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.63,.69,.78,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.68
mat=bpy.data.materials.new('Terre')
mat.use_nodes=True
nodes=mat.node_tree.nodes
shader=nodes.get('Principled BSDF')
col=nodes.new("ShaderNodeVertexColor")
col.layer_name='teinte'
mat.node_tree.links.new(col.outputs[0],shader.inputs[0])
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object
sun.rotation_euler=Vector((.37,-.92,-.27)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3
sun.data.angle=.08
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.clip_start=.01

def photo(nom,cible,recul,angle):
    cam.location=Vector(cible)+Vector(recul)
    axe=Vector(recul).normalized()
    droite=Vector((0,1,0)).cross(axe).normalized()
    from mathutils import Matrix
    cam.rotation_euler=Matrix((droite,axe.cross(droite),axe)).transposed().to_euler()
    cam.data.angle=radians(angle)
    scene.render.filepath=str(dossier/(nom+'.png'))
    bpy.ops.render.render(write_still=True)

def vider():
    for o in list(scene.objects):
        if o.type=='MESH':
            bpy.data.objects.remove(o,do_unlink=True)

def modele(nom,offset,col):
    s=next(s for s in ville["series"] if s['nom']==nom)
    piece(s['forme'],offset,np.array([1,0,0,0,0,1,0,0,0,0,1,0,*col,0,.68,.21,.08,0]))
modele('jarre grande|0',[0,0,0],[.57,.27,.12])
modele('jarre grande|1',[.63,0,0],[.53,.39,.2])
modele('sac|1',[-.61,0,0],[.4,.31,.16])
photo("poteries",[0,.4,0],[.52,.47,1.56],68)
vider()
puits=[d for d in ville['decors'] if d['nom']=='le puits des jardiniers' and d['pres'] and d['genre']=='decor']
x,y,z=[puits[0][q] for q in 'xyz']
for d in puits:
    piece(d['f'],[x,y,z])
sol(x,z)
photo('puits',[x,y+.88,z],[1.19,.47,2.92],77)
vider()
cadres=json.loads((dossier.parent/'lieux/formes_tunis.json').read_text())
for m in ville['morceaux']:
    if m['genre']!='bati' or not m['pres']:
        continue
    f=m['pres']
    p=lire(f['pos'],3)+[m['x'],ville['sol'],m['z']]
    if all(np.linalg.norm(p-cible,axis=1).min()>4 for _,cible,_,_ in cadres):
        continue
    piece(f,[m['x'],ville['sol'],m['z']])
for q in ville['morceaux']:
    if q['genre']=='toile' and q['pres']:
        piece(q['pres'],[q['x'],ville['sol'],q['z']])
for nom,cible,recul,angle in cadres:
    photo(nom,cible,recul,angle)
