import {createAgent} from '../../season4/agents.js'
import {createKeelson} from './index.js'
import {Vortex,primary} from './bench.js'
import {game} from './game.js'
import {load,save} from './run.js'
const model=load('local')
const streams=[]
for(const [task] of load('repeat').rows.slice(0,8)){
  const frames=[]
  let side
  const result=game(primary[task.enemy],task,(pilot,arena)=>{
    side=arena
    return f=>{frames.push(f);return pilot(f)}
  })
  streams.push({task,side,frames,ticks:result[1]})
}
const samples=streams.reduce((n,s)=>n+s.frames.length,0)
const calls={Vortex:[],Keelson:[]}
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
for(let round=-1;round<7;round++){
  const order=round%2?['Vortex','Keelson']:['Keelson','Vortex']
  for(const key of order){
    const pilots=streams.map(({side})=>{
      const base=createAgent(Vortex,side)
      return key==='Vortex'?base:createKeelson(model,side,base)
    })
    const start=process.cpuUsage()
    streams.forEach(({frames},i)=>{for(const f of frames)pilots[i](f)})
    const {user,system}=process.cpuUsage(start)
    if(round>=0)calls[key].push((user+system)/samples)
  }
}
const medians=Object.fromEntries(Object.entries(calls).map(([k,a])=>[k,median(a)]))
const data={samples,calls,medians,units:'CPU microseconds per delivered frame',
  node:process.version,arch:process.arch,streams:streams.map(({task,ticks})=>({task,ticks}))}
save('cost',data)
console.log(samples,medians)
