// Lecture des seules courbes du GLB. Aucune géométrie source.
import { readFileSync } from 'node:fs';
import { Vector3 as V, Quaternion as Q } from '../../vendor/three/three.core.js';
export const candidats = [
  'Idle_Loop','Idle_Talking_Loop','Idle_FoldArms_Loop','Idle_Rail_Loop','Idle_Rail_Call',
  'Idle_No_Loop','Yes','Idle_Lantern_Loop','Chest_Open','Consume','Interact','PickUp_Table',
  'Fixing_Kneeling','Sitting_Enter','Sitting_Idle_Loop','Sitting_Talking_Loop','Sitting_Exit',
  'Walk_Loop','Walk_Formal_Loop','Walk_Carry_Loop','Jog_Fwd_Loop','Farm_Harvest',
  'Farm_PlantSeed','Farm_Watering','TreeChopping_Loop','Push_Loop','Crouch_Idle_Loop'
];

function dictionnaire(serie) {
  const d = {};
  const nom = (os,a,b) => d[serie===1?'DEF-'+a:b]=os;
  nom('bassin','hips','pelvis');
  nom('ventre','spine.001','spine_01');
  nom('torse','spine.003','spine_03');
  nom('cou','neck','neck_01');
  nom('tete','head','Head');
  for(const [c,l] of [['G','L'],['D','R']]) {
    const membre=(os,a,b)=>nom(os+c,a+'.'+l,b+'_'+l.toLowerCase());
    membre('epaule','shoulder','clavicle');
    membre('bras','upper_arm','upperarm');
    membre('avantBras','forearm','lowerarm');
    membre('main','hand','hand');
    membre('cuisse','thigh','thigh');
    membre('tibia','shin','calf');
    membre('pied','foot','foot');
    membre('orteils','toe','ball');
    for(const [i,n] of ['thumb','index','middle','ring','pinky'].entries()) {
      for(let j=1;j<=3;j++) membre(['pouce','index','majeur','annulaire','auriculaire'][i]+j,
        (i?'f_':'')+n+'.0'+j,n+'_0'+j);
    }
  }
  return d;
}

export function lire(serie) {
  const b=readFileSync(new URL('../../.moteur/mouvements/mouvements'+serie+'.glb',import.meta.url));
  const fin=20+b.readUInt32LE(12), g=JSON.parse(b.toString('utf8',20,fin));
  const noms=dictionnaire(serie);
  function lireTable(i) {
    const a=g.accessors[i], vue=g.bufferViews[a.bufferView];
    if(a.componentType!==5126||vue.byteStride)throw Error('Piste non flottante ou entrelacée');
    return new Float32Array(b.buffer,b.byteOffset+fin+8+(vue.byteOffset||0)+(a.byteOffset||0),
      a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]));
  }
  const clips={};
  for(const a of g.animations) {
    if(!candidats.includes(a.name)) continue;
    const pistes=[];
    let duree=0;
    for(const {target:t,sampler:i} of a.channels) {
      if(t.path==='scale') continue;
      const s=a.samplers[i], dates=lireTable(s.input), valeurs=lireTable(s.output);
      if(s.interpolation && s.interpolation!=='LINEAR')throw Error(s.interpolation);
      duree=Math.max(duree,dates.at(-1));
      pistes.push({os:t.node,rotation:t.path==='rotation',dates,valeurs});
    }
    clips[a.name]={duree,pistes};
  }
  function pose(nom,t) {
    const noeuds=g.nodes.map(n=>({q:new Q(...(n.rotation||[])),p:new V(...(n.translation||[]))}));
    for(const {os,rotation,dates,valeurs} of clips[nom]?.pistes||[]) {
      let j=0,k=dates.length-1;
      while(j+1<k){const m=(j+k)>>1;if(dates[m]<=t)j=m;else k=m;}
      const u=j===k?0:Math.min(1,Math.max(0,(t-dates[j])/(dates[k]-dates[j])));
      if(rotation) noeuds[os].q.fromArray(valeurs,j*4).slerp(new Q().fromArray(valeurs,k*4),u).normalize();
      else noeuds[os].p.fromArray(valeurs,j*3).lerp(new V().fromArray(valeurs,k*3),u);
    }
    const resultat={};
    function descendre(i,parent) {
      const n=g.nodes[i],os=noeuds[i];
      if(n.mesh!==undefined)return;
      if(parent){
        os.p.applyQuaternion(parent.q).add(parent.p);
        os.q.premultiply(parent.q).normalize();
      }
      if(noms[n.name])resultat[noms[n.name]]=os;
      for(const enfant of n.children||[])descendre(enfant,os);
    }
    for(const i of g.scenes[0].nodes)descendre(i);
    if(Object.keys(resultat).length!==51)throw Error(Object.keys(resultat).join(','));
    return resultat;
  }
  return {clips,pose,repos:pose()};
}