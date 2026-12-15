import {read} from '../../season6/common.js'
import {train} from './branch.js'
import {file} from './pick.js'
// A second policy improvement step. Every candidate follows the fitted
// first-stage decision until a new visible opportunity from tick 72.
export async function late(){
 const {policy,out}=read(file('branch'))
 const selected=policy.kitehawk.route.arms.filter((q,i)=>out[0].uses[i]>0)
 const arms=[policy.kitehawk,...selected]
 await train('late',64,72,1675000000,arms)
}
if(import.meta.main)await late()
