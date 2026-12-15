// Run each trial against identical camera opponents in both seats.
import {native} from './native.js'
import {Flank,Swift,Wild} from './lock.js'
import {Squall} from './arena.js'
import {interval} from '../stats.js'

const patch=(p,s=Flank)=>({...s,flank:{...s.flank,...p}})
const band=(p,s)=>patch({band:p},s)
const policies={Flank,Wild,BaseAim:patch({baseline:true}),
  NoVertical:patch({vertical:0}),NoStrafe:patch({strafe:0}),NoAdvance:patch({anticipate:0}),
  Sight:band({}),Lateral:band({axis:1}),Fast:band({axis:1,mix:1.1,strafe:1.7},Swift),
  Track:band({gap:640,mix:1.7,strafe:1.1,predict:12}),Remote:band({axis:2,strafe:1.6,mix:1.5})}
const seed=1030600000
const result=await native(policies,{Squall},seed,16,1500)
const rows=r=>r.outcomes.map((result,i)=>({seed:seed+(i>>1),seat:i%2,enemy:'Squall',condition:'native',result}))
const base=rows(result.results[0])
for(const r of result.results){
  r.delta=interval(rows(r),base)
  const q=r.stats.total
  console.error(r.id,q.w,q.l,q.d,r.delta.mean)
}
console.log(JSON.stringify(result))
