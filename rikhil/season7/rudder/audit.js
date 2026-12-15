import {streams,measure} from '../polar/cost.js'
import {createAgent} from '../../season4/agents.js'
import {roster} from '../equinox/recipe.js'
import {save,read} from '../../season6/common.js'
import {reference,play,schedule} from './game.js'
import {createRudder} from './index.js'
if(import.meta.main){
 const p=read('season7/rudder/local.json')
 const {Triplet,...controls}=roster
 controls.Spread=reference
 const rows=[]
 for(const q of schedule(1758000000,1,controls,['center','near','short','burst'])){
   rows.push(play(q,controls[q.enemy],p))
 }
 const triggers=rows.filter(g=>g.id)
 const frames=streams(['Triplet','Twin','Spread','PentaShot','Hunter','Sprayer'],1758100000,{...roster,Spread:reference},reference)
 const timing=measure(frames,{Windrose:reference,Rudder:{...reference,rudder:p}},7,(w,side)=>{
   const {rudder,...base}=w
   const pilot=createAgent(base,side)
   return rudder?createRudder(rudder,side,pilot):pilot
 })
 const usage={jobs:rows.length,ticks:rows.reduce((s,g)=>s+g.ticks,0)}
 const costUsage={jobs:frames.length,ticks:frames.reduce((s,g)=>s+g.ticks,0)}
 save('season7/rudder/audit.json',{usage,costUsage,triggers,timing})
 console.log(usage,costUsage,triggers.length,timing.results)
}
