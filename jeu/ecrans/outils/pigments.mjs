// Fabrication hors jeu des ornements, en pixels, avec deux passages de calame entrelacés.
import { deflateSync, crc32 } from "node:zlib"
import { writeFileSync } from "node:fs"
const {hypot, abs, atan2, sin, cos, PI, floor, round, max, min, sqrt} = Math
const tour = 2*PI
const taille = 1024, lignes = Buffer.alloc((taille*4+1)*taille)
const noir = [62,29,18], lapis = [11,45,79], or = [231,174,75], clair = [255,224,139]
const laque = [152,34,19], rouge = [199,61,28], vert = [34,98,86], papier = [243,217,161]
function grain(x,y) {
    let n = Math.imul(x,123512731)^Math.imul(y,8132719)
    n = Math.imul(n^(n>>>16), 0x7feb352d)
    n = Math.imul(n^(n>>>15), 0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296-0.5
}
function fibre(x,y) {
    let i=floor(x), j=floor(y), u=x-i,v=y-j
    return (grain(i,j)*(1-u)+grain(i+1,j)*u)*(1-v)+(grain(i,j+1)*(1-u)+grain(i+1,j+1)*u)*v
}
function rose(x,y) {
    const a=atan2(y,x), r=hypot(x,y), t=round(a*5/tour)*tour/5
    const l=hypot(x-32*cos(t),y-32*sin(t))
    if (r<12) return clair
    if (r<17) return or
    if (r<20) return noir
    if (l<18) return cos(5*a)>.97 ? rouge : laque
    if (l<20) return or
    if (l<25) return rouge
    if (l<27) return noir
    if (r<47) return vert
}
function sceau(x,y) {
    const r=hypot(x,y), a=atan2(y,x), k=round(a*24/tour)
    const b=a-k*tour/24, h=r*cos(b), u=abs(r*sin(b))
    if (r>251) {
        const d=hypot(h-274,u*1.14)
        const bord=max(d-31, h+u*1.55-311)
        if(hypot(h-311,u)<5) return clair
        if(bord>0) return
        if(bord>-4) return noir
        if(bord>-9) return or
        if(d<6) return clair
        if(d<10) return or
        return k%2===0 ? laque : lapis
    }
    if(r>246) return noir
    if(r>242) return clair
    if(r>236) return or
    if(r>232) return noir
    if(r>212) {
        if(hypot(h-222,u%19-9.5)<3.3) return clair
        if(u<2) return or
        return lapis
    }
    if(r>207) return or
    if(r>203) return noir
    // Les deux rubans passent alternativement au-dessus et au-dessous aux croisements.
    const n=12*a, d1=abs(r-177-21*cos(n)), d2=abs(r-177+21*cos(n))
    const dessus=sin(n)>0 ? d1 : d2, dessous=sin(n)>0 ? d2 : d1
    if(dessus<2.8) return clair
    if(dessus<5.7) return lapis
    if(dessous<2.8) return or
    if(hypot(h-177,u)<6) return or
    if(hypot(h-177,u)<10) return k%2===0 ? vert : laque
    if(r>150) return lapis
    if(r>147) return or
    return lapis
}
function soie(x,y) {
    const d=min(x,351-x,(487-y-abs(x-176)*0.27))
    if(d<0) return
    if(d<5) return noir
    if(d<10) return or
    if(d<17) return laque
    if(d<20) return clair
    const losange=abs(cos(x*PI/22)+cos(y*PI/27))
    if(losange<.14) return [157,40,22]
    return [135+16*cos(x/23)+11*sin(x/44),31,19]
}
function billet(x,y) {
    const d=min(x-30+abs(y-96)*0.32,993-x+abs(y-96)*0.32,y,191-y)
    if(d<0) return
    if(d<3) return noir
    if(d<9) return or
    if(d<12) return laque
    return papier.map(v=>v-43*Math.exp(-(d-12)/17))
}
// ابن — alif, puis le bâ’ lié au nûn. Empreinte oblique de la pointe taillée.
const lettres = new Set()
function plume(x,y,l){
    for(let i=-16;i<=16;i++) for(let j=-13;j<=13;j++){
        if(abs(i+j*.38) + abs(j-i*.38)*1.45 <= l) lettres.add(round(x+i)+taille*round(y+j))
    }
}
function trait(a,b,c,d,entree,sortie){
    for(let i=0;i<=200;i++){
        const t=i/200,s=1-t
        const point=k=>a[k]*s*s*s+3*b[k]*s*s*t+3*c[k]*t*t*s+d[k]*t*t*t
        plume(point(0),point(1),entree*s+sortie*t)
    }
}
trait([199,8],[195,18],[208,69],[201,108],9,2)
trait([168,53],[166,78],[151,80],[132,74],2,10)
trait([132,74],[127,72],[123,68],[121,61],10,2)
trait([122,63],[130,84],[129,104],[115,116],4,6)
trait([115,116],[90,147],[11,150],[22,104],6,9)
trait([22,104],[22,98],[26,91],[32,84],9,1)
plume(73,61,13)
plume(159,119,13)
for(let j=0;j<taille;j++) for(let i=0;i<taille;i++) {
    const f=fibre(i/13,j/14), g=fibre(i/4,j/3), m=grain(i,j)
    const x=i+2*f+g, y=j+2*fibre(j/9,i/11)+m
    let c
    if(i<640 && j<640) c=sceau(x-320,y-320)
    else if(i>=656 && j<496) c=soie(x-664,y)
    else if(j>=672 && j<864) c=billet(x,y-672)
    else if(i<128 && j>=880) c=rose(x-64,y-944)
    else if(i>=160 && j>=868 && lettres.has(round(x-160)+taille*round(y-869))) c=clair
    if(!c) continue
    const p=(taille*4+1)*j+i*4+1
    let reflet=32*m+21*g+33*f
    if(c===or || c===clair) {
        reflet+=26*sin((x+y)/41)+58*g
        if(abs(fibre(i/20+g*.18,j/30))<.013) reflet-=81
    }
    if(c===lapis && g+m>.77) reflet+=92
    for(let k=0;k<3;k++) lignes[p+k]=max(0,min(255,round(c[k]+reflet)))
    lignes[p+3]=255
}
function entier(n){const r=Buffer.alloc(4);r.writeUInt32BE(n);return r}
function bloc(type,donnees){
    const b=Buffer.concat([Buffer.from(type),donnees])
    return Buffer.concat([entier(donnees.length),b,entier(crc32(b))])
}
writeFileSync(new URL("../ornements.png",import.meta.url),Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    bloc("IHDR",Buffer.concat([entier(taille),entier(taille),Buffer.from([8,6,0,0,0])])),
    bloc("IDAT",deflateSync(lignes)), bloc("IEND",Buffer.alloc(0))
]))
