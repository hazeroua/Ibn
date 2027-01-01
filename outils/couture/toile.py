"""Patrons en mètres, assemblage point contre point, détente dynamique sur la forme.
Repère de coupe droit, Y vertical, Z vers l'observateur. Rien à exporter du mannequin.
"""
import numpy as np
import sys
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from time import perf_counter

def unite(p):
    return p / np.maximum(np.linalg.norm(p,axis=-1,keepdims=True),1e-10)

def doux(v):
    x=np.clip(v,0,1)
    return x*x*(3-2*x)

def ligne(cles,t):
    return np.stack([np.interp(t,cles[0],x) for x in cles[1:]],axis=-1)

def normales(p,f):
    a,b,c=p[f].transpose(1,0,2)
    n=np.cross(b-a,c-a)
    s=np.zeros_like(p)
    for k in range(3):
        np.add.at(s,f[:,k],n)
    return unite(s)

def obstacle(p,f):
    return BVHTree.FromPolygons(p.tolist(),f.tolist(),all_triangles=True)

class Forme:
    def __init__(self,d):
        self.fiche=d['fiche']
        self.femme=self.fiche['patron']=='robe'
        self.repos=np.array(d['repos'])
        self.noms=d['noms']
        self.os=np.array(d['os'])
        self.poids=np.array(d['poids'])
        self.origine=np.array(d['p'])
        self.f=np.array(d['f'])
        self.ep=self.repos[9]
        self.rot=np.repeat(np.eye(3)[None],len(self.noms),axis=0)
        self.dec=np.zeros_like(self.repos)
        for i,s in [(9,-1),(33,1)]:
            # L'écart entre épaule et poignet au repos contribue déjà à l'ouverture.
            angle=s*np.deg2rad(15)
            a,b=np.cos(angle),np.sin(angle)
            r=np.array([[a,-b,0],[b,a,0],[0,0,1]])
            self.rot[i:i+19]=r
            self.dec[i:i+19]=self.repos[i]-r@self.repos[i]
        self.p=self.ouvrir(self.origine,self.os,self.poids)
        self.bvh=obstacle(self.p,self.f)
        self.proches=KDTree(len(self.p))
        for i,v in enumerate(self.p):
            self.proches.insert(v,i)
        self.proches.balance()
        self.membre=np.sum(np.where(((self.os>=9)&(self.os<28))|((self.os>=33)&(self.os<52)),self.poids,0),axis=1)
        self.taille=self.fiche.get('taille',1.001 if self.femme else .986)

    def ouvrir(self,p,os,w):
        return np.sum((np.einsum('nkij,nj->nki',self.rot[os],p)+self.dec[os])*w[:,:,None],axis=1)

    def ceinture(self,u):
        # Contour réel du tronc coupé par le plan du cordon, interpolé selon l'arc.
        p=self.p
        a=self.f.ravel()
        b=np.roll(self.f,-1,axis=1).ravel()
        ok=(p[a,1]<self.taille)&(p[b,1]>=self.taille)&(self.membre[a]<.5)
        v,w=p[a[ok]],p[b[ok]]
        q=v+(w-v)*((self.taille-v[:,1])/(w[:,1]-v[:,1]))[:,None]
        o=(q.min(0)+q.max(0))*.5
        t=np.arctan2(q[:,0],q[:,2]-o[2])
        q=q[np.argsort(t)]
        q+=.011*unite(q-o)
        q=np.vstack((q[-1],q))
        s=np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))
        s=np.r_[0,s/s[-1]]
        return ligne([s,*q.T],(u+.5)%1)

class Toile:
    def __init__(self):
        self.p=[]
        self.f=[]
        self.liens=[]
        self.coutures=[]
        self.pieces={}
        self.fixes={}
        self.ourlets=[]
        self.plis=[]

    def piece(self,nom,patron,pose,inverse=False):
        # Le patron 2D fournit toutes les longueurs au repos, diagonales comprises.
        m,n=pose.shape[:2]
        i=len(self.p)
        g=np.arange(i,i+m*n).reshape(m,n)
        self.pieces[nom]=g
        self.p.extend(pose.reshape(-1,3))
        for dy,dx,k in [(0,1,1),(1,0,1),(1,1,.48),(1,-1,.48),(2,0,.074),(0,2,.074)]:
            s=np.s_[:m-dy,max(0,-dx):n-max(0,dx)]
            t=np.s_[dy:,max(0,dx):n-max(0,-dx)]
            d=np.linalg.norm(patron[s]-patron[t],axis=2)
            self.liens.append((g[s].flatten(),g[t].flatten(),d.flatten(),k))
        a,b,c,d=[v.flatten() for v in (g[:-1,:-1],g[:-1,1:],g[1:,:-1],g[1:,1:],)]
        for t in (np.stack((a,c,b),1),np.stack((c,d,b),1)):
            self.f.extend(t[:,::-1] if inverse else t)
        return g

    def coudre(self,a,b):
        assert len(a)==len(b)
        self.coutures.extend(zip(a,b))

    def epingler(self,g,q,k=1.):
        for i,v in zip(np.ravel(g),np.reshape(q,(-1,3))):
            self.fixes[i]=(v,k)

    def unir(self):
        # Soudure des deux lèvres à la ligne de piqûre. Les UV restent séparés.
        j=np.arange(len(self.p))
        for a,b in self.coutures:
            while a!=j[a]: a=j[a]
            while b!=j[b]: b=j[b]
            j[b]=a
        while np.any(j!=j[j]): j=j[j]
        self.carte=np.unique(j,return_inverse=True)[1]
        self.f=np.array(self.f)
        n=self.carte.max()+1
        self.tot=np.bincount(self.carte)
        self.p=np.array(self.p)
        self.q=self.reunir(self.p)
        self.tri=self.carte[self.f]
        self.a,self.b,self.l,self.k=[np.concatenate(v) for v in zip(*[(self.carte[a],self.carte[b],l,np.full_like(l,k)) for a,b,l,k in self.liens])]
        self.voisins=np.bincount(np.r_[self.a,self.b],np.r_[self.k,self.k],minlength=n)
        self.piquet=self.carte[list(self.fixes)]
        self.but=np.array([v[0] for v in self.fixes.values()])
        self.force=np.array([v[1] for v in self.fixes.values()])[:,None]
        self.depart=self.q[self.piquet].copy()
        self.n=n

    def reunir(self,x):
        return np.stack([np.bincount(self.carte,v)/self.tot for v in x.T],axis=1)

    def detendre(self,corps,epaisseur=.006,masse=.37,pas=126,sol=0,appui=None,libre=None,maintien=None):
        # Dynamique à contraintes projetées. Poids surfacique en kg/m², pas fixe.
        # Deux fibres de chaîne/trame, biais plus doux et résistance à la flexion.
        debut=perf_counter()
        q=self.q
        vitesse=np.zeros_like(q)
        a,b=self.a,self.b
        lot='--serie' in sys.argv
        if lot: pas=round(pas*.78)
        dt=1/(170 if lot else 195)
        facteur=(1.68 if libre is None else .97)/np.maximum(self.voisins,1)
        ra=facteur[a]*self.k
        rb=facteur[b]*self.k
        if libre is None: libre=np.ones(len(q))
        actifs=np.flatnonzero(libre>0)
        depart=q.copy()
        inv=libre[:,None]
        # Ne réévaluer les plans de contact que si le point s'en éloigne.
        origine=q.copy()+1
        n=np.zeros_like(q)
        cible=np.zeros(len(q))
        frottement=np.zeros_like(inv)
        for image in range(pas):
            ancien=q.copy()
            vitesse[:,1]-=9.81*dt
            vitesse*=np.exp(-dt*(3.8/masse+44*doux(image/pas*3-2)))
            q+=vitesse*dt*inv
            if len(self.piquet):
                but=self.depart+(self.but-self.depart)*doux(image/(pas*.38))
            if image%3==0:
                maj=actifs[np.sum((q[actifs]-origine[actifs])**2,axis=1)>.000022]
                for i in maj:
                    if hasattr(self,'arriere') and self.arriere[i]:
                        x,y,z=q[i]
                        v,normal,_,dist=corps.ray_cast((x,y,-.8),(0,0,1),.85)
                        n[i]=[0,0,-1]
                        cible[i]=(-v.z if v else -.01)+epaisseur
                        if hasattr(self,'ceint'):
                            cible[i]=max(cible[i],.145-.36*abs(x)) if abs(y-self.ceint)<.062 else cible[i]
                        continue
                    v,normal,_,dist=corps.find_nearest(q[i])
                    if hasattr(self,'arriere') and dist>.035:
                        n[i]=0
                        cible[i]=0
                        continue
                    if v is None: continue
                    if hasattr(self,'limite') and (dist>self.limite or normal.y<-.65 and q[i,1]<.04):
                        n[i]=0
                        cible[i]=0
                        continue
                    n[i]=normal
                    cible[i]=v.dot(normal)+epaisseur
                origine[maj]=q[maj]
            for iteration in range(6 if lot else 8):
                d=q[b]-q[a]
                r=np.sqrt(np.einsum('ij,ij->i',d,d))
                d*=np.clip(1-self.l/np.maximum(r,.000001),-2,1)[:,None]
                for axe in range(3):
                    q[:,axe]+=libre*(np.bincount(a,d[:,axe]*ra,minlength=len(q))-np.bincount(b,d[:,axe]*rb,minlength=len(q)))
                if len(self.piquet):
                    q[self.piquet]+=(but-q[self.piquet])*self.force
                if maintien is not None:
                    q+=(depart-q)*maintien
                profondeur=np.maximum(cible-np.einsum('ij,ij->i',q,n),0)[:,None]
                q+=inv*n*profondeur
                q[:,1]=np.maximum(q[:,1],sol)
                if appui is not None: appui(q)
                if hasattr(self,'droit'):
                    a0,b0,l0=self.droit
                    rel=q[b0]-q[a0]
                    allonge=np.sqrt(np.einsum('ij,ij->i',rel,rel))
                    q[b0]-=rel*np.maximum(0,1-l0/(allonge+1e-8))[:,None]
            if not np.isfinite(q).all() or np.max(np.abs(q))>2.3:
                raise ValueError("Échec du contact sur la forme")
            vitesse=np.clip((q-ancien)/dt,-1.7,1.7)
            vitesse[profondeur[:,0]>0]*=.69
        self.p=q[self.carte]
        self.no=normales(q,self.tri)[self.carte]
        print('Détente',len(q),'points',round(perf_counter()-debut,2),'s, écart final moyen',
              round(1000*np.mean(np.linalg.norm(q-ancien,axis=1)),2),'mm',flush=True)

def lisser(t,nombre,force=.24):
    a=t.tri.ravel()
    b=np.roll(t.tri,1,1).ravel()
    voisins=np.bincount(a,minlength=t.n)
    for _ in range(nombre):
        v=np.zeros_like(t.q)
        np.add.at(v,a,t.q[b])
        t.q+=force*(v/np.maximum(voisins[:,None],1)-t.q)
    t.p=t.q[t.carte]
    t.no=normales(t.q,t.tri)[t.carte]
