import {load,run,train,file} from './games.js'
import {conditions} from './qualify.js'
import {unseen} from './panel.js'
import {score} from './stats.js'
import {save} from '../../season6/common.js'
import {school} from './index.js'
import {digest} from '../matched.js'
export function ablations(p){
 const players={School:{},Estrel:p}
 function add(k,a){
  const normalize=x=>({...x,build:x.build??school.build,school:{...school.school,...x.school}})
  if(!Object.values(players).some(x=>digest(normalize(x))===digest(normalize(a))))players[k]=a
 }
 add('BaseBuild',{...p,build:school.build})
 add('OnlyBuild',{build:p.build})
 if(p.w){const {w,...a}=p;add('NoFit',a)}
 if(p.tether){const {tether,...a}=p;add('NoTether',a)}
 if(p.school){
  add('BaseAim',{...p,school:{...p.school,aim:school.school.aim}})
  add('BasePilot',{...p,school:{...p.school,pilot:school.school.pilot}})
  for(const k of ['wind','quay','start','launch'])
   add('Reset_'+k,{...p,school:{...p.school,pilot:{...p.school.pilot,[k]:school.school.pilot[k]}}})
 }
 return players
}
if(import.meta.main){
 const Estrel=load('local'),players={School:{},Estrel}
 for(const [key,bench,seed,n,arms] of [['leaders',train,1793300000,12,players],['transfer',unseen,1793400000,6,players],['ablate',train,1793500000,4,ablations(Estrel)]]){
  const packet=run(key,{bench,players:arms,seed,conditions,n})
  const s=score(packet)
  save(file(key+'Stats'),s)
  console.log(key,s.Estrel.all)
 }
}
