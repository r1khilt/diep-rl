import {createAgent} from '../../../season4/agents.js'
import {game} from '../../lagoon/game.js'
import {train,tasks,save} from './bench.js'
import {arms} from './confirm.js'
const calls={},streams={},medians={}
const ids=Object.keys(arms)
const bench=Object.fromEntries(['Factory','Overlord','Annihilator','GunnerTrapper'].map(k=>[k,train[k]]))
const samples=tasks(2008990000,1,bench,['center','half','jitter']).filter(t=>t.seat===t.seed%2)
for(const [id,[actor,wrap]] of Object.entries(arms)){
 calls[id]=[]
 streams[id]=samples.map(task=>{
  let side
  const frames=[]
  const g=game(actor,bench[task.enemy],task,(base,r)=>{
   side=r
   const agent=wrap?wrap(base,r):base
   return f=>{frames.push(f);return agent(f)}
  })
  return {task,side,frames,ticks:g[1]}
 })
}
for(let r=-1;r<5;r++)for(let j=0;j<ids.length;j++){
 const id=ids[(r+j+ids.length)%ids.length],[actor,wrap]=arms[id]
 const pilots=streams[id].map(({side})=>{
  const a=createAgent(actor,side)
  return wrap?wrap(a,side):a
 })
 const n=streams[id].reduce((m,s)=>m+s.frames.length,0)
 const start=process.cpuUsage()
 streams[id].forEach(({frames},i)=>{for(const f of frames)pilots[i](f)})
 const {user,system}=process.cpuUsage(start)
 if(r>=0)calls[id].push((user+system)/n)
}
const records={}
for(const id of ids){
 const a=calls[id].slice().sort((a,b)=>a-b)
 medians[id]=a[2]
 records[id]=streams[id].map(({task,ticks,frames})=>({task,ticks,n:frames.length}))
}
save('cost',{calls,medians,units:'CPU microseconds per delivered frame',rounds:5,node:process.version,
 arch:process.arch,streams:records})
console.log(medians)
