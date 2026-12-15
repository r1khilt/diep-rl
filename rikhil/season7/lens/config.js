import {read,save} from '../../season6/common.js'
import {build} from '../builds.js'
export function config(seed,starts,limit){
 const Stream=read('season7/flank/wild.json'),Direct=read('season7/flank/direct.json')
 const alter=(stats,p)=>({build:build(43,stats),wild:{...Stream.wild,...p}})
 // Four variants from the published Lookout panel on the primary engine.
 const held={
   Drift:alter([2,7,7,7,7,1,2,0],{vertical:720,strafe:3,turn:22}),
   Long:alter([1,7,7,7,7,0,4,0],{vertical:880,strafe:.65,offset:1.4,turn:56}),
   Slow:alter([0,7,7,7,6,3,3,0],{vertical:650,turn:28,lead:.4}),
   Fast:alter([4,7,7,7,7,1,0,0],{vertical:600,turn:60,lead:.55,strafe:.8})
 }
 return {version:1,seed,starts,limit,pilot:read('models/aurora.json'),train:{Stream,Direct},held,
   modes:['standard','arena','open','physics','lag','arrival','lag','arrival']}
}
if(import.meta.main){
 const [name,seed,starts,limit]=process.argv.slice(2)
 if(!/^lens-[a-z0-9-]+$/.test(name))throw Error('Bad filename')
 save('runs/s7/'+name+'.json',config(+seed,+starts,+limit))
}
