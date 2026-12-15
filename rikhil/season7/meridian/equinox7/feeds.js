import {run,train,tasks,Press} from './bench.js'
import {outfit} from './variants.js'
import {pilot} from './motion.js'
import {retime} from './timing.js'
const pair=Press.fastZenith.pilot.pilot.vega
export const config={large:'Block',swarm:'Close',gun:'Block',exact:true}
export function arm(variant,rules,k='Lean'){
 const [p,wrap]=outfit(k)
 return [p,(a,s)=>{
  const main=wrap(a,s),b=variant?retime(main,s,p.build,pair,variant):main
  return rules?pilot(b,s,rules):b
 }]
}
export const arms={Lean:arm(),Aster:arm('Aster'),Blend:arm('Blend'),Net:arm('Net'),Tree:arm('Tree'),Tactic:arm('Blend',config)}
export const list=tasks(2008820000,2,train,['half','sampled','jitter','uneven'])
if(import.meta.main)run('feeds',list,arms,train)
