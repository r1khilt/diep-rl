import {read} from '../../season6/common.js'
import {actor} from '../spindrift/index.js'
import {primary,feeds,schedule,save,load} from './setup.js'
import {duel} from './study.js'
import {select} from './decision.js'
const pilots=options=>Object.fromEntries(Object.entries(options).map(([id,p])=>[id,actor(p)]))
export const fresh=pilots({
  Torus:{speed:1,lead:.83,move:1,regen:1,turn:.57},
  Quill:{speed:2,close:.55,range:405,turn:-.19},
  Core:{speed:0,lead:.72,close:.08,move:1},
  Arc:{speed:1,move:2,lead:.18,range:390,turn:.33},
  Otter:{speed:0,regen:2,turn:-.32},
  Kite:{speed:2,move:2,regen:1,lead:.28,close:.45,range:385},
  Plain:{speed:1},Float:{speed:0,move:1,regen:1,turn:-.55,lead:.49}
})
const ordinary=read('season7/wild/first-wave.json').roster
const controls={
  ...pilots({Limit:{speed:3},Next:{speed:3,turn:.4,move:1},Fast:{speed:6,lead:.2},Slowish:{speed:4,regen:1}}),
  Vortex:read('models/vortex.json'),Rapid5:read('models/rapid5.json'),Haven2:read('models/haven2.json'),
  ...Object.fromEntries([1,2,8,14,39,40,52,55].map(id=>['Class'+id,ordinary[id]]))
}
export const plans={
 counter:[1797910000,4,feeds,primary],
 transfer:[1797920000,4,feeds,fresh],
 timing:[1797930000,3,['short','uneven'],primary],
 gate:[1797935000,1,feeds,controls],
 stable:[1797940000,1,['open','half','sampled'],primary]
}
export function compare(task,bench,model){
  const baseline=duel(task,bench[task.enemy],{fixed:0})
  const fixed=duel(task,bench[task.enemy],{fixed:8})
  const learned=duel(task,bench[task.enemy],{span:model.span},x=>select(model,x))
  return [baseline,fixed,learned].map(g=>[g[0],g[1],g[2],g[3].start,g[3].log.map(q=>q.action)])
}
if(import.meta.main)for(const k of process.argv.slice(2)){
 const [seed,n,modes,bench]=plans[k],rows=[],model=load('local')
 for(const task of schedule(seed,n,modes,bench)){
   rows.push([task,compare(task,bench,model)])
   if(rows.length%24===0){
     save(k,rows)
     console.log(k,rows.length,[0,1,2].map(i=>[1,0,-1].map(v=>rows.filter(r=>r[1][i][0]===v).length)))
   }
 }
 save(k,rows)
}
