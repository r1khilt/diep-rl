import {createAgent} from '../../season4/agents.js'
import {paths} from './trials.js'
import {game} from '../lagoon/game.js'
import {createCove} from './index.js'
import {School,Champion,Two,schedule,load,save} from './setup.js'
const streams=[],bench={School,Champion}
for(const task of schedule(1796900000,1,['center','open','sampled','jitter','burst','loss'],bench)){
  const frames=[]
  let side
  const result=game(Two,bench[task.enemy],task,(pilot,r)=>{
    side=r
    return f=>{frames.push(f);return pilot(f)}
  })
  streams.push({task,frames,side,ticks:result[1]})
}
const samples=streams.reduce((n,s)=>n+s.frames.length,0)
const model=load('local')
const calls={Two:[],Cove:[],Forecast:[]},stats={Cove:[],Forecast:[]}
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
for(let r=-1;r<9;r++)for(let j=0;j<3;j++){
  const key=Object.keys(calls)[(r+j+3)%3]
  const pilots=streams.map(({side})=>{
    const base=createAgent(Two,side)
    return key==='Two'?base:createCove(key==='Cove'?model:paths[3],side,base)
  })
  const start=process.cpuUsage()
  streams.forEach(({frames},i)=>{for(const f of frames)pilots[i](f)})
  const {user,system}=process.cpuUsage(start)
  if(r>=0)calls[key].push((user+system)/samples)
  if(r===0&&key!=='Two')for(const p of pilots)stats[key].push(p.stats())
}
const medians=Object.fromEntries(Object.entries(calls).map(([k,a])=>[k,median(a)]))
save('cost',{samples,calls,medians,units:'CPU microseconds per delivered frame',rounds:9,
 node:process.version,arch:process.arch,streams:streams.map(({task,ticks},i)=>({task,ticks,motion:stats.Cove[i],forecast:stats.Forecast[i]}))})
console.log(samples,medians)
