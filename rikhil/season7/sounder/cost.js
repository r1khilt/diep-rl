import {read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {measure} from '../polar/cost.js'
import {path,held,vortex,play} from './game.js'
import {cohort} from './panel.js'
import {createSounder} from './signal.js'
import {centroid} from './centroid.js'
import {configs} from './run.js'
const data=cohort(held,1795400000,2).map(job=>{
 const tape={...job,mode:job.condition,frames:[]}
 const result=play(job,held,null,tape)
 return {...tape,ticks:result.ticks}
})
const {Vortex,Escort}=configs()
const selected=read(path('model'))
const factory=(config,side)=>{
 const base=createAgent(vortex,side)
 return config?createSounder(config,side,base):base
}
const out=measure(data,{Vortex,Escort,Centroid:centroid,Selected:selected},7,factory)
save(path('cost'),out)
console.log(out.frames,Object.entries(out.results).map(([k,q])=>[k,q.medianCPU,q.p95]))
