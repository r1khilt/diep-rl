import {streams,measure} from '../polar/cost.js'
import {createAgent} from '../../season4/agents.js'
import {entireField} from '../sextant/panel.js'
import {save,read} from '../../season6/common.js'
import {reference,play,schedule} from './game.js'
import {createWeir} from './index.js'
export function audit(model,seed,label){

const rows=[]
for(const q of schedule(seed,2,entireField,['center','near','short','burst']))rows.push(play(q,entireField[q.enemy],model))
const triggers=rows.filter(g=>g.changed&&g.enemy!=='GunnerTrapper')
const frames=streams(['GunnerTrapper','AutoTrapper','TriTrapper','MegaTrapper','Trapper','Overtrapper','Twin','SpreadShot'],seed+10000,entireField,reference)
const timing=measure(frames,{Haven2:reference,Weir:{...reference,weir:model}},7,(w,side)=>{
 const {weir,...base}=w
 const pilot=createAgent(base,side)
 return weir?createWeir(weir,side,pilot):pilot
})
const usage={jobs:rows.length,ticks:rows.reduce((s,g)=>s+g.ticks,0)}
const costUsage={jobs:frames.length,ticks:frames.reduce((s,g)=>s+g.ticks,0)}
const counts=Object.fromEntries(Object.entries(Object.groupBy(rows,g=>g.enemy)).map(([k,gs])=>[k,gs.filter(g=>g.changed).length]))
save('season7/weir/'+label+'.json',{usage,costUsage,counts,triggers,timing})
console.log(usage,costUsage,triggers.length,timing.results)
}
if(import.meta.main)audit(read('season7/weir/selected.json'),1938000000,'audit')
