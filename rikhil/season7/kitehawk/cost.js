import {run,adapter} from './games.js'
import {child} from './run.js'
import {options} from '../../season6/duel.js'
import {spread} from './open.js'
import {save} from '../../season6/common.js'
import {file} from './pick.js'
import assert from 'node:assert/strict'

// Replay the same Gate frames to each controller. No feedback from
// benchmark decisions enters simulation or any later policy choice.
export function measure(){
 const {data,players}=child('kitehawk/primary')
 const traces=[]
 for(const [j,condition] of data.conditions.entries())for(const seat of [0,1]){
   const frames=[],i=j*2*data.n*data.enemies.length+seat
   const seed=data.seed+Math.floor(i/2)
   const g=run({seed,condition,seat,enemy:'Equinox',actor:'Gate'},players,spread,data.limit,frames)
   assert.deepEqual([g.result,g.ticks,...g.hp],data.rows.Gate[i])
   traces.push({frames,side:options(seed,condition).side})
 }
 const ids=['Gate','Kitehawk','Ablation']
 const n=traces.reduce((v,q)=>v+q.frames.length,0)
 const means=Object.fromEntries(ids.map(k=>[k,[]]))
 for(let i=0;i<12;i++){
  for(const id of ids){
   let elapsed=0
   for(const {frames,side} of traces){
    const act=adapter(players[id],side)
    const start=performance.now()
    for(const f of frames)act(f)
    elapsed+=performance.now()-start
   }
   if(i>=3)means[id].push(elapsed*1000/n)
  }
  ids.push(ids.shift())
 }
 const median=Object.fromEntries(ids.map(id=>[id,means[id].toSorted((a,b)=>a-b)[4]]))
 return {frames:n,microsecondsPerFrame:means,median,node:process.version,arch:process.arch}
}
if(import.meta.main){const report=measure();save(file('cost'),report);console.log(report.median,report.frames)}
