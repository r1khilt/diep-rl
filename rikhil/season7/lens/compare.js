// Swap only the fitted forecast. Keep the volley test, movement, aiming
// rule and all other Polar components fixed.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {config} from './config.js'
import {Polar} from '../polar/recipe.js'
import {check,plan} from '../polar/bench.js'
import {compare} from '../polar/score.js'
import {digest} from '../matched.js'
const {train,held}=config(1315000000,4096,1500)
const {roster}=read('season7/wild/first-wave.json')
const {net}=read('season7/lens/scaled.json')
export const Scaled={...Polar,lens:{...Polar.lens,net}}
const players={Polar,Scaled}
export const spec={seed:1341000000,n:24,limit:1500,players,
  bench:{...train,...held,AutoGunner:roster[39],AutoFive:roster[40],AutoThree:roster[41],AutoTrapper:roster[44]},
  conditions:['center','open','physics','short','half','sampled','burst','uneven']}
export function report(data){
  const games=check(spec,data)
  const group=filter=>{
    const subset=Object.fromEntries(Object.entries(games).map(([k,g])=>[k,g.filter(filter)]))
    return compare(subset,'Polar','Scaled',spec.seed)
  }
  return {streams:group(q=>q.tank===43),held:group(q=>Object.hasOwn(held,q.enemy)),turrets:group(q=>q.tank!==43)}
}
if(import.meta.main){
  const path='runs/s7/polar-lens'
  if(process.argv[2]==='report'){
    const data=read(path+'.json')
    assert.deepEqual(read(path+'-in.json'),spec)
    for(const [k,s] of Object.entries(report(data)))console.log(k,s.opponents)
  }else{
    console.log('Lens',digest(spec),plan(spec).length*2)
    save(path+'-in.json',spec)
  }
}
