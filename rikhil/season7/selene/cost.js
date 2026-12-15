import {save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {measure} from '../polar/cost.js'
import {vortex,held,schedule,path,play} from './game.js'
import {createSelene} from './index.js'
const roster=Object.fromEntries(Object.entries(held).slice(0,3))
const data=schedule(roster,1799570000,1,['lag1','lag5','thin','longView']).map(job=>{
 const stream={...job,mode:job.condition,frames:[]}
 const g=play(job,roster,null,stream)
 return {...stream,ticks:g.ticks}
})
const factory=(config,side)=>{
 const pilot=createAgent(vortex,side)
 return config?createSelene(config,side,pilot):pilot
}
const out=measure(data,{Vortex:null,Selene:{},Press:{pressure:true},Fixed:{fixed:true}},7,factory)
save(path('cost'),out)
console.log(out.frames,Object.entries(out.results).map(([k,q])=>[k,q.medianCPU,q.p95]))
