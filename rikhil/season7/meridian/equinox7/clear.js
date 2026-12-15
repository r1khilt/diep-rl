import {run,tasks,Linear} from './bench.js'
import {family} from './factory.js'
import {swap} from './variants.js'
import {focus} from './focus.js'
import {actor} from '../../spindrift/index.js'
const base=swap(Linear.pilot,'Lean')
const shots={NoLead:{lead:0},Slow:{lead:.35},Fast:{lead:.8},Full:{lead:1.2},Smooth:{lead:.66,stay:.55},Spin:{lead:.5,spin:60}}
export const arms={Lean:[base],...Object.fromEntries(Object.entries(shots).map(([k,p])=>[k,[base,(a,s)=>focus(a,s,p)]])),
   Run3:[actor({speed:7,move:3})],Run4:[actor({speed:7,move:4})],Run5:[actor({speed:7,move:5})]}
if(import.meta.main)run('clear',tasks(2008824000,5,family),arms,family)
