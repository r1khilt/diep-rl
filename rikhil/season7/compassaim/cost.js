import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {streams} from '../polar/cost.js'
import {createCompass} from './index.js'
import {polar,solstice,coast} from './roll.js'
import {modelPath} from './fit.js'
const create={
 Polar:s=>createAgent(polar,s),
 Solstice:s=>createAgent(solstice,s),
 Coast:s=>createAgent(coast,s),
 CompassAim:(s,m)=>createCompass({...solstice,compassAim:m},s,createAgent(polar,s))
}
export function measure(model,rep,rounds=6){
 const data=streams(['Ranger','Octo','Assassin','Quay','Intercept'],1499910000+rep*100)
 const records={},names=Object.keys(create)
 const frames=data.reduce((s,q)=>s+q.frames.length,0)
 for(let r=-1;r<rounds;r++)for(let k=0;k<names.length;k++){
   const name=names[(k+r+names.length)%names.length]
   const actors=data.map(q=>create[name](q.side,model))
   const times=[],before=process.cpuUsage()
   for(const [i,q] of data.entries())for(const f of q.frames){
     const now=performance.now()
     actors[i](f)
     times.push((performance.now()-now)*1000)
   }
   const {user,system}=process.cpuUsage(before)
   if(r<0)continue
   const q=records[name]??={cpu:[],wall:[]}
   q.cpu.push((user+system)/frames)
   q.wall.push(...times)
 }
 const quantile=(a,p)=>a.sort((a,b)=>a-b)[Math.floor(a.length*p)]
 const result={}
 for(const [name,q] of Object.entries(records)){
   result[name]={cpuMedian:quantile(q.cpu,.5),wallMedian:quantile(q.wall,.5),wallP95:quantile(q.wall,.95),wallP99:quantile(q.wall,.99)}
 }
 return {node:process.version,platform:process.platform,arch:process.arch,units:'microseconds per delivered frame',rounds,frames,
   streams:data.map(({frames,...q})=>({...q,n:frames.length})),result}
}
if(import.meta.main){
 const rep=Number(process.argv[2])
 const value=measure(read(modelPath(rep)).model,rep)
 save('runs/s7/compassaim-cost-'+rep+'.json',value)
 console.log(value.frames,value.result)
}
