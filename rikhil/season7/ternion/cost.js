import {createAgent} from '../../season4/agents.js'
import {game} from '../lagoon/game.js'
import {createTernion} from './index.js'
import {createLearned} from './decision.js'
import {primary,feeds,Lumen,load,save,schedule} from './setup.js'
const streams=[],bench={Crawl:primary.Crawl,Shift:primary.Shift,Deep:primary.Deep}
for(const task of schedule(1797980000,1,feeds,bench).filter(t=>!t.seat)){
  const frames=[]
  let side
  const g=game(Lumen,bench[task.enemy],task,(pilot,r)=>{
    side=r
    return f=>{frames.push(f);return pilot(f)}
  })
  streams.push({task,side,frames,ticks:g[1]})
}
const samples=streams.reduce((n,s)=>n+s.frames.length,0)
const model=load('local')
const calls={Lumen:[],Bearing:[],Learned:[]}
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
for(let r=-1;r<6;r++)for(let j=0;j<3;j++){
  const key=Object.keys(calls)[(r+j+3)%3]
  const pilots=streams.map(({side})=>{
    const base=createAgent(Lumen,side)
    return key==='Lumen'?base:key==='Bearing'?createTernion({fixed:8},side,base):createLearned(model,side,base)
  })
  const start=process.cpuUsage()
  streams.forEach(({frames},i)=>{for(const f of frames)pilots[i](f)})
  const {user,system}=process.cpuUsage(start)
  if(r>=0)calls[key].push((user+system)/samples)
}
const medians=Object.fromEntries(Object.entries(calls).map(([k,a])=>[k,median(a)]))
save('cost',{samples,calls,medians,units:'CPU microseconds per delivered frame',rounds:6,
 node:process.version,arch:process.arch,streams:streams.map(({task,ticks})=>({task,ticks}))})
console.log(samples,medians)
