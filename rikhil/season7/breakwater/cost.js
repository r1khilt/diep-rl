// Measure the policies on the same camera stream without simulator overhead.
// Streams come from Tidal, so timing describes these positions only.
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {save,read} from '../../season6/common.js'
import {Tidal,Cover,variants} from './variants.js'

const [tag='breakwater-cost',list='Tidal,Gate,Sweep',path]=process.argv.slice(2)
if(!/^breakwater-[\w.-]+$/.test(tag))throw Error('Invalid output name')
const policies={...variants}
if(path){
 const result=read(path)
 policies.Trained=result.best??result
 policies.StaticTrained={...policies.Trained,breakwater:{...policies.Trained.breakwater,future:0}}
}
const names=list.split(','),make=duelWorker(),streams=[]
for(let i=0;i<4;i++){
 const rival=i%2?Cover:Tidal
 const sim=make({seed:1020020100+i,side:3000},'center',[Tidal.build,rival.build])
 const a=createAgent(Tidal,3000),b=createAgent(rival,3000),frames=[]
 let [f,g]=sim.observe()
 for(let t=0;t<750&&f.alive&&g.alive;t++){
   frames.push(f)
   ;[f,g]=sim.step([a(f),b(g)])
 }
 streams.push(frames)
}
const decisions=streams.reduce((s,f)=>s+f.length,0),runs={}
const rounds=2*names.length
for(let j=-1;j<rounds;j++)for(let k=0;k<names.length;k++){
 const id=names[(k+j+names.length)%names.length]
 if(!Object.hasOwn(policies,id))throw Error('Invalid policy')
 const records=runs[id]??={cpu:[],wall:[]},times=[]
 const acts=streams.map(()=>createAgent(policies[id],3000))
 const begin=process.cpuUsage()
 for(const [i,frames] of streams.entries()){
   const act=acts[i]
   for(const frame of frames){
     const t=performance.now()
     act(frame)
     times.push(1000*(performance.now()-t))
   }
 }
 const {user,system}=process.cpuUsage(begin)
 if(j===-1)continue
 records.cpu.push((user+system)/decisions)
 records.wall.push(...times)
}
const q=(a,p)=>a[Math.floor(p*a.length)]
const costs={}
for(const [id,{cpu,wall}] of Object.entries(runs)){
 cpu.sort((a,b)=>a-b);wall.sort((a,b)=>a-b)
 costs[id]={medianRunCPU:q(cpu,.5),medianWall:q(wall,.5),p95Wall:q(wall,.95),p99Wall:q(wall,.99)}
}
console.table(costs)
save('runs/s7/'+tag+'.json',{decisions,rounds,units:'microseconds per decision',costs})
