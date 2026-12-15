import {save,read} from '../../season6/common.js'
import {play,schedule} from './game.js'
import {rng} from '../../sim/engine.js'
import {mutate,variant} from './evolve.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'
const r=rng(1692600000),model=read('season7/arcade/local.json')
const prior=read('season7/arcade/opponents.json').chosen
const history=[],rivals={},usage={jobs:0,ticks:0}
let seed=1692700000
function run(q,b,p){
 const g=play(q,b,p)
 usage.jobs++;usage.ticks+=g.ticks
 return g
}
for(const k in prior){
 let leader=prior[k]
 for(let i=0;i<2;i++){
   const population=[leader,...Array.from({length:4},()=>mutate(leader,r))]
   const enemies=population.map(p=>variant(k,p))
   const rows=enemies.map(()=>[])
   for(const q of schedule(seed,2,{[k]:true},['loss','near','jitter','short'])){
    for(const [j,b] of enemies.entries())rows[j].push(run(q,b,{fixed:0,orrery:true}))
   }
   seed+=8
   const scores=rows.map(gs=>gs.reduce((s,g)=>s-g.result+.2*(g.hp[1]-g.hp[0])/178,0))
   const index=scores.indexOf(Math.max(...scores))
   leader=population[index]
   history.push({k,i,index,leader,scores,against:rows.map(summarize)})
   console.log(k,i,index,scores)
 }
 rivals[k]=variant(k,leader)
}
const records=[[],[],[]]
for(const q of schedule(1692900000,6,rivals,['jitter','short','burst','sampled','far','loss'])){
 const [a,b,c]=[{fixed:0,orrery:true},{fixed:0},model].map((p,i)=>{
   const g=run(q,rivals[q.enemy],p)
   records[i].push(g)
   return g
 })
 assert.deepEqual(b.decision,c.decision)
 if(!c.changes)assert.deepEqual(b,c)
}
const results={history,usage,summary:records.map(summarize),vsOrrery:interval(records[2],records[0],4000,1690000000),
 vsPrism:interval(records[2],records[1],4000,1690000000)}
save('season7/arcade/rematch.json',results)
console.log(usage,results.summary,results.vsPrism)
