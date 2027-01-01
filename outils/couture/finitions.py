"""Rubans rapportés, nœud de la ceinture et ourlets retournés."""
import numpy as np
from toile import unite, normales, ligne, doux, obstacle
from revue import teinte

class Galons:
    def __init__(self):
        self.p=[]
        self.f=[]
        self.couleur=[]
        self.support=[]
        self.groupes=[]

    def ajouter(self,p,c,nom,fermer=False):
        a,b=p.shape[:2]
        milieu=len(self.p)
        self.p.extend(p.reshape(-1,3))
        self.couleur.extend(np.broadcast_to(np.array(c),p.shape).reshape(-1,3))
        g=np.arange(milieu,milieu+a*b).reshape(a,b)
        self.groupes.append((nom,g))
        if fermer: g=np.vstack((g,g[0]))
        for r,s in zip(g,g[1:]):
            for x,y,z,w in zip(r,r[1:],s,s[1:]):
                self.f.extend([(x,y,z),(y,w,z)])

    def relief(self,ligne,n,largeur,c,nom,fermer=False):
        tangente=unite(np.gradient(ligne,axis=0))
        lat=unite(np.cross(tangente,n))
        q=ligne[:,None]+largeur*lat[:,None]*np.linspace(-1,1,3)[None,:,None]
        q[:,1]+=n*largeur*.4
        self.ajouter(q,c,nom,fermer)

    def finir(self):
        self.p=np.array(self.p)
        self.couleur=np.array(self.couleur)
        self.f=np.array(self.f)
        self.no=normales(self.p,self.f)
        return self

def garnir(h,t):
    b=Galons()
    fil=teinte(h.fiche['fil'])
    riche=h.fiche.get('galon',False)
    style=h.fiche.get('lien','etoffe')
    corde=style=='corde'
    cuir=style=='cuir'
    brun=teinte(h.fiche['teinte_lien'])
    chaussant(b,h)
    u=np.linspace(-.5,.5,48,endpoint=False)
    centre=h.ceinture(u)
    normale=unite(np.cross(np.tile([0,1,0],(len(u),1)),np.roll(centre,-1,0)-np.roll(centre,1,0)))
    normale*=-1
    milieu=centre+normale*.009
    milieu[:,1]+=.008*np.sin(2*np.pi*u)-.007*np.cos(2*np.pi*u)
    v=np.array([-.026,-.022,-.011,.001,.008,.017,.024])
    q=milieu[:,None]+v[None,:,None]*np.array([0,1,0])
    q+=normale[:,None,:]*np.array([.008,.013,.009,.014,.009,.012,.008])[None,:,None]
    q[:,:,1]+=.0036*np.sin(4*np.pi*u[:,None]+v*88)+.004*np.cos(u[:,None]*11)
    if cuir or corde:
        diametre=.012 if corde else .018
        q=milieu[:,None]+(q-milieu[:,None])*[.94,diametre/.026,.94]
        q[:,:,1]+=.004*np.sin(3*np.pi*u[:,None])
        if corde:
            # Deux tours de chanvre et un nœud sur le côté.
            q+=normale[:,None,:]*.003*np.cos(2*np.pi*u[:,None,None]*11+v[None,:,None]*136)
    limite=len(b.p),len(b.f),len(b.groupes)
    tons=[.48,1.35,.87,1.31,.62,1,.6]
    if corde: tons=[.48,1.4,1.14,.42,1.25,1.43,.57]
    if cuir: tons=[.43,1.21,.94,.97,.94,1.2,.43]
    b.ajouter(q,brun*np.array(tons)[:,None],'ceinture',True)
    noeud=milieu[21 if corde else 25 if cuir else 27]+[0,-.002,.028]
    # Deux brins passés dans la boucle, de longueurs différentes.
    devant=obstacle(t.q,t.tri)
    for sens,lon in ([] if cuir else [(1,.179),(-1,.114)] if corde else [(1,.247),(-1,.154)]):
        u=np.linspace(0,1,12)
        profil=ligne([[0,.13,.33,.62,.85,1],[0,.014,.026,.043,.048,.045],
                       [.009,-.006,-.051,-lon*.57,-lon*.82,-lon],[.012,.026,.031,.023,.014,.012]],u)
        profil[:,0]*=sens
        v=np.linspace(-1,1,4)
        brin=noeud+profil[:,None]+v[None,:,None]*[.015,-.004,-.005]
        if corde:
            brin=noeud+profil[:,None]+v[None,:,None]*[.006,-.002,-.002]
            brin[:,:,0]+=.004*np.sin(27*u[:,None])
        brin[:,:,2]+=(.002 if corde else .005)*np.sin(7*u[:,None]+4*v)
        for i in range(2,len(brin)):
            avance=0.
            for x,y,z in brin[i]:
                v,_,_,_=devant.ray_cast((x,y,.42),(0,0,-1),.408)
                if v: avance=max(avance,v.z+.016-z)
            brin[i,:,2]+=avance+.003*doux(i/7)
        c=np.tile(brun,(12,4,1))
        c[:,0]*=1.6
        c[-2]*=.74 if corde else .91
        b.ajouter(brin,c,'brin')
    a=np.linspace(0,2*np.pi,13)
    v=np.array([-.024,-.014,0,.016,.024])
    r=np.array([.016,.028,.021,.027,.014])
    sph=np.stack([r*np.cos(a[:,None]),v+.009*np.cos(a[:,None]),.8*r*np.sin(a[:,None])],2)
    if cuir:
        a=np.linspace(0,np.pi*2,13)[:,None]
        r=np.array([.019,.022,.026,.028])
        boucle=np.stack((np.cos(a)*r,np.sin(a)*r*.876,.002*np.cos(a)+[0,.004,.004,0]),2)
        b.ajouter(noeud+boucle,teinte('966333'),'noeud')
    else:
        b.ajouter(noeud+sph*(.79 if corde else 1.),brun*1.23,'noeud')
    if h.fiche['port'] in ('cuir','tablier'):
        i,j,k=limite
        b.p=b.p[:i+q.shape[0]*q.shape[1]]
        b.couleur=b.couleur[:len(b.p)]
        b.f=b.f[:j+2*q.shape[0]*(q.shape[1]-1)]
        b.groupes=b.groupes[:k+1]
    if not h.fiche.get('ceint',True):
        i,j,k=limite
        b.p=b.p[:i]
        b.couleur=b.couleur[:i]
        b.f=b.f[:j]
        b.groupes=b.groupes[:k]
    brun=teinte(h.fiche['bande']) if riche else teinte(h.fiche['laine'])*.67
    if not riche: fil=brun*.89
    # Encolure relevée. Le col vient recouvrir le raccord au portrait.
    av,ar=t.pieces['devant'],t.pieces['dos']
    g=np.r_[av[0,12:24],ar[0,24:12:-1]]
    centre=t.p[g].copy()
    haut=centre.copy()
    haut[:,0]*=.795
    haut[:,1]=1.491
    haut[:,2]=-.008+(haut[:,2]+.008)*.83
    col=np.stack([centre+t.no[g]*.004,centre+t.no[g]*.01,haut* .9+centre*.1,haut,haut-[0,.002,0]-t.no[g]*.005],1)
    b.ajouter(col,np.array([brun*.7,brun,brun,fil,brun*.4]),'col',True)
    if h.fiche['port']=='cavalier':
        besace(b,h,devant)
    if h.fiche['port']=='cuir':
        # Les bretelles de cuir passent sur les épaules et rejoignent le dos.
        for s in (-1,1):
            guide=ligne([[0,.18,.32,.49,.63,.88,1],[.093,.101,.114,.134,.138,.101,.093],
                         [1.317,1.407,1.469,1.507,1.426,1.167,.986],[.155,.109,.063,-.018,-.077,-.137,-.132]],np.linspace(0,1,29))
            guide[:,0]*=s
            for i,(x,y,z) in enumerate(guide):
                cote=1 if z>0 else -1
                appui,_,_,_=devant.ray_cast((x,y,cote*.38),(0,0,-cote),.38)
                if appui: guide[i,2]=appui.z+cote*.028
                if y>1.449:
                    sommet,_,_,_=devant.ray_cast((x,1.56,guide[i,2]),(0,-1,0),.198)
                    if sommet: guide[i,1]=max(sommet.y+.027,y)
            guide[0,2]=max(guide[0,2],.171)
            for _ in range(2):
                guide[1:-1]=.58*guide[1:-1]+.21*(guide[2:]+guide[:-2])
            guide[6:16,1]+=.008
            laniere=guide[:,None]+np.linspace(-1,1,3)[None,:,None]*[.014,.001,0]
            b.ajouter(laniere,teinte(h.fiche['dessus']),'bretelle')
    if h.femme or h.fiche['port'] in ('cuir','capuchon'):
        return b.finir()
    rep=av[:12,18]
    n=t.no[rep]
    axe=t.p[rep]+n*.003
    axe[0,1]+=.011
    axe[:,2]=np.convolve(np.pad(axe[:,2],1,mode="edge"),[.2,.6,.2],"valid")+.001
    if h.fiche['port']=='ouvert':
        # Le haut de la patte passe sous les deux revers réunis.
        # Faire sortir la broderie à l'ouverture, sous la couture.
        axe[:,2]+=.011*doux((axe[:,1]-1.297)/.082)-.032*doux((axe[:,1]-1.339)/.039)
        axe[0,1]-=.009
    b.relief(axe,n,.017,brun,'plastron')
    if riche: b.relief(axe+n*.007,n,.0028,fil,'broderie')
    return b.finir()

def chaussant(b,h):
    # La cheville et l'empeigne partagent les mêmes sommets. L'emplacement
    # du talon, des malléoles et du bout est mesuré sur chaque pied.
    from toile import doux
    temoin=np.array(h.temoin['p'])
    pigment=np.array(h.temoin['couleur'])
    main=pigment[(temoin[:,1]>.62)&(temoin[:,1]<.84)]
    peau=np.median(main,axis=0) if len(main) else teinte("804d37")
    cuir=teinte(h.fiche.get('cuir','774529'))
    a=np.linspace(-np.pi,np.pi,13)
    for s,nom in [(-1,'chausson_g'),(1,'chausson_d')]:
        p=h.origine[(h.origine[:,0]*s>0)&(h.origine[:,1]<.28)]
        pied=p[p[:,1]<.047]
        bout=max(.185,pied[:,2].max())+.014
        talon=min(-.053,pied[:,2].min())-.004
        centre=pied[:,0].mean()
        demi=np.clip(np.ptp(pied[:,0])*.53,.046,.057)
        pts=[]
        tons=[]
        if h.fiche['corps']=='heros':
            # Haut de la chausse normalement dissimulé sous la jebba.
            # Il devient visible lorsque le genou franchit le troussequin.
            pantalon=teinte('78644f')
            for y,r,t in [(.555,.059,.74),(.498,.065,.86),(.379,.061,.78),(.279,.054,.92),(.207,.045,.58)]:
                jambe=h.origine[(h.origine[:,0]*s>0)&(np.abs(h.origine[:,1]-y)<.018)]
                centre_j=np.median(jambe,axis=0)
                x=centre_j[0]+np.sin(a)*r
                z=centre_j[2]+np.cos(a)*r*1.12
                pts.append(np.stack([x,y+.004*np.cos(4*a),z],1))
                tons.append(pantalon*t)
        for i,y in enumerate([.211 if h.fiche['corps']=='heros' else .267,.154,.105,.08,.07,.057,.032,.019,.016,.005,.004]):
            if i<4:
                # Intervalle anatomique en coupe, sans extrémités sous la semelle.
                portion=p[np.abs(p[:,1]-y)<.014]
                if not len(portion): portion=p[np.argsort(abs(p[:,1]-y))[:18]]
                bas=portion.min(0)
                haut=portion.max(0)
                x=.5*(bas[0]+haut[0])+np.sin(a)*(.5*(haut[0]-bas[0]))
                z=.5*(bas[2]+haut[2])+np.cos(a)*(.5*(haut[2]-bas[2]))
                yy=np.full_like(a,y)
                if i==3: yy+=.011*np.cos(a)
                ton=peau*(1 if i<3 else .67)
            else:
                j=i-4
                nez=[.09,.157,bout*.936,bout,bout*1.012,bout*.995,.08][j]
                arriere=[talon*.84,talon,talon,talon,talon*1.04,talon*.97,.02][j]
                rayon=demi*[.77,.91,1,1.016,1.04,1.,.04][j]
                x=centre+s*(-.008)*np.cos(a)+rayon*np.sin(a)*(1+.12*np.cos(a))
                z=.5*(nez+arriere+(nez-arriere)*np.cos(a))
                yy=y+(.009 if j==0 else .002)*np.cos(a)+.019*doux((z-.14)/.074)
                if j==1: yy+=.004*np.sin(3*a+.26)
                ton=cuir*[1.21,.87,.94,.61,.53,.27,.25][j]
            pts.append(np.stack([x,yy,z],1))
            tons.append(ton)
        b.ajouter(np.array(pts),np.array(tons)[:,None,:],nom)

def besace(b,h,appui):
    cuir=teinte(h.fiche['cuir'])
    # La sangle passe sous le burnous et adhère à la poitrine. Le sac est
    # cousu au retour de sangle sur la hanche. Son soufflet a une vraie épaisseur.
    u=np.linspace(0,1,39)
    centre=ligne([[0,.13,.29,.68,.91,1],[-.127,-.119,-.078,.083,.167,.186],
                 [1.476,1.421,1.322,1.079,.948,.898],[.006,.095,.152,.19,.162,.151]],u)
    for i,(x,y,z) in enumerate(centre):
        v,_,_,_=appui.ray_cast((x,y,.46),(0,0,-1),.447)
        if v: centre[i,2]=max(v.z+.021,z)
    for _ in range(3):
        centre[1:-1]=.5*centre[1:-1]+.25*(centre[2:]+centre[:-2])
    sangle=centre[:,None]+np.linspace(-1,1,5)[None,:,None]*[.019,.009,-.002]
    sangle[:,1:-1,2]+=.003
    b.ajouter(sangle,cuir*np.array([.56,1.17,.92,1.34,.49])[:,None],'sangle')
    def poche(nom,points,tons):
        # Incliner le sac légèrement vers l'extérieur.
        points=points@np.array([[.9,-.08,-.42],[.07,1.,-.01],[.42,.02,.9]])
        b.ajouter(points+[.186,.845,.157],cuir*tons,nom)
    u=np.linspace(-1,1,11)
    bouton=np.linspace(0,2*np.pi,13)
    v=np.linspace(-1,1,9)[:,None]
    x=(.095-.009*v**4)*np.cos(bouton)
    z=(.04-.009*v*v)*np.sin(bouton)
    y=.093*v+.009*np.cos(bouton)**2
    pts=np.stack([x,y,z],2)
    pts[0,:,2]*=.025
    pts[-1,:,2]*=.075
    poche('sac',pts,1.17)
    v=np.linspace(0,1,9)[:,None]
    rabat=np.stack([u*(.093-.012*v*v),.109-.121*v+.024*v*u*u,
        .049-.034*u**4-.057*(1-v)**6],2)
    tons=np.ones_like(rabat)*1.59
    tons[-1]*=.56
    tons[:,[0,-1]]*=.51
    poche('rabat',rabat,tons)
    boucle=np.array([[[-.012,.025,.052],[0,.025,.06],[.012,.025,.052]],
                     [[-.012,-.039,.044],[0,-.039,.05],[.012,-.039,.044]]])
    poche('attache',boucle,2.38)

def fibule(voile):
    b=Galons()
    g=voile.pieces['foulard']
    centre=voile.p[g[4,-2]]+[0,.001,.018]
    a=np.linspace(0,2*np.pi,13)[:,None]
    r=np.array([.0002,.006,.009,.014,.017,.02,.018])
    p=np.stack([r*np.cos(a),r*np.sin(a),np.zeros_like(a)+[.007,.006,.002,.003,.006,.002,-.009]],2)
    b.ajouter(p+centre,teinte('966438')*np.array([2.4,1.3,.45,1.2,2.1,1.,.51])[:,None],'fibule')
    return b.finir()
