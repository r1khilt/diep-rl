import {createAgent} from '../../season4/agents.js'
import {game} from './game.js'
import {tasks,design,save} from './run.js'
import {createLagoon} from './index.js'
const [, , ,bench,players]=design('repeat')
const streams=[]
for(const task of tasks(2145900000,1,['open','near','loss'],
  {Vortex:bench.Vortex,School:bench.School,Penta:bench.Penta,Triplet:bench.Triplet}).filter(t=>t.seat===0)){
  const frames=[]
  let side
  const result=game(players.Vortex,bench[task.enemy],task,(pilot,arena)=>{
    side=arena
    return f=>{frames.push(f);return pilot(f)}
  })
  streams.push({task,side,frames,ticks:result[1]})
}
const samples=streams.reduce((n,s)=>n+s.frames.length,0)
const ids=Object.keys(players)
const calls=Object.fromEntries(ids.map(k=>[k,[]]))
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
for(let round=-1;round<8;round++)for(let j=0;j<ids.length;j++){
  const id=ids[(round+j+ids.length)%ids.length],w=players[id]
  const pilots=streams.map(({side})=>{
    const {lagoon,...pilot}=w
    const base=createAgent(pilot,side)
    return lagoon?createLagoon(lagoon,side,base):base
  })
  const start=process.cpuUsage()
  streams.forEach(({frames},i)=>{for(const f of frames)pilots[i](f)})
  const {user,system}=process.cpuUsage(start)
  if(round>=0)calls[id].push((user+system)/samples)
}
const medians=Object.fromEntries(Object.entries(calls).map(([k,a])=>[k,median(a)]))
const data={samples,calls,medians,units:'CPU microseconds per delivered frame',rounds:8,
 node:process.version,arch:process.arch,streams:streams.map(({task,ticks})=>({task,ticks}))}
save('cost',data)
console.log(samples,medians)
