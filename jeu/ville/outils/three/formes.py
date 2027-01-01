"""Gros plans des vrais triangles exportés. Les couleurs de sommet sont
linéaires. Ombres Cycles, tissage de l'atlas en mètres. Les autres
textures ne sont pas simulées. Les drapeaux sont figés en plein vent.
"""
from pathlib import Path
from math import radians
import json
import bpy
import numpy as np
from mathutils import Vector

dossier=Path(__file__).resolve().parents[2]/'.banc'
import os
prefixe="coques0_" if os.environ.get('ETAPE')=='avant' else ''
ville=json.loads((dossier/(prefixe+'tunis.json')).read_text(encoding="utf-8"))
flux=(dossier/(prefixe+'tunis.bin')).read_bytes()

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

def piece(f,centre,instance=None,liaison=None):
    p=lire(f["pos"],3).copy()
    normales=lire(f["nor"],3).copy()
    if liaison:
        for i,x,y,z,angle in np.array(liaison.get('modifs',[])).reshape((-1,5)):
            if i>=len(p):
                continue
            p[int(i)]=[x,y,z]
            a,b=normales[int(i),[0,2]]
            normales[int(i),[0,2]]=[a*np.cos(angle)+b*np.sin(angle),b*np.cos(angle)-a*np.sin(angle)]
    if instance is None and 'uv' in f and 'extra' not in f:
        # Même déformation que toile.gdshader à plein souffle.
        u=np.clip(-1.-lire(f['uv'],2)[:,0],0.,1.)
        y=p[:,1].copy()+centre[1]
        onde=u*9.6-3.1*1.72+y*1.6
        p[:,2]+=u*.287*(np.sin(onde)+.22*np.sin(2*onde+y))
        p[:,1]+=u*.055*np.sin(onde-.86)
        p[:,0]-=.07*u*(1.-np.cos(onde))
        lx=1.-.035*(1.-np.cos(onde)+9.6*u*np.sin(onde))
        ly=-.112*u*np.sin(onde)
        hx=.0275*(np.sin(onde-.86)+9.6*u*np.cos(onde-.86))
        hy=1.+.088*u*np.cos(onde-.86)
        pente=np.cos(onde)+.44*np.cos(2.*onde+y)
        zx=.1435*(np.sin(onde)+.22*np.sin(2.*onde+y)+9.6*u*pente)
        zy=.287*u*(1.6*pente+.22*np.cos(2.*onde+y))
        a,b=normales[:,0]-normales[:,2]*zx,normales[:,1]-normales[:,2]*zy
        normales=np.column_stack((hy*a-hx*b,lx*b-ly*a,(lx*hy-ly*hx)*normales[:,2]))
        normales/=np.maximum(1e-6,np.linalg.norm(normales,axis=1)[:,None])
    if instance is not None:
        m=instance[:12].reshape((3,4))
        p=p@m[:,:3].T+m[:,3]
        uv=lire(f['uv'],2)
        c=lire(f['propre'],4)[:,:3]+uv[:,:1]*instance[12:15]+uv[:,1:]*instance[16:19]
    else:
        c=lire(f["cou"],4)[:,:3]**2*3
    mesh=ajouter(p+centre,lire(f["ind"],3,np.int32)[:,::-1],c)
    if 'extra' not in f:
        if instance is None:
            couleur=np.round(lire(f['cou'],4)*255)/255
            code=lire(f['uv'],2)[:,1] if 'uv' in f else couleur[:,3]*255
            echelle=(1.,1.)
        else:
            couleur=lire(f['propre'],4)
            code=couleur[:,3]
            echelle=tuple(np.linalg.norm(m[:,j]) for j in (0,2))
        for tag in np.unique(np.round(code[(code>=32)&(code<128)])):
            for motif in np.unique(np.round(255*couleur[np.abs(code-tag)<.01,2])):
                ids=(np.abs(code-tag)<.01)&(np.abs(couleur[:,2]*255-motif)<.01)
                tisser(mesh,ids,couleur[:,:2],int(motif),int(tag),echelle)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
    mesh.normals_split_custom_set_from_vertices(normales.tolist())

atlas=bpy.data.images.load(str(dossier.parents[1]/'ambiance/kilim.png'))
pixels=np.array(atlas.pixels[:],np.float32).reshape((512,2048,4))[::-1]
tissus={}
def tisser(mesh,ids,uv,motif,long,echelle):
    cle=(motif,long,echelle)
    if cle not in tissus:
        l,h=(motif%64)*echelle[0]/10,(long-32)*echelle[1]/10
        w,d=round(l*500),round(h*500)
        k=motif//64
        y,x=np.mgrid[0:d,0:w].astype(np.float32)
        x=(x+.5)/500-l*.5
        y=(y+.5)/500-h*.5
        a,b=l*.5-abs(x),h*.5-abs(y)
        rive=np.minimum(a,b)
        bande=min(.145,min(l,h)*.122)
        ix=np.where(rive<bande,3+np.mod(np.where(a<b,y,x)*1.25,1),k+np.mod(x*1.25,1))
        iy=np.where(rive<bande,(k+np.clip(rive/bande,.01,.99))/3,np.mod(y*1.25,1))
        image=bpy.data.images.new("Laine",w,d,float_buffer=True)
        image.pixels.foreach_set(pixels[(iy*512).astype(int)%512,(ix*512).astype(int)%2048].ravel())
        image.update()
        laine=bpy.data.materials.new('Tapis')
        laine.use_nodes=True
        tex=laine.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=image
        sh=laine.node_tree.nodes.get('Principled BSDF')
        laine.node_tree.links.new(tex.outputs[0],sh.inputs[0])
        sh.inputs['Roughness'].default_value=.91
        tissus[cle]=laine
    mesh.materials.append(tissus[cle])
    layer=mesh.uv_layers.active or mesh.uv_layers.new()
    for face in mesh.polygons:
        if ids[face.vertices[0]]:
            face.material_index=len(mesh.materials)-1
            for i in face.loop_indices:
                layer.data[i].uv=uv[mesh.loops[i].vertex_index]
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
    import sys
    if '--' in sys.argv and nom not in sys.argv[sys.argv.index('--')+1:]:
        return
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
if __name__ == '__main__':
    # Même planche que dans la ville. Garder les dimensions et les couleurs
    # de la première instance de chaque variante, alignées sur le banc.
    for variante in range(3):
        lot=next((s for s in ville["series"] if not s['loin'] and s['nom']==f'tapis long|{variante}'),None)
        if lot is None:
            continue
        instance=lire(lot['lots'][0]['places'],20)[0].copy()
        m=instance[:12].reshape((3,4))
        m[:,:3]=np.diag(np.linalg.norm(m[:,:3],axis=0))
        m[:,3]=0.
        piece(lot['forme'],[(variante-1)*1.69,0,0],instance)
    ajouter(np.array([[-5,.01,-4],[5,.01,-4],[5,.01,4],[-5,.01,4]]),
            np.array([[0,2,1],[0,3,2]]),np.full((4,3),[.55,.38,.23]))
    scene.render.resolution_percentage=200
    photo("variantes",[0,.012,0],[.12,5.25,2.1],55)
    scene.render.resolution_percentage=100
    vider()
    # Contrôle de la silhouette de la toison au repos. Export facultatif
    # de fabriquer(0)[0] depuis terre/outils/estive.mjs.
    if (dossier/'mouton.json').exists():
        mouton=json.loads((dossier/'mouton.json').read_text())
        sommets=np.array(mouton["sommets"])
        corps=sommets[:,:3].copy()
        def doux(a,b,z):
            k=np.clip((z-a)/(b-a),0,1)
            return k*k*(3-2*k)
        def grains(z):
            u=(z*.1031)%1
            u*=u+33.33
            return (u*(u+u))%1
        def touche(p):
            xyz=p%1
            i=np.floor(p)@[1,57,113]
            x,y,z=(xyz*xyz*(3.-2.*xyz)).T
            return sum(grains(i+j+57*k+113*l)*(x if j else 1-x)*(y if k else 1-y)*(z if l else 1-z)
                       for j in [0,1] for k in [0,1] for l in [0,1])
        a,b=sommets[:,-4:-2].T
        cou,tete,patte,queue=(a%256)/255,(a//256)/255,(b%256)/255,(b//256)/255
        laine=(1-tete)*(1-queue)*doux(.21,.36,corps[:,1])*(sommets[:,18]!=6)
        raccord=4*np.maximum(cou*(1-cou),patte*(1-patte))
        masse=touche(corps*[19,15,20]+[3.,1.,0.])
        epaisseur=laine*(.016*doux(.22,.82,masse)-.003+.009*raccord)
        corps+=sommets[:,3:6]*epaisseur[:,None]
        corps[:,1]-=laine*(.005+.009*masse)*(1.-sommets[:,4]**2)
        faces=np.array(mouton['faces']).reshape((-1,3))[:,::-1]
        peau=ajouter(corps,faces,sommets[:,6:9])
        peau.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
        photo('brebis',[0,.52,.07],[-2.15,.21,0],58)
        vider()
    modele('jarre grande|0',[0,0,0],[.57,.27,.12])
    modele('jarre grande|1',[.63,0,0],[.53,.39,.2])
    # Modeler un tour et son plateau pour lire les contacts et les anses en ombre.
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1.44,depth=.09,location=(0,-.045,0),rotation=(radians(90),0,0))
    plateau=bpy.context.object
    biseau=plateau.modifiers.new('Chant du tour','BEVEL')
    biseau.width=.012
    biseau.segments=4
    photo("poteries",[0,.4,0],[.52,.47,1.56],68)
    vider()
    puits=[d for d in ville['decors'] if d['nom']=='le puits des jardiniers' and d['pres'] and d['genre']=='decor']
    x,y,z=[puits[0][q] for q in 'xyz']
    for d in puits:
        piece(d['f'],[x,y,z])
    sol(x,z)
    photo('puits',[x,y+.88,z],[1.19,.47,2.92],77)
    vider()
    linge=next(d for d in ville['decors'] if d['nom']=='le linge des voisines' and d['pres'])
    piece(linge['f'],[0,0,0])
    p=lire(linge['f']['pos'],3)
    c=(p.max(axis=0)+p.min(axis=0))/2
    photo('lessive',c,[.95,.16,3.8] if np.ptp(p[:,0])>np.ptp(p[:,2]) else [3.8,.16,.95],66)
    vider()
    cadres=json.loads((dossier.parent/'lieux/formes_tunis.json').read_text())
    liaisons=json.loads((dossier/'liaisons.json').read_text())['changements']
    for indice,m in enumerate(ville['morceaux'],1):
        if m['genre']!='bati' or not m['pres']:
            continue
        f=m['pres']
        p=lire(f['pos'],3)+[m['x'],ville['sol'],m['z']]
        if all(np.linalg.norm(p-cible,axis=1).min()>4 for _,cible,_,_ in cadres):
            continue
        liaison=liaisons.get('Quartiers/pres_'+str(indice),{}).get('0',{})
        piece(f,[m['x'],ville['sol'],m['z']],liaison=liaison)
    for q in ville['morceaux']:
        if q['genre']=='toile' and q['pres']:
            piece(q['pres'],[q['x'],ville['sol'],q['z']])
    for nom,cible,recul,angle in cadres:
        if nom in ("tapis","tapis_8m","fanion","coussin","marches","pilier"):
            photo(nom,cible,recul,angle)
