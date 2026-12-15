import {run,train,tasks} from './bench.js'
import {tracker} from './tracker.js'
import {outfit} from './variants.js'
import {applyOrbit,tactics} from './orbit.js'
const [w,make]=outfit('Lean')
export const family=Object.fromEntries(Object.entries(train).filter(([,p])=>p.build.tank===52))
export const arms={Lean:[w,make],...Object.fromEntries(Object.entries(tactics).map(([k,p])=>[k,[w,(a,s)=>applyOrbit(make(a,s),s,tracker(true),p)]]))}
if(import.meta.main)run('factory',tasks(2008822000,4,family),arms,family)
