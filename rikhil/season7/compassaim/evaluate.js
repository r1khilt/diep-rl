import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {types} from '../builds.js'
import {estimate} from '../polar/score.js'
import {decision,digest,disjoint,load,modelPath} from './fit.js'
import {ids,conditions,opponent,play} from './roll.js'
import {choose} from './index.js'

const names=['Solstice','Coast','Polar','CompassAim']
export function score(rows,model,seed){
 const plays=[0,1,2,model].map(m=>rows.map(r=>{
   const {seed,seat,id,mode}=r
   const {arm,row:[result,ticks]}=decision(r,m)
   return {seed,seat,tank:id,enemy:types[id].name,condition:mode,result,ticks,arm}
 }))
 const points=a=>a.reduce((s,r)=>s+(1+r.result)/2,0)
 const group=filter=>{
   const series=plays.map(t=>t.filter(filter))
   return {games:series[0].length,points:series.map(points),
     deltas:series.slice(0,3).map(g=>estimate(series[3],g,true,seed,4000))}
 }
 const active=rows.filter(g=>g.x)
 const choices=[0,1,2].map(a=>active.filter(g=>choose(model,g.x)===a).length)
 return {names,choices,inactive:rows.length-active.length,all:group(()=>true),
   scores:plays.map(g=>estimate(g,null,true,seed)),
   byMode:Object.fromEntries(conditions.map(m=>[m,group(g=>g.condition===m)])),
   byEnemy:Object.fromEntries(ids.map(id=>[types[id].name,group(g=>g.tank===id)]))}
}
export function replay(input,model,n){
 const examples=[]
 for(const arm of [0,1,2,null]){
   let k=0
   for(const q of input.rows){
     if((q.x?choose(model,q.x):null)!==arm)continue
     const actual=play(q,opponent(q.id,'test',q.i,input.usage.rep),input.usage.limit,model)
     assert.deepEqual(actual.x,q.x)
     assert.equal(actual.arm,arm)
     assert.deepEqual([actual.result,actual.ticks,...actual.hp],decision(q,model).row)
     examples.push({seed:q.seed,seat:q.seat,arm,ticks:actual.ticks,result:actual.result})
     if(++k>=n)break
   }
 }
 return examples
}
if(import.meta.main){
 const [rep,parts,n=4]=process.argv.slice(2).map(Number)
 const input=load('test',rep,parts),frozen=read(modelPath(rep))
 assert.equal(frozen.train.rep,rep)
 disjoint(frozen,input)
 const result=score(input.rows,frozen.model,1499900000+rep)
 const examples=n?replay(input,frozen.model,n):[]
 const matched=input.rows.map(r=>[r.x?choose(frozen.model,r.x):-1,...r.rows.map(v=>v[0])])
 const report={model:frozen.model,selected:frozen.grid[0],train:frozen.train,dev:frozen.dev,
   test:input.usage,modelDigest:digest(frozen.model),examples,...result,matched}
 save('runs/s7/compassaim-eval-'+rep+'.json',report)
 console.log(result.all,result.choices,result.inactive)
}
