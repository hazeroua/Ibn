import sys,json,time
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from toile import Forme
from patrons import tunique
from revue import rendre
source=Path(sys.argv[sys.argv.index('--')+1])
d=json.loads(source.read_text(encoding='utf-8'))
poses=json.loads((source.parent/'poses.json').read_text(encoding='utf-8'))
d['temoin']=poses.pop('temoin')
h=Forme(d)
h.temoin=d["temoin"]
robe=tunique(h)
from finitions import garnir
pieces=[robe,garnir(h,robe)]
etape='-jebba'
if '--jebba' not in sys.argv:
    from dessus import burnous,capuche,voile
    from metiers import seroual,gilet,tablier
    port=h.fiche['port']
    if 'seroual' in h.fiche: pieces.append(seroual(h))
    if port=='gilet': pieces.append(gilet(h,robe))
    if port in ('cuir','tablier'): pieces.append(tablier(h,robe))
    if h.femme or port=='capuchon':
        dessus=voile(h,robe)
        pieces.append(dessus)
        if port=='haik':
            from finitions import fibule
            pieces.append(fibule(dessus))
    elif port in ('ouvert','ferme','rejete','cavalier'):
        cape=burnous(h,robe)
        pieces.extend([cape,capuche(h,cape)])
    etape='-tenue'
if '--jebba' not in sys.argv and '--revue' not in sys.argv:
    from animation import asseoir
    from cuisson import cuire,construire
    dossier=source.parent
    asseoir(h,pieces,poses)
    cuire(h,pieces,dossier/'relief.bin')
    for j in range(4):
        construire(h,pieces,j,dossier/('tissu%d.bin'%j))
if '--rapide' not in sys.argv:
    rendre(h,d,pieces,source.parent.parent,h.fiche['cle']+etape)
