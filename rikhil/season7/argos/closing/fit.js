import {read,save} from '../../../season6/common.js'
import assert from 'node:assert/strict'
export function fit(rows){
 let best={arm:0,value:0}
 // Require a minimum of five different starts. Reward gains, penalize
 // noisy exchanges and prefer the shorter intervention on ties.
 for(const arm of [3,2,4,1])for(const health of [0,.25,.4,.55,.7])for(const pressure of [0,5,10,15,20,25]){
   const group=rows.filter(r=>r.x&&r.x[0]>=health&&r.x[1]>=pressure)
   if(new Set(group.map(r=>r.seed)).size<5)continue
   const diff=group.map(r=>(r.out[arm][0]-r.out[0][0])/2)
   const value=diff.reduce((s,x)=>s+x,0)-.6*Math.hypot(...diff)
   if(value>best.value)best={arm,value,health,pressure,count:group.length}
 }
 return best
}
if(process.argv[1]?.endsWith('/closing/fit.js')){
 const rows=read('season7/argos/closing/train.json')
 assert.equal(rows.length,160)
 const model=fit(rows)
 console.log(model)
 save('season7/argos/closing/model.json',model)
}
