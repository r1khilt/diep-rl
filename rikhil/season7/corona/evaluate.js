import {load,file,run} from './games.js'
import {conditions} from './train.js'
import {learning,unseen} from './panel.js'
import {controls} from './screen.js'
import {score,rank} from './stats.js'
import {save} from '../../season6/common.js'
export function lineup(){
 const Corona=load('local')
 const data=load('paired')
 const Fixed=data.spec.players[rank(data).find(q=>q.id!=='Restored').id]
 return {...controls,Fixed,Corona}
}
export function variants(){
 const {Corona}=lineup()
 const noCover=structuredClone(Corona)
 for(const {residual:r} of Object.values(noCover.policy.arms)){
  r.cover=r.depth=0;r.leak=1
 }
 const noSpeed=structuredClone(Corona)
 noSpeed.blindSpeed=true
 const constant=structuredClone(Corona)
 for(const w of Object.values(constant.policy.weights))w.fill(0,1)
 return {...controls,Corona,noCover,noSpeed,constant}
}
if(import.meta.main){
 for(const [key,bench,seed,n,players] of [['leaders',learning,1793800000,8,lineup()],['transfer',unseen,1793850000,6,lineup()],['ablate',learning,1793900000,3,variants()]]){
  const data=run(key,{bench,seed,conditions,n,players})
  const s=score(data)
  save(file(key+'Stats'),s)
  console.log(key,s.Corona.all)
 }
}
