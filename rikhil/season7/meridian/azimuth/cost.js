import {createAgent} from '../../../season4/agents.js'
import {game} from '../../lagoon/game.js'
import {peers,tasks,save} from './bench.js'
import {players} from './confirm.js'
// Time each controller on its own delivered frames. Replay excludes
// simulator, construction, and the separate task of collecting diagnostics.
const calls={},streams={},stats={},medians={}
const ids=Object.keys(players)
const samples=tasks(2007280000,1,peers,['center','clean']).filter(t=>t.seat===t.seed%2)
for(const [id,[actor,wrap]] of Object.entries(players)){
 calls[id]=[]
 stats[id]={count:0,sse:0,raw:0}
 streams[id]=samples.map(task=>{
  let side,agent
  const frames=[]
  const g=game(actor,peers[task.enemy],task,(base,r)=>{
   side=r;agent=wrap?wrap(base,r):base
   return f=>{frames.push(f);return agent(f)}
  })
  if(agent.stats&&wrap){
   const q=agent.stats()
   for(const k in stats[id])stats[id][k]+=q[k]
  }
  return {task,side,frames,ticks:g[1]}
 })
}
for(let r=-1;r<6;r++)for(let j=0;j<ids.length;j++){
 const id=ids[(r+j+ids.length)%ids.length],[actor,wrap]=players[id]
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
 medians[id]=(a[2]+a[3])/2
 records[id]=streams[id].map(({task,ticks,frames})=>({task,ticks,n:frames.length}))
}
save('cost',{calls,medians,stats,units:'CPU microseconds per delivered frame',rounds:6,
 node:process.version,arch:process.arch,streams:records})
console.log(medians,stats.Azimuth)
