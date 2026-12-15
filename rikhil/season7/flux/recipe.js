import {read,save} from '../../season6/common.js'
import {Summit} from '../summit/recipe.js'
const model=id=>read('models/'+id+'.json')
const {Sparrow}=read('season7/recipes/elite.json').bench
export const training={Kestrel:model('kestrel'),Duelist:read('season7/duelist/local.json'),
  Sparrow,Bolt:model('bolt'),Cover:read('season7/phase/cover.json'),Echo:model('echo')}
export const held={Prism:model('prism'),Breach:model('breach'),Dance:model('dance'),
  Lake:model('lake'),Surge:read('season7/duelist/surge.json'),VTrace:read('season7/vtrace/local.json')}
export function recipe(){
  return {pilot:Summit,rivals:Object.values(training),scheme:'flux',
    modes:['arrival','arrival','arrival','arrival','standard','arena','open','physics'],
    batch:64,updates:320,limit:1050,stride:48,seed:624000000,init:27711,hidden:48,
    epochs:4,prior:1.4,damage:.72,rate:.002,entropy:.011,drawCharge:.07,gamma:.993,
    replay:{capacity:4096,batch:64,steps:5,alpha:.55,beta:.45,n:3,rate:.0007,target:.025,
      epsilonStart:.45,epsilonEnd:.055,conservative:.018}}
}
if(import.meta.main){
  const q=recipe()
  save('runs/s7/flux-in.json',q)
  save('runs/s7/flux-smoke-in.json',{...q,seed:625000000,hidden:16,batch:8,updates:5,limit:300,
    replay:{...q.replay,capacity:32,batch:8,steps:2}})
}
