import {read} from '../../../season6/common.js'
import {run,baseline} from './bench.js'
import {plan,panels} from './panels.js'
import {createEquinox7,playable} from './playable.js'
export function player(id){
 const q=playable(id,read)
 return [q.pilot,(base,side)=>createEquinox7(q,side,()=>base)]
}
export const arms={...baseline,Lean:player('Equinox7Lean'),Aim:player('Equinox7Aim'),Equinox7:player('Equinox7')}
if(import.meta.main)for(const id of process.argv.slice(2))run(id,plan(id),arms,panels[id][2])
