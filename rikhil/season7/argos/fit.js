import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'

export function join(move,aim){
 assert.equal(move.length,aim.length)
 return move.map(({out,...job},i)=>{
   const {out:extra,...other}=aim[i]
   assert.deepEqual(job,other)
   return {...job,out:[...out,...extra]}
 })
}
// Maximize paired terminal gain. Penalize options that exchange a lot of
// wins and losses to earn a small positive difference.
export function fit(rows,depth=2){
 const active=rows.filter(r=>r.x)
 function leaf(group){
   let best={arm:0,value:0}
   for(let j=1;j<group[0].out.length;j++){
     let gain=0,risk=0
     for(const r of group){
       const x=(r.out[j][0]-r.out[0][0])/2
       gain+=x;risk+=x*x
     }
     const value=gain-.6*Math.sqrt(risk)
     if(value>best.value)best={arm:j,value}
   }
   return best
 }
 function grow(group,level){
   const base=leaf(group)
   if(!level||group.length<36)return base
   let value=base.value+.9,split
   for(let j=0;j<group[0].x.length;j++){
     const sorted=group.slice().sort((a,b)=>a.x[j]-b.x[j])
     for(let i=18;i<=group.length-18;i++){
       if(sorted[i-1].x[j]===sorted[i].x[j])continue
       const a=sorted.slice(0,i),b=sorted.slice(i),score=leaf(a).value+leaf(b).value
       if(score>value){
         split={j,cut:(a.at(-1).x[j]+b[0].x[j])/2,a,b}
         value=score
       }
     }
   }
   if(!split)return base
   const {j,cut,a,b}=split
   return {j,cut,a:grow(a,level-1),b:grow(b,level-1)}
 }
 return grow(active,depth)
}
if(process.argv[1]?.endsWith('/argos/fit.js')){
 const rows=join(read('season7/argos/train.json'),read('season7/argos/aim.json'))
 assert.equal(rows.length,288)
 const late=read('season7/argos/late.json')
 const model={tree:fit(rows),fixed:fit(rows,0),end:fit(late,1)}
 console.log(JSON.stringify(model))
 save('season7/argos/model.json',model)
}
