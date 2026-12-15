import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {measure} from '../polar/cost.js'
import {path,held,play,schedule} from './game.js'
import {Vortex,Linear,Echo,Joint,Pursue,Weave} from './scale.js'
import {createUndertow2} from './index.js'

if(import.meta.main){
 const roster=Object.fromEntries(Object.entries(held).slice(0,3))
 const jobs=schedule(roster,1795560000,1,['burst','storm','uneven','sampled'])
 const data=jobs.map(job=>{
   const tape={...job,mode:job.condition,frames:[]}
   const g=play(job,roster,null,tape)
   return {...tape,ticks:g.ticks}
 })
 const factory=(w,side)=>w.undertow2?createUndertow2(w,side,createAgent):createAgent(w,side)
 const costs=measure(data,{Vortex,Linear,Echo,Joint,Pursue,Weave},7,factory)
 save(path('cost'),costs)
 console.log(costs.frames,Object.entries(costs.results).map(([id,b])=>[id,b.medianCPU,b.p95]))
}
