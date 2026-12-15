import assert from 'node:assert/strict'
import {primary,feeds,load,save,schedule} from './setup.js'
import {variants} from './extra.js'
import {duel} from './study.js'
const select=(codes,rows,ids)=>{
 const score=k=>rows.reduce((u,[,g])=>{
   const outcome=g[ids.indexOf(k)][0]
   return u+outcome-.3*(outcome<0)
 },0)
 return codes.slice().sort((a,b)=>score(b)-score(a))[0]
}
export function arms(){
 const extra=load('extra')
 const bearing=select([7,8],extra,variants)
 return [0,bearing,bearing===8?7:8,12]
}
export const span=276
export const jobs=schedule(1797905000,5,feeds,primary)
export function plan(i,options){
 // Rotate decision depths across opponent, delivery and repetition;
 // seats in each pair use the same depth and behavior prefix.
 const j=Math.floor(i/2),round=Math.floor(j/24)
 const depth=(j+round*2)%5
 const prefix=(round+j)%3===0&&depth?options[1+(j+2*round)%3]:0
 return {depth,prefix}
}
export function sample(task,i,options){
 const {depth,prefix}=plan(i,options)
 const run=k=>duel(task,primary[task.enemy],{span},(_,step)=>
   step===depth?k:step===depth-1?prefix:0)
 const first=run(0),point=first[3].log[depth]
 const results=[first]
 if(point)for(const k of options.slice(1)){
   const g=run(k)
   assert.equal(g[3].log[depth].t,point.t)
   assert.deepEqual(g[3].log[depth].vector,point.vector)
   results.push(g)
 }
 const compact=g=>{
   const [result,ticks,changes,s]=g
   return [result,ticks,changes,s.hp,s.log[depth+1]?.vector??null]
 }
 return {task,depth,prefix,point:point??null,results:results.map(compact)}
}
if(import.meta.main){
  const options=arms(),rows=[]
  console.log(options)
  for(const [i,task] of jobs.entries()){
    rows.push(sample(task,i,options))
    if(rows.length%24===0){
      save('train',{options,span,rows})
      console.log(rows.length,rows.filter(q=>q.point).length,options.map((_,j)=>
        rows.reduce((s,q)=>s+(q.results[j]?.[0]??0),0)))
    }
  }
}
