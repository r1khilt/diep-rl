import assert from 'node:assert/strict'
import {save} from '../../season6/common.js'
import {bench,play,schedule,params} from './game.js'
export function fit(groups){
 const rules={},stats={}
 for(const g of groups){
  const ref=g[0]
  if(!ref.decision)continue
  const {key}=ref.decision
  const cell=stats[key]??={n:0,adv:[0,0,0],losses:[0,0,0],points:[0,0,0]}
  cell.n++
  g.forEach((q,i)=>{
   assert.deepEqual(q.decision,ref.decision)
   cell.adv[i]+=(q.result-ref.result)/2
   cell.losses[i]+=Number(q.result<0)-Number(ref.result<0)
   cell.points[i]+=(1+q.result)/2
  })
 }
 for(const [key,c] of Object.entries(stats)){
  const utility=c.adv.map((a,i)=>a-.25*c.losses[i]-(i?.35*Math.sqrt(c.n):0))
  rules[key]=c.n<12?0:utility.indexOf(Math.max(...utility))
 }
 return {rules,stats}
}
if(import.meta.main){
 const n=Number(process.argv[2]||6),enemies=bench(1580100000,2),groups=[]
 assert.ok(n<=2048)
 let mode
 for(const q of schedule(1581000000,n,enemies)){
  if(mode!==q.condition){mode=q.condition;console.log(mode,groups.length)}
  const run=fixed=>play(q,enemies[q.enemy],{...params,fixed})
  const ref=run(0)
  groups.push(ref.decision?[ref,run(1),run(2)]:[ref])
 }
 const fitData=fit(groups)
 const games=groups.flat()
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 save('runs/s7/switchback-train.json',groups)
 save('season7/switchback/local.json',{...params,rules:fitData.rules})
 save('season7/switchback/training.json',{n,usage,...fitData})
 console.log(usage,fitData)
}
