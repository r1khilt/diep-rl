import {save,read} from '../../season6/common.js'
import {play,schedule,load} from './game.js'
import {rng} from '../../sim/engine.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import assert from 'node:assert/strict'
const r=rng(1693500000),model=read('season7/arcade/local.json')
const history=[],rivals={},usage={jobs:0,ticks:0}
let seed=1693700000
function run(q,b,p){
 const g=play(q,b,p)
 usage.jobs++;usage.ticks+=g.ticks
 return g
}
for(const k of ['facets','northstar']){
 let leader={period:8,bias:0,amplitude:0}
 const variant=arcadeVariant=>({...load(k),arcadeVariant})
 for(let i=0;i<2;i++){
   const population=[leader,...Array.from({length:4},()=>({
      period:[4,8,12,16][Math.floor(r()*4)],bias:leader.bias+(r()-.5)*.08,amplitude:leader.amplitude+(r()-.5)*.23}))]
   const enemies=population.map(variant)
   const rows=enemies.map(()=>[])
   for(const q of schedule(seed,1,{[k]:true},['loss','near','jitter','short'])){
    for(const [j,b] of enemies.entries())rows[j].push(run(q,b,{fixed:0,orrery:true}))
   }
   seed+=4
   const scores=rows.map(gs=>gs.reduce((s,g)=>s-g.result+.2*(g.hp[1]-g.hp[0])/178,0))
   assert.ok(new Set(scores).size>1)
   const index=scores.indexOf(Math.max(...scores))
   leader=population[index]
   history.push({k,i,index,leader,scores,against:rows.map(summarize)})
   console.log(k,i,index,scores)
 }
 rivals[k]=variant(leader)
}
const records=[[],[],[]]
for(const q of schedule(1693900000,4,rivals,['jitter','short','burst','sampled','far','loss'])){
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
save('season7/arcade/challenge.json',results)
console.log(usage,results.summary,results.vsPrism)
