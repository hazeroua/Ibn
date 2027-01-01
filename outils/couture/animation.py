"""Transfert depuis la surface anatomique, puis détente dans les poses du jeu."""
from copy import copy
import numpy as np
from toile import unite, doux, obstacle, normales, ligne

def lissage(t,w):
    if not hasattr(t,'carte'):
        return w
    q=np.zeros((t.n,w.shape[1]))
    np.add.at(q,t.carte,w)
    q/=t.tot[:,None]
    a,b=t.tri.ravel(),np.roll(t.tri,1,1).ravel()
    for _ in range(3):
        v=np.zeros_like(q)
        np.add.at(v,a,q[b])
        q=q*.55+.45*v/np.maximum(np.bincount(a,minlength=len(q))[:,None],1)
    return q[t.carte]

def peser(h,t):
    # Projeter sur les triangles du vrai corps pondéré. Les faces de doublure
    # n'empruntent ni un doigt passant tout près, ni une jambe au repos.
    w=np.zeros((len(t.p),77))
    for j,p in enumerate(t.p):
        a,_,i,_=h.bvh.find_nearest(p)
        tri=h.f[i]
        x,y,z=h.p[tri]
        n=np.cross(y-x,z-x)
        b=np.array([np.cross(y-a,z-a)@n,np.cross(z-a,x-a)@n,np.cross(x-a,y-a)@n])
        b=np.clip(b/max(n@n,1e-16),0,1)
        for k,r in zip(tri,b):
            np.add.at(w[j],h.os[k],r*h.poids[k])
    if not hasattr(t,'pieces'):
        w[:]=0
        for nom,g in t.groupes:
            if nom.startswith('chausson'):
                i=29 if nom.endswith('_g') else 53
                souple=doux((.143-t.p[g,1])/.093)
                genou=doux((t.p[g,1]-.451)/.093)
                w[g,i-1]=genou
                w[g,i]=1-souple-genou
                w[g,i+1]=souple
            elif nom in ('brin','ceinture','noeud'):
                w[g,1]=.56
                w[g,2]=.44
                if nom=='brin':
                    glisse=.84*doux((1.006-t.p[g,1])/.497)
                    cote=doux((t.p[g,0]+.114)/.228)
                    w[g]*=1-glisse[:,:,None]
                    w[g,69]=glisse*(1-cote)
                    w[g,71]=glisse*cote
            elif nom in ('sac','rabat','attache'):
                w[g,1]=1.
            elif nom in ('sangle','bretelle'):
                p=doux((t.p[g,1]-.955)/.433)
                w[g,1]=1-p
                w[g,3]=p
            elif nom=='col':
                w[g,3]=.82
                w[g,4]=.18
            else:
                w[g,3]=1
    else:
        for nom,g in t.pieces.items():
            i=g.ravel()
            y=t.p[i,1]
            if nom in ('devant','dos','bavette','gilet_dos','gilet_g','gilet_d','manteau','revers_d','revers_g','voile','capuchon','doublure'):
                # Les bras sortent du vêtement sous l'emmanchure.
                e=i[y<1.297]
                w[np.ix_(e,np.r_[8:56])]=0
                vide=e[w[e].sum(1)<.01]
                w[vide,3]=1
                w[e]/=w[e].sum(1)[:,None]
                # Au-dessous de la ceinture la part résiduelle reste au bassin.
                # Éviter qu'un reste de poids sur une cuisse, une fois normalisé,
                # ne tire un unique sommet jusqu'à la hauteur du genou.
                bascule=doux((1.103-t.p[e,1])/.108)
                w[e]*=1-bascule[:,None]
                w[e,1]+=bascule
                cote=doux((t.p[i,0]+.151)/.302)
                # La traction du genou se répartit sur toute la cuisse.
                bas=doux((.997-y)/.487)
                long=doux((.541-y)/.412)
                devant=doux((t.p[i,2]+.072)/.172)
                if nom.startswith('gilet'):
                    # L'épaule et la couture latérale ne suivent pas le coude.
                    w[i]=0
                    haut=doux((y-1.04)/.235)
                    w[i,3]=haut
                    w[i,2]=1-haut
                    continue
                if nom=='manteau' or nom.startswith('revers'):
                    devant[:]=float(nom!='manteau' and h.fiche['port']=='ferme')
                w[i]*=(1-bas[:,None])
                for j,part in enumerate([1-cote,cote]):
                    for k,face in enumerate([devant,1-devant]):
                        w[i,69+4*k+2*j]=part*face*bas*(1-long)
                        w[i,70+4*k+2*j]=part*face*bas*long
            if nom=='manteau' or nom.startswith('revers'):
                # La marge au dos de l'emmanchure suit partiellement l'humérus.
                # Interdire la capture du bord par un avant-bras ou une main.
                e=i[y>1.082]
                w[np.ix_(e,np.r_[8:56])]=0
                dose=doux((abs(t.p[e,0])-.115)/.088)*doux((t.p[e,1]-1.061)/.214)*.58
                if nom.startswith("revers"):
                    dose*=1.42 if h.fiche['port']!='ferme' else .48
                w[e]=0
                w[e,3]=1-dose
                w[e,np.where(t.p[e,0]>0,33,9)]=dose
            if nom in ('voile','foulard'):
                w[np.ix_(i,np.r_[9:28,33:52])]=0
                dose=doux((y-1.465)/.102)
                w[i]*=(1-dose[:,None])
                w[i,5]+=dose
                if nom in ('voile','foulard'):
                    dose=.73*doux((abs(t.p[i,0])-.092)/.082)*doux((y-1.119)/.196)*doux((1.501-y)/.082)
                    if nom=='foulard':
                        # Le pan repose en avant des bras et ne doit pas suivre
                        # le coude quand la main change d'appui.
                        w[i]=0
                        w[i,3]=1
                        dose=.31*doux((abs(t.p[i,0])-.149)/.054)
                    w[i]*=(1-dose[:,None])
                    w[i,np.where(t.p[i,0]>0,33,9)]+=dose
                vide=i[w[i].sum(1)<.01]
                w[vide,3]=1
            if nom in ('pan_g','pan_d'):
                jambe=28 if nom=='pan_g' else 52
                pli=doux((.58-y)/.172)
                w[i]=0
                w[i,jambe]=1-pli
                w[i,jambe+1]=pli
            if nom in ('gauche','droite'):
                os=9 if nom=='gauche' else 33
                coude=doux((np.linspace(0,1,len(g))-.37)/.34)
                # Empêcher la torsion de la paume de retourner le poignet de laine.
                for k,r in enumerate(g):
                    f=doux(k/5)
                    w[r]*=1-f
                    w[r,os]+=f*(1-coude[k])
                    w[r,os+1]+=f*coude[k]
    w=lissage(t,w)
    w[w.sum(1)<.001,3]=1.
    t.os=np.argsort(-w,axis=1)[:,:4]
    t.poids=np.take_along_axis(w,t.os,axis=1)
    t.poids/=t.poids.sum(1)[:,None]

def combiner(os,w,rot,dec):
    return np.einsum('nk,nkij->nij',w,rot[os]),np.einsum('nk,nkj->nj',w,dec[os])

def appliquer(m,p):
    return np.einsum('nij,nj->ni',m,p)

def transformer(pose,h):
    s=np.array([1.,1.,-1.])
    v=np.array(pose)
    r=v[:,:3].transpose(0,2,1)*s*s[:,None]
    pos=v[:,3]*s
    d=pos-appliquer(r,h.repos)
    return np.concatenate([r,np.tile(r[1],(8,1,1))]),np.vstack([d,np.tile(d[1],(8,1))]),pos

def placer(h,t):
    peser(h,t)
    r=np.concatenate([h.rot,np.tile(np.eye(3),(8,1,1))])
    d=np.vstack([h.dec,np.zeros((8,3))])
    m,b=combiner(t.os,t.poids,r,d)
    t.base=appliquer(np.linalg.inv(m),t.p-b)
    t.normale=unite(appliquer(m.transpose(0,2,1),t.no))
    t.formes=[]

def proteger_cuisses(h,t,panneau,seroual,pose):
    # La collision du mannequin seul laisse parfois un pli du seroual
    # passer devant le bas de la tunique. Mesurer aussi la couche portée.
    g=t.carte[t.pieces['devant'][19:]]
    q=panneau.q[g].copy()
    marge=np.zeros(g.shape)
    for i,j in np.ndindex(g.shape):
        x,y,z=q[i,j]
        v,_,_,_=seroual.ray_cast((x,y+.16,z),(0,-1,0),.24)
        if v:
            marge[i,j]=max(0.,v.y+.02-y)
    for _ in range(5):
        ancien=marge.copy()
        marge[1:-1,1:-1]=np.maximum(marge[1:-1,1:-1],.22*(
            ancien[:-2,1:-1]+ancien[2:,1:-1]+ancien[1:-1,:-2]+ancien[1:-1,2:]))
    poids=doux(np.linspace(0,1,len(g))[:,None]*3.)*doux(np.linspace(0,1,g.shape[1])*9)*doux(np.linspace(1,0,g.shape[1])*9)
    q[:,:,1]+=poids*(marge+(.031 if pose=='assis' else .008))
    if pose=='assis' and h.fiche.get('ourlet',0)>.45:
        # L'extrémité de la tunique courte tombe entre les deux genoux
        # écartés. Le bord sort de dessous la main avant de se rabattre.
        v=np.linspace(0,1,len(g))[:,None]
        u=np.linspace(-1,1,g.shape[1])
        retour=doux((v-.54)/.46)*doux((1-abs(u))/.49)
        q[:,:,2]+=.118*retour
        q[:,:,1]-=.057*retour*doux((v-.74)/.26)*(1-.73*u*u)
        q[:,:,1]+=.011*retour*np.sin(9*u+.34)+.011*retour
    q[1:-1,1:-1]=.52*q[1:-1,1:-1]+.12*(q[2:,1:-1]+q[:-2,1:-1]+q[1:-1,2:]+q[1:-1,:-2])
    panneau.q[g]=q
    from toile import lisser
    lisser(panneau,1,.08)

def deplier(h,t,corps,rot,dec,art,pose,seroual):
    selle=pose=='en_selle'
    croise=pose=='assis'
    accroupi=pose=='accroupi'
    r,b=combiner(t.os,t.poids,rot,dec)
    p=appliquer(r,t.base)+b
    cape='manteau' in t.pieces
    avant='devant' in t.pieces
    bavette='bavette' in t.pieces
    if 'voile' in t.pieces and 'foulard' in t.pieces:
        base=t.base.copy()
        ids=t.pieces['foulard'].ravel()
        dose=doux((abs(t.p[ids,0])-.082)/.082)
        base[ids,2]+=.036*dose
        base[ids,1]+=.011*dose
        t.formes.append((base,t.normale))
        return p
    if 'gilet_dos' in t.pieces:
        # Rabattre l'ourlet du gilet au-dessus du lien lorsque les
        # cuisses montent. Le corsage et les emmanchures restent en place.
        base=t.base.copy()
        fac=doux((base[:,2]+.025)/.149)*doux((1.296-base[:,1])/.264)
        base[:,1]+=fac*(.108 if croise else .047)
        base[:,2]+=fac*.018
        t.formes.append((base,t.normale))
        return p
    if not (cape or avant or bavette):
        t.formes.append((t.base,t.normale))
        return p
    # Mise en place initiale des lés sur le support, puis relaxation contre le
    # mannequin articulé. La distance suivant la chaîne détermine le pli du genou.
    panneau=copy(t)
    genou=art[[29,53]].mean(0)
    bassin=art[1]
    if avant or bavette:
        for nom in (('devant','dos') if avant else ('bavette',)):
            g=t.pieces[nom][(13 if h.fiche['port']=='cuir' else 3) if bavette else 18:]
            a=np.linspace(0,1,len(g))[:,None]
            a*=.76 if bavette else min(1.,(h.taille-h.fiche.get('ourlet',.14))/.83)
            u=np.linspace(-1,1,g.shape[1])[None,:]
            v=np.abs(u)
            x0=p[g[0],0]
            z0=p[g[0],2]
            y0=p[g[0],1]
            if selle:
                # Deux pans cavaliers. Le milieu reste drapé au pommeau,
                # les côtés retombent hors de l'étrier derrière le genou.
                appui=doux(v*2.08)
                sommet=np.sign(u)*np.sin(np.minimum(1,v*1.14)*np.pi*.5)
                aile=art[53,0]+.064
                x=x0+(sommet*aile-x0)*doux(a*2.18)
                x+=np.sign(u)*.018*np.sin(14*v+3*a)*a
                y=.906-.085*a-appui*(.587*a+.055*np.sin(np.pi*a))
                y+=.041*np.sin(11*u+4*a)*a*appui
                z=.125+.168*doux(a*2)+.052*a-.24*v**3
                z-=.099*a*(1-appui)
                z+=.024*np.cos(17*u+2*a)*a
                if nom=='dos':
                    z=-.128-.237*doux(a*2)+.48*v**3*a
                    y-=.053*(1-appui)
            elif croise:
                x=x0+(u*.409-x0)*doux(a*2.72)
                z=z0+(.556-.175*v**2-z0)*doux(a*1.18)
                y=np.interp(a[:,0],[0,.24,.46,.78,1],[.22,.285,.258,.047,.016])[:,None]
                y=y*(1-.66*v**3)+.008
                z-=.20*v**4*a
                z+=.032*np.sin(17*u+2*a)*a
                y+=.024*np.sin(14*u+4*a)*a*(1-v)
                if nom=='dos':
                    z=z0+(-.244+.367*v**2-z0)*doux(a*1.6)
                    y=.011+0*z
            elif accroupi:
                x=x0+(u*.25-x0)*doux(a*2)
                y=ligne([[0,.19,.33,.44,.74,1],[.573,.529,.5,.453,.181,.019]],a)[:,:,0]
                y=y-(.121+.074*np.sin(np.pi*a))*v**3
                z=ligne([[0,.2,.34,.45,.69,1],[.029,.199,.303,.366,.32,.251]],a)[:,:,0]
                z=z-.197*v**3+.018*np.sin(15*u+3*a)*a
                if nom=='dos':
                    z=z0+(-.314+.363*v**2-z0)*doux(a*1.3)
                    y=.03+.41*doux(1-a*1.39)+0*z
            else:
                x=x0+(u*.293-x0)*doux(a*2)
                bord=v**3
                if nom=='devant':
                    y=ligne([[0,.12,.33,.406,.51,1],[.636,.617,.604,.583,.536,.096]],a)[:,:,0]
                    y=y-(.11+.081*np.sin(np.pi*a))*bord
                    z=ligne([[0,.12,.33,.406,.51,1],[.112,.2,.39,.455,.481,.526]],a)[:,:,0]
                    z=z-(.163+.144*np.sin(np.pi*a))*bord
                    z+=.027*np.sin(17*u+3*a)*doux((a-.34)/.42)
                    y+=.014*np.cos(9*u+3*a)*doux(a*7)*(1-a)
                    # Le milieu du lé reste libre entre les deux genoux.
                    creux=np.exp(-(u/.24)**2)*doux(a*6)
                    y-=.036*creux*doux((.55-a)*8)
                    z-=.041*creux*doux((a-.33)*6)
                else:
                    y=.438-.31*doux((a-.34)/.66)+0*u
                    z=z0+(.327-.032*v-z0)*doux(a)
            if bavette:
                x=x*.823
                y+=.043
                z+=.051
            if nom=='dos' and not selle:
                x=u*.261+(x0-u*.261)*doux(1-4*a)
            tenue=doux(a*6)[:,:,None]
            forme=np.stack(np.broadcast_arrays(x,y,z),axis=-1)
            p[g]=p[g]*(1-tenue)+forme*tenue
    else:
        g=np.hstack([t.pieces[nom] for nom in ('manteau','revers_g','revers_d')])
        a=doux((1.02-t.p[g,1])/.32)
        p[g,2]=p[g,2]*(1-a)+(-.26+.02*(t.p[g,0]/.3)**2)*a
        p[g,1]=np.maximum(.016,p[g,1])
    panneau.q=t.reunir(p)
    libre=doux((1.031-t.q[:,1])/.071)
    panneau.piquet=np.array([],int)
    if hasattr(panneau,'droit'): del panneau.droit
    if hasattr(panneau,'arriere'): del panneau.arriere
    panneau.limite=.069
    def banc(q):
        if selle:
            # La selle protège le dos du cheval entre les deux étriers.
            zone=(libre>.05)&(abs(q[:,2])<.36)
            q[zone,1]=np.maximum(q[zone,1],.802-doux(abs(q[zone,0])/.348)*.61)
        elif not croise and not cape and not accroupi:
            sur=(q[:,2]<.225)&(q[:,2]>-.218)&(q[:,1]>.19)
            q[sur,1]=np.maximum(.434,q[sur,1])
    panneau.detendre(corps,.011,.41,pas=108,sol=.012,appui=banc,libre=libre,
                     maintien=(.0034 if not croise else .005)*libre[:,None])
    from toile import lisser
    lisser(panneau,3 if cape else 6,.29)
    # Repassage sur le banc. Creuser la ligne de séparation entre les deux
    # cuisses et laisser le bord remonter au milieu. Le lien doit rester lisible.
    if avant and selle:
        # Rabattre le surplus derrière le genou, puis longer le tibia.
        # Les plis obliques sont tendus entre la hanche et le haut de l'étrier.
        q=panneau.q
        x,y,z=q.T.copy()
        cote=doux((abs(x)-.127)/.183)*libre
        bas=doux((.775-y)/.38)*cote
        creux=np.exp(-((y-.444)/.138)**2)
        q[:,2]+=bas*(.031-.236*(z-.044))-.046*creux*cote*doux((z-.13)/.16)
        q[:,1]-=bas*(.079+.033*np.sin(18*z+1.6))
        phase=43*z+16*y+4*np.sin(y*6+z)
        traction=doux((.859-y)/.188)*cote
        q[:,0]+=np.sign(x)*traction*(.022*np.cos(phase)+.013*np.sin(phase*1.72)-.027*creux)
        q[:,2]+=.018*traction*np.sin(phase)
        # Garder le retour du bas devant le mollet, même au creux du pli.
        q[:,0]+=np.sign(x)*.038*cote*doux((.471-y)/.179)
        lisser(panneau,1,.12)
    if cape and selle:
        # Rabattre le petit manteau au-dessus du troussequin, en laissant
        # une épaisseur pour le brin de ceinture et le bourrelet de selle.
        q=panneau.q
        poids=doux((1.177-q[:,1])/.269)*doux((-.062-q[:,2])/.136)
        q[:,2]-=poids*.061
        q[:,1]+=.019*poids
        lisser(panneau,1,.12)
    if avant and pose=='assis_siege':
        g=t.pieces['devant'][18:]
        a=np.linspace(0,1,len(g))[:,None]
        u=np.linspace(-1,1,g.shape[1])
        q=panneau.q[t.carte[g]]
        travail=doux(a*6.)*doux((1.-np.abs(u))/.34)
        milieu=np.exp(-(u/.227)**2)
        creux=doux((a-.398)/.19)*travail
        q[:,:,2]-=creux*(milieu*.092+.024*np.sin(16*u+8*a))
        q[:,:,1]+=creux*(.043*milieu+.023*np.cos(11*u+4*a))*a
        q[:,:,1]-=.028*milieu*travail*(1-creux)
        # Résorber le pli qui recouvre le nœud du fait de la flexion du bassin.
        pli=doux(a/.112)*doux((.345-a)/.19)
        q[:,:,1]-=.058*pli*(1.-u*u)
        q[:,:,2]+=.022*pli*(1.-u*u)
        panneau.q[t.carte[g]]=q
        lisser(panneau,1,.13)
    if cape and pose=='assis_siege':
        # Faire glisser les bas derrière la planche et rentrer les deux pointes.
        repli=doux((.783-panneau.q[:,1])/.285)
        panneau.q[:,2]=np.minimum(panneau.q[:,2],panneau.q[:,2]*(1-repli)+(-.27+np.sin(35*panneau.q[:,0])*.027)*repli)
        panneau.q[:,0]*=1-.132*repli
        lisser(panneau,1,.13)
    if avant and seroual and pose in ('assis','assis_siege'):
        proteger_cuisses(h,t,panneau,seroual,pose)
    if avant and croise:
        # Deux points d'appui, sur les genoux. Entre eux le milieu tombe
        # librement, le retour suit la pente vers les chevilles croisées.
        g=t.carte[t.pieces['devant'][18:]]
        q=panneau.q[g].copy()
        a=np.linspace(0,1,len(g))[:,None]
        u=np.linspace(-1,1,g.shape[1])
        libre_pan=doux(a*4.4)*doux((1-np.abs(u))/.34)
        milieu=np.exp(-((q[:,:,0]+.012)/.151)**2)*libre_pan
        q[:,:,1]-=milieu*(.048+.011*np.cos(u*11+3*a))
        if seroual:
            q[:,:,1]-=.028*libre_pan*doux((a-.22)/.42)
        q[:,:,1]+=.011*np.sin(14*u+5*a)*libre_pan
        q[:,:,1]=np.maximum(q[:,:,1],.015)
        q[:,:,2]-=milieu*(.018+.013*np.sin(12*u+2*a))
        if seroual:
            q[:,:,2]+=.023*libre_pan
            q[:,:,1]+=.014*libre_pan*doux((a-.34)/.44)
        panneau.q[g]=q
        lisser(panneau,1,.12)
    p=panneau.p
    # Le mélange se fait avant le passage par le squelette.
    base=t.base.copy()
    actifs=libre[t.carte]>0
    if cape and selle:
        # Le rejet du bas remonte plus haut que la zone de détente.
        # Inclure toute sa transition pour éviter un cran horizontal.
        actifs|=t.p[:,1]<1.211
    base[actifs]=appliquer(np.linalg.inv(r[actifs]),p[actifs]-b[actifs])
    n=t.normale.copy()
    n[actifs]=unite(appliquer(r[actifs].transpose(0,2,1),panneau.no[actifs]))
    t.formes.append((base,n))
    return p

def asseoir(h,pieces,poses):
    for t in pieces: placer(h,t)
    for nom in ('assis_siege','assis','accroupi','en_selle'):
        if nom not in poses: continue
        croise=nom=='assis'
        rot,dec,art=transformer(poses[nom],h)
        r,b=combiner(h.os,h.poids,rot,dec)
        corps=obstacle(appliquer(r,h.origine)+b,h.f)
        seroual=None
        for t in pieces:
            if 'pan_g' in getattr(t,'pieces',{}):
                m,b=combiner(t.os,t.poids,rot,dec)
                seroual=obstacle(appliquer(m,t.base)+b,t.f)
        for t in pieces:
            if hasattr(t,'pieces'):
                forme=deplier(h,t,corps,rot,dec,art,nom,seroual)
                if 'devant' in t.pieces:
                    devant=t.pieces['devant'][18:]
                    f=t.f[np.isin(t.f,devant).all(axis=1)]
                    appui=obstacle(forme,f)
            else:
                p=t.base.copy()
                n=t.normale.copy()
                m,b=combiner(t.os,t.poids,rot,dec)
                for groupe,g in t.groupes:
                    if groupe in ('ceinture','noeud','brin'):
                        # Le nœud, la bande et les départs des brins montent
                        # ensemble au basculement du bassin.
                        ids=g.ravel()
                        hausse=(.148 if seroual else .121) if croise else .035 if nom=='assis_siege' else .018
                        face=doux((p[ids,2]-.016)/.079)
                        p[ids,1]+=face*hausse
                        p[ids,2]+=face*(.048 if croise else .018)
                        if groupe=='noeud':
                            p[ids,2]+=.007
                    if nom=='en_selle' and groupe.startswith('chausson'):
                        # Le haut de la chausse sert pendant le franchissement.
                        # Assis, il rentre sous le pan, jusque derrière le genou.
                        # Laisser le bas de la cheville solidaire de l'empeigne.
                        cuissard=g[:-10]
                        ids=cuissard.ravel()
                        port=appliquer(m[ids],p[ids])+b[ids]
                        forme_j=port.reshape(len(cuissard),-1,3)
                        centres=forme_j.mean(axis=1,keepdims=True)
                        haut=doux((centres[:,:,1:2]-.16)/.18)
                        forme_j[:]=centres+(forme_j-centres)*(.55-.19*haut)
                        forme_j[:,:,0]-=np.sign(centres[:,:,0])*(.024+.051*haut[:,:,0])
                        forme_j[:,:,2]-=.037*haut[:,:,0]
                        p[ids]=appliquer(np.linalg.inv(m[ids]),port-b[ids])
                    if nom=='en_selle' and groupe in ('sac','rabat','attache','sangle'):
                        # Le sac pivote sur la cuisse, contre le flanc de la
                        # selle. Le tiers inférieur de la sangle accompagne le sac.
                        ids=g.ravel()
                        a=.97
                        rotation=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
                        pli=(p[ids]-[.186,.845,.157])@rotation.T+[.355,.705,.068]
                        dose=doux((1.208-p[ids,1])/.293)[:,None] if groupe=='sangle' else 1.
                        p[ids]=p[ids]*(1-dose)+pli*dose
                        n[ids]=unite(n[ids]*(1-dose)+n[ids]@rotation.T*dose)
                    if groupe!='brin' or nom=='en_selle': continue
                    # Glisser les extrémités sur le devant simulé. Le point
                    # de sortie du nœud reste solidaire de la ceinture.
                    a=np.linspace(0,1,len(g))[:,None]
                    brin=appliquer(m,p)[g]+b[g]
                    portee=np.linalg.norm(brin[-1,1]-brin[0,1])
                    brin[:,:,2]=brin[0,:,2]+a*(portee*.86)+.012*np.sin(a*np.pi)
                    brin[:,:,1]=brin[0,:,1]-.04*doux(1.7*a)+.006*np.sin(8*a)
                    for i in range(1,len(brin)):
                        for j,(x,y,z) in enumerate(brin[i]):
                            v,_,_,_=appui.ray_cast((x,art[1,1]+.43,z),(0,-1,0),.73)
                            if v:
                                brin[i,j,1]+=doux(i/3.)*max(v.y+.017-y,-.108*a[i,0])
                    brin[1:-1]=brin[1:-1]*.6+.2*(brin[2:]+brin[:-2])
                    ids=g.ravel()
                    p[ids]=appliquer(np.linalg.inv(m[ids]),brin.reshape(-1,3)-b[ids])
                    var=unite(np.cross(np.gradient(brin,axis=1),np.gradient(brin,axis=0)))
                    n[ids]=unite(appliquer(m[ids].transpose(0,2,1),var.reshape(-1,3)))
                t.formes.append((p,n))
